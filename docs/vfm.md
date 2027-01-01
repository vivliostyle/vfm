# Vivliostyle Flavored Markdown

Vivliostyle Flavored Markdown (VFM), a Markdown syntax optimized for book authoring. It is standardized and published for Vivliostyle and its sibling projects. VFM is implemented top on [CommonMark](https://commonmark.org/) and [GitHub Flavored Markdown (GFM)](https://github.github.com/gfm/).

## Table of contents

VFM syntax and features are listed in ascending alphabetical (`A`-`Z`) order.

<!-- START doctoc generated TOC please keep comment here to allow auto update -->
<!-- DON'T EDIT THIS SECTION, INSTEAD RE-RUN doctoc TO UPDATE -->


- [Code](#code)
  - [with caption](#with-caption)
  - [Languages without the class of pre](#languages-without-the-class-of-pre)
  - [Load from a file](#load-from-a-file)
  - [Wrap code lines](#wrap-code-lines)
  - [Insert code break markers](#insert-code-break-markers)
- [Command line](#command-line)
- [Emphasis and CJK](#emphasis-and-cjk)
- [Footnotes](#footnotes)
  - [Footnote mode](#footnote-mode)
  - [Inline footnotes](#inline-footnotes)
- [Frontmatter](#frontmatter)
  - [Defined properties](#defined-properties)
  - [Priority with options](#priority-with-options)
  - [Merge class properties](#merge-class-properties)
- [Hard new line](#hard-new-line)
- [HTML format](#html-format)
- [Image](#image)
  - [with caption and single line](#with-caption-and-single-line)
  - [Captionless image policy](#captionless-image-policy)
  - [Order of img and figcaption](#order-of-img-and-figcaption)
  - [Assign ID to figcaption](#assign-id-to-figcaption)
  - [Parse figcaption as inline markdown](#parse-figcaption-as-inline-markdown)
  - [Text of alt and figcaption](#text-of-alt-and-figcaption)
- [Line breaks](#line-breaks)
  - [East Asian line breaks](#east-asian-line-breaks)
  - [Elements that keep their line breaks](#elements-that-keep-their-line-breaks)
- [Link](#link)
  - [Rewrite relative href extensions](#rewrite-relative-href-extensions)
- [Math equation](#math-equation)
  - [Math renderer](#math-renderer)
- [Raw HTML](#raw-html)
  - [with Markdown](#with-markdown)
- [Ruby](#ruby)
  - [Escape pipe in ruby body](#escape-pipe-in-ruby-body)
  - [Mono ruby](#mono-ruby)
  - [Nested ruby](#nested-ruby)
  - [Ruby parentheses](#ruby-parentheses)
- [Sectionization](#sectionization)
- [Shortcode](#shortcode)
- [Strikethrough](#strikethrough)
- [Table](#table)
  - [Cell alignment output](#cell-alignment-output)

<!-- END doctoc generated TOC please keep comment here to allow auto update -->

## Code

**VFM**

````md
```javascript
function main() {}
```
````

**HTML**

```html
<pre class="language-javascript">
<code class="language-javascript"><span class="token keyword">function</span> <span class="token function">main</span><span class="token punctuation">(</span><span class="token punctuation">)</span> <span class="token punctuation">{</span><span class="token punctuation">}</span>
</code></pre>
```

**CSS**

```css
pre {
}
pre code {
}
```

VFM uses [Prism](https://prismjs.com/) for syntax highlighting.

### with caption

**VFM**

````md
```javascript:app.js
function main() {}
```
````

or

````md
```javascript title=app.js
function main() {}
```
````

**HTML**

```html
<figure class="language-javascript">
  <figcaption>app.js</figcaption>
  <pre>
    <code class="language-javascript">
      function main() {}
    </code>
  </pre>
</figure>
```

**CSS**

```css
figure[class^='language-'] {
}
figure[class^='language-'] figcaption {
}
figure[class^='language-'] pre {
}
figure[class^='language-'] pre code {
}
```

In the next version of VFM (`packages-next/vfm`, remark 13 generation), the `<figure>` of a code block has no class. The language is that of the code, and `<pre>` and `<code>` have its class in both versions.

| VFM | Current | Next |
| --- | --- | --- |
| ```` ```js:app.js ```` | `<figure class="language-js"><figcaption>app.js</figcaption><pre class="language-js"><code class="language-js">...</code></pre></figure>` | `<figure><figcaption>app.js</figcaption><pre class="language-js"><code class="language-js">...</code></pre></figure>` |

CSS written for the class of the `<figure>` no longer applies. Select the figure by the `<pre>` in it, which has the class of the language.

| Figures to select | Current | Next |
| --- | --- | --- |
| Of every code block | `figure[class^='language-']` | `figure:has(> pre)` |
| Of the code blocks of one language | `figure.language-javascript` | `figure:has(> pre.language-javascript)` |

```css
figure:has(> pre) {
}
figure:has(> pre) figcaption {
}
figure:has(> pre.language-javascript) {
}
figure:has(> pre.language-javascript) figcaption {
}
```

### Languages without the class of pre

In the next version of VFM (`packages-next/vfm`, remark 13 generation), the `languagesWithoutPreClass` option lists the languages of fenced code whose `<pre>` gets no `language-*` class. The `<code>` has the class of every language.

- `stringify` / `VFM` API options: `languagesWithoutPreClass: ['mermaid']`
- CLI options: `--languages-without-pre-class mermaid` (repeatable)
- Frontmatter: `languagesWithoutPreClass: [mermaid]` of `vfm:` property

**VFM**

````md
```mermaid
graph TD
```
````

**HTML** (`languagesWithoutPreClass: ['mermaid']`)

```html
<pre><code class="language-mermaid"><span class="token keyword">graph</span> TD</code></pre>
```

`math` is always one of these languages, whatever the option lists. Fenced code of the language `math` is a display equation, and the converter takes a `<pre>` with the class `language-math` as an inline formula. Refer to [Math renderer](#math-renderer).

### Load from a file

In the next version of VFM (`packages-next/vfm`, remark 13 generation), a code block with a `data-vfm-src` attribute loads its content from the referenced file. Specify the attribute in the attribute list at the end of a fenced code block's info string. The value is a URL relative to the Markdown file. In the file name, percent-encode characters that have a special meaning in URLs (such as `%23` for `#` and `%25` for `%`).

**VFM**

````md
```javascript {data-vfm-src="./app.js"}
```
````

**app.js**

```javascript
function main() {}
```

**HTML**

```html
<pre class="language-javascript"><code data-vfm-src="./app.js" class="language-javascript"><span class="token keyword">function</span> <span class="token function">main</span><span class="token punctuation">(</span><span class="token punctuation">)</span> <span class="token punctuation">{</span><span class="token punctuation">}</span></code></pre>
```

The content of the file replaces whatever is written in the fenced code block and is highlighted in the language of that block. The output is the same as when the lines are written directly in the fenced code block: the trailing line break of the file is removed. Because `data-vfm-src` is an attribute of the `<code>` element, a code block written in raw HTML (`<pre><code data-vfm-src="./app.js"></code></pre>`) loads its file in the same way. In a fenced code block of the language `math`, the loaded content is the formula that is converted to MathML.

The URL fragment selects lines from the file in GitHub's format.

| Fragment | Lines |
| --- | --- |
| `#L2` | Line 2. |
| `#L2-L4` | Lines 2 through 4. The first line must not be after the last. |

**VFM**

````md
```javascript {data-vfm-src="./app.js#L2-L3"}
```
````

When the fragment is not a valid line specification, the whole file is loaded and a warning is reported. This covers malformed fragments (such as `#L0` or `#L2-4`), ranges whose first line is after the last (such as `#L4-L2`), and lines beyond the end of the file (such as `#L2-L9` for a 3-line file).

```
input.md:1:1-2:4: Invalid fragment in `./app.js#L2-L9`: expected `L<n>` or `L<first>-L<last>` within the file's line range (first <= last); loading the whole file
```

Leading indentation is removed from the loaded lines: among lines that contain characters other than spaces and tabs, the smallest number of leading spaces and tabs is removed from each line. Lines 2 and 3 of the file below are loaded as `if (x) {` and `  y();`.

```javascript
function main() {
  if (x) {
    y();
  }
}
```

Add `data-vfm-no-strip-indent` to a code block or an ancestor element to keep the indentation. Inside an ancestor with that attribute, add `data-vfm-strip-indent` to a code block or a closer ancestor to remove the indentation again. When both attributes apply, the nearest one takes precedence.

````md
```javascript {data-vfm-no-strip-indent data-vfm-src="./app.js#L2-L3"}
```
````

In the following example, the first code block keeps the indentation and the second does not.

````md
<div data-vfm-no-strip-indent>

```javascript {data-vfm-src="./app.js#L2-L3"}
```

```javascript {data-vfm-strip-indent data-vfm-src="./app.js#L2-L3"}
```

</div>
````

Set `stripIndent` to `false` in the `codeSrcLoader` option to keep the indentation by default in code blocks loaded from a file. Even then, adding `data-vfm-strip-indent` to a code block or an ancestor element removes its indentation.

- `VFM` API options: `codeSrcLoader: { stripIndent: false }`
- Frontmatter: `codeSrcLoader: { stripIndent: false }` of `vfm:` property

The URL is resolved against the `path` of the file given to the processor, as in `VFM(options).process(new VFile({ path: 'input.md', value }))`. [Vivliostyle CLI](https://github.com/vivliostyle/vivliostyle-cli) sets this path. `stringify` and the `vfm` command process the Markdown without a path.

When a file cannot be loaded, the code block is output as written and a warning is reported. This happens when the Markdown has no path, when `data-vfm-src` does not refer to a local file (such as an `https:` URL), or when the file cannot be read.

```
input.md:1:1-2:4: Cannot load `./missing.js`: ENOENT: no such file or directory, open '/work/missing.js'
```

These warnings are available in the `messages` property of the file returned by `VFM(options).process()`, and Vivliostyle CLI logs them.

The `fileSystem` option of the `VFM` API specifies the file system used to read the files. Its `readFileSync` method takes a `/`-separated absolute path and returns the text of the file, or throws if the file cannot be read. The default is `nodeFileSystem`, which reads files as UTF-8 using Node.js.

```js
import { VFM, nodeFileSystem } from '@vivliostyle/vfm';

const files = new Map([['/work/app.js', 'function main() {}\n']]);

const processor = VFM({
  fileSystem: {
    readFileSync: (path) =>
      files.get(path) ?? nodeFileSystem.readFileSync(path),
  },
});
```

### Wrap code lines

In the next version of VFM (`packages-next/vfm`, remark 13 generation), the `data-vfm-wrap-code-lines` attribute wraps each line of a code block in a `<span class="code-line">` so that CSS can style individual lines (for example, to display line numbers). Specify the attribute in the attribute list at the end of a fenced code block's info string.

**VFM**

````md
```javascript {data-vfm-wrap-code-lines}
function main() {
  run();
}
```
````

**HTML**

```html
<pre class="language-javascript"><code data-vfm-wrap-code-lines="" class="language-javascript"><span class="code-line"><span class="token keyword">function</span> <span class="token function">main</span><span class="token punctuation">(</span><span class="token punctuation">)</span> <span class="token punctuation">{</span></span>
<span class="code-line">  <span class="token function">run</span><span class="token punctuation">(</span><span class="token punctuation">)</span><span class="token punctuation">;</span></span>
<span class="code-line"><span class="token punctuation">}</span></span></code></pre>
```

A syntax highlighting token that spans multiple lines, such as a comment, is split into one element per line.

**CSS**

The following CSS displays line numbers. When a line wraps, its number stays on the first row, and numbering continues across page breaks.

```css
pre {
  position: relative;
  padding-left: 3.8em;
  counter-reset: line;
}
.code-line::before {
  counter-increment: line;
  content: counter(line);
  position: absolute;
  left: 0;
  width: 3em;
  text-align: right;
}
```

To start line numbering at a different value for a specific code block, reset the CSS counter in the `style` attribute of the code block. The following code block starts at 43.

````md
```javascript {data-vfm-wrap-code-lines style="counter-reset: line 42"}
function main() {}
```
````

Add `data-vfm-wrap-code-lines` to an ancestor element to wrap the lines of every code block inside it. Inside such an element, add `data-vfm-no-wrap-code-lines` to a code block or a closer ancestor to leave its lines unwrapped. When both attributes apply, the nearest one takes precedence.

````md
<div data-vfm-wrap-code-lines>

```javascript
function main() {}
```

```javascript {data-vfm-no-wrap-code-lines}
function main() {}
```

</div>
````

Set the `wrapCodeLines` option to `true` to wrap the lines of every code block in the document. Add `data-vfm-no-wrap-code-lines` to a code block or an ancestor element to leave its lines unwrapped.

- `stringify` / `VFM` API options: `wrapCodeLines: true`
- CLI options: `--wrap-code-lines`
- Frontmatter: `wrapCodeLines: true` of `vfm:` property

### Insert code break markers

In the next version of VFM (`packages-next/vfm`, remark 13 generation), the `insertCodeBreakMarker` option inserts an empty `<span class="code-break-marker">` into a code block line wherever the line exceeds the row width, so that CSS can display a mark there and force a line break. Widths are integers counted in half-width characters. The width of a character is what [string-width](https://github.com/sindresorhus/string-width) gives: for example, an [East Asian Width](https://www.unicode.org/reports/tr11/) Wide or Fullwidth character counts as 2, and so does a half-width katakana with a voiced sound mark (`ｶﾞ`). Its `breakAt` property sets the row width. The required `markSize` property sets the width of the mark that CSS displays at a break marker. When the rest of a line after a break position is no wider than `markSize`, no break marker is inserted there, because the rest fits in the space left for the mark.

- `stringify` / `VFM` API options: `insertCodeBreakMarker: { breakAt: 40, markSize: 3 }`
- CLI options: `--insert-code-break-marker-break-at 40 --insert-code-break-marker-mark-size 3`
- Frontmatter: `insertCodeBreakMarker: { breakAt: 40, markSize: 3 }` of `vfm:` property

**VFM**

````md
```text
あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほ
```
````

**HTML** (`insertCodeBreakMarker: { breakAt: 40, markSize: 3 }`)

```html
<pre class="language-text"><code class="language-text">あいうえおかきくけこさしすせそたちつてと<span class="code-break-marker"></span>なにぬねのはひふへほ</code></pre>
```

**CSS**

The following CSS displays a mark at each break marker and breaks the line after it. Because the mark comes after the characters of a full row, set `breakAt` to the number of half-width characters that fit in the width of the code block, minus `markSize`. `<pre>` does not wrap lines, so a row that is still too wide overflows the code block.

```css
pre {
  tab-size: 4;
}
.code-break-marker::before {
  content: ' ↩\A';
}
```

The line feed (`\A`) in `content` breaks the line because the pseudo-element inherits `white-space: pre` from `<pre>`.

A tab advances to the next tab stop. `tabSize` sets the distance between tab stops in half-width characters of the code font and defaults to `4`, which matches `tab-size: 4` when `<pre>` and `<code>` have the same font size. CSS measures tab stops with the font of the `<pre>` element, so when only `<code>` has a font size, give `tab-size` a length instead (for example, `tab-size: 6mm` for a 3mm font).

- `stringify` / `VFM` API options: `insertCodeBreakMarker: { breakAt: 40, markSize: 3, tabSize: 8 }`
- CLI options: `--insert-code-break-marker-tab-size 8`
- Frontmatter: `insertCodeBreakMarker: { breakAt: 40, markSize: 3, tabSize: 8 }` of `vfm:` property

When `breakAt` is set, break markers are inserted into every code block. Add `data-vfm-no-insert-code-break-marker` to a code block or an ancestor element to disable them. Inside an ancestor with that attribute, add `data-vfm-insert-code-break-marker` to a code block or a closer ancestor to enable them again. When both attributes apply, the nearest one takes precedence.

````md
```text {data-vfm-no-insert-code-break-marker}
あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほ
```
````

## Command line

The `vfm` command converts the file given as the argument, or the text from the standard input when no file is given.

```bash
vfm input.md
echo "# Title" | vfm --partial
```

The current version of VFM (`packages/vfm`, remark-parse 8) parses the command line with [meow](https://github.com/sindresorhus/meow). The next version of VFM (`packages-next/vfm`, remark 13 generation) parses it with [`util.parseArgs`](https://nodejs.org/api/util.html#utilparseargsconfig) of Node.js and rejects what it does not understand. An error is an uncaught exception: Node.js prints it with its stack trace on the standard error, and the exit code is `1`.

| Command line | Current version | Next version |
| --- | --- | --- |
| Unknown option: `vfm --partail input.md` | The option takes `input.md` as its value, and `vfm` waits for the standard input. | Error that starts with `Unknown option '--partail'.` |
| Option name in camel case: `vfm --hardLineBreaks input.md` | Same as `--hard-line-breaks`. | Error, as an unknown option. |
| Value for an option that takes none: `vfm --partial=false input.md` | Same as without `--partial`. | Error: `Option '-p, --partial' does not take an argument` |
| Option without its value: `vfm input.md --title` | The option is ignored. | Error: `Option '--title <value>' argument missing` |
| Value that is not one of the choices: `vfm --img-figcaption-order foo input.md` | A stack trace. | Error: `Invalid type: Expected ("img-figcaption" \| "figcaption-img") but received "foo"` |
| More than one file name: `vfm a.md b.md` | The second and later file names are ignored. | Error: `Too many arguments. Expected 1 file name but got 2.` |
| File that cannot be read: `vfm none.md` | A stack trace on the standard output. The exit code is `0`. | Error: `ENOENT: no such file or directory, open 'none.md'` |
| Error in the conversion, such as a malformed YAML frontmatter in `input.md`: `vfm input.md` | A stack trace on the standard output. The exit code is `0`. | Error that starts with `unexpected end of the stream within a flow collection (2:1)` |
| Removed options: `--disable-format-html`, `--captionless-image-policy <value>`, `--hard-line-breaks`, `--math-renderer <value>`, `--disable-math` | They work. | Not in the help. They are accepted and ignored, and the file name is kept. |

The help of the next version differs from the help of the current version in the options below. The other options are in the help of both versions.

- Options only in the help of the next version
  - `--line-breaks`
  - `--languages-without-pre-class`
  - `--wrap-code-lines`
  - `--insert-code-break-marker-break-at`
  - `--insert-code-break-marker-mark-size`
  - `--insert-code-break-marker-tab-size`
  - `--no-parse-figcaption-as-inline`
  - `--help`
  - `--version`
- Options only in the help of the current version
  - `--hard-line-breaks`
  - `--disable-format-html`
  - `--disable-math`
  - `--math-renderer`
  - `--captionless-image-policy`
  - `--parse-figcaption-as-inline`
- Notes
  - `--help` and `--version` work in both versions. The current version does not have them in its help.
  - `--parse-figcaption-as-inline` is the default in the next version. It is accepted, and the help has `--no-parse-figcaption-as-inline` in its place.
  - The other options that are only in the help of the current version are the removed options of the table above.

## Emphasis and CJK

Emphasis (`*` / `_`), strong emphasis (`**` / `__`) and strikethrough (`~~`) follow CommonMark and GFM. CommonMark decides whether a delimiter opens or closes from the characters around it ([flanking delimiter run](https://spec.commonmark.org/0.31.2/#left-flanking-delimiter-run)): a delimiter with punctuation on the inside and a letter on the outside is not recognized. Japanese, Chinese and Korean text has no spaces between words, so `**構文木（AST）**に変換` would stay as written.

The next version of VFM (`packages-next/vfm`, remark 13 generation) therefore adopts the [CommonMark CJK friendly amendments](https://github.com/tats-u/markdown-cjk-friendly/blob/main/specification.md) through [remark-cjk-friendly](https://github.com/tats-u/markdown-cjk-friendly/tree/main/packages/remark-cjk-friendly) and [remark-cjk-friendly-gfm-strikethrough](https://github.com/tats-u/markdown-cjk-friendly/tree/main/packages/remark-cjk-friendly-gfm-strikethrough): when a CJK character is next to `*` or `~`, the punctuation check is skipped. The current version (`packages/vfm`, remark-parse 8) has no such rule but applies the flanking rules loosely, so both versions agree on most CJK text.

The table compares the current version with the next version.

| VFM | Current | Next |
| --- | --- | --- |
| `これは**強調**です` | `これは<strong>強調</strong>です` | Same |
| `内に**@rule**を書き` | `内に<strong>@rule</strong>を書き` | Same |
| `を **構文木（AST）**に変換` | `を <strong>構文木（AST）</strong>に変換` | Same |
| `これは*「斜体」*です` | `これは<em>「斜体」</em>です` | Same |
| `これは~~（削除）~~です` | `これは<del>（削除）</del>です` | Same |
| `それは、__「強調」__である。` | `それは、<strong>「強調」</strong>である。` | `それは、__「強調」__である。` |
| `日本語_斜体_日本語` | `日本語<em>斜体</em>日本語` | `日本語_斜体_日本語` |
| `English **(note)**text` | `English <strong>(note)</strong>text` | `English **(note)**text` |

The last three rows differ in the next version.

- `_` and `__`
  - CommonMark never treats an underscore between letters as a delimiter (`snake_case`), and the CJK friendly amendments keep that rule.
  - Use `*` / `**` instead, or put spaces around the delimiters: `それは、 __「強調」__ である。`.
- Text without CJK characters
  - The CommonMark rule applies as is, the same as on GitHub.
  - Put a space outside the delimiter: `English **(note)** text`.

## Footnotes

Define a footnotes, like [Pandoc](https://pandoc.org/MANUAL.html#footnotes).

**VFM**

```markdown
VFM is developed in the GitHub repository[^1].
Issues are managed on GitHub[^Issues].

[^1]: [VFM](https://github.com/vivliostyle/vfm)

[^Issues]: [Issues](https://github.com/vivliostyle/vfm/issues)
```

**HTML**

```html
<p>
  VFM is developed in the GitHub repository <a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.
  Issues are managed on GitHub <a id="fnref2" href="#fn2" class="footnote-ref" role="doc-noteref"><sup>2</sup></a>.
</p>
<section class="footnotes" role="doc-endnotes">
  <hr>
  <ol>
    <li id="fn1" role="doc-endnote"><a href="https://github.com/vivliostyle/vfm">VFM</a><a href="#fnref1" class="footnote-back" role="doc-backlink">↩</a></li>
    <li id="fn2" role="doc-endnote"><a href="https://github.com/vivliostyle/vfm/issues">Issues</a><a href="#fnref2" class="footnote-back" role="doc-backlink">↩</a></li>
  </ol>
</section>
```

**CSS**

```css
.footnotes {
}
```

In the next version of VFM (`packages-next/vfm`, remark 13 generation), `footnote: 'pandoc'` matches the footnote HTML produced by [Pandoc](https://pandoc.org/) 3.15. For the example above, it outputs:

```html
<p>VFM is developed in the GitHub repository<a href="#fn1" class="footnote-ref" id="fnref1" role="doc-noteref"><sup>1</sup></a>.
Issues are managed on GitHub<a href="#fn2" class="footnote-ref" id="fnref2" role="doc-noteref"><sup>2</sup></a>.</p>
<section id="footnotes" class="footnotes footnotes-end-of-document" role="doc-endnotes">
<hr>
<ol>
<li id="fn1"><p><a href="https://github.com/vivliostyle/vfm">VFM</a><a href="#fnref1" class="footnote-back" role="doc-backlink">↩︎</a></p></li>
<li id="fn2"><p><a href="https://github.com/vivliostyle/vfm/issues">Issues</a><a href="#fnref2" class="footnote-back" role="doc-backlink">↩︎</a></p></li>
</ol>
</section>
```

The table below compares the current and next versions.

| | Current | Next |
| --- | --- | --- |
| `<section>` attributes | `class="footnotes"` | `id="footnotes"` and `class="footnotes footnotes-end-of-document"` |
| `<li>` attributes | `id` and `role="doc-endnote"` | `id` |
| Single-paragraph footnote | Content directly inside `<li>` | Content wrapped in `<p>` |
| Backlink text | `↩` (U+21A9) | `↩︎` (U+21A9 followed by U+FE0E, VARIATION SELECTOR-15, which prevents iOS from rendering the arrow as an emoji) |
| Backlink when the last block is not a paragraph (e.g., a list) | Wrapped in its own `<p>` | Directly inside `<li>`, on a new line after the block |
| Footnote reference (`<a>`) attribute order | `id`, `href`, `class`, `role` | `href`, `class`, `id`, `role` |

CSS selectors targeting `[role='doc-endnote']` no longer match in the next version. Use `.footnotes > ol > li` instead.

In both versions, multiple references to the same definition share a single footnote. Each reference displays the same footnote number, subsequent references receive `id` values such as `fnref1-1` and `fnref1-2`, and the footnote includes a backlink to each reference. By contrast, Pandoc 3.15 emits a separate footnote for each reference; footnote sharing is [under discussion in Pandoc](https://github.com/jgm/pandoc/issues/1603).

### Footnote mode

Selects how footnotes are output with the `footnote` option (`pandoc`, `dpub` or `gcpm`). The default is `pandoc` in the current version of VFM (`packages/vfm`, remark-parse 8) and `dpub` in the next version (`packages-next/vfm`, remark 13 generation).

- `stringify` / `VFM` API options: `footnote: 'dpub'`
- CLI options: `--footnote dpub`
- Frontmatter: `footnote: 'dpub'` of `vfm:` property

**VFM**

```markdown
VFM is developed in the GitHub repository[^1].

[^1]: [VFM](https://github.com/vivliostyle/vfm)
```

**HTML** (`footnote: 'pandoc'`, default, current version)

Collects the notes into an endnote section at the end of the document. Refer to the previous example.

**HTML** (`footnote: 'dpub'`, default, next version)

Places each note as an `<aside role="doc-footnote">` element at the position of its definition, following [DPUB-ARIA](https://www.w3.org/TR/dpub-aria-1.1/).

```html
<p>
  VFM is developed in the GitHub repository<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.
</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a><a href="https://github.com/vivliostyle/vfm">VFM</a></aside>
```

**HTML** (`footnote: 'gcpm'`)

Embeds each note inline at the call site as `<span class="footnote">`, for footnote floating by [CSS GCPM](https://www.w3.org/TR/css-gcpm-3/#footnotes).

```html
<p>
  VFM is developed in the GitHub repository<span class="footnote" id="fn-1" role="doc-footnote"><a href="https://github.com/vivliostyle/vfm">VFM</a></span>.
</p>
```

**CSS**

```css
/* dpub */
aside.footnote {
}

/* gcpm */
span.footnote {
  float: footnote;
}
```

In `dpub` and `gcpm` modes, a footnote uses only the leading paragraph of its definition.

**VFM**

```markdown
VFM is developed in the GitHub repository[^1].

[^1]: [VFM](https://github.com/vivliostyle/vfm)

    Issues are managed on GitHub.
```

**HTML** (`footnote: 'dpub'`)

```html
<p>VFM is developed in the GitHub repository<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a><a href="https://github.com/vivliostyle/vfm">VFM</a></aside>
```

The second paragraph is omitted.

The next version of VFM (`packages-next/vfm`, remark 13 generation) reports a warning when footnote content is omitted:

```
input.md:5:5-5:34: Footnote content after the first paragraph is omitted in `dpub` mode
```

These warnings are available in the `messages` property of the file returned by `VFM(options).process()`, and [Vivliostyle CLI](https://github.com/vivliostyle/vivliostyle-cli) logs them.

The table below compares the current and next versions.

| Footnote definition | Current | Next |
| --- | --- | --- |
| Starts with a paragraph, followed by other blocks | Outputs the first paragraph | Outputs the first paragraph and reports a warning |
| Starts with a non-paragraph block (e.g., a list) | Outputs every block. In `gcpm` mode, the blocks move out of the footnote and end up in the body text | Outputs an empty footnote and reports a warning |

In the next version of VFM, `dpub` mode has the `allowBlockContent` option. With `true`, a footnote contains every block of its definition and no warning is reported. Each paragraph is output in `<p>`, including that of a single-paragraph definition. The default is `false`.

- `stringify` / `VFM` API options: `footnote: { mode: 'dpub', allowBlockContent: true }`
- Frontmatter: `footnote: { mode: 'dpub', allowBlockContent: true }` of `vfm:` property

For the example above, `allowBlockContent: true` outputs:

```html
<p>VFM is developed in the GitHub repository<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a><p><a href="https://github.com/vivliostyle/vfm">VFM</a></p>
<p>Issues are managed on GitHub.</p></aside>
```

### Inline footnotes

The current version of VFM (`packages/vfm`, remark-parse 8) reads `^[...]` as an inline footnote, as [Pandoc](https://pandoc.org/MANUAL.html#extension-inline_notes) does. The content of the footnote is written at the position of its reference.

**VFM**

```markdown
Footnotes can also be written inline^[This part is a footnote.].
```

**HTML** (current version, `footnote: 'pandoc'`)

```html
<p>Footnotes can also be written inline<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p>
<section class="footnotes" role="doc-endnotes">
  <hr>
  <ol>
    <li id="fn1" role="doc-endnote">This part is a footnote.<a href="#fnref1" class="footnote-back" role="doc-backlink">↩</a></li>
  </ol>
</section>
```

In `dpub` mode, the current version places the `<aside>` of an inline footnote after the block element containing its reference.

The next version of VFM (`packages-next/vfm`, remark 13 generation) has no inline footnote syntax. `^[...]` is plain text, as in CommonMark. Write a footnote as a reference and its definition (`[^1]` and `[^1]: ...`).

**HTML** (next version)

```html
<p>Footnotes can also be written inline^[This part is a footnote.].</p>
```

## Frontmatter

Frontmatter is a way of defining metadata in Markdown (file) units. Write YAML at the beginning of the file.

I'm using [js-yaml](https://www.npmjs.com/package/js-yaml) for parse in YAML. Schema is [JSON_SCHEMA](https://yaml.org/spec/1.2/spec.html#id2803231). 

The js-yaml parse makes `key:` to `key: null`. However, VFM treats this as an empty string. If `key:` or `key:""` is specified as the property of the attribute value, it is output as `key=""`. 

**VFM**

```yaml
---
id: 'my-page'
lang: 'ja'
dir: 'ltr'
class: 'my-class'
title: 'Title'
html:
  data-color-mode: 'dark'
  data-light-theme: 'light'
  data-dark-theme: 'dark'
body:
  id: 'body'
  class: 'foo bar'
base:
  target: '_top'
  href: 'https://www.example.com/'
meta:
  - name: 'theme-color'
    media: '(prefers-color-scheme: light)'
    content: 'red'
  - name: 'theme-color'
    media: '(prefers-color-scheme: dark)'
    content: 'darkred'
link:
  - rel: 'stylesheet'
    href: 'sample1.css'
  - rel: 'stylesheet'
    href: 'sample2.css'
script:
  - type: 'text/javascript'
    src: 'sample1.js'
  - type: 'text/javascript'
    src: 'sample2.js'
vfm:
  math: false
  theme: 'theme.css'
  partial: false
  hardLineBreaks: false
  disableFormatHtml: false
author: 'Author'
---

Text
```

**HTML**

```html
<!doctype html>
<html data-color-mode="dark" data-light-theme="light" data-dark-theme="dark" id="my-page" lang="ja" dir="ltr" class="my-class">
  <head>
    <meta charset="utf-8">
    <title>Title</title>
    <base target="_top" href="https://www.example.com/">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" media="(prefers-color-scheme: light)" content="red">
    <meta name="theme-color" media="(prefers-color-scheme: dark)" content="darkred">
    <meta name="author" content="Author">
    <link rel="stylesheet" href="sample1.css">
    <link rel="stylesheet" href="sample2.css">
    <script type="text/javascript" src="sample1.js"></script>
    <script type="text/javascript" src="sample2.js"></script>
  </head>
  <body id="body" class="my-class foo bar">
    <p>Text</p>
  </body>
</html>
```

**CSS**

```css
.my-class {
}

.foo.bar {
}
```

### Defined properties

| Property | Type       | Description |
| -------: | :--------: | --- |
| `id`     | `String`   | `<html id="...">` |
| `lang`   | `String`   | `<html lang="...">` |
| `dir`    | `String`   | `<html dir="...">`, value is `ltr`, `rtl` or `auto`. |
| `class`  | `String`   | `<html class="...">` and `<body class="...">` |
| `title`  | `String`   | `<title>...</title>`, if missing, very first heading of the content will be treated as title. |
| `html`   | `Object`   | `<html key="value">`, key/value pair becomes attribute of `<html>`. |
| `body`   | `Object`   | `<body key="value">`, key/value pair becomes attribute of `<body>`. |
| `base`   | `Object`   | `<base key="value">`, key/value pair becomes attribute of `<base>`. |
| `meta`   | `Object[]` | `<meta key="value">`, key/value pair becomes attribute of `<meta>`. |
| `link`   | `Object[]` | `<link key="value">`, key/value pair becomes attribute of `<link>`. |
| `script` | `Object[]` | `<script key="value">`, key/value pair becomes attribute of `<script>`. |
| `vfm`    | `Object`   | VFM settings. |
| `head`   | -          | Reserved for future use. |
| `style`  | -          | Reserved for future use. |
| Other    |`String`|`<meta name="key" content="value">`, key/value pair becomes one `<meta>`. |

**vfm**

| Property            | Type      | Default | Description |
| ------------------: | :-------: | :-----: | --- |
| `math`              | `Boolean` | `true`  | Enable math syntax. Removed in the next version, where math is always enabled. Refer to [Math renderer](#math-renderer). |
| `mathRenderer`      | `String`  | `'mathjax'` | Math renderer, value is `'mathjax'` or `'mathml'`. Removed in the next version. Refer to [Math renderer](#math-renderer). |
| `partial`           | `Boolean` | `false` | Output markdown fragments. |
| `hardLineBreaks`    | `Boolean` | `false` | Add `<br>` at the position of hard line breaks, without needing spaces. Replaced by `lineBreaks` in the next version. Refer to [Line breaks](#line-breaks). |
| `disableFormatHtml` | `Boolean` | `false` | Disable automatic HTML format. Removed in the next version. Refer to [HTML format](#html-format). |
| `theme`             | `String`  | -       | Vivliostyle theme package or bare CSS file. |
| `imgFigcaptionOrder` | `String` | `'img-figcaption'` | Order of `img` and `figcaption` elements in `figure`, value is `'img-figcaption'` or `'figcaption-img'`. Refer to [Order of img and figcaption](#order-of-img-and-figcaption). |
| `assignIdToFigcaption` | `Boolean` | `false` | Assign ID to `figcaption` instead of `img` / `code`. Refer to [Assign ID to figcaption](#assign-id-to-figcaption). |
| `codeSrcLoader` | `Object` | -     | Options for code loaded with `data-vfm-src`, e.g. `stripIndent: false`. Only in the next version. Refer to [Load from a file](#load-from-a-file). |
| `languagesWithoutPreClass` | `String[]` | -     | Languages of fenced code whose `<pre>` gets no `language-*` class. Only in the next version. Refer to [Languages without the class of pre](#languages-without-the-class-of-pre). |
| `wrapCodeLines` | `Boolean` | `false` | Wrap each line of code blocks in `<span class="code-line">`. Only in the next version. Refer to [Wrap code lines](#wrap-code-lines). |
| `insertCodeBreakMarker` | `Object` | -     | Insert break markers into code block lines that exceed the row width, e.g. `breakAt: 40, markSize: 3`. Only in the next version. Refer to [Insert code break markers](#insert-code-break-markers). |
| `captionlessImagePolicy` | `String` | `'paragraph'` | How to render an image-only paragraph whose `alt` is empty, value is `'paragraph'`, `'figure'` or `'figure-with-figcaption'`. Removed in the next version. Refer to [Captionless image policy](#captionless-image-policy). |
| `parseFigcaptionAsInline` | `Boolean` | `false` | Re-parse figcaption text as inline markdown. Defaults to `true` in the next version. Refer to [Parse figcaption as inline markdown](#parse-figcaption-as-inline-markdown). |
| `footnote`          | `String`  | `'pandoc'` | Footnote output mode, value is `'pandoc'`, `'dpub'` or `'gcpm'`. Defaults to `'dpub'` in the next version. Refer to [Footnote mode](#footnote-mode). |
| `rewriteRelativeHrefExtensions` | `Boolean` or `String[]` | `false` | Rewrite the extension of relative document links to `.html`. Refer to [Rewrite relative href extensions](#rewrite-relative-href-extensions). |
| `table`             | `Object`  | -       | Table output settings, e.g. `cell: 'align-class'`. Refer to [Cell alignment output](#cell-alignment-output). |

### Priority with options

If there are multiple specifications for the same purpose, the priority is as follows.

1. Frontmatter
2. VFM options

In Frontmatter, if there is a duplicate of the root `id` and `id` in the `html` property, the root definition takes precedence.

```yaml
---
id: 'sample1'
html:
  id: 'sample2'
---
```

In this example, `sample1` is adopted.

```html
<html id="sample1">
</html>
```

### Merge class properties

The `class` properties of the root, `html`, and `body` are combined separated by spaces.

```yaml
---
class: 'root'
html:
  class: 'html'
body:
  class: 'body sample'
---
```

In this example, merged.

```html
<html class="root html">
  <body class="root body sample">
  </body>
</html>
```


## Hard new line

- A newline puts `<br/>` to the end of a line.
- Consecutive 2 newlines creates a new sentence block.

This feature is optional. The Node.js API is enabled by specifying `hardLineBreaks: true` as an option and the CLI by specifying `--hard-line-breaks`. In the next version of VFM (`packages-next/vfm`, remark 13 generation) it is `lineBreaks: 'hard'` and `--line-breaks hard`. Refer to [Line breaks](#line-breaks).

**VFM**

```md
はじめまして。

Vivliostyle Flavored Markdown（略して VFM）の世界へようこそ。
VFM は出版物の執筆に適した Markdown 方言であり、Vivliostyle プロジェクトのために策定・実装されました。
```

**HTML**

```html
<!-- hardLineBreaks: true -->
<p>はじめまして。</p>
<p>
  Vivliostyle Flavored Markdown（略して VFM）の世界へようこそ。<br />
  VFM は出版物の執筆に適した Markdown 方言であり、Vivliostyle
  プロジェクトのために策定・実装されました。
</p>

<!-- hardLineBreaks: false (Default) -->
<p>はじめまして。</p>
<p>
  Vivliostyle Flavored Markdown（略して VFM）の世界へようこそ。 VFM
  は出版物の執筆に適した Markdown 方言であり、Vivliostyle
  プロジェクトのために策定・実装されました。
</p>
```

**CSS**

```css
p {
}
```

## HTML format

The current version of VFM (`packages/vfm`, remark-parse 8) formats the HTML it outputs: it puts each block element on its own line and indents it. `disableFormatHtml: true` (`--disable-format-html` in the CLI, `vfm.disableFormatHtml` in the frontmatter) turns this off.

The next version of VFM (`packages-next/vfm`, remark 13 generation) does not format the HTML. The output is what the current version gives with `disableFormatHtml: true`.

- HTML works without formatting, and Vivliostyle Viewer reads the output as it is.
- Formatting adds white space that can change the rendering. In the current version, an inline formula of `mathRenderer: 'mathml'` gets line breaks and indentation inside and around `<math>`.
- To read the structure of the output, format it with a tool of your choice, such as [Prettier](https://prettier.io/).

**VFM**

```md
# Title

Text *em*

- item
```

**HTML**

Current version:

```html
<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <title>Title</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
  </head>
  <body>
    <section class="level1">
      <h1 id="title">Title</h1>
      <p>Text <em>em</em></p>
      <ul>
        <li>item</li>
      </ul>
    </section>
  </body>
</html>
```

Next version:

```html
<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>Title</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body>
<section class="level1"><h1 id="title">Title</h1><p>Text <em>em</em></p><ul>
<li>item</li>
</ul></section>
</body>
</html>
```

The table lists what the next version removes.

| Removed | Kind | In the next version |
| --- | --- | --- |
| `disableFormatHtml` | Option of `stringify` / `VFM` | Ignored. It is not in the `StringifyMarkdownOptions` type, so TypeScript reports it. |
| `vfm.disableFormatHtml` | Frontmatter | Ignored. `readMetadata` does not return it. |
| `--disable-format-html` | CLI | Not in the help. The flag is ignored. |
| `FormatOptionsSchema` / `FormatOptions` | Export | Removed. |
| `RehypeFormatPlugin` | Slot type of `editPlugins` | Removed, with the slot at the end of `hastPlugins`. |

To format the HTML inside the processor in the next version, chain a formatter such as [rehype-format](https://github.com/rehypejs/rehype-format) to the processor. `plugins.postHast` (see [Plugins](./hooks.md#plugins)) runs before VFM finishes the document: the line breaks around the content of `<body>` are added after it, and would not be formatted.

```js
import rehypeFormat from 'rehype-format';
import { readMetadata, VFM } from '@vivliostyle/vfm';

const html = String(
  VFM({}, readMetadata(markdown)).use(rehypeFormat).processSync(markdown),
);
```

## Image

**VFM**

```md
![](./fig1.png)
```

**HTML**

```html
<img src="./fig1.png" />
```

**CSS**

```css
img {
}
```

### with caption and single line

Wraps an image written as a single line and with a caption in `<figure>`.

**VFM**

```md
![Figure 1](./fig1.png)

![Figure 2](./fig2.png "Figure 2"){id="image" data-sample="sample"}

text ![Figure 3](./fig3.png)
```

**HTML**

```html
<figure>
  <img src="./fig1.png" alt="Figure 1">
  <figcaption aria-hidden="true">Figure 1</figcaption>
</figure>
<figure>
  <img src="./fig2.png" alt="Figure 2" title="Figure 2" id="image" data-sample="sample">
  <figcaption aria-hidden="true">Figure 2</figcaption>
</figure>
<p>text 
  <img src="./fig3.png" alt="Figure 3">
</p>
```

**CSS**

```css
figure img {
}
figure figcaption {
}
```

The `<figcaption>` is `aria-hidden` by default because it duplicates the image `alt`. When an explicit `{alt=...}` attribute differs from the caption, both are exposed to assistive technology.

**VFM**

```md
![Figure 3](./fig3.png){alt="Photo of fig 3"}
```

**HTML**

```html
<figure>
  <img src="./fig3.png" alt="Photo of fig 3">
  <figcaption>Figure 3</figcaption>
</figure>
```

### Captionless image policy

Controls how an image-only paragraph without a caption (empty `alt`) is rendered, with the `captionlessImagePolicy` option (`paragraph`, `figure` or `figure-with-figcaption`).

- `stringify` / `VFM` API options: `captionlessImagePolicy: 'figure'`
- CLI options: `--captionless-image-policy figure`
- Frontmatter: `captionlessImagePolicy: 'figure'` of `vfm:` property

**VFM**

```md
![](./divider.svg)
```

**HTML** (`captionlessImagePolicy: 'paragraph'`, default)

```html
<p>
  <img src="./divider.svg">
</p>
```

**HTML** (`captionlessImagePolicy: 'figure'`)

```html
<figure>
  <img src="./divider.svg">
</figure>
```

**HTML** (`captionlessImagePolicy: 'figure-with-figcaption'`)

The empty `<figcaption>` stays `aria-hidden` to avoid accessibility-tree noise. This value lets CSS counters and `imgFigcaptionOrder` / `assignIdToFigcaption` apply uniformly across captioned and captionless cases.

```html
<figure>
  <img src="./divider.svg">
  <figcaption aria-hidden="true"></figcaption>
</figure>
```

**CSS**

```css
figure img {
}
figure figcaption {
}
```

The next version of VFM (`packages-next/vfm`, remark 13 generation) has no `captionlessImagePolicy` option. An image-only paragraph is always a `<figure>` with a `<figcaption>`, whether the image has a caption or not. The output is what the current version (`packages/vfm`, remark-parse 8) gives with `captionlessImagePolicy: 'figure-with-figcaption'`, except that the next version outputs `alt=""` for an empty `alt`.

- An empty caption is styled with CSS: `figcaption:empty` selects it, and `figure:has(> figcaption:empty)` selects its figure.
- CSS written for `p > img` no longer applies to these images, and CSS written for `figure` (margins, page break control) does.
- An image inside a paragraph with other text stays inline in the `<p>`.
- To keep an image in a paragraph, write it as raw HTML: `<p><img src="./divider.svg" alt=""></p>`.

The table compares the default output of the current version with the next version.

| VFM | Current (default) | Next |
| --- | --- | --- |
| `![](./divider.svg)` | `<p><img src="./divider.svg"></p>` | `<figure><img src="./divider.svg" alt=""><figcaption aria-hidden="true"></figcaption></figure>` |
| `![](./divider.svg){#d}` | `<p><img src="./divider.svg" id="d"></p>` | `<figure><img src="./divider.svg" alt="" id="d"><figcaption aria-hidden="true"></figcaption></figure>` |
| `![](./divider.svg)<!-- c -->` | `<p><img src="./divider.svg"><!-- c --></p>` | `<figure><img src="./divider.svg" alt=""><!-- c --><figcaption aria-hidden="true"></figcaption></figure>` |
| `text ![](./a.png) text` | `<p>text <img src="./a.png"> text</p>` | `<p>text <img src="./a.png" alt=""> text</p>` |
| `![cap](./a.png)` | `<figure><img src="./a.png" alt="cap"><figcaption aria-hidden="true">cap</figcaption></figure>` | Same |

The table lists what the next version removes.

| Removed | Kind | In the next version |
| --- | --- | --- |
| `captionlessImagePolicy` | Option of `stringify` / `VFM` | Ignored. It is not in the `StringifyMarkdownOptions` type, so TypeScript reports it. |
| `vfm.captionlessImagePolicy` | Frontmatter | Ignored. `readMetadata` does not return it. |
| `--captionless-image-policy` | CLI | Not in the help. The flag and its value are ignored. |
| `CaptionlessImagePolicySchema` / `CaptionlessImagePolicy` | Export | Removed. |

### Order of img and figcaption

Controls the order of `<img>` and `<figcaption>` in `<figure>` with the `imgFigcaptionOrder` option (`img-figcaption` or `figcaption-img`, the default is `img-figcaption`).

- `stringify` / `VFM` API options: `imgFigcaptionOrder: 'figcaption-img'`
- CLI options: `--img-figcaption-order figcaption-img`
- Frontmatter: `imgFigcaptionOrder: 'figcaption-img'` of `vfm:` property

**VFM**

```md
![Figure 1](./fig1.png)
```

**HTML** (`imgFigcaptionOrder: 'figcaption-img'`)

```html
<figure>
  <figcaption aria-hidden="true">Figure 1</figcaption>
  <img src="./fig1.png" alt="Figure 1">
</figure>
```

### Assign ID to figcaption

If `assignIdToFigcaption: true` is specified, the `id` attribute written with the image is assigned to `<figcaption>` instead of `<img>`.

- `stringify` / `VFM` API options: `assignIdToFigcaption: true`
- CLI options: `--assign-id-to-figcaption`
- Frontmatter: `assignIdToFigcaption: true` of `vfm:` property

**VFM**

```md
![Figure 2](./fig2.png){id="image"}
```

**HTML** (`assignIdToFigcaption: true`)

```html
<figure>
  <img src="./fig2.png" alt="Figure 2">
  <figcaption aria-hidden="true" id="image">Figure 2</figcaption>
</figure>
```

### Parse figcaption as inline markdown

With the `parseFigcaptionAsInline` option, the caption text is re-parsed as inline markdown (emphasis, ruby, math, footnotes, ...etc). The image `alt` is derived from the plain text of the rendered caption. The default is `false` in the current version of VFM (`packages/vfm`, remark-parse 8) and `true` in the next version (`packages-next/vfm`, remark 13 generation).

- Current version, to enable it
  - `stringify` / `VFM` API options: `parseFigcaptionAsInline: true`
  - CLI options: `--parse-figcaption-as-inline`
  - Frontmatter: `parseFigcaptionAsInline: true` of `vfm:` property
- Next version, to disable it
  - `stringify` / `VFM` API options: `parseFigcaptionAsInline: false`
  - CLI options: `--no-parse-figcaption-as-inline`. `--parse-figcaption-as-inline` is accepted and is the same as the default.
  - Frontmatter: `parseFigcaptionAsInline: false` of `vfm:` property

**VFM**

```md
![**Figure** {V|ビ} $x$](./fig1.png)
```

**HTML** (`parseFigcaptionAsInline: true`, current version)

```html
<figure>
  <img src="./fig1.png" alt="Figure Vビ \(x\)">
  <figcaption aria-hidden="true"><strong>Figure</strong> <ruby>V<rt>ビ</rt></ruby> <span class="math inline" data-math-typeset="true">\(x\)</span></figcaption>
</figure>
```

**HTML** (`parseFigcaptionAsInline: true`, default, next version)

In the next version the ruby has [`<rp>`](#ruby-parentheses), so the reading is in parentheses in `alt`, and the formula is [MathML](#math-renderer), with its LaTeX source in `alt`.

```html
<figure><img src="./fig1.png" alt="Figure V (ビ) x"><figcaption aria-hidden="true"><strong>Figure</strong> <ruby>V<rp> (</rp><rt>ビ</rt><rp>)</rp></ruby> <math><mi>x</mi></math></figcaption></figure>
```

**HTML** (`parseFigcaptionAsInline: false`, default, current version)

```html
<figure>
  <img src="./fig1.png" alt="**Figure** {V|ビ} $x$">
  <figcaption aria-hidden="true">**Figure** {V|ビ} $x$</figcaption>
</figure>
```

**HTML** (`parseFigcaptionAsInline: false`, next version)

```html
<figure><img src="./fig1.png" alt="Figure V (ビ) x"><figcaption aria-hidden="true">Figure V (ビ) x</figcaption></figure>
```

When `parseFigcaptionAsInline` is `true` and `alt` is written explicitly, with `{alt=...}` or on the `<img>` of a raw HTML `<figure>`, the next version outputs it as written. The current version replaces it with the text of the caption.

**VFM**

```md
![**Figure** 1](./fig1.png){alt="Photo of fig 1"}
```

**HTML** (`parseFigcaptionAsInline: true`, default, next version)

```html
<figure>
  <img src="./fig1.png" alt="Photo of fig 1">
  <figcaption><strong>Figure</strong> 1</figcaption>
</figure>
```

### Text of alt and figcaption

When `parseFigcaptionAsInline` is `false`, the caption is not rendered as Markdown. This is the default in the current version, and the next version needs `parseFigcaptionAsInline: false`. What the `alt` attribute and `<figcaption>` contain differs between the current version (`packages/vfm`, remark-parse 8) and the next version (`packages-next/vfm`, remark 13 generation).

- Current version
  - The Markdown source of the caption, as written.
- Next version
  - The plain text of the caption, as [CommonMark recommends](https://spec.commonmark.org/0.31.2/#images) for `alt`. Emphasis, links and code keep their text only, and a footnote (`[^1]`) is dropped.
  - A ruby keeps its base followed by the ruby text in parentheses, which is the text of the `<ruby>` element with its [`<rp>`](#ruby-parentheses). The ruby texts of a [mono ruby](#mono-ruby) are joined: `![{漢字|かん|じ}](i.png)` is `漢字 (かんじ)`.
  - A formula keeps its LaTeX source, without the `$`.

The table compares the current version with the next version. `alt` and `<figcaption>` always have the same text.

| VFM | Current | Next |
| --- | --- | --- |
| `![Figure 1](i.png)` | `Figure 1` | Same |
| `![**bold**](i.png)` | `**bold**` | `bold` |
| `![{Ruby\|るび}](i.png)` | `{Ruby\|るび}` | `Ruby (るび)` |
| `![graph[^1]](i.png)` | `graph[^1]` | `graph` |
| `![Fig: [text](url)](i.png)` | `Fig: [text](url)` | `Fig: text` |
| `![$x$ text](i.png)` (`math: true`) | `$x$ text` | `x text` |

With `parseFigcaptionAsInline: true`, the default in the next version, the `<figcaption>` is rendered as inline Markdown and `alt` is derived from it in both versions. In the current version, specify it when the caption needs a rendered ruby, a footnote or a link. The outputs of the two versions differ in an [explicit `alt`](#parse-figcaption-as-inline-markdown), in the `<rp>` of a ruby, in a formula and in a footnote: for a ruby, `alt` is `Ruby (るび)` in the next version and `Rubyるび` in the current version. A mono ruby then has each character followed by its reading, `漢 (かん)字 (じ)`. For a formula, `alt` is its LaTeX source in the next version, `x = y` for `![$x = y$](i.png)`, and `\(x = y\)` in the current version. For a footnote, the next version keeps it out of `alt`, as with `parseFigcaptionAsInline: false`: `alt` is `graph` for `![graph[^1]](i.png)`, and the `<figcaption>` has the footnote. In the current version `alt` has the number of the footnote, `graph1`, or the text of the note with `footnote: 'gcpm'`.

## Line breaks

A browser renders a line break of the HTML source as a space. A language that separates words with spaces needs that space. Japanese and Chinese are written without spaces between words, so a paragraph written on several lines gets a space at each line break that is output.

The next version of VFM (`packages-next/vfm`, remark 13 generation) chooses how a line break is output with the `lineBreaks` option: `--line-breaks` in the CLI, `vfm.lineBreaks` in the frontmatter.

| Value | Output of a line break |
| --- | --- |
| `'east-asian'` (default) | Nothing for a line break between East Asian characters, and the line break for any other. |
| `'soft'` | The line break. |
| `'hard'` | `<br>` and the line break, for a line break inside a Markdown paragraph. Refer to [Hard new line](#hard-new-line). |

**VFM**

```md
日本語の文章を書くときに、
適当に改行を入れながら
English text
を埋め込む。
```

**HTML**

```html
<!-- lineBreaks: 'east-asian' (Default) -->
<p>日本語の文章を書くときに、適当に改行を入れながら
English text
を埋め込む。</p>

<!-- lineBreaks: 'soft' -->
<p>日本語の文章を書くときに、
適当に改行を入れながら
English text
を埋め込む。</p>

<!-- lineBreaks: 'hard' -->
<p>日本語の文章を書くときに、<br>
適当に改行を入れながら<br>
English text<br>
を埋め込む。</p>
```

The current version of VFM (`packages/vfm`, remark-parse 8) has `hardLineBreaks` in place of this option.

| | Current version | Next version |
| --- | --- | --- |
| `<br>` at each line break of a paragraph | `hardLineBreaks: true`, `--hard-line-breaks`, `vfm.hardLineBreaks: true` | `lineBreaks: 'hard'`, `--line-breaks hard`, `vfm.lineBreaks: hard` |
| `hardLineBreaks`, `--hard-line-breaks`, `vfm.hardLineBreaks` | They work. | They are accepted and ignored. |
| Line breaks between East Asian characters | They are output. | They are discarded. `lineBreaks: 'soft'` outputs them. |
| Line breaks of a code span | They are output as spaces. | They are output as line breaks, and those between East Asian characters are discarded. `lineBreaks: 'soft'` outputs them as spaces. |

### East Asian line breaks

With `lineBreaks: 'east-asian'`, the default, a line break is discarded together with the spaces and tabs around it when one of these holds.

- Both characters around it are East Asian: their [East Asian Width](https://www.unicode.org/reports/tr11/) is Wide, Fullwidth or Halfwidth. Hangul and emoji do not count.
- The language is Japanese or Chinese, and one of the two characters is East Asian punctuation, a fullwidth tilde (U+FF5E) or an ideographic space (U+3000).
- A zero width space (U+200B) is next to it.

Every other line break is output as it is.

The language is that of the nearest `lang` attribute around the line break in the output: one of raw HTML, or the one of `<body>` or `<html>`. `<html>` takes `lang` of the frontmatter or the `language` option, and `html` and `body` of the frontmatter set the attribute as well. With `partial` the output has no `<html>` and `<body>`, so only the `lang` attributes of raw HTML give a language. `ja`, `zh` and the tags that start with `ja-` or `zh-`, such as `zh-Hant`, are Japanese and Chinese.

| VFM | Language | HTML |
| --- | --- | --- |
| `日本語⏎日本語` | Any | `日本語日本語` |
| `日本語、⏎English` | `ja` | `日本語、English` |
| `日本語、⏎English` | None, or `en` | `日本語、⏎English` |
| `日本語！　⏎English` (an ideographic space after `！`) | `ja` | `日本語！　English` |
| `日本語⏎English` | `ja` | `日本語⏎English` |
| `한국어⏎한국어` | `ko` | `한국어⏎한국어` |

The rule applies to the line breaks of Markdown and of raw HTML alike.

- The characters around a line break are looked for through inline elements: `**強調**⏎続き` is `<strong>強調</strong>続き`.
- A block-level element, `<br>`, an image and a formula are not characters, and the line break next to one is output.
- The call of a footnote and the ruby text of a ruby are passed over: `本文[^1]⏎続き` joins `本文` and `続き`.
- A code span keeps its line breaks in the output, where the other values of `lineBreaks` output spaces, and the rule applies to them: `` `コード⏎スパン` `` is `<code>コードスパン</code>`.
- The text of `<title>` follows the rule with the language of the document.

These are output as they are.

- The contents of `<pre>`, `<listing>`, `<plaintext>`, `<xmp>` and `<textarea>`, where a browser preserves line breaks. A fenced code block is a `<pre>`.
- The contents of `<script>` and `<style>`.
- Attribute values, such as `alt` of an image.

### Elements that keep their line breaks

The object form of the option takes `ignore`, a selector list of the elements whose contents are output as they are. Its default is `pre, listing, plaintext, xmp, textarea`, exported as `DEFAULT_LINE_BREAKS_IGNORE`. A value replaces the default, so write the default in it to add to it. `<script>` and `<style>` are kept with any value.

VFM does not read CSS, neither style sheets nor `style` attributes. Give the selector of an element that CSS sets to preserve line breaks. An attribute selector selects the elements with such a `style` attribute: `[style*="white-space"]`.

```js
import { DEFAULT_LINE_BREAKS_IGNORE, stringify } from '@vivliostyle/vfm';

stringify(markdown, {
  lineBreaks: {
    mode: 'east-asian',
    ignore: `${DEFAULT_LINE_BREAKS_IGNORE}, .verse`,
  },
});
```

```yaml
vfm:
  lineBreaks:
    mode: east-asian
    ignore: 'pre, listing, plaintext, xmp, textarea, .verse'
```

**VFM**

```md
<div class="verse">

古池や
蛙飛びこむ

</div>

本文
続き
```

**HTML**

```html
<div class="verse">
<p>古池や
蛙飛びこむ</p>
</div>
<p>本文続き</p>
```

The selectors are matched against the document, or with `partial` against the content.

## Link

Standard Markdown links.

### Rewrite relative href extensions

Rewrites the trailing extension of relative hyperlink `href`s to `.html`, with the `rewriteRelativeHrefExtensions` option. Useful for multi-file books where each Markdown file is converted to HTML. `true` is shorthand for `['md']`; pass an array (e.g. `['md', 'adoc']`) to broaden the set of source extensions.

- `stringify` / `VFM` API options: `rewriteRelativeHrefExtensions: true`
- CLI options: `--rewrite-relative-href-extensions md` (repeatable)
- Frontmatter: `rewriteRelativeHrefExtensions: true` of `vfm:` property

Only `<a>` and `<area>` elements whose reference is relative (no scheme, no host, and the path does not start with `/`) are rewritten. Query strings and fragments are preserved. The rewrite is purely syntactic: the file system is not consulted, so producing the target `*.html` is the embedder's responsibility.

**VFM**

```md
[Chapter 2](./chapter2.md#intro)

[Remote](https://example.com/page.md)
```

**HTML** (`rewriteRelativeHrefExtensions: true`)

```html
<p><a href="./chapter2.html#intro">Chapter 2</a></p>
<p><a href="https://example.com/page.md">Remote</a></p>
```

## Math equation

Outputs HTML processed by [MathJax](https://www.mathjax.org/). The next version of VFM (`packages-next/vfm`, remark 13 generation) outputs MathML, and math is always enabled there. Refer to [Math renderer](#math-renderer).

It is Enabled by default. To disable it, specify the following.

- `stringify` API options: `math: false`
- `VFM` API options: `math: false`
- CLI options: `--disable-math`
- Frontmatter: `math: false` of `vfm:` property
  - refs: [Frontmatter](#frontmatter)
  - It takes precedence over `stringify`, but` VFM` does not.

The VFM syntax for MathJax inline is `$...$` and the display is `$$...$$`.

It also supports multiple lines, such as `$x = y\n1 + 1 = 2$` and `$$\nx = y\n$$`. However, if there is a blank line `\n\n` such as `$x = y\n\n1 + 1 = 2$ `, the paragraphs will be separated and it will not be a mathematical syntax.

OK:

- `$...$`, `$$...$$` ...Range specification matches
- `$...\n...$`, `$$\n...\n$$` ...Within the same paragraph
- `$...\$...$`, `$...\$...\\\$..$`,  `$$...\$...\\\$...$$` ...Escape `$` by odd `\`

NG:

- `$...$$`, `$$...$` ...Range specification does not match
- `$...\n\n...$`, `$$...\n\n...$$` ...Separated into paragraphs by line breaks
- `$ ...$` ...Spaces (space, tab, new line, ...etc), ` ` immediately after `$` at start of inline
- `$... $` ...Spaces (space, tab, new line, ...etc), ` ` immediately before `$` at end of inline
- `$...$5` ...Digit `0...N` immediately after `$` at end of inline

**VFM**

```markdown
inline:$x = y$

display: $$1 + 1 = 2$$
```

**HTML**

It also outputs `<script>` for processing MathJax if `math` is enabled and the math syntax or the `<math>` tag is actually existed.

```html
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <script async src="https://cdnjs.cloudflare.com/ajax/libs/mathjax/2.7.9/MathJax.js?config=TeX-MML-AM_CHTML"></script>
  </head>
  <body>
    <p>inline: <span class="math inline" data-math-typeset="true>"\(x = y\)</span></p>
    <p>display: <span class="math display" data-math-typeset="true">$$1 + 1 = 2$$</span></p>
  </body>
</html>
```

**CSS**

```css
.math.inline {
}

.math.display {
}
```

### Math renderer

Selects the renderer used when `math` is enabled, with the `mathRenderer` option (`mathjax` or `mathml`, the default is `mathjax`).

- `stringify` / `VFM` API options: `mathRenderer: 'mathml'`
- CLI options: `--math-renderer mathml`
- Frontmatter: `mathRenderer: 'mathml'` of `vfm:` property

`'mathjax'` keeps the LaTeX source and outputs a `<script>` to load MathJax for runtime rendering, as in the previous example. `'mathml'` converts LaTeX to MathML at build time via [Temml](https://temml.org/); no runtime script is output.

With `'mathml'`, a `$$` equation whose fences stand on their own lines is rendered in display mode as `<math display="block">`.

**VFM**

```markdown
inline: $x = y$

$$
1 + 1 = 2
$$
```

**HTML** (`mathRenderer: 'mathml'`)

```html
<p>inline: 
  <math>
    <mrow>
      <mi>x</mi>
      <mo>=</mo>
      <mi>y</mi>
    </mrow>
  </math>
</p>
<math display="block" class="tml-display" style="display:block math;">
  <mrow>
    <mn>1</mn>
    <mo>+</mo>
    <mn>1</mn>
    <mo>=</mo>
    <mn>2</mn>
  </mrow>
</math>
```

**CSS**

```css
math {
}
math[display='block'] {
}
```

The next version of VFM (`packages-next/vfm`, remark 13 generation) has no `mathRenderer` option and no `math` option. Math is always enabled. It parses math with [remark-math](https://github.com/remarkjs/remark-math) and converts it to MathML with [rehype-mathml](https://github.com/Daiji256/rehype-mathml), which uses Temml.

- An inline formula is between two runs of the same number of `$` in a paragraph: `$x = y$`, `$$x = y$$`.
- An inline formula between single `$` has conditions that keep a `$` of the text, such as a currency sign, from being a formula. They are the conditions of [`tex_math_dollars` of Pandoc](https://pandoc.org/MANUAL.html#extension-tex_math_dollars), and those of the current version. Without them the text is output as written, from the opening `$` on.
  - The opening `$` is not followed by whitespace (a space, a tab, a line break and the like)
  - The closing `$` does not follow whitespace
  - The closing `$` is not followed by a digit (`0` to `9`)
- With these conditions a sentence with several `$`, such as `There are $3 and $4 bread.` or `$20,000 and $30,000`, has no formula. A `$` of the text that meets them, as in `$5 or 3$ each`, is written `\$`.
- An inline formula between two or more `$` has no such conditions: `$$ x = y $$` and `$$x = y$$7` are formulas.
- A display equation is a block, like fenced code: a line of `$$`, the lines of the formula, and a line of `$$`. It ends the paragraph before it and may contain blank lines. Without the closing line it runs to the end of the block that contains it.
- Fenced code of the language `math` is a display equation as well. With a title it is a `<figure>` with the title in `<figcaption>`.
- An element of raw HTML with the class `language-math`, `math-inline` or `math-display` is converted to MathML.
- No `<script>` of MathJax is output, for the math syntax and for a `<math>` of raw HTML alike.
- CSS written for `.math.inline` and `.math.display` no longer applies, and CSS written for `math` and `math[display='block']` does.
- `alt` of an image takes the LaTeX source of a formula in its caption.

The table compares the default output of the current version with the next version. `⏎` is a line break. The MathML of `x = y` is `<math><mrow><mi>x</mi><mo>=</mo><mi>y</mi></mrow></math>`, and a display equation is `<math display="block" class="tml-display" style="display:block math;">`.

| VFM | Current (default) | Next |
| --- | --- | --- |
| `$x = y$` | `<span class="math inline" data-math-typeset="true">\(x = y\)</span>` | Inline MathML of `x = y` |
| `$$x = y$$` | `<span class="math display" data-math-typeset="true">$$x = y$$</span>` | Inline MathML of `x = y` |
| `$$⏎x = y⏎$$` | `<p><span class="math display" data-math-typeset="true">$$⏎x = y⏎$$</span></p>` | Display equation of `x = y` |
| `text⏎$$⏎x = y⏎$$` | One `<p>` with `text` and the `<span class="math display">` | `<p>text</p>` and the display equation of `x = y` |
| `$$⏎x⏎⏎y⏎$$` | Two `<p>`, `$$⏎x` and `y⏎$$`, as written | Display equation of `x⏎⏎y` |
| `$$x⏎y$$` | `<span class="math display" data-math-typeset="true">$$x⏎y$$</span>` | Display equation of `y$$`, which is an error of LaTeX. `x` is dropped. |
| `$ x = y$`, `$x = y $` | As written | As written |
| `$x = y$7` | As written | As written |
| `There are $3 and $4 bread.` | As written | As written |
| `$5 or 3$ each` | Inline formula of `5 or 3` and ` each` | Inline MathML of `5 or 3` and ` each`. Write `\$5 or 3\$ each`. |
| `$3 and $4 or $x = y$` | Inline formula of `3 and $4 or $x = y` | `$3 and $4 or ` and the inline MathML of `x = y` |
| `$$ x = y $$`, `$$x = y$$7` | `<span class="math display">` | Inline MathML of `x = y`, followed by `7` in the latter |
| `$x = 5\$ + 4$` | `<span class="math inline" data-math-typeset="true">\(x = 5\$ + 4\)</span>` | The formula ends at the first `$` and is `x = 5\`, an error of LaTeX. Write `$$x = 5\$ + 4$$`. |
| `$$$x = y$$$` | As written | Inline MathML of `x = y` |
| ```` ```math⏎x = y⏎``` ```` | `<pre class="language-math"><code class="language-math">x = y</code></pre>` | Display equation of `x = y` |
| `<math><mi>x</mi></math>` | As written, with the `<script>` of MathJax in `<head>` | As written, without a `<script>` |
| `![$x = y$](i.png)` (`parseFigcaptionAsInline: true`) | `alt="\(x = y\)"` | `alt="x = y"` |

The table lists what the next version removes.

| Removed | Kind | In the next version |
| --- | --- | --- |
| `mathRenderer` | Option of `stringify` / `VFM` | Ignored, and `'mathjax'` gives MathML as well. It is not in the `StringifyMarkdownOptions` type, so TypeScript reports it. |
| `vfm.mathRenderer` | Frontmatter | Ignored. `readMetadata` does not return it. |
| `--math-renderer` | CLI | Not in the help. The flag and its value are ignored. |
| `MathRendererSchema` / `MathRenderer` | Export | Removed. |
| `math` | Option of `stringify` / `VFM` | Ignored, and `false` gives MathML as well. It is not in the `StringifyMarkdownOptions` type, so TypeScript reports it. |
| `vfm.math` | Frontmatter | Ignored. `readMetadata` does not return it. |
| `--disable-math` | CLI | Not in the help. The flag is ignored. |
| `MathOptionsSchema` / `MathOptions` | Export | Removed. |

## Raw HTML

**VFM**

```markdown
<div class="custom">
  <p>Hey</p>
</div>
```

**HTML**

```html
<div class="custom">
  <p>Hey</p>
</div>
```

### with Markdown

**VFM**

```markdown
<div class="custom">

# Heading

</div>
```

**HTML**

```html
<div class="custom">
  <section class="level1">
    <h1 id="heading">Heading</h1>
  </section>
</div>
```

## Ruby

**VFM**

```
This is {Ruby|ルビ}
```

**HTML**

```html
This is <ruby>Ruby<rt>ルビ</rt></ruby>
```

**CSS**

```css
ruby {
}
ruby rt {
}
```

### Escape pipe in ruby body

If want to escape the delimiter pipe `|`, add `\` immediately before it.

**VFM**

```
{a\|b|c}
```

**HTML**

```html
<p><ruby>a|b<rt>c</rt></ruby></p>
```

### Mono ruby

Separate the ruby text with `|` to annotate the characters of the base one by one. When the number of ruby texts equals the number of characters in the base, each character gets its own `<rt>`. This is the "モノルビ風の熟語ルビ" syntax of [DenDenMarkdown](https://conv.denshochan.com/markdown#ruby).

**VFM**

```
{電子出版|でん|し|しゅっ|ぱん}
```

**HTML**

```html
<p><ruby>電<rt>でん</rt>子<rt>し</rt>出<rt>しゅっ</rt>版<rt>ぱん</rt></ruby></p>
```

The next version also puts `<rp>` around each `<rt>`, see [Ruby parentheses](#ruby-parentheses). The HTML in this section leaves them out.

- Number of ruby texts
  - When it differs from the number of characters in the base, the ruby texts are joined and annotate the whole base as a group ruby. `{電子出版|でんし|しゅっぱん}` is `<ruby>電子出版<rt>でんししゅっぱん</rt></ruby>`.
  - A ruby text can be empty. `{紫陽花|あじ||さい}` gives `陽` an empty `<rt>`.
- Characters of the base
  - A character is a grapheme cluster, what a reader perceives as one character. A kanji with a variation selector, a letter with combining marks and a character outside the BMP each count as one.
  - The base must be plain text. A base with inline Markdown such as emphasis, a link or a nested ruby is always a group ruby.
- Pipe as a character
  - An escaped pipe `\|` in the ruby text is a pipe character, not a separator, as in the base. `{a|b\|c}` is `<ruby>a<rt>b|c</rt></ruby>`.

Mono ruby is a feature of the next version of VFM (`packages-next/vfm`, remark 13 generation). The current version (`packages/vfm`, remark-parse 8) keeps every `|` after the first one in the ruby text. The table compares the current version with the next version.

| VFM | Current | Next |
| --- | --- | --- |
| `{漢字\|かんじ}` | `<ruby>漢字<rt>かんじ</rt></ruby>` | Same |
| `{漢字\|かん\|じ}` | `<ruby>漢字<rt>かん\|じ</rt></ruby>` | `<ruby>漢<rt>かん</rt>字<rt>じ</rt></ruby>` |
| `{a\|b\|c}` | `<ruby>a<rt>b\|c</rt></ruby>` | `<ruby>a<rt>bc</rt></ruby>` |
| `{a\|b\\|c}` | `<ruby>a<rt>b\\|c</rt></ruby>` | `<ruby>a<rt>b\|c</rt></ruby>` |

### Nested ruby

A ruby can be the base of another ruby. Braces pair from the inside out, so the inner ruby is completed first and the outer ruby annotates it. Use it to put two annotations on the same base, such as a reading and a meaning.

**VFM**

```
{{東京|とうきょう}|Tokyo}
```

**HTML**

```html
<p><ruby><ruby>東京<rt>とうきょう</rt></ruby><rt>Tokyo</rt></ruby></p>
```

The next version also puts `<rp>` around each `<rt>`, see [Ruby parentheses](#ruby-parentheses). The HTML in this section leaves them out.

Only the base is parsed as Markdown. The ruby text is literal and ends at the first `}`, so a ruby cannot be nested inside the ruby text. The base of the outer ruby is not plain text, so the outer ruby is never a [mono ruby](#mono-ruby); the inner one can be, as in `{{東京|とう|きょう}|Tokyo}`.

Nested ruby is a feature of the next version of VFM (`packages-next/vfm`, remark 13 generation). The current version (`packages/vfm`, remark-parse 8) pairs the outermost `{` first and leaves the outer braces as text. The table compares the current version with the next version.

| VFM | Current | Next |
| --- | --- | --- |
| `{a\|b}` | `<ruby>a<rt>b</rt></ruby>` | Same |
| `{{a\|b}\|c}` | `<ruby>{a<rt>b</rt></ruby>\|c}` | `<ruby><ruby>a<rt>b</rt></ruby><rt>c</rt></ruby>` |
| `{{a\|b}{c\|d}\|e}` | `<ruby>{a<rt>b</rt></ruby><ruby>c<rt>d</rt></ruby>\|e}` | `<ruby><ruby>a<rt>b</rt></ruby><ruby>c<rt>d</rt></ruby><rt>e</rt></ruby>` |
| `{a\|{b\|c}}` | `<ruby>a<rt>{b\|c</rt></ruby>}` | `<ruby>a<rt>{bc</rt></ruby>}` |

Where the two annotations are placed (above and below, or stacked) is up to the browser and CSS such as [`ruby-position`](https://developer.mozilla.org/docs/Web/CSS/ruby-position).

### Ruby parentheses

The next version of VFM (`packages-next/vfm`, remark 13 generation) puts an [`<rp>`](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/rp) element before and after each `<rt>`. They hold the parentheses for an environment that does not support ruby, where the text reads `Ruby (ルビ)`. A browser that supports ruby does not display them.

**VFM**

```
This is {Ruby|ルビ}
```

**HTML**

```html
This is <ruby>Ruby<rp> (</rp><rt>ルビ</rt><rp>)</rp></ruby>
```

**CSS**

```css
ruby rp {
}
```

- Parentheses
  - The opening `<rp>` is a space and `(`, and the closing `<rp>` is `)`. They are ASCII characters because the base is not necessarily Japanese text, and the space separates the base from the parenthesis as in English text.
  - They are fixed. There is no option to change or to remove them.
- Mono ruby
  - Each `<rt>` has its own pair of `<rp>`. An empty ruby text has none.
- `alt` of an image
  - The text of a ruby with its parentheses is what the `alt` attribute keeps, `alt="Ruby (ルビ)"`. See [Text of alt and figcaption](#text-of-alt-and-figcaption).

The current version (`packages/vfm`, remark-parse 8) does not output `<rp>`. The table compares the current version with the next version.

| VFM | Current | Next |
| --- | --- | --- |
| `{漢字\|かんじ}` | `<ruby>漢字<rt>かんじ</rt></ruby>` | `<ruby>漢字<rp> (</rp><rt>かんじ</rt><rp>)</rp></ruby>` |
| `{漢字\|かん\|じ}` | `<ruby>漢字<rt>かん\|じ</rt></ruby>` | `<ruby>漢<rp> (</rp><rt>かん</rt><rp>)</rp>字<rp> (</rp><rt>じ</rt><rp>)</rp></ruby>` |
| `{漢字\|\|じ}` | `<ruby>漢字<rt>\|じ</rt></ruby>` | `<ruby>漢<rt></rt>字<rp> (</rp><rt>じ</rt><rp>)</rp></ruby>` |
| `{{a\|b}\|c}` | `<ruby>{a<rt>b</rt></ruby>\|c}` | `<ruby><ruby>a<rp> (</rp><rt>b</rt><rp>)</rp></ruby><rp> (</rp><rt>c</rt><rp>)</rp></ruby>` |

## Sectionization

Make the heading a hierarchical section.

- Do not sectionize if the heading line starts with `#`s and ends with equal or greater number of `#`s.
  - `### Not Sectionize ###` (enclosed by equal number of `#`s) -- not sectionize
  - `### Sectionize ##` (insufficient number of closing `#`s) -- sectionize 
- A line with only `#`s can be used to end the section whose depth matches the number of the `#`s.
  - e.g., the section starting with `### Heading 3` can end with `###`.
- Do not sectionize if parent is `blockquote`.
- Set the `levelN` class in the section to match the heading depth.

**VFM**

```md
# Plain

# Introduction {#intro}

# Welcome {.title}

# Level 1

## Level 2

### Level 3

##

Level 2 was ended by `##`.

## Not Sectionize {.just-a-heading} ##

> # Not Sectionize in Blockquote
```

**HTML**

```html
<section class="level1">
  <h1 id="plain">Plain</h1>
</section>
<section class="level1">
  <h1 id="intro">Introduction</h1>
</section>
<section class="level1">
  <h1 class="title" id="welcome">Welcome</h1>
</section>
<section class="level1">
  <h1 id="level-1">Level 1</h1>
  <section class="level2">
    <h2 id="level-2">Level 2</h2>
    <section class="level3">
      <h3 id="level-3">Level 3</h3>
    </section>
  </section>
  <p>Level 2 was ended by <code>##</code>.</p>
  <h2 class="just-a-heading" id="not-sectionize">Not Sectionize</h2>
  <blockquote>
    <h1 id="not-sectionize-in-blockquote">Not Sectionize in Blockquote</h1>
  </blockquote>
</section>
```

**CSS**

```css
body > section {
}

section:has(> #intro) {
}

section:has(> h1.title) {
}

.level1 {
}
.level2 {
}

blockquote > h1 {
}
```

## Shortcode

The current version of VFM (`packages/vfm`, remark-parse 8) reads a line that holds only `[[name]]` as a shortcode. `[[toc]]` becomes an empty `<div>`, and a shortcode with any other name is removed from the output. Neither output has a use: no table of contents is generated.

The next version of VFM (`packages-next/vfm`, remark 13 generation) has no shortcode syntax. `[[toc]]` and the other `[[name]]` lines are plain text, as in CommonMark.

The table compares the current version with the next version.

| VFM | Current | Next |
| --- | --- | --- |
| `[[toc]]` | `<div></div>` | `<p>[[toc]]</p>` |
| `[[toc id="toc"]]` | `<div></div>` | `<p>[[toc id="toc"]]</p>` |
| `[[foo]]` | (no output) | `<p>[[foo]]</p>` |
| `text [[toc]]` | `<p>text [[toc]]</p>` | Same |

- In the next version, the inner `[toc]` is a reference link as in CommonMark when the document defines the label, for example with `[toc]: #toc`.
- To generate a table of contents, use the feature of the tool that builds the publication, such as [Vivliostyle CLI](https://github.com/vivliostyle/vivliostyle-cli).

## Strikethrough

Strikethrough follows [GFM](https://github.github.com/gfm/#strikethrough-extension-). Text wrapped in two tildes `~~` becomes `<del>`.

**VFM**

```md
This is ~~deleted~~ text.
```

**HTML**

```html
<p>This is <del>deleted</del> text.</p>
```

In the next version of VFM (`packages-next/vfm`, remark 13 generation), text wrapped in one tilde `~` is also a strikethrough, as in the GFM specification ("one or two tildes") and on GitHub. The current version (`packages/vfm`, remark-parse 8) recognizes `~~` only.

- The opening and closing delimiters must have the same number of tildes. `~a~~` and three or more tildes (`~~~a~~~`) are not a strikethrough.
- A tilde with a space on its inner side does not open or close: `10 ~ 20` stays as written.
- A single tilde in a paragraph has nothing to pair with and stays as written. Two of them pair, even when each one is meant as a range.

The table compares the current version with the next version.

| VFM | Current | Next |
| --- | --- | --- |
| `これは~~削除~~です` | `これは<del>削除</del>です` | Same |
| `これは~削除~です` | `これは~削除~です` | `これは<del>削除</del>です` |
| `H~2~O` | `H~2~O` | `H<del>2</del>O` |
| `10~20` | `10~20` | Same |
| `3~5 個、または 7~9 個` | `3~5 個、または 7~9 個` | `3<del>5 個、または 7</del>9 個` |
| `3\~5 個、または 7\~9 個` | `3~5 個、または 7~9 個` | Same |

To keep a tilde as a character in the next version, escape it with `\` as in the last row, or use another character such as the wave dash `〜` (U+301C) for a range. VFM has no subscript syntax; write `H<sub>2</sub>O` as raw HTML.

## Table

[GFM tables](https://github.github.com/gfm/#tables-extension-) are supported.

### Cell alignment output

Column alignment written in the delimiter row is output as the HTML4 `align` attribute by default. The `table.cell` option selects how each cell (`th` / `td`) expresses the alignment (`align-attribute`, `align-class` or `align-style`, the default is `align-attribute`).

- `stringify` / `VFM` API options: `table: { cell: 'align-class' }`
- CLI options: `--table-cell align-class`
- Frontmatter: `cell: 'align-class'` of `table:` in `vfm:` property

`'align-class'` outputs a `table-align-{left|center|right}` class instead, which conforms to HTML5 / EPUB 3.3. VFM ships no CSS for it; styling is the theme's responsibility. `'align-style'` outputs an inline `style="text-align: ..."` instead, which conforms to HTML5 / EPUB 3.3 and renders aligned without accompanying CSS.

In the Node.js API, `table.cell` also accepts a function (`TableCellHook`) that customizes each cell freely. Refer to the TypeScript type information.

**VFM**

```md
| Left | Center | Right | None |
|:-----|:------:|------:|------|
| a    | b      | c     | d    |
```

**HTML** (`table.cell: 'align-attribute'`, default)

```html
<table>
  <thead>
    <tr>
      <th align="left">Left</th>
      <th align="center">Center</th>
      <th align="right">Right</th>
      <th>None</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="left">a</td>
      <td align="center">b</td>
      <td align="right">c</td>
      <td>d</td>
    </tr>
  </tbody>
</table>
```

**HTML** (`table.cell: 'align-class'`)

```html
<table>
  <thead>
    <tr>
      <th class="table-align-left">Left</th>
      <th class="table-align-center">Center</th>
      <th class="table-align-right">Right</th>
      <th>None</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td class="table-align-left">a</td>
      <td class="table-align-center">b</td>
      <td class="table-align-right">c</td>
      <td>d</td>
    </tr>
  </tbody>
</table>
```

**HTML** (`table.cell: 'align-style'`)

```html
<table>
  <thead>
    <tr>
      <th style="text-align: left">Left</th>
      <th style="text-align: center">Center</th>
      <th style="text-align: right">Right</th>
      <th>None</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td style="text-align: left">a</td>
      <td style="text-align: center">b</td>
      <td style="text-align: right">c</td>
      <td>d</td>
    </tr>
  </tbody>
</table>
```

**CSS**

```css
.table-align-left {
  text-align: left;
}
.table-align-center {
  text-align: center;
}
.table-align-right {
  text-align: right;
}
```
