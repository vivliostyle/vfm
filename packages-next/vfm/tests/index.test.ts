import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stringify } from '../src/index.ts';
import type { ReplaceRule } from '../src/plugins/replace.ts';

test('replace', () => {
  const rules = [
    {
      test: /\[(.+?)\]\[(.+?)\]/,
      match:
        ({ h }) =>
        ([, a, b]) => {
          return h(
            'div',
            { class: 'balloon' },
            h('img', { src: `./img/${a}.png` }),
            h('span', b),
          );
        },
    },
  ] as ReplaceRule[];
  assert.strictEqual(
    stringify(
      `
[icon1][Notice]

[person][Nod nod]`,
      {
        partial: true,
        replace: rules,
      },
    ),
    `<p><div class="balloon"><img src="./img/icon1.png"><span>Notice</span></div></p>
<p><div class="balloon"><img src="./img/person.png"><span>Nod nod</span></div></p>`,
  );
});

test('replace calls the outer function once per rule and the inner function once per match', () => {
  let outerCalls = 0;
  let innerCalls = 0;
  const rules: ReplaceRule[] = [
    {
      test: /foo/g,
      match: () => {
        outerCalls++;
        // State kept in the closure survives across matches only when the
        // outer function is not called again for each match.
        let count = 0;
        return () => {
          innerCalls++;
          return `BAR${++count}`;
        };
      },
    },
  ];
  assert.strictEqual(
    stringify('foo foo\n\nfoo', {
      partial: true,
      replace: rules,
    }),
    '<p>BAR1 BAR2</p>\n<p>BAR3</p>',
  );
  assert.strictEqual(outerCalls, 1);
  assert.strictEqual(innerCalls, 3);
});

test('replace rejects a rule that is not curried', () => {
  const rules = [
    { test: /foo/, match: () => 'BAR' },
  ] as unknown as ReplaceRule[];
  assert.throws(
    () => stringify('foo', { partial: true, replace: rules }),
    TypeError,
  );
});

test('empty replace', () => {
  const rules = [] as ReplaceRule[];
  assert.strictEqual(
    stringify(
      `
[icon1][Notice]

[person][Nod nod]`,
      {
        partial: true,
        replace: rules,
      },
    ),
    `<p>[icon1][Notice]</p>
<p>[person][Nod nod]</p>`,
  );
});

test('<pre>', () => {
  const actual = stringify(`<pre>\n*    *    *\n   *    *    *\n</pre>`, {
    partial: true,
  });
  // In CommonMark parsing, a line break is inserted immediately after `<pre>`
  // In this test, line breaks are intentionally removed according to the behavior of VFM.
  const expected = `<pre>*    *    *
   *    *    *
</pre>`;
  assert.strictEqual(actual, expected);
});

test('Raw HTML', () => {
  const actual = stringify(
    `<div class="custom">
  <p>Hey</p>
</div>`,
    {
      partial: true,
    },
  );
  const expected = `<div class="custom">
  <p>Hey</p>
</div>`;
  assert.strictEqual(actual, expected);
});

test('Raw HTML with Markdown', () => {
  const actual = stringify(
    `<div class="custom">

# Heading
  
</div>`,
    {
      partial: true,
    },
  );
  const expected = `<div class="custom">
<section class="level1"><h1 id="heading">Heading</h1></section></div>`;
  assert.strictEqual(actual, expected);
});

test('User-specified metadata (without Frontmatter)', () => {
  const actual = stringify(
    '# Title',
    {},
    { title: 'My Page', body: [{ name: 'id', value: 'page' }] },
  );
  const expected = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>My Page</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body id="page">
<section class="level1"><h1 id="title">Title</h1></section>
</body>
</html>
`;
  assert.strictEqual(actual, expected);
});
