import type * as hast from 'hast';
import { hasAttribute } from 'hast-util-dom-attributes';
import { h } from 'hastscript';
import type * as unist from 'unist';
import { u } from 'unist-builder';
import { visitParents } from 'unist-util-visit-parents';
import * as v from 'valibot';

export const WrapCodeLinesOptionsSchema = v.object({
  enabledByDefault: v.optional(
    v.pipe(
      v.boolean(),
      v.description(
        'Whether to wrap code block lines when neither `data-vfm-wrap-code-lines` nor `data-vfm-no-wrap-code-lines` is set on the `<code>` element or an ancestor. Defaults to `false`.',
      ),
    ),
  ),
});

export type WrapCodeLinesOptions = v.InferInput<
  typeof WrapCodeLinesOptionsSchema
>;

const isActive = (
  codeWithAncestors: readonly hast.Nodes[],
  root: hast.Root,
  enabledByDefault: boolean,
): boolean => {
  const scope = codeWithAncestors.findLast(
    (node): node is hast.Element =>
      node.type === 'element' &&
      (hasAttribute(node, 'data-vfm-wrap-code-lines', { root }) ||
        hasAttribute(node, 'data-vfm-no-wrap-code-lines', { root })),
  );
  return scope === undefined
    ? enabledByDefault
    : hasAttribute(scope, 'data-vfm-wrap-code-lines', { root });
};

type Line = { content: hast.ElementContent[]; terminator: string };

const splitIntoLines = (nodes: readonly hast.ElementContent[]): Line[] => {
  let line: Line = { content: [], terminator: '' };
  const lines = [line];
  const endLine = (terminator: string) => {
    line.terminator = terminator;
    line = { content: [], terminator: '' };
    lines.push(line);
  };

  for (const node of nodes) {
    if (node.type === 'text') {
      node.value.split(/(\r?\n)/).forEach((part, index) => {
        if (index % 2 === 1) {
          endLine(part);
        } else if (part !== '') {
          line.content.push(u('text', part));
        }
      });
    } else if (node.type === 'element') {
      const linesOfElement = splitIntoLines(node.children);
      for (const { content, terminator } of linesOfElement) {
        if (content.length > 0 || linesOfElement.length === 1) {
          line.content.push({
            ...node,
            properties: { ...node.properties },
            children: content,
          });
        }
        if (terminator !== '') {
          endLine(terminator);
        }
      }
    } else {
      line.content.push(node);
    }
  }
  return lines;
};

/**
 * rehype plugin: wrap each line of a `<pre><code>` element in a
 * `<span class="code-line">` when enabled.
 *
 * `data-vfm-wrap-code-lines` on the `<code>` element or any of its ancestors
 * enables wrapping, and `data-vfm-no-wrap-code-lines` disables it. The
 * nearest element with either attribute takes precedence, and
 * `data-vfm-wrap-code-lines` wins when one element has both. When neither
 * attribute is set, `enabledByDefault` controls whether lines are wrapped.
 *
 * A line ends with LF (`\n`) or CRLF (`\r\n`). Line terminators remain
 * between the `<span>` elements, and a trailing line terminator does not
 * create an extra empty line. An element that spans multiple lines, such as a
 * multiline comment token, is split into one element per line.
 * @param options - Options.
 * @param options.enabledByDefault - Whether to wrap code block lines when
 * neither attribute is set on `<code>` or an ancestor. Defaults to `false`.
 * @returns Transformer.
 */
export const wrapCodeLines =
  ({ enabledByDefault = false }: WrapCodeLinesOptions = {}) =>
  (tree: unist.Node) => {
    const root = tree as hast.Root;
    visitParents(root, 'element', (code, ancestors) => {
      const pre = ancestors.at(-1);
      if (
        code.tagName !== 'code' ||
        pre?.type !== 'element' ||
        pre.tagName !== 'pre' ||
        !isActive([...ancestors, code], root, enabledByDefault)
      ) {
        return;
      }

      const lines = splitIntoLines(code.children);
      const endsWithTerminator =
        lines.length > 1 && lines.at(-1)?.content.length === 0;
      code.children = (endsWithTerminator ? lines.slice(0, -1) : lines).flatMap(
        ({ content, terminator }) => [
          h('span', { className: ['code-line'] }, content),
          ...(terminator === '' ? [] : [u('text', terminator)]),
        ],
      );
    });
  };
