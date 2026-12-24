import { bodyOrRoot } from '@vivliostyle/vfm-internal-utils-next';
import type * as hast from 'hast';
import {
  findAndReplace,
  type FindAndReplaceTuple,
} from 'hast-util-find-and-replace';
import { h } from 'hastscript';
import type { Node } from 'unist';
import * as v from 'valibot';

type H = typeof h;

/**
 * Replace rule.
 *
 * Declared as `interface` so TS keeps `ReplaceRule` as a nominal name in
 * `.d.ts` output. Without it, `v.intersect` consumers inline the
 * structural form, which reaches `typeof h` from `hastscript` and trips
 * TS2883 because `hastscript/lib/core.js` is not in its `exports` map.
 * The schema below pins to this type via `v.GenericSchema<ReplaceRule>`,
 * so TS rejects drift at compile time.
 *
 * @todo Drop the interface + annotation pinning once `hastscript` exposes
 *   `core.js` (or `HChild`/`HProperties`) through its `package.json#exports`
 *   so consumers can resolve the canonical path TypeScript records for
 *   those names. As of `hastscript@9.0.1`, only the package root is
 *   exposed.
 *
 * `match` is curried: the outer function receives what VFM supplies
 * (`{ h }`, the hastscript `h`) and returns the function that builds the
 * replacement from one match of `test`. This is the same shape as the element
 * factories of the footnote and table options.
 */
export interface ReplaceRule {
  test: RegExp;
  match: ({ h }: { h: H }) => (result: RegExpMatchArray) => Node | string;
}

export const ReplaceRuleSchema: v.GenericSchema<ReplaceRule> = v.object({
  test: v.instance(RegExp),
  match: v.pipe(
    v.function() as v.GenericSchema<ReplaceRule['match']>,
    v.metadata({
      typeString:
        '({ h }: { h: typeof import("hastscript").h }) => (result: RegExpMatchArray) => import("unist").Node | string',
    }),
  ),
});

export interface ReplaceOptions {
  replace?: ReplaceRule[] | undefined;
}

export const ReplaceOptionsSchema: v.GenericSchema<ReplaceOptions> = v.object({
  replace: v.optional(v.array(ReplaceRuleSchema)),
});

/**
 * hast plugin: apply the `replace` rules to text with
 * `hast-util-find-and-replace`.
 * @param options - Replace options.
 * @returns Transformer, or `undefined` when there are no rules.
 * @throws TypeError when `match` of a rule does not return a function, which
 *   is what a rule written in the former `(result, h)` form does.
 */
export function replace({ replace: rules = [] }: ReplaceOptions = {}) {
  if (rules.length === 0) return;
  const search: FindAndReplaceTuple[] = rules.map((rule) => {
    const match: unknown = rule.match({ h });
    if (typeof match !== 'function') {
      throw new TypeError(
        'match of a replace rule must be curried: ({ h }) => (result) => node',
      );
    }
    const build = match as ReturnType<ReplaceRule['match']>;
    return [
      rule.test,
      (...result: RegExpMatchArray) =>
        build(result) as hast.ElementContent | string,
    ];
  });
  return (tree: Node) => {
    findAndReplace(bodyOrRoot(tree as hast.Root), search);
  };
}
