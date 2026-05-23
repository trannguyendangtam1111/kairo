"use client";

import { cn } from "@/lib/utils";
import type { StageState } from "@/lib/hooks/useTransform";
import { STAGE_LABELS } from "@/lib/api/events";
import { ProgressBar, computeProgress } from "@/components/ui/ProgressBar";

export function StageIndicator({ stages }: { stages: StageState[] }) {
  const isRunning = stages.some((s) => s.status === "running");
  const progress  = computeProgress(stages);

  return (
    <div className="space-y-2">
      {/* Slim overall progress bar */}
      <ProgressBar value={progress} animated={isRunning} size="sm" />

      {/* Stage chips */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {stages.map((stage, i) => (
          <div key={stage.id} className="flex items-center gap-1.5">
            <StageChip stage={stage} />
            {i < stages.length - 1 && (
              <div className={cn(
                "h-px w-4 transition-colors duration-500",
                stage.status === "completed" ? "bg-violet-600" : "bg-zinc-700"
              )} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function StageChip({ stage }: { stage: StageState }) {
  const label = STAGE_LABELS[stage.id];

  return (
    <div className={cn(
      "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-all",
      stage.status === "pending"   && "bg-zinc-800 text-zinc-500",
      stage.status === "running"   && "bg-violet-600/20 text-violet-300 ring-1 ring-violet-500/40",
      stage.status === "completed" && "bg-zinc-800 text-zinc-400",
      stage.status === "failed"    && "bg-red-950/40 text-red-400 ring-1 ring-red-500/30",
    )}>
      {stage.status === "running" && (
        <svg className="h-2.5 w-2.5 animate-spin" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/>
        </svg>
      )}
      {stage.status === "completed" && (
        <svg className="h-2.5 w-2.5 text-violet-500" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 111.414-1.414L8.414 12.172l7.879-7.879a1 1 0 011.414 0z" clipRule="evenodd" />
        </svg>
      )}
      {stage.status === "failed" && (
        <span className="h-2 w-2 rounded-full bg-red-500" />
      )}
      {stage.status === "pending" && (
        <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" />
      )}
      {label}
    </div>
  );
}
