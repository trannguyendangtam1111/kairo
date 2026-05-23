import type { StudyNote } from "@/lib/ast/types";
import { BlockRenderer } from "@/components/renderer/BlockRenderer";

interface Props {
  ast: StudyNote | null;
  loading?: boolean;
}

export function RenderedTab({ ast, loading }: Props) {
  if (loading) return <TabSkeleton />;
  if (!ast) return <EmptyState />;
  return (
    <div className="px-6 py-6 animate-fade-in">
      <BlockRenderer ast={ast} />
    </div>
  );
}

function TabSkeleton() {
  return (
    <div className="px-6 py-6 space-y-6 animate-pulse">
      <div className="space-y-2.5 pb-6 border-b border-white/6">
        <div className="h-2.5 w-20 rounded bg-zinc-800" />
        <div className="h-7 w-72 rounded bg-zinc-800" />
        <div className="h-3 w-full rounded bg-zinc-800" />
        <div className="h-3 w-4/5 rounded bg-zinc-800" />
      </div>
      {[1, 2].map((i) => (
        <div key={i} className="space-y-3">
          <div className="h-2.5 w-28 rounded bg-zinc-800" />
          <div className="rounded-xl border border-white/5 bg-zinc-900/40 h-28" />
          <div className="rounded-xl border border-white/5 bg-zinc-900/40 h-20" />
        </div>
      ))}
    </div>
  );
}

const EXAMPLES = [
  { label: "JWT & Auth",     desc: "Token refresh, Redis blacklist, security patterns"   },
  { label: "Networking",     desc: "TCP/IP, DNS, HTTP/2, CDN, load balancing"            },
  { label: "Cell Biology",   desc: "Mitosis, organelle roles, protein synthesis"         },
  { label: "WW2 History",    desc: "Key events, turning points, political consequences"  },
];

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full py-12 px-8 text-center">
      {/* Icon */}
      <div className="w-12 h-12 rounded-2xl bg-violet-600/10 border border-violet-500/20 flex items-center justify-center mb-6">
        <svg className="w-6 h-6 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      </div>

      {/* Headline */}
      <p className="text-base font-semibold text-zinc-200 leading-snug mb-1.5">
        Transform messy notes into<br />structured study material
      </p>
      <p className="text-sm text-zinc-500 max-w-xs leading-relaxed mb-8">
        Paste any raw notes on the left — fragments, bullet points, keywords — and Kairo compiles them into a semantic study document.
      </p>

      {/* Example chips */}
      <div className="space-y-2 w-full max-w-sm">
        <p className="text-[10px] font-semibold text-zinc-600 uppercase tracking-widest mb-3">
          Try with
        </p>
        <div className="grid grid-cols-2 gap-2">
          {EXAMPLES.map((ex) => (
            <div
              key={ex.label}
              className="rounded-xl border border-white/8 bg-zinc-900/60 px-3.5 py-3 text-left hover:border-white/15 hover:bg-zinc-800/60 transition-colors cursor-default"
            >
              <p className="text-xs font-medium text-zinc-300 mb-0.5">{ex.label}</p>
              <p className="text-[10px] text-zinc-600 leading-snug">{ex.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Hint */}
      <p className="mt-8 text-[11px] text-zinc-700">
        Load an example using the button in the top-left
      </p>
    </div>
  );
}
