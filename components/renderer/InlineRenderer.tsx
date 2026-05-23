import type {
  InlineNode,
  InlineText,
  InlineBold,
  InlineItalic,
  InlineCode,
  InlineLink,
} from "@/lib/ast/types";
import { normalizeInlineNodes } from "@/lib/ast/normalize";

function InlineTextNode({ node }: { node: InlineText }) {
  return <>{node.value}</>;
}

function InlineBoldNode({ node }: { node: InlineBold }) {
  return (
    <strong className="font-semibold text-zinc-100">
      <InlineRenderer nodes={node.children} />
    </strong>
  );
}

function InlineItalicNode({ node }: { node: InlineItalic }) {
  return (
    <em className="italic text-zinc-300">
      <InlineRenderer nodes={node.children} />
    </em>
  );
}

function InlineCodeNode({ node }: { node: InlineCode }) {
  return (
    <code className="rounded px-1.5 py-0.5 text-[0.85em] font-mono bg-zinc-800 text-violet-300 border border-white/5">
      {node.value}
    </code>
  );
}

function InlineLinkNode({ node }: { node: InlineLink }) {
  return (
    <a
      href={node.href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-violet-400 underline underline-offset-2 hover:text-violet-300"
    >
      <InlineRenderer nodes={node.children} />
    </a>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Defensive entry point.  All renderer code paths must funnel through here.
//
// SAFETY CONTRACT:
//   - `nodes` is typed as `InlineNode[]` but accepted as `unknown` at runtime.
//   - The first thing we do is call `normalizeInlineNodes`, which guarantees
//     the result is a valid array of well-formed inline nodes.
//   - This shim is the second layer of defense (after `normalizeStudyNote`).
//     Even if a caller bypasses normalization at the StudyNote level, this
//     guarantees `.map` never fires on a non-array value.
// ─────────────────────────────────────────────────────────────────────────────
export function InlineRenderer({ nodes }: { nodes: InlineNode[] | unknown }) {
  const safeNodes = normalizeInlineNodes(nodes, "render");

  if (safeNodes.length === 0) return null;

  return (
    <>
      {safeNodes.map((node, i) => {
        switch (node.type) {
          case "text":        return <InlineTextNode   key={i} node={node} />;
          case "bold":        return <InlineBoldNode   key={i} node={node} />;
          case "italic":      return <InlineItalicNode key={i} node={node} />;
          case "inline_code": return <InlineCodeNode   key={i} node={node} />;
          case "link":        return <InlineLinkNode   key={i} node={node} />;
        }
      })}
    </>
  );
}
