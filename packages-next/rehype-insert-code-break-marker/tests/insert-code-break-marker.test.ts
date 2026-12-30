import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromHtml } from 'hast-util-from-html';
import { toHtml } from 'hast-util-to-html';
import { h } from 'hastscript';
import * as v from 'valibot';
import {
  insertCodeBreakMarker,
  type InsertCodeBreakMarkerOptions,
  InsertCodeBreakMarkerOptionsSchema,
} from '../src/index.ts';

const transform = (html: string, options?: InsertCodeBreakMarkerOptions) => {
  const tree = fromHtml(html, { fragment: true });
  insertCodeBreakMarker(options)(tree);
  return toHtml(tree);
};

const marker = '<span class="code-break-marker"></span>';

for (const [name, content] of [
  ['narrow characters', 'abcd'],
  ['wide characters', 'あい'],
] as const) {
  test(`inserts no break marker when a line fits in the row: ${name}`, () => {
    const html = `<pre><code>${content}</code></pre>`;
    assert.strictEqual(transform(html, { breakAt: 4, markSize: 0 }), html);
  });
}

for (const [name, content, breakAt, marked] of [
  [
    'narrow characters over the width',
    'abcdefghi',
    4,
    `abcd${marker}efgh${marker}i`,
  ],
  [
    'wide characters over the width',
    'あいうえお',
    4,
    `あい${marker}うえ${marker}お`,
  ],
  ['fullwidth characters', 'ＡＢＣ', 4, `ＡＢ${marker}Ｃ`],
  ['halfwidth characters', 'ｱｲｳｴｵ', 4, `ｱｲｳｴ${marker}ｵ`],
  [
    'halfwidth characters with voiced sound marks',
    'ｶﾞｷﾞｸﾞ',
    4,
    `ｶﾞｷﾞ${marker}ｸﾞ`,
  ],
  [
    'a wide character that does not fit in the rest of a row',
    'あああ',
    3,
    `あ${marker}あ${marker}あ`,
  ],
  ['narrow and wide characters', 'aあaあ', 4, `aあa${marker}あ`],
  [
    'combining characters',
    'e\u0301'.repeat(5),
    4,
    `${'e\u0301'.repeat(4)}${marker}e\u0301`,
  ],
  [
    'each line',
    'ab\nabcde\n\nあいう\n',
    4,
    `ab\nabcd${marker}e\n\nあい${marker}う\n`,
  ],
  ['a character wider than the width', 'ああ', 1, `あ${marker}あ`],
  [
    'characters across several elements',
    '<span class="x">ab</span>cd<span class="y">ef</span>',
    4,
    `<span class="x">ab</span>cd<span class="y">${marker}ef</span>`,
  ],
  [
    'characters across nested elements',
    '<span class="x">abc<span class="y">def</span>g</span>',
    4,
    `<span class="x">abc<span class="y">d${marker}ef</span>g</span>`,
  ],
  [
    'multiple lines inside one element',
    '<span class="x">abcde\nabcde</span>',
    4,
    `<span class="x">abcd${marker}e\nabcd${marker}e</span>`,
  ],
  [
    'lines in separate elements',
    '<span class="code-line">abcde</span>\n<span class="code-line">abcde</span>',
    4,
    `<span class="code-line">abcd${marker}e</span>\n<span class="code-line">abcd${marker}e</span>`,
  ],
] as const) {
  test(`inserts a break marker where a row is full: ${name}`, () => {
    assert.strictEqual(
      transform(`<pre><code>${content}</code></pre>`, { breakAt, markSize: 0 }),
      `<pre><code>${marked}</code></pre>`,
    );
  });
}

test('starts a new row after a CRLF line terminator', () => {
  const tree = h(null, h('pre', h('code', 'abcd\r\nabcde')));
  insertCodeBreakMarker({ breakAt: 4, markSize: 0 })(tree);
  assert.strictEqual(
    toHtml(tree),
    `<pre><code>abcd\r\nabcd${marker}e</code></pre>`,
  );
});

test('starts a new row after a CRLF line terminator that spans nodes', () => {
  const tree = h(null, h('pre', h('code', 'ab', h('span', 'c\r'), '\nabcde')));
  insertCodeBreakMarker({ breakAt: 3, markSize: 0 })(tree);
  assert.strictEqual(
    toHtml(tree),
    `<pre><code>ab<span>c\r</span>\nabc${marker}de</code></pre>`,
  );
});

test('inserts no break marker inside a grapheme cluster that spans nodes', () => {
  const tree = h(null, h('pre', h('code', 'abcd', h('span', '\u0301e'))));
  insertCodeBreakMarker({ breakAt: 4, markSize: 0 })(tree);
  assert.strictEqual(
    toHtml(tree),
    `<pre><code>abcd<span>\u0301${marker}e</span></code></pre>`,
  );
});

test('breaks the same text at the same characters however it is divided into nodes', () => {
  const text =
    'ab\u0301c\u{1F468}\u200D\u{1F469}de\r\nf1\uFE0F\u20E3ghi\tj\u{1F1EF}\u{1F1F5}k';
  const rowsOf = (code: ReturnType<typeof h>) => {
    const tree = h(null, h('pre', code));
    insertCodeBreakMarker({ breakAt: 3, markSize: 0 })(tree);
    return toHtml(tree)
      .replaceAll(marker, '<wbr>')
      .replaceAll(/<\/?span>/g, '');
  };
  const expected = rowsOf(h('code', text));
  let offset = 0;
  for (const codePoint of text) {
    offset += codePoint.length;
    assert.strictEqual(
      rowsOf(h('code', text.slice(0, offset), h('span', text.slice(offset)))),
      expected,
      `divided at offset ${String(offset)}`,
    );
  }
});

for (const [name, text, options, marked] of [
  [
    'counts a tab at the start of a row as `tabSize`',
    '\tabcd',
    { breakAt: 6, markSize: 0 },
    `\tab${marker}cd`,
  ],
  [
    'advances a tab in the middle of a row to the next tab stop',
    'a\tbcde',
    { breakAt: 6, markSize: 0 },
    `a\tbc${marker}de`,
  ],
  [
    'inserts a break marker before a tab that passes the end of the row',
    'abcde\tf',
    { breakAt: 6, markSize: 0 },
    `abcde${marker}\tf`,
  ],
  [
    'measures tab stops from the start of each row',
    'abcdef\tg',
    { breakAt: 4, markSize: 0 },
    `abcd${marker}ef\t${marker}g`,
  ],
  [
    'places tab stops `tabSize` apart',
    '\tabcde',
    { breakAt: 6, markSize: 0, tabSize: 2 },
    `\tabcd${marker}e`,
  ],
  [
    'advances each of several tabs by `tabSize`',
    '\t\t\t\tab',
    { breakAt: 13, markSize: 0, tabSize: 3 },
    `\t\t\t\ta${marker}b`,
  ],
] as const) {
  test(name, () => {
    const tree = h(null, h('pre', h('code', text)));
    insertCodeBreakMarker(options)(tree);
    assert.strictEqual(toHtml(tree), `<pre><code>${marked}</code></pre>`);
  });
}

for (const [name, content, options, marked] of [
  [
    'inserts no break marker when the rest of the line is as wide as `markSize`',
    'abcde',
    { breakAt: 4, markSize: 1 },
    'abcde',
  ],
  [
    'inserts a break marker when the rest of the line is wider than `markSize`',
    'abcdef',
    { breakAt: 4, markSize: 1 },
    `abcd${marker}ef`,
  ],
  [
    'compares only the end of a line with `markSize`',
    'abcdefghi',
    { breakAt: 4, markSize: 1 },
    `abcd${marker}efghi`,
  ],
  [
    'measures the rest of each line separately',
    'abcde\nabcdef\nabcde',
    { breakAt: 4, markSize: 1 },
    `abcde\nabcd${marker}ef\nabcde`,
  ],
  [
    'measures the rest of the line across elements',
    'abcd<span class="x">e</span><span class="y"></span>',
    { breakAt: 4, markSize: 1 },
    'abcd<span class="x">e</span><span class="y"></span>',
  ],
  [
    'inserts a break marker when the rest of the line across elements is wider than `markSize`',
    'abcd<span class="x">e</span>f',
    { breakAt: 4, markSize: 1 },
    `abcd<span class="x">${marker}e</span>f`,
  ],
  [
    'inserts no break marker before a wide character as wide as `markSize`',
    'ああい',
    { breakAt: 4, markSize: 2 },
    'ああい',
  ],
  [
    'inserts a break marker before a wide character wider than `markSize`',
    'ああい',
    { breakAt: 4, markSize: 1 },
    `ああ${marker}い`,
  ],
] as const) {
  test(name, () => {
    assert.strictEqual(
      transform(`<pre><code>${content}</code></pre>`, options),
      `<pre><code>${marked}</code></pre>`,
    );
  });
}

for (const [name, markSize, marked] of [
  [
    'inserts no break marker before a tab that ends within `markSize`',
    2,
    'abcdef\t',
  ],
  [
    'inserts a break marker before a tab that ends beyond `markSize`',
    1,
    `abcdef${marker}\t`,
  ],
] as const) {
  test(name, () => {
    const tree = h(null, h('pre', h('code', 'abcdef\t')));
    insertCodeBreakMarker({ breakAt: 6, markSize })(tree);
    assert.strictEqual(toHtml(tree), `<pre><code>${marked}</code></pre>`);
  });
}

test('inserts nothing without options', () => {
  const html = `<pre><code>${'a'.repeat(1000)}</code></pre>`;
  assert.strictEqual(transform(html), html);
});

test('inserts nothing without `breakAt`', () => {
  const html = `<pre><code>${'a'.repeat(1000)}</code></pre>`;
  assert.strictEqual(transform(html, { markSize: 3 }), html);
});

for (const [name, html] of [
  [
    '`data-vfm-no-insert-code-break-marker` on `<code>`',
    '<pre><code data-vfm-no-insert-code-break-marker="">abcde</code></pre>',
  ],
  [
    '`data-vfm-no-insert-code-break-marker` on `<pre>`',
    '<pre data-vfm-no-insert-code-break-marker=""><code>abcde</code></pre>',
  ],
  [
    '`data-vfm-no-insert-code-break-marker` on an ancestor',
    '<div data-vfm-no-insert-code-break-marker=""><figure><pre><code>abcde</code></pre></figure></div>',
  ],
  ['`<code>` outside `<pre>`', '<p><code>abcde</code></p>'],
] as const) {
  test(`leaves code unchanged: ${name}`, () => {
    assert.strictEqual(transform(html, { breakAt: 4, markSize: 0 }), html);
  });
}

for (const [name, start, end] of [
  [
    '`data-vfm-insert-code-break-marker` on `<code>` inside `data-vfm-no-insert-code-break-marker`',
    '<div data-vfm-no-insert-code-break-marker=""><pre><code data-vfm-insert-code-break-marker="">',
    '</code></pre></div>',
  ],
  [
    '`data-vfm-insert-code-break-marker` on an ancestor inside `data-vfm-no-insert-code-break-marker`',
    '<div data-vfm-no-insert-code-break-marker=""><div data-vfm-insert-code-break-marker=""><pre><code>',
    '</code></pre></div></div>',
  ],
  [
    'both attributes on one element',
    '<pre data-vfm-no-insert-code-break-marker="" data-vfm-insert-code-break-marker=""><code>',
    '</code></pre>',
  ],
] as const) {
  test(`inserts break markers with ${name}`, () => {
    assert.strictEqual(
      transform(`${start}abcde${end}`, { breakAt: 4, markSize: 0 }),
      `${start}abcd${marker}e${end}`,
    );
  });
}

test('`InsertCodeBreakMarkerOptionsSchema` accepts a positive integer `breakAt` and options without `breakAt`', () => {
  assert.deepStrictEqual(
    v.parse(InsertCodeBreakMarkerOptionsSchema, {
      breakAt: 75,
      markSize: 3,
    }),
    { breakAt: 75, markSize: 3 },
  );
  assert.deepStrictEqual(
    v.parse(InsertCodeBreakMarkerOptionsSchema, { markSize: 3 }),
    { markSize: 3 },
  );
});

test('`InsertCodeBreakMarkerOptionsSchema` accepts a positive integer `tabSize`', () => {
  assert.deepStrictEqual(
    v.parse(InsertCodeBreakMarkerOptionsSchema, {
      breakAt: 80,
      markSize: 3,
      tabSize: 8,
    }),
    { breakAt: 80, markSize: 3, tabSize: 8 },
  );
});

test('`InsertCodeBreakMarkerOptionsSchema` requires `markSize` and accepts 0', () => {
  assert.throws(() =>
    v.parse(InsertCodeBreakMarkerOptionsSchema, { breakAt: 80 }),
  );
  assert.throws(() => v.parse(InsertCodeBreakMarkerOptionsSchema, {}));
  assert.deepStrictEqual(
    v.parse(InsertCodeBreakMarkerOptionsSchema, { breakAt: 80, markSize: 0 }),
    { breakAt: 80, markSize: 0 },
  );
});

for (const markSize of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '3']) {
  test(`\`InsertCodeBreakMarkerOptionsSchema\` rejects \`markSize\` ${String(markSize)} (${typeof markSize})`, () => {
    assert.throws(() =>
      v.parse(InsertCodeBreakMarkerOptionsSchema, { breakAt: 80, markSize }),
    );
  });
}

for (const tabSize of [0, -1, 2.4, Number.NaN, Number.POSITIVE_INFINITY, '4']) {
  test(`\`InsertCodeBreakMarkerOptionsSchema\` rejects \`tabSize\` ${String(tabSize)} (${typeof tabSize})`, () => {
    assert.throws(() =>
      v.parse(InsertCodeBreakMarkerOptionsSchema, { markSize: 0, tabSize }),
    );
  });
}

for (const breakAt of [
  0,
  -1,
  36.5,
  Number.NaN,
  Number.POSITIVE_INFINITY,
  '80',
]) {
  test(`\`InsertCodeBreakMarkerOptionsSchema\` rejects \`breakAt\` ${String(breakAt)} (${typeof breakAt})`, () => {
    assert.throws(() =>
      v.parse(InsertCodeBreakMarkerOptionsSchema, { breakAt, markSize: 0 }),
    );
  });
}
