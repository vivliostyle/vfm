/**
 * Rules of VFM for inline math between single dollars, on top of
 * `micromark-extension-math` (remark-math).
 *
 * remark-math takes any two `$` of a paragraph as a formula, so
 * `There are $3 and $4 bread.` has the formula `3 and` (#388). A dollar is
 * also a currency sign, and two prices in one paragraph are common. VFM
 * therefore adds the rules of the `tex_math_dollars` extension of Pandoc,
 * which the current tree (`packages/vfm`) follows as well:
 *
 * - the opening `$` is followed by a character that is not whitespace
 * - the closing `$` follows a character that is not whitespace
 * - the closing `$` is not followed by a digit
 *
 * A formula that does not meet them is text, from its opening `$` on. The
 * rules apply to single dollars only: `$$ x = y $$` and `$$x$$7` are inline
 * formulas as in remark-math, because a sequence of dollars is unlikely to be
 * a currency sign.
 */

import { math as mathSyntax } from 'micromark-extension-math';
import { asciiDigit } from 'micromark-util-character';
import { codes } from 'micromark-util-symbol';
import type {
  Construct,
  Extension,
  State,
  TokenizeContext,
  Tokenizer,
} from 'micromark-util-types';
import type { Root } from 'mdast';
import type { Plugin } from 'unified';

/** Name of the construct of `micromark-extension-math` for inline math. */
const MATH_TEXT = 'mathText';

/**
 * Whether the source of a formula between single dollars starts or ends with
 * whitespace inside the dollars.
 */
const PADDED_SINGLE_DOLLAR = /^\$(?:\s|.*\s\$$)/su;

/**
 * Get the `mathText` construct of `micromark-extension-math`, which the
 * package does not export by itself.
 * @returns Construct for inline math.
 */
const originalMathText = (): Construct => {
  const construct = mathSyntax().text?.[codes.dollarSign];
  if (!construct || Array.isArray(construct) || construct.name !== MATH_TEXT) {
    throw new Error(
      'micromark-extension-math does not provide the `mathText` construct.',
    );
  }
  return construct;
};

/**
 * Create the construct for inline math with the rules of VFM: the one of
 * `micromark-extension-math`, which is then refused when the formula between
 * single dollars does not meet the rules.
 * @returns Construct for inline math.
 */
const vfmMathText = (): Construct => {
  const original = originalMathText();

  /**
   * Tokenize inline math with the original tokenizer and check the result.
   * @param effects - Tokenizer effects.
   * @param ok - Success state.
   * @param nok - Failure state.
   * @returns Initial state.
   */
  const tokenize: Tokenizer = function (
    this: TokenizeContext,
    effects,
    ok,
    nok,
  ) {
    /**
     * After the closing dollars: refuse a formula between single dollars
     * that is padded with whitespace or followed by a digit.
     * @param code - Character code after the formula.
     * @returns Next state.
     */
    const after: State = (code) => {
      // The original tokenizer has just exited the token of the formula.
      const exit = this.events[this.events.length - 1];
      const source = exit ? this.sliceSerialize(exit[1]) : '';
      const single = !source.startsWith('$$');
      return single && (asciiDigit(code) || PADDED_SINGLE_DOLLAR.test(source))
        ? nok(code)
        : ok(code);
    };

    return original.tokenize.call(this, effects, after, nok);
  };

  return { ...original, name: 'vfmMathText', tokenize };
};

/**
 * Create the micromark extension that replaces the inline math of
 * `micromark-extension-math` with the one that follows the rules of VFM.
 * @returns Extension to register on a remark processor
 *   (`micromarkExtensions`), after the one of remark-math.
 */
export const mathDollarSyntax = (): Extension => ({
  text: { [codes.dollarSign]: vfmMathText() },
  disable: { null: [MATH_TEXT] },
});

/**
 * remark plugin: apply the rules of VFM to inline math between single
 * dollars, so that dollars as currency signs are text. Use it after
 * remark-math, which provides the syntax and the nodes.
 */
export const mdast: Plugin<[], Root> = function () {
  const data = this.data() as {
    micromarkExtensions?: Extension[] | undefined;
  };
  (data.micromarkExtensions ??= []).push(mathDollarSyntax());
};
