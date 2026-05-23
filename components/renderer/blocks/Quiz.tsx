"use client";

import { useState } from "react";
import type { QuizBlock } from "@/lib/ast/types";
import { InlineRenderer } from "../InlineRenderer";
import { useRenderer } from "../RendererContext";
import { cn } from "@/lib/utils";

export function Quiz({ node }: { node: QuizBlock }) {
  const { interactive } = useRenderer();
  const [revealed, setReveal] = useState(false);

  return (
    <div className="rounded-xl border border-white/8 bg-zinc-900/50 overflow-hidden">
      {/* Question */}
      <div className="px-5 py-4 space-y-2">
        <div className="flex items-center gap-2">
          <span className="flex h-4 w-4 items-center justify-center rounded bg-blue-600/20 text-[9px] font-bold text-blue-400">Q</span>
          <span className="text-xs font-semibold text-blue-400 uppercase tracking-wide">Question</span>
        </div>
        <p className="text-sm text-zinc-100 leading-relaxed font-medium">
          <InlineRenderer nodes={node.question} />
        </p>
        {node.hint && (
          <p className="text-xs text-zinc-500 italic">Hint: {node.hint}</p>
        )}
      </div>

      {/* Divider + reveal */}
      <div className="border-t border-white/5">
        {interactive && !revealed ? (
          <button
            onClick={() => setReveal(true)}
            className="w-full px-5 py-3 flex items-center gap-2 text-xs text-zinc-500 hover:text-zinc-300 hover:bg-white/3 transition-colors group"
          >
            <svg className="h-3.5 w-3.5 group-hover:text-violet-400 transition-colors" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd" />
              <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
            </svg>
            Reveal answer
          </button>
        ) : (
          <div
            className={cn(
              "px-5 py-4 space-y-2",
              !interactive && "opacity-60"
            )}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-4 w-4 items-center justify-center rounded bg-emerald-600/20 text-[9px] font-bold text-emerald-400">A</span>
                <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wide">Answer</span>
              </div>
              {interactive && revealed && (
                <button
                  onClick={() => setReveal(false)}
                  className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
                >
                  Hide
                </button>
              )}
            </div>
            <p className="text-sm text-zinc-200 leading-relaxed">
              <InlineRenderer nodes={node.answer} />
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
