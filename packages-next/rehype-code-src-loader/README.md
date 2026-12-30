# @vivliostyle/rehype-code-src-loader

rehype plugin that replaces the content of a code block with the file referenced by the `data-vfm-src` attribute of its `<code>` element. [VFM](https://github.com/vivliostyle/vfm) runs it once raw HTML is resolved, before it converts math and highlights code.

```html
<pre><code data-vfm-src="./app.js" class="language-javascript"></code></pre>
```

```html
<pre><code data-vfm-src="./app.js" class="language-javascript">function main() {}</code></pre>
```

```js
import { codeSrcLoader } from '@vivliostyle/rehype-code-src-loader';
import rehypeParse from 'rehype-parse';
import rehypeStringify from 'rehype-stringify';
import { unified } from 'unified';
import { VFile } from 'vfile';

const html = String(
  unified()
    .use(rehypeParse, { fragment: true })
    .use(codeSrcLoader)
    .use(rehypeStringify)
    .processSync(
      new VFile({
        path: 'docs/index.html',
        value: '<pre><code data-vfm-src="./app.js"></code></pre>',
      }),
    ),
);
```

## Exports

- `codeSrcLoader(options)`: rehype plugin. It reads files synchronously, so it works with `processSync`.
- `nodeFileSystem`: default `fileSystem`, which reads files as UTF-8 using Node.js.
- `FileSystem`: file system interface.
- `CodeSrcLoaderOptionsSchema`, `CodeSrcLoaderOptions`: [valibot](https://valibot.dev/) options schema and its type.
- `FileSystemOptionsSchema`, `FileSystemOptions`: schema and type for the `fileSystem` option only.
- `CodeSrcLoaderSerializableOptionsSchema`, `CodeSrcLoaderSerializableOptions`: schema and type for the serializable options (`stripIndent`).

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `fileSystem` | `FileSystem` | `nodeFileSystem` | File system used to read the files. |
| `stripIndent` | `boolean` | `true` | Whether to remove leading indentation when neither `data-vfm-strip-indent` nor `data-vfm-no-strip-indent` is set on `<code>` or an ancestor (see [Indentation](#indentation)). |

A `FileSystem` provides a single method, `readFileSync(path)`. It takes a `/`-separated absolute path and returns the text of the file, or throws if the file cannot be read.

```js
const fileSystem = {
  readFileSync: (path) => files.get(path) ?? nodeFileSystem.readFileSync(path),
};
```

## Reference

The plugin processes every `<code>` element that is a child of `<pre>` and has a `data-vfm-src` attribute.

- `data-vfm-src` is a URL reference. It is resolved against the `file:` URL of the processed file (`file.path`, relative to `file.cwd`).
- The path of the resolved URL identifies the file. It is percent-decoded, so characters with a special meaning in URLs must be percent-encoded in the file name: `%23` for `#`, `%3F` for `?` and `%25` for `%`. Both `/` and `\` are accepted as path separators. A reference that starts with `/` is an absolute path.
- The query is ignored. The fragment is a [line specification](#line-specification).
- A reference with an empty path refers to the processed file itself.
- The text returned by `fileSystem` replaces the children of the `<code>` element, with its trailing line terminator (`\n` or `\r\n`) removed. The output matches lines written directly in a fenced code block, which have no trailing line terminator.
- The attributes of the `<code>` element, including `data-vfm-src`, are left unchanged.

## Line specification

The percent-decoded fragment selects lines from the file in GitHub's format. Without a fragment, or with an empty one, the whole file is loaded.

| Fragment | Lines |
| --- | --- |
| `#L2` | Line 2. |
| `#L2-L4` | Lines 2 through 4. The first line must not be after the last. |

Line numbers are positive integers without leading zeros, and every line must exist in the file. A line ends with LF (`\n`) or CRLF (`\r\n`), and the line terminators between the selected lines are kept.

```html
<pre><code data-vfm-src="./app.js#L2-L3"></code></pre>
```

When the fragment is not a valid line specification, the whole file is loaded. This covers malformed fragments (such as `#L0` or `#L2-4`), ranges whose first line is after the last (such as `#L4-L2`), lines beyond the end of the file (such as `#L2-L9` for a 3-line file), and fragments that cannot be percent-decoded.

## Indentation

The plugin removes leading indentation from the loaded lines with [strip-indent](https://github.com/sindresorhus/strip-indent): among lines that contain characters other than spaces and tabs, the smallest number of leading spaces and tabs is removed from each line.

```js
function main() {
  if (x) {
    y();
  }
}
```

Loading `#L2-L3` from this file gives the following lines.

```js
if (x) {
  y();
```

Two attributes on the `<code>` element or any of its ancestors control whether indentation is removed. The nearest element with either attribute takes precedence; when neither attribute is set, the `stripIndent` option applies.

| Attribute | Indentation |
| --- | --- |
| `data-vfm-no-strip-indent` | Kept. |
| `data-vfm-strip-indent` | Removed. Takes precedence when one element has both attributes. |

```html
<div data-vfm-no-strip-indent>
  <pre><code data-vfm-src="./app.js#L2-L3"></code></pre>
  <pre data-vfm-strip-indent><code data-vfm-src="./app.js#L2-L3"></code></pre>
</div>
```

The first `<code>` element keeps the indentation, and the second does not.

## Messages

Problems are reported as warnings through `file.message`, at the position of the `<code>` element and with the source `rehype-code-src-loader`. With `anonymous-file`, `invalid-reference` and `unreadable-file`, the file is not loaded and the `<code>` element is left unchanged.

| Rule | Reported when | Example |
| --- | --- | --- |
| `invalid-fragment` | The fragment is not a valid line specification. The whole file is loaded. | ``docs/index.html:1:6-1:49: Invalid fragment in `./app.js#L2-L9`: expected `L<n>` or `L<first>-L<last>` within the file's line range (first <= last); loading the whole file`` |
| `invalid-reference` | `data-vfm-src` does not resolve to a `file:` URL with a decodable path. The reason is the Node.js error message. | ``docs/index.html:1:6-1:61: Cannot load `https://example.com/app.js`: The URL must be of scheme file`` |
| `anonymous-file` | The processed file has no path. | ``1:6-1:43: Cannot load `./app.js`: the processed file has no path to resolve `data-vfm-src` against`` |
| `unreadable-file` | `fileSystem` throws. The reason is the message of the thrown error. | ``docs/index.html:1:6-1:43: Cannot load `./app.js`: ENOENT: no such file or directory, open '/work/docs/app.js'`` |
