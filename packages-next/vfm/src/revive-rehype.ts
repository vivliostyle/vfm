import rehypeMathML from '@daiji256/rehype-mathml';
import { defaultHandlers, type Handler } from 'mdast-util-to-hast';
import raw from 'rehype-raw';
import type { PluggableList } from 'unified';
import {
  handler as code,
  hast as highlightCode,
  type CodeOptions,
} from './plugins/code.ts';
import {
  mdast as doc,
  formatBody,
  type DocumentOptions,
} from './plugins/document.ts';
import {
  buildFigure,
  hast as deriveImgAltFromFigcaption,
  type FigcaptionInlineOptions,
  type FigureOptions,
} from './plugins/figure.ts';
import {
  createFootnotePlugin,
  hast as settleFootnotePositions,
  type FootnoteOptions,
} from './plugins/footnotes.ts';
import {
  hast as insertCodeBreakMarker,
  type InsertCodeBreakMarkerOptions,
} from './plugins/insert-code-break-marker.ts';
import {
  handlerInlineCode as inlineCode,
  hast as lineBreaks,
  type LineBreaksOptions,
} from './plugins/line-breaks.ts';
import {
  isolatePlugins,
  resolveHandlers,
  type PluginsOptions,
} from './plugins/plugins.ts';
import { replace, type ReplaceOptions } from './plugins/replace.ts';
import {
  rewriteExtension,
  type RewriteExtensionOptions,
} from '@vivliostyle/rehype-rewrite-extension-next';
import {
  resolveRewriteRelativeHrefExtensions,
  type RewriteRelativeHrefExtensionsOptions,
} from './plugins/rewrite-relative-href-extensions.ts';
import type { FileSystemOptions } from '@vivliostyle/rehype-code-src-loader-next';
import {
  hast as codeSrcLoader,
  type CodeSrcLoaderOptions,
} from './plugins/code-src-loader.ts';
import {
  hast as wrapCodeLines,
  type WrapCodeLinesOptions,
} from './plugins/wrap-code-lines.ts';
import { withTableCellTransform } from '@vivliostyle/mdast-to-hast-table-cell-next';
import { resolveTableCellHook, type TableOptions } from './plugins/table.ts';
import { handler as ruby } from '@vivliostyle/remark-ruby-next';
import { partial } from './utils.ts';

export type ReviveRehypeOptions = FigureOptions &
  FigcaptionInlineOptions &
  CodeOptions &
  InsertCodeBreakMarkerOptions &
  FootnoteOptions &
  LineBreaksOptions &
  ReplaceOptions &
  DocumentOptions &
  RewriteRelativeHrefExtensionsOptions &
  TableOptions &
  PluginsOptions &
  FileSystemOptions &
  CodeSrcLoaderOptions &
  WrapCodeLinesOptions;

/**
 * Only `<a>` and `<area>` unconditionally create hyperlinks when they have an
 * `href`, per HTML Standard §4.6. `<base>` and `<link>` instead provide
 * document metadata, so their relative href extensions must remain unchanged.
 * @see {@link https://html.spec.whatwg.org/commit-snapshots/6f84b26bd6eb8bd0e0e8df9819e43e901867166b/#links-created-by-a-and-area-elements}
 */
const relativeHrefRules = (
  value: RewriteRelativeHrefExtensionsOptions['rewriteRelativeHrefExtensions'],
): RewriteExtensionOptions['rules'] => {
  if (
    value === false ||
    value === undefined ||
    (Array.isArray(value) && value.length === 0)
  ) {
    return [];
  }
  const resolver = resolveRewriteRelativeHrefExtensions(value);
  return [
    { selector: 'a[href]', property: 'href', resolver },
    { selector: 'area[href]', property: 'href', resolver },
  ];
};

/**
 * Create Hypertext AST handlers and transformers.
 *
 * `preHast` and `postHast` are defined by the state of the tree. When a
 * built-in plugin is added or moved, keep these guarantees:
 *
 * - Both: the tree has the structure of the output. It is a document with the
 *   content in `<body>` and the attributes of `<html>` and `<body>` set, or
 *   with `partial` a fragment that is the content.
 * - `preHast`: raw HTML is resolved to elements, which includes settling the
 *   positions of `dpub` footnotes among them, code blocks with `data-vfm-src`
 *   have the content of their files and math is MathML, no other hast
 *   transform of VFM ran.
 * - `postHast`: every transform of the content ran.
 * @param options - Options for rehype transformers.
 * @returns Handlers and transformers.
 */
export const reviveRehype = (
  options: ReviveRehypeOptions,
): { handlers: Record<string, Handler>; hastPlugins: PluggableList } => {
  const { toHastHandlers: footnoteHandlers } = createFootnotePlugin(options);
  return {
    handlers: resolveHandlers(
      {
        ruby,
        code: code({
          ...options,
          // rehype-mathml takes `<pre><code class="language-math">` as a
          // display equation, and a `<pre>` with that class as an inline one.
          languagesWithoutPreClass: [
            ...(options.languagesWithoutPreClass ?? []),
            'math',
          ],
        }),
        inlineCode: inlineCode(options),
        paragraph: (state, node) =>
          buildFigure(state, node, options) ??
          defaultHandlers.paragraph(state, node),
        table: withTableCellTransform(
          resolveTableCellHook(options.table?.cell),
        )(defaultHandlers.table),
        ...footnoteHandlers,
      },
      options.plugins?.handlers,
    ),
    hastPlugins: [
      raw,
      settleFootnotePositions,
      partial(doc, options),
      partial(codeSrcLoader, options),
      rehypeMathML,
      ...isolatePlugins(options.plugins?.preHast),
      // Must run after `rehype-raw`: it reads the expanded figcaption.
      partial(deriveImgAltFromFigcaption, options),
      partial(lineBreaks, options),
      highlightCode,
      partial(wrapCodeLines, options),
      partial(insertCodeBreakMarker, options),
      partial(replace, options),
      partial(rewriteExtension, {
        rules: relativeHrefRules(options.rewriteRelativeHrefExtensions),
      }),
      ...isolatePlugins(options.plugins?.postHast),
      formatBody,
    ],
  };
};
