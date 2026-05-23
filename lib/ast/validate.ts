import { StudyNoteSchema, type StudyNote } from "./types";
import { normalizeStudyNote } from "./normalize";

// ─── Public API ───────────────────────────────────────────────────────────────
//
// `validateAst(raw)` is now NORMALIZE-FIRST, validate-second:
//
//   1. Normalize the AI response into a renderable shape (never throws).
//   2. Run the strict Zod schema as a SOFT check — informs the caller whether
//      the AI produced a clean response, but does NOT gate rendering.
//
// Renderers only ever consume `result.ast`, which is guaranteed safe.  The
// `warnings` array is for observability (toast / dev log / future telemetry).
//
// The legacy `ok`/`errors` API is preserved for callers that still branch on
// strict validity (e.g. tests, the pipeline failure path).

export interface ValidationResult {
  /** Always populated — safe to pass to renderers. */
  ast: StudyNote;
  /** True iff the AI produced a strict-schema-valid response (no normalization needed). */
  ok: boolean;
  /** Empty when `ok`; otherwise a list of Zod issues against the raw input. */
  warnings: string[];
}

export function validateAst(raw: unknown): ValidationResult {
  const normalized = normalizeStudyNote(raw);
  const strict = StudyNoteSchema.safeParse(raw);

  if (strict.success) {
    return { ast: strict.data, ok: true, warnings: [] };
  }

  return {
    ast: normalized,
    ok: false,
    warnings: strict.error.issues.map(
      (e) => `${e.path.join(".") || "<root>"} — ${e.message}`,
    ),
  };
}
