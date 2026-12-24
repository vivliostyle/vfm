import { DEFAULT_IGNORE } from '@vivliostyle/rehype-east-asian-line-breaks-next';
import { expect, test } from 'vitest';
import {
  DEFAULT_LINE_BREAKS_IGNORE,
  type StringifyMarkdownOptions,
  stringify,
  VFM,
} from '../src/index.js';

const convert = (md: string, options: StringifyMarkdownOptions = {}) =>
  String(
    VFM({
      partial: true,
      math: false,
      lineBreaks: 'east-asian',
      ...options,
    }).processSync(md),
  );

const ja = { language: 'ja' };

test.each<[string, string, StringifyMarkdownOptions, string]>([
  [
    'between East Asian characters',
    '日本語の文章を書くときに、\n適当に改行を入れながら\n書けるようにしたい。',
    {},
    '<p>日本語の文章を書くときに、適当に改行を入れながら書けるようにしたい。</p>',
  ],
  [
    'punctuation, without a language',
    '日本語のテキストに、\nEnglish textを埋め込む。',
    {},
    '<p>日本語のテキストに、\nEnglish textを埋め込む。</p>',
  ],
  [
    'punctuation, in an element in Japanese',
    '<div lang="ja">\n\n日本語のテキストに、\nEnglish textを埋め込む。\n\n</div>',
    {},
    '<div lang="ja">\n<p>日本語のテキストに、English textを埋め込む。</p>\n</div>',
  ],
  ['CRLF', '日本語\r\n日本語', {}, '<p>日本語日本語</p>'],
  ['character reference', '日本語&#10;日本語', {}, '<p>日本語日本語</p>'],
])('paragraph: %s', (_, md, options, expected) => {
  expect(convert(md, options)).toBe(expected);
});

const joinedTitle = '<title>見出し、Heading</title>';
const joinedParagraph = '<p>日本語、English</p>';
const documentWith = (frontmatter: string) =>
  stringify(
    `---\n${frontmatter}\nvfm:\n  lineBreaks: east-asian\n---\n\n見出し、\nHeading\n===\n\n日本語、\nEnglish`,
  );

test('language: the `language` option', () => {
  const html = stringify('日本語、\nEnglish', {
    lineBreaks: 'east-asian',
    language: 'ja',
  });
  expect(html).toContain('<html lang="ja">');
  expect(html).toContain(joinedParagraph);
});

test('language: `lang` of the frontmatter', () => {
  const html = documentWith('lang: ja');
  expect(html).toContain('<html lang="ja">');
  expect(html).toContain(joinedTitle);
  expect(html).toContain(joinedParagraph);
});

test('language: the `lang` attribute of `html` in the frontmatter', () => {
  const html = documentWith('html:\n  lang: ja');
  expect(html).toContain('<html lang="ja">');
  expect(html).toContain(joinedTitle);
  expect(html).toContain(joinedParagraph);
});

test('language: the `lang` attribute of `body` is that of the content, and not of the title', () => {
  const japaneseBody = documentWith('body:\n  lang: ja');
  expect(japaneseBody).toContain('<body lang="ja">');
  expect(japaneseBody).not.toContain(joinedTitle);
  expect(japaneseBody).toContain(joinedParagraph);

  const englishBody = documentWith('lang: ja\nbody:\n  lang: en');
  expect(englishBody).toContain('<html lang="ja">');
  expect(englishBody).toContain('<body lang="en">');
  expect(englishBody).toContain(joinedTitle);
  expect(englishBody).not.toContain(joinedParagraph);
});

test('language: a fragment has no `<html>`, so the `language` option is not its language', () => {
  expect(convert('日本語、\nEnglish', ja)).toBe('<p>日本語、\nEnglish</p>');
  expect(
    stringify(
      '---\nlang: ja\nvfm:\n  partial: true\n  lineBreaks: east-asian\n---\n\n日本語、\nEnglish',
    ),
  ).toBe('<p>日本語、\nEnglish</p>');
});

test.each<[string, string, string]>([
  [
    'inside strong',
    '**インライン\n要素**',
    '<p><strong>インライン要素</strong></p>',
  ],
  [
    'after strong',
    '**インライン**\n要素',
    '<p><strong>インライン</strong>要素</p>',
  ],
  [
    'before strong',
    '要素\n**インライン**',
    '<p>要素<strong>インライン</strong></p>',
  ],
  [
    'inside a raw inline element',
    '<span>インライン\n要素</span>',
    '<p><span>インライン要素</span></p>',
  ],
  ['link label', '[リンク\nラベル](u)', '<p><a href="u">リンクラベル</a></p>'],
  [
    'code span',
    '`コード\nスパン` `code\nspan`',
    '<p><code>コードスパン</code> <code>code\nspan</code></p>',
  ],
  [
    'after ruby',
    '{漢字|かんじ}\n続き',
    '<p><ruby>漢字<rp> (</rp><rt>かんじ</rt><rp>)</rp></ruby>続き</p>',
  ],
  [
    'around an inline image',
    '文\n![a](i.png)文\n文',
    '<p>文\n<img src="i.png" alt="a">文文</p>',
  ],
  ['hard line break', '日本語  \n日本語', '<p>日本語<br>\n日本語</p>'],
  [
    'setext heading',
    '見出し\n続き\n===',
    '<section class="level1"><h1 id="見出し続き">見出し続き</h1></section>',
  ],
  [
    'block quote',
    '> 引用\n> 続き\nさらに',
    '<blockquote>\n<p>引用続きさらに</p>\n</blockquote>',
  ],
  [
    'list item',
    '- 項目\n  続き\n- 項目',
    '<ul>\n<li>項目続き</li>\n<li>項目</li>\n</ul>',
  ],
  [
    'figcaption, and the alt as it is',
    '![図の\nキャプション](i.png)',
    '<figure><img src="i.png" alt="図の\nキャプション"><figcaption aria-hidden="true">図のキャプション</figcaption></figure>',
  ],
  [
    'fenced code',
    '```\n日本語\n日本語\n```',
    '<pre class="language-text"><code class="language-text">日本語\n日本語</code></pre>',
  ],
])('Markdown: %s', (_, md, expected) => {
  expect(convert(md)).toBe(expected);
});

test('Markdown: around MathML', () => {
  expect(
    convert('数式$x\ny$\n続き', { math: true, mathRenderer: 'mathml' }),
  ).toBe('<p>数式<math><mrow><mi>x</mi><mi>y</mi></mrow></math>\n続き</p>');
});

test.each<[string, string, StringifyMarkdownOptions, string]>([
  ['HTML block', '<p>インライン\n要素</p>', {}, '<p>インライン要素</p>'],
  [
    'inline element that starts an HTML block',
    '<span>\nインライン\n要素\n</span>',
    {},
    '<span>\nインライン要素\n</span>',
  ],
  [
    'indentation around the line break',
    '<p>\n  インデントされた\n  日本語\n</p>',
    {},
    '<p>\n  インデントされた日本語\n</p>',
  ],
  [
    'pre',
    '<pre>\n整形済み\nテキスト\n</pre>',
    {},
    '<pre>整形済み\nテキスト\n</pre>',
  ],
  [
    'script',
    '<script>\n// コメント\n変数 = 1;\n</script>',
    {},
    '<script>\n// コメント\n変数 = 1;\n</script>',
  ],
  [
    '`lang` around Markdown paragraphs, inside another language',
    '<div lang="ja">\n<div lang="en">\n\n日本語、\nEnglish\n\n</div>\n</div>',
    {},
    '<div lang="ja">\n<div lang="en">\n<p>日本語、\nEnglish</p>\n</div>\n</div>',
  ],
  [
    '`lang` around Markdown paragraphs, in Japanese',
    '<div lang="ja">\n\n日本語、\nEnglish\n\n</div>',
    {},
    '<div lang="ja">\n<p>日本語、English</p>\n</div>',
  ],
])('raw HTML: %s', (_, md, options, expected) => {
  expect(convert(md, options)).toBe(expected);
});

test.each(['pandoc', 'dpub', 'gcpm'] as const)(
  'footnote: the call is not a character around the line break: %s',
  (footnote) => {
    const html = convert('本文^[脚注\n続き]\n本文', { footnote });
    expect(html).toContain('脚注続き');
    expect(html).not.toMatch(/\n本文/);
    expect(convert('text^[脚注\n続き]\ntext', { footnote })).toMatch(/\ntext/);
  },
);

test('footnote: reference and definition', () => {
  expect(convert('本文[^1]\n本文\n\n[^1]: 脚注\n    続き')).toBe(
    '<p>本文<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>本文</p><section class="footnotes" role="doc-endnotes"><hr><ol><li id="fn1" role="doc-endnote">脚注続き<a href="#fnref1" class="footnote-back" role="doc-backlink">↩</a></li></ol></section>',
  );
});

const verse =
  '<div class="verse">\n\n古池や\n蛙飛びこむ\n\n</div>\n\n```\n日本語\n日本語\n```';
const code =
  '<pre class="language-text"><code class="language-text">日本語\n日本語</code></pre>';
const joinedCode =
  '<pre class="language-text"><code class="language-text">日本語日本語</code></pre>';

test.each<[string, string | undefined, string]>([
  [
    'default',
    undefined,
    `<div class="verse">\n<p>古池や蛙飛びこむ</p>\n</div>\n${code}`,
  ],
  [
    'the default with a class',
    `${DEFAULT_LINE_BREAKS_IGNORE}, .verse`,
    `<div class="verse">\n<p>古池や\n蛙飛びこむ</p>\n</div>\n${code}`,
  ],
  [
    'a selector replaces the default',
    '.verse',
    `<div class="verse">\n<p>古池や\n蛙飛びこむ</p>\n</div>\n${joinedCode}`,
  ],
  [
    'an empty string selects no element',
    '',
    `<div class="verse">\n<p>古池や蛙飛びこむ</p>\n</div>\n${joinedCode}`,
  ],
])('ignore: %s', (_, ignore, expected) => {
  const lineBreaks =
    ignore === undefined
      ? ({ mode: 'east-asian' } as const)
      : ({ mode: 'east-asian', ignore } as const);
  expect(convert(verse, { lineBreaks })).toBe(expected);
});

test('ignore: the default is the one of rehype-east-asian-line-breaks', () => {
  expect(DEFAULT_LINE_BREAKS_IGNORE).toBe(DEFAULT_IGNORE);
});

test('ignore: MathJax output', () => {
  const md = '数式$\\text{日本\n語}$';
  const options = { math: true, mathRenderer: 'mathjax' } as const;
  expect(convert(md, options)).toBe(
    '<p>数式<span class="math inline" data-math-typeset="true">\\(\\text{日本語}\\)</span></p>',
  );
  expect(
    convert(md, {
      ...options,
      lineBreaks: {
        mode: 'east-asian',
        ignore: `${DEFAULT_LINE_BREAKS_IGNORE}, span.math`,
      },
    }),
  ).toBe(
    '<p>数式<span class="math inline" data-math-typeset="true">\\(\\text{日本\n語}\\)</span></p>',
  );
});

test('ignore: an invalid selector is an error', () => {
  expect(() =>
    convert('本文', { lineBreaks: { mode: 'east-asian', ignore: 'pre,,' } }),
  ).toThrow();
});

test('title: the line break of a heading', () => {
  const md = '見出し\n続き\n===\n\n本文';
  expect(stringify(md, { lineBreaks: 'east-asian' })).toContain(
    '<title>見出し続き</title>',
  );
  expect(stringify(md)).toContain('<title>見出し\n続き</title>');
});

test('title: the punctuation rule takes the language of the document', () => {
  const md = '見出し、\nHeading\n===\n\n本文';
  expect(stringify(md, { lineBreaks: 'east-asian', language: 'ja' })).toContain(
    '<title>見出し、Heading</title>',
  );
  expect(stringify(md, { lineBreaks: 'east-asian' })).toContain(
    '<title>見出し、\nHeading</title>',
  );
});

test.each(['soft', 'hard'] as const)(
  'the other modes keep the text as it is: %s',
  (lineBreaks) => {
    expect(convert('<p>日本語\n日本語</p>', { lineBreaks })).toBe(
      '<p>日本語\n日本語</p>',
    );
    expect(convert('`コード\nスパン`', { lineBreaks })).toBe(
      '<p><code>コード スパン</code></p>',
    );
  },
);
