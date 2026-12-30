# @vivliostyle/rehype-insert-code-break-marker

rehype plugin that inserts an empty `<span class="code-break-marker">` into a code block wherever a line exceeds a given row width. [VFM](https://github.com/vivliostyle/vfm) runs it after syntax highlighting.

CSS has no selector for the position where a line wraps. Given the row width, the plugin calculates those positions and inserts an element at each one, so that CSS can display a mark there and force a line break.

```html
<pre><code>あいうえおかきくけこさしすせそ</code></pre>
```

```html
<pre><code>あいうえおかきくけこ<span class="code-break-marker"></span>さしすせそ</code></pre>
```

```js
import { insertCodeBreakMarker } from '@vivliostyle/rehype-insert-code-break-marker';
import rehypeParse from 'rehype-parse';
import rehypeStringify from 'rehype-stringify';
import { unified } from 'unified';

const html = String(
  unified()
    .use(rehypeParse, { fragment: true })
    .use(insertCodeBreakMarker, { breakAt: 20, markSize: 3 })
    .use(rehypeStringify)
    .processSync('<pre><code>あいうえおかきくけこさしすせそ</code></pre>'),
);
```

## Exports

- `insertCodeBreakMarker(options)`: rehype plugin.
- `InsertCodeBreakMarkerOptionsSchema`, `InsertCodeBreakMarkerOptions`: [valibot](https://valibot.dev/) options schema and its type.

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `breakAt` | `number` | - | Row width in half-width characters (a positive integer). When omitted, no markers are inserted. |
| `markSize` | `number` | Required | Width in half-width characters of the mark that CSS displays at a break marker (an integer, 0 or more). |
| `tabSize` | `number` | `4` | Distance between tab stops in half-width characters (a positive integer). The default matches `tab-size: 4` in CSS. |

## Rows

- A row fits as many characters as possible without exceeding `breakAt`. The break marker is inserted before the first character that does not fit, and a new row starts there.
- Widths are counted in half-width characters. The width of a character (a grapheme cluster) is what [string-width](https://github.com/sindresorhus/string-width) gives. For example, an [East Asian Width](https://www.unicode.org/reports/tr11/) Wide or Fullwidth character counts as 2, a letter with a combining accent as 1, and a half-width katakana with a voiced sound mark (`ｶﾞ`) as 2.
- A tab advances to the next tab stop of its row. Tab stops are `tabSize` apart, starting from the beginning of the row.
- A line ends with LF (`\n`) or CRLF (`\r\n`), and the next line starts a new row.
- A character wider than `breakAt` gets a row of its own.
- When the rest of a line after a break position is no wider than `markSize`, no break marker is inserted there, because the rest fits in the space left for the mark.
- The break marker is inserted inside the element that contains the character starting the new row (for example, inside a syntax highlighting token).

```html
<pre><code><span class="token string">"あいうえおかきくけこ"</span></code></pre>
```

```html
<pre><code><span class="token string">"あいうえおかきくけ<span class="code-break-marker"></span>こ"</span></code></pre>
```

## Target elements

The plugin inserts break markers into every `<pre><code>` element. Two attributes on the `<code>` element or any of its ancestors override this. The nearest element with either attribute takes precedence.

| Attribute | Break markers |
| --- | --- |
| `data-vfm-no-insert-code-break-marker` | Not inserted. |
| `data-vfm-insert-code-break-marker` | Inserted. Takes precedence when one element has both attributes. |

## CSS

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
