import type { SummaryBlock } from "@/lib/ast/types";
import { InlineRenderer } from "../InlineRenderer";

export function Summary({ node }: { node: SummaryBlock }) {
  const heading = node.title ?? "Key Takeaways";

  return (
    <div className="relative rounded-xl overflow-hidden animate-fade-in">
      {/* Gradient border via pseudo-border trick */}
      <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-violet-500/30 via-purple-500/10 to-transparent pointer-events-none" />
      <div className="relative rounded-[11px] border border-violet-500/25 bg-zinc-900/80 px-5 py-4 space-y-3">
        {/* Header */}
        <div className="flex items-center gap-2">
          <div className="flex h-5 w-5 items-center justify-center rounded-md bg-violet-600/20">
            <svg className="h-3 w-3 text-violet-400" viewBox="0 0 20 20" fill="currentColor">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          </div>
          <span className="text-xs font-semibold text-violet-300 uppercase tracking-wide">
            {heading}
          </span>
        </div>

        {/* Points */}
        <ol className="space-y-2">
          {node.points.map((point, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-600/15 text-[10px] font-bold text-violet-400">
                {i + 1}
              </span>
              <span className="text-sm text-zinc-200 leading-relaxed">
                <InlineRenderer nodes={point} />
              </span>
            </li>
          ))}
        </ol>

        {/* Optional takeaway */}
        {node.takeaway && (
          <div className="pt-2 border-t border-violet-500/15">
            <p className="text-sm font-medium text-violet-200 leading-relaxed italic">
              <InlineRenderer nodes={node.takeaway} />
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
