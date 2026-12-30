import { FileSystemOptionsSchema } from '@vivliostyle/rehype-code-src-loader-next';
import rehypeStringify from 'rehype-stringify';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified, type Processor } from 'unified';
import * as v from 'valibot';
import { SerializablePluginOptionsSchema } from './plugins/options.ts';
import { type Metadata, readMetadata } from './plugins/metadata.ts';
import { PluginsOptionsSchema } from './plugins/plugins.ts';
import { ReplaceOptionsSchema, type ReplaceRule } from './plugins/replace.ts';
import { reviveParse as markdown } from './revive-parse.ts';
import { reviveRehype as html } from './revive-rehype.ts';
import { debug, inspect } from './utils.ts';

// Load the augmentation of `mdast` that adds the nodes of remark-math,
// `inlineMath` and `math`. TypeScript emits a re-export to the declaration
// file, so a program that reads the types of this package loads it as well.
export type {} from 'mdast-util-math';

// Expose metadata reading by VFM
export * from './plugins/metadata.ts';

// Re-export per-plugin schemas + their derived types so downstream consumers
// (e.g. vivliostyle-cli's config schema) can compose VFM options through the
// same source-of-truth schemas this package validates against internally.
export {
  DEFAULT_LINE_BREAKS_IGNORE,
  LineBreaksModeSchema,
  LineBreaksOptionsSchema,
  type LineBreaksMode,
  type LineBreaksOptions,
} from './plugins/line-breaks.ts';
export { CodeOptionsSchema, type CodeOptions } from './plugins/code.ts';
export {
  WrapCodeLinesOptionsSchema,
  type WrapCodeLinesOptions,
} from './plugins/wrap-code-lines.ts';
export {
  InsertCodeBreakMarkerOptionsSchema,
  type InsertCodeBreakMarkerOptions,
} from './plugins/insert-code-break-marker.ts';
export {
  ImgFigcaptionOrderSchema,
  FigureOptionsSchema,
  FigcaptionInlineOptionsSchema,
  type ImgFigcaptionOrder,
  type FigureOptions,
  type FigcaptionInlineOptions,
} from './plugins/figure.ts';
export {
  DocumentSerializableOptionsSchema,
  type DocumentOptions,
} from './plugins/document.ts';
export {
  FootnoteModeSchema,
  FootnoteOptionsSchema,
  YamlFootnoteOptionsSchema,
  type FootnoteMode,
  type FootnoteOptions,
  type YamlFootnoteOptions,
  type DpubCallFactory,
  type DpubBodyFactory,
  type GcpmBodyFactory,
  type GcpmDuplicatedCallFactory,
} from './plugins/footnotes.ts';
export {
  ReplaceRuleSchema,
  ReplaceOptionsSchema,
  type ReplaceRule,
  type ReplaceOptions,
} from './plugins/replace.ts';
export {
  RewriteRelativeHrefExtensionsOptionsSchema,
  type RewriteRelativeHrefExtensionsOptions,
} from './plugins/rewrite-relative-href-extensions.ts';
export {
  TableOptionsSchema,
  TableCellHookSchema,
  TableCellOptionSchema,
  TableCellPresetSchema,
  YamlTableOptionsSchema,
  type TableCellAlign,
  type TableCellContext,
  type TableCellFactory,
  type TableCellHook,
  type TableCellOption,
  type TableCellPreset,
  type TableOptions,
  type YamlTableOptions,
} from './plugins/table.ts';
export {
  PluginsOptionsSchema,
  UserPluginsSchema,
  type HandlerFactory,
  type PluginsOptions,
  type UserPlugins,
} from './plugins/plugins.ts';
export {
  SerializablePluginOptionsSchema,
  type SerializablePluginOptions,
} from './plugins/options.ts';
export {
  nodeFileSystem,
  FileSystemOptionsSchema,
  type FileSystem,
  type FileSystemOptions,
} from '@vivliostyle/rehype-code-src-loader-next';
export {
  CodeSrcLoaderOptionsSchema,
  type CodeSrcLoaderOptions,
} from './plugins/code-src-loader.ts';

// The raw intersect schema. Kept internal so its inferred TS type does not
// leak `.pnpm/...` paths through pnpm-isolated downstream installs. The
// public `StringifyMarkdownOptionsSchema` below is annotated with the
// nominal `StringifyMarkdownOptions` interface to keep TS d.ts emit
// portable (TS2742).
const _stringifyMarkdownOptionsSchema = v.intersect([
  v.object({
    style: v.optional(
      v.pipe(
        v.union([v.string(), v.array(v.string())]),
        v.description('Custom stylesheet path/URL.'),
      ),
    ),
    title: v.optional(
      v.pipe(
        v.string(),
        v.description('Document title (ignored in partial mode).'),
      ),
    ),
    language: v.optional(
      v.pipe(
        v.string(),
        v.description('Document language (ignored in partial mode).'),
      ),
    ),
  }),
  SerializablePluginOptionsSchema,
  ReplaceOptionsSchema,
  PluginsOptionsSchema,
  FileSystemOptionsSchema,
]);

/**
 * Option for convert Markdown to a stringify (HTML).
 *
 * Declared as `interface` so that downstream consumers (e.g.
 * vivliostyle-cli) see a stable nominal name instead of
 * `v.InferInput<typeof StringifyMarkdownOptionsSchema>`. The latter form
 * causes TypeScript to expand the schema's structural shape during
 * declaration emit and pulls non-portable `.pnpm/...` paths through pnpm
 * isolated installs (TS2742). The compile-time check below pins this
 * interface to the schema, so a drift in either direction is rejected.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the empty body is intentional; see the JSDoc above for rationale.
export interface StringifyMarkdownOptions extends v.InferInput<
  typeof _stringifyMarkdownOptionsSchema
> {}

/** Schema for {@link StringifyMarkdownOptions}. */
export const StringifyMarkdownOptionsSchema: v.GenericSchema<StringifyMarkdownOptions> =
  _stringifyMarkdownOptionsSchema;

export interface Hooks {
  afterParse: ReplaceRule[];
}

/**
 * Check and update metadata with options.
 * @param metadata - Metadata.
 * @param options - Options.
 */
const checkMetadata = (
  metadata: Metadata,
  options: StringifyMarkdownOptions,
) => {
  if (metadata.title === undefined && options.title !== undefined) {
    metadata.title = options.title;
  }

  if (metadata.lang === undefined && options.language !== undefined) {
    metadata.lang = options.language;
  }

  if (options.style) {
    if (metadata.link === undefined) {
      metadata.link = [];
    }

    if (typeof options.style === 'string') {
      metadata.link.push([
        { name: 'rel', value: 'stylesheet' },
        { name: 'type', value: 'text/css' },
        { name: 'href', value: options.style },
      ]);
    } else if (Array.isArray(options.style)) {
      for (const style of options.style) {
        metadata.link.push([
          { name: 'rel', value: 'stylesheet' },
          { name: 'type', value: 'text/css' },
          { name: 'href', value: style },
        ]);
      }
    }
  }
};

/**
 * Create Unified processor for Markdown AST and Hypertext AST.
 * @param options - Options.
 * @returns Unified processor.
 */
export function VFM(
  {
    style = undefined,
    partial,
    title = undefined,
    language = undefined,
    replace,
    lineBreaks,
    imgFigcaptionOrder,
    assignIdToFigcaption,
    languagesWithoutPreClass,
    wrapCodeLines,
    insertCodeBreakMarker,
    parseFigcaptionAsInline,
    footnote,
    rewriteRelativeHrefExtensions,
    table,
    plugins,
    fileSystem,
    codeSrcLoader,
  }: StringifyMarkdownOptions = {},
  metadata: Metadata = {},
): Processor {
  checkMetadata(metadata, { style, title, language });

  // Prioritize metadata `vfm` settings over options
  if (metadata.vfm) {
    if (metadata.vfm.partial !== undefined) {
      partial = metadata.vfm.partial;
    }
    if (metadata.vfm.lineBreaks !== undefined) {
      lineBreaks = metadata.vfm.lineBreaks;
    }
    if (metadata.vfm.imgFigcaptionOrder !== undefined) {
      imgFigcaptionOrder = metadata.vfm.imgFigcaptionOrder;
    }
    if (metadata.vfm.assignIdToFigcaption !== undefined) {
      assignIdToFigcaption = metadata.vfm.assignIdToFigcaption;
    }
    if (metadata.vfm.languagesWithoutPreClass !== undefined) {
      languagesWithoutPreClass = metadata.vfm.languagesWithoutPreClass;
    }
    if (metadata.vfm.wrapCodeLines !== undefined) {
      wrapCodeLines = metadata.vfm.wrapCodeLines;
    }
    if (metadata.vfm.insertCodeBreakMarker !== undefined) {
      insertCodeBreakMarker = metadata.vfm.insertCodeBreakMarker;
    }
    if (metadata.vfm.parseFigcaptionAsInline !== undefined) {
      parseFigcaptionAsInline = metadata.vfm.parseFigcaptionAsInline;
    }
    if (metadata.vfm.footnote !== undefined) {
      footnote = metadata.vfm.footnote;
    }
    if (metadata.vfm.rewriteRelativeHrefExtensions !== undefined) {
      rewriteRelativeHrefExtensions =
        metadata.vfm.rewriteRelativeHrefExtensions;
    }
    if (metadata.vfm.table !== undefined) {
      table = metadata.vfm.table;
    }
    if (metadata.vfm.codeSrcLoader !== undefined) {
      codeSrcLoader = metadata.vfm.codeSrcLoader;
    }
  }

  const mdastPlugins = markdown({
    lineBreaks,
    parseFigcaptionAsInline,
    plugins,
  });
  const { handlers, hastPlugins } = html({
    imgFigcaptionOrder,
    assignIdToFigcaption,
    languagesWithoutPreClass,
    wrapCodeLines,
    insertCodeBreakMarker,
    parseFigcaptionAsInline,
    footnote,
    lineBreaks,
    replace,
    partial,
    metadata,
    rewriteRelativeHrefExtensions,
    table,
    plugins,
    fileSystem,
    codeSrcLoader,
  });

  return unified().use([
    remarkParse,
    ...mdastPlugins,
    inspect('mdast'),
    [
      remarkRehype,
      {
        allowDangerousHtml: true,
        handlers,
      },
    ],
    ...hastPlugins,
    inspect('hast'),
    rehypeStringify,
  ]);
}

/**
 * Convert markdown to a stringify (HTML).
 * @param markdownString - Markdown string.
 * @param options - Options.
 * @returns HTML string.
 */
export function stringify(
  markdownString: string,
  options: StringifyMarkdownOptions = {},
  metadata: Metadata = readMetadata(markdownString),
): string {
  const processor = VFM(options, metadata);
  const vfile = processor.processSync(markdownString);
  debug(vfile.data);
  return String(vfile);
}
