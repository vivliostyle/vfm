# @vivliostyle/rehype-east-asian-line-breaks

rehype plugin that discards the line breaks between East Asian characters, used by [VFM](https://github.com/vivliostyle/vfm) for `lineBreaks: 'east-asian'`.

A browser renders a line break of the HTML source as a space. Japanese and Chinese are written without spaces between words, so a paragraph written on several lines gets a space at each line break. This plugin removes those line breaks from the tree.

```html
<p>日本語の文章を書くときに、
適当に改行を入れながら
English text
を埋め込む。</p>
```

```html
<p>日本語の文章を書くときに、適当に改行を入れながら
English text
を埋め込む。</p>
```

```js
import { eastAsianLineBreaks } from '@vivliostyle/rehype-east-asian-line-breaks';
import rehypeParse from 'rehype-parse';
import rehypeStringify from 'rehype-stringify';
import { unified } from 'unified';

const html = String(
  unified()
    .use(rehypeParse, { fragment: true })
    .use(eastAsianLineBreaks, { lang: 'ja' })
    .use(rehypeStringify)
    .processSync('<p>日本語、\nEnglish</p>'),
);
```

## Exports

- `eastAsianLineBreaks(options)`: rehype plugin.
- `discardEastAsianLineBreaks(tree, options)`: the same on a hast root, changed in place.
- `discardEastAsianLineBreaksInText(text, lang)`: the rule on a string.
- `handlerInlineCode`: `mdast-util-to-hast` handler of `inlineCode` that keeps the line breaks of a code span, where the default handler outputs spaces. Pass it to remark-rehype so that the plugin joins the lines of East Asian text in a code span as well.
- `DEFAULT_IGNORE`: the default of `ignore`, `'pre, listing, plaintext, xmp, textarea'`.
- `EastAsianLineBreaksOptionsSchema`, `EastAsianLineBreaksOptions`: [valibot](https://valibot.dev/) schema of the options and its type.

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `lang` | `string` | - | Language of the text outside every `lang` attribute, as a BCP 47 language tag. For a fragment whose language the tree does not tell; a document tells it with `<html lang>`. |
| `ignore` | `string` | `DEFAULT_IGNORE` | Selector list of the elements whose contents are kept as they are. A value replaces the default. An empty string selects no element. |

## Rule

A line break is discarded together with the spaces and tabs around it when one of these holds.

- Both characters around it are East Asian: their [East Asian Width](https://www.unicode.org/reports/tr11/) is Wide, Fullwidth or Halfwidth. Hangul, the won sign (U+20A9) and emoji do not count.
- The language is Japanese or Chinese (`ja`, `zh`, or a tag that starts with `ja-` or `zh-`), and one of the two characters is East Asian punctuation, a fullwidth tilde (U+FF5E) or an ideographic space (U+3000).
- A zero width space (U+200B) is next to it.

Every other line break is kept as it is. A character that is default ignorable in Unicode, such as a variation selector, is passed over when the characters around a line break are looked for.

This is the segment break transformation of Firefox, which [CSS Text Level 3](https://www.w3.org/TR/css-text-3/#line-break-transform) leaves to the user agent. Firefox looks for the two characters inside one text node. This plugin looks for them through inline elements.

## Elements

The plugin does not read CSS, neither style sheets nor `style` attributes. It takes the `display` and the `white-space` of an element from the [user agent style sheet of HTML](https://html.spec.whatwg.org/multipage/rendering.html), and the language from the nearest `lang` attribute. Select an element that CSS sets to preserve line breaks with `ignore`; `[style*="white-space"]` selects the elements with such a `style` attribute.

| Element | Contents | Characters around a line break outside it |
| --- | --- | --- |
| Elements selected by `ignore` | Kept | Not looked for through it |
| `<script>`, `<style>` | Kept | Not looked for through it |
| Replaced and atomic elements: `<img>`, `<picture>`, `<video>`, `<audio>`, `<canvas>`, `<embed>`, `<iframe>`, `<object>`, `<svg>`, `<math>`, `<br>`, `<input>`, `<select>`, `<meter>`, `<progress>` | Kept | Not looked for through it |
| Block-level elements, `<button>`, `<marquee>`, `<textarea>` | Processed on their own | Not looked for through it |
| `<title>`, whose white space collapses in the [title of the document](https://html.spec.whatwg.org/multipage/dom.html#document.title) | Processed on its own | Not looked for through it |
| Elements that are not rendered (`<rp>`, `<template>`, `<datalist>`, ...), elements with a `hidden` attribute other than `until-found`, `role="doc-noteref"` | Kept | Looked for as if the element were not there |
| `<rt>`, an inline element with `role="doc-footnote"` | Processed on their own | Looked for as if the element were not there |
| Every other element, such as `<strong>`, `<span>`, `<code>` and unknown elements | Processed | Looked for through it |

Attribute values, such as `alt`, are kept as they are.
