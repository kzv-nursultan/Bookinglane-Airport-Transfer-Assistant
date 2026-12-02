import { isRecord } from '../util/type-guards.ts';
import { optStr } from './props.ts';
import type { ResolvedNode } from '../../../../vendor/agentplace-a2ui/walker.ts';

/** Only a single-child vertical composition passes its standalone framing to its child. */
export function hasStandaloneChild(node: ResolvedNode, standalone: boolean): boolean {
  return (
    standalone &&
    node.component === 'Column' &&
    node.children.length === 1 &&
    node.danglingChildIds.length === 0
  );
}

function normalizedVisibleText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/**
 * Only a plain TextBlock whose entire visible content is its body can be safely
 * removed as an exact duplicate. Preserve headings, subtitles, links, buttons,
 * and mixed/structured content even when their body repeats the card text.
 */
function isPlainTextBlockDuplicate(node: ResolvedNode, explanation: string): boolean {
  if (node.component !== 'TextBlock') return false;

  const props = node.props;
  const title = optStr(props.highlight ?? props.title)?.trim();
  const subtitle = Object.hasOwn(props, 'message') ? undefined : optStr(props.subtitle)?.trim();
  const body = optStr(props.message ?? props.body);
  const blocks = Array.isArray(props.blocks) ? props.blocks : [];

  return (
    !title &&
    !subtitle &&
    blocks.length === 0 &&
    Boolean(body) &&
    normalizedVisibleText(body ?? '') === explanation
  );
}

function isExactCardTextDuplicate(node: ResolvedNode, explanation: string): boolean {
  if (node.component === 'Text') {
    const text = optStr(node.props.text);
    return Boolean(text) && normalizedVisibleText(text ?? '') === explanation;
  }
  return isPlainTextBlockDuplicate(node, explanation);
}

/**
 * Keep all composition content except plain text that exactly repeats the
 * recommendation card's own explanation. Never infer duplication from topics,
 * counts, vehicle names, or keywords.
 */
export function visibleSurfaceChildren(node: ResolvedNode): ResolvedNode[] {
  const explanations = node.children
    .filter((child) => child.component === 'VehicleRecommendation')
    .map((card) => optStr(card.props.explanation))
    .filter((value): value is string => Boolean(value))
    .map(normalizedVisibleText)
    .filter(Boolean);

  if (explanations.length === 0) return node.children;

  return node.children.filter((child) => {
    if (child.component !== 'Text' && child.component !== 'TextBlock') return true;
    if (isRecord(child.props)) {
      return !explanations.some((explanation) => isExactCardTextDuplicate(child, explanation));
    }
    return true;
  });
}
