"use client";

import { useCallback, useRef, useState } from "react";
import { STAGE_ORDER } from "@/lib/api/events";
import { FIXTURE_AST, FIXTURE_MARKDOWN } from "@/lib/mock/fixture";
import type { TransformState } from "@/lib/hooks/useTransform";

// Realistic per-stage duration ranges [min, max] ms — reflects actual AI pipeline timing
const STAGE_DURATIONS: Record<string, readonly [number, number]> = {
  PARSING:             [500,   900],
  UNDERSTANDING:       [1300, 2200],
  BUILDING_AST:        [800,  1400],
  GENERATING_MARKDOWN: [400,   700],
  RENDERING:           [200,   350],
};

function rand([min, max]: readonly [number, number]) {
  return min + Math.floor(Math.random() * (max - min));
}

const IDLE: TransformState = {
  status: "idle",
  stages: STAGE_ORDER.map((id) => ({ id, status: "pending" })),
  ast: null,
  markdown: null,
  aiMetadata: null,
  error: null,
  validationErrors: null,
  rawResponse: null,
};

export function useSimulation() {
  const [state, setState] = useState<TransformState>(IDLE);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const simulate = useCallback(() => {
    clearTimers();
    setState({
      ...IDLE,
      status: "running",
      stages: STAGE_ORDER.map((id, i) => ({
        id,
        status: i === 0 ? "running" : "pending",
      })),
    });

    const durations = STAGE_ORDER.map((id) => rand(STAGE_DURATIONS[id]));
    let elapsed = 0;

    STAGE_ORDER.forEach((stageId, i) => {
      const duration = durations[i];
      elapsed += duration;
      const nextId = STAGE_ORDER[i + 1] ?? null;

      const t = setTimeout(() => {
        setState((prev) => ({
          ...prev,
          stages: prev.stages.map((s) => {
            if (s.id === stageId) return { ...s, status: "completed", durationMs: duration };
            if (s.id === nextId)  return { ...s, status: "running" };
            return s;
          }),
        }));

        if (!nextId) {
          const done = setTimeout(() => {
            setState((prev) => ({
              ...prev,
              status: "completed",
              ast: FIXTURE_AST,
              markdown: FIXTURE_MARKDOWN,
            }));
          }, 80);
          timersRef.current.push(done);
        }
      }, elapsed);

      timersRef.current.push(t);
    });
  }, []);

  const reset = useCallback(() => {
    clearTimers();
    setState(IDLE);
  }, []);

  return { state, simulate, reset };
}
