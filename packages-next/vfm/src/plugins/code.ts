import type * as hast from 'hast';
import {
  getAttribute,
  getClassList,
  removeAttribute,
  setAttribute,
  setClassList,
} from 'hast-util-dom-attributes';
import { toString } from 'hast-util-to-string';
import type * as mdastType from 'mdast';
import type { Extension as FromMarkdownExtension } from 'mdast-util-from-markdown';
import type { Handler } from 'mdast-util-to-hast';
import type { Extension as MicromarkExtension } from 'micromark-util-types';
// `refractor/all` registers every language, as `refractor` 3 did by default.
import { refractor } from 'refractor/all';
import { expandRaw } from '@vivliostyle/vfm-internal-utils-next';
import type { Plugin } from 'unified';
import type * as unist from 'unist';
import { u } from 'unist-builder';
import { visit } from 'unist-util-visit';
import { visitParents } from 'unist-util-visit-parents';
import * as v from 'valibot';
import {
  attachCodeTitle,
  codeFromMarkdown,
  type CodeWithTitle,
} from './code-mdast.js';
import { codeSyntax } from './code-syntax.js';
import {
  DEFAULT_PARSE_FIGCAPTION_AS_INLINE,
  type FigcaptionInlineOptions,
} from './figure.js';

export const CodeOptionsSchema = v.object({
  assignIdToFigcaption: v.optional(
    v.pipe(
      v.boolean(),
      v.description('Assign ID to figcaption instead of the `<code>` element.'),
    ),
  ),
  languagesWithoutPreClass: v.optional(
    v.pipe(
      v.array(v.string()),
      v.description(
        'Languages of fenced code whose `<pre>` gets no `language-*` class. The `<code>` has the class of every language. `math` is always among them.',
      ),
    ),
  ),
});

export type CodeOptions = v.InferInput<typeof CodeOptionsSchema>;

/**
 * Whether a value is an mdast `code` node.
 * @param maybeMdastNode - Value to test.
 * @returns `true` for a `code` node.
 */
const isCodeNode = (
  maybeMdastNode: unknown,
): maybeMdastNode is mdastType.Code => {
  if (!maybeMdastNode || typeof maybeMdastNode !== 'object') return false;
  return (maybeMdastNode as { type?: unknown }).type === 'code';
};

/**
 * remark plugin: parse the info string of fenced code as
 * `language:title {attributes}` by registering the VFM fenced code syntax on
 * the processor. The title is inline Markdown unless `parseFigcaptionAsInline`
 * is off, and the attribute list that ends the info string goes to the code.
 * @param options - Figcaption options.
 * @returns Transformer that makes each title the `children` of its code.
 */
export const mdast: Plugin<[FigcaptionInlineOptions?], mdastType.Root> =
  function ({
    parseFigcaptionAsInline = DEFAULT_PARSE_FIGCAPTION_AS_INLINE,
  }: FigcaptionInlineOptions = {}) {
    const data = this.data() as {
      micromarkExtensions?: MicromarkExtension[] | undefined;
      fromMarkdownExtensions?: FromMarkdownExtension[] | undefined;
    };
    (data.micromarkExtensions ??= []).push(codeSyntax());
    (data.fromMarkdownExtensions ??= []).push(
      codeFromMarkdown({ parseFigcaptionAsInline }),
    );

    return (tree) => {
      visit(tree, 'code', attachCodeTitle);
    };
  };

const LANGUAGE_CLASS_PREFIX = 'language-';

const languageFromClassList = (code: hast.Element): string | undefined =>
  getClassList(code)
    .find((name) => name.startsWith(LANGUAGE_CLASS_PREFIX))
    ?.slice(LANGUAGE_CLASS_PREFIX.length);

const isPre = (node: hast.Parents): boolean =>
  node.type === 'element' && node.tagName === 'pre';

/**
 * rehype plugin: highlight the text of every `<code>` inside `<pre>` that has
 * a `language-*` class naming a language known to Prism.
 * @returns Transformer.
 */
const highlight = () => (tree: unist.Node) => {
  visitParents(tree as hast.Root, 'element', (node, ancestors) => {
    if (node.tagName !== 'code' || !ancestors.some(isPre)) return;

    const lang = languageFromClassList(node);
    if (!lang || !refractor.registered(lang)) return;

    node.children = refractor.highlight(toString(node), lang)
      .children as hast.ElementContent[];
  });
};

export { highlight as hast };

/**
 * Build a hast element.
 * @param tagName - Element name.
 * @param properties - Properties.
 * @param children - Children.
 * @returns Element.
 */
const element = (
  tagName: string,
  properties: hast.Properties,
  children: hast.ElementContent[],
): hast.Element => ({ type: 'element', tagName, properties, children });

/**
 * Create the to-hast `code` handler: `<pre><code>` with the language class and
 * attributes, wrapped in `<figure>` with a `<figcaption>` when the code has a
 * title.
 * @param options - `assignIdToFigcaption` moves the id from `<code>` to
 *   `<figcaption>`. `languagesWithoutPreClass` lists the languages whose
 *   `<pre>` gets no language class.
 * @returns Handler.
 */
export const handler =
  ({
    assignIdToFigcaption = false,
    languagesWithoutPreClass = [],
  }: CodeOptions = {}): Handler =>
  (state, maybeMdastNode) => {
    if (!isCodeNode(maybeMdastNode)) return undefined;

    const node: CodeWithTitle = maybeMdastNode;
    const value = node.value || '';
    const langMatch = node.lang?.match(/^[^ \t]+(?=[ \t]|$)/);
    const lang = langMatch?.[0] ?? 'text';
    const langClass = 'language-' + lang;

    const title = node.data?.figcaptionTitle;
    // `Code.children` is VFM's own extension of the node (see
    // `CodeWithTitle`); `state.all` only needs `children` at runtime.
    const figcaptionChildren = node.children?.length
      ? expandRaw(state.all(node as unknown as mdastType.Paragraph))
      : title
        ? [u('text', title)]
        : [];
    const children = node.data?.hChildren ?? [u('text', value)];

    const code = element('code', node.data?.hProperties ?? {}, children);
    code.properties = setClassList(code, [langClass, ...getClassList(code)]);
    state.patch(node, code);
    const pre = element(
      'pre',
      languagesWithoutPreClass.includes(lang) ? {} : { className: [langClass] },
      [code],
    );
    state.patch(node, pre);

    if (figcaptionChildren.length === 0) {
      return pre;
    }

    const figcaption = element('figcaption', {}, figcaptionChildren);
    const codeId = getAttribute(code, 'id');
    if (assignIdToFigcaption && codeId) {
      figcaption.properties = setAttribute(figcaption, 'id', codeId);
      code.properties = removeAttribute(code, 'id');
    }

    const figure = element('figure', {}, [figcaption, pre]);
    state.patch(node, figure);
    return figure;
  };
