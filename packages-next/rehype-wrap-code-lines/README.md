# @vivliostyle/rehype-wrap-code-lines

rehype plugin that wraps each line of a code block in a `<span class="code-line">`. [VFM](https://github.com/vivliostyle/vfm) runs it right after syntax highlighting.

```html
<pre><code data-vfm-wrap-code-lines>function main() {
  run();
}</code></pre>
```

```html
<pre><code data-vfm-wrap-code-lines=""><span class="code-line">function main() {</span>
<span class="code-line">  run();</span>
<span class="code-line">}</span></code></pre>
```

```js
import { wrapCodeLines } from '@vivliostyle/rehype-wrap-code-lines';
import rehypeParse from 'rehype-parse';
import rehypeStringify from 'rehype-stringify';
import { unified } from 'unified';

const html = String(
  unified()
    .use(rehypeParse, { fragment: true })
    .use(wrapCodeLines)
    .use(rehypeStringify)
    .processSync('<pre><code data-vfm-wrap-code-lines>a\nb</code></pre>'),
);
```

## Exports

- `wrapCodeLines(options)`: rehype plugin.
- `WrapCodeLinesOptionsSchema`, `WrapCodeLinesOptions`: [valibot](https://valibot.dev/) options schema and its type.

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `enabledByDefault` | `boolean` | `false` | Whether to wrap the lines of `<pre><code>` elements when neither of the attributes below is set on `<code>` or an ancestor. |

## Target elements

Two attributes on the `<code>` element or any of its ancestors control whether the plugin wraps the lines of a `<pre><code>` element. The nearest element with either attribute takes precedence.

| Attribute | Lines |
| --- | --- |
| `data-vfm-wrap-code-lines` | Wrapped. Takes precedence when one element has both attributes. |
| `data-vfm-no-wrap-code-lines` | Left unchanged. |

When neither attribute is set, `enabledByDefault` controls whether lines are wrapped.

## Lines

- A line ends with LF (`\n`) or CRLF (`\r\n`). Line terminators remain between the `<span>` elements.
- A trailing line terminator does not create an extra empty line.
- An element that spans multiple lines, such as a multiline comment token from a syntax highlighter, is split into one element per line. Each resulting element keeps the original attributes.

```html
<pre><code data-vfm-wrap-code-lines><span class="token comment">/* a
b */</span></code></pre>
```

```html
<pre><code data-vfm-wrap-code-lines=""><span class="code-line"><span class="token comment">/* a</span></span>
<span class="code-line"><span class="token comment">b */</span></span></code></pre>
```

## CSS

The following CSS displays line numbers. When a line wraps, its number stays on the first row.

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
