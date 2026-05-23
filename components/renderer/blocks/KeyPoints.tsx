import type { KeyPointsBlock } from "@/lib/ast/types";
import { InlineRenderer } from "../InlineRenderer";
import { cn } from "@/lib/utils";

export function KeyPoints({ node }: { node: KeyPointsBlock }) {
  const numbered = node.variant === "numbered";

  return (
    <div className="rounded-xl bg-violet-950/20 border border-violet-500/20 px-5 py-4 space-y-2.5 animate-fade-in">
      {node.title && (
        <p className="text-[10px] font-semibold text-violet-400 uppercase tracking-wider">{node.title}</p>
      )}
      <ul className="space-y-2">
        {node.items.map((item, i) => (
          <li key={i} className="flex items-start gap-3 text-sm text-zinc-200">
            {numbered ? (
              <span className="mt-[1px] flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-600/15 text-[10px] font-bold text-violet-400">
                {i + 1}
              </span>
            ) : (
              <span className={cn(
                "mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400"
              )} />
            )}
            <InlineRenderer nodes={item} />
          </li>
        ))}
      </ul>
    </div>
  );
}
