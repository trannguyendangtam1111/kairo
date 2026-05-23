import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number;        // 0–100
  animated?: boolean;   // pulse the leading edge while in-progress
  size?: "sm" | "md";
  showLabel?: boolean;
  className?: string;
}

export function ProgressBar({
  value,
  animated = false,
  size = "md",
  showLabel = false,
  className,
}: ProgressBarProps) {
  const pct = Math.min(100, Math.max(0, Math.round(value)));
  const isActive = animated && pct > 0 && pct < 100;

  return (
    <div className={cn("w-full", className)}>
      {showLabel && (
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-zinc-500">Overall progress</span>
          <span className="text-xs font-mono text-zinc-400 tabular-nums">{pct}%</span>
        </div>
      )}
      <div
        className={cn(
          "rounded-full bg-zinc-800 overflow-hidden",
          size === "sm" ? "h-1" : "h-1.5",
        )}
      >
        <div
          className="relative h-full rounded-full bg-gradient-to-r from-violet-600 to-violet-400 transition-all duration-500 ease-out"
          style={{ width: `${pct}%` }}
        >
          {isActive && (
            <span className="absolute inset-y-0 right-0 w-8 bg-gradient-to-r from-transparent to-violet-200/50 animate-pulse" />
          )}
        </div>
      </div>
    </div>
  );
}

export function computeProgress(stages: { status: string }[]): number {
  if (stages.length === 0) return 0;
  const completed = stages.filter((s) => s.status === "completed").length;
  return Math.round((completed / stages.length) * 100);
}
