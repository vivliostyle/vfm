import * as v from 'valibot';
import { CodeSrcLoaderOptionsSchema } from './code-src-loader.ts';
import { CodeOptionsSchema } from './code.ts';
import { DocumentSerializableOptionsSchema } from './document.ts';
import {
  FigcaptionInlineOptionsSchema,
  FigureOptionsSchema,
} from './figure.ts';
import { FootnoteOptionsSchema } from './footnotes.ts';
import { InsertCodeBreakMarkerOptionsSchema } from './insert-code-break-marker.ts';
import { LineBreaksOptionsSchema } from './line-breaks.ts';
import { RewriteRelativeHrefExtensionsOptionsSchema } from './rewrite-relative-href-extensions.ts';
import { TableOptionsSchema } from './table.ts';
import { WrapCodeLinesOptionsSchema } from './wrap-code-lines.ts';

/**
 * Plugin options that can be expressed as serializable data.
 *
 * Excludes `ReplaceOptions` whose `match` callback is essential, since
 * stripping it would yield a useless type. Options whose function members are
 * only *optional customizations* (e.g. `FootnoteOptions` factories) remain
 * included; at boundaries where serialization is required (YAML frontmatter
 * etc.), apply `StripFunctions<>` to drop those callbacks while keeping the
 * declarative core intact.
 *
 * Used as the shared core between `StringifyMarkdownOptions` (programmatic
 * input) and `VFMSettings` (YAML-parsed input).
 */
export const SerializablePluginOptionsSchema = v.intersect([
  LineBreaksOptionsSchema,
  DocumentSerializableOptionsSchema,
  FigureOptionsSchema,
  FigcaptionInlineOptionsSchema,
  CodeOptionsSchema,
  WrapCodeLinesOptionsSchema,
  InsertCodeBreakMarkerOptionsSchema,
  FootnoteOptionsSchema,
  RewriteRelativeHrefExtensionsOptionsSchema,
  TableOptionsSchema,
  CodeSrcLoaderOptionsSchema,
]);

export type SerializablePluginOptions = v.InferInput<
  typeof SerializablePluginOptionsSchema
>;
