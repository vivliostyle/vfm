import { DEFAULT_IGNORE } from '@vivliostyle/rehype-east-asian-line-breaks-next';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DEFAULT_LINE_BREAKS_IGNORE,
  type StringifyMarkdownOptions,
  stringify,
  VFM,
} from '../src/index.ts';

const convert = (md: string, options: StringifyMarkdownOptions = {}) =>
  String(
    VFM({
      partial: true,
      lineBreaks: 'east-asian',
      ...options,
    }).processSync(md),
  );

const ja = { language: 'ja' };

for (const [name, md, options, expected] of [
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
] satisfies [string, string, StringifyMarkdownOptions, string][]) {
  test(`paragraph: ${name}`, () => {
    assert.strictEqual(convert(md, options), expected);
  });
}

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
  assert.ok(html.includes('<html lang="ja">'));
  assert.ok(html.includes(joinedParagraph));
});

test('language: `lang` of the frontmatter', () => {
  const html = documentWith('lang: ja');
  assert.ok(html.includes('<html lang="ja">'));
  assert.ok(html.includes(joinedTitle));
  assert.ok(html.includes(joinedParagraph));
});

test('language: the `lang` attribute of `html` in the frontmatter', () => {
  const html = documentWith('html:\n  lang: ja');
  assert.ok(html.includes('<html lang="ja">'));
  assert.ok(html.includes(joinedTitle));
  assert.ok(html.includes(joinedParagraph));
});

test('language: the `lang` attribute of `body` is that of the content, and not of the title', () => {
  const japaneseBody = documentWith('body:\n  lang: ja');
  assert.ok(japaneseBody.includes('<body lang="ja">'));
  assert.ok(!japaneseBody.includes(joinedTitle));
  assert.ok(japaneseBody.includes(joinedParagraph));

  const englishBody = documentWith('lang: ja\nbody:\n  lang: en');
  assert.ok(englishBody.includes('<html lang="ja">'));
  assert.ok(englishBody.includes('<body lang="en">'));
  assert.ok(englishBody.includes(joinedTitle));
  assert.ok(!englishBody.includes(joinedParagraph));
});

test('language: a fragment has no `<html>`, so the `language` option is not its language', () => {
  assert.strictEqual(
    convert('日本語、\nEnglish', ja),
    '<p>日本語、\nEnglish</p>',
  );
  assert.strictEqual(
    stringify(
      '---\nlang: ja\nvfm:\n  partial: true\n  lineBreaks: east-asian\n---\n\n日本語、\nEnglish',
    ),
    '<p>日本語、\nEnglish</p>',
  );
});

for (const [name, md, expected] of [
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
] satisfies [string, string, string][]) {
  test(`Markdown: ${name}`, () => {
    assert.strictEqual(convert(md), expected);
  });
}

test('Markdown: around MathML', () => {
  assert.strictEqual(
    convert('数式$x\ny$\n続き'),
    '<p>数式<math><mrow><mi>x</mi><mi>y</mi></mrow></math>\n続き</p>',
  );
});

for (const [name, md, options, expected] of [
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
] satisfies [string, string, StringifyMarkdownOptions, string][]) {
  test(`raw HTML: ${name}`, () => {
    assert.strictEqual(convert(md, options), expected);
  });
}

for (const footnote of ['pandoc', 'dpub', 'gcpm'] as const) {
  test(`footnote: the call is not a character around the line break: ${footnote}`, () => {
    const html = convert('本文[^1]\n本文\n\n[^1]: 脚注\n    続き', {
      footnote,
    });
    assert.ok(html.includes('脚注続き'));
    assert.doesNotMatch(html, /\n本文/);
    assert.match(
      convert('text[^1]\ntext\n\n[^1]: 脚注\n    続き', { footnote }),
      /\ntext/,
    );
  });
}

test('footnote: reference and definition', () => {
  assert.strictEqual(
    convert('本文[^1]\n本文\n\n[^1]: 脚注\n    続き'),
    '<p>本文<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>本文</p>\n<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>脚注続き</aside>',
  );
});

const verse =
  '<div class="verse">\n\n古池や\n蛙飛びこむ\n\n</div>\n\n```\n日本語\n日本語\n```';
const code =
  '<pre class="language-text"><code class="language-text">日本語\n日本語</code></pre>';
const joinedCode =
  '<pre class="language-text"><code class="language-text">日本語日本語</code></pre>';

for (const [name, ignore, expected] of [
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
] satisfies [string, string | undefined, string][]) {
  test(`ignore: ${name}`, () => {
    const lineBreaks =
      ignore === undefined
        ? ({ mode: 'east-asian' } as const)
        : ({ mode: 'east-asian', ignore } as const);
    assert.strictEqual(convert(verse, { lineBreaks }), expected);
  });
}

test('ignore: the default is the one of rehype-east-asian-line-breaks', () => {
  assert.strictEqual(DEFAULT_LINE_BREAKS_IGNORE, DEFAULT_IGNORE);
});

test('ignore: an invalid selector is an error', () => {
  assert.throws(() =>
    convert('本文', { lineBreaks: { mode: 'east-asian', ignore: 'pre,,' } }),
  );
});

test('title: the line break of a heading', () => {
  const md = '見出し\n続き\n===\n\n本文';
  assert.ok(stringify(md).includes('<title>見出し続き</title>'));
  assert.ok(
    stringify(md, { lineBreaks: 'soft' }).includes(
      '<title>見出し\n続き</title>',
    ),
  );
});

test('title: the punctuation rule takes the language of the document', () => {
  const md = '見出し、\nHeading\n===\n\n本文';
  assert.ok(
    stringify(md, { lineBreaks: 'east-asian', language: 'ja' }).includes(
      '<title>見出し、Heading</title>',
    ),
  );
  assert.ok(
    stringify(md, { lineBreaks: 'east-asian' }).includes(
      '<title>見出し、\nHeading</title>',
    ),
  );
});

for (const lineBreaks of ['soft', 'hard'] as const) {
  test(`the other modes keep the text as it is: ${lineBreaks}`, () => {
    assert.strictEqual(
      convert('<p>日本語\n日本語</p>', { lineBreaks }),
      '<p>日本語\n日本語</p>',
    );
    assert.strictEqual(
      convert('`コード\nスパン`', { lineBreaks }),
      '<p><code>コード スパン</code></p>',
    );
  });
}
