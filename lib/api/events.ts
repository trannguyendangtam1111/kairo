import type { StudyNote } from "@/lib/ast/types";

export type StageId =
  | "PARSING"
  | "UNDERSTANDING"
  | "BUILDING_AST"
  | "GENERATING_MARKDOWN"
  | "RENDERING";

export const STAGE_LABELS: Record<StageId, string> = {
  PARSING:              "Parsing Notes",
  UNDERSTANDING:        "Understanding Concepts",
  BUILDING_AST:         "Building Semantic AST",
  GENERATING_MARKDOWN:  "Generating Markdown",
  RENDERING:            "Rendering Study Notes",
};

export const STAGE_ORDER: StageId[] = [
  "PARSING",
  "UNDERSTANDING",
  "BUILDING_AST",
  "GENERATING_MARKDOWN",
  "RENDERING",
];

// AI pipeline observability — emitted as part of pipeline_completed.
// Aggregated across all AI calls in the run (understanding + AST generation/repair).
export interface AIPipelineMetadata {
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  latencyMs: number;
  retryCount: number;
}

export type StageEvent =
  | { kind: "stage_started";      stageId: StageId; label: string; timestamp: string }
  | { kind: "stage_completed";    stageId: StageId; durationMs: number; timestamp: string }
  | { kind: "validation_failed";  stageId: StageId; attempt: number; errors: string[]; timestamp: string }
  | { kind: "pipeline_completed"; stageId: "RENDERING"; ast: StudyNote; markdown: string; pipelineMetadata?: AIPipelineMetadata; timestamp: string }
  | { kind: "pipeline_failed";    stageId: StageId; message: string; validationErrors?: string[]; rawResponse?: string; timestamp: string };
