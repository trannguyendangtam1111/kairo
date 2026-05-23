"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

interface InputPaneProps {
  onGenerate: (
    rawText: string,
    semanticInstructions: string,
    styleInstructions: string,
  ) => void;
  onUseMock: () => void;
  isRunning: boolean;
  onCancel: () => void;
  failed?: boolean;
  error?: string | null;
}

const PLACEHOLDER_NOTES = `jwt refresh token redis blacklist

access token short lived, refresh token long lived
store in httpOnly cookie not localStorage
rotation strategy - single use
jti claim for revocation
redis SET with TTL = remaining token validity`;

const PLACEHOLDER_SEMANTIC = `Focus on security implications and trade-offs between approaches.`;
const PLACEHOLDER_STYLE = `Explain clearly for a mid-level backend developer.`;

export function InputPane({ onGenerate, onUseMock, isRunning, onCancel, failed, error }: InputPaneProps) {
  const [rawText, setRawText]                    = useState("");
  const [semanticInstructions, setSemanticInstr] = useState("");
  const [styleInstructions, setStyleInstr]       = useState("");

  const charCount   = rawText.length;
  const canGenerate = rawText.trim().length > 0;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-white/8 shrink-0">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100 tracking-tight">Raw Notes</h2>
          <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">Paste notes, fragments, or keywords</p>
        </div>
        <Button variant="ghost" size="sm" onClick={onUseMock} disabled={isRunning}>
          Load example
        </Button>
      </div>

      {/* Error banner */}
      {failed && (
        <div className="mx-4 mt-3 rounded-xl px-4 py-3 bg-red-950/40 border border-red-500/20 shrink-0 flex items-start gap-2.5">
          <svg className="h-3.5 w-3.5 text-red-400 mt-0.5 shrink-0" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <p className="text-xs text-red-400 leading-relaxed">{error ?? "Generation failed. Please try again."}</p>
        </div>
      )}

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto flex flex-col min-h-0">
        {/* Notes textarea — takes up generous space */}
        <div className="relative flex-1 min-h-[220px]">
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={PLACEHOLDER_NOTES}
            spellCheck={false}
            className={cn(
              "w-full h-full min-h-[220px] resize-none bg-transparent px-6 py-5",
              "text-sm text-zinc-200 placeholder:text-zinc-600 leading-relaxed font-mono",
              "focus:outline-none"
            )}
          />
          {charCount > 0 && (
            <span className="absolute bottom-4 right-5 text-[10px] text-zinc-600 font-mono tabular-nums select-none">
              {charCount.toLocaleString()}
            </span>
          )}
        </div>

        {/* Instructions section */}
        <div className="border-t border-white/8 px-6 py-5 space-y-5">
          <InstructionField
            label="Semantic focus"
            hint="What relationships and concepts to emphasize"
            value={semanticInstructions}
            onChange={setSemanticInstr}
            placeholder={PLACEHOLDER_SEMANTIC}
            rows={3}
          />
          <InstructionField
            label="Style"
            hint="Voice, depth, and target audience"
            value={styleInstructions}
            onChange={setStyleInstr}
            placeholder={PLACEHOLDER_STYLE}
            rows={2}
          />
        </div>
      </div>

      {/* Footer actions */}
      <div className="px-6 py-5 border-t border-white/8 shrink-0">
        {isRunning ? (
          <div className="flex items-center gap-3">
            <Button variant="outline" size="md" onClick={onCancel} className="flex-1">
              Cancel
            </Button>
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <svg className="h-3 w-3 animate-spin text-violet-500" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/>
              </svg>
              Processing…
            </div>
          </div>
        ) : (
          <Button
            variant="primary"
            size="md"
            className="w-full"
            disabled={!canGenerate}
            onClick={() => onGenerate(rawText, semanticInstructions, styleInstructions)}
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd"/>
            </svg>
            {failed ? "Try Again" : "Generate Study Notes"}
          </Button>
        )}
      </div>
    </div>
  );
}

function InstructionField({
  label, hint, value, onChange, placeholder, rows,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  rows: number;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline gap-2">
        <span className="text-xs font-semibold text-zinc-300">{label}</span>
        <span className="text-[11px] text-zinc-600 leading-none">{hint}</span>
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className={cn(
          "w-full resize-none rounded-xl border border-white/8 bg-zinc-900/60 px-4 py-3",
          "text-xs text-zinc-300 placeholder:text-zinc-600",
          "focus:outline-none focus:border-violet-500/40 focus:bg-zinc-900/80",
          "transition-all duration-150 leading-relaxed"
        )}
      />
    </div>
  );
}
