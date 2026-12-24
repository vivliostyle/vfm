import {
  DEFAULT_IGNORE,
  discardEastAsianLineBreaksInText,
  eastAsianLineBreaks,
  handlerInlineCode as eastAsianInlineCode,
} from '@vivliostyle/rehype-east-asian-line-breaks-next';
import type { Handler } from 'mdast-util-to-hast';
import breaks from 'remark-breaks';
import * as v from 'valibot';

export { DEFAULT_IGNORE as DEFAULT_LINE_BREAKS_IGNORE };

export const LineBreaksModeSchema = v.union([
  v.literal('soft'),
  v.literal('hard'),
  v.literal('east-asian'),
]);

/**
 * How a line break of the source is output.
 *
 * - `'soft'`: as a line break, which a browser renders as a space.
 * - `'hard'`: as `<br>`, for a line break inside a Markdown paragraph.
 * - `'east-asian'`: as nothing when it stands between East Asian characters,
 *   and as a line break otherwise.
 */
export type LineBreaksMode = v.InferInput<typeof LineBreaksModeSchema>;

export const LineBreaksOptionsSchema = v.object({
  lineBreaks: v.optional(
    v.pipe(
      v.union([
        LineBreaksModeSchema,
        v.variant('mode', [
          v.object({ mode: v.literal('soft') }),
          v.object({ mode: v.literal('hard') }),
          v.object({
            mode: v.literal('east-asian'),
            ignore: v.optional(
              v.pipe(
                v.string(),
                v.description(
                  `Selector list of the elements whose line breaks are kept. It replaces the default, \`${DEFAULT_IGNORE}\`.`,
                ),
              ),
            ),
          }),
        ]),
      ]),
      v.description(
        "How a line break of the source is output. `'soft'` (default): as a line break. `'hard'`: as `<br>`, for a line break inside a Markdown paragraph. `'east-asian'`: as nothing when it stands between East Asian characters.",
      ),
    ),
  ),
});

export type LineBreaksOptions = v.InferInput<typeof LineBreaksOptionsSchema>;

const modeOf = ({ lineBreaks = 'soft' }: LineBreaksOptions): LineBreaksMode =>
  typeof lineBreaks === 'string' ? lineBreaks : lineBreaks.mode;

const ignoreOf = ({ lineBreaks }: LineBreaksOptions): string | undefined =>
  typeof lineBreaks === 'object' && lineBreaks.mode === 'east-asian'
    ? lineBreaks.ignore
    : undefined;

/**
 * mdast slot: remark-breaks when `lineBreaks` is `'hard'`, otherwise a no-op.
 * @param options - Line break options.
 * @returns Plugin.
 */
export const mdast = (options: LineBreaksOptions = {}) =>
  modeOf(options) === 'hard' ? breaks : () => () => {};

/**
 * Handler of `inlineCode`: the one of rehype-east-asian-line-breaks when
 * `lineBreaks` is `'east-asian'`.
 * @param options - Line break options.
 * @returns Handler, or `undefined` for the default one.
 */
export const handlerInlineCode = (
  options: LineBreaksOptions = {},
): Handler | undefined =>
  modeOf(options) === 'east-asian' ? eastAsianInlineCode : undefined;

/**
 * hast slot: rehype-east-asian-line-breaks when `lineBreaks` is
 * `'east-asian'`, otherwise a no-op.
 * @param options - Line break options, and the language of the document.
 * @returns Transformer.
 */
const lineBreaks = (
  options: LineBreaksOptions & { lang?: string | undefined } = {},
) =>
  modeOf(options) === 'east-asian'
    ? eastAsianLineBreaks({ lang: options.lang, ignore: ignoreOf(options) })
    : () => {};

export { lineBreaks as hast };

/**
 * Apply `lineBreaks` to a text that is output outside the tree, such as the
 * one of `<title>`.
 * @param text - Text.
 * @param options - Line break options, and the language of the text.
 * @returns Text without the line breaks that `'east-asian'` discards, or
 *   `text` as it is for the other modes.
 */
export const applyToText = (
  text: string,
  options: LineBreaksOptions & { lang?: string | undefined } = {},
): string =>
  modeOf(options) === 'east-asian'
    ? discardEastAsianLineBreaksInText(text, options.lang)
    : text;
