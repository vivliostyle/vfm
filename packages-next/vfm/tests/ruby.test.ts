import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stringify } from '../src/index.ts';
import { buildHtmlTestingCode, buildProcessorTestingCode } from './utils.ts';

// Ruby texts separated by `|`, the DenDenMarkdown "モノルビ風の熟語ルビ" (#322).
// The syntax itself is tested in packages-next/remark-ruby; these tests cover
// how it comes out of the VFM processor.

test(
  'mono ruby',
  buildProcessorTestingCode(
    `{電子出版|でん|し|しゅっ|ぱん}`,
    `
root[1]
└─0 paragraph[1]
    └─0 ruby[1]
        │ rubyText: "でんししゅっぱん"
        │ rubyTexts: ["でん","し","しゅっ","ぱん"]
        └─0 text "電子出版"
`,
    `<p><ruby>電<rp> (</rp><rt>でん</rt><rp>)</rp>子<rp> (</rp><rt>し</rt><rp>)</rp>出<rp> (</rp><rt>しゅっ</rt><rp>)</rp>版<rp> (</rp><rt>ぱん</rt><rp>)</rp></ruby></p>`,
  ),
);

test(
  'a different number of ruby texts is a group ruby',
  buildProcessorTestingCode(
    `{電子出版|でんし|しゅっぱん}`,
    `
root[1]
└─0 paragraph[1]
    └─0 ruby[1]
        │ rubyText: "でんししゅっぱん"
        └─0 text "電子出版"
`,
    `<p><ruby>電子出版<rp> (</rp><rt>でんししゅっぱん</rt><rp>)</rp></ruby></p>`,
  ),
);

test(
  'mono ruby next to a group ruby and text',
  buildHtmlTestingCode(
    `これは{漢字|かん|じ}と{漢字|かんじ}です`,
    `<p>これは<ruby>漢<rp> (</rp><rt>かん</rt><rp>)</rp>字<rp> (</rp><rt>じ</rt><rp>)</rp></ruby>と<ruby>漢字<rp> (</rp><rt>かんじ</rt><rp>)</rp></ruby>です</p>`,
  ),
);

test('mono ruby in a heading: the title and the id keep the base only', () => {
  assert.strictEqual(
    stringify(`# {電子出版|でん|し|しゅっ|ぱん}入門`),
    `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>電子出版入門</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body>
<section class="level1"><h1 id="電子出版入門"><ruby>電<rp> (</rp><rt>でん</rt><rp>)</rp>子<rp> (</rp><rt>し</rt><rp>)</rp>出<rp> (</rp><rt>しゅっ</rt><rp>)</rp>版<rp> (</rp><rt>ぱん</rt><rp>)</rp></ruby>入門</h1></section>
</body>
</html>
`,
  );
});

test(
  'mono ruby in a figcaption kept as plain text: alt and figcaption keep the readings joined in parentheses',
  buildHtmlTestingCode(
    `![{電子|でん|し}書籍](a.png)`,
    `<figure><img src="a.png" alt="電子 (でんし)書籍"><figcaption aria-hidden="true">電子 (でんし)書籍</figcaption></figure>`,
    { parseFigcaptionAsInline: false },
  ),
);

// `alt` is the text of the rendered figcaption with its `<rp>`, so each
// character is followed by its reading in parentheses.
test(
  'mono ruby in a figcaption parsed as inline',
  buildHtmlTestingCode(
    `![{電子|でん|し}書籍](a.png)`,
    `<figure><img src="a.png" alt="電 (でん)子 (し)書籍"><figcaption aria-hidden="true"><ruby>電<rp> (</rp><rt>でん</rt><rp>)</rp>子<rp> (</rp><rt>し</rt><rp>)</rp></ruby>書籍</figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);
