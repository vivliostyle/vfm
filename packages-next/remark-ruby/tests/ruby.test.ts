import rehypeStringify from 'rehype-stringify';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { inspectNoColor } from 'unist-util-inspect';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handler as rubyHandler, mdast as ruby } from '../src/ruby.ts';

/**
 * Render Markdown with the ruby plugin and handler to HTML.
 * @param md - Markdown source.
 * @param options - `hardLineBreaks` adds remark-breaks, `gfm` adds remark-gfm.
 * @returns HTML.
 */
const stringify = (
  md: string,
  { hardLineBreaks = false, gfm = false } = {},
): string => {
  let processor = unified().use(remarkParse).use(ruby);
  if (gfm) {
    processor = processor.use(remarkGfm);
  }
  if (hardLineBreaks) {
    processor = processor.use(remarkBreaks);
  }
  return String(
    processor
      .use([
        [
          remarkRehype,
          { allowDangerousHtml: true, handlers: { ruby: rubyHandler } },
        ],
        [rehypeStringify, { allowDangerousHtml: true }],
      ])
      .processSync(md),
  );
};

/**
 * Parse Markdown with the ruby plugin and dump the mdast without positions.
 * @param md - Markdown source.
 * @returns `unist-util-inspect` dump.
 */
const parse = (md: string): string =>
  inspectNoColor(unified().use(remarkParse).use(ruby).parse(md)).replace(
    / \(.+?\)$/gm,
    '',
  );

test('Simple ruby', () => {
  assert.strictEqual(
    stringify('{a|b}'),
    '<p><ruby>a<rp> (</rp><rt>b</rt><rp>)</rp></ruby></p>',
  );
});

test('MDAST node', () => {
  assert.strictEqual(
    parse('x{a|b}y'),
    [
      'root[1]',
      '└─0 paragraph[3]',
      '    ├─0 text "x"',
      '    ├─1 ruby[1]',
      '    │   │ rubyText: "b"',
      '    │   └─0 text "a"',
      '    └─2 text "y"',
    ].join('\n'),
  );
});

test('Enables escape in ruby body', () => {
  assert.strictEqual(
    stringify('{a\\|b|c}'),
    '<p><ruby>a|b<rp> (</rp><rt>c</rt><rp>)</rp></ruby></p>',
  );
});

test('Disables any inline rule in <rt>', () => {
  assert.strictEqual(
    stringify('{a|*b*}'),
    '<p><ruby>a<rp> (</rp><rt>*b*</rt><rp>)</rp></ruby></p>',
  );
});

test('Inline rules in ruby body', () => {
  assert.strictEqual(
    stringify('{*a*|b}'),
    '<p><ruby><em>a</em><rp> (</rp><rt>b</rt><rp>)</rp></ruby></p>',
  );
});

// Braces pair from the inside out, like brackets in CommonMark, so a ruby can
// be the base of another ruby. The remark-parse 8 tokenizer paired the
// outermost `{` first and produced `<ruby>{a<rt>b</rt></ruby>|c}`. Nested
// `<ruby>` is the specified behavior (#320, docs/vfm.md "Nested ruby").
test('Nested ruby', () => {
  assert.strictEqual(
    stringify('{{a|b}|c}'),
    '<p><ruby><ruby>a<rp> (</rp><rt>b</rt><rp>)</rp></ruby><rp> (</rp><rt>c</rt><rp>)</rp></ruby></p>',
  );
});

test('Nested ruby: several rubies and text in the base', () => {
  assert.strictEqual(
    stringify('{{a|b}{c|d}|e}'),
    '<p><ruby><ruby>a<rp> (</rp><rt>b</rt><rp>)</rp></ruby><ruby>c<rp> (</rp><rt>d</rt><rp>)</rp></ruby><rp> (</rp><rt>e</rt><rp>)</rp></ruby></p>',
  );
  assert.strictEqual(
    stringify('{x{a|b}y|c}'),
    '<p><ruby>x<ruby>a<rp> (</rp><rt>b</rt><rp>)</rp></ruby>y<rp> (</rp><rt>c</rt><rp>)</rp></ruby></p>',
  );
});

test('Nested ruby: three levels and inline rules around the inner ruby', () => {
  assert.strictEqual(
    stringify('{{{a|b}|c}|d}'),
    '<p><ruby><ruby><ruby>a<rp> (</rp><rt>b</rt><rp>)</rp></ruby><rp> (</rp><rt>c</rt><rp>)</rp></ruby><rp> (</rp><rt>d</rt><rp>)</rp></ruby></p>',
  );
  assert.strictEqual(
    stringify('{**{a|b}**|c}'),
    '<p><ruby><strong><ruby>a<rp> (</rp><rt>b</rt><rp>)</rp></ruby></strong><rp> (</rp><rt>c</rt><rp>)</rp></ruby></p>',
  );
});

test('Nested ruby: an outer brace pair without a separator stays text', () => {
  assert.strictEqual(
    stringify('{{a|b}}'),
    '<p>{<ruby>a<rp> (</rp><rt>b</rt><rp>)</rp></ruby>}</p>',
  );
  assert.strictEqual(
    stringify('{{a|b}c}'),
    '<p>{<ruby>a<rp> (</rp><rt>b</rt><rp>)</rp></ruby>c}</p>',
  );
});

// The `|` inside the ruby text is a separator of ruby texts since #322; one
// base character and two parts do not match, so the parts are joined.
test('Nested ruby: the ruby text is literal, so it cannot hold a ruby', () => {
  assert.strictEqual(
    stringify('{a|{b|c}}'),
    '<p><ruby>a<rp> (</rp><rt>{bc</rt><rp>)</rp></ruby>}</p>',
  );
});

// DenDenMarkdown "モノルビ風の熟語ルビ" (#322): as many `|` separated ruby texts
// as the base has characters annotate the characters one by one.
test('Mono ruby', () => {
  assert.strictEqual(
    stringify('{電子出版|でん|し|しゅっ|ぱん}'),
    '<p><ruby>電<rp> (</rp><rt>でん</rt><rp>)</rp>子<rp> (</rp><rt>し</rt><rp>)</rp>出<rp> (</rp><rt>しゅっ</rt><rp>)</rp>版<rp> (</rp><rt>ぱん</rt><rp>)</rp></ruby></p>',
  );
  assert.strictEqual(
    stringify('x{ab|c|d}y'),
    '<p>x<ruby>a<rp> (</rp><rt>c</rt><rp>)</rp>b<rp> (</rp><rt>d</rt><rp>)</rp></ruby>y</p>',
  );
});

test('Mono ruby: MDAST node', () => {
  assert.strictEqual(
    parse('{漢字|かん|じ}'),
    [
      'root[1]',
      '└─0 paragraph[1]',
      '    └─0 ruby[1]',
      '        │ rubyText: "かんじ"',
      '        │ rubyTexts: ["かん","じ"]',
      '        └─0 text "漢字"',
    ].join('\n'),
  );
  // A group ruby has no `rubyTexts`, joined or not.
  assert.strictEqual(
    parse('{漢字|か|ん|じ}'),
    [
      'root[1]',
      '└─0 paragraph[1]',
      '    └─0 ruby[1]',
      '        │ rubyText: "かんじ"',
      '        └─0 text "漢字"',
    ].join('\n'),
  );
});

test('Mono ruby: a different number of ruby texts joins them as a group ruby', () => {
  assert.strictEqual(
    stringify('{電子出版|でんし|しゅっぱん}'),
    '<p><ruby>電子出版<rp> (</rp><rt>でんししゅっぱん</rt><rp>)</rp></ruby></p>',
  );
  assert.strictEqual(
    stringify('{a|b|c}'),
    '<p><ruby>a<rp> (</rp><rt>bc</rt><rp>)</rp></ruby></p>',
  );
  assert.strictEqual(
    stringify('{電子|で|ん|し}'),
    '<p><ruby>電子<rp> (</rp><rt>でんし</rt><rp>)</rp></ruby></p>',
  );
});

test('Mono ruby: an empty ruby text leaves its character without a reading', () => {
  assert.strictEqual(
    stringify('{紫陽花|あじ||さい}'),
    '<p><ruby>紫<rp> (</rp><rt>あじ</rt><rp>)</rp>陽<rt></rt>花<rp> (</rp><rt>さい</rt><rp>)</rp></ruby></p>',
  );
});

test('Mono ruby: characters are grapheme clusters', () => {
  // Surrogate pair, kanji with an ideographic variation selector, combining mark.
  assert.strictEqual(
    stringify('{𠮷野|よし|の}'),
    '<p><ruby>𠮷<rp> (</rp><rt>よし</rt><rp>)</rp>野<rp> (</rp><rt>の</rt><rp>)</rp></ruby></p>',
  );
  assert.strictEqual(
    stringify('{葛\u{E0100}飾|かつ|しか}'),
    '<p><ruby>葛\u{E0100}<rp> (</rp><rt>かつ</rt><rp>)</rp>飾<rp> (</rp><rt>しか</rt><rp>)</rp></ruby></p>',
  );
  assert.strictEqual(
    stringify('{e\u0301a|x|y}'),
    '<p><ruby>e\u0301<rp> (</rp><rt>x</rt><rp>)</rp>a<rp> (</rp><rt>y</rt><rp>)</rp></ruby></p>',
  );
});

test('Mono ruby: escaped pipes are characters, not separators', () => {
  // In the base: three characters `a`, `|`, `b`.
  assert.strictEqual(
    stringify('{a\\|b|x|y|z}'),
    '<p><ruby>a<rp> (</rp><rt>x</rt><rp>)</rp>|<rp> (</rp><rt>y</rt><rp>)</rp>b<rp> (</rp><rt>z</rt><rp>)</rp></ruby></p>',
  );
  // In the ruby text.
  assert.strictEqual(
    stringify('{a|b\\|c}'),
    '<p><ruby>a<rp> (</rp><rt>b|c</rt><rp>)</rp></ruby></p>',
  );
  assert.strictEqual(
    stringify('{ab|c\\|d|e}'),
    '<p><ruby>a<rp> (</rp><rt>c|d</rt><rp>)</rp>b<rp> (</rp><rt>e</rt><rp>)</rp></ruby></p>',
  );
  // Any other backslash in the ruby text stays as written.
  assert.strictEqual(
    stringify('{a|b\\*c}'),
    '<p><ruby>a<rp> (</rp><rt>b\\*c</rt><rp>)</rp></ruby></p>',
  );
});

test('Mono ruby: a base with inline rules is a group ruby', () => {
  assert.strictEqual(
    stringify('{*ab*|c|d}'),
    '<p><ruby><em>ab</em><rp> (</rp><rt>cd</rt><rp>)</rp></ruby></p>',
  );
  assert.strictEqual(
    stringify('{a*b*|c|d}'),
    '<p><ruby>a<em>b</em><rp> (</rp><rt>cd</rt><rp>)</rp></ruby></p>',
  );
  assert.strictEqual(
    stringify('{{a|b}c|d|e}'),
    '<p><ruby><ruby>a<rp> (</rp><rt>b</rt><rp>)</rp></ruby>c<rp> (</rp><rt>de</rt><rp>)</rp></ruby></p>',
  );
});

test('Mono ruby: the ruby texts are literal', () => {
  assert.strictEqual(
    stringify('{ab|*c*|d}'),
    '<p><ruby>a<rp> (</rp><rt>*c*</rt><rp>)</rp>b<rp> (</rp><rt>d</rt><rp>)</rp></ruby></p>',
  );
});

test('Mono ruby as the base of a nested ruby', () => {
  assert.strictEqual(
    stringify('{{東京|とう|きょう}|Tokyo}'),
    '<p><ruby><ruby>東<rp> (</rp><rt>とう</rt><rp>)</rp>京<rp> (</rp><rt>きょう</rt><rp>)</rp></ruby><rp> (</rp><rt>Tokyo</rt><rp>)</rp></ruby></p>',
  );
});

test('Ruby with newline', () => {
  assert.strictEqual(
    stringify('{a\nb|c}', { hardLineBreaks: true }),
    '<p>{a<br>\nb|c}</p>',
  );
});

test('Ruby in Markdown link', () => {
  assert.strictEqual(
    stringify('[{a|b}](c)'),
    '<p><a href="c"><ruby>a<rp> (</rp><rt>b</rt><rp>)</rp></ruby></a></p>',
  );
});

test('Ruby with surrounding text in Markdown link', () => {
  assert.strictEqual(
    stringify('[x{a|b}y](c)'),
    '<p><a href="c">x<ruby>a<rp> (</rp><rt>b</rt><rp>)</rp></ruby>y</a></p>',
  );
});

test('Ruby in raw HTML anchor', () => {
  assert.strictEqual(
    stringify('<a href="c">{a|b}</a>'),
    '<p><a href="c"><ruby>a<rp> (</rp><rt>b</rt><rp>)</rp></ruby></a></p>',
  );
});

test('Link in ruby body', () => {
  assert.strictEqual(
    stringify('{[a](b)|c}'),
    '<p><ruby><a href="b">a</a><rp> (</rp><rt>c</rt><rp>)</rp></ruby></p>',
  );
});

test('Multiple rubies in one paragraph', () => {
  assert.strictEqual(
    stringify('{a|b} and {c|d}'),
    '<p><ruby>a<rp> (</rp><rt>b</rt><rp>)</rp></ruby> and <ruby>c<rp> (</rp><rt>d</rt><rp>)</rp></ruby></p>',
  );
});

test('Braces without a separator stay text', () => {
  assert.strictEqual(stringify('{a} and {b}c'), '<p>{a} and {b}c</p>');
});

test('Empty base or empty ruby text stay text', () => {
  assert.strictEqual(stringify('{|b}'), '<p>{|b}</p>');
  assert.strictEqual(stringify('{a|}'), '<p>{a|}</p>');
});

test('Separator without a closing brace on the line stays text', () => {
  assert.strictEqual(stringify('{a|b\nc}'), '<p>{a|b\nc}</p>');
});

test('Ruby text runs to the first closing brace', () => {
  assert.strictEqual(
    stringify('{a|b}c}'),
    '<p><ruby>a<rp> (</rp><rt>b</rt><rp>)</rp></ruby>c}</p>',
  );
});

// `<rp>` holds the parentheses shown where ruby is not supported (#330). An
// empty ruby text of a mono ruby has nothing to put in them.
test('<rp> surrounds every <rt> that has a ruby text', () => {
  assert.strictEqual(
    stringify('{漢字|かんじ}'),
    '<p><ruby>漢字<rp> (</rp><rt>かんじ</rt><rp>)</rp></ruby></p>',
  );
  assert.strictEqual(
    stringify('{漢字|かん|じ}'),
    '<p><ruby>漢<rp> (</rp><rt>かん</rt><rp>)</rp>字<rp> (</rp><rt>じ</rt><rp>)</rp></ruby></p>',
  );
  assert.strictEqual(
    stringify('{漢字||じ}'),
    '<p><ruby>漢<rt></rt>字<rp> (</rp><rt>じ</rt><rp>)</rp></ruby></p>',
  );
});

// The label of an image becomes its `alt` as plain text. The ruby text is
// kept in parentheses, which is the text of the `<ruby>` element (#330).
test('Image label keeps the ruby text in parentheses', () => {
  assert.strictEqual(
    stringify('![{Ruby|るび}](i.png)'),
    '<p><img src="i.png" alt="Ruby (るび)"></p>',
  );
  assert.strictEqual(
    stringify('![図: {*漢*字|かんじ}の例](i.png)'),
    '<p><img src="i.png" alt="図: 漢字 (かんじ)の例"></p>',
  );
  // A mono ruby is not split: the ruby texts are joined.
  assert.strictEqual(
    stringify('![{漢字|かん|じ}](i.png)'),
    '<p><img src="i.png" alt="漢字 (かんじ)"></p>',
  );
  assert.strictEqual(
    stringify('![{{a|b}|c}](i.png)'),
    '<p><img src="i.png" alt="a (b) (c)"></p>',
  );
  // A link in an image label, and an image in a ruby.
  assert.strictEqual(
    stringify('![[{a|b}](u)](i.png)'),
    '<p><img src="i.png" alt="a (b)"></p>',
  );
  assert.strictEqual(
    stringify('{![x](i.png)|y}'),
    '<p><ruby><img src="i.png" alt="x"><rp> (</rp><rt>y</rt><rp>)</rp></ruby></p>',
  );
});

test('Ruby outside an image label gets no extra text', () => {
  assert.strictEqual(
    parse('[{a|b}](u)'),
    [
      'root[1]',
      '└─0 paragraph[1]',
      '    └─0 link[1]',
      '        │ title: null',
      '        │ url: "u"',
      '        └─0 ruby[1]',
      '            │ rubyText: "b"',
      '            └─0 text "a"',
    ].join('\n'),
  );
});

// GFM tables split cells at unescaped `|` before inline syntax runs, and an
// escaped `\|` is base text to the ruby syntax. A ruby therefore cannot be
// written inside a table cell (#44); the cell keeps the text.
test('Ruby inside a GFM table cell is not supported (#44)', () => {
  const md = ['| x |', '| - |', '| {a\\|b} |'].join('\n');
  assert.strictEqual(
    stringify(md, { gfm: true }),
    [
      '<table>',
      '<thead>',
      '<tr>',
      '<th>x</th>',
      '</tr>',
      '</thead>',
      '<tbody>',
      '<tr>',
      '<td>{a|b}</td>',
      '</tr>',
      '</tbody>',
      '</table>',
    ].join('\n'),
  );
});
