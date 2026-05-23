import type { ComparisonBlock } from "@/lib/ast/types";
import { InlineRenderer } from "../InlineRenderer";
import { cn } from "@/lib/utils";

type Winner = "left" | "right" | "neither" | undefined;

function WinnerDot({ side, winner }: { side: "left" | "right"; winner: Winner }) {
  if (!winner || winner === "neither") return null;
  const isWinner = winner === side;
  return (
    <span className={cn(
      "ml-1.5 inline-block h-1.5 w-1.5 rounded-full shrink-0",
      isWinner ? "bg-emerald-400" : "bg-zinc-600"
    )} />
  );
}

export function Comparison({ node }: { node: ComparisonBlock }) {
  return (
    <div className="space-y-2">
      {node.title && (
        <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">{node.title}</p>
      )}
      <div className="rounded-xl border border-white/8 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-zinc-800/60 border-b border-white/8">
              <th className="py-2.5 px-4 text-left text-xs font-medium text-zinc-500 w-[32%]">
                Attribute
              </th>
              <th className="py-2.5 px-4 text-left text-xs font-semibold text-blue-400">
                {node.left.label}
              </th>
              <th className="py-2.5 px-4 text-left text-xs font-semibold text-emerald-400">
                {node.right.label}
              </th>
            </tr>
          </thead>
          <tbody>
            {node.rows.map((row, i) => (
              <tr
                key={i}
                className={cn(
                  "border-b border-white/5 last:border-0 transition-colors hover:bg-white/3",
                  i % 2 === 0 ? "bg-zinc-900/30" : "bg-zinc-900/10"
                )}
              >
                <td className="py-2.5 px-4 text-xs font-medium text-zinc-500 align-top">
                  {row.attribute}
                </td>
                <td className="py-2.5 px-4 text-zinc-200 align-top">
                  <span className="inline-flex items-baseline gap-1">
                    <InlineRenderer nodes={row.left} />
                    <WinnerDot side="left" winner={row.winner} />
                  </span>
                </td>
                <td className="py-2.5 px-4 text-zinc-200 align-top">
                  <span className="inline-flex items-baseline gap-1">
                    <InlineRenderer nodes={row.right} />
                    <WinnerDot side="right" winner={row.winner} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
