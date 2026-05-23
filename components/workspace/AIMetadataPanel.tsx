import type { AIPipelineMetadata } from "@/lib/api/events";

interface Props {
  metadata: AIPipelineMetadata;
}

export function AIMetadataPanel({ metadata }: Props) {
  const latencySec = (metadata.latencyMs / 1000).toFixed(2);
  const costStr    = metadata.estimatedCostUsd < 0.00001
    ? "<$0.00001"
    : `$${metadata.estimatedCostUsd.toFixed(5)}`;

  return (
    <div className="rounded-xl border border-white/8 bg-zinc-900/60 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-2.5 border-b border-white/6 flex items-center justify-between">
        <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">
          AI Pipeline Metadata
        </span>
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />
          <span className="text-[10px] text-zinc-600">{metadata.provider}</span>
        </div>
      </div>

      {/* Metrics grid */}
      <div className="grid grid-cols-2 divide-x divide-white/5">
        <MetricCell label="Model" value={metadata.model} mono />
        <MetricCell label="Provider" value={metadata.provider} mono />
        <MetricCell label="Input Tokens"  value={metadata.inputTokens.toLocaleString()} mono />
        <MetricCell label="Output Tokens" value={metadata.outputTokens.toLocaleString()} mono />
        <MetricCell label="Total Tokens"  value={metadata.totalTokens.toLocaleString()} mono />
        <MetricCell label="Est. Cost"     value={costStr} mono highlight />
        <MetricCell label="AI Latency"    value={`${latencySec}s`} mono />
        <MetricCell label="Repair Retries" value={String(metadata.retryCount)} mono={false} dim={metadata.retryCount === 0} />
      </div>
    </div>
  );
}

function MetricCell({
  label, value, mono = false, highlight = false, dim = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
  highlight?: boolean;
  dim?: boolean;
}) {
  return (
    <div className="px-4 py-3 space-y-1">
      <p className="text-[10px] text-zinc-600 uppercase tracking-wide">{label}</p>
      <p className={[
        "text-xs truncate",
        mono      ? "font-mono"          : "font-medium",
        highlight ? "text-violet-400"    : dim ? "text-zinc-600" : "text-zinc-300",
      ].join(" ")}>
        {value}
      </p>
    </div>
  );
}
