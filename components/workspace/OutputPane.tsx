"use client";

import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import type { TransformState } from "@/lib/hooks/useTransform";
import { generateMarkdown } from "@/lib/markdown";
import { RenderedTab }   from "./tabs/RenderedTab";
import { MarkdownTab }   from "./tabs/MarkdownTab";
import { AstTab }        from "./tabs/AstTab";
import { ProcessingTab } from "./tabs/ProcessingTab";
import { StageIndicator } from "./StageIndicator";

type TabId = "rendered" | "markdown" | "ast" | "processing";

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  {
    id: "rendered",
    label: "Rendered",
    icon: (
      <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
      </svg>
    ),
  },
  {
    id: "markdown",
    label: "Markdown",
    icon: (
      <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M2 5a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V5zm3.293 1.293a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 01-1.414-1.414L7.586 10 5.293 7.707a1 1 0 010-1.414zM11 12a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
      </svg>
    ),
  },
  {
    id: "ast",
    label: "AST",
    icon: (
      <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor">
        <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
      </svg>
    ),
  },
  {
    id: "processing",
    label: "Pipeline",
    icon: (
      <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
      </svg>
    ),
  },
];

export function OutputPane({ state }: { state: TransformState }) {
  const [activeTab, setActiveTab] = useState<TabId>("rendered");

  const isLoading = state.status === "running";
  const isFailed  = state.status === "failed";
  const hasData   = state.status === "completed" || state.ast !== null;

  // ── Auto tab-switching ────────────────────────────────────────────────────
  // When processing starts: show Pipeline so the user watches real progress.
  useEffect(() => {
    if (isLoading) setActiveTab("processing");
  }, [isLoading]);

  // When processing completes: give the user 1.2 s to see the finished pipeline,
  // then reveal the rendered study notes.
  useEffect(() => {
    if (state.status === "completed" && state.ast) {
      const t = setTimeout(() => setActiveTab("rendered"), 1200);
      return () => clearTimeout(t);
    }
  }, [state.status, state.ast]);

  // ── Markdown sync point ───────────────────────────────────────────────────
  // Prefer backend-generated markdown; derive from AST only as a fallback.
  const displayMarkdown = useMemo(() => {
    if (state.markdown) return { text: state.markdown, derived: false };
    if (state.ast)      return { text: generateMarkdown(state.ast), derived: true };
    return null;
  }, [state.markdown, state.ast]);

  return (
    <div className="flex flex-col h-full">

      {/* ── Tab bar ──────────────────────────────────────────────────────── */}
      <div className="shrink-0 border-b border-white/8" role="tablist" aria-label="Output views">
        <div className="flex items-stretch px-2">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium transition-colors border-b-2 -mb-px",
                  isActive
                    ? "text-zinc-100 border-violet-500"
                    : "text-zinc-500 border-transparent hover:text-zinc-300",
                )}
              >
                <span className={cn("transition-colors", isActive ? "text-violet-400" : "text-zinc-600")}>
                  {tab.icon}
                </span>
                {tab.label}

                {/* Live pulse on Pipeline tab while processing */}
                {tab.id === "processing" && isLoading && (
                  <span className="absolute top-2 right-1 h-1.5 w-1.5 rounded-full bg-violet-500 animate-pulse" />
                )}
                {/* Derived-from-AST badge on Markdown tab */}
                {tab.id === "markdown" && displayMarkdown?.derived && hasData && (
                  <span
                    className="ml-0.5 h-1.5 w-1.5 rounded-full bg-amber-500/60 inline-block"
                    title="Derived from AST"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Stage progress strip — shown once processing has started */}
        {(isLoading || hasData || isFailed) && (
          <div className="px-4 py-2">
            <StageIndicator stages={state.stages} />
          </div>
        )}
      </div>

      {/* ── Error banner ─────────────────────────────────────────────────── */}
      {isFailed && state.error && (
        <div className="shrink-0 mx-4 mt-3 rounded-xl bg-red-950/40 border border-red-500/20 px-4 py-3 space-y-1.5">
          <p className="text-xs font-semibold text-red-400">Pipeline failed</p>
          <p className="text-xs text-zinc-400 leading-relaxed">{state.error}</p>
          {state.validationErrors && state.validationErrors.length > 0 && (
            <details className="group">
              <summary className="text-xs text-zinc-600 cursor-pointer hover:text-zinc-400 list-none select-none">
                {state.validationErrors.length} validation error
                {state.validationErrors.length !== 1 ? "s" : ""} — click to expand
              </summary>
              <ul className="mt-1.5 space-y-0.5">
                {state.validationErrors.map((e, i) => (
                  <li key={i} className="text-[10px] font-mono text-zinc-500">{e}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}

      {/* ── Representation panels ─────────────────────────────────────────
          All kept mounted so markdown is never re-derived on tab switch.  */}
      <div className="flex-1 overflow-auto min-h-0 relative">
        <Panel active={activeTab === "rendered"}>
          <RenderedTab ast={state.ast} loading={isLoading} />
        </Panel>
        <Panel active={activeTab === "markdown"}>
          <MarkdownTab
            markdown={displayMarkdown?.text ?? null}
            derived={displayMarkdown?.derived}
            loading={isLoading && !displayMarkdown}
          />
        </Panel>
        <Panel active={activeTab === "ast"}>
          <AstTab ast={state.ast} loading={isLoading} />
        </Panel>
        <Panel active={activeTab === "processing"}>
          <ProcessingTab stages={state.stages} aiMetadata={state.aiMetadata ?? undefined} />
        </Panel>
      </div>
    </div>
  );
}

function Panel({ active, children }: { active: boolean; children: React.ReactNode }) {
  return (
    <div className={cn(
      "h-full transition-opacity duration-150",
      active ? "block opacity-100" : "hidden opacity-0"
    )}>
      {children}
    </div>
  );
}
