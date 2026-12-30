import type * as hast from 'hast';
import { hasAttribute } from 'hast-util-dom-attributes';
import { h } from 'hastscript';
import stringWidth from 'string-width';
import type * as unist from 'unist';
import { u } from 'unist-builder';
import { visitParents } from 'unist-util-visit-parents';
import * as v from 'valibot';

export const InsertCodeBreakMarkerOptionsSchema = v.object({
  breakAt: v.optional(
    v.pipe(
      v.number(),
      v.integer(),
      v.minValue(1),
      v.description(
        'Row width in half-width characters (a positive integer). The width of a character is what `string-width` gives, such as 2 for an East Asian Wide or Fullwidth character. An empty `<span class="code-break-marker">` is inserted into a code line wherever the next character does not fit in the row. When omitted, no markers are inserted.',
      ),
    ),
  ),
  markSize: v.pipe(
    v.number(),
    v.integer(),
    v.minValue(0),
    v.description(
      'Width in half-width characters of the mark that CSS displays at a break marker (an integer, 0 or more). When the rest of a line after a break position is no wider than this, no marker is inserted there, because the rest fits in the space left for the mark.',
    ),
  ),
  tabSize: v.optional(
    v.pipe(
      v.number(),
      v.integer(),
      v.minValue(1),
      v.description(
        'Distance between tab stops in half-width characters (a positive integer). A tab advances to the next tab stop of its row. Defaults to `4`, like `tab-size: 4` in CSS.',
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

const textOf = (nodes: readonly hast.ElementContent[]): string =>
  nodes
    .map((node) => {
      if (node.type === 'element') {
        return textOf(node.children);
      }
      return node.type === 'text' ? node.value : '';
    })
    .join('');

const isLineTerminator = (segment: string): boolean =>
  segment === '\n' || segment === '\r\n';

type Widths = { breakAt: number; markSize: number; tabSize: number };

const breakOffsets = (
  text: string,
  { breakAt, markSize, tabSize }: Widths,
): number[] => {
  const segments = Array.from(graphemes.segment(text));

  const advance = (segment: string, filled: number): number =>
    segment === '\t' ? tabSize - (filled % tabSize) : stringWidth(segment);

  const restOfLineFitsInMarkSpace = (from: number, filled: number): boolean => {
    let end = filled;
    for (let position = from; position < segments.length; position++) {
      const segment = segments[position]?.segment;
      if (segment === undefined || isLineTerminator(segment)) {
        break;
      }
      end += advance(segment, end);
      if (end > breakAt + markSize) {
        return false;
      }
    }
    return true;
  };

  const offsets: number[] = [];
  let filled = 0;
  let restOfLineFits = false;
  segments.forEach(({ segment, index }, position) => {
    if (isLineTerminator(segment)) {
      filled = 0;
      restOfLineFits = false;
      return;
    }
    if (
      !restOfLineFits &&
      filled > 0 &&
      filled + advance(segment, filled) > breakAt
    ) {
      if (restOfLineFitsInMarkSpace(position, filled)) {
        restOfLineFits = true;
      } else {
        offsets.push(index);
        filled = 0;
      }
    }
    filled += advance(segment, filled);
  });
  return offsets;
};

const withBreakMarkers = (
  code: readonly hast.ElementContent[],
  widths: Widths,
): hast.ElementContent[] => {
  const offsets = breakOffsets(textOf(code), widths);
  let nextBreak = 0;
  let offset = 0;
  const mark = (nodes: readonly hast.ElementContent[]): hast.ElementContent[] =>
    nodes.flatMap((node): hast.ElementContent[] => {
      if (node.type === 'element') {
        node.children = mark(node.children);
        return [node];
      }
      if (node.type !== 'text') {
        return [node];
      }
      const start = offset;
      const end = start + node.value.length;
      offset = end;
      const marked: hast.ElementContent[] = [];
      let rowStart = start;
      let breakAt = offsets[nextBreak];
      while (breakAt !== undefined && breakAt < end) {
        if (breakAt > rowStart) {
          marked.push(
            u('text', node.value.slice(rowStart - start, breakAt - start)),
          );
        }
        marked.push(h('span', { className: ['code-break-marker'] }));
        rowStart = breakAt;
        nextBreak++;
        breakAt = offsets[nextBreak];
      }
      if (end > rowStart) {
        marked.push(u('text', node.value.slice(rowStart - start)));
      }
      return marked;
    });
  return mark(code);
};

/**
 * rehype plugin: insert an empty `<span class="code-break-marker">` into every
 * `<pre><code>` element wherever a line exceeds the row width.
 *
 * Widths are counted in half-width characters. The width of a character, a
 * grapheme cluster, is what `string-width` gives: for example, 2 for an East
 * Asian Wide or Fullwidth character and for a half-width katakana with a
 * voiced sound mark. A row fits as many
 * characters as possible without exceeding `breakAt`. A tab advances to the
 * next tab stop of its row, and tab stops are `tabSize` apart. A line ends
 * with LF (`\n`) or CRLF (`\r\n`). The marker is inserted before the first
 * character that does not fit in the row, inside the element that contains
 * that character. No marker is inserted when the rest of the line is no wider
 * than `markSize`, because the rest fits in the space left for the mark.
 *
 * `data-vfm-no-insert-code-break-marker` on the `<code>` element or any of
 * its ancestors disables the markers, and
 * `data-vfm-insert-code-break-marker` enables them again. The nearest element
 * with either attribute takes precedence, and
 * `data-vfm-insert-code-break-marker` wins when one element has both.
 * @param options - Plugin options. When omitted, no markers are inserted.
 * @param options.breakAt - Row width in half-width characters. When omitted,
 *   no markers are inserted.
 * @param options.markSize - Width in half-width characters of the mark that
 *   CSS displays at a break marker.
 * @param options.tabSize - Distance between tab stops in half-width
 *   characters. Defaults to `4`.
 * @returns Transformer.
 */
export const insertCodeBreakMarker =
  (options?: InsertCodeBreakMarkerOptions) => (tree: unist.Node) => {
    if (options?.breakAt === undefined) {
      return;
    }
    const { breakAt, markSize, tabSize = 4 } = options;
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
        breakAt,
        markSize,
        tabSize,
      });
    });
  };
