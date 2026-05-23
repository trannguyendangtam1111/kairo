// ─── AST Normalization ────────────────────────────────────────────────────────
//
// PURPOSE
// AI output is probabilistic.  The model may return a `string` where the
// schema demands `InlineNode[]`, collapse a single-element array into one
// object, omit required fields, or invent unknown discriminator values.
// React renderers that index/.map/.length such shapes crash the entire page.
//
// CONTRACT
//   normalizeStudyNote(unknown): StudyNote
//     → always returns a renderable shape, never throws.
//     → silently coerces shape drift; drops irrecoverable fragments.
//     → emits structured warnings in dev for observability.
//
// LAYERING
//   AI JSON → normalizeStudyNote → (StudyNoteSchema soft-validate) → renderer
//   The schema validation is now an OBSERVABILITY check, not a gate.
//
// PHILOSOPHY
//   Prefer "salvage and render partial" over "throw away whole block".
//   Drop only when no meaningful content can be recovered.

import type {
  InlineNode,
  LeafBlock,
  Section,
  StudyNote,
  ConceptBlock,
  DefinitionBlock,
  KeyPointsBlock,
  SummaryBlock,
  ComparisonBlock,
  ProcessStepsBlock,
  ExampleBlock,
  CodeBlock,
  CalloutBlock,
  ParagraphBlock,
  TableBlock,
  QuizBlock,
} from "./types";

// ────────────────────────────────────────────────────────────────────────────
// Dev-only structured warning sink.
// Production is silent — log spam from a probabilistic model is useless to end users.
// ────────────────────────────────────────────────────────────────────────────
const IS_DEV =
  typeof process !== "undefined" && process.env?.NODE_ENV !== "production";

function warn(path: string, message: string, value?: unknown): void {
  if (!IS_DEV) return;
  // eslint-disable-next-line no-console
  if (value !== undefined) console.warn(`[ast/normalize ${path}] ${message}`, value);
  // eslint-disable-next-line no-console
  else console.warn(`[ast/normalize ${path}] ${message}`);
}

// ────────────────────────────────────────────────────────────────────────────
// Primitive coercions
// ────────────────────────────────────────────────────────────────────────────
function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function asString(v: unknown, fallback = ""): string {
  if (typeof v === "string") return v;
  if (v == null) return fallback;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return fallback;
}

function asNonEmptyString(v: unknown): string | null {
  const s = asString(v).trim();
  return s.length > 0 ? s : null;
}

function asEnum<T extends string>(v: unknown, allowed: readonly T[]): T | null {
  return typeof v === "string" && (allowed as readonly string[]).includes(v)
    ? (v as T)
    : null;
}

function asBool(v: unknown): boolean | null {
  if (typeof v === "boolean") return v;
  if (v === "true") return true;
  if (v === "false") return false;
  return null;
}

// ────────────────────────────────────────────────────────────────────────────
// INLINE NODES
// ────────────────────────────────────────────────────────────────────────────

function normalizeOneInline(raw: unknown, path: string): InlineNode | null {
  if (raw == null) return null;
  if (typeof raw === "string")  return { type: "text", value: raw };
  if (typeof raw === "number")  return { type: "text", value: String(raw) };
  if (typeof raw === "boolean") return { type: "text", value: String(raw) };
  if (!isPlainObject(raw))      return null;

  switch (raw.type) {
    case "text":
      return { type: "text", value: asString(raw.value) };

    case "inline_code":
      return { type: "inline_code", value: asString(raw.value) };

    case "bold":
      return { type: "bold", children: normalizeInlineNodes(raw.children, `${path}.bold`) };

    case "italic":
      return { type: "italic", children: normalizeInlineNodes(raw.children, `${path}.italic`) };

    case "link":
      return {
        type: "link",
        href: asString(raw.href, "#"),
        children: normalizeInlineNodes(raw.children, `${path}.link`),
      };

    default: {
      // Salvage strategy:
      //   - {value: "..."}  → text
      //   - {children:[...]} → flatten into containing array
      //   - else drop
      if (typeof raw.value === "string") {
        return { type: "text", value: raw.value };
      }
      warn(path, `unknown inline type "${String(raw.type)}" — dropping`, raw);
      return null;
    }
  }
}

/**
 * Coerce ANY value into a valid `InlineNode[]`.  This is the single function
 * that protects every inline rendering site from shape drift.
 */
export function normalizeInlineNodes(raw: unknown, path = "inline"): InlineNode[] {
  if (raw == null) return [];

  // Scalar collapse: AI returned a bare string/number where rich nodes were expected.
  if (typeof raw === "string")  return raw.length > 0 ? [{ type: "text", value: raw }] : [];
  if (typeof raw === "number")  return [{ type: "text", value: String(raw) }];
  if (typeof raw === "boolean") return [{ type: "text", value: String(raw) }];

  if (Array.isArray(raw)) {
    const out: InlineNode[] = [];
    for (let i = 0; i < raw.length; i++) {
      // Allow string/object/null entries to mix — coerce each.
      const node = normalizeOneInline(raw[i], `${path}[${i}]`);
      if (node) out.push(node);
    }
    return out;
  }

  // Single object collapse: AI returned one node where an array was expected.
  if (isPlainObject(raw)) {
    const node = normalizeOneInline(raw, path);
    return node ? [node] : [];
  }

  warn(path, "unrenderable inline value — dropping", raw);
  return [];
}

/** Optional inline field: returns undefined when there's no meaningful content. */
function optionalInlineNodes(raw: unknown, path: string): InlineNode[] | undefined {
  if (raw == null) return undefined;
  const nodes = normalizeInlineNodes(raw, path);
  return nodes.length > 0 ? nodes : undefined;
}

/**
 * Coerce ANY value into a list-of-inline-lists (used for `keyPoints`, `items`,
 * `points`, table rows etc).  Each inner list is one bullet/cell/row.
 */
function normalizeInlineNodeArrays(raw: unknown, path: string): InlineNode[][] {
  if (raw == null) return [];

  // Single inline value collapsed → wrap as one bullet.
  if (typeof raw === "string" || typeof raw === "number" || typeof raw === "boolean") {
    const one = normalizeInlineNodes(raw, path);
    return one.length > 0 ? [one] : [];
  }

  if (Array.isArray(raw)) {
    const out: InlineNode[][] = [];
    for (let i = 0; i < raw.length; i++) {
      const item = normalizeInlineNodes(raw[i], `${path}[${i}]`);
      if (item.length > 0) out.push(item);
    }
    return out;
  }

  if (isPlainObject(raw)) {
    // Single inline node object → wrap as one bullet.
    const one = normalizeInlineNodes(raw, path);
    return one.length > 0 ? [one] : [];
  }

  return [];
}

// ────────────────────────────────────────────────────────────────────────────
// BLOCK META (shared)
// ────────────────────────────────────────────────────────────────────────────

type BlockMeta = { id?: string; importance?: "low" | "normal" | "high" };

function extractBlockMeta(raw: Record<string, unknown>): BlockMeta {
  const meta: BlockMeta = {};
  const id = asNonEmptyString(raw.id);
  if (id) meta.id = id;
  const importance = asEnum(raw.importance, ["low", "normal", "high"] as const);
  if (importance) meta.importance = importance;
  return meta;
}

// ────────────────────────────────────────────────────────────────────────────
// BLOCK NORMALIZERS
// Each returns `null` when the block has no salvageable content.
// ────────────────────────────────────────────────────────────────────────────

function normalizeConcept(raw: Record<string, unknown>, path: string): ConceptBlock | null {
  const title = asNonEmptyString(raw.title);
  if (!title) {
    warn(path, "concept missing title — dropping");
    return null;
  }

  const summary    = normalizeInlineNodes(raw.summary, `${path}.summary`);
  const keyPoints  = normalizeInlineNodeArrays(raw.keyPoints, `${path}.keyPoints`);
  const examples   = normalizeInlineNodeArrays(raw.examples, `${path}.examples`);

  return {
    type: "concept",
    title,
    summary: summary.length > 0 ? summary : [{ type: "text", value: "" }],
    ...(keyPoints.length > 0 ? { keyPoints: keyPoints.slice(0, 12) } : {}),
    ...(examples.length > 0  ? { examples:  examples.slice(0, 6)  } : {}),
    ...extractBlockMeta(raw),
  };
}

function normalizeDefinition(raw: Record<string, unknown>, path: string): DefinitionBlock | null {
  const term = asNonEmptyString(raw.term);
  if (!term) {
    warn(path, "definition missing term — dropping");
    return null;
  }
  const meaning = normalizeInlineNodes(raw.meaning, `${path}.meaning`);
  // aka: string[] | something weird
  let aka: string[] | undefined;
  if (Array.isArray(raw.aka)) {
    const cleaned = raw.aka.map((x) => asString(x)).filter((s) => s.length > 0);
    if (cleaned.length > 0) aka = cleaned.slice(0, 5);
  } else if (typeof raw.aka === "string" && raw.aka.length > 0) {
    aka = [raw.aka];
  }

  return {
    type: "definition",
    term,
    meaning: meaning.length > 0 ? meaning : [{ type: "text", value: "" }],
    ...(aka ? { aka } : {}),
    ...extractBlockMeta(raw),
  };
}

function normalizeKeyPoints(raw: Record<string, unknown>, path: string): KeyPointsBlock | null {
  const items = normalizeInlineNodeArrays(raw.items, `${path}.items`);
  if (items.length === 0) {
    warn(path, "key_points has no items — dropping");
    return null;
  }
  const variant = asEnum(raw.variant, ["bullet", "numbered"] as const);
  const title   = asNonEmptyString(raw.title);
  return {
    type: "key_points",
    ...(title ? { title } : {}),
    ...(variant ? { variant } : {}),
    items: items.slice(0, 15),
    ...extractBlockMeta(raw),
  };
}

function normalizeSummary(raw: Record<string, unknown>, path: string): SummaryBlock | null {
  const points = normalizeInlineNodeArrays(raw.points, `${path}.points`);
  if (points.length === 0) {
    warn(path, "summary has no points — dropping");
    return null;
  }
  const title    = asNonEmptyString(raw.title);
  const takeaway = optionalInlineNodes(raw.takeaway, `${path}.takeaway`);
  return {
    type: "summary",
    ...(title ? { title } : {}),
    points: points.slice(0, 10),
    ...(takeaway ? { takeaway } : {}),
    ...extractBlockMeta(raw),
  };
}

function normalizeComparison(raw: Record<string, unknown>, path: string): ComparisonBlock | null {
  // left/right pillars — must have a label each.
  function sidePillar(side: unknown, label: string): { label: string; description?: InlineNode[] } | null {
    if (!isPlainObject(side)) {
      const fallback = asNonEmptyString(side);
      return fallback ? { label: fallback } : null;
    }
    const sideLabel = asNonEmptyString(side.label) ?? asNonEmptyString(side.title);
    if (!sideLabel) return null;
    const description = optionalInlineNodes(side.description, `${path}.${label}.description`);
    return description ? { label: sideLabel, description } : { label: sideLabel };
  }

  const left  = sidePillar(raw.left,  "left");
  const right = sidePillar(raw.right, "right");
  if (!left || !right) {
    warn(path, "comparison missing left/right labels — dropping");
    return null;
  }

  // Rows: drop any without an attribute label, but keep partial rows.
  const rowsRaw = Array.isArray(raw.rows) ? raw.rows : [];
  const rows: ComparisonBlock["rows"] = [];
  for (let i = 0; i < rowsRaw.length && rows.length < 20; i++) {
    const r = rowsRaw[i];
    if (!isPlainObject(r)) continue;
    const attribute = asNonEmptyString(r.attribute);
    if (!attribute) continue;
    rows.push({
      attribute,
      left:  normalizeInlineNodes(r.left,  `${path}.rows[${i}].left`),
      right: normalizeInlineNodes(r.right, `${path}.rows[${i}].right`),
      ...(asEnum(r.winner, ["left", "right", "neither"] as const)
        ? { winner: asEnum(r.winner, ["left", "right", "neither"] as const)! }
        : {}),
    });
  }
  if (rows.length === 0) {
    warn(path, "comparison has no valid rows — dropping");
    return null;
  }

  return {
    type: "comparison",
    ...(asNonEmptyString(raw.title) ? { title: asNonEmptyString(raw.title)! } : {}),
    left,
    right,
    rows,
    ...extractBlockMeta(raw),
  };
}

function normalizeProcessSteps(raw: Record<string, unknown>, path: string): ProcessStepsBlock | null {
  const stepsRaw = Array.isArray(raw.steps) ? raw.steps : [];
  const steps: ProcessStepsBlock["steps"] = [];
  for (let i = 0; i < stepsRaw.length && steps.length < 20; i++) {
    const s = stepsRaw[i];
    if (typeof s === "string") {
      const title = s.trim();
      if (title) steps.push({ title });
      continue;
    }
    if (!isPlainObject(s)) continue;
    const stepTitle = asNonEmptyString(s.title) ?? asNonEmptyString(s.name) ?? asNonEmptyString(s.step);
    if (!stepTitle) continue;
    const detail = optionalInlineNodes(s.detail ?? s.description, `${path}.steps[${i}].detail`);
    steps.push(detail ? { title: stepTitle, detail } : { title: stepTitle });
  }
  if (steps.length === 0) {
    warn(path, "process_steps has no valid steps — dropping");
    return null;
  }
  return {
    type: "process_steps",
    ...(asNonEmptyString(raw.title) ? { title: asNonEmptyString(raw.title)! } : {}),
    steps,
    ...extractBlockMeta(raw),
  };
}

function normalizeExample(raw: Record<string, unknown>, path: string): ExampleBlock | null {
  const body = normalizeInlineNodes(raw.body, `${path}.body`);
  if (body.length === 0) {
    // Salvage: if there's a "caption" or "text" field, use that as body.
    const fallback = optionalInlineNodes(raw.text ?? raw.value, `${path}.body-fallback`);
    if (!fallback) {
      warn(path, "example has no body — dropping");
      return null;
    }
    return {
      type: "example",
      ...(asNonEmptyString(raw.caption) ? { caption: asNonEmptyString(raw.caption)! } : {}),
      body: fallback,
      ...extractBlockMeta(raw),
    };
  }
  return {
    type: "example",
    ...(asNonEmptyString(raw.caption) ? { caption: asNonEmptyString(raw.caption)! } : {}),
    body,
    ...extractBlockMeta(raw),
  };
}

function normalizeCode(raw: Record<string, unknown>, path: string): CodeBlock | null {
  const source = asString(raw.source);
  if (!source) {
    warn(path, "code block has no source — dropping");
    return null;
  }
  const lineNumbers = asBool(raw.lineNumbers);
  return {
    type: "code",
    language: asString(raw.language, "text"),
    source,
    ...(asNonEmptyString(raw.caption) ? { caption: asNonEmptyString(raw.caption)! } : {}),
    ...(lineNumbers !== null ? { lineNumbers } : {}),
    ...extractBlockMeta(raw),
  };
}

function normalizeCallout(raw: Record<string, unknown>, path: string): CalloutBlock | null {
  const body = normalizeInlineNodes(raw.body, `${path}.body`);
  if (body.length === 0) {
    warn(path, "callout has no body — dropping");
    return null;
  }
  const variant =
    asEnum(raw.variant, ["note", "tip", "warning", "important"] as const) ?? "note";
  return {
    type: "callout",
    variant,
    ...(asNonEmptyString(raw.title) ? { title: asNonEmptyString(raw.title)! } : {}),
    body,
    ...extractBlockMeta(raw),
  };
}

function normalizeParagraph(raw: Record<string, unknown>, path: string): ParagraphBlock | null {
  // Accept `text`, `body`, or even raw inline content under any key — salvage aggressively.
  const text =
    normalizeInlineNodes(raw.text, `${path}.text`).length > 0
      ? normalizeInlineNodes(raw.text, `${path}.text`)
      : normalizeInlineNodes(raw.body, `${path}.body`);
  if (text.length === 0) {
    warn(path, "paragraph has no text — dropping");
    return null;
  }
  return { type: "paragraph", text, ...extractBlockMeta(raw) };
}

function normalizeTable(raw: Record<string, unknown>, path: string): TableBlock | null {
  // Columns
  const columnsRaw = Array.isArray(raw.columns) ? raw.columns : [];
  const columns: TableBlock["columns"] = [];
  for (let i = 0; i < columnsRaw.length && columns.length < 10; i++) {
    const c = columnsRaw[i];
    if (typeof c === "string") {
      const label = c.trim();
      if (label) columns.push({ label });
      continue;
    }
    if (!isPlainObject(c)) continue;
    const label = asNonEmptyString(c.label) ?? asNonEmptyString(c.name) ?? asNonEmptyString(c.title);
    if (!label) continue;
    const align = asEnum(c.align, ["left", "center", "right"] as const);
    columns.push(align ? { label, align } : { label });
  }
  if (columns.length === 0) {
    warn(path, "table has no columns — dropping");
    return null;
  }

  // Rows: 2-D array of inline content; tolerate flat string rows.
  const rowsRaw = Array.isArray(raw.rows) ? raw.rows : [];
  const rows: InlineNode[][][] = [];
  for (let r = 0; r < rowsRaw.length && rows.length < 50; r++) {
    const row = rowsRaw[r];
    if (!Array.isArray(row)) continue;
    const cells: InlineNode[][] = [];
    for (let c = 0; c < row.length && c < columns.length; c++) {
      cells.push(normalizeInlineNodes(row[c], `${path}.rows[${r}][${c}]`));
    }
    // Pad short rows with empty cells so cell count matches column count.
    while (cells.length < columns.length) cells.push([]);
    rows.push(cells);
  }

  return {
    type: "table",
    ...(asNonEmptyString(raw.title) ? { title: asNonEmptyString(raw.title)! } : {}),
    columns,
    rows,
    ...extractBlockMeta(raw),
  };
}

function normalizeQuiz(raw: Record<string, unknown>, path: string): QuizBlock | null {
  const question = normalizeInlineNodes(raw.question, `${path}.question`);
  const answer   = normalizeInlineNodes(raw.answer,   `${path}.answer`);
  if (question.length === 0 || answer.length === 0) {
    warn(path, "quiz missing question or answer — dropping");
    return null;
  }
  return {
    type: "quiz",
    question,
    answer,
    ...(asNonEmptyString(raw.hint) ? { hint: asNonEmptyString(raw.hint)! } : {}),
    ...extractBlockMeta(raw),
  };
}

// ────────────────────────────────────────────────────────────────────────────
// BLOCK DISPATCHER
// ────────────────────────────────────────────────────────────────────────────

const BLOCK_NORMALIZERS: Record<
  string,
  (raw: Record<string, unknown>, path: string) => LeafBlock | null
> = {
  concept:       normalizeConcept,
  definition:    normalizeDefinition,
  key_points:    normalizeKeyPoints,
  summary:       normalizeSummary,
  comparison:    normalizeComparison,
  process_steps: normalizeProcessSteps,
  example:       normalizeExample,
  code:          normalizeCode,
  callout:       normalizeCallout,
  paragraph:     normalizeParagraph,
  table:         normalizeTable,
  quiz:          normalizeQuiz,
};

export function normalizeBlock(raw: unknown, path: string): LeafBlock | null {
  // String collapse: AI returned a bare paragraph as a string.
  if (typeof raw === "string") {
    const text = raw.trim();
    if (!text) return null;
    return { type: "paragraph", text: [{ type: "text", value: text }] };
  }
  if (!isPlainObject(raw)) return null;

  const type = asString(raw.type);
  const normalizer = BLOCK_NORMALIZERS[type];
  if (!normalizer) {
    // Salvage: object with no recognized `type` but a `text` field becomes a paragraph.
    const fallbackText = normalizeInlineNodes(raw.text ?? raw.body ?? raw.value, `${path}.salvage`);
    if (fallbackText.length > 0) {
      warn(path, `unknown block type "${type}" — salvaged as paragraph`);
      return { type: "paragraph", text: fallbackText };
    }
    warn(path, `unknown block type "${type}" — dropping`, raw);
    return null;
  }
  return normalizer(raw, path);
}

// ────────────────────────────────────────────────────────────────────────────
// SECTION
// ────────────────────────────────────────────────────────────────────────────

export function normalizeSection(raw: unknown, path: string): Section | null {
  if (!isPlainObject(raw)) {
    // String collapse: AI returned a section as bare text → one-paragraph section.
    if (typeof raw === "string" && raw.trim()) {
      return {
        type: "section",
        title: "Section",
        blocks: [{ type: "paragraph", text: [{ type: "text", value: raw.trim() }] }],
      };
    }
    return null;
  }

  const title = asNonEmptyString(raw.title) ?? "Untitled Section";
  const intro = optionalInlineNodes(raw.intro, `${path}.intro`);

  // Blocks: accept array or single block; salvage strings.
  const blocksRaw: unknown[] = Array.isArray(raw.blocks)
    ? raw.blocks
    : raw.blocks != null
      ? [raw.blocks]
      : [];

  const blocks: LeafBlock[] = [];
  for (let i = 0; i < blocksRaw.length && blocks.length < 30; i++) {
    const block = normalizeBlock(blocksRaw[i], `${path}.blocks[${i}]`);
    if (block) blocks.push(block);
  }

  if (blocks.length === 0) {
    warn(path, `section "${title}" has no renderable blocks — dropping`);
    return null;
  }

  const id = asNonEmptyString(raw.id);

  return {
    type: "section",
    ...(id ? { id } : {}),
    title,
    ...(intro ? { intro } : {}),
    blocks,
  };
}

// ────────────────────────────────────────────────────────────────────────────
// ROOT: STUDY NOTE
// ────────────────────────────────────────────────────────────────────────────

/**
 * Normalize ANY value into a renderable `StudyNote`.  This is the top-level
 * entry point.  Always returns a valid shape; never throws.
 *
 * If the input is so degenerate that nothing can be rendered (null, primitive,
 * empty object), returns a placeholder note with one informative callout.
 */
export function normalizeStudyNote(raw: unknown): StudyNote {
  if (!isPlainObject(raw)) {
    warn("root", "AST is not an object — falling back to placeholder", raw);
    return placeholderStudyNote("AI returned an unparseable response.");
  }

  const title    = asNonEmptyString(raw.title) ?? "Study Notes";
  const subject  = asNonEmptyString(raw.subject);
  const level    = asEnum(raw.level, ["beginner", "intermediate", "advanced"] as const);
  const summary  = optionalInlineNodes(raw.summary, "root.summary");

  const sectionsRaw: unknown[] = Array.isArray(raw.sections)
    ? raw.sections
    : raw.sections != null
      ? [raw.sections]
      : [];

  const sections: Section[] = [];
  for (let i = 0; i < sectionsRaw.length && sections.length < 20; i++) {
    const section = normalizeSection(sectionsRaw[i], `root.sections[${i}]`);
    if (section) sections.push(section);
  }

  // If no sections survived normalization, salvage by rendering any inline
  // `summary` content as a single section so the user sees something.
  if (sections.length === 0) {
    warn("root", "no valid sections after normalization — using salvage section");
    sections.push({
      type: "section",
      title: "Content",
      blocks: [
        {
          type: "callout",
          variant: "warning",
          title: "Partial result",
          body: summary ?? [
            { type: "text", value: "The AI response did not contain any well-formed sections." },
          ],
        },
      ],
    });
  }

  return {
    type: "study_note",
    title,
    ...(subject ? { subject } : {}),
    ...(level ? { level } : {}),
    ...(summary ? { summary } : {}),
    sections,
  };
}

// ────────────────────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────────────────────

function placeholderStudyNote(message: string): StudyNote {
  return {
    type: "study_note",
    title: "Study Notes",
    sections: [
      {
        type: "section",
        title: "Content",
        blocks: [
          {
            type: "callout",
            variant: "warning",
            title: "Could not render",
            body: [{ type: "text", value: message }],
          },
        ],
      },
    ],
  };
}
