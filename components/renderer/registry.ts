import type { ComponentType } from "react";
import type { BlockType, LeafBlock } from "@/lib/ast/types";

import { Concept }       from "./blocks/Concept";
import { Definition }    from "./blocks/Definition";
import { KeyPoints }     from "./blocks/KeyPoints";
import { Summary }       from "./blocks/Summary";
import { Comparison }    from "./blocks/Comparison";
import { ProcessSteps }  from "./blocks/ProcessSteps";
import { Example }       from "./blocks/Example";
import { Code }          from "./blocks/Code";
import { Callout }       from "./blocks/Callout";
import { Paragraph }     from "./blocks/Paragraph";
import { Table }         from "./blocks/Table";
import { Quiz }          from "./blocks/Quiz";

// Each entry is typed as ComponentType<{ node: B }> for its specific block B.
// We use a mapped type to get full safety while keeping the runtime object flat.
type BlockRegistry = {
  [K in BlockType]: ComponentType<{
    node: Extract<LeafBlock, { type: K }>;
  }>;
};

export const BLOCK_REGISTRY: BlockRegistry = {
  concept:       Concept,
  definition:    Definition,
  key_points:    KeyPoints,
  summary:       Summary,
  comparison:    Comparison,
  process_steps: ProcessSteps,
  example:       Example,
  code:          Code,
  callout:       Callout,
  paragraph:     Paragraph,
  table:         Table,
  quiz:          Quiz,
};
