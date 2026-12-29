import { eastAsianWidth } from 'get-east-asian-width';
import type * as hast from 'hast';
import { hasAttribute } from 'hast-util-dom-attributes';
import { h } from 'hastscript';
import type * as unist from 'unist';
import { u } from 'unist-builder';
import { visitParents } from 'unist-util-visit-parents';
import * as v from 'valibot';

export const InsertCodeBreakMarkerOptionsSchema = v.object({
  breakAtEm: v.optional(
    v.pipe(
      v.number(),
      v.finite(),
      v.gtValue(0),
      v.description(
        'Row width in em, counting East Asian Wide and Fullwidth characters as 1em and all other characters as 0.5em. An empty `<span class="code-break-marker">` is inserted into a code line wherever the next character does not fit in the row. When omitted, no markers are inserted.',
      ),
    ),
  ),
  markEm: v.pipe(
    v.number(),
    v.finite(),
    v.minValue(0),
    v.description(
      'Width in em of the mark that CSS displays at a break marker. When the rest of a line after a break position is no wider than this, no marker is inserted there, because the rest fits in the space left for the mark.',
    ),
  ),
  tabStopEm: v.optional(
    v.pipe(
      v.number(),
      v.finite(),
      v.gtValue(0),
      v.description(
        'Distance between tab stops in em. A tab advances to the next tab stop of its row. Defaults to `2`, which matches `tab-size: 4` in CSS.',
      ),
    ),
  ),
});

export type InsertCodeBreakMarkerOptions = v.InferInput<
  typeof InsertCodeBreakMarkerOptionsSchema
>;

const isActive = (
  codeWithAncestors: readonly hast.Nodes[],
  root: hast.Root,
): boolean => {
  const scope = codeWithAncestors.findLast(
    (node): node is hast.Element =>
      node.type === 'element' &&
      (hasAttribute(node, 'data-vfm-insert-code-break-marker', { root }) ||
        hasAttribute(node, 'data-vfm-no-insert-code-break-marker', { root })),
  );
  return (
    scope === undefined ||
    hasAttribute(scope, 'data-vfm-insert-code-break-marker', { root })
  );
};

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

const segmentsOf = (nodes: readonly hast.ElementContent[]): string[] =>
  nodes.flatMap((node) => {
    if (node.type === 'element') {
      return segmentsOf(node.children);
    }
    if (node.type !== 'text') {
      return [];
    }
    return Array.from(graphemes.segment(node.value), ({ segment }) => segment);
  });

const isLineTerminator = (segment: string): boolean =>
  segment === '\n' || segment === '\r\n';

type Widths = { breakAtEm: number; markEm: number; tabStopEm: number };

const breakPositions = (
  segments: readonly string[],
  { breakAtEm, markEm, tabStopEm }: Widths,
): Set<number> => {
  const advance = (segment: string, filled: number): number =>
    segment === '\t'
      ? tabStopEm - (filled % tabStopEm)
      : eastAsianWidth(segment.codePointAt(0) ?? 0) / 2;

  const restOfLineFitsInMarkSpace = (from: number, filled: number): boolean => {
    let end = filled;
    for (let position = from; position < segments.length; position++) {
      const segment = segments[position];
      if (segment === undefined || isLineTerminator(segment)) {
        break;
      }
      end += advance(segment, end);
      if (end > breakAtEm + markEm) {
        return false;
      }
    }
    return true;
  };

  const positions = new Set<number>();
  let filled = 0;
  let restOfLineFits = false;
  segments.forEach((segment, position) => {
    if (isLineTerminator(segment)) {
      filled = 0;
      restOfLineFits = false;
      return;
    }
    if (
      !restOfLineFits &&
      filled > 0 &&
      filled + advance(segment, filled) > breakAtEm
    ) {
      if (restOfLineFitsInMarkSpace(position, filled)) {
        restOfLineFits = true;
      } else {
        positions.add(position);
        filled = 0;
      }
    }
    filled += advance(segment, filled);
  });
  return positions;
};

const withBreakMarkers = (
  code: readonly hast.ElementContent[],
  widths: Widths,
): hast.ElementContent[] => {
  const positions = breakPositions(segmentsOf(code), widths);
  let position = 0;
  const mark = (nodes: readonly hast.ElementContent[]): hast.ElementContent[] =>
    nodes.flatMap((node): hast.ElementContent[] => {
      if (node.type === 'element') {
        node.children = mark(node.children);
        return [node];
      }
      if (node.type !== 'text') {
        return [node];
      }
      const marked: hast.ElementContent[] = [];
      let row = '';
      for (const { segment } of graphemes.segment(node.value)) {
        if (positions.has(position)) {
          if (row !== '') {
            marked.push(u('text', row));
          }
          marked.push(h('span', { className: ['code-break-marker'] }));
          row = '';
        }
        row += segment;
        position++;
      }
      if (row !== '') {
        marked.push(u('text', row));
      }
      return marked;
    });
  return mark(code);
};

/**
 * rehype plugin: insert an empty `<span class="code-break-marker">` into every
 * `<pre><code>` element wherever a line exceeds the row width.
 *
 * A row fits as many characters as possible without exceeding `breakAtEm`,
 * counting East Asian Wide and Fullwidth characters as 1em and all other
 * characters as 0.5em. A tab advances to the next tab stop of its row, and
 * tab stops are `tabStopEm` apart. A line ends with LF (`\n`) or CRLF
 * (`\r\n`). The marker is inserted before the first character that does not
 * fit in the row, inside the element that contains that character. No marker
 * is inserted when the rest of the line is no wider than `markEm`, because
 * the rest fits in the space left for the mark.
 *
 * `data-vfm-no-insert-code-break-marker` on the `<code>` element or any of
 * its ancestors disables the markers, and
 * `data-vfm-insert-code-break-marker` enables them again. The nearest element
 * with either attribute takes precedence, and
 * `data-vfm-insert-code-break-marker` wins when one element has both.
 * @param options - Plugin options. When omitted, no markers are inserted.
 * @param options.breakAtEm - Row width in em. When omitted, no markers are
 *   inserted.
 * @param options.markEm - Width in em of the mark that CSS displays at a
 *   break marker.
 * @param options.tabStopEm - Distance between tab stops in em. Defaults to
 *   `2`.
 * @returns Transformer.
 */
export const insertCodeBreakMarker =
  (options?: InsertCodeBreakMarkerOptions) => (tree: unist.Node) => {
    if (options?.breakAtEm === undefined) {
      return;
    }
    const { breakAtEm, markEm, tabStopEm = 2 } = options;
    const root = tree as hast.Root;
    visitParents(root, 'element', (code, ancestors) => {
      const pre = ancestors.at(-1);
      if (
        code.tagName !== 'code' ||
        pre?.type !== 'element' ||
        pre.tagName !== 'pre' ||
        !isActive([...ancestors, code], root)
      ) {
        return;
      }
      code.children = withBreakMarkers(code.children, {
        breakAtEm,
        markEm,
        tabStopEm,
      });
    });
  };
