import { mdast as attribute } from '@vivliostyle/remark-attribute-next';
import { type AnyPlugin, partial } from '../utils.js';

/**
 * Attribute syntax slot (`{#id .class key=value}`).
 *
 * `scope: 'permissive'` keeps every attribute except DOM event handlers, and a
 * trailing list on a heading line applies to the heading, as remark-attr was
 * configured in VFM 2.x. The code plugin has the info string of fenced code
 * processed as a heading line, so the list that ends it is applied the same
 * way.
 */
export const mdast: AnyPlugin = partial(attribute, {
  scope: 'permissive',
  enableAtxHeaderInline: true,
}) as AnyPlugin;
