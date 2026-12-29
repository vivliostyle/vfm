import type { Extension as FromMarkdownExtension } from 'mdast-util-from-markdown';
import type { Extension as MicromarkExtension } from 'micromark-util-types';
import type { Plugin } from 'unified';
import { attributeFromMarkdown, type Options } from './mdast-util.ts';
import { attributeSyntax } from './micromark-extension.ts';

export type { AttributeInline, Options, Scope } from './mdast-util.ts';
export { attributeFromMarkdown } from './mdast-util.ts';
export { attributeSyntax } from './micromark-extension.ts';

/**
 * remark plugin: parse `{#id .class key=value}` attribute lists and attach
 * them to the node they follow as `data.hProperties`.
 * @param options - Options.
 */
export const mdast: Plugin<[(Options | null | undefined)?]> = function (
  options,
) {
  const data = this.data() as {
    micromarkExtensions?: MicromarkExtension[] | undefined;
    fromMarkdownExtensions?: FromMarkdownExtension[] | undefined;
  };
  (data.micromarkExtensions ??= []).push(attributeSyntax());
  (data.fromMarkdownExtensions ??= []).push(attributeFromMarkdown(options));
};
