import { wrapCodeLines } from '@vivliostyle/rehype-wrap-code-lines-next';
import * as v from 'valibot';

export const WrapCodeLinesOptionsSchema = v.object({
  wrapCodeLines: v.optional(
    v.pipe(
      v.boolean(),
      v.description(
        'Wrap each line of code blocks in a `<span class="code-line">`. The `data-vfm-wrap-code-lines` and `data-vfm-no-wrap-code-lines` attributes override this for individual code blocks. Defaults to `false`.',
      ),
    ),
  ),
});

export type WrapCodeLinesOptions = v.InferInput<
  typeof WrapCodeLinesOptionsSchema
>;

/**
 * hast slot: rehype-wrap-code-lines with the `wrapCodeLines` option.
 * @param options - Line wrapping options.
 * @returns Transformer.
 */
const hast = (options: WrapCodeLinesOptions = {}) =>
  wrapCodeLines({ enabledByDefault: options.wrapCodeLines });

export { hast };
