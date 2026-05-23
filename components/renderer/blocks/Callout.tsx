import type { CalloutBlock } from "@/lib/ast/types";
import { InlineRenderer } from "../InlineRenderer";
import { cn } from "@/lib/utils";

const VARIANT_STYLES = {
  note:      { bar: "bg-blue-500",    bg: "bg-blue-950/15",    label: "text-blue-400",    title: "Note"      },
  tip:       { bar: "bg-emerald-500", bg: "bg-emerald-950/15", label: "text-emerald-400", title: "Tip"       },
  warning:   { bar: "bg-amber-400",   bg: "bg-amber-950/15",   label: "text-amber-400",   title: "Warning"   },
  important: { bar: "bg-red-500",     bg: "bg-red-950/15",     label: "text-red-400",     title: "Important" },
} as const;

function CalloutIcon({ variant }: { variant: keyof typeof VARIANT_STYLES }) {
  if (variant === "note") return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
    </svg>
  );
  if (variant === "tip") return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
    </svg>
  );
  if (variant === "warning") return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
    </svg>
  );
  return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
    </svg>
  );
}

export function Callout({ node }: { node: CalloutBlock }) {
  const s = VARIANT_STYLES[node.variant] ?? VARIANT_STYLES.note;
  return (
    <div className={cn(
      "flex gap-0 rounded-xl overflow-hidden border border-white/6 animate-fade-in",
      s.bg
    )}>
      {/* Left accent bar */}
      <div className={cn("w-1 shrink-0 rounded-l-xl", s.bar)} />

      {/* Content */}
      <div className="flex-1 px-4 py-3.5 space-y-1.5">
        <div className="flex items-center gap-2">
          <span className={s.label}>
            <CalloutIcon variant={node.variant} />
          </span>
          <p className={cn("text-xs font-semibold uppercase tracking-wide", s.label)}>
            {node.title ?? s.title}
          </p>
        </div>
        <p className="text-sm text-zinc-300 leading-relaxed">
          <InlineRenderer nodes={node.body} />
        </p>
      </div>
    </div>
  );
}
