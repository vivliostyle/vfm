import type { Root } from 'hast';
import { getClassList, setClassList } from 'hast-util-dom-attributes';
import type { Plugin } from 'unified';
import { visit } from 'unist-util-visit';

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
export const hast: Plugin<[], Root> = () => (tree) => {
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
