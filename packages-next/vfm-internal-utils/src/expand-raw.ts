import type * as hast from 'hast';
import { raw } from 'hast-util-raw';

/**
 * Parse the `raw` nodes (embedded HTML) among `children` into hast nodes.
 * `children` are parsed as a fragment of their own, so a tag left open in them
 * is closed at the end of the fragment.
 * @param children - Content that may contain `raw` nodes at any depth.
 * @returns Content without `raw` nodes.
 */
export const expandRaw = (
  children: hast.ElementContent[],
): hast.ElementContent[] =>
  (raw({ type: 'root', children }) as hast.Root)
    .children as hast.ElementContent[];
