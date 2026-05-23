import { createContext, useContext, type ReactNode } from "react";

export interface RendererConfig {
  /** Tighter spacing — useful in preview or sidebar contexts */
  compact: boolean;
  /** Enable interactive blocks (quiz reveal, copy buttons) */
  interactive: boolean;
  /** Show block `id` as an anchor chip when present */
  showIds: boolean;
}

const DEFAULT_CONFIG: RendererConfig = {
  compact:     false,
  interactive: true,
  showIds:     false,
};

const RendererContext = createContext<RendererConfig>(DEFAULT_CONFIG);

export function RendererProvider({
  children,
  config,
}: {
  children: ReactNode;
  config?: Partial<RendererConfig>;
}) {
  return (
    <RendererContext.Provider value={{ ...DEFAULT_CONFIG, ...config }}>
      {children}
    </RendererContext.Provider>
  );
}

export function useRenderer(): RendererConfig {
  return useContext(RendererContext);
}
