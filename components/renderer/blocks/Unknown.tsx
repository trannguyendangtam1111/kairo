export function Unknown({ node }: { node: Record<string, unknown> }) {
  return (
    <div className="rounded-lg border border-dashed border-zinc-700 bg-zinc-900/30 px-4 py-3">
      <p className="text-xs font-mono text-zinc-500">
        Unknown block: <span className="text-amber-500">{String(node.type ?? "?")}</span>
      </p>
    </div>
  );
}
