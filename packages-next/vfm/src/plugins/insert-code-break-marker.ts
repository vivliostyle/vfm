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
        'Insert break markers into code block lines that exceed the row width. `breakAt` is the row width, `markSize` is the width of the mark displayed at a break marker, and `tabSize` is the distance between tab stops, all in half-width characters.',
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
