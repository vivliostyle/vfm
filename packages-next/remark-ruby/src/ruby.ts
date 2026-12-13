import type { Extension as FromMarkdownExtension } from 'mdast-util-from-markdown';
import type { Handler } from 'mdast-util-to-hast';
import type { Extension as MicromarkExtension } from 'micromark-util-types';
import type { Plugin } from 'unified';
import { u } from 'unist-builder';
import type { ElementContent } from 'hast';
import {
  RP_CLOSE,
  RP_OPEN,
  rubyFromMarkdown,
  splitRubyBase,
  type Ruby,
} from './mdast-util.js';
import { ruby as rubySyntax } from './micromark-extension.js';

export type { Ruby, RubyData } from './mdast-util.js';
export { RP_CLOSE, RP_OPEN, rubyFromMarkdown } from './mdast-util.js';
export { ruby as rubySyntax } from './micromark-extension.js';

/**
 * Whether `node` is a `ruby` node produced by {@link rubyFromMarkdown}.
 * @param node - Any value handed to the to-hast handler.
 * @returns `true` for a `ruby` node.
 */
const isRuby = (node: unknown): node is Ruby =>
  !!node &&
  typeof node === 'object' &&
  (node as { type?: unknown }).type === 'ruby' &&
  typeof (node as { rubyText?: unknown }).rubyText === 'string';

/**
 * remark plugin: parse `{base|ruby}` into `ruby` nodes by registering the
 * micromark and `mdast-util-from-markdown` extensions on the processor.
 */
export const mdast: Plugin = function () {
  const data = this.data() as {
    micromarkExtensions?: MicromarkExtension[] | undefined;
    fromMarkdownExtensions?: FromMarkdownExtension[] | undefined;
  };
  (data.micromarkExtensions ??= []).push(rubySyntax());
  (data.fromMarkdownExtensions ??= []).push(rubyFromMarkdown());
};

/**
 * Create an `<rp>` element.
 * @param text - Fallback parenthesis.
 * @returns The `<rp>` element.
 */
const createRp = (text: string): ElementContent =>
  u('element', { tagName: 'rp', properties: {} }, [u('text', text)]);

/**
 * Create an `<rt>` element between the `<rp>` elements that hold the fallback
 * parentheses ({@link RP_OPEN}, {@link RP_CLOSE}). An empty ruby text, which a
 * mono ruby can have (`{紫陽花|あじ||さい}`), gets no `<rp>`: there is nothing
 * to put in parentheses.
 * @param text - Ruby text.
 * @returns `<rp> (</rp><rt>text</rt><rp>)</rp>`, or `<rt></rt>` alone.
 */
const createRt = (text: string): ElementContent[] => {
  const rt = u('element', { tagName: 'rt', properties: {} }, [u('text', text)]);
  return text === '' ? [rt] : [createRp(RP_OPEN), rt, createRp(RP_CLOSE)];
};

/**
 * Children of the `<ruby>` element of a mono ruby: each character of the base
 * followed by its `<rt>`.
 * @param node - `ruby` node.
 * @returns The children, or `undefined` when the node is not a mono ruby
 *   (no `rubyTexts`, or their number does not match the base).
 */
const createMonoRubyChildren = (node: Ruby): ElementContent[] | undefined => {
  const texts = node.rubyTexts;
  const chars = texts && splitRubyBase(node);
  if (!texts || !chars || chars.length !== texts.length) {
    return undefined;
  }
  return chars.flatMap((char, index) => [
    u('text', char),
    ...createRt(texts[index]!),
  ]);
};

/**
 * mdast-util-to-hast handler: `ruby` node to
 * `<ruby>base<rp> (</rp><rt>ruby</rt><rp>)</rp></ruby>`, or to a `<ruby>` with
 * each character of the base followed by its own `<rp>`, `<rt>`, `<rp>` for a
 * mono ruby.
 * @param state - to-hast state.
 * @param node - Node to handle; anything but a `ruby` node is left to the
 *   default handling.
 * @returns The `<ruby>` element, or `undefined` for other nodes.
 */
export const handler: Handler = (state, node) => {
  if (!isRuby(node)) return undefined;
  const children = createMonoRubyChildren(node) ?? [
    ...state.all(node),
    ...createRt(node.rubyText),
  ];
  const ruby = u('element', { tagName: 'ruby', properties: {} }, children);
  state.patch(node, ruby);
  return state.applyData(node, ruby);
};
