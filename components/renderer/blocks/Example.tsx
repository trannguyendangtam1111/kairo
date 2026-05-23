import type { ExampleBlock } from "@/lib/ast/types";
import { InlineRenderer } from "../InlineRenderer";

export function Example({ node }: { node: ExampleBlock }) {
  return (
    <div className="rounded-xl border border-amber-500/25 bg-amber-950/20 px-4 py-3.5 space-y-1.5">
      <p className="text-xs font-semibold text-amber-500 uppercase tracking-wide">
        {node.caption ?? "Example"}
      </p>
      <p className="text-sm text-zinc-300 leading-relaxed">
        <InlineRenderer nodes={node.body} />
      </p>
    </div>
  );
}
