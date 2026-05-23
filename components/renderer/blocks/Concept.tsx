import type { ConceptBlock } from "@/lib/ast/types";
import { InlineRenderer } from "../InlineRenderer";
import { cn } from "@/lib/utils";

const IMPORTANCE_CONFIG: Record<string, {
  card: string;
  dot: string;
  badge: string;
  badgeText: string;
  exampleBorder: string;
}> = {
  high: {
    card: "border-violet-500/40 bg-gradient-to-b from-violet-950/30 to-zinc-900/60",
    dot: "bg-violet-400",
    badge: "bg-violet-600/25 border-violet-500/30 text-violet-300",
    badgeText: "Core",
    exampleBorder: "border-violet-700/40",
  },
  normal: {
    card: "border-white/10 bg-zinc-900/60",
    dot: "bg-violet-500",
    badge: "",
    badgeText: "",
    exampleBorder: "border-zinc-700/60",
  },
  low: {
    card: "border-white/6 bg-zinc-900/30",
    dot: "bg-zinc-600",
    badge: "",
    badgeText: "",
    exampleBorder: "border-zinc-700/40",
  },
};

export function Concept({ node }: { node: ConceptBlock }) {
  const importance = node.importance ?? "normal";
  const cfg = IMPORTANCE_CONFIG[importance] ?? IMPORTANCE_CONFIG.normal;

  return (
    <div className={cn("rounded-xl border p-5 space-y-3.5 transition-colors animate-fade-in", cfg.card)}>
      {/* Title row */}
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[15px] font-semibold text-zinc-100 leading-snug tracking-tight">
          {node.title}
        </h3>
        {importance === "high" && (
          <span className={cn(
            "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
            cfg.badge
          )}>
            {cfg.badgeText}
          </span>
        )}
      </div>

      {/* Summary */}
      <p className="text-sm text-zinc-300 leading-relaxed">
        <InlineRenderer nodes={node.summary} />
      </p>

      {/* Key points */}
      {node.keyPoints && node.keyPoints.length > 0 && (
        <ul className="space-y-2 pt-0.5">
          {node.keyPoints.map((point, i) => (
            <li key={i} className="flex items-start gap-3 text-sm text-zinc-300">
              <span className={cn("mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full", cfg.dot)} />
              <InlineRenderer nodes={point} />
            </li>
          ))}
        </ul>
      )}

      {/* Examples */}
      {node.examples && node.examples.length > 0 && (
        <div className={cn("space-y-2 pt-3 border-t border-white/6")}>
          <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">Examples</p>
          {node.examples.map((ex, i) => (
            <p key={i} className={cn(
              "text-sm text-zinc-400 leading-relaxed pl-3 border-l-2",
              cfg.exampleBorder
            )}>
              <InlineRenderer nodes={ex} />
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
