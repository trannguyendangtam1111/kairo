import type {
  StudyNote, Section, LeafBlock, InlineNode,
  ConceptBlock, DefinitionBlock, KeyPointsBlock, SummaryBlock,
  ComparisonBlock, ProcessStepsBlock, ExampleBlock, CodeBlock,
  CalloutBlock, ParagraphBlock, TableBlock, QuizBlock,
} from "@/lib/ast/types";

// ─── Inline rendering ─────────────────────────────────────────────────────────

function esc(text: string): string {
  // Escape characters that alter markdown rendering in prose contexts.
  // We do NOT escape inside code spans or fenced blocks (handled separately).
  return text.replace(/([\\`*_[\]|])/g, "\\$1");
}

function inlines(nodes: InlineNode[]): string {
  return nodes.map(renderInline).join("");
}

function renderInline(node: InlineNode): string {
  switch (node.type) {
    case "text":        return esc(node.value);
    case "bold":        return `**${inlines(node.children)}**`;
    case "italic":      return `*${inlines(node.children)}*`;
    case "inline_code": return `\`${node.value}\``;
    case "link":        return `[${inlines(node.children)}](${node.href})`;
  }
}

// ─── Block emitters ───────────────────────────────────────────────────────────

function emitConcept(b: ConceptBlock): string[] {
  const out = [`### ${esc(b.title)}`, "", inlines(b.summary)];
  if (b.keyPoints?.length) {
    out.push("");
    b.keyPoints.forEach((kp) => out.push(`- ${inlines(kp)}`));
  }
  if (b.examples?.length) {
    out.push("", "**Examples:**");
    b.examples.forEach((ex) => out.push(`  - ${inlines(ex)}`));
  }
  return out;
}

function emitDefinition(b: DefinitionBlock): string[] {
  const term = b.aka?.length
    ? `**${esc(b.term)}** *(${b.aka.map(esc).join(", ")})*`
    : `**${esc(b.term)}**`;
  return [`${term} — ${inlines(b.meaning)}`];
}

function emitKeyPoints(b: KeyPointsBlock): string[] {
  const out: string[] = [];
  if (b.title) out.push(`**${esc(b.title)}**`, "");
  b.items.forEach((item, i) =>
    out.push(b.variant === "numbered" ? `${i + 1}. ${inlines(item)}` : `- ${inlines(item)}`)
  );
  return out;
}

function emitSummary(b: SummaryBlock): string[] {
  const heading = b.title ?? "Key Takeaways";
  const out = [`**${esc(heading)}**`, ""];
  b.points.forEach((p, i) => out.push(`${i + 1}. ${inlines(p)}`));
  if (b.takeaway) out.push("", `*${inlines(b.takeaway)}*`);
  return out;
}

function emitComparison(b: ComparisonBlock): string[] {
  const out: string[] = [];
  if (b.title) out.push(`**${esc(b.title)}**`, "");
  out.push(`| Attribute | ${esc(b.left.label)} | ${esc(b.right.label)} |`);
  out.push(`|---|---|---|`);
  b.rows.forEach((row) =>
    out.push(`| ${esc(row.attribute)} | ${inlines(row.left)} | ${inlines(row.right)} |`)
  );
  return out;
}

function emitProcessSteps(b: ProcessStepsBlock): string[] {
  const out: string[] = [];
  if (b.title) out.push(`**${esc(b.title)}**`, "");
  b.steps.forEach((step, i) => {
    out.push(`${i + 1}. **${esc(step.title)}**`);
    if (step.detail) out.push(`   ${inlines(step.detail)}`);
  });
  return out;
}

function emitExample(b: ExampleBlock): string[] {
  const label = b.caption ? `**Example: ${esc(b.caption)}**` : "**Example**";
  return [`> ${label}`, `> `, `> ${inlines(b.body)}`];
}

function emitCode(b: CodeBlock): string[] {
  const out: string[] = [];
  if (b.caption) out.push(`*${esc(b.caption)}*`, "");
  out.push(`\`\`\`${b.language}`, b.source, "```");
  return out;
}

const CALLOUT_LABEL: Record<string, string> = {
  note: "Note", tip: "Tip", warning: "Warning", important: "Important",
};

function emitCallout(b: CalloutBlock): string[] {
  const label = b.title ?? CALLOUT_LABEL[b.variant] ?? b.variant;
  return [`> **${esc(label)}:** ${inlines(b.body)}`];
}

function emitParagraph(b: ParagraphBlock): string[] {
  return [inlines(b.text)];
}

function emitTable(b: TableBlock): string[] {
  const out: string[] = [];
  if (b.title) out.push(`**${esc(b.title)}**`, "");
  out.push(`| ${b.columns.map((c) => esc(c.label)).join(" | ")} |`);
  out.push(`| ${b.columns.map(() => "---").join(" | ")} |`);
  b.rows.forEach((row) =>
    out.push(`| ${row.map((cell) => inlines(cell)).join(" | ")} |`)
  );
  return out;
}

function emitQuiz(b: QuizBlock): string[] {
  const out = [`**Q:** ${inlines(b.question)}`];
  if (b.hint) out.push(`*Hint: ${esc(b.hint)}*`);
  out.push(`**A:** ${inlines(b.answer)}`);
  return out;
}

function emitBlock(block: LeafBlock): string[] {
  switch (block.type) {
    case "concept":       return emitConcept(block);
    case "definition":    return emitDefinition(block);
    case "key_points":    return emitKeyPoints(block);
    case "summary":       return emitSummary(block);
    case "comparison":    return emitComparison(block);
    case "process_steps": return emitProcessSteps(block);
    case "example":       return emitExample(block);
    case "code":          return emitCode(block);
    case "callout":       return emitCallout(block);
    case "paragraph":     return emitParagraph(block);
    case "table":         return emitTable(block);
    case "quiz":          return emitQuiz(block);
  }
}

function emitSection(section: Section): string[] {
  const out: string[] = [`## ${esc(section.title)}`];
  if (section.intro?.length) out.push("", inlines(section.intro));
  for (const block of section.blocks) {
    out.push("", ...emitBlock(block));
  }
  return out;
}

// ─── Root ──────────────────────────────────────────────────────────────────────

export function generateMarkdown(ast: StudyNote): string {
  const out: string[] = [`# ${esc(ast.title)}`];

  if (ast.subject || ast.level) {
    const meta = [ast.subject, ast.level ? ast.level.charAt(0).toUpperCase() + ast.level.slice(1) : ""]
      .filter(Boolean)
      .join(" · ");
    out.push(`*${meta}*`);
  }

  if (ast.summary?.length) out.push("", inlines(ast.summary));

  for (const section of ast.sections) {
    out.push("", ...emitSection(section));
  }

  return out.join("\n").trimEnd() + "\n";
}

// ─── Stat helpers (used by MarkdownTab) ───────────────────────────────────────

export interface MarkdownStats {
  chars: number;
  lines: number;
  words: number;
}

export function markdownStats(md: string): MarkdownStats {
  return {
    chars: md.length,
    lines: md.split("\n").length,
    words: md.trim().split(/\s+/).filter(Boolean).length,
  };
}
