import type { StageState } from "@/lib/hooks/useTransform";
import type { StageId, AIPipelineMetadata } from "@/lib/api/events";
import { STAGE_LABELS } from "@/lib/api/events";
import { cn } from "@/lib/utils";
import { ProgressBar, computeProgress } from "@/components/ui/ProgressBar";
import { AIMetadataPanel } from "@/components/workspace/AIMetadataPanel";

interface Props {
  stages: StageState[];
  aiMetadata?: AIPipelineMetadata;
}

const STAGE_DESCRIPTIONS: Record<StageId, string> = {
  PARSING:             "Normalise input, detect language, prepare context for AI.",
  UNDERSTANDING:       "AI analyses raw notes and extracts semantic meaning.",
  BUILDING_AST:        "Construct and validate the typed Semantic AST JSON.",
  GENERATING_MARKDOWN: "Deterministically emit Markdown from the validated AST.",
  RENDERING:           "Deliver the completed AST and Markdown to the frontend.",
};

export function ProcessingTab({ stages, aiMetadata }: Props) {
  const completedStages = stages.filter((s) => s.status === "completed" && s.durationMs !== undefined);
  const totalMs = completedStages.reduce((n, s) => n + (s.durationMs ?? 0), 0);
  const anyDone = completedStages.length > 0;
  const allDone = stages.every((s) => s.status === "completed");
  const failed  = stages.some((s) => s.status === "failed");
  const running = stages.find((s) => s.status === "running");

  const progress = computeProgress(stages);
  const isAnimated = running !== undefined;

  return (
    <div className="px-6 py-6 space-y-6">
      {/* Pipeline header + overall progress */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide">
              Semantic Compilation Pipeline
            </p>
            <p className="text-xs text-zinc-500">
              Five deterministic stages — raw notes in, structured AST out.
            </p>
          </div>
          {(anyDone || isAnimated) && (
            <span className={cn(
              "shrink-0 text-sm font-mono font-semibold tabular-nums transition-colors",
              allDone ? "text-violet-400" : failed ? "text-red-400" : "text-zinc-300",
            )}>
              {progress}%
            </span>
          )}
        </div>

        {(anyDone || isAnimated || failed) && (
          <ProgressBar value={progress} animated={isAnimated} size="md" />
        )}

        {running && (
          <p className="text-xs text-violet-400/80 font-medium">
            {STAGE_LABELS[running.id]}…
          </p>
        )}
        {allDone && (
          <p className="text-xs text-violet-400/80 font-medium">Pipeline complete</p>
        )}
        {failed && (
          <p className="text-xs text-red-400/80 font-medium">Pipeline failed</p>
        )}
      </div>

      {/* Stage list */}
      <ol className="space-y-0 relative">
        {stages.map((stage, i) => {
          const isLast = i === stages.length - 1;
          const barWidth = totalMs > 0 && stage.durationMs
            ? Math.max(4, Math.round((stage.durationMs / totalMs) * 100))
            : 0;

          return (
            <li key={stage.id} className="flex gap-4">
              <div className="flex flex-col items-center">
                <StageIcon status={stage.status} index={i + 1} />
                {!isLast && (
                  <div className={cn(
                    "w-px flex-1 min-h-[24px] my-1 transition-colors",
                    stage.status === "completed" ? "bg-violet-500/30" : "bg-zinc-800"
                  )} />
                )}
              </div>

              <div className={cn("pb-5 pt-0.5 flex-1 min-w-0", isLast && "pb-0")}>
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <p className={cn(
                    "text-sm font-medium",
                    stage.status === "pending"   && "text-zinc-500",
                    stage.status === "running"   && "text-zinc-100",
                    stage.status === "completed" && "text-zinc-300",
                    stage.status === "failed"    && "text-red-400",
                  )}>
                    {STAGE_LABELS[stage.id]}
                  </p>

                  {stage.durationMs !== undefined && (
                    <span className="text-xs font-mono text-zinc-600 shrink-0">
                      {stage.durationMs < 1000
                        ? `${stage.durationMs}ms`
                        : `${(stage.durationMs / 1000).toFixed(1)}s`}
                    </span>
                  )}
                </div>

                <p className="text-xs text-zinc-500 leading-relaxed mb-2">
                  {STAGE_DESCRIPTIONS[stage.id]}
                </p>

                {barWidth > 0 && (
                  <div className="h-1 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-600 to-violet-400"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                )}

                {stage.status === "running" && (
                  <div className="h-1 rounded-full bg-zinc-800 overflow-hidden">
                    <div className="h-full rounded-full bg-violet-600/40 animate-pulse w-full" />
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {/* Total pipeline time */}
      {anyDone && (
        <div className="pt-2 border-t border-white/5 flex items-center justify-between">
          <span className="text-xs text-zinc-600">Total pipeline time</span>
          <span className="text-xs font-mono text-zinc-400 tabular-nums">
            {allDone || failed
              ? totalMs < 1000 ? `${totalMs}ms` : `${(totalMs / 1000).toFixed(2)}s`
              : "in progress…"}
          </span>
        </div>
      )}

      {/* AI metadata panel — shown after pipeline completes */}
      {aiMetadata && (
        <div className="pt-2">
          <AIMetadataPanel metadata={aiMetadata} />
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-4 pt-1">
        {(["pending", "running", "completed", "failed"] as const).map((status) => (
          <LegendItem key={status} status={status} />
        ))}
      </div>
    </div>
  );
}

function LegendItem({ status }: { status: StageState["status"] }) {
  return (
    <div className="flex items-center gap-1.5">
      <StageIcon status={status} index={1} tiny />
      <span className="text-[10px] text-zinc-600 capitalize">{status}</span>
    </div>
  );
}

function StageIcon({
  status, index, tiny = false,
}: {
  status: StageState["status"];
  index: number;
  tiny?: boolean;
}) {
  const size     = tiny ? "h-4 w-4" : "h-7 w-7";
  const iconSize = tiny ? "h-2 w-2" : "h-3.5 w-3.5";

  if (status === "running") {
    return (
      <div className={cn(size, "rounded-full bg-violet-600/20 ring-1 ring-violet-500/40 flex items-center justify-center")}>
        <svg className={cn(iconSize, "animate-spin text-violet-400")} viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/>
        </svg>
      </div>
    );
  }
  if (status === "completed") {
    return (
      <div className={cn(size, "rounded-full bg-zinc-800 ring-1 ring-violet-500/20 flex items-center justify-center")}>
        <svg className={cn(iconSize, "text-violet-400")} viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 111.414-1.414L8.414 12.172l7.879-7.879a1 1 0 011.414 0z" clipRule="evenodd"/>
        </svg>
      </div>
    );
  }
  if (status === "failed") {
    return (
      <div className={cn(size, "rounded-full bg-red-950/40 ring-1 ring-red-500/30 flex items-center justify-center")}>
        <span className={cn("font-bold text-red-400", tiny ? "text-[8px]" : "text-xs")}>!</span>
      </div>
    );
  }
  return (
    <div className={cn(size, "rounded-full bg-zinc-800/60 border border-white/5 flex items-center justify-center")}>
      <span className={cn("font-mono text-zinc-600", tiny ? "text-[8px]" : "text-xs")}>{index}</span>
    </div>
  );
}
