import { z } from "zod";

// ─── Inline AST ────────────────────────────────────────────────────────────────

export type InlineText   = { type: "text";        value: string };
export type InlineBold   = { type: "bold";         children: InlineNode[] };
export type InlineItalic = { type: "italic";       children: InlineNode[] };
export type InlineCode   = { type: "inline_code";  value: string };
export type InlineLink   = { type: "link";         href: string; children: InlineNode[] };
export type InlineNode   = InlineText | InlineBold | InlineItalic | InlineCode | InlineLink;

const InlineNodesSchema: z.ZodType<InlineNode[]> = z.lazy(() =>
  z.array(InlineNodeSchema)
);

const InlineNodeSchema: z.ZodType<InlineNode> = z.lazy(() =>
  z.discriminatedUnion("type", [
    z.object({ type: z.literal("text"),        value: z.string() }),
    z.object({ type: z.literal("bold"),        children: InlineNodesSchema }),
    z.object({ type: z.literal("italic"),      children: InlineNodesSchema }),
    z.object({ type: z.literal("inline_code"), value: z.string() }),
    z.object({ type: z.literal("link"),        href: z.string(), children: InlineNodesSchema }),
  ])
);

export { InlineNodeSchema, InlineNodesSchema };

// ─── Shared block meta ─────────────────────────────────────────────────────────
// Optional fields present on every leaf block — not required by the schema,
// but available for renderers that want them.
const BlockMetaSchema = z.object({
  id:         z.string().optional(),   // anchor / stable key
  importance: z.enum(["low", "normal", "high"]).optional(),
});

// ─── Leaf Blocks ───────────────────────────────────────────────────────────────

export const ConceptSchema = BlockMetaSchema.extend({
  type:      z.literal("concept"),
  title:     z.string(),
  summary:   InlineNodesSchema,
  keyPoints: z.array(InlineNodesSchema).max(12).optional(),
  examples:  z.array(InlineNodesSchema).max(6).optional(),
});

export const DefinitionSchema = BlockMetaSchema.extend({
  type:    z.literal("definition"),
  term:    z.string(),
  meaning: InlineNodesSchema,
  aka:     z.array(z.string()).max(5).optional(),
});

export const KeyPointsSchema = BlockMetaSchema.extend({
  type:    z.literal("key_points"),
  title:   z.string().optional(),
  variant: z.enum(["bullet", "numbered"]).optional(),
  items:   z.array(InlineNodesSchema).min(1).max(15),
});

export const SummarySchema = BlockMetaSchema.extend({
  type:     z.literal("summary"),
  title:    z.string().optional(),    // defaults to "Key Takeaways"
  points:   z.array(InlineNodesSchema).min(1).max(10),
  takeaway: InlineNodesSchema.optional(), // single concluding sentence
});

export const ComparisonSchema = BlockMetaSchema.extend({
  type:  z.literal("comparison"),
  title: z.string().optional(),
  left:  z.object({ label: z.string(), description: InlineNodesSchema.optional() }),
  right: z.object({ label: z.string(), description: InlineNodesSchema.optional() }),
  rows:  z.array(z.object({
    attribute: z.string(),
    left:      InlineNodesSchema,
    right:     InlineNodesSchema,
    winner:    z.enum(["left", "right", "neither"]).optional(),
  })).min(1).max(20),
});

export const ProcessStepsSchema = BlockMetaSchema.extend({
  type:  z.literal("process_steps"),
  title: z.string().optional(),
  steps: z.array(z.object({
    title:  z.string(),
    detail: InlineNodesSchema.optional(),
  })).min(1).max(20),
});

export const ExampleSchema = BlockMetaSchema.extend({
  type:    z.literal("example"),
  caption: z.string().optional(),
  body:    InlineNodesSchema,
});

export const CodeBlockSchema = BlockMetaSchema.extend({
  type:        z.literal("code"),
  language:    z.string(),
  source:      z.string(),
  caption:     z.string().optional(),
  lineNumbers: z.boolean().optional(),
});

export const CalloutSchema = BlockMetaSchema.extend({
  type:    z.literal("callout"),
  variant: z.enum(["note", "tip", "warning", "important"]),
  title:   z.string().optional(),
  body:    InlineNodesSchema,
});

export const ParagraphSchema = BlockMetaSchema.extend({
  type: z.literal("paragraph"),
  text: InlineNodesSchema,
});

export const TableSchema = BlockMetaSchema.extend({
  type:    z.literal("table"),
  title:   z.string().optional(),
  columns: z.array(z.object({
    label: z.string(),
    align: z.enum(["left", "center", "right"]).optional(),
  })).min(1).max(10),
  rows: z.array(z.array(InlineNodesSchema)).max(50),
});

export const QuizSchema = BlockMetaSchema.extend({
  type:     z.literal("quiz"),
  question: InlineNodesSchema,
  answer:   InlineNodesSchema,
  hint:     z.string().optional(),
});

// ─── Discriminated union ────────────────────────────────────────────────────────

export const LeafBlockSchema = z.discriminatedUnion("type", [
  ConceptSchema,
  DefinitionSchema,
  KeyPointsSchema,
  SummarySchema,
  ComparisonSchema,
  ProcessStepsSchema,
  ExampleSchema,
  CodeBlockSchema,
  CalloutSchema,
  ParagraphSchema,
  TableSchema,
  QuizSchema,
]);

// ─── Section ───────────────────────────────────────────────────────────────────

export const SectionSchema = z.object({
  type:   z.literal("section"),
  id:     z.string().optional(),
  title:  z.string(),
  intro:  InlineNodesSchema.optional(),
  blocks: z.array(LeafBlockSchema).min(1).max(30),
});

// ─── Root ──────────────────────────────────────────────────────────────────────

export const StudyNoteSchema = z.object({
  type:     z.literal("study_note"),
  title:    z.string(),
  subject:  z.string().optional(),
  level:    z.enum(["beginner", "intermediate", "advanced"]).optional(),
  summary:  InlineNodesSchema.optional(),
  sections: z.array(SectionSchema).min(1).max(20),
});

// ─── Inferred Types ────────────────────────────────────────────────────────────

export type ConceptBlock      = z.infer<typeof ConceptSchema>;
export type DefinitionBlock   = z.infer<typeof DefinitionSchema>;
export type KeyPointsBlock    = z.infer<typeof KeyPointsSchema>;
export type SummaryBlock      = z.infer<typeof SummarySchema>;
export type ComparisonBlock   = z.infer<typeof ComparisonSchema>;
export type ProcessStepsBlock = z.infer<typeof ProcessStepsSchema>;
export type ExampleBlock      = z.infer<typeof ExampleSchema>;
export type CodeBlock         = z.infer<typeof CodeBlockSchema>;
export type CalloutBlock      = z.infer<typeof CalloutSchema>;
export type ParagraphBlock    = z.infer<typeof ParagraphSchema>;
export type TableBlock        = z.infer<typeof TableSchema>;
export type QuizBlock         = z.infer<typeof QuizSchema>;
export type LeafBlock         = z.infer<typeof LeafBlockSchema>;
export type Section           = z.infer<typeof SectionSchema>;
export type StudyNote         = z.infer<typeof StudyNoteSchema>;

// ─── Block type literal union (useful for registry typing) ────────────────────

export type BlockType = LeafBlock["type"];
