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
    assert.strictEqual(transform(html, { breakAtEm: 2, markEm: 0 }), html);
  });
}

for (const [name, content, breakAtEm, marked] of [
  [
    'narrow characters over the width',
    'abcdefghi',
    2,
    `abcd${marker}efgh${marker}i`,
  ],
  [
    'wide characters over the width',
    'あいうえお',
    2,
    `あい${marker}うえ${marker}お`,
  ],
  ['fullwidth characters', 'ＡＢＣ', 2, `ＡＢ${marker}Ｃ`],
  ['halfwidth characters', 'ｱｲｳｴｵ', 2, `ｱｲｳｴ${marker}ｵ`],
  [
    'a wide character that does not fit in the rest of a row',
    'あああ',
    1.5,
    `あ${marker}あ${marker}あ`,
  ],
  ['narrow and wide characters', 'aあaあ', 2, `aあa${marker}あ`],
  [
    'combining characters',
    'e\u0301'.repeat(5),
    2,
    `${'e\u0301'.repeat(4)}${marker}e\u0301`,
  ],
  [
    'each line',
    'ab\nabcde\n\nあいう\n',
    2,
    `ab\nabcd${marker}e\n\nあい${marker}う\n`,
  ],
  ['a character wider than the width', 'ああ', 0.5, `あ${marker}あ`],
  [
    'characters across several elements',
    '<span class="x">ab</span>cd<span class="y">ef</span>',
    2,
    `<span class="x">ab</span>cd<span class="y">${marker}ef</span>`,
  ],
  [
    'characters across nested elements',
    '<span class="x">abc<span class="y">def</span>g</span>',
    2,
    `<span class="x">abc<span class="y">d${marker}ef</span>g</span>`,
  ],
  [
    'multiple lines inside one element',
    '<span class="x">abcde\nabcde</span>',
    2,
    `<span class="x">abcd${marker}e\nabcd${marker}e</span>`,
  ],
  [
    'lines in separate elements',
    '<span class="code-line">abcde</span>\n<span class="code-line">abcde</span>',
    2,
    `<span class="code-line">abcd${marker}e</span>\n<span class="code-line">abcd${marker}e</span>`,
  ],
] as const) {
  test(`inserts a break marker where a row is full: ${name}`, () => {
    assert.strictEqual(
      transform(`<pre><code>${content}</code></pre>`, { breakAtEm, markEm: 0 }),
      `<pre><code>${marked}</code></pre>`,
    );
  });
}

test('starts a new row after a CRLF line terminator', () => {
  const tree = h(null, h('pre', h('code', 'abcd\r\nabcde')));
  insertCodeBreakMarker({ breakAtEm: 2, markEm: 0 })(tree);
  assert.strictEqual(
    toHtml(tree),
    `<pre><code>abcd\r\nabcd${marker}e</code></pre>`,
  );
});

test('starts a new row after a CRLF line terminator that spans nodes', () => {
  const tree = h(null, h('pre', h('code', 'ab', h('span', 'c\r'), '\nabcde')));
  insertCodeBreakMarker({ breakAtEm: 1.5, markEm: 0 })(tree);
  assert.strictEqual(
    toHtml(tree),
    `<pre><code>ab<span>c\r</span>\nabc${marker}de</code></pre>`,
  );
});

test('inserts no break marker inside a grapheme cluster that spans nodes', () => {
  const tree = h(null, h('pre', h('code', 'abcd', h('span', '\u0301e'))));
  insertCodeBreakMarker({ breakAtEm: 2, markEm: 0 })(tree);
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
    insertCodeBreakMarker({ breakAtEm: 1.5, markEm: 0 })(tree);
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
    'counts a tab at the start of a row as `tabStopEm`',
    '\tabcd',
    { breakAtEm: 3, markEm: 0 },
    `\tab${marker}cd`,
  ],
  [
    'advances a tab in the middle of a row to the next tab stop',
    'a\tbcde',
    { breakAtEm: 3, markEm: 0 },
    `a\tbc${marker}de`,
  ],
  [
    'inserts a break marker before a tab that passes the end of the row',
    'abcde\tf',
    { breakAtEm: 3, markEm: 0 },
    `abcde${marker}\tf`,
  ],
  [
    'measures tab stops from the start of each row',
    'abcdef\tg',
    { breakAtEm: 2, markEm: 0 },
    `abcd${marker}ef\t${marker}g`,
  ],
  [
    'places tab stops `tabStopEm` apart',
    '\tabcde',
    { breakAtEm: 3, markEm: 0, tabStopEm: 1 },
    `\tabcd${marker}e`,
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
    'inserts no break marker when the rest of the line is as wide as `markEm`',
    'abcde',
    { breakAtEm: 2, markEm: 0.5 },
    'abcde',
  ],
  [
    'inserts a break marker when the rest of the line is wider than `markEm`',
    'abcdef',
    { breakAtEm: 2, markEm: 0.5 },
    `abcd${marker}ef`,
  ],
  [
    'compares only the end of a line with `markEm`',
    'abcdefghi',
    { breakAtEm: 2, markEm: 0.5 },
    `abcd${marker}efghi`,
  ],
  [
    'measures the rest of each line separately',
    'abcde\nabcdef\nabcde',
    { breakAtEm: 2, markEm: 0.5 },
    `abcde\nabcd${marker}ef\nabcde`,
  ],
  [
    'measures the rest of the line across elements',
    'abcd<span class="x">e</span><span class="y"></span>',
    { breakAtEm: 2, markEm: 0.5 },
    'abcd<span class="x">e</span><span class="y"></span>',
  ],
  [
    'inserts a break marker when the rest of the line across elements is wider than `markEm`',
    'abcd<span class="x">e</span>f',
    { breakAtEm: 2, markEm: 0.5 },
    `abcd<span class="x">${marker}e</span>f`,
  ],
  [
    'inserts no break marker before a wide character as wide as `markEm`',
    'ああい',
    { breakAtEm: 2, markEm: 1 },
    'ああい',
  ],
  [
    'inserts a break marker before a wide character wider than `markEm`',
    'ああい',
    { breakAtEm: 2, markEm: 0.5 },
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

for (const [name, markEm, marked] of [
  [
    'inserts no break marker before a tab that ends within `markEm`',
    1,
    'abcdef\t',
  ],
  [
    'inserts a break marker before a tab that ends beyond `markEm`',
    0.5,
    `abcdef${marker}\t`,
  ],
] as const) {
  test(name, () => {
    const tree = h(null, h('pre', h('code', 'abcdef\t')));
    insertCodeBreakMarker({ breakAtEm: 3, markEm })(tree);
    assert.strictEqual(toHtml(tree), `<pre><code>${marked}</code></pre>`);
  });
}

test('inserts nothing without options', () => {
  const html = `<pre><code>${'a'.repeat(1000)}</code></pre>`;
  assert.strictEqual(transform(html), html);
});

test('inserts nothing without `breakAtEm`', () => {
  const html = `<pre><code>${'a'.repeat(1000)}</code></pre>`;
  assert.strictEqual(transform(html, { markEm: 1.5 }), html);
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
    assert.strictEqual(transform(html, { breakAtEm: 2, markEm: 0 }), html);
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
      transform(`${start}abcde${end}`, { breakAtEm: 2, markEm: 0 }),
      `${start}abcd${marker}e${end}`,
    );
  });
}

test('`InsertCodeBreakMarkerOptionsSchema` accepts a positive `breakAtEm` and options without `breakAtEm`', () => {
  assert.deepStrictEqual(
    v.parse(InsertCodeBreakMarkerOptionsSchema, {
      breakAtEm: 37.5,
      markEm: 1.5,
    }),
    { breakAtEm: 37.5, markEm: 1.5 },
  );
  assert.deepStrictEqual(
    v.parse(InsertCodeBreakMarkerOptionsSchema, { markEm: 1.5 }),
    { markEm: 1.5 },
  );
});

test('`InsertCodeBreakMarkerOptionsSchema` accepts a positive `tabStopEm`', () => {
  assert.deepStrictEqual(
    v.parse(InsertCodeBreakMarkerOptionsSchema, {
      breakAtEm: 40,
      markEm: 1.5,
      tabStopEm: 4,
    }),
    { breakAtEm: 40, markEm: 1.5, tabStopEm: 4 },
  );
});

test('`InsertCodeBreakMarkerOptionsSchema` requires `markEm` and accepts 0', () => {
  assert.throws(() =>
    v.parse(InsertCodeBreakMarkerOptionsSchema, { breakAtEm: 40 }),
  );
  assert.throws(() => v.parse(InsertCodeBreakMarkerOptionsSchema, {}));
  assert.deepStrictEqual(
    v.parse(InsertCodeBreakMarkerOptionsSchema, { breakAtEm: 40, markEm: 0 }),
    { breakAtEm: 40, markEm: 0 },
  );
});

for (const markEm of [-1, Number.NaN, Number.POSITIVE_INFINITY, '1.5']) {
  test(`\`InsertCodeBreakMarkerOptionsSchema\` rejects \`markEm\` ${String(markEm)} (${typeof markEm})`, () => {
    assert.throws(() =>
      v.parse(InsertCodeBreakMarkerOptionsSchema, { breakAtEm: 40, markEm }),
    );
  });
}

for (const tabStopEm of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, '2']) {
  test(`\`InsertCodeBreakMarkerOptionsSchema\` rejects \`tabStopEm\` ${String(tabStopEm)} (${typeof tabStopEm})`, () => {
    assert.throws(() =>
      v.parse(InsertCodeBreakMarkerOptionsSchema, { markEm: 0, tabStopEm }),
    );
  });
}

for (const breakAtEm of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, '40']) {
  test(`\`InsertCodeBreakMarkerOptionsSchema\` rejects \`breakAtEm\` ${String(breakAtEm)} (${typeof breakAtEm})`, () => {
    assert.throws(() =>
      v.parse(InsertCodeBreakMarkerOptionsSchema, { breakAtEm, markEm: 0 }),
    );
  });
}
