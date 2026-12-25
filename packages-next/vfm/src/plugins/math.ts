import rehypeMathML from '@daiji256/rehype-mathml';
import type { Root } from 'hast';
import { getClassList, setClassList } from 'hast-util-dom-attributes';
import remarkMath from 'remark-math';
import type { PluggableList, Plugin } from 'unified';
import { visit } from 'unist-util-visit';
import * as v from 'valibot';
import { isolatePlugins } from './plugins.js';

export const MathOptionsSchema = v.object({
  math: v.optional(v.pipe(v.boolean(), v.description('Enable math syntax.'))),
});

export type MathOptions = v.InferInput<typeof MathOptionsSchema>;

/**
 * mdast slot: remark-math when `math` is on, which is the default, otherwise
 * a no-op, so that `$` stays ordinary text.
 * @param options - Math options.
 * @returns Plugin.
 */
export const mdast = ({ math = true }: MathOptions = {}) =>
  math ? remarkMath : () => () => {};

const MATH_CLASS = 'language-math';

/**
 * rehype plugin: prepare the code blocks of the language `math` for
 * rehype-mathml, by taking the class `language-math` off their `<pre>`.
 *
 * rehype-mathml converts every element with that class, the outermost one
 * first, and takes `<pre><code class="language-math">` as a display equation
 * and any other element as an inline one. A code block of VFM has the class of
 * its language on `<pre>` as well as on `<code>`, so the `<pre>` would be an
 * inline formula.
 * @returns Transformer.
 */
const mathCodeBlocks: Plugin<[], Root> = () => (tree) => {
  visit(tree, 'element', (code, _index, pre) => {
    if (
      code.tagName !== 'code' ||
      pre?.type !== 'element' ||
      pre.tagName !== 'pre' ||
      !getClassList(code).includes(MATH_CLASS)
    ) {
      return;
    }
    pre.properties = setClassList(
      pre,
      getClassList(pre).filter((name) => name !== MATH_CLASS),
    );
  });
};

/**
 * hast slot: {@link mathCodeBlocks} and rehype-mathml when `math` is on, which
 * is the default, otherwise nothing.
 *
 * Each call returns plugins of their own. unified identifies a plugin by its
 * function and takes a second use of one as a reconfiguration of the first,
 * so the plugins themselves could stand at one place of a pipeline only.
 * @param options - Math options.
 * @returns Plugins.
 */
export const hast = ({ math = true }: MathOptions = {}): PluggableList =>
  math ? isolatePlugins([mathCodeBlocks, rehypeMathML]) : [];
