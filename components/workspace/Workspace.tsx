"use client";

import { useCallback, useEffect } from "react";
import { useTransform } from "@/lib/hooks/useTransform";
import { useSimulation } from "@/lib/hooks/useSimulation";
import { InputPane }  from "./InputPane";
import { OutputPane } from "./OutputPane";

export function Workspace() {
  const api = useTransform();
  const sim = useSimulation();

  // Show real API result once a run is initiated; otherwise show simulation
  const displayState = api.state.status !== "idle" ? api.state : sim.state;
  const isApiRunning = api.state.status === "running";

  // Auto-simulate on first load so users see the pipeline in action
  useEffect(() => {
    sim.simulate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGenerate = useCallback(
    (rawText: string, semanticInstructions: string, styleInstructions: string) => {
      sim.reset();
      api.run({ rawText, semanticInstructions, styleInstructions, modelProfile: "balanced" });
    },
    [api, sim],
  );

  const handleUseMock = useCallback(() => {
    api.reset();
    sim.simulate();
  }, [api, sim]);

  const handleCancel = useCallback(() => {
    api.cancel();
  }, [api]);

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100 overflow-hidden">
      {/* Left panel */}
      <div className="w-[400px] shrink-0 border-r border-white/8 flex flex-col overflow-hidden">
        <InputPane
          onGenerate={handleGenerate}
          onUseMock={handleUseMock}
          isRunning={isApiRunning}
          onCancel={handleCancel}
          failed={api.state.status === "failed"}
          error={api.state.error}
        />
      </div>

      {/* Right panel */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <OutputPane state={displayState} />
      </div>
    </div>
  );
}
