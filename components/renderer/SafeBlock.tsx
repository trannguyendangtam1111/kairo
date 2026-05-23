"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  /** Children to render under the boundary. */
  children: ReactNode;
  /** Logical label (e.g. "block:concept", "section:Sleep") — used only for dev logging. */
  label?: string;
  /** Custom fallback UI; defaults to a small "could not render" notice. */
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Per-block error boundary.  The third and final safety net for AI-shape drift.
 *
 * RATIONALE
 * The first two layers (`normalizeStudyNote` and `InlineRenderer`'s shim)
 * cover all KNOWN shape-drift patterns.  This boundary catches anything that
 * still slips through:
 *   - a missing field in a deeply-nested block we did not predict
 *   - a logic bug in a renderer we ship later
 *   - a third-party block plugin that throws
 *
 * Wrapping at the BLOCK level (not the entire document) means one bad block
 * is degraded to a small notice; surrounding content continues to render.
 */
export class SafeBlock extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (
      typeof process !== "undefined" &&
      process.env?.NODE_ENV !== "production" &&
      typeof console !== "undefined"
    ) {
      // eslint-disable-next-line no-console
      console.warn(
        `[SafeBlock ${this.props.label ?? "anon"}] render failed: ${error.message}`,
        info.componentStack,
      );
    }
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    if (this.props.fallback) return this.props.fallback;

    return (
      <div className="rounded-lg border border-dashed border-amber-500/30 bg-amber-950/15 px-3 py-2">
        <p className="text-[10px] font-mono text-amber-500/80">
          Could not render this block.
        </p>
      </div>
    );
  }
}
