import React from "react";
import type { LeafBlock, Section, StudyNote } from "@/lib/ast/types";
import { normalizeStudyNote } from "@/lib/ast/normalize";
import type { RendererConfig } from "./RendererContext";
import { RendererProvider } from "./RendererContext";
import { InlineRenderer } from "./InlineRenderer";
import { BLOCK_REGISTRY } from "./registry";
import { Unknown } from "./blocks/Unknown";
import { SafeBlock } from "./SafeBlock";
import { cn } from "@/lib/utils";

// ─── Leaf dispatcher ───────────────────────────────────────────────────────────

function LeafBlockRenderer({ node }: { node: LeafBlock }) {
  // The registry is typed as BlockRegistry (BlockType → ComponentType<{node: B}>),
  // but we index it dynamically. We cast through unknown to satisfy TS here
  // while keeping the registry definition fully type-safe.
  const Component =
    (BLOCK_REGISTRY[node.type] as React.ComponentType<{ node: LeafBlock }>) ?? Unknown;
  return (
    <SafeBlock label={`block:${node.type}`}>
      <Component node={node} />
    </SafeBlock>
  );
}

// ─── Section renderer ──────────────────────────────────────────────────────────

function SectionRenderer({ node, index }: { node: Section; index: number }) {
  return (
    <section id={node.id} className="space-y-4 scroll-mt-4">
      {/* Section header */}
      <div className="flex items-center gap-3 py-1.5">
        <span className="text-[10px] font-mono text-zinc-700 tabular-nums select-none">
          {String(index + 1).padStart(2, "0")}
        </span>
        <h2 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-widest">
          {node.title}
        </h2>
        <div className="flex-1 h-px bg-gradient-to-r from-white/10 to-transparent" />
      </div>

      {node.intro && (
        <p className="text-sm text-zinc-500 leading-relaxed -mt-1">
          <InlineRenderer nodes={node.intro} />
        </p>
      )}

      <div className="space-y-3">
        {node.blocks.map((block, i) => (
          <LeafBlockRenderer key={block.id ?? i} node={block} />
        ))}
      </div>
    </section>
  );
}

// ─── Level badge ───────────────────────────────────────────────────────────────

const LEVEL_STYLE = {
  beginner:     "bg-emerald-950/40 text-emerald-400 border-emerald-500/20",
  intermediate: "bg-amber-950/40  text-amber-400  border-amber-500/20",
  advanced:     "bg-red-950/40    text-red-400    border-red-500/20",
} as const;

// ─── Root renderer ─────────────────────────────────────────────────────────────

interface BlockRendererProps {
  /** Accepted as `unknown` at runtime: we re-normalize defensively so this
   *  component is safe regardless of where the AST originates. */
  ast: StudyNote | unknown;
  config?: Partial<RendererConfig>;
}

export function BlockRenderer({ ast, config }: BlockRendererProps) {
  // Defensive re-normalization.  In the normal flow `ast` is already normalized
  // by `useTransform`.  But this component is also reachable from the mock-data
  // path, tests, and Storybook-like previews, so we accept any shape and harden
  // the entry point.  Normalization is cheap and idempotent on well-formed input.
  const safeAst: StudyNote = normalizeStudyNote(ast);

  return (
    <RendererProvider config={config}>
      <article className={cn("space-y-8 max-w-none")}>
        {/* Document header */}
        <header className="space-y-3 pb-6 border-b border-white/8">
          <div className="flex items-center gap-2 flex-wrap">
            {safeAst.subject && (
              <span className="text-xs text-zinc-500">{safeAst.subject}</span>
            )}
            {safeAst.subject && safeAst.level && <span className="text-zinc-700">·</span>}
            {safeAst.level && (
              <span
                className={cn(
                  "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                  LEVEL_STYLE[safeAst.level],
                )}
              >
                {safeAst.level}
              </span>
            )}
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-zinc-50 leading-tight">
            {safeAst.title}
          </h1>

          {safeAst.summary && (
            <p className="text-sm text-zinc-400 leading-relaxed max-w-2xl">
              <InlineRenderer nodes={safeAst.summary} />
            </p>
          )}

          {/* Section map (mini TOC) */}
          {safeAst.sections.length > 2 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-1">
              {safeAst.sections.map((s, i) => (
                <a
                  key={i}
                  href={s.id ? `#${s.id}` : undefined}
                  className="rounded-md bg-zinc-800/60 border border-white/5 px-2.5 py-1 text-xs text-zinc-500 hover:text-zinc-300 hover:border-white/10 transition-colors"
                >
                  {s.title}
                </a>
              ))}
            </div>
          )}
        </header>

        {/* Sections — each one boundary-protected so a single failure can't
            take down the whole document. */}
        {safeAst.sections.map((section, i) => (
          <SafeBlock key={section.id ?? i} label={`section:${section.title}`}>
            <SectionRenderer node={section} index={i} />
          </SafeBlock>
        ))}
      </article>
    </RendererProvider>
  );
}
