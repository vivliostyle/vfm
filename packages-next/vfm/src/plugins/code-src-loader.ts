import {
  codeSrcLoader,
  CodeSrcLoaderSerializableOptionsSchema,
  type FileSystemOptions,
} from '@vivliostyle/rehype-code-src-loader-next';
import * as v from 'valibot';

export const CodeSrcLoaderOptionsSchema = v.object({
  codeSrcLoader: v.optional(
    v.pipe(
      CodeSrcLoaderSerializableOptionsSchema,
      v.description(
        'Options for code loaded from a file with `data-vfm-src`. `stripIndent` controls whether leading indentation is removed from the loaded lines by default.',
      ),
    ),
  ),
});

export type CodeSrcLoaderOptions = v.InferInput<
  typeof CodeSrcLoaderOptionsSchema
>;

/**
 * hast slot: rehype-code-src-loader with the `fileSystem` and `codeSrcLoader`
 * options.
 * @param options - File system and code loading options.
 * @returns Transformer.
 */
const hast = (options: FileSystemOptions & CodeSrcLoaderOptions = {}) =>
  codeSrcLoader({ ...options.codeSrcLoader, fileSystem: options.fileSystem });

export { hast };
