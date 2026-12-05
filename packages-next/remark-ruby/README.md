# @vivliostyle/remark-ruby

remark plugin for the ruby annotation syntax `{base|ruby}` and `{base|ruby|ruby}` used by [VFM](https://github.com/vivliostyle/vfm).

```markdown
{漢字|かんじ}
```

```html
<ruby>漢字<rt>かんじ</rt></ruby>
```

```markdown
{漢字|かん|じ}
```

```html
<ruby>漢<rt>かん</rt>字<rt>じ</rt></ruby>
```

## Exports

- `mdast`: remark plugin. Registers the micromark syntax extension and the `mdast-util-from-markdown` extension on the processor.
- `handler`: `mdast-util-to-hast` handler for the `ruby` node (`<ruby>base<rt>ruby</rt></ruby>`, or one `<rt>` after each character of the base for a mono ruby).
- `rubySyntax()`, `rubyFromMarkdown()`: the two extensions, for use without remark.
- `Ruby`: the mdast node. `{ type: 'ruby', rubyText: string, rubyTexts?: string[], children: PhrasingContent[] }`, registered in `PhrasingContentMap`. `rubyText` is the whole ruby text without separators. `rubyTexts` is set for a mono ruby only and holds one ruby text for each character of the base.

## Syntax

- `{` starts a ruby, `|` separates the base from the ruby text, `}` ends it.
- The base is parsed as inline Markdown (`{*a*|b}`, `{[a](b)|c}`). The ruby text is literal; `{a|*b*}` renders `*b*` as is.
- An escaped pipe `\|` in the base is a pipe character, not the separator.
- Base and ruby text must both be non-empty, and the whole ruby must be on one line. Otherwise the characters stay text.
- Braces pair from the inside out, so a ruby can be the base of another ruby: `{{a|b}|c}` is `<ruby><ruby>a<rt>b</rt></ruby><rt>c</rt></ruby>`.
- The ruby text runs to the first `}`.

### Mono ruby

The DenDenMarkdown "モノルビ風の熟語ルビ" syntax ([#322](https://github.com/vivliostyle/vfm/issues/322)).

- An unescaped `|` in the ruby text separates ruby texts. `\|` is a pipe character; any other backslash stays as written.
- When the base is plain text and the number of ruby texts equals the number of its characters, each character is followed by its own `<rt>`: `{ab|c|d}` is `<ruby>a<rt>c</rt>b<rt>d</rt></ruby>`.
- Otherwise the ruby texts are joined and annotate the whole base: `{a|b|c}` is `<ruby>a<rt>bc</rt></ruby>`, and so is any base with inline Markdown (`{*ab*|c|d}`).
- A character is a grapheme cluster (`Intl.Segmenter`), so a kanji with a variation selector or a letter with combining marks is one character.
- A ruby text can be empty: `{abc|x||z}` gives `b` an empty `<rt>`.

### Tables

GFM tables split cells at unescaped `|` before inline syntax runs, and an escaped `\|` is base text to this plugin, so a ruby cannot be written inside a table cell. See [#44](https://github.com/vivliostyle/vfm/issues/44).
