import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stringify } from '../src/index.ts';
import { type Metadata, readMetadata } from '../src/plugins/metadata.ts';

test('Read all', () => {
  const received = readMetadata(
    `---
id: 'my-page'
lang: 'ja'
dir: 'ltr'
class: 'my-class'
title: 'Title'
html:
  data-color-mode: 'dark'
  data-light-theme: 'light'
  data-dark-theme: 'dark'
body:
  id: 'body'
  class: 'body'
base:
  target: '_top'
  href: 'https://www.example.com/'
meta:
  - name: 'theme-color'
    media: '(prefers-color-scheme: light)'
    content: 'red'
  - name: 'theme-color'
    media: '(prefers-color-scheme: dark)'
    content: 'darkred'
link:
  - rel: 'stylesheet'
    type: 'text/css'
    href: 'sample1.css'
  - rel: 'stylesheet'
    type: 'text/css'
    href: 'sample2.css'
script:
  - type: 'text/javascript'
    src: 'sample1.js'
  - type: 'text/javascript'
    src: 'sample2.js'
vfm:
  partial: true
  lineBreaks: hard
  theme: 'theme.css'
author: 'Author'
other-meta1: 'other1'
other-meta2: 'other2'
---

`,
  );
  const expected: Metadata = {
    id: 'my-page',
    lang: 'ja',
    dir: 'ltr',
    class: 'my-class',
    title: 'Title',
    html: [
      { name: 'data-color-mode', value: 'dark' },
      { name: 'data-light-theme', value: 'light' },
      { name: 'data-dark-theme', value: 'dark' },
    ],
    body: [
      { name: 'id', value: 'body' },
      { name: 'class', value: 'body' },
    ],
    base: [
      { name: 'target', value: '_top' },
      { name: 'href', value: 'https://www.example.com/' },
    ],
    meta: [
      [
        { name: 'name', value: 'theme-color' },
        { name: 'media', value: '(prefers-color-scheme: light)' },
        { name: 'content', value: 'red' },
      ],
      [
        { name: 'name', value: 'theme-color' },
        { name: 'media', value: '(prefers-color-scheme: dark)' },
        { name: 'content', value: 'darkred' },
      ],
      [
        { name: 'name', value: 'author' },
        { name: 'content', value: 'Author' },
      ],
      [
        { name: 'name', value: 'other-meta1' },
        { name: 'content', value: 'other1' },
      ],
      [
        { name: 'name', value: 'other-meta2' },
        { name: 'content', value: 'other2' },
      ],
    ],
    link: [
      [
        { name: 'rel', value: 'stylesheet' },
        { name: 'type', value: 'text/css' },
        { name: 'href', value: 'sample1.css' },
      ],
      [
        { name: 'rel', value: 'stylesheet' },
        { name: 'type', value: 'text/css' },
        { name: 'href', value: 'sample2.css' },
      ],
    ],
    script: [
      [
        { name: 'type', value: 'text/javascript' },
        { name: 'src', value: 'sample1.js' },
      ],
      [
        { name: 'type', value: 'text/javascript' },
        { name: 'src', value: 'sample2.js' },
      ],
    ],
    vfm: {
      partial: true,
      lineBreaks: 'hard',
      toc: false,
      theme: 'theme.css',
      assignIdToFigcaption: false,
      footnote: undefined,
    },
  };

  assert.deepStrictEqual(received, expected);
});

for (const value of [
  'paragraph',
  'figure',
  'figure-with-figcaption',
] as const) {
  test(`captionlessImagePolicy is removed and ignored: ${value}`, () => {
    const md = `---\nvfm:\n  captionlessImagePolicy: ${value}\n---\n\n![](a.png)\n`;
    const { vfm } = readMetadata(md);
    assert.ok(vfm !== undefined);
    assert.ok(!('captionlessImagePolicy' in vfm));
    assert.strictEqual(
      stringify(md, { partial: true }),
      '<figure><img src="a.png" alt=""><figcaption aria-hidden="true"></figcaption></figure>',
    );
  });
}

for (const value of [
  'align-attribute',
  'align-class',
  'align-style',
] as const) {
  test(`table.cell: accepts ${value}`, () => {
    const received = readMetadata(
      `---\nvfm:\n  table:\n    cell: ${value}\n---\n`,
    );
    assert.strictEqual(received.vfm?.table?.cell, value);
  });
}

for (const [label, value] of [
  ['unknown string', 'inline-style'],
  ['boolean', true],
  ['number', 1],
] as const) {
  test(`table.cell: ${label} falls back to undefined`, () => {
    const received = readMetadata(
      `---\nvfm:\n  table:\n    cell: ${JSON.stringify(value)}\n---\n`,
    );
    assert.strictEqual(received.vfm?.table?.cell, undefined);
  });
}

test('Title from heading', () => {
  const received = readMetadata(
    `# Heading Title with {Ruby|ルビ} and <mark>HTML tag</mark>`,
  );
  const expected = 'Heading Title with Ruby and HTML tag';

  assert.strictEqual(received.title, expected);
});

test('Title from heading with frontmatter', () => {
  const received = readMetadata(
    `---
title: 'Title'
---

# Heading Title
`,
  );
  const expected = 'Title';

  assert.strictEqual(received.title, expected);
});

test('All documents', () => {
  const md = `---
id: 'my-page'
lang: 'ja'
dir: 'ltr'
class: 'my-class'
title: 'Title'
html:
  data-color-mode: 'dark'
  data-light-theme: 'light'
  data-dark-theme: 'dark'
body:
  id: 'body'
  class: 'foo bar'
base:
  target: '_top'
  href: 'https://www.example.com/'
meta:
  - name: 'theme-color'
    media: '(prefers-color-scheme: light)'
    content: 'red'
  - name: 'theme-color'
    media: '(prefers-color-scheme: dark)'
    content: 'darkred'
link:
  - rel: 'stylesheet'
    type: 'text/css'
    href: 'sample1.css'
  - rel: 'stylesheet'
    type: 'text/css'
    href: 'sample2.css'
script:
  - type: 'text/javascript'
    src: 'sample1.js'
  - type: 'text/javascript'
    src: 'sample2.js'
author: 'Author'
vfm:
  theme: 'theme.css'
---

Text
`;

  const received = stringify(md);
  const expected = `<!doctype html>
<html data-color-mode="dark" data-light-theme="light" data-dark-theme="dark" id="my-page" lang="ja" dir="ltr" class="my-class">
<head>
<meta charset="utf-8">
<title>Title</title>
<base target="_top" href="https://www.example.com/">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="red">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="darkred">
<meta name="author" content="Author">

<link rel="stylesheet" type="text/css" href="sample1.css">
<link rel="stylesheet" type="text/css" href="sample2.css">

<script type="text/javascript" src="sample1.js"></script>
<script type="text/javascript" src="sample2.js"></script>
</head>
<body id="body" class="my-class foo bar">
<p>Text</p>
</body>
</html>
`;
  assert.strictEqual(received, expected);
});

test('If the value is null or empty string, it will be an empty string', () => {
  const md = `---
id:
lang:
dir: ""
class:
title: ""
html:
  data-color-mode:
  data-light-theme:
  data-dark-theme:
body:
  id:
  class:
base:
  target:
  href:
meta:
  - name:
    media:
    content:
  - name:
    media:
    content:
link:
  - rel:
    type:
    href:
  - rel:
    type:
    href:
script:
  - type:
    src:
  - type:
    src:
author:
---

Text
  `;

  const received = stringify(md);
  const expected = `<!doctype html>
<html data-color-mode="" data-light-theme="" data-dark-theme="" id="" lang="" dir="" class="">
<head>
<meta charset="utf-8">
<title></title>
<base target="" href="">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="" media="" content="">
<meta name="" media="" content="">
<meta name="author" content="">

<link rel="" type="" href="">
<link rel="" type="" href="">

<script type="" src=""></script>
<script type="" src=""></script>
</head>
<body id="" class="">
<p>Text</p>
</body>
</html>
`;
  assert.strictEqual(received, expected);
});

test('Specify null or empty string for Object', () => {
  const md = `---
html: ''
meta:
  -
vfm:
---
`;
  const received = stringify(md);
  const expected = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body>
</body>
</html>
`;
  assert.strictEqual(received, expected);
});

test('Style from options', () => {
  const md = `---
link:
  - rel: 'stylesheet'
    type: 'text/css'
    href: 'sample1.css'
---
`;
  const received = stringify(md, { style: 'sample2.css' });
  const expected = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">

<link rel="stylesheet" type="text/css" href="sample1.css">
<link rel="stylesheet" type="text/css" href="sample2.css">
</head>
<body>
</body>
</html>
`;
  assert.strictEqual(received, expected);
});

test('Styles from options (String)', () => {
  const md = ``;
  const received = stringify(md, { style: 'sample.css' });
  const expected = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">

<link rel="stylesheet" type="text/css" href="sample.css">
</head>
<body>
</body>
</html>
`;
  assert.strictEqual(received, expected);
});

test('Styles from options (String[])', () => {
  const md = ``;
  const received = stringify(md, { style: ['sample1.css', 'sample2.css'] });
  const expected = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">

<link rel="stylesheet" type="text/css" href="sample1.css">
<link rel="stylesheet" type="text/css" href="sample2.css">
</head>
<body>
</body>
</html>
`;
  assert.strictEqual(received, expected);
});

test('Styles from options with frontmatter', () => {
  const md = `---
link:
  - rel: 'stylesheet'
    type: 'text/css'
    href: 'sample1.css'
---
`;
  const received = stringify(md, { style: ['sample2.css', 'sample3.css'] });
  const expected = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">

<link rel="stylesheet" type="text/css" href="sample1.css">
<link rel="stylesheet" type="text/css" href="sample2.css">
<link rel="stylesheet" type="text/css" href="sample3.css">
</head>
<body>
</body>
</html>
`;
  assert.strictEqual(received, expected);
});

test('Do not convert date and time', () => {
  const md = `---
date: 2021-06-27
date2: "2021-06-27"
---`;
  const received = stringify(md);
  const expected = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="date" content="2021-06-27">
<meta name="date2" content="2021-06-27">
</head>
<body>
</body>
</html>
`;
  assert.strictEqual(received, expected);
});

test('Reserved for future use, `style` and `head`', () => {
  const md = `---
style: |
  @media {
    p {
      color: blue;
    }
  }
head: |
  <meta name="sample-meta1" content="meta1">
  <meta name="sample-meta2" content="meta2">
---`;
  const received = stringify(md);
  const expected = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body>
</body>
</html>
`;
  assert.strictEqual(received, expected);
});

test('vfm.partial: true', () => {
  const md = `---
vfm:
  partial: true
---

Text
`;
  const received = stringify(md, { partial: false });
  const expected = `<p>Text</p>`;
  assert.strictEqual(received, expected);
});

test('vfm.lineBreaks: hard', () => {
  const md = `---
vfm:
  lineBreaks: hard
---

Text
Text
`;
  const received = stringify(md, { lineBreaks: 'soft' });
  const expected = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body>
<p>Text<br>
Text</p>
</body>
</html>
`;
  assert.strictEqual(received, expected);
});

test('vfm.lineBreaks: the object form with `ignore`', () => {
  const md = `---
lang: ja
vfm:
  partial: true
  lineBreaks:
    mode: east-asian
    ignore: .verse
---

<div class="verse">

古池や
蛙飛びこむ

</div>

本文
続き
`;
  assert.deepStrictEqual(readMetadata(md).vfm?.lineBreaks, {
    mode: 'east-asian',
    ignore: '.verse',
  });
  assert.strictEqual(
    stringify(md),
    '<div class="verse">\n<p>古池や\n蛙飛びこむ</p>\n</div>\n<p>本文続き</p>',
  );
});

test('vfm.lineBreaks: an invalid value is ignored', () => {
  const md = `---
vfm:
  partial: true
  lineBreaks: cjk
---

本文
続き
`;
  const { vfm } = readMetadata(md);
  assert.ok(vfm !== undefined);
  assert.ok(!('lineBreaks' in vfm));
  assert.strictEqual(stringify(md), '<p>本文続き</p>');
  assert.strictEqual(
    stringify(md, { lineBreaks: 'soft' }),
    '<p>本文\n続き</p>',
  );
});

test('vfm.hardLineBreaks is removed and ignored', () => {
  const md = `---
vfm:
  partial: true
  hardLineBreaks: true
---

Text
Text
`;
  const { vfm } = readMetadata(md);
  assert.ok(vfm !== undefined);
  assert.ok(!('hardLineBreaks' in vfm));
  assert.strictEqual(stringify(md), '<p>Text\nText</p>');
});

test('vfm.disableFormatHtml is removed and ignored', () => {
  const md = `---
vfm:
  disableFormatHtml: false
---

Text
`;
  const { vfm } = readMetadata(md);
  assert.ok(vfm !== undefined);
  assert.ok(!('disableFormatHtml' in vfm));

  const received = stringify(md);
  const expected = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body>
<p>Text</p>
</body>
</html>
`;
  assert.strictEqual(received, expected);
});

for (const value of ['mathjax', 'mathml'] as const) {
  test(`vfm.mathRenderer is removed and ignored: ${value}`, () => {
    const md = `---\nvfm:\n  partial: true\n  mathRenderer: ${value}\n---\n\n$x = y$\n`;
    const { vfm } = readMetadata(md);
    assert.ok(vfm !== undefined);
    assert.ok(!('mathRenderer' in vfm));
    assert.strictEqual(
      stringify(md),
      '<p><math><mrow><mi>x</mi><mo>=</mo><mi>y</mi></mrow></math></p>',
    );
  });
}

test('vfm.languagesWithoutPreClass overrides the option', () => {
  const md = `---\nvfm:\n  partial: true\n  languagesWithoutPreClass:\n    - text\n---\n\n\`\`\`\na\n\`\`\`\n`;
  assert.deepStrictEqual(readMetadata(md).vfm?.languagesWithoutPreClass, [
    'text',
  ]);
  assert.strictEqual(
    stringify(md, { languagesWithoutPreClass: ['js'] }),
    '<pre><code class="language-text">a</code></pre>',
  );
});

test('vfm.wrapCodeLines overrides the option', () => {
  const md = `---\nvfm:\n  partial: true\n  wrapCodeLines: true\n---\n\n\`\`\`text\na\n\`\`\`\n`;
  assert.strictEqual(readMetadata(md).vfm?.wrapCodeLines, true);
  assert.strictEqual(
    stringify(md, { wrapCodeLines: false }),
    '<pre class="language-text"><code class="language-text"><span class="code-line">a</span></code></pre>',
  );
});

test('vfm.insertCodeBreakMarker overrides the option', () => {
  const md = `---\nvfm:\n  partial: true\n  insertCodeBreakMarker:\n    breakAtEm: 2\n    markEm: 0\n---\n\n\`\`\`text\nabcde\n\`\`\`\n`;
  assert.deepStrictEqual(readMetadata(md).vfm?.insertCodeBreakMarker, {
    breakAtEm: 2,
    markEm: 0,
  });
  assert.strictEqual(
    stringify(md, { insertCodeBreakMarker: { breakAtEm: 40, markEm: 0 } }),
    '<pre class="language-text"><code class="language-text">abcd<span class="code-break-marker"></span>e</code></pre>',
  );
});

for (const value of [true, false] as const) {
  test(`vfm.math is removed and ignored: ${value}`, () => {
    const md = `---\nvfm:\n  partial: true\n  math: ${value}\n---\n\n$x = y$\n`;
    const { vfm } = readMetadata(md);
    assert.ok(vfm !== undefined);
    assert.ok(!('math' in vfm));
    assert.strictEqual(
      stringify(md),
      '<p><math><mrow><mi>x</mi><mo>=</mo><mi>y</mi></mrow></math></p>',
    );
  });
}

test('Merge `class` properties', () => {
  const md = `---
class: "root"
html:
  class: "html"
body:
  class: "foo bar"
---
`;
  const received = stringify(md);
  const expected = `<!doctype html>
<html class="root html">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body class="root foo bar">
</body>
</html>
`;
  assert.strictEqual(received, expected);
});

test('Merge `class` properties that share classes', () => {
  const md = `---
class: "root shared"
html:
  data-a: "a"
  class: "shared html root"
  data-b: "b"
body:
  class: "foo  foo shared"
---
`;
  const received = stringify(md);
  const expected = `<!doctype html>
<html data-a="a" class="root shared html" data-b="b">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body class="root shared foo">
</body>
</html>
`;
  assert.strictEqual(received, expected);
});

test('Excludes key', () => {
  const md = `---
title: "Title"
tags: ["Foo", "Bar"]
---
`;
  const received = readMetadata(md, ['tags']);
  const expected: Metadata = {
    title: 'Title',
    custom: {
      tags: ['Foo', 'Bar'],
    },
  };
  assert.deepStrictEqual(received, expected);
});

test('Overwrite key with excludes', () => {
  const md = `---
title: ["Foo", "Bar"]
---
`;
  const received = readMetadata(md, ['title']);
  const expected: Metadata = {
    custom: {
      title: ['Foo', 'Bar'],
    },
  };
  assert.deepStrictEqual(received, expected);
});

test('Exclude attribute syntax in title heading', () => {
  const md = '# Foo {.bar}';
  const received = readMetadata(md);
  const expected: Metadata = {
    title: 'Foo',
  };
  assert.deepStrictEqual(received, expected);
});

test('vfm: per-entry fallback keeps unrelated valid options when one is invalid', () => {
  // `parseFigcaptionAsInline: "yes"` is invalid (string instead of boolean).
  // The other three fields are well-formed. Expectation: the invalid field
  // falls back to its default (absent here, since `parseFigcaptionAsInline`
  // has no defaults entry), while the valid fields still apply. Whole-object
  // reject would discard `partial`, `lineBreaks`, and `theme` together with
  // `parseFigcaptionAsInline`, which is a regression vs. the pre-schema
  // hand-rolled `readSettings`.
  const received = readMetadata(`---
vfm:
  parseFigcaptionAsInline: "yes"
  partial: true
  lineBreaks: hard
  theme: "theme.css"
---
`);
  const expected: Metadata['vfm'] = {
    toc: false,
    assignIdToFigcaption: false,
    footnote: undefined,
    partial: true,
    lineBreaks: 'hard',
    theme: 'theme.css',
  };
  assert.deepStrictEqual(received.vfm, expected);
});

test('vfm.toc: [[toc]] in the body does not change the metadata', () => {
  // Parity with the remark 8 version, where the `[[toc]]` detection in the
  // metadata processor never ran (see the `mdast` plugin in metadata.ts).
  // `vfm.toc` is set only by the frontmatter; `[[toc]]` is plain text (#331).
  assert.deepStrictEqual(readMetadata('# Title\n\n[[toc]]\n\nText.'), {
    title: 'Title',
  });
  const received = readMetadata(`---
vfm:
  partial: true
---
[[toc id="toc"]]
`);
  assert.strictEqual(received.vfm?.toc, false);
  assert.strictEqual(received.vfm?.partial, true);
});
