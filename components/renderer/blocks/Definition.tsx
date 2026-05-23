import type { DefinitionBlock } from "@/lib/ast/types";
import { InlineRenderer } from "../InlineRenderer";

export function Definition({ node }: { node: DefinitionBlock }) {
  return (
    <div className="flex gap-3 rounded-xl border-l-2 border-violet-500/50 bg-zinc-900/50 px-4 py-3.5 animate-fade-in">
      <div className="min-w-0">
        <span className="font-semibold text-zinc-100 text-sm">{node.term}</span>
        {node.aka && node.aka.length > 0 && (
          <span className="ml-2 text-xs text-zinc-500 italic">{node.aka.join(", ")}</span>
        )}
        <p className="mt-1 text-sm text-zinc-300 leading-relaxed">
          <InlineRenderer nodes={node.meaning} />
        </p>
      </div>
    </div>
  );
}
