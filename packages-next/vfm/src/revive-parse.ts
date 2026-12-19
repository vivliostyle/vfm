import remarkCjkFriendly from 'remark-cjk-friendly';
import remarkCjkFriendlyGfmStrikethrough from 'remark-cjk-friendly-gfm-strikethrough';
import frontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import type { PluggableList } from 'unified';
import { mdast as attr } from './plugins/attr.js';
import { mdast as code } from './plugins/code.js';
import {
  mdast as attachImageLabelContent,
  type FigcaptionInlineOptions,
} from './plugins/figure.js';
import { mdast as footnote } from './plugins/footnotes.js';
import {
  mdast as lineBreaks,
  type LineBreaksOptions,
} from './plugins/line-breaks.js';
import { mdast as math, type MathOptions } from './plugins/math.js';
import { isolatePlugins, type PluginsOptions } from './plugins/plugins.js';
import { mdast as ruby } from '@vivliostyle/remark-ruby-next';
import { mdast as section } from '@vivliostyle/remark-sectionize-next';
import { mdast as slug } from './plugins/slug.js';
import { partial } from './utils.js';

export type ReviveParseOptions = FigcaptionInlineOptions &
  LineBreaksOptions &
  MathOptions &
  PluginsOptions;

/**
 * Create Markdown AST parsers.
 *
 * The plugins of the user stand at both ends. For a transformer that is the
 * order of execution. For a syntax extension it is the priority, where the one
 * registered later wins: VFM over `preMdast`, `postMdast` over VFM.
 * @param options - Options for mdast parsers.
 * @returns Parsers.
 */
export const reviveParse = (options: ReviveParseOptions): PluggableList => [
  ...isolatePlugins(options.plugins?.preMdast),
  // GFM (table, strikethrough, autolink literal, footnote reference and
  // definition). Replaces remark-parse 8's `{ gfm: true }` option.
  // Strikethrough keeps the default `singleTilde: true` here and in the CJK
  // friendly variant below: `~text~` is a strikethrough like `~~text~~`, as
  // in the GFM specification and on GitHub (#324). To turn it off, pass
  // `singleTilde: false` to both plugins; the second one overrides the
  // construct of the first.
  remarkGfm,
  // CJK friendly emphasis (#318, #193). CommonMark does not let `**` / `__`
  // open or close when punctuation sits inside and a letter outside, which
  // breaks `**構文木（AST）**に変換`. These replace the `attention` and
  // strikethrough constructs so that a CJK character next to the delimiter
  // run counts like whitespace. They must come after remark-gfm, whose
  // strikethrough construct the second one overrides.
  remarkCjkFriendly,
  remarkCjkFriendlyGfmStrikethrough,
  partial(attachImageLabelContent, options),
  lineBreaks(options),
  partial(math, options),
  ruby,
  footnote,
  attr,
  slug,
  section,
  partial(code, options),
  frontmatter,
  ...isolatePlugins(options.plugins?.postMdast),
];
