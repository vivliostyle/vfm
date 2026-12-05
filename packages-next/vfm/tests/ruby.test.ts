import { expect, test } from 'vitest';
import { stringify } from '../src/index.js';
import { buildHtmlTestingCode, buildProcessorTestingCode } from './utils.js';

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
    `<p><ruby>電<rt>でん</rt>子<rt>し</rt>出<rt>しゅっ</rt>版<rt>ぱん</rt></ruby></p>`,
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
    `<p><ruby>電子出版<rt>でんししゅっぱん</rt></ruby></p>`,
  ),
);

test(
  'mono ruby next to a group ruby and text',
  buildHtmlTestingCode(
    `これは{漢字|かん|じ}と{漢字|かんじ}です`,
    `<p>これは<ruby>漢<rt>かん</rt>字<rt>じ</rt></ruby>と<ruby>漢字<rt>かんじ</rt></ruby>です</p>`,
  ),
);

test('mono ruby in a heading: the title and the id keep the base only', () => {
  expect(stringify(`# {電子出版|でん|し|しゅっ|ぱん}入門`)).toBe(
    `<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <title>電子出版入門</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
  </head>
  <body>
    <section class="level1">
      <h1 id="電子出版入門"><ruby>電<rt>でん</rt>子<rt>し</rt>出<rt>しゅっ</rt>版<rt>ぱん</rt></ruby>入門</h1>
    </section>
  </body>
</html>
`,
  );
});

test(
  'mono ruby in an image label: alt and figcaption keep the base only',
  buildHtmlTestingCode(
    `![{電子|でん|し}書籍](a.png)`,
    `<figure><img src="a.png" alt="電子書籍"><figcaption aria-hidden="true">電子書籍</figcaption></figure>`,
  ),
);

// `alt` is the text of the rendered figcaption, readings included, as with a
// group ruby (`{V|ビ}` gives `Vビ`).
test(
  'mono ruby in a figcaption parsed as inline',
  buildHtmlTestingCode(
    `![{電子|でん|し}書籍](a.png)`,
    `<figure><img src="a.png" alt="電でん子し書籍"><figcaption aria-hidden="true"><ruby>電<rt>でん</rt>子<rt>し</rt></ruby>書籍</figcaption></figure>`,
    { parseFigcaptionAsInline: true },
  ),
);
