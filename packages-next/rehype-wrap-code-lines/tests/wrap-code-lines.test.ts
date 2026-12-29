import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromHtml } from 'hast-util-from-html';
import { toHtml } from 'hast-util-to-html';
import { h } from 'hastscript';
import * as v from 'valibot';
import {
  wrapCodeLines,
  type WrapCodeLinesOptions,
  WrapCodeLinesOptionsSchema,
} from '../src/index.ts';

const transform = (html: string, options?: WrapCodeLinesOptions) => {
  const tree = fromHtml(html, { fragment: true });
  wrapCodeLines(options)(tree);
  return toHtml(tree);
};

const line = (content = '') => `<span class="code-line">${content}</span>`;

const activePre = '<pre data-vfm-wrap-code-lines="">';

test('wraps each line with `data-vfm-wrap-code-lines` on `<code>`', () => {
  assert.strictEqual(
    transform(
      '<pre class="language-js"><code class="language-js" data-vfm-wrap-code-lines="">a\nb\nc</code></pre>',
    ),
    `<pre class="language-js"><code class="language-js" data-vfm-wrap-code-lines="">${line('a')}\n${line('b')}\n${line('c')}</code></pre>`,
  );
});

test('wraps each line with `data-vfm-wrap-code-lines` on `<pre>`', () => {
  assert.strictEqual(
    transform(`${activePre}<code>a\nb</code></pre>`),
    `${activePre}<code>${line('a')}\n${line('b')}</code></pre>`,
  );
});

test('wraps each line with `data-vfm-wrap-code-lines` on an ancestor', () => {
  assert.strictEqual(
    transform(
      '<div data-vfm-wrap-code-lines=""><figure><pre><code>a\nb</code></pre></figure></div>',
    ),
    `<div data-vfm-wrap-code-lines=""><figure><pre><code>${line('a')}\n${line('b')}</code></pre></figure></div>`,
  );
});

for (const [name, html] of [
  ['no attribute', '<pre><code>a\nb</code></pre>'],
  [
    '`data-vfm-no-wrap-code-lines` on `<pre>` inside `data-vfm-wrap-code-lines`',
    '<div data-vfm-wrap-code-lines=""><pre data-vfm-no-wrap-code-lines=""><code>a\nb</code></pre></div>',
  ],
  [
    '`data-vfm-no-wrap-code-lines` on `<code>` inside `data-vfm-wrap-code-lines`',
    '<pre data-vfm-wrap-code-lines=""><code data-vfm-no-wrap-code-lines="">a\nb</code></pre>',
  ],
  [
    '`<code>` outside `<pre>`',
    '<p data-vfm-wrap-code-lines=""><code data-vfm-wrap-code-lines="">a</code></p>',
  ],
] as const) {
  test(`leaves code unchanged: ${name}`, () => {
    assert.strictEqual(transform(html), html);
  });
}

test('wraps the lines of code without attributes when `enabledByDefault` is `true`', () => {
  assert.strictEqual(
    transform('<pre><code>a\nb</code></pre>', { enabledByDefault: true }),
    `<pre><code>${line('a')}\n${line('b')}</code></pre>`,
  );
});

test('leaves code without attributes unchanged when `enabledByDefault` is `false`', () => {
  const html = '<pre><code>a\nb</code></pre>';
  assert.strictEqual(transform(html, { enabledByDefault: false }), html);
});

test('leaves code with `data-vfm-no-wrap-code-lines` unchanged when `enabledByDefault` is `true`', () => {
  const html =
    '<div data-vfm-no-wrap-code-lines=""><pre><code>a\nb</code></pre></div>';
  assert.strictEqual(transform(html, { enabledByDefault: true }), html);
});

test('wraps the lines with `data-vfm-wrap-code-lines` inside `data-vfm-no-wrap-code-lines` when `enabledByDefault` is `true`', () => {
  assert.strictEqual(
    transform(
      `<div data-vfm-no-wrap-code-lines="">${activePre}<code>a</code></pre></div>`,
      { enabledByDefault: true },
    ),
    `<div data-vfm-no-wrap-code-lines="">${activePre}<code>${line('a')}</code></pre></div>`,
  );
});

test('leaves `<code>` outside `<pre>` unchanged when `enabledByDefault` is `true`', () => {
  const html = '<p><code>a</code></p>';
  assert.strictEqual(transform(html, { enabledByDefault: true }), html);
});

test('`WrapCodeLinesOptionsSchema` accepts a boolean `enabledByDefault` and options without it', () => {
  assert.ok(v.is(WrapCodeLinesOptionsSchema, { enabledByDefault: true }));
  assert.ok(v.is(WrapCodeLinesOptionsSchema, { enabledByDefault: false }));
  assert.ok(v.is(WrapCodeLinesOptionsSchema, {}));
});

test('`WrapCodeLinesOptionsSchema` rejects a non-boolean `enabledByDefault`', () => {
  assert.ok(!v.is(WrapCodeLinesOptionsSchema, { enabledByDefault: 'true' }));
  assert.ok(!v.is(WrapCodeLinesOptionsSchema, { enabledByDefault: 1 }));
});

test('wraps the lines with `data-vfm-wrap-code-lines` inside `data-vfm-no-wrap-code-lines`', () => {
  assert.strictEqual(
    transform(
      `<div data-vfm-no-wrap-code-lines="">${activePre}<code>a</code></pre><pre><code>b</code></pre></div>`,
    ),
    `<div data-vfm-no-wrap-code-lines="">${activePre}<code>${line('a')}</code></pre><pre><code>b</code></pre></div>`,
  );
});

test('wraps the lines when one element has both attributes', () => {
  assert.strictEqual(
    transform(
      '<pre data-vfm-no-wrap-code-lines="" data-vfm-wrap-code-lines=""><code>a</code></pre>',
    ),
    `<pre data-vfm-no-wrap-code-lines="" data-vfm-wrap-code-lines=""><code>${line('a')}</code></pre>`,
  );
});

for (const [name, text, wrapped] of [
  [
    'code with an empty line',
    'a\n\nb',
    `${line('a')}\n${line()}\n${line('b')}`,
  ],
  [
    'code ending with a line terminator',
    'a\nb\n',
    `${line('a')}\n${line('b')}\n`,
  ],
  [
    'code ending with an empty line',
    'a\nb\n\n',
    `${line('a')}\n${line('b')}\n${line()}\n`,
  ],
  ['empty code', '', line()],
  ['single-line code ending with a line terminator', 'a\n', `${line('a')}\n`],
] as const) {
  test(`wraps the lines of ${name}`, () => {
    assert.strictEqual(
      transform(`${activePre}<code>${text}</code></pre>`),
      `${activePre}<code>${wrapped}</code></pre>`,
    );
  });
}

for (const [name, content, wrapped] of [
  [
    'an element that spans multiple lines',
    '<span class="token comment">/* a\nb */</span>',
    `${line('<span class="token comment">/* a</span>')}\n${line('<span class="token comment">b */</span>')}`,
  ],
  [
    'nested elements that span multiple lines',
    '<span class="x">a<span class="y">b\nc</span>d</span>',
    `${line('<span class="x">a<span class="y">b</span></span>')}\n${line('<span class="x"><span class="y">c</span>d</span>')}`,
  ],
  [
    'an element that spans an empty line',
    '<span class="x">a\n\nb</span>',
    `${line('<span class="x">a</span>')}\n${line()}\n${line('<span class="x">b</span>')}`,
  ],
  [
    'an element ending with a line terminator',
    '<span class="x">a\n</span>b',
    `${line('<span class="x">a</span>')}\n${line('b')}`,
  ],
  [
    'an element starting with a line terminator',
    'a<span class="x">\nb</span>',
    `${line('a')}\n${line('<span class="x">b</span>')}`,
  ],
  [
    'elements and text on a single line',
    '<span class="x">a</span> b <span class="y"></span>',
    line('<span class="x">a</span> b <span class="y"></span>'),
  ],
] as const) {
  test(`wraps lines containing ${name}`, () => {
    assert.strictEqual(
      transform(`${activePre}<code>${content}</code></pre>`),
      `${activePre}<code>${wrapped}</code></pre>`,
    );
  });
}

test('keeps CRLF line terminators between the lines', () => {
  const tree = h(
    null,
    h('pre', { dataVfmWrapCodeLines: '' }, h('code', 'a\r\nb\r\n')),
  );
  wrapCodeLines()(tree);
  assert.strictEqual(
    toHtml(tree),
    `${activePre}<code>${line('a')}\r\n${line('b')}\r\n</code></pre>`,
  );
});

test('gives each piece of a split element its own copy of the properties', () => {
  const tree = fromHtml(
    `${activePre}<code><span title="x">a\nb</span></code></pre>`,
    { fragment: true },
  );
  wrapCodeLines()(tree);
  const properties: unknown[] = [];
  const collect = (node: (typeof tree)['children'][number]) => {
    if (node.type !== 'element') {
      return;
    }
    if (node.properties.title !== undefined) {
      properties.push(node.properties);
    }
    node.children.forEach(collect);
  };
  tree.children.forEach(collect);
  assert.strictEqual(properties.length, 2);
  assert.notStrictEqual(properties[0], properties[1]);
  assert.deepStrictEqual(properties[0], properties[1]);
});
