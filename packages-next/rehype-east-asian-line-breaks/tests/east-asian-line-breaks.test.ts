import { fromHtml } from 'hast-util-from-html';
import { toHtml } from 'hast-util-to-html';
import { toHast } from 'mdast-util-to-hast';
import * as v from 'valibot';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DEFAULT_IGNORE,
  discardEastAsianLineBreaks,
  discardEastAsianLineBreaksInText,
  eastAsianLineBreaks,
  type EastAsianLineBreaksOptions,
  EastAsianLineBreaksOptionsSchema,
  handlerInlineCode,
} from '../src/index.ts';

const transform = (html: string, options?: EastAsianLineBreaksOptions) => {
  const tree = fromHtml(html, { fragment: true });
  eastAsianLineBreaks(options)(tree);
  return toHtml(tree);
};

const ja = { lang: 'ja' };

for (const [name, text, options, expected] of [
  [
    'between East Asian characters',
    '日本語の文章を書くときに、\n適当に改行を入れながら\n書けるようにしたい。',
    {},
    '日本語の文章を書くときに、適当に改行を入れながら書けるようにしたい。',
  ],
  ['halfwidth characters', 'ｶﾀｶﾅ\nｶﾀｶﾅ', {}, 'ｶﾀｶﾅｶﾀｶﾅ'],
  ['East Asian and Latin characters', '日本語\nEnglish', ja, '日本語\nEnglish'],
  [
    'Latin characters',
    'First sentence.\nSecond sentence.',
    ja,
    'First sentence.\nSecond sentence.',
  ],
  ['Hangul', '한국어\n한국어', { lang: 'ko' }, '한국어\n한국어'],
  ['won sign', '₩\n日本語', {}, '₩\n日本語'],
  ['emoji', '日本語😀\n日本語', ja, '日本語😀\n日本語'],
  [
    'punctuation before, without a language',
    '日本語のテキストに、\nEnglish textを埋め込む。',
    {},
    '日本語のテキストに、\nEnglish textを埋め込む。',
  ],
  [
    'punctuation before, in Japanese',
    '日本語のテキストに、\nEnglish textを埋め込む。',
    ja,
    '日本語のテキストに、English textを埋め込む。',
  ],
  [
    'punctuation after, in Japanese',
    '日本語のテキストにEnglish text\n（英語のテキスト）\nを埋め込む。',
    ja,
    '日本語のテキストにEnglish text（英語のテキスト）を埋め込む。',
  ],
  ['fullwidth tilde, in Japanese', '10\n～\n20', ja, '10～20'],
  [
    'ideographic space before, in Japanese',
    '日本語のテキスト！　\nEnglish textを埋め込む。',
    ja,
    '日本語のテキスト！　English textを埋め込む。',
  ],
  [
    'punctuation before, in Chinese with a subtag',
    '中文，\nEnglish',
    { lang: 'zh-Hant' },
    '中文，English',
  ],
  [
    'punctuation before, in English',
    '日本語、\nEnglish',
    { lang: 'en' },
    '日本語、\nEnglish',
  ],
  [
    'a language that only starts with `ja`',
    '日本語、\nEnglish',
    { lang: 'jam' },
    '日本語、\nEnglish',
  ],
  [
    'zero width space before',
    'English\u200B\nEnglish',
    {},
    'English\u200BEnglish',
  ],
  [
    'zero width space after',
    'English\n\u200BEnglish',
    {},
    'English\u200BEnglish',
  ],
  [
    'zero width space before, with no other character before',
    '\u200B\nEnglish',
    {},
    '\u200BEnglish',
  ],
  [
    'zero width space after, with no other character after',
    'English\n\u200B',
    {},
    'English\u200B',
  ],
  ['zero width space alone', '\u200B\n', {}, '\u200B'],
  [
    'variation selector before the line break',
    '葛\u{E0100}\n飾',
    {},
    '葛\u{E0100}飾',
  ],
  ['CRLF', '日本語\r\n日本語', {}, '日本語日本語'],
  ['lone CR', '日本語\r日本語', {}, '日本語日本語'],
  [
    'spaces and tabs around the line break',
    '日本語 \t\n\t 日本語',
    {},
    '日本語日本語',
  ],
  ['consecutive line breaks', '日本語\n\n日本語', {}, '日本語日本語'],
  ['spaces without a line break', '日本語 日本語', {}, '日本語 日本語'],
  ['line breaks at the start and the end', '\n日本語\n', {}, '\n日本語\n'],
] satisfies [string, string, EastAsianLineBreaksOptions, string][]) {
  test(`rule: ${name}`, () => {
    assert.strictEqual(
      transform(`<p>${text}</p>`, options),
      `<p>${expected}</p>`,
    );
    assert.strictEqual(
      discardEastAsianLineBreaksInText(text, options.lang),
      expected,
    );
  });
}

for (const [name, html, expected] of [
  [
    'inside an inline element',
    '<p><strong>インライン\n要素</strong></p>',
    '<p><strong>インライン要素</strong></p>',
  ],
  [
    'after an inline element',
    '<p><strong>インライン</strong>\n要素</p>',
    '<p><strong>インライン</strong>要素</p>',
  ],
  [
    'before an inline element',
    '<p>要素\n<strong>インライン</strong></p>',
    '<p>要素<strong>インライン</strong></p>',
  ],
  [
    'between inline elements',
    '<p><em>一</em>\n<em>二</em></p>',
    '<p><em>一</em><em>二</em></p>',
  ],
  [
    'white space that spans two text nodes',
    '<p><em>一 </em>\n二</p>',
    '<p><em>一</em>二</p>',
  ],
  [
    'unknown element',
    '<p><x-y>一\n二</x-y>\n三</p>',
    '<p><x-y>一二</x-y>三</p>',
  ],
  [
    'comment',
    '<p>日本語<!-- c -->\n日本語</p>',
    '<p>日本語<!-- c -->日本語</p>',
  ],
  [
    'inline element that is not in a block',
    '<span>\nインライン\n要素\n</span>',
    '<span>\nインライン要素\n</span>',
  ],
  [
    'between blocks',
    '<ul>\n<li>項目</li>\n<li>項目</li>\n</ul>',
    '<ul>\n<li>項目</li>\n<li>項目</li>\n</ul>',
  ],
  [
    'block in an inline element',
    '<span>一\n<div>二\n三</div>\n四</span>',
    '<span>一\n<div>二三</div>\n四</span>',
  ],
  [
    'table cell',
    '<table><tbody><tr>\n<td>セル\n内容</td>\n<td>セル</td>\n</tr></tbody></table>',
    '<table><tbody><tr>\n<td>セル内容</td>\n<td>セル</td>\n</tr></tbody></table>',
  ],
  ['br', '<p>日本語<br>\n日本語</p>', '<p>日本語<br>\n日本語</p>'],
  [
    'image',
    '<p>文\n<img src="i.png" alt="a">文\n文</p>',
    '<p>文\n<img src="i.png" alt="a">文文</p>',
  ],
  [
    'MathML',
    '<p>数式<math><mi>x</mi></math>\n続き</p>',
    '<p>数式<math><mi>x</mi></math>\n続き</p>',
  ],
  [
    'hidden element',
    '<p>日本語<span hidden>隠し</span>\n日本語</p>',
    '<p>日本語<span hidden>隠し</span>日本語</p>',
  ],
  [
    'element hidden until found',
    '<p>日本語<span hidden="until-found">English</span>\n日本語</p>',
    '<p>日本語<span hidden="until-found">English</span>\n日本語</p>',
  ],
  [
    'button',
    '<p>前<button>ボタン\nラベル</button>\n後</p>',
    '<p>前<button>ボタンラベル</button>\n後</p>',
  ],
  [
    'ruby text and ruby base',
    '<p><ruby>漢<rt>かん\nじ</rt>\n字<rt>じ</rt></ruby></p>',
    '<p><ruby>漢<rt>かんじ</rt>字<rt>じ</rt></ruby></p>',
  ],
  [
    'ruby parentheses',
    '<p><ruby>漢字<rp> (</rp><rt>かんじ</rt><rp>)</rp></ruby>\n続き</p>',
    '<p><ruby>漢字<rp> (</rp><rt>かんじ</rt><rp>)</rp></ruby>続き</p>',
  ],
  [
    'footnote call',
    '<p>本文<a role="doc-noteref" href="#fn1"><sup>1</sup></a>\n本文</p>',
    '<p>本文<a role="doc-noteref" href="#fn1"><sup>1</sup></a>本文</p>',
  ],
  [
    'inline footnote',
    '<p>本文<span role="doc-footnote">note\n注</span>\n本文</p>',
    '<p>本文<span role="doc-footnote">note\n注</span>本文</p>',
  ],
  [
    'block footnote',
    '<p>本文</p><aside role="doc-footnote">脚注\n続き</aside>',
    '<p>本文</p><aside role="doc-footnote">脚注続き</aside>',
  ],
  ['nobr', '<nobr>日本語\n日本語</nobr>', '<nobr>日本語日本語</nobr>'],
  [
    'select',
    '<select>\n<option>選択\n肢</option>\n</select>',
    '<select>\n<option>選択\n肢</option>\n</select>',
  ],
  ['title', '<title>題名\n続き</title>', '<title>題名続き</title>'],
  ['pre', '<pre>整形済み\nテキスト\n</pre>', '<pre>整形済み\nテキスト\n</pre>'],
  [
    'listing',
    '<listing>整形済み\nテキスト\n</listing>',
    '<listing>整形済み\nテキスト\n</listing>',
  ],
  [
    'textarea',
    '<textarea>日本語\n日本語</textarea>',
    '<textarea>日本語\n日本語</textarea>',
  ],
  [
    'script',
    '<script>\n// コメント\n変数 = 1;\n</script>',
    '<script>\n// コメント\n変数 = 1;\n</script>',
  ],
  [
    'style',
    '<style>\n/* 日本語 */\n日本語 { color: red }\n</style>',
    '<style>\n/* 日本語 */\n日本語 { color: red }\n</style>',
  ],
  [
    'style attribute, which is not read',
    '<p style="white-space: pre-line">日本語\n日本語</p>',
    '<p style="white-space: pre-line">日本語日本語</p>',
  ],
] satisfies [string, string, string][]) {
  test(`element: ${name}`, () => {
    assert.strictEqual(transform(html), expected);
  });
}

for (const [name, html, options, expected] of [
  [
    'an element in another language does not take the punctuation rule',
    '<div lang="en"><p>日本語、\nEnglish</p></div>',
    ja,
    '<div lang="en"><p>日本語、\nEnglish</p></div>',
  ],
  [
    'the rule of two East Asian characters does not depend on the language',
    '<div lang="en"><p>日本語\n日本語</p></div>',
    ja,
    '<div lang="en"><p>日本語日本語</p></div>',
  ],
  [
    'an element in Japanese takes the punctuation rule',
    '<div lang="ja"><p>日本語、\nEnglish</p></div>',
    {},
    '<div lang="ja"><p>日本語、English</p></div>',
  ],
  [
    'an empty `lang` is an unknown language',
    '<div lang=""><p>日本語、\nEnglish</p></div>',
    ja,
    '<div lang=""><p>日本語、\nEnglish</p></div>',
  ],
  [
    'the language is that of the line break',
    '<p>English<span lang="ja">、\n</span>English</p>',
    {},
    '<p>English<span lang="ja">、</span>English</p>',
  ],
  [
    'the language of an inline element ends with it',
    '<p>English<span lang="ja">、</span>\nEnglish</p>',
    {},
    '<p>English<span lang="ja">、</span>\nEnglish</p>',
  ],
] satisfies [string, string, EastAsianLineBreaksOptions, string][]) {
  test(`language: ${name}`, () => {
    assert.strictEqual(transform(html, options), expected);
  });
}

const verse =
  '<div class="verse"><p>古池や\n蛙飛びこむ</p></div><pre>日本語\n日本語</pre>';

for (const [name, ignore, expected] of [
  [
    'default',
    undefined,
    '<div class="verse"><p>古池や蛙飛びこむ</p></div><pre>日本語\n日本語</pre>',
  ],
  [
    'the default with a class',
    `${DEFAULT_IGNORE}, .verse`,
    '<div class="verse"><p>古池や\n蛙飛びこむ</p></div><pre>日本語\n日本語</pre>',
  ],
  [
    'a selector with a combinator',
    `${DEFAULT_IGNORE}, .verse p`,
    '<div class="verse"><p>古池や\n蛙飛びこむ</p></div><pre>日本語\n日本語</pre>',
  ],
  [
    'a selector replaces the default',
    '.verse',
    '<div class="verse"><p>古池や\n蛙飛びこむ</p></div><pre>日本語日本語</pre>',
  ],
  [
    'an empty string selects no element',
    '',
    '<div class="verse"><p>古池や蛙飛びこむ</p></div><pre>日本語日本語</pre>',
  ],
] satisfies [string, string | undefined, string][]) {
  test(`ignore: ${name}`, () => {
    assert.strictEqual(
      transform(verse, ignore === undefined ? {} : { ignore }),
      expected,
    );
  });
}

test('ignore: an ignored inline element is not a character', () => {
  assert.strictEqual(
    transform('<p>一<span class="x">二\n三</span>\n四</p>', { ignore: '.x' }),
    '<p>一<span class="x">二\n三</span>\n四</p>',
  );
});

test('ignore: an attribute selector selects a style attribute', () => {
  const html =
    '<p style="white-space: pre-line">日本語\n日本語</p><p>日本語\n日本語</p>';
  assert.strictEqual(
    transform(html, { ignore: `${DEFAULT_IGNORE}, [style*="white-space"]` }),
    '<p style="white-space: pre-line">日本語\n日本語</p><p>日本語日本語</p>',
  );
});

test('ignore: the default is the elements that preserve line breaks', () => {
  assert.strictEqual(DEFAULT_IGNORE, 'pre, listing, plaintext, xmp, textarea');
});

test('ignore: script and style are kept with any selector', () => {
  const html =
    '<script>\n// コメント\n変数 = 1;\n</script><style>\n/* 日本語 */\n日本語 {}\n</style>';
  assert.strictEqual(transform(html, { ignore: '' }), html);
});

test('ignore: an invalid selector is an error', () => {
  assert.throws(() => transform('<p>本文</p>', { ignore: 'pre,,' }));
});

const transformDocument = (html: string) => {
  const tree = fromHtml(html);
  eastAsianLineBreaks()(tree);
  return toHtml(tree);
};

test('document: the language of `<html>` is that of the title and the content', () => {
  assert.strictEqual(
    transformDocument(
      '<!doctype html><html lang="ja"><head><title>見出し、\nHeading</title></head><body><p>日本語、\nEnglish</p></body></html>',
    ),
    '<!doctype html><html lang="ja"><head><title>見出し、Heading</title></head><body><p>日本語、English</p></body></html>',
  );
});

test('document: the language of `<body>` is that of the content alone', () => {
  assert.strictEqual(
    transformDocument(
      '<!doctype html><html lang="ja"><head><title>見出し、\nHeading</title></head><body lang="en"><p>日本語、\nEnglish</p></body></html>',
    ),
    '<!doctype html><html lang="ja"><head><title>見出し、Heading</title></head><body lang="en"><p>日本語、\nEnglish</p></body></html>',
  );
});

test('document: the other contents of `<head>` are kept', () => {
  const html =
    '<!doctype html><html><head>\n<meta charset="utf-8">\n<script>\n// コメント\n変数 = 1;\n</script>\n<style>\n日本語\n日本語 {}\n</style>\n</head><body></body></html>';
  assert.strictEqual(transformDocument(html), html);
});

test('document: a selector of `ignore` can select `<body>`', () => {
  const tree = fromHtml(
    '<!doctype html><html><head><title>題名\n続き</title></head><body class="verse"><p>日本語\n日本語</p></body></html>',
  );
  eastAsianLineBreaks({ ignore: 'body.verse' })(tree);
  assert.strictEqual(
    toHtml(tree),
    '<!doctype html><html><head><title>題名続き</title></head><body class="verse"><p>日本語\n日本語</p></body></html>',
  );
});

test('the tree is changed in place', () => {
  const tree = fromHtml('<p>日本語\n日本語</p>', { fragment: true });
  assert.strictEqual(discardEastAsianLineBreaks(tree), undefined);
  assert.strictEqual(toHtml(tree), '<p>日本語日本語</p>');
});

test('options schema', () => {
  assert.strictEqual(
    v.safeParse(EastAsianLineBreaksOptionsSchema, { lang: 'ja', ignore: 'pre' })
      .success,
    true,
  );
  assert.strictEqual(
    v.safeParse(EastAsianLineBreaksOptionsSchema, {}).success,
    true,
  );
  assert.strictEqual(
    v.safeParse(EastAsianLineBreaksOptionsSchema, { ignore: ['pre'] }).success,
    false,
  );
});

test('handlerInlineCode keeps the line breaks of a code span', () => {
  const paragraph = {
    type: 'paragraph' as const,
    children: [{ type: 'inlineCode' as const, value: 'コード\nスパン' }],
  };
  const withHandler = toHast(paragraph, {
    handlers: { inlineCode: handlerInlineCode },
  });
  assert.strictEqual(toHtml(withHandler), '<p><code>コード\nスパン</code></p>');
  assert.strictEqual(
    toHtml(toHast(paragraph)),
    '<p><code>コード スパン</code></p>',
  );

  eastAsianLineBreaks()(withHandler);
  assert.strictEqual(toHtml(withHandler), '<p><code>コードスパン</code></p>');
});
