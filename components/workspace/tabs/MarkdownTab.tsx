"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { markdownStats } from "@/lib/markdown";
import { cn } from "@/lib/utils";

interface Props {
  markdown: string | null;
  derived?: boolean;
  loading?: boolean;
}

export function MarkdownTab({ markdown, derived = false, loading }: Props) {
  const [copied, setCopied] = useState(false);
  const stats = useMemo(() => (markdown ? markdownStats(markdown) : null), [markdown]);

  if (loading) return <MarkdownSkeleton />;
  if (!markdown || !stats) return <MarkdownEmptyState />;

  const copy = async () => {
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const download = () => {
    const blob = new Blob([markdown], { type: "text/markdown" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = "study-notes.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/5 shrink-0 gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <StatChip value={stats.lines} label="lines" />
          <StatChip value={stats.words} label="words" />
          <StatChip value={stats.chars} label="chars" />
          {derived && (
            <span className="rounded-full bg-amber-950/40 border border-amber-500/20 px-2 py-0.5 text-[10px] text-amber-400/80 font-mono">
              derived from AST
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button variant="ghost" size="sm" onClick={download} aria-label="Download markdown file">
            <svg className="h-3 w-3 mr-1.5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
            Download
          </Button>
          <Button variant="ghost" size="sm" onClick={copy} aria-label="Copy markdown to clipboard">
            {copied ? (
              <>
                <svg className="h-3 w-3 mr-1.5 text-emerald-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 111.414-1.414L8.414 12.172l7.879-7.879a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <svg className="h-3 w-3 mr-1.5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                  <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
                </svg>
                Copy
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-auto min-h-0">
        <MarkdownSource markdown={markdown} />
      </div>
    </div>
  );
}

// ─── Syntax-aware line renderer ───────────────────────────────────────────────

function MarkdownSource({ markdown }: { markdown: string }) {
  const lines = markdown.split("\n");
  return (
    <div className="py-2">
      <table className="w-full border-collapse">
        <tbody>
          {lines.map((line, i) => (
            <tr key={i} className="group hover:bg-white/2">
              <td className="select-none text-right pr-4 pl-4 py-px text-[10px] font-mono text-zinc-700 w-10 tabular-nums group-hover:text-zinc-500 align-top">
                {i + 1}
              </td>
              <td className="pr-6 py-px align-top">
                <MarkdownLine line={line} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MarkdownLine({ line }: { line: string }) {
  // Heading
  if (/^#{1,6}\s/.test(line)) {
    const hashes = (line.match(/^#+/) ?? [""])[0];
    const level  = hashes.length;
    const size   = level === 1 ? "text-sm font-bold text-zinc-100"
                 : level === 2 ? "text-xs font-semibold text-zinc-200"
                 : "text-xs font-medium text-zinc-300";
    return (
      <span className={cn("font-mono", size)}>
        <span className="text-violet-500">{hashes} </span>
        {line.slice(level + 1)}
      </span>
    );
  }

  // Fenced code fence
  if (line.startsWith("```")) {
    return <span className="font-mono text-xs text-indigo-400">{line}</span>;
  }

  // Blockquote
  if (line.startsWith(">")) {
    return (
      <span className="font-mono text-xs">
        <span className="text-amber-500">{">"}</span>
        <span className="text-zinc-400">{line.slice(1)}</span>
      </span>
    );
  }

  // Table row
  if (line.startsWith("|")) {
    return <span className="font-mono text-xs text-cyan-400/80">{line}</span>;
  }

  // Table separator
  if (/^\|?-{3,}/.test(line)) {
    return <span className="font-mono text-xs text-zinc-600">{line}</span>;
  }

  // List item
  const listMatch = line.match(/^(\s*(?:\d+\.|[-*+]))\s/);
  if (listMatch) {
    const marker = listMatch[1];
    return (
      <span className="font-mono text-xs">
        <span className="text-violet-400">{marker} </span>
        <MarkdownInline text={line.slice(marker.length + 1)} />
      </span>
    );
  }

  // Empty
  if (line.trim() === "") return <span className="font-mono text-xs"> </span>;

  // Prose
  return <span className="font-mono text-xs text-zinc-300"><MarkdownInline text={line} /></span>;
}

// Inline: **bold**, `code`, *italic* — no multiline, no dotAll needed
function MarkdownInline({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let rest = text;
  let key  = 0;

  while (rest.length > 0) {
    // Bold **...**
    const bold = rest.match(/^([\s\S]*?)\*\*([\s\S]*?)\*\*/);
    if (bold) {
      if (bold[1]) parts.push(<span key={key++} className="text-zinc-400">{bold[1]}</span>);
      parts.push(<strong key={key++} className="font-semibold text-zinc-100">{bold[2]}</strong>);
      rest = rest.slice(bold[0].length);
      continue;
    }

    // Inline code `...`
    const code = rest.match(/^([\s\S]*?)`([^`]+)`/);
    if (code) {
      if (code[1]) parts.push(<span key={key++} className="text-zinc-400">{code[1]}</span>);
      parts.push(<code key={key++} className="text-violet-300 bg-zinc-800/60 rounded px-0.5 text-[0.9em]">{code[2]}</code>);
      rest = rest.slice(code[0].length);
      continue;
    }

    // Italic *...*
    const italic = rest.match(/^([\s\S]*?)\*([\s\S]*?)\*/);
    if (italic) {
      if (italic[1]) parts.push(<span key={key++} className="text-zinc-400">{italic[1]}</span>);
      parts.push(<em key={key++} className="italic text-zinc-300">{italic[2]}</em>);
      rest = rest.slice(italic[0].length);
      continue;
    }

    parts.push(<span key={key++} className="text-zinc-300">{rest}</span>);
    break;
  }

  return <>{parts}</>;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function StatChip({ value, label }: { value: number; label: string }) {
  return (
    <span className="text-xs text-zinc-600 font-mono tabular-nums">
      <span className="text-zinc-400">{value.toLocaleString()}</span> {label}
    </span>
  );
}

function MarkdownSkeleton() {
  return (
    <div className="px-6 py-4 space-y-2 animate-pulse">
      {[...Array(18)].map((_, i) => (
        <div key={i} className="h-3 rounded bg-zinc-800" style={{ width: `${50 + (i % 5) * 10}%` }} />
      ))}
    </div>
  );
}

function MarkdownEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full py-20 text-center px-6">
      <div className="w-10 h-10 rounded-xl bg-zinc-800/80 border border-white/8 flex items-center justify-center mb-4">
        <svg className="w-5 h-5 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
        </svg>
      </div>
      <p className="text-sm font-semibold text-zinc-300 mb-1.5">Exportable Markdown</p>
      <p className="text-xs text-zinc-600 max-w-xs leading-relaxed">
        Markdown is compiled deterministically from the AST — copy it, download it, or paste it anywhere.
      </p>
    </div>
  );
}
