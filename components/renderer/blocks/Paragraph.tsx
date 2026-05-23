import type { ParagraphBlock } from "@/lib/ast/types";
import { InlineRenderer } from "../InlineRenderer";

export function Paragraph({ node }: { node: ParagraphBlock }) {
  return (
    <p className="text-sm text-zinc-300 leading-relaxed">
      <InlineRenderer nodes={node.text} />
    </p>
  );
}
