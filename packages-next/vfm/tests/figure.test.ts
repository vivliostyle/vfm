import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { stripIndent } from 'common-tags';
import type { Root } from 'hast';
import type { Extension as FromMarkdownExtension } from 'mdast-util-from-markdown';
import type { Processor } from 'unified';
import { visit } from 'unist-util-visit';
import {
  readMetadata,
  type StringifyMarkdownOptions,
  VFM,
} from '../src/index.ts';
import { buildHtmlTestingCode, buildProcessorTestingCode } from './utils.ts';

test(
  'simple figure output',
  buildProcessorTestingCode(
    `![caption](./img.png)`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "./img.png"
              alt: "caption"
    `,
    `<figure><img src="./img.png" alt="caption"><figcaption aria-hidden="true">caption</figcaption></figure>`,
  ),
);

test(
  'adjacent HTML comment does not suppress figure and is kept right after the img',
  buildProcessorTestingCode(
    `![caption](./img.png)<!-- comment -->`,
    stripIndent`
    root[1]
    └─0 paragraph[2]
        ├─0 image
        │     title: null
        │     url: "./img.png"
        │     alt: "caption"
        └─1 html "<!-- comment -->"
    `,
    `<figure><img src="./img.png" alt="caption"><!-- comment --><figcaption aria-hidden="true">caption</figcaption></figure>`,
  ),
);

test(
  'multiple comments stay right after the img in order',
  buildProcessorTestingCode(
    `![caption](./img.png)<!-- a --><!-- b -->`,
    stripIndent`
    root[1]
    └─0 paragraph[3]
        ├─0 image
        │     title: null
        │     url: "./img.png"
        │     alt: "caption"
        ├─1 html "<!-- a -->"
        └─2 html "<!-- b -->"
    `,
    `<figure><img src="./img.png" alt="caption"><!-- a --><!-- b --><figcaption aria-hidden="true">caption</figcaption></figure>`,
  ),
);

test(
  'comment stays right after the img with imgFigcaptionOrder: figcaption-img',
  buildProcessorTestingCode(
    `![caption](./img.png)<!-- c -->`,
    stripIndent`
    root[1]
    └─0 paragraph[2]
        ├─0 image
        │     title: null
        │     url: "./img.png"
        │     alt: "caption"
        └─1 html "<!-- c -->"
    `,
    `<figure><figcaption aria-hidden="true">caption</figcaption><img src="./img.png" alt="caption"><!-- c --></figure>`,
    { imgFigcaptionOrder: 'figcaption-img' },
  ),
);

test(
  'two images separated by a comment stay a paragraph',
  buildProcessorTestingCode(
    `![a](./a.png)<!-- c -->![b](./b.png)`,
    stripIndent`
    root[1]
    └─0 paragraph[3]
        ├─0 image
        │     title: null
        │     url: "./a.png"
        │     alt: "a"
        ├─1 html "<!-- c -->"
        └─2 image
              title: null
              url: "./b.png"
              alt: "b"
    `,
    `<p><img src="./a.png" alt="a"><!-- c --><img src="./b.png" alt="b"></p>`,
  ),
);

test(
  'an adjacent inline HTML element keeps it a paragraph',
  buildProcessorTestingCode(
    `![caption](./img.png)<span>x</span>`,
    stripIndent`
    root[1]
    └─0 paragraph[4]
        ├─0 image
        │     title: null
        │     url: "./img.png"
        │     alt: "caption"
        ├─1 html "<span>"
        ├─2 text "x"
        └─3 html "</span>"
    `,
    `<p><img src="./img.png" alt="caption"><span>x</span></p>`,
  ),
);

test(
  'garbage in, garbage out: an orphan close tag is content, not a comment, so the image stays a paragraph',
  buildProcessorTestingCode(
    `![caption](./img.png)</figure>`,
    stripIndent`
    root[1]
    └─0 paragraph[2]
        ├─0 image
        │     title: null
        │     url: "./img.png"
        │     alt: "caption"
        └─1 html "</figure>"
    `,
    `<p><img src="./img.png" alt="caption"></p>`,
  ),
);

test(
  'garbage in, garbage out: a close tag wrapping the image keeps it a paragraph the div closes around',
  buildProcessorTestingCode(
    stripIndent`
    <div>

    ![caption](./img.png)</div>
    `,
    stripIndent`
    root[2]
    ├─0 html "<div>"
    └─1 paragraph[2]
        ├─0 image
        │     title: null
        │     url: "./img.png"
        │     alt: "caption"
        └─1 html "</div>"
    `,
    stripIndent`
    <div>
    <p><img src="./img.png" alt="caption"></p></div><p></p>
    `,
  ),
);

test(
  'whitespace between image and comment is content, so it stays a paragraph',
  buildProcessorTestingCode(
    `![caption](./img.png) <!-- c -->`,
    stripIndent`
    root[1]
    └─0 paragraph[3]
        ├─0 image
        │     title: null
        │     url: "./img.png"
        │     alt: "caption"
        ├─1 text " "
        └─2 html "<!-- c -->"
    `,
    `<p><img src="./img.png" alt="caption"> <!-- c --></p>`,
  ),
);

// TODO(#293): micromark strips trailing whitespace of a paragraph, so a trailing space no longer keeps a lone image a paragraph; decide the intended behavior.
test.skip(
  'bare trailing whitespace (no comment) is content, so it stays a paragraph',
  buildProcessorTestingCode(
    `![caption](./img.png) `,
    stripIndent`
    root[1]
    └─0 paragraph[2]
        ├─0 image
        │     title: null
        │     url: "./img.png"
        │     alt: "caption"
        └─1 text " "
    `,
    `<p><img src="./img.png" alt="caption"> </p>`,
  ),
);

// A line beginning with `<!--` opens a CommonMark raw HTML block (block type
// 2): the whole line, `![](...)` and all, is taken as raw text and never
// parsed, so no figure forms and the line is passed through verbatim. Confirmed
// in the commonmark.js reference implementation and markdown-it.
test(
  'a leading comment makes the whole line a raw HTML block, not a figure',
  buildProcessorTestingCode(
    `<!-- c -->![](./img.png)`,
    `root[1]
└─0 html "<!-- c -->![](./img.png)"`,
    `<!-- c -->![](./img.png)`,
  ),
);

test(
  'image without caption keeps a comment after the img',
  // mdast-util-to-hast 13 emits `alt=""` for an image whose alt is empty
  // (remark 8 omitted the attribute). Keep or strip is decided in #293.
  buildProcessorTestingCode(
    `![](./img.png)<!-- c -->`,
    stripIndent`
    root[1]
    └─0 paragraph[2]
        ├─0 image
        │     title: null
        │     url: "./img.png"
        │     alt: ""
        └─1 html "<!-- c -->"
    `,
    `<figure><img src="./img.png" alt=""><!-- c --><figcaption aria-hidden="true"></figcaption></figure>`,
  ),
);

test(
  'image without caption is a figure with an empty figcaption',
  // mdast-util-to-hast 13 emits `alt=""` for an image whose alt is empty
  // (remark 8 omitted the attribute). Keep or strip is decided in #293.
  buildProcessorTestingCode(
    `![](./img.png)`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "./img.png"
              alt: ""
    `,
    `<figure><img src="./img.png" alt=""><figcaption aria-hidden="true"></figcaption></figure>`,
  ),
);

test(
  'image without caption keeps the empty figcaption aria-hidden even with an explicit alt',
  buildProcessorTestingCode(
    `![](./img.png){alt="alt text"}`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "./img.png"
              alt: ""
              data: {"hProperties":{"alt":"alt text"}}
    `,
    `<figure><img src="./img.png" alt="alt text"><figcaption aria-hidden="true"></figcaption></figure>`,
  ),
);

for (const value of ['paragraph', 'figure', 'figure-with-figcaption']) {
  test(`the removed \`captionlessImagePolicy\` option is ignored: ${value}`, () => {
    // The option is gone from the type, so pass it as a caller without type
    // checking would.
    const options: Record<string, unknown> = {
      partial: true,
      captionlessImagePolicy: value,
    };
    assert.strictEqual(
      String(
        VFM(options as StringifyMarkdownOptions).processSync('![](./img.png)'),
      ),
      `<figure><img src="./img.png" alt=""><figcaption aria-hidden="true"></figcaption></figure>`,
    );
  });
}

test(
  'inline image without caption is not a figure',
  // mdast-util-to-hast 13 emits `alt=""` for an image whose alt is empty
  // (remark 8 omitted the attribute). Keep or strip is decided in #293.
  buildProcessorTestingCode(
    `text ![](./img.png) text`,
    stripIndent`
    root[1]
    └─0 paragraph[3]
        ├─0 text "text "
        ├─1 image
        │     title: null
        │     url: "./img.png"
        │     alt: ""
        └─2 text " text"
    `,
    `<p>text <img src="./img.png" alt=""> text</p>`,
  ),
);

test(
  'image without caption with imgFigcaptionOrder: figcaption-img',
  // mdast-util-to-hast 13 emits `alt=""` for an image whose alt is empty
  // (remark 8 omitted the attribute). Keep or strip is decided in #293.
  buildProcessorTestingCode(
    `![](./img.png)`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "./img.png"
              alt: ""
    `,
    `<figure><figcaption aria-hidden="true"></figcaption><img src="./img.png" alt=""></figure>`,
    {
      imgFigcaptionOrder: 'figcaption-img',
    },
  ),
);

test(
  'image without caption with assignIdToFigcaption moves ID to empty figcaption',
  buildProcessorTestingCode(
    `![](./img.png){#fig1}`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "./img.png"
              alt: ""
    `,
    // mdast-util-to-hast 13 emits `alt=""` for an empty alt (remark 8 omitted it); #293.
    `<figure><img src="./img.png" alt=""><figcaption aria-hidden="true" id="fig1"></figcaption></figure>`,
    {
      assignIdToFigcaption: true,
    },
  ),
);

test(
  'Only single line',
  buildProcessorTestingCode(
    stripIndent`
    ![caption](./img.png)
    
    text ![caption](./img.png)
    `,
    stripIndent`
    root[2]
    ├─0 paragraph[1]
    │   └─0 image
    │         title: null
    │         url: "./img.png"
    │         alt: "caption"
    └─1 paragraph[2]
        ├─0 text "text "
        └─1 image
              title: null
              url: "./img.png"
              alt: "caption"
    `,
    stripIndent`
    <figure><img src="./img.png" alt="caption"><figcaption aria-hidden="true">caption</figcaption></figure>
    <p>text <img src="./img.png" alt="caption"></p>
    `,
  ),
);

test(
  'Attributes',
  buildProcessorTestingCode(
    `![caption](./img.png "title"){id="image" data-sample="sample"}`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: "title"
              url: "./img.png"
              alt: "caption"
              data: {"hProperties":{"id":"image","data-sample":"sample"}}
    `,
    `<figure><img src="./img.png" alt="caption" title="title" id="image" data-sample="sample"><figcaption aria-hidden="true">caption</figcaption></figure>`,
  ),
);

test(
  'imgFigcaptionOrder: figcaption-img',
  buildProcessorTestingCode(
    `![caption](./img.png)`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "./img.png"
              alt: "caption"
    `,
    `<figure><figcaption aria-hidden="true">caption</figcaption><img src="./img.png" alt="caption"></figure>`,
    { imgFigcaptionOrder: 'figcaption-img' },
  ),
);

test(
  'imgFigcaptionOrder should not affect raw HTML figure',
  buildProcessorTestingCode(
    `<figure><img src="./img.png" alt="caption"><figcaption>caption</figcaption></figure>`,
    `root[1]
└─0 html "<figure><img src=\\"./img.png\\" alt=\\"caption\\"><figcaption>caption</figcaption></figure>"`,
    `<figure><img src="./img.png" alt="caption"><figcaption>caption</figcaption></figure>`,
    { imgFigcaptionOrder: 'figcaption-img' },
  ),
);

test(
  'assignIdToFigcaption moves ID from img to figcaption',
  buildProcessorTestingCode(
    `![caption](./img.png){#id}`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "./img.png"
              alt: "caption"
    `,
    `<figure><img src="./img.png" alt="caption"><figcaption aria-hidden="true" id="id">caption</figcaption></figure>`,
    { assignIdToFigcaption: true },
  ),
);

test(
  'assignIdToFigcaption moves ID to figcaption with a comment after the img',
  buildProcessorTestingCode(
    `![caption](./img.png){#id}<!-- c -->`,
    stripIndent`
    root[1]
    └─0 paragraph[2]
        ├─0 image
        │     title: null
        │     url: "./img.png"
        │     alt: "caption"
        │     data: {"hProperties":{"id":"id"}}
        └─1 html "<!-- c -->"
    `,
    `<figure><img src="./img.png" alt="caption"><!-- c --><figcaption aria-hidden="true" id="id">caption</figcaption></figure>`,
    { assignIdToFigcaption: true },
  ),
);

test(
  'assignIdToFigcaption with imgFigcaptionOrder: figcaption-img',
  buildProcessorTestingCode(
    `![caption](./img.png){#id}`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "./img.png"
              alt: "caption"
    `,
    `<figure><figcaption aria-hidden="true" id="id">caption</figcaption><img src="./img.png" alt="caption"></figure>`,
    { assignIdToFigcaption: true, imgFigcaptionOrder: 'figcaption-img' },
  ),
);

test(
  'assignIdToFigcaption: false keeps ID on img (default behavior)',
  buildProcessorTestingCode(
    `![caption](./img.png){#id}`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "./img.png"
              alt: "caption"
    `,
    `<figure><img src="./img.png" alt="caption" id="id"><figcaption aria-hidden="true">caption</figcaption></figure>`,
    { assignIdToFigcaption: false },
  ),
);

test(
  'distinct explicit alt drops figcaption aria-hidden',
  buildProcessorTestingCode(
    `![caption](./img.png){alt="alt text"}`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "./img.png"
              alt: "caption"
              data: {"hProperties":{"alt":"alt text"}}
    `,
    `<figure><img src="./img.png" alt="alt text"><figcaption>caption</figcaption></figure>`,
  ),
);

test(
  'explicit alt equal to the caption keeps aria-hidden (no double read)',
  buildProcessorTestingCode(
    `![caption](./img.png){alt="caption"}`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "./img.png"
              alt: "caption"
              data: {"hProperties":{"alt":"caption"}}
    `,
    `<figure><img src="./img.png" alt="caption"><figcaption aria-hidden="true">caption</figcaption></figure>`,
  ),
);

test(
  'parseFigcaptionAsInline renders math in figcaption and keeps its LaTeX source (x = y) in alt',
  buildProcessorTestingCode(
    `![$x = y$](./img.png)`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "./img.png"
              alt: "x = y"
    `,
    `<figure><img src="./img.png" alt="x = y"><figcaption aria-hidden="true"><math><mrow><mi>x</mi><mo>=</mo><mi>y</mi></mrow></math></figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

// The `<rp>` of a ruby put the reading in parentheses (#330): the accessible
// name of the figcaption is `Ruby (るび)`, where it was `Rubyるび`.
test(
  'parseFigcaptionAsInline renders ruby in figcaption and includes the reading in alt in parentheses',
  buildProcessorTestingCode(
    `![{Ruby|るび}](./img.png)`,
    // micromark decodes the label to plain text for `alt`, and remark-ruby
    // appends the reading in parentheses (remark-parse 8 kept the source
    // `{Ruby|るび}`). The HTML `alt` below is derived from the rendered
    // figcaption instead; both give the same text.
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "./img.png"
              alt: "Ruby (るび)"
    `,
    `<figure><img src="./img.png" alt="Ruby (るび)"><figcaption aria-hidden="true"><ruby>Ruby<rp> (</rp><rt>るび</rt><rp>)</rp></ruby></figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline extracts an rp-bearing ruby reading into alt as 情報(じょうほう)',
  buildHtmlTestingCode(
    '![<ruby>情報<rp>(</rp><rt>じょうほう</rt><rp>)</rp></ruby>](i.png)',
    `<figure><img src="i.png" alt="情報(じょうほう)"><figcaption aria-hidden="true"><ruby>情報<rp>(</rp><rt>じょうほう</rt><rp>)</rp></ruby></figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline handles mixed math and text (vivliostyle/vfm#35)',
  buildProcessorTestingCode(
    `![$t-v(t)$ のグラフ](./img.png)`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "./img.png"
              alt: "t-v(t) のグラフ"
    `,
    `<figure><img src="./img.png" alt="t-v(t) のグラフ"><figcaption aria-hidden="true"><math><mrow><mi>t</mi><mo>−</mo><mi>v</mi><mrow><mo fence="true" form="prefix" stretchy="false">(</mo><mi>t</mi><mo fence="true" form="postfix" stretchy="false">)</mo></mrow></mrow></math> のグラフ</figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline leaves a plain-text caption unchanged',
  buildProcessorTestingCode(
    `![caption](./img.png)`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "./img.png"
              alt: "caption"
    `,
    `<figure><img src="./img.png" alt="caption"><figcaption aria-hidden="true">caption</figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline renders raw HTML in the caption (same path as body HTML)',
  buildProcessorTestingCode(
    `![<span>a</span>](i.png)`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "i.png"
              alt: "<span>a</span>"
    `,
    `<figure><img src="i.png" alt="a"><figcaption aria-hidden="true"><span>a</span></figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'alt leaves out the content of a caption that is hidden from assistive technology',
  buildHtmlTestingCode(
    '![a<span hidden>b</span><span hidden="until-found">c</span><span aria-hidden="true">d</span>e](i.png)',
    `<figure><img src="i.png" alt="ae"><figcaption aria-hidden="true">a<span hidden>b</span><span hidden="until-found">c</span><span aria-hidden="true">d</span>e</figcaption></figure>`,
  ),
);

test(
  'parseFigcaptionAsInline is enabled by default',
  buildHtmlTestingCode(
    '![**Figure** {V|ビ} $x$](./fig1.png)',
    `<figure><img src="./fig1.png" alt="Figure V (ビ) x"><figcaption aria-hidden="true"><strong>Figure</strong> <ruby>V<rp> (</rp><rt>ビ</rt><rp>)</rp></ruby> <math><mi>x</mi></math></figcaption></figure>`,
  ),
);

test(
  'parseFigcaptionAsInline disabled reduces math to its LaTeX source',
  buildProcessorTestingCode(
    `![$x = y$](./img.png)`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "./img.png"
              alt: "x = y"
    `,
    `<figure><img src="./img.png" alt="x = y"><figcaption aria-hidden="true">x = y</figcaption></figure>`,
    { parseFigcaptionAsInline: false },
  ),
);

// With `parseFigcaptionAsInline` off, `alt` and the figcaption are the plain
// text of the label (CommonMark), not its Markdown source as in remark-parse 8.
// Decided in #319.
test(
  'parseFigcaptionAsInline disabled reduces emphasis in the label to its plain text',
  buildProcessorTestingCode(
    `![**bold**](./img.png)`,
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "./img.png"
              alt: "bold"
    `,
    `<figure><img src="./img.png" alt="bold"><figcaption aria-hidden="true">bold</figcaption></figure>`,
    { parseFigcaptionAsInline: false },
  ),
);

test(
  'parseFigcaptionAsInline disabled keeps the ruby reading in parentheses',
  buildHtmlTestingCode(
    `![{Ruby|るび}](./img.png)`,
    `<figure><img src="./img.png" alt="Ruby (るび)"><figcaption aria-hidden="true">Ruby (るび)</figcaption></figure>`,
    { parseFigcaptionAsInline: false },
  ),
);

test(
  'parseFigcaptionAsInline disabled keeps the readings of a nested ruby and of a ruby in emphasis',
  buildHtmlTestingCode(
    `![{{a|b}|c} and **{d|e}**](./img.png)`,
    `<figure><img src="./img.png" alt="a (b) (c) and d (e)"><figcaption aria-hidden="true">a (b) (c) and d (e)</figcaption></figure>`,
    { parseFigcaptionAsInline: false },
  ),
);

test(
  'an image in a paragraph keeps the ruby reading in alt',
  buildHtmlTestingCode(
    `text ![{Ruby|るび}](./img.png) text`,
    `<p>text <img src="./img.png" alt="Ruby (るび)"> text</p>`,
  ),
);

test(
  'parseFigcaptionAsInline disabled drops a footnote reference and emits no endnote',
  buildHtmlTestingCode(
    '![graph[^1]](./img.png)\n\n[^1]: a note\n',
    `<figure><img src="./img.png" alt="graph"><figcaption aria-hidden="true">graph</figcaption></figure>`,
    { parseFigcaptionAsInline: false, footnote: 'pandoc' },
  ),
);

test(
  'parseFigcaptionAsInline disabled keeps only the text of a link',
  buildHtmlTestingCode(
    `![Fig: [text](https://example.com/)](./img.png)`,
    `<figure><img src="./img.png" alt="Fig: text"><figcaption aria-hidden="true">Fig: text</figcaption></figure>`,
    { parseFigcaptionAsInline: false },
  ),
);

test(
  'parseFigcaptionAsInline disabled mixes plain text of the syntaxes with the LaTeX source of math',
  buildHtmlTestingCode(
    '![**Figure** {V|ビ} $x$](./fig1.png)',
    `<figure><img src="./fig1.png" alt="Figure V (ビ) x"><figcaption aria-hidden="true">Figure V (ビ) x</figcaption></figure>`,
    { parseFigcaptionAsInline: false },
  ),
);

test(
  'parseFigcaptionAsInline applies inline attributes inside the caption',
  buildHtmlTestingCode(
    '![**bold**{#x} word](img.png)',
    `<figure><img src="img.png" alt="bold word"><figcaption aria-hidden="true"><strong id="x">bold</strong> word</figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline resolves a caption footnote document-wide, with dedupe',
  buildHtmlTestingCode(
    '![graph[^1]](img.png)\n\ntext[^1]\n\n[^1]: a note\n',
    `<figure><img src="img.png" alt="graph"><figcaption aria-hidden="true">graph<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></figcaption></figure>\n<p>text<a id="fnref1-1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></p>\n<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>a note</aside>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline renders a caption-only footnote and its endnote',
  buildHtmlTestingCode(
    '![graph[^1]](img.png)\n\n[^1]: a note\n',
    [
      `<figure><img src="img.png" alt="graph"><figcaption aria-hidden="true">graph<a href="#fn1" class="footnote-ref" id="fnref1" role="doc-noteref"><sup>1</sup></a></figcaption></figure>`,
      `\n<section id="footnotes" class="footnotes footnotes-end-of-document" role="doc-endnotes">\n<hr>\n<ol>`,
      `\n<li id="fn1"><p>a note<a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p></li>`,
      `\n</ol>\n</section>`,
    ].join(''),
    { parseFigcaptionAsInline: true, footnote: 'pandoc' },
  ),
);

test(
  'parseFigcaptionAsInline dedupes a footnote referenced twice within one caption',
  buildHtmlTestingCode(
    '![a[^1] b[^1]](img.png)\n\n[^1]: a note\n',
    `<figure><img src="img.png" alt="a b"><figcaption aria-hidden="true">a<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a> b<a id="fnref1-1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></figcaption></figure>\n<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>a note</aside>`,
    { parseFigcaptionAsInline: true },
  ),
);

// A label made of footnotes only has an empty plain-text alt, but it still is a
// caption.
test(
  'parseFigcaptionAsInline renders a caption made of a footnote reference only',
  buildHtmlTestingCode(
    '![[^1]](img.png)\n\n[^1]: a note\n',
    `<figure><img src="img.png" alt=""><figcaption aria-hidden="true"><a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></figcaption></figure>\n<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>a note</aside>`,
    { parseFigcaptionAsInline: true },
  ),
);

// The note of the `gcpm` mode is output at the position of the call, and it is
// not part of the name of the image either (#384).
test(
  'parseFigcaptionAsInline keeps the note of the gcpm mode out of the alt',
  buildHtmlTestingCode(
    '![a[^1] b[^1]](img.png)\n\n[^1]: a **note**\n',
    `<figure><img src="img.png" alt="a b"><figcaption aria-hidden="true">a<span class="footnote" id="fn-1" role="doc-footnote">a <strong>note</strong></span> b<a href="#fn-1" class="footnote-duplicated-call" role="doc-noteref"></a></figcaption></figure>`,
    { parseFigcaptionAsInline: true, footnote: 'gcpm' },
  ),
);

test(
  'parseFigcaptionAsInline keeps a footnote nested in other syntax out of the alt',
  buildHtmlTestingCode(
    '![**a[^1]** <sup>2</sup>](img.png)\n\n[^1]: a note\n',
    `<figure><img src="img.png" alt="a 2"><figcaption aria-hidden="true"><strong>a<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></strong> <sup>2</sup></figcaption></figure>\n<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>a note</aside>`,
    { parseFigcaptionAsInline: true },
  ),
);

// The derived alt has no footnote, so an explicit alt that equals the caption
// without its footnote is the duplicate that keeps the figcaption hidden.
test(
  'parseFigcaptionAsInline derives the alt that an explicit alt is compared with',
  buildHtmlTestingCode(
    '![graph[^1]](img.png)\n\n![graph[^1]](img.png){alt="graph"}\n\n[^1]: a note\n',
    `<figure><img src="img.png" alt="graph"><figcaption aria-hidden="true">graph<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></figcaption></figure>\n<figure><img src="img.png" alt="graph"><figcaption aria-hidden="true">graph<a id="fnref1-1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></figcaption></figure>\n<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>a note</aside>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline keeps a footnote out of the alt derived for a raw HTML figure',
  buildHtmlTestingCode(
    '<figure><img src="img.png"><figcaption>\n\ncap[^1]\n\n</figcaption></figure>\n\n[^1]: a note\n',
    `<figure><img src="img.png" alt="\ncap\n"><figcaption>\n<p>cap<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></p>\n</figcaption></figure>\n<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>a note</aside>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline gives an image with an empty label an empty figcaption',
  buildHtmlTestingCode(
    '![](img.png)',
    `<figure><img src="img.png" alt=""><figcaption aria-hidden="true"></figcaption></figure>`,
    {
      parseFigcaptionAsInline: true,
    },
  ),
);

test(
  'parseFigcaptionAsInline keeps an explicit alt of an image without a caption',
  buildHtmlTestingCode(
    '![](img.png){alt="alt text"}',
    `<figure><img src="img.png" alt="alt text"><figcaption aria-hidden="true"></figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

for (const [name, markdown, expected] of [
  [
    'that differs from the caption',
    '![**caption**](img.png){alt="alt text"}',
    `<figure><img src="img.png" alt="alt text"><figcaption><strong>caption</strong></figcaption></figure>`,
  ],
  [
    'that equals the plain text of the caption',
    '![**caption**](img.png){alt="caption"}',
    `<figure><img src="img.png" alt="caption"><figcaption aria-hidden="true"><strong>caption</strong></figcaption></figure>`,
  ],
  [
    'that is empty',
    '![**caption**](img.png){alt=""}',
    `<figure><img src="img.png" alt=""><figcaption><strong>caption</strong></figcaption></figure>`,
  ],
  [
    'that equals the caption without its footnote',
    '![graph[^1]](img.png){alt="graph"}\n\n[^1]: a note\n',
    `<figure><img src="img.png" alt="graph"><figcaption aria-hidden="true">graph<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></figcaption></figure>\n<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>a note</aside>`,
  ],
  [
    'of an image without a URL',
    '![caption](){alt="alt text"}',
    `<figure><img src="" alt="alt text"><figcaption>caption</figcaption></figure>`,
  ],
  [
    'next to a caption made of a footnote only',
    '![[^1]](img.png){alt="alt text"}\n\n[^1]: a note\n',
    `<figure><img src="img.png" alt="alt text"><figcaption><a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></figcaption></figure>\n<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>a note</aside>`,
  ],
  [
    'of a raw HTML figure',
    '<figure><img src="img.png" alt="alt text"><figcaption>caption</figcaption></figure>',
    `<figure><img src="img.png" alt="alt text"><figcaption>caption</figcaption></figure>`,
  ],
] as const) {
  test(`parseFigcaptionAsInline keeps an explicit alt ${name}`, () =>
    buildHtmlTestingCode(markdown, expected, {
      parseFigcaptionAsInline: true,
    })());
}

test(
  'parseFigcaptionAsInline derives the alt of a raw HTML figure whose image has none',
  buildHtmlTestingCode(
    '<figure><img src="img.png"><figcaption>a <b>caption</b></figcaption></figure>',
    `<figure><img src="img.png" alt="a caption"><figcaption>a <b>caption</b></figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline keeps the label as alt when the rendered caption is empty',
  buildHtmlTestingCode(
    '![</span>](img.png)',
    `<figure><img src="img.png" alt="</span>"><figcaption aria-hidden="true"></figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline closes a tag left open in the caption at the end of the caption',
  buildHtmlTestingCode(
    '![a <b>b](img.png)\n\ntext',
    `<figure><img src="img.png" alt="a b"><figcaption aria-hidden="true">a <b>b</b></figcaption></figure>\n<p>text</p>`,
    { parseFigcaptionAsInline: true },
  ),
);

test('parseFigcaptionAsInline gives preHast plugins the alt derived from the caption', () => {
  const alts: unknown[] = [];
  /**
   * Record the `alt` of images and empty every figcaption.
   * @returns Transformer.
   */
  const emptyCaptions = () => (tree: Root) => {
    visit(tree, 'element', (element) => {
      if (element.tagName === 'img') alts.push(element.properties.alt);
      if (element.tagName === 'figcaption') element.children = [];
    });
  };

  buildHtmlTestingCode(
    '![<b>a</b>](img.png)',
    `<figure><img src="img.png" alt="a"><figcaption aria-hidden="true"></figcaption></figure>`,
    { parseFigcaptionAsInline: true, plugins: { preHast: [emptyCaptions] } },
  )();
  assert.deepStrictEqual(alts, ['a']);
});

test(
  'parseFigcaptionAsInline keeps the alt of a raw HTML figure with an empty figcaption',
  buildHtmlTestingCode(
    '<figure><img src="img.png" alt="alt text"><figcaption></figcaption></figure>',
    `<figure><img src="img.png" alt="alt text"><figcaption></figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline disabled gives a footnote-only label an empty figcaption',
  buildHtmlTestingCode(
    '![[^1]](img.png)\n\n[^1]: a note\n',
    `<figure><img src="img.png" alt=""><figcaption aria-hidden="true"></figcaption></figure>\n`,
    { parseFigcaptionAsInline: false },
  ),
);

test(
  'parseFigcaptionAsInline honors imgFigcaptionOrder: figcaption-img',
  buildHtmlTestingCode(
    '![**bold**](img.png)',
    `<figure><figcaption aria-hidden="true"><strong>bold</strong></figcaption><img src="img.png" alt="bold"></figure>`,
    { parseFigcaptionAsInline: true, imgFigcaptionOrder: 'figcaption-img' },
  ),
);

test(
  'parseFigcaptionAsInline moves the image id to the figcaption (assignIdToFigcaption)',
  buildHtmlTestingCode(
    '![**bold**](img.png){#x}',
    `<figure><img src="img.png" alt="bold"><figcaption aria-hidden="true" id="x"><strong>bold</strong></figcaption></figure>`,
    { parseFigcaptionAsInline: true, assignIdToFigcaption: true },
  ),
);

test('parseFigcaptionAsInline can be disabled via YAML frontmatter (vfm:)', () => {
  const input = stripIndent`
    ---
    vfm:
      partial: true
      parseFigcaptionAsInline: false
    ---
    ![**bold**](img.png)
  `;
  assert.strictEqual(
    String(VFM({}, readMetadata(input)).processSync(input)),
    `<figure><img src="img.png" alt="bold"><figcaption aria-hidden="true">bold</figcaption></figure>`,
  );
});

for (const [marker, label] of [
  ['#', '# **x**'],
  ['1.', '1. **x**'],
  ['-', '- **x**'],
] as const) {
  test(`parseFigcaptionAsInline keeps a leading block marker ${marker} literal and renders the inline markup after it`, () =>
    buildHtmlTestingCode(
      `![${label}](img.png)`,
      `<figure><img src="img.png" alt="${marker} x"><figcaption aria-hidden="true">${marker} <strong>x</strong></figcaption></figure>`,
      { parseFigcaptionAsInline: true },
    )());
}

test(
  'parseFigcaptionAsInline excludes aria-hidden caption content from alt',
  buildHtmlTestingCode(
    '![a**b**{aria-hidden=true}c](img.png)',
    `<figure><img src="img.png" alt="ac"><figcaption aria-hidden="true">a<strong aria-hidden="true">b</strong>c</figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline uses a nested image’s own alt in the figure alt',
  buildHtmlTestingCode(
    '![before ![inner alt](inner.png) after](outer.png)',
    `<figure><img src="outer.png" alt="before inner alt after"><figcaption aria-hidden="true">before <img src="inner.png" alt="inner alt"> after</figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

test('parseFigcaptionAsInline reaches alt parity between a raw-HTML and a Markdown nested image', () => {
  /**
   * Render partial HTML with `parseFigcaptionAsInline` on.
   * @param md - Markdown source.
   * @returns HTML.
   */
  const process = (md: string) =>
    String(
      VFM({
        partial: true,
        parseFigcaptionAsInline: true,
      }).processSync(md),
    );
  /**
   * Read the `alt` of the outer image.
   * @param html - Rendered HTML.
   * @returns `alt`, or `undefined`.
   */
  const altOf = (html: string) =>
    /<img src="outer\.png" alt="([^"]*)"/.exec(html)?.[1];

  const raw = process('![x <img alt=y src=inner.png> z](outer.png)');
  assert.strictEqual(
    raw,
    `<figure><img src="outer.png" alt="x y z"><figcaption aria-hidden="true">x <img alt="y" src="inner.png"> z</figcaption></figure>`,
  );
  assert.strictEqual(
    altOf(raw),
    altOf(process('![x ![y](inner.png) z](outer.png)')),
  );
});

test(
  'parseFigcaptionAsInline derives alt from a caption whose only text-bearing node is a raw-HTML image',
  buildHtmlTestingCode(
    '![*<img alt=y src=inner.png>*](outer.png)',
    `<figure><img src="outer.png" alt="y"><figcaption aria-hidden="true"><em><img alt="y" src="inner.png"></em></figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline keeps escaped markup and character references literal',
  buildProcessorTestingCode(
    '![a &amp; \\*b\\*](i.png)',
    stripIndent`
    root[1]
    └─0 paragraph[1]
        └─0 image
              title: null
              url: "i.png"
              alt: "a & *b*"
    `,
    `<figure><img src="i.png" alt="a &#x26; *b*"><figcaption aria-hidden="true">a &#x26; *b*</figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline locates the label end past code spans and escaped brackets',
  buildHtmlTestingCode(
    '![`a]b` \\] [x] *c*](i.png "t")',
    `<figure><img src="i.png" alt="a]b ] [x] c" title="t"><figcaption aria-hidden="true"><code>a]b</code> ] [x] <em>c</em></figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

const multilineCaption =
  '<figure><img src="i.png" alt="line one\ntwo end"><figcaption aria-hidden="true">line <strong>one\ntwo</strong> end</figcaption></figure>';

for (const [name, markdown, expected] of [
  ['a paragraph', '![line **one\ntwo** end](i.png)', multilineCaption],
  [
    'a blockquote',
    '> ![line **one\n> two** end](i.png)',
    `<blockquote>\n${multilineCaption}\n</blockquote>`,
  ],
  [
    'a nested blockquote',
    '> > ![line **one\n> > two** end](i.png)',
    `<blockquote>\n<blockquote>\n${multilineCaption}\n</blockquote>\n</blockquote>`,
  ],
  [
    'a list item in a blockquote',
    '> - ![line **one\n>   two** end](i.png)',
    `<blockquote>\n<ul>\n<li>\n${multilineCaption}\n</li>\n</ul>\n</blockquote>`,
  ],
] as const) {
  test(`parseFigcaptionAsInline renders every line of a caption in ${name}`, () =>
    buildHtmlTestingCode(markdown, expected, {
      parseFigcaptionAsInline: true,
    })());
}

test(
  'parseFigcaptionAsInline applies the VFM syntaxes on a continuation line in a blockquote',
  buildHtmlTestingCode(
    '> ![a\n> {Ruby|るび} $x$ **b**{#y}[^1]](i.png)\n\n[^1]: a note\n',
    `<blockquote>\n<figure><img src="i.png" alt="a\nRuby (るび) x b"><figcaption aria-hidden="true">a\n<ruby>Ruby<rp> (</rp><rt>るび</rt><rp>)</rp></ruby> <math><mi>x</mi></math> <strong id="y">b</strong><a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></figcaption></figure>\n</blockquote>\n<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>a note</aside>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline ends the caption where the image label ends, past a bracket in math',
  buildHtmlTestingCode(
    '![$a]b$ *c*](i.png)',
    `<figure><img src="i.png" alt="a]b c"><figcaption aria-hidden="true"><math><mrow><mi>a</mi><mo form="postfix" stretchy="false">]</mo><mi>b</mi></mrow></math> <em>c</em></figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline renders a caption that is a single raw HTML tag',
  buildHtmlTestingCode(
    '![<img alt=y src=inner.png>](outer.png)',
    `<figure><img src="outer.png" alt="y"><figcaption aria-hidden="true"><img alt="y" src="inner.png"></figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline resolves a link reference next to a footnote definition',
  buildHtmlTestingCode(
    '![[docs][d]](i.png)\n\n[^1]: a note\n\n[d]: https://example.com',
    `<figure><img src="i.png" alt="docs"><figcaption aria-hidden="true"><a href="https://example.com">docs</a></figcaption></figure>\n`,
    { parseFigcaptionAsInline: true },
  ),
);

for (const parseFigcaptionAsInline of [true, false] as const) {
  describe(`white space in the image label with parseFigcaptionAsInline: ${parseFigcaptionAsInline}`, () => {
    test(
      'stays at both ends of the caption',
      buildHtmlTestingCode(
        '![ a ](i.png)',
        `<figure><img src="i.png" alt=" a "><figcaption aria-hidden="true"> a </figcaption></figure>`,
        { parseFigcaptionAsInline },
      ),
    );

    test(
      'stays when the label holds nothing else',
      buildHtmlTestingCode(
        '![  ](i.png)',
        `<figure><img src="i.png" alt="  "><figcaption aria-hidden="true">  </figcaption></figure>`,
        { parseFigcaptionAsInline },
      ),
    );
  });
}

test(
  'parseFigcaptionAsInline keeps the plain-text alt of an image inside a paragraph',
  buildHtmlTestingCode(
    'text ![{Ruby|るび} $x$[^1]](i.png) text\n\n[^1]: note\n',
    `<p>text <img src="i.png" alt="Ruby (るび) x"> text</p>\n`,
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline gives each image its own caption',
  buildHtmlTestingCode(
    '![*a*](a.png)\n\n![](b.png)\n\n![**c**](c.png)',
    [
      `<figure><img src="a.png" alt="a"><figcaption aria-hidden="true"><em>a</em></figcaption></figure>`,
      `<figure><img src="b.png" alt=""><figcaption aria-hidden="true"></figcaption></figure>`,
      `<figure><img src="c.png" alt="c"><figcaption aria-hidden="true"><strong>c</strong></figcaption></figure>`,
    ].join('\n'),
    { parseFigcaptionAsInline: true },
  ),
);

test(
  'parseFigcaptionAsInline resolves a link reference in the caption',
  buildHtmlTestingCode(
    '![see [docs][d]](i.png)\n\n[d]: https://example.com',
    `<figure><img src="i.png" alt="see docs"><figcaption aria-hidden="true">see <a href="https://example.com">docs</a></figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);

test('parseFigcaptionAsInline works on a processor copied from one that was used', () => {
  const input = '![**a** b](img.png)';
  const expected = `<figure><img src="img.png" alt="a b"><figcaption aria-hidden="true"><strong>a</strong> b</figcaption></figure>`;
  const processor = VFM({ partial: true, parseFigcaptionAsInline: true });

  assert.strictEqual(String(processor.processSync(input)), expected);
  assert.strictEqual(String(processor().processSync(input)), expected);
});

test('parseFigcaptionAsInline keeps the caption when a transform of a syntax extension returns a new tree', () => {
  /**
   * Register a syntax extension whose transform returns a copy of the tree.
   */
  function copyTree(this: Processor): void {
    const data = this.data() as {
      fromMarkdownExtensions?: FromMarkdownExtension[] | undefined;
    };
    (data.fromMarkdownExtensions ??= []).push({
      transforms: [(tree) => structuredClone(tree)],
    });
  }

  buildHtmlTestingCode(
    '![**a** b](img.png)',
    `<figure><img src="img.png" alt="a b"><figcaption aria-hidden="true"><strong>a</strong> b</figcaption></figure>`,
    { parseFigcaptionAsInline: true, plugins: { preMdast: [copyTree] } },
  )();
});
