import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { fromHtml } from 'hast-util-from-html';
import { toHtml } from 'hast-util-to-html';
import * as v from 'valibot';
import { VFile } from 'vfile';
import {
  codeSrcLoader,
  type FileSystem,
  type CodeSrcLoaderOptions,
  CodeSrcLoaderOptionsSchema,
  CodeSrcLoaderSerializableOptionsSchema,
  FileSystemOptionsSchema,
} from '../src/index.ts';

const fixtures = path.join(import.meta.dirname, 'fixtures');

const documentInFixtures = () =>
  new VFile({ path: path.join(fixtures, 'document.md') });

const transform = (
  html: string,
  file: VFile,
  options?: CodeSrcLoaderOptions,
) => {
  const tree = fromHtml(html, { fragment: true });
  codeSrcLoader(options)(tree, file);
  return toHtml(tree);
};

test('replaces the content of `<code>` with the referenced file', () => {
  assert.strictEqual(
    transform(
      '<pre><code data-vfm-src="answer.js"></code></pre>',
      documentInFixtures(),
    ),
    '<pre><code data-vfm-src="answer.js">export const answer = 42;</code></pre>',
  );
});

test('replaces existing content and keeps the attributes of `<code>`', () => {
  assert.strictEqual(
    transform(
      '<pre class="language-js"><code data-vfm-src="answer.js" class="language-js">place<b>holder</b></code></pre>',
      documentInFixtures(),
    ),
    '<pre class="language-js"><code data-vfm-src="answer.js" class="language-js">export const answer = 42;</code></pre>',
  );
});

test('leaves a `<code>` that is not a child of `<pre>` unchanged', () => {
  const file = documentInFixtures();
  for (const html of [
    '<p><code data-vfm-src="answer.js">inline</code></p>',
    '<pre><span><code data-vfm-src="answer.js">nested</code></span></pre>',
  ]) {
    assert.strictEqual(transform(html, file), html);
  }
  assert.deepStrictEqual(file.messages, []);
});

test('leaves a `<code>` without `data-vfm-src` unchanged', () => {
  const file = documentInFixtures();
  assert.strictEqual(
    transform('<pre><code>code</code></pre>', file),
    '<pre><code>code</code></pre>',
  );
  assert.deepStrictEqual(file.messages, []);
});

test('resolves `data-vfm-src` relative to the processed file', () => {
  assert.strictEqual(
    transform(
      '<pre><code data-vfm-src="../answer.js"></code></pre>',
      new VFile({ path: path.join(fixtures, 'nested', 'document.md') }),
    ),
    '<pre><code data-vfm-src="../answer.js">export const answer = 42;</code></pre>',
  );
});

test('resolves a relative `file.path` against `file.cwd`', () => {
  assert.strictEqual(
    transform(
      '<pre><code data-vfm-src="answer.js"></code></pre>',
      new VFile({ cwd: fixtures, path: 'document.md' }),
    ),
    '<pre><code data-vfm-src="answer.js">export const answer = 42;</code></pre>',
  );
});

test('accepts a backslash as a path separator', () => {
  assert.strictEqual(
    transform(
      '<pre><code data-vfm-src="..\\answer.js"></code></pre>',
      new VFile({ path: `${fixtures}\\nested\\document.md` }),
    ),
    '<pre><code data-vfm-src="..\\answer.js">export const answer = 42;</code></pre>',
  );
});

test('warns and leaves `<code>` unchanged when the processed file has no path', () => {
  const file = new VFile();
  assert.strictEqual(
    transform(
      '<pre><code data-vfm-src="answer.js">placeholder</code></pre>',
      file,
    ),
    '<pre><code data-vfm-src="answer.js">placeholder</code></pre>',
  );
  assert.deepStrictEqual(file.messages.map(String), [
    '1:6-1:55: Cannot load `answer.js`: the processed file has no path to resolve `data-vfm-src` against',
  ]);
  assert.strictEqual(file.messages[0]?.fatal, false);
  assert.strictEqual(file.messages[0]?.source, 'rehype-code-src-loader');
  assert.strictEqual(file.messages[0]?.ruleId, 'anonymous-file');
});

test('warns and leaves `<code>` unchanged when the file cannot be read', () => {
  const file = documentInFixtures();
  assert.strictEqual(
    transform(
      '<pre><code data-vfm-src="missing.js">placeholder</code></pre>',
      file,
    ),
    '<pre><code data-vfm-src="missing.js">placeholder</code></pre>',
  );
  assert.strictEqual(file.messages.length, 1);
  assert.match(
    file.messages[0]?.reason ?? '',
    /^Cannot load `missing\.js`: ENOENT: /,
  );
  assert.deepStrictEqual(file.messages[0]?.place, {
    start: { line: 1, column: 6, offset: 5 },
    end: { line: 1, column: 56, offset: 55 },
  });
  assert.strictEqual(file.messages[0]?.fatal, false);
  assert.strictEqual(file.messages[0]?.source, 'rehype-code-src-loader');
  assert.strictEqual(file.messages[0]?.ruleId, 'unreadable-file');
});

test('keeps loading other files after one cannot be read', () => {
  const file = documentInFixtures();
  assert.strictEqual(
    transform(
      '<pre><code data-vfm-src="missing.js"></code></pre><pre><code data-vfm-src="answer.js"></code></pre>',
      file,
    ),
    '<pre><code data-vfm-src="missing.js"></code></pre><pre><code data-vfm-src="answer.js">export const answer = 42;</code></pre>',
  );
  assert.strictEqual(file.messages.length, 1);
});

test('reads the file through `fileSystem`', () => {
  const paths: string[] = [];
  const fileSystem: FileSystem = {
    readFileSync: (path) => {
      paths.push(path);
      return 'loaded';
    },
  };
  assert.strictEqual(
    transform(
      '<pre><code data-vfm-src="../src/app.js"></code></pre>',
      new VFile({ path: '/work/docs/input.md' }),
      { fileSystem },
    ),
    '<pre><code data-vfm-src="../src/app.js">loaded</code></pre>',
  );
  assert.deepStrictEqual(paths, ['/work/src/app.js']);
});

test('reports the message of the error thrown by `fileSystem`', () => {
  const file = new VFile({ path: '/work/input.md' });
  const fileSystem: FileSystem = {
    readFileSync: () => {
      throw new Error('denied');
    },
  };
  assert.strictEqual(
    transform('<pre><code data-vfm-src="app.js"></code></pre>', file, {
      fileSystem,
    }),
    '<pre><code data-vfm-src="app.js"></code></pre>',
  );
  assert.deepStrictEqual(file.messages.map(String), [
    '/work/input.md:1:6-1:41: Cannot load `app.js`: denied',
  ]);
  assert.strictEqual(file.messages[0]?.ruleId, 'unreadable-file');
});

const threeLines = 'first\nsecond\nthird\n';

const loadWithFragment = (text: string, src: string) => {
  const file = new VFile({ path: '/work/input.md' });
  const paths: string[] = [];
  const html = transform(
    `<pre><code data-vfm-src="${src}"></code></pre>`,
    file,
    {
      fileSystem: {
        readFileSync: (path) => {
          paths.push(path);
          return text;
        },
      },
    },
  );
  return {
    html,
    paths,
    messages: file.messages.map(
      (message) => `${message.ruleId}: ${message.reason}`,
    ),
  };
};

test('loads the line specified by `L<n>`', () => {
  assert.deepStrictEqual(loadWithFragment(threeLines, 'app.js#L2'), {
    html: '<pre><code data-vfm-src="app.js#L2">second</code></pre>',
    paths: ['/work/app.js'],
    messages: [],
  });
});

test('loads the lines specified by `L<first>-L<last>`', () => {
  assert.deepStrictEqual(loadWithFragment(threeLines, 'app.js#L2-L3'), {
    html: '<pre><code data-vfm-src="app.js#L2-L3">second\nthird</code></pre>',
    paths: ['/work/app.js'],
    messages: [],
  });
  assert.strictEqual(
    loadWithFragment(threeLines, 'app.js#L3-L3').html,
    '<pre><code data-vfm-src="app.js#L3-L3">third</code></pre>',
  );
});

test('keeps the line terminators between the lines', () => {
  assert.strictEqual(
    loadWithFragment('first\r\nsecond\r\nthird', 'app.js#L2-L3').html,
    '<pre><code data-vfm-src="app.js#L2-L3">second\r\nthird</code></pre>',
  );
});

for (const [text, src, loaded] of [
  ['first\nsecond\n', 'app.js', 'first\nsecond'],
  ['first\nsecond', 'app.js', 'first\nsecond'],
  ['first\nsecond\n\n', 'app.js', 'first\nsecond\n'],
  ['first\r\nsecond\r\n', 'app.js', 'first\r\nsecond'],
  ['first\r\nsecond\r\n', 'app.js#L1', 'first'],
  ['first\nsecond\n\n', 'app.js#L2-L3', 'second\n'],
] as const) {
  test(`removes the trailing line terminator of ${JSON.stringify(text)} loaded with \`${src}\``, () => {
    assert.strictEqual(
      loadWithFragment(text, src).html,
      `<pre><code data-vfm-src="${src}">${loaded}</code></pre>`,
    );
  });
}

for (const fragment of [
  'L0',
  'L02',
  'L3-L2',
  'L2-3',
  'l2',
  'L1#L2',
  'L4',
  'L2-L5',
  'L4-L6',
  '%',
]) {
  test(`warns and loads the whole file for the invalid fragment \`${fragment}\``, () => {
    assert.deepStrictEqual(loadWithFragment(threeLines, `app.js#${fragment}`), {
      html: `<pre><code data-vfm-src="app.js#${fragment}">first\nsecond\nthird</code></pre>`,
      paths: ['/work/app.js'],
      messages: [
        `invalid-fragment: Invalid fragment in \`app.js#${fragment}\`: expected \`L<n>\` or \`L<first>-L<last>\` within the file's line range (first <= last); loading the whole file`,
      ],
    });
  });
}

test('loads the whole file for an empty fragment', () => {
  assert.deepStrictEqual(loadWithFragment(threeLines, 'app.js#'), {
    html: '<pre><code data-vfm-src="app.js#">first\nsecond\nthird</code></pre>',
    paths: ['/work/app.js'],
    messages: [],
  });
});

for (const [src, path] of [
  ['my%20file.js', '/work/my file.js'],
  ['my file.js', '/work/my file.js'],
  ['C%23/app.cs', '/work/C#/app.cs'],
  ['100%25.js', '/work/100%.js'],
  ['app.js?v=1', '/work/app.js'],
  ['', '/work/input.md'],
] as const) {
  test(`resolves \`${src}\` to \`${path}\``, () => {
    assert.deepStrictEqual(loadWithFragment(threeLines, src).paths, [path]);
  });
}

test('percent-decodes the fragment', () => {
  assert.deepStrictEqual(loadWithFragment(threeLines, 'app.js?v=1#%4C2'), {
    html: '<pre><code data-vfm-src="app.js?v=1#%4C2">second</code></pre>',
    paths: ['/work/app.js'],
    messages: [],
  });
});

for (const src of ['https://example.com/app.js', '100%.js']) {
  test(`warns and leaves \`<code>\` unchanged when \`${src}\` does not resolve to a file`, () => {
    const { html, paths, messages } = loadWithFragment(threeLines, src);
    assert.strictEqual(html, `<pre><code data-vfm-src="${src}"></code></pre>`);
    assert.deepStrictEqual(paths, []);
    assert.strictEqual(messages.length, 1);
    assert.ok(
      messages[0]?.startsWith(`invalid-reference: Cannot load \`${src}\`: `),
    );
  });
}

const nested = 'function f() {\n  if (x) {\n    y();\n  }\n}\n';

for (const [name, text, src, loaded] of [
  [
    'lines selected by a fragment',
    nested,
    'app.js#L2-L4',
    'if (x) {\n  y();\n}',
  ],
  ['a single line', nested, 'app.js#L3', 'y();'],
  ['a whole file', '  a\n    b\n  c\n', 'app.js', 'a\n  b\nc'],
  ['lines indented with tabs', '\ta\n\t\tb\n', 'app.js', 'a\n\tb'],
  ['lines around an empty line', '    a\n\n    b\n', 'app.js', 'a\n\nb'],
  [
    'lines around a whitespace-only line shorter than the indentation',
    '    a\n  \n    b\n',
    'app.js',
    'a\n  \nb',
  ],
  [
    'lines around a whitespace-only line longer than the indentation',
    '  a\n    \n  b\n',
    'app.js',
    'a\n  \nb',
  ],
  ['lines with CRLF', '  a\r\n\r\n    b\r\n', 'app.js', 'a\r\n\r\n  b'],
  [
    'lines with mixed tab and space indentation',
    '\ta\n  b\n',
    'app.js',
    'a\n b',
  ],
] as const) {
  test(`removes leading indentation from ${name}`, () => {
    assert.strictEqual(
      loadWithFragment(text, src).html,
      `<pre><code data-vfm-src="${src}">${loaded}</code></pre>`,
    );
  });
}

test('keeps indentation when one line has none', () => {
  assert.strictEqual(
    loadWithFragment('a\n  b\n', 'app.js').html,
    '<pre><code data-vfm-src="app.js">a\n  b</code></pre>',
  );
});

test('keeps indentation when every line is whitespace-only', () => {
  assert.strictEqual(
    loadWithFragment('  \n    \n', 'app.js').html,
    '<pre><code data-vfm-src="app.js">  \n    </code></pre>',
  );
});

const nestedFileSystem: FileSystem = { readFileSync: () => nested };

const withIndent = '  if (x) {\n    y();\n  }';
const withoutIndent = 'if (x) {\n  y();\n}';

for (const [name, start, end, loaded] of [
  [
    'keeps indentation with `data-vfm-no-strip-indent` on `<code>`',
    '<pre><code data-vfm-src="app.js#L2-L4" data-vfm-no-strip-indent="">',
    '</code></pre>',
    withIndent,
  ],
  [
    'keeps indentation with `data-vfm-no-strip-indent` on `<pre>`',
    '<pre data-vfm-no-strip-indent=""><code data-vfm-src="app.js#L2-L4">',
    '</code></pre>',
    withIndent,
  ],
  [
    'keeps indentation with `data-vfm-no-strip-indent` on an ancestor',
    '<div data-vfm-no-strip-indent=""><figure><pre><code data-vfm-src="app.js#L2-L4">',
    '</code></pre></figure></div>',
    withIndent,
  ],
  [
    'removes indentation with `data-vfm-strip-indent` on `<code>` inside `data-vfm-no-strip-indent`',
    '<div data-vfm-no-strip-indent=""><pre><code data-vfm-src="app.js#L2-L4" data-vfm-strip-indent="">',
    '</code></pre></div>',
    withoutIndent,
  ],
  [
    'removes indentation with `data-vfm-strip-indent` on an ancestor inside `data-vfm-no-strip-indent`',
    '<div data-vfm-no-strip-indent=""><div data-vfm-strip-indent=""><pre><code data-vfm-src="app.js#L2-L4">',
    '</code></pre></div></div>',
    withoutIndent,
  ],
  [
    'keeps indentation with `data-vfm-no-strip-indent` inside `data-vfm-strip-indent`',
    '<div data-vfm-no-strip-indent=""><div data-vfm-strip-indent=""><pre data-vfm-no-strip-indent=""><code data-vfm-src="app.js#L2-L4">',
    '</code></pre></div></div>',
    withIndent,
  ],
  [
    'removes indentation when one element has both attributes',
    '<pre data-vfm-no-strip-indent="" data-vfm-strip-indent=""><code data-vfm-src="app.js#L2-L4">',
    '</code></pre>',
    withoutIndent,
  ],
  [
    'removes indentation with `data-vfm-strip-indent` alone',
    '<pre data-vfm-strip-indent=""><code data-vfm-src="app.js#L2-L4">',
    '</code></pre>',
    withoutIndent,
  ],
] as const) {
  test(name, () => {
    assert.strictEqual(
      transform(`${start}${end}`, new VFile({ path: '/work/input.md' }), {
        fileSystem: nestedFileSystem,
      }),
      `${start}${loaded}${end}`,
    );
  });
}

test('does not carry `data-vfm-no-strip-indent` over to a following code block', () => {
  assert.strictEqual(
    transform(
      '<pre><code data-vfm-src="app.js#L3" data-vfm-no-strip-indent=""></code></pre><pre><code data-vfm-src="app.js#L3"></code></pre>',
      new VFile({ path: '/work/input.md' }),
      { fileSystem: nestedFileSystem },
    ),
    '<pre><code data-vfm-src="app.js#L3" data-vfm-no-strip-indent="">    y();</code></pre><pre><code data-vfm-src="app.js#L3">y();</code></pre>',
  );
});

for (const [name, stripIndent, start, end, loaded] of [
  [
    'keeps indentation without attributes when `stripIndent` is `false`',
    false,
    '<pre><code data-vfm-src="app.js#L2-L4">',
    '</code></pre>',
    withIndent,
  ],
  [
    'removes indentation with `data-vfm-strip-indent` when `stripIndent` is `false`',
    false,
    '<div data-vfm-strip-indent=""><pre><code data-vfm-src="app.js#L2-L4">',
    '</code></pre></div>',
    withoutIndent,
  ],
  [
    'removes indentation without attributes when `stripIndent` is `true`',
    true,
    '<pre><code data-vfm-src="app.js#L2-L4">',
    '</code></pre>',
    withoutIndent,
  ],
  [
    'keeps indentation with `data-vfm-no-strip-indent` when `stripIndent` is `true`',
    true,
    '<div data-vfm-no-strip-indent=""><pre><code data-vfm-src="app.js#L2-L4">',
    '</code></pre></div>',
    withIndent,
  ],
] as const) {
  test(name, () => {
    assert.strictEqual(
      transform(`${start}${end}`, new VFile({ path: '/work/input.md' }), {
        fileSystem: nestedFileSystem,
        stripIndent,
      }),
      `${start}${loaded}${end}`,
    );
  });
}

test('`CodeSrcLoaderOptionsSchema` accepts a boolean `stripIndent`', () => {
  assert.ok(v.is(CodeSrcLoaderOptionsSchema, { stripIndent: true }));
  assert.ok(v.is(CodeSrcLoaderOptionsSchema, { stripIndent: false }));
});

test('`CodeSrcLoaderOptionsSchema` rejects a non-boolean `stripIndent`', () => {
  assert.ok(!v.is(CodeSrcLoaderOptionsSchema, { stripIndent: 'false' }));
});

test('`CodeSrcLoaderSerializableOptionsSchema` accepts an optional `stripIndent`', () => {
  assert.ok(
    v.is(CodeSrcLoaderSerializableOptionsSchema, { stripIndent: false }),
  );
  assert.ok(v.is(CodeSrcLoaderSerializableOptionsSchema, {}));
});

test('`FileSystemOptionsSchema` accepts a file system and rejects one without `readFileSync`', () => {
  assert.ok(
    v.is(FileSystemOptionsSchema, { fileSystem: { readFileSync: () => '' } }),
  );
  assert.ok(!v.is(FileSystemOptionsSchema, { fileSystem: {} }));
});

test('`CodeSrcLoaderOptionsSchema` keeps the file system as given', () => {
  const fileSystem: FileSystem = { readFileSync: () => '' };
  assert.strictEqual(
    v.parse(CodeSrcLoaderOptionsSchema, { fileSystem }).fileSystem,
    fileSystem,
  );
});

test('`CodeSrcLoaderOptionsSchema` accepts options without `fileSystem`', () => {
  assert.deepStrictEqual(v.parse(CodeSrcLoaderOptionsSchema, {}), {});
});

test('`CodeSrcLoaderOptionsSchema` rejects a file system without `readFileSync`', () => {
  assert.throws(() => v.parse(CodeSrcLoaderOptionsSchema, { fileSystem: {} }));
});
