# packages-next

Next-generation VFM packages built on remark 13+ / unified 11. See [#275](https://github.com/vivliostyle/vfm/issues/275) for the migration plan and [CONTRIBUTING.md](../CONTRIBUTING.md) for the development rules during the co-existence period.

- Every package here is `"private": true` and carries the `-next` suffix in its name. Nothing in this directory is published.
- When the migration is complete, `packages/` becomes `packages-old/` and this directory becomes `packages/`.

## Status

Phase 2 ([#281](https://github.com/vivliostyle/vfm/issues/281)) is done: the next tree builds and tests on unified 11, remark-parse 11, remark-gfm 4, mdast-util-to-hast 13, hastscript 9 and the current hast / unist utilities. Phase 3 ([#285](https://github.com/vivliostyle/vfm/issues/285)) re-implemented the VFM syntaxes as micromark extensions and is done: ruby (`remark-ruby`, [#286](https://github.com/vivliostyle/vfm/issues/286)), math (`math`, [#287](https://github.com/vivliostyle/vfm/issues/287)), attributes (`remark-attribute`, [#288](https://github.com/vivliostyle/vfm/issues/288)), inline footnotes (`remark-footnote-inline`, [#289](https://github.com/vivliostyle/vfm/issues/289)), `[[toc]]` shortcodes ([#290](https://github.com/vivliostyle/vfm/issues/290); removed later in [#331](https://github.com/vivliostyle/vfm/issues/331), see below), the remark-frontmatter 5 / remark-breaks 4 update with the `readMetadata` processor ([#291](https://github.com/vivliostyle/vfm/issues/291)) and the figcaption re-parse of `parseFigcaptionAsInline`, which now reads the caption from the Markdown source instead of `Image.alt` ([#292](https://github.com/vivliostyle/vfm/issues/292)). The one remaining `test.skip` carries a `TODO(#293)`.

Known output differences to decide on in Phase 4 ([#293](https://github.com/vivliostyle/vfm/issues/293)): an image with an empty alt now renders `alt=""` (mdast-util-to-hast 13), and a trailing space after a lone image no longer keeps it a paragraph (micromark strips it).

Image `alt` and the default figcaption ([#319](https://github.com/vivliostyle/vfm/issues/319), decided: keep the next behavior): `Image.alt` is the decoded plain text of the label as in CommonMark, where remark-parse 8 kept the Markdown source. With `parseFigcaptionAsInline` off, `![**bold**](i.png)` gives `alt="bold"` and the figcaption `bold`; `![{Ruby|るび}](i.png)` gives `Ruby (るび)` (the reading in parentheses, see #330 below; it was `Ruby` until then), `![graph[^1]](i.png)` and `![graph^[note]](i.png)` give `graph` (`remark-footnote-inline` drops a note inside an image label so that its text does not leak into `alt`) and `![Fig: [text](url)](i.png)` gives `Fig: text`. Math is the exception and stays: `exitMath` in `math-mdast.ts` puts `$...$` back as literal text inside an image label, because the plain text of a formula without its delimiters is not readable. With `parseFigcaptionAsInline` on, the figcaption is re-parsed from the Markdown source and `alt` is derived from the rendered figcaption, so both generations agree. The rule and the comparison with the current tree are under "Text of alt and figcaption" in [docs/vfm.md](../docs/vfm.md).

Nested ruby ([#320](https://github.com/vivliostyle/vfm/issues/320), decided: keep the next behavior): `{{a|b}|c}` is a ruby whose base is a ruby, `<ruby><ruby>a<rt>b</rt></ruby><rt>c</rt></ruby>`, where the remark-parse 8 tokenizer gave the broken `<ruby>{a<rt>b</rt></ruby>|c}`. The rule and the comparison with the current tree are under "Nested ruby" in [docs/vfm.md](../docs/vfm.md).

Mono ruby ([#322](https://github.com/vivliostyle/vfm/issues/322), new in the next tree): `|` inside the ruby text separates ruby texts, as in DenDenMarkdown. `{電子出版|でん|し|しゅっ|ぱん}` is `<ruby>電<rt>でん</rt>子<rt>し</rt>出<rt>しゅっ</rt>版<rt>ぱん</rt></ruby>` when the base is plain text with as many characters (grapheme clusters) as there are ruby texts; otherwise the ruby texts are joined into one `<rt>`. Two outputs differ from the current tree, which kept the ruby text as written: `{a|b|c}` gives `<rt>bc</rt>` instead of `<rt>b|c</rt>`, and `{a|b\|c}` gives `<rt>b|c</rt>` instead of `<rt>b\|c</rt>`. The rule and the comparison with the current tree are under "Mono ruby" in [docs/vfm.md](../docs/vfm.md).

Ruby parentheses ([#330](https://github.com/vivliostyle/vfm/issues/330), decided: always output `<rp>` and keep the reading in `alt`): every `<rt>` is between two `<rp>`, a space with `(` and `)`, so `{Ruby|るび}` is `<ruby>Ruby<rp> (</rp><rt>るび</rt><rp>)</rp></ruby>` where the current tree gives `<ruby>Ruby<rt>るび</rt></ruby>`. The parentheses are fixed ASCII characters, since the base is not necessarily CJK text, and there is no option. A mono ruby has a pair for each `<rt>`, except for an empty ruby text. The ruby paragraphs above leave `<rp>` out of their HTML. In an image label `remark-ruby` appends the reading in the same parentheses, so `![{Ruby|るび}](i.png)` is `alt="Ruby (るび)"` with `parseFigcaptionAsInline` off, and on as well, where `alt` comes from the rendered figcaption (it was `Rubyるび`). A mono ruby is `漢字 (かんじ)` when off and `漢 (かん)字 (じ)` when on. The rule and the comparison with the current tree are under "Ruby parentheses" and "Text of alt and figcaption" in [docs/vfm.md](../docs/vfm.md).

CJK text next to emphasis ([#318](https://github.com/vivliostyle/vfm/issues/318), [#193](https://github.com/vivliostyle/vfm/issues/193)): micromark applies the CommonMark flanking rules strictly, so `**構文木（AST）**に変換` would stay literal. `remark-cjk-friendly` and `remark-cjk-friendly-gfm-strikethrough` sit right after remark-gfm in the mdast slots (`RemarkCjkFriendlyPlugin`, `RemarkCjkFriendlyGfmStrikethroughPlugin`) and keep `*` / `**` / `~~` working next to CJK characters. What still differs from the current tree is listed under "Emphasis and CJK" in [docs/vfm.md](../docs/vfm.md): intraword `_` / `__` (`それは、__「強調」__である。`) and punctuation inside the delimiters in non-CJK text stay literal, as in CommonMark.

Customizer functions ([#329](https://github.com/vivliostyle/vfm/issues/329), decided: unify on the curried form): every API that takes a customizer function receives what the plugin layer supplies in an outer function and the per-item input in the function it returns. `ElementFactory` of `vfm-internal-utils` (the footnote factories `DpubCallFactory`, `DpubBodyFactory`, `GcpmBodyFactory`, `GcpmDuplicatedCallFactory` and `TableCellFactory` of VFM) is `({ h }) => (properties, children) => element`, where it was `(h, properties, children) => element`. `match` of a VFM `replace` rule is `({ h }) => (result) => node`, where it was `(result, h) => node`; this differs from the current VFM. `TableCellHook` of `mdast-to-hast-table-cell` already had this form, `({ state }) => (cell) => elements`. A function in the former form throws a `TypeError` when it returns something other than a function.

Single tilde strikethrough ([#324](https://github.com/vivliostyle/vfm/issues/324), decided: keep the next behavior): remark-gfm 4 and `remark-cjk-friendly-gfm-strikethrough` run with their default `singleTilde: true`, so `a ~b~ c` is `a <del>b</del> c` as in the GFM specification and on GitHub, where remark-parse 8 recognized `~~` only. Two range tildes in one paragraph pair up (`3~5 個、または 7~9 個`); escape them or use another character. The rule and the comparison with the current tree are under "Strikethrough" in [docs/vfm.md](../docs/vfm.md).

`[[toc]]` shortcode ([#331](https://github.com/vivliostyle/vfm/issues/331), [#207](https://github.com/vivliostyle/vfm/issues/207), decided: remove): the next tree has no shortcode syntax. `[[toc]]` is `<p>[[toc]]</p>` where the current tree gives an empty `<div></div>`, and `[[foo]]` is `<p>[[foo]]</p>` where the current tree drops the line. The `toc` plugin, the `shortcode` node, the `RemarkTocPlugin` slot of `editPlugins` and the type of that name are gone. `vfm.toc` of the frontmatter is not affected. The comparison with the current tree is under "Shortcode" in [docs/vfm.md](../docs/vfm.md).

Intended fixes that come with the new dependencies: with `hardLineBreaks`, remark-breaks 4 keeps the full-width space ([#186](https://github.com/vivliostyle/vfm/issues/186)) and the no-break space ([#110](https://github.com/vivliostyle/vfm/issues/110)) that follow a line break.

## Tests

`packages-next/vfm/tests` keeps the test files of `packages/vfm/tests` one to one (plus `toc.test.ts`, `syntaxes.test.ts`, `cjk-emphasis.test.ts`, `strikethrough.test.ts` and `ruby.test.ts`). `defs.test.ts`, which inspected the remark-parse 8 `Parser.prototype`, is replaced by `syntaxes.test.ts`, which checks that the default processor turns every VFM syntax into its mdast node.

`buildProcessorTestingCode` in `tests/utils.ts` still compares the MDAST dump (`unist-util-inspect`, without position and `data`) next to the HTML. The dump is kept on purpose: it shows where micromark shapes the tree differently from remark-parse 8 (node order, `break` from remark-breaks appearing only after the transformers, decoded `alt`, ...). When a change to the parser moves the expected dump on purpose, regenerate it instead of editing it by hand:

```bash
pnpm --filter ./packages-next/vfm build
pnpm --filter ./packages-next/vfm mdast -- --options '{"math":true}' '$x = y$'
# MDAST and HTML of a file, with the test helper defaults (partial, disableFormatHtml)
cat input.md | pnpm --filter ./packages-next/vfm mdast -- --html
```

Run every next test with:

```bash
pnpm --filter './packages-next/**' test
```
