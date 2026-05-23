import type { ProcessStepsBlock } from "@/lib/ast/types";
import { InlineRenderer } from "../InlineRenderer";
import { cn } from "@/lib/utils";

export function ProcessSteps({ node }: { node: ProcessStepsBlock }) {
  return (
    <div className="space-y-3 animate-fade-in">
      {node.title && (
        <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">{node.title}</p>
      )}
      <div className="rounded-xl border border-white/8 bg-zinc-900/40 overflow-hidden">
        <ol className="divide-y divide-white/5">
          {node.steps.map((step, i) => {
            const isFirst = i === 0;
            const isLast  = i === node.steps.length - 1;
            return (
              <li key={i} className={cn(
                "flex gap-4 px-5 py-4 transition-colors hover:bg-white/[0.02]",
                isFirst && "pt-5",
                isLast  && "pb-5",
              )}>
                {/* Step number */}
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-600/20 text-[10px] font-bold text-violet-400 ring-1 ring-violet-500/30">
                    {i + 1}
                  </span>
                  {!isLast && (
                    <div className="w-px flex-1 bg-gradient-to-b from-violet-500/20 to-transparent min-h-[16px]" />
                  )}
                </div>

                {/* Content */}
                <div className="pt-0.5 space-y-1 min-w-0">
                  <p className="text-sm font-medium text-zinc-100 leading-snug">{step.title}</p>
                  {step.detail && (
                    <p className="text-sm text-zinc-400 leading-relaxed">
                      <InlineRenderer nodes={step.detail} />
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
