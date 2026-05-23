import type { TableBlock } from "@/lib/ast/types";
import { InlineRenderer } from "../InlineRenderer";
import { cn } from "@/lib/utils";

const ALIGN_CLASS = {
  left:   "text-left",
  center: "text-center",
  right:  "text-right",
} as const;

export function Table({ node }: { node: TableBlock }) {
  return (
    <div className="space-y-2 animate-fade-in">
      {node.title && (
        <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">{node.title}</p>
      )}
      <div className="rounded-xl border border-white/8 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/8 bg-zinc-800/50">
              {node.columns.map((col, i) => (
                <th
                  key={i}
                  className={cn(
                    "py-3 px-4 text-[11px] font-semibold text-zinc-400 uppercase tracking-wide",
                    col.align ? ALIGN_CLASS[col.align] : "text-left"
                  )}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/4">
            {node.rows.map((row, ri) => (
              <tr key={ri} className="hover:bg-white/[0.02] transition-colors">
                {row.map((cell, ci) => (
                  <td
                    key={ci}
                    className={cn(
                      "py-2.5 px-4 text-sm text-zinc-300",
                      node.columns[ci]?.align ? ALIGN_CLASS[node.columns[ci].align!] : "text-left",
                      ci === 0 && "font-medium text-zinc-200"
                    )}
                  >
                    <InlineRenderer nodes={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
