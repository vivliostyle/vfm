import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type * as hast from 'hast';
import { getAttribute, hasAttribute } from 'hast-util-dom-attributes';
import stripIndent from 'strip-indent';
import type * as unist from 'unist';
import { u } from 'unist-builder';
import { visitParents } from 'unist-util-visit-parents';
import upath from 'upath';
import * as v from 'valibot';
import type { VFile } from 'vfile';

/** File system used to read files referenced by `data-vfm-src`. */
export interface FileSystem {
  /**
   * Read a file as text.
   * @param path - Absolute path of the file, separated by `/`.
   * @returns Text of the file.
   * @throws When the file cannot be read.
   */
  readFileSync: (path: string) => string;
}

/** Node.js file system. Reads files as UTF-8. */
export const nodeFileSystem: FileSystem = {
  readFileSync: (path) => readFileSync(path, 'utf8'),
};

/** Schema for the plugin's serializable options. */
export const CodeSrcLoaderSerializableOptionsSchema = v.object({
  stripIndent: v.optional(
    v.pipe(
      v.boolean(),
      v.description(
        'Whether to remove leading indentation from the loaded lines when neither `data-vfm-strip-indent` nor `data-vfm-no-strip-indent` is set on the `<code>` element or an ancestor. Defaults to `true`.',
      ),
    ),
  ),
});

export type CodeSrcLoaderSerializableOptions = v.InferInput<
  typeof CodeSrcLoaderSerializableOptionsSchema
>;

export interface FileSystemOptions {
  fileSystem?: FileSystem | undefined;
}

const isFileSystem = (value: unknown): value is FileSystem =>
  typeof value === 'object' &&
  value !== null &&
  'readFileSync' in value &&
  typeof value.readFileSync === 'function';

const fileSystemOptions = {
  fileSystem: v.optional(
    v.pipe(
      v.custom<FileSystem>(isFileSystem),
      v.metadata({
        typeString: '{ readFileSync: (path: string) => string }',
      }),
      v.description(
        'File system used to read files referenced by `data-vfm-src`. Defaults to the Node.js file system, which reads files as UTF-8.',
      ),
    ),
  ),
};

/** Schema for the `fileSystem` option only. */
export const FileSystemOptionsSchema: v.GenericSchema<FileSystemOptions> =
  v.object(fileSystemOptions);

export interface CodeSrcLoaderOptions
  extends FileSystemOptions, CodeSrcLoaderSerializableOptions {}

export const CodeSrcLoaderOptionsSchema: v.GenericSchema<CodeSrcLoaderOptions> =
  v.object({
    ...fileSystemOptions,
    ...CodeSrcLoaderSerializableOptionsSchema.entries,
  });

type Target = { path: string; hash: string };

const resolveTarget = (reference: string, baseUrl: URL): Target => {
  const url = new URL(reference, baseUrl);
  const strippedUrl = new URL(url);
  strippedUrl.search = '';
  strippedUrl.hash = '';
  return {
    path: upath.normalize(fileURLToPath(strippedUrl)),
    hash: url.hash,
  };
};

const reasonOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const linesWithTerminators = (text: string): string[] =>
  text.match(/[^\n]*\n|[^\n]+$/g) ?? [];

const withoutFinalLineTerminator = (text: string): string =>
  text.replace(/\r?\n$/, '');

const selectLines = (text: string, hash: string): string | undefined => {
  let fragment: string;
  try {
    fragment = decodeURIComponent(hash.slice(1));
  } catch {
    return undefined;
  }
  const match = /^L([1-9]\d*)(?:-L([1-9]\d*))?$/.exec(fragment);
  if (!match) {
    return undefined;
  }
  const lines = linesWithTerminators(text);
  const first = Number(match[1]);
  const last = match[2] === undefined ? first : Number(match[2]);
  return first <= last && last <= lines.length
    ? lines.slice(first - 1, last).join('')
    : undefined;
};

const stripsIndent = (
  codeWithAncestors: readonly hast.Nodes[],
  root: hast.Root,
  stripsIndentByDefault: boolean,
): boolean => {
  const scope = codeWithAncestors.findLast(
    (node): node is hast.Element =>
      node.type === 'element' &&
      (hasAttribute(node, 'data-vfm-strip-indent', { root }) ||
        hasAttribute(node, 'data-vfm-no-strip-indent', { root })),
  );
  return scope === undefined
    ? stripsIndentByDefault
    : hasAttribute(scope, 'data-vfm-strip-indent', { root });
};

/**
 * rehype plugin: replace the content of every code block, a `<code>` element
 * that is a child of `<pre>`, that has a `data-vfm-src` attribute with the
 * text of the referenced file.
 *
 * `data-vfm-src` is a URL reference, resolved against the `file:` URL of the
 * processed file (`file.path`, relative to `file.cwd`). The path of the
 * resolved URL is percent-decoded and identifies the file. The query is
 * ignored. The trailing line terminator of the text is removed, so the output
 * matches the same code written directly in a fenced code block.
 *
 * The percent-decoded fragment selects lines in GitHub's format: `L2` is
 * line 2, and `L2-L4` is lines 2 through 4. A fragment is valid when the
 * first line is not after the last and every line exists in the file.
 * Without a fragment, or with an invalid one, the whole file is loaded.
 *
 * Leading indentation is removed from the loaded lines with `strip-indent`:
 * among lines that contain characters other than spaces and tabs, the
 * smallest number of leading spaces and tabs is removed from each line.
 * `data-vfm-no-strip-indent` (keep the indentation) and
 * `data-vfm-strip-indent` (remove it) on the `<code>` element or any of its
 * ancestors control whether indentation is removed. The nearest element
 * with either attribute takes precedence, and `data-vfm-strip-indent` wins
 * when one element has both. When neither attribute is set, `stripIndent`
 * applies.
 *
 * Problems are reported as warnings through `file.message`, with the source
 * `rehype-code-src-loader` and one of the following rules. When the file is
 * not loaded, the `<code>` element is left unchanged.
 *
 * - `anonymous-file`: the processed file has no path. The file is not loaded.
 * - `invalid-reference`: `data-vfm-src` does not resolve to a `file:` URL
 *   with a decodable path. The file is not loaded.
 * - `unreadable-file`: `fileSystem` throws. The file is not loaded.
 * - `invalid-fragment`: the fragment is not a valid line specification. The
 *   whole file is loaded.
 * @param options - Plugin options.
 * @param options.fileSystem - File system used to read the files. Defaults
 *   to {@link nodeFileSystem}.
 * @param options.stripIndent - Whether to remove leading indentation when
 *   neither `data-vfm-strip-indent` nor `data-vfm-no-strip-indent` is set on
 *   `<code>` or an ancestor. Defaults to `true`.
 * @returns Transformer.
 */
export const codeSrcLoader =
  ({
    fileSystem = nodeFileSystem,
    stripIndent: stripsIndentByDefault = true,
  }: CodeSrcLoaderOptions = {}) =>
  (tree: unist.Node, file: VFile) => {
    const root = tree as hast.Root;
    visitParents(root, 'element', (code, ancestors) => {
      const pre = ancestors.at(-1);
      if (
        code.tagName !== 'code' ||
        pre?.type !== 'element' ||
        pre.tagName !== 'pre'
      ) {
        return;
      }
      const src = getAttribute(code, 'data-vfm-src', { root });
      if (src === null) {
        return;
      }
      if (file.path === undefined) {
        file.message(
          `Cannot load \`${src}\`: the processed file has no path to resolve \`data-vfm-src\` against`,
          code,
          'rehype-code-src-loader:anonymous-file',
        );
        return;
      }

      let target: Target;
      try {
        target = resolveTarget(
          src,
          pathToFileURL(upath.resolve(file.cwd, file.path)),
        );
      } catch (error) {
        file.message(
          `Cannot load \`${src}\`: ${reasonOf(error)}`,
          code,
          'rehype-code-src-loader:invalid-reference',
        );
        return;
      }

      let text: string;
      try {
        text = fileSystem.readFileSync(target.path);
      } catch (error) {
        file.message(
          `Cannot load \`${src}\`: ${reasonOf(error)}`,
          code,
          'rehype-code-src-loader:unreadable-file',
        );
        return;
      }

      const lines = target.hash === '' ? text : selectLines(text, target.hash);
      if (lines === undefined) {
        file.message(
          `Invalid fragment in \`${src}\`: expected \`L<n>\` or \`L<first>-L<last>\` within the file's line range (first <= last); loading the whole file`,
          code,
          'rehype-code-src-loader:invalid-fragment',
        );
      }
      const loaded = lines ?? text;
      code.children = [
        u(
          'text',
          withoutFinalLineTerminator(
            stripsIndent([...ancestors, code], root, stripsIndentByDefault)
              ? stripIndent(loaded)
              : loaded,
          ),
        ),
      ];
    });
  };
