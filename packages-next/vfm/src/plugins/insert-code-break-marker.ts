import {
  insertCodeBreakMarker,
  InsertCodeBreakMarkerOptionsSchema as RehypeInsertCodeBreakMarkerOptionsSchema,
} from '@vivliostyle/rehype-insert-code-break-marker-next';
import * as v from 'valibot';

export const InsertCodeBreakMarkerOptionsSchema = v.object({
  insertCodeBreakMarker: v.optional(
    v.pipe(
      RehypeInsertCodeBreakMarkerOptionsSchema,
      v.description(
        'Insert break markers into code block lines that exceed the row width. `breakAtEm` is the row width in em, and `markEm` is the width in em of the mark displayed at a break marker.',
      ),
    ),
  ),
});

export type InsertCodeBreakMarkerOptions = v.InferInput<
  typeof InsertCodeBreakMarkerOptionsSchema
>;

/**
 * hast slot: rehype-insert-code-break-marker with the `insertCodeBreakMarker`
 * option.
 * @param options - Break marker options.
 * @returns Transformer.
 */
const hast = (options: InsertCodeBreakMarkerOptions = {}) =>
  insertCodeBreakMarker(options.insertCodeBreakMarker);

export { hast };
