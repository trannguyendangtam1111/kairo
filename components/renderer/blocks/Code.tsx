"use client";

import { useState } from "react";
import type { CodeBlock } from "@/lib/ast/types";
import { useRenderer } from "../RendererContext";

export function Code({ node }: { node: CodeBlock }) {
  const { interactive } = useRenderer();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(node.source);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const lines = node.source.split("\n");
  const showNumbers = node.lineNumbers ?? false;

  return (
    <div className="rounded-xl border border-white/8 overflow-hidden animate-fade-in">
      {/* Header bar */}
      <div className="flex items-center justify-between bg-zinc-800/80 px-4 py-2 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          {/* Traffic-light dots */}
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-400/50" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/50" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/50" />
          </div>
          <span className="text-xs font-mono font-medium text-zinc-400">{node.language}</span>
          {node.caption && (
            <>
              <span className="text-zinc-700">·</span>
              <span className="text-xs text-zinc-500 truncate max-w-[200px]">{node.caption}</span>
            </>
          )}
        </div>
        {interactive && (
          <button
            onClick={copy}
            className="flex items-center gap-1.5 rounded px-2 py-0.5 text-xs text-zinc-500 hover:text-zinc-300 hover:bg-white/5 transition-colors"
          >
            {copied ? (
              <>
                <svg className="h-3 w-3 text-emerald-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 111.414-1.414L8.414 12.172l7.879-7.879a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                  <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
                </svg>
                Copy
              </>
            )}
          </button>
        )}
      </div>

      {/* Source */}
      <pre className="overflow-x-auto bg-zinc-900/80 text-sm font-mono leading-relaxed">
        {showNumbers ? (
          <table className="w-full border-collapse">
            <tbody>
              {lines.map((line, i) => (
                <tr key={i} className="group">
                  <td className="select-none pr-4 pl-4 py-0 text-right text-zinc-600 text-xs w-8 border-r border-white/5 group-hover:text-zinc-500">
                    {i + 1}
                  </td>
                  <td className="pl-4 pr-4 py-0 text-zinc-200">
                    <code>{line}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <code className="block p-4 text-zinc-200">{node.source}</code>
        )}
      </pre>
    </div>
  );
}
