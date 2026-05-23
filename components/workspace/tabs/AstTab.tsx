"use client";

import { useState } from "react";
import type { StudyNote } from "@/lib/ast/types";
import { AstTree } from "@/components/renderer/AstTree";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

interface Props {
  ast: StudyNote | null;
  loading?: boolean;
}

type ViewMode = "tree" | "json";

export function AstTab({ ast, loading }: Props) {
  const [mode, setMode]         = useState<ViewMode>("tree");
  const [copied, setCopied]     = useState(false);
  const [treeKey, setTreeKey]   = useState(0);

  if (loading) return <AstSkeleton />;
  if (!ast)    return <AstEmptyState />;

  const json = JSON.stringify(ast, null, 2);

  const copy = async () => {
    await navigator.clipboard.writeText(json);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  // Remounting AstTree with a new key collapses all nodes back to defaults
  const collapseAll = () => setTreeKey((k) => k + 1);

  const blockCount   = ast.sections.reduce((n, s) => n + s.blocks.length, 0);
  const sectionCount = ast.sections.length;

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/5 shrink-0 gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <StatChip label="sections" value={sectionCount} color="text-blue-400" />
          <StatChip label="blocks"   value={blockCount}   color="text-emerald-400" />

          {/* View toggle */}
          <div className="flex items-center rounded-lg border border-white/8 overflow-hidden">
            <ModeButton active={mode === "tree"} onClick={() => setMode("tree")}>
              <svg className="h-3 w-3 mr-1" viewBox="0 0 20 20" fill="currentColor">
                <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
              </svg>
              Tree
            </ModeButton>
            <ModeButton active={mode === "json"} onClick={() => setMode("json")}>
              <svg className="h-3 w-3 mr-1" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M2 5a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V5zm3.293 1.293a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 01-1.414-1.414L7.586 10 5.293 7.707a1 1 0 010-1.414zM11 12a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
              </svg>
              JSON
            </ModeButton>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {mode === "tree" && (
            <Button variant="ghost" size="sm" onClick={collapseAll} aria-label="Collapse all tree nodes">
              Collapse all
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={copy} aria-label="Copy AST JSON to clipboard">
            {copied ? "Copied" : "Copy JSON"}
          </Button>
        </div>
      </div>

      {/* Legend row (tree mode only) */}
      {mode === "tree" && (
        <div className="flex items-center gap-2 px-4 py-2 border-b border-white/4 bg-zinc-900/30 shrink-0 overflow-x-auto">
          <span className="text-[10px] text-zinc-700 shrink-0">types:</span>
          {[
            ["study_note", "bg-violet-600/20 text-violet-300 border-violet-500/25"],
            ["section",    "bg-blue-600/20 text-blue-300 border-blue-500/25"],
            ["concept",    "bg-emerald-600/20 text-emerald-300 border-emerald-500/25"],
            ["process",    "bg-sky-600/20 text-sky-300 border-sky-500/25"],
            ["code",       "bg-indigo-600/20 text-indigo-300 border-indigo-500/25"],
          ].map(([label, cls]) => (
            <span key={label} className={cn("rounded border px-1.5 py-0.5 text-[10px] font-mono shrink-0", cls)}>
              {label}
            </span>
          ))}
          <span className="text-[10px] text-zinc-700 shrink-0 ml-1">+ more</span>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-auto min-h-0">
        {mode === "tree" ? (
          <AstTree key={treeKey} ast={ast} />
        ) : (
          <pre className="px-6 py-4 text-xs font-mono text-zinc-300 leading-relaxed">
            <JsonHighlight json={json} />
          </pre>
        )}
      </div>
    </div>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function StatChip({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <span className="text-xs font-mono">
      <span className={cn("font-semibold", color)}>{value}</span>
      <span className="text-zinc-600"> {label}</span>
    </span>
  );
}

function ModeButton({ active, onClick, children }: {
  active: boolean; onClick: () => void; children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center px-2.5 py-1.5 text-xs font-medium transition-colors",
        active ? "bg-white/8 text-zinc-200" : "text-zinc-500 hover:text-zinc-300"
      )}
    >
      {children}
    </button>
  );
}

function JsonHighlight({ json }: { json: string }) {
  const highlighted = json.replace(
    /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
    (match) => {
      if (/^"/.test(match)) {
        if (/:$/.test(match)) return `<span class="text-violet-400">${match}</span>`;
        return `<span class="text-emerald-400">${match}</span>`;
      }
      if (/true|false/.test(match)) return `<span class="text-amber-400">${match}</span>`;
      if (/null/.test(match))       return `<span class="text-zinc-500">${match}</span>`;
      return `<span class="text-blue-400">${match}</span>`;
    }
  );
  // Safe: injecting span tags around substrings of JSON.stringify output only.
  return <code dangerouslySetInnerHTML={{ __html: highlighted }} />;
}

function AstSkeleton() {
  return (
    <div className="px-5 py-4 space-y-2 animate-pulse">
      {[...Array(22)].map((_, i) => (
        <div
          key={i}
          className="h-3 rounded bg-zinc-800"
          style={{ width: `${20 + (i % 9) * 8}%`, marginLeft: `${(i % 4) * 12}px` }}
        />
      ))}
    </div>
  );
}

function AstEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full py-20 text-center px-6">
      <div className="w-10 h-10 rounded-xl bg-violet-600/10 border border-violet-500/20 flex items-center justify-center mb-4">
        <svg className="w-5 h-5 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
        </svg>
      </div>
      <p className="text-sm font-semibold text-zinc-300 mb-1.5">Semantic AST Inspector</p>
      <p className="text-xs text-zinc-600 max-w-xs leading-relaxed">
        After generation, inspect the full semantic tree — every block type, field, and inline node — or view the raw JSON output.
      </p>
    </div>
  );
}
