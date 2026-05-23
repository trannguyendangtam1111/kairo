"use client";

import { useCallback, useRef, useState } from "react";
import { startTransform, type TransformRequest } from "@/lib/api/transformClient";
import { validateAst } from "@/lib/ast/validate";
import type { StageEvent, StageId, AIPipelineMetadata } from "@/lib/api/events";
import type { StudyNote } from "@/lib/ast/types";
import { STAGE_ORDER } from "@/lib/api/events";

export type TransformStatus = "idle" | "running" | "completed" | "failed";

export interface StageState {
  id: StageId;
  status: "pending" | "running" | "completed" | "failed";
  durationMs?: number;
}

export interface TransformState {
  status: TransformStatus;
  stages: StageState[];
  ast: StudyNote | null;
  markdown: string | null;
  aiMetadata: AIPipelineMetadata | null;
  error: string | null;
  validationErrors: string[] | null;
  rawResponse: string | null;
}

const INITIAL_STAGES: StageState[] = STAGE_ORDER.map((id) => ({
  id,
  status: "pending",
}));

function initialState(): TransformState {
  return {
    status: "idle",
    stages: INITIAL_STAGES,
    ast: null,
    markdown: null,
    aiMetadata: null,
    error: null,
    validationErrors: null,
    rawResponse: null,
  };
}

export function useTransform() {
  const [state, setState] = useState<TransformState>(initialState);
  const abortRef = useRef<AbortController | null>(null);

  const updateStage = (id: StageId, patch: Partial<StageState>) =>
    setState((s) => ({
      ...s,
      stages: s.stages.map((st) => (st.id === id ? { ...st, ...patch } : st)),
    }));

  const handleEvent = useCallback((event: StageEvent) => {
    switch (event.kind) {
      case "stage_started":
        updateStage(event.stageId, { status: "running" });
        break;

      case "stage_completed":
        updateStage(event.stageId, { status: "completed", durationMs: event.durationMs });
        break;

      case "validation_failed":
        // Repair attempt in progress — don't mark stage failed yet
        break;

      case "pipeline_completed": {
        // `validateAst` is normalize-first: `result.ast` is ALWAYS safe to render,
        // even when the AI response did not strictly match the schema.  We log
        // warnings to the dev console for observability but never block the UI.
        const result = validateAst(event.ast);
        if (!result.ok && typeof console !== "undefined") {
          // eslint-disable-next-line no-console
          console.warn(
            `[transform] AST required normalization (${result.warnings.length} schema warnings):`,
            result.warnings.slice(0, 8),
          );
        }
        updateStage("RENDERING", { status: "completed" });
        setState((s) => ({
          ...s,
          status: "completed",
          ast: result.ast,
          markdown: event.markdown,
          aiMetadata: event.pipelineMetadata ?? null,
        }));
        break;
      }

      case "pipeline_failed":
        updateStage(event.stageId, { status: "failed" });
        setState((s) => ({
          ...s,
          status: "failed",
          error: event.message,
          validationErrors: event.validationErrors ?? null,
          rawResponse: event.rawResponse ?? null,
        }));
        break;
    }
  }, []);

  const run = useCallback(async (req: TransformRequest) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setState({
      status: "running",
      stages: INITIAL_STAGES.map((s, i) => ({ ...s, status: i === 0 ? "running" : "pending" })),
      ast: null,
      markdown: null,
      aiMetadata: null,
      error: null,
      validationErrors: null,
      rawResponse: null,
    });

    try {
      await startTransform(req, handleEvent, controller.signal);
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setState((s) => ({
        ...s,
        status: "failed",
        error: (err as Error).message,
      }));
    }
  }, [handleEvent]);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    setState(initialState);
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setState(initialState());
  }, []);

  return { state, run, cancel, reset };
}
