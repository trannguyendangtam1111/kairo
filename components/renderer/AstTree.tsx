"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { StudyNote, Section, LeafBlock, InlineNode } from "@/lib/ast/types";

// ─── Type badge colors ─────────────────────────────────────────────────────────

const TYPE_COLORS: Record<string, string> = {
  study_note:    "bg-violet-600/20 text-violet-300 border-violet-500/25",
  section:       "bg-blue-600/20   text-blue-300   border-blue-500/25",
  concept:       "bg-emerald-600/20 text-emerald-300 border-emerald-500/25",
  definition:    "bg-emerald-600/15 text-emerald-400 border-emerald-500/20",
  key_points:    "bg-cyan-600/20   text-cyan-300   border-cyan-500/25",
  summary:       "bg-violet-600/15 text-violet-400 border-violet-500/20",
  comparison:    "bg-cyan-600/15   text-cyan-400   border-cyan-500/20",
  process_steps: "bg-sky-600/20    text-sky-300    border-sky-500/25",
  example:       "bg-amber-600/20  text-amber-300  border-amber-500/25",
  code:          "bg-indigo-600/20 text-indigo-300 border-indigo-500/25",
  callout:       "bg-amber-600/15  text-amber-400  border-amber-500/20",
  paragraph:     "bg-zinc-700/40   text-zinc-400   border-zinc-600/25",
  table:         "bg-cyan-600/15   text-cyan-400   border-cyan-500/20",
  quiz:          "bg-pink-600/20   text-pink-300   border-pink-500/25",
  // inline
  text:          "bg-zinc-800 text-zinc-500 border-zinc-700/40",
  bold:          "bg-zinc-800 text-zinc-400 border-zinc-700/40",
  italic:        "bg-zinc-800 text-zinc-400 border-zinc-700/40",
  inline_code:   "bg-zinc-800 text-zinc-400 border-zinc-700/40",
  link:          "bg-zinc-800 text-zinc-400 border-zinc-700/40",
};

function TypeBadge({ type }: { type: string }) {
  const color = TYPE_COLORS[type] ?? "bg-zinc-800 text-zinc-400 border-zinc-700";
  return (
    <span className={cn("rounded border px-1.5 py-0.5 text-[10px] font-mono font-medium", color)}>
      {type}
    </span>
  );
}

// ─── Inline text preview (collapsed summary of InlineNode[]) ─────────────────

function inlinePreview(nodes: InlineNode[], maxLen = 60): string {
  function text(n: InlineNode): string {
    switch (n.type) {
      case "text":        return n.value;
      case "bold":        return n.children.map(text).join("");
      case "italic":      return n.children.map(text).join("");
      case "inline_code": return n.value;
      case "link":        return n.children.map(text).join("");
    }
  }
  const full = nodes.map(text).join("");
  return full.length > maxLen ? full.slice(0, maxLen) + "…" : full;
}

// ─── Collapsible tree node ─────────────────────────────────────────────────────

interface TreeNodeProps {
  type: string;
  label?: string;
  previewText?: string;
  childCount?: number;
  depth?: number;
  defaultOpen?: boolean;
  children?: React.ReactNode;
}

function TreeNode({
  type, label, previewText, childCount, depth = 0, defaultOpen = true, children,
}: TreeNodeProps) {
  const [open, setOpen] = useState(defaultOpen);
  const hasChildren = !!children;

  return (
    <div className="font-mono text-xs">
      <div
        className={cn(
          "flex items-center gap-1.5 rounded px-2 py-1 group transition-colors",
          hasChildren && "cursor-pointer hover:bg-white/3",
          depth === 0 && "py-1.5"
        )}
        style={{ paddingLeft: `${8 + depth * 16}px` }}
        onClick={() => hasChildren && setOpen((o) => !o)}
      >
        {/* Collapse arrow */}
        {hasChildren ? (
          <svg
            className={cn("h-2.5 w-2.5 shrink-0 text-zinc-600 transition-transform", open && "rotate-90")}
            viewBox="0 0 20 20" fill="currentColor"
          >
            <path fillRule="evenodd" d="M7.293 4.293a1 1 0 011.414 0L14 9.586a1 1 0 010 1.414L8.707 16.707a1 1 0 01-1.414-1.414L11.586 10 7.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        ) : (
          <span className="h-2.5 w-2.5 shrink-0" />
        )}

        <TypeBadge type={type} />

        {label && (
          <span className="text-zinc-300 truncate max-w-[200px]">{label}</span>
        )}

        {previewText && !label && (
          <span className="text-zinc-500 truncate max-w-[280px] italic">{previewText}</span>
        )}

        {childCount !== undefined && !open && (
          <span className="text-zinc-700 ml-1">{childCount} item{childCount !== 1 ? "s" : ""}</span>
        )}
      </div>

      {open && children && (
        <div>{children}</div>
      )}
    </div>
  );
}

// ─── Primitive field row ───────────────────────────────────────────────────────

function Field({ name, value, depth }: { name: string; value: string | number | boolean; depth: number }) {
  return (
    <div
      className="flex items-center gap-1.5 px-2 py-0.5"
      style={{ paddingLeft: `${8 + depth * 16}px` }}
    >
      <span className="h-2.5 w-2.5 shrink-0" />
      <span className="text-[10px] font-mono text-zinc-600 w-24 shrink-0">{name}</span>
      <span className="text-[10px] font-mono text-emerald-400 truncate max-w-[220px]">
        {JSON.stringify(value)}
      </span>
    </div>
  );
}

// ─── Inline nodes subtree ─────────────────────────────────────────────────────

function InlineField({ name, nodes, depth }: { name: string; nodes: InlineNode[]; depth: number }) {
  const preview = inlinePreview(nodes);
  return (
    <div
      className="flex items-center gap-1.5 px-2 py-0.5"
      style={{ paddingLeft: `${8 + depth * 16}px` }}
    >
      <span className="h-2.5 w-2.5 shrink-0" />
      <span className="text-[10px] font-mono text-zinc-600 w-24 shrink-0">{name}</span>
      <span className="text-[10px] font-mono text-amber-400/80 italic truncate max-w-[220px]">
        "{preview}"
      </span>
    </div>
  );
}

// ─── Block node renderers ─────────────────────────────────────────────────────

function BlockNode({ block, depth }: { block: LeafBlock; depth: number }) {
  switch (block.type) {
    case "concept":
      return (
        <TreeNode type="concept" label={block.title} depth={depth} defaultOpen={false}>
          <InlineField name="summary"   nodes={block.summary} depth={depth + 1} />
          {block.keyPoints && <Field name="keyPoints" value={`[${block.keyPoints.length} items]`} depth={depth + 1} />}
          {block.importance && <Field name="importance" value={block.importance} depth={depth + 1} />}
        </TreeNode>
      );

    case "definition":
      return (
        <TreeNode type="definition" label={block.term} depth={depth} defaultOpen={false}>
          <InlineField name="meaning" nodes={block.meaning} depth={depth + 1} />
          {block.aka && <Field name="aka" value={block.aka.join(", ")} depth={depth + 1} />}
        </TreeNode>
      );

    case "key_points":
      return (
        <TreeNode type="key_points" label={block.title} depth={depth}
          childCount={block.items.length} defaultOpen={false}>
          {block.items.map((item, i) => (
            <InlineField key={i} name={`[${i}]`} nodes={item} depth={depth + 1} />
          ))}
        </TreeNode>
      );

    case "summary":
      return (
        <TreeNode type="summary" label={block.title ?? "Key Takeaways"} depth={depth}
          childCount={block.points.length} defaultOpen={false}>
          {block.points.map((p, i) => (
            <InlineField key={i} name={`[${i}]`} nodes={p} depth={depth + 1} />
          ))}
          {block.takeaway && <InlineField name="takeaway" nodes={block.takeaway} depth={depth + 1} />}
        </TreeNode>
      );

    case "comparison":
      return (
        <TreeNode type="comparison" label={block.title} depth={depth}
          childCount={block.rows.length} defaultOpen={false}>
          <Field name="left"  value={block.left.label}  depth={depth + 1} />
          <Field name="right" value={block.right.label} depth={depth + 1} />
          {block.rows.map((row, i) => (
            <Field key={i} name={`row[${i}]`} value={row.attribute} depth={depth + 1} />
          ))}
        </TreeNode>
      );

    case "process_steps":
      return (
        <TreeNode type="process_steps" label={block.title} depth={depth}
          childCount={block.steps.length} defaultOpen={false}>
          {block.steps.map((step, i) => (
            <Field key={i} name={`[${i}]`} value={step.title} depth={depth + 1} />
          ))}
        </TreeNode>
      );

    case "example":
      return (
        <TreeNode type="example" depth={depth} previewText={inlinePreview(block.body, 50)} defaultOpen={false}>
          {block.caption && <Field name="caption" value={block.caption} depth={depth + 1} />}
          <InlineField name="body" nodes={block.body} depth={depth + 1} />
        </TreeNode>
      );

    case "code":
      return (
        <TreeNode type="code" label={block.language} depth={depth} defaultOpen={false}>
          {block.caption && <Field name="caption" value={block.caption} depth={depth + 1} />}
          <Field name="lines" value={block.source.split("\n").length} depth={depth + 1} />
          {block.lineNumbers !== undefined && (
            <Field name="lineNumbers" value={block.lineNumbers} depth={depth + 1} />
          )}
        </TreeNode>
      );

    case "callout":
      return (
        <TreeNode type="callout" label={block.title ?? block.variant} depth={depth} defaultOpen={false}>
          <Field name="variant" value={block.variant} depth={depth + 1} />
          <InlineField name="body" nodes={block.body} depth={depth + 1} />
        </TreeNode>
      );

    case "paragraph":
      return (
        <TreeNode type="paragraph" previewText={inlinePreview(block.text)} depth={depth} defaultOpen={false}>
          <InlineField name="text" nodes={block.text} depth={depth + 1} />
        </TreeNode>
      );

    case "table":
      return (
        <TreeNode type="table" label={block.title} depth={depth}
          childCount={block.rows.length} defaultOpen={false}>
          <Field name="columns" value={block.columns.map((c) => c.label).join(", ")} depth={depth + 1} />
          <Field name="rows"    value={block.rows.length} depth={depth + 1} />
        </TreeNode>
      );

    case "quiz":
      return (
        <TreeNode type="quiz" previewText={inlinePreview(block.question)} depth={depth} defaultOpen={false}>
          <InlineField name="question" nodes={block.question} depth={depth + 1} />
          <InlineField name="answer"   nodes={block.answer}   depth={depth + 1} />
          {block.hint && <Field name="hint" value={block.hint} depth={depth + 1} />}
        </TreeNode>
      );
  }
}

// ─── Section node ──────────────────────────────────────────────────────────────

function SectionNode({ section, depth }: { section: Section; depth: number }) {
  return (
    <TreeNode type="section" label={section.title} depth={depth}
      childCount={section.blocks.length} defaultOpen={true}>
      {section.intro && (
        <InlineField name="intro" nodes={section.intro} depth={depth + 1} />
      )}
      {section.blocks.map((block, i) => (
        <BlockNode key={block.id ?? i} block={block} depth={depth + 1} />
      ))}
    </TreeNode>
  );
}

// ─── Root ──────────────────────────────────────────────────────────────────────

export function AstTree({ ast }: { ast: StudyNote }) {
  return (
    <div className="py-3 select-text">
      <TreeNode type="study_note" label={ast.title} depth={0} defaultOpen={true}>
        {ast.subject  && <Field name="subject" value={ast.subject} depth={1} />}
        {ast.level    && <Field name="level"   value={ast.level}   depth={1} />}
        {ast.summary  && <InlineField name="summary" nodes={ast.summary} depth={1} />}
        {ast.sections.map((section, i) => (
          <SectionNode key={section.id ?? i} section={section} depth={1} />
        ))}
      </TreeNode>
    </div>
  );
}
