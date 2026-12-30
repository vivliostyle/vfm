import { VFile } from 'vfile';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stringify, VFM } from '../src/index.ts';

// Switch-logic tests for VFM's footnote dispatcher. Per-mode HTML output
// behaviour lives in the dedicated packages:
//   @vivliostyle/remark-footnote-pandoc
//   @vivliostyle/remark-footnote-dpub
//   @vivliostyle/remark-footnote-gcpm
// What is exercised here is VFM-specific: default-mode resolution,
// `footnote` string-vs-object normalization, `vfm.footnote` frontmatter
// pickup, and full-pipeline integration (heading, section, document
// wrapping) around the footnote output.

test('dpub: used by default', () => {
  const md = `Reference[^1].

[^1]: Footnote content`;
  const received = stringify(md, { partial: true });
  const expected = `<p>Reference<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>Footnote content</aside>`;
  assert.strictEqual(received, expected);
});

test('"dpub" string behaves like default', () => {
  const md = `Reference[^1].

[^1]: Footnote content`;
  const asDefault = stringify(md, { partial: true });
  const asDpub = stringify(md, {
    partial: true,
    footnote: 'dpub',
  });
  assert.strictEqual(asDpub, asDefault);
});

test('"pandoc" string outputs the endnote section', () => {
  const md = `Reference[^1].

[^1]: Footnote content`;
  const received = stringify(md, { partial: true, footnote: 'pandoc' });
  const expected = `<p>Reference<a href="#fn1" class="footnote-ref" id="fnref1" role="doc-noteref"><sup>1</sup></a>.</p>
<section id="footnotes" class="footnotes footnotes-end-of-document" role="doc-endnotes">
<hr>
<ol>
<li id="fn1"><p>Footnote content<a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p></li>
</ol>
</section>`;
  assert.strictEqual(received, expected);
});

test('"gcpm" string behaves like { mode: "gcpm" }', () => {
  const md = `Reference[^1].

[^1]: Footnote content`;
  const asObject = stringify(md, {
    partial: true,
    footnote: { mode: 'gcpm' },
  });
  const asString = stringify(md, {
    partial: true,
    footnote: 'gcpm',
  });
  assert.strictEqual(asString, asObject);
});

test('gcpm: via frontmatter', () => {
  const md = `---
vfm:
  footnote: gcpm
---

Text with footnote[^1].

[^1]: Footnote via frontmatter`;
  const received = stringify(md, { partial: true });
  assert.ok(
    received.includes('<span class="footnote" id="fn-1" role="doc-footnote">'),
  );
  assert.ok(!received.includes('class="footnotes"'));
});

test('gcpm: custom properties via frontmatter', () => {
  const md = `---
vfm:
  footnote:
    mode: gcpm
    body:
      class: my-footnote
      data-type: note
---

Text with footnote[^1].

[^1]: Footnote via frontmatter props`;
  const received = stringify(md, { partial: true });
  assert.ok(
    received.includes(
      '<span id="fn-1" role="doc-footnote" class="my-footnote" data-type="note">',
    ),
  );
  assert.ok(received.includes('Footnote via frontmatter props'));
  assert.ok(!received.includes('class="footnotes"'));
});

test('dpub: via frontmatter', () => {
  const md = `---
vfm:
  footnote: dpub
---

Text with footnote[^1].

[^1]: Footnote via frontmatter`;
  const received = stringify(md, { partial: true });
  const expected = `<p>Text with footnote<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>Footnote via frontmatter</aside>`;
  assert.strictEqual(received, expected);
});

test('Heading title and section id without the footnote call', () => {
  const md = '# Test[^1]\n\n[^1]: Note';
  const received = stringify(md);
  const expected = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>Test</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body>
<section class="level1"><h1 id="test">Test<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></h1><aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>Note</aside></section>
</body>
</html>
`;
  assert.strictEqual(received, expected);
});

const multiBlockMd = `Reference[^1].

[^1]: First paragraph.

    Second paragraph.`;

for (const mode of ['dpub', 'gcpm'] as const) {
  test(`${mode}: reports a warning on the file for omitted footnote content`, () => {
    const file = VFM({ footnote: mode }).processSync(
      new VFile({ path: '/work/input.md', value: multiBlockMd }),
    );
    assert.deepStrictEqual(file.messages.map(String), [
      `/work/input.md:5:5-5:22: Footnote content after the first paragraph is omitted in \`${mode}\` mode`,
    ]);
    assert.strictEqual(file.messages[0]?.fatal, false);
  });
}

test('pandoc: reports no warning for a multi-block footnote', () => {
  const file = VFM({ footnote: 'pandoc' }).processSync(
    new VFile({ path: '/work/input.md', value: multiBlockMd }),
  );
  assert.deepStrictEqual(file.messages, []);
});

const multiBlockWithBlockContent = `<p>Reference<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a><p>First paragraph.</p>
<p>Second paragraph.</p></aside>`;

test('dpub: `allowBlockContent` via options outputs every block without a warning', () => {
  const file = VFM({
    partial: true,
    footnote: { mode: 'dpub', allowBlockContent: true },
  }).processSync(new VFile({ path: '/work/input.md', value: multiBlockMd }));
  assert.strictEqual(String(file), multiBlockWithBlockContent);
  assert.deepStrictEqual(file.messages, []);
});

test('dpub: `allowBlockContent` via frontmatter', () => {
  const md = `---
vfm:
  footnote:
    mode: dpub
    allowBlockContent: true
---

${multiBlockMd}`;
  assert.strictEqual(
    stringify(md, { partial: true }),
    multiBlockWithBlockContent,
  );
});

for (const [name, md, html] of [
  ['in a paragraph', 'a^[b]', '<p>a^[b]</p>'],
  ['around a link', 'a^[see [b](c)]', '<p>a^[see <a href="c">b</a>]</p>'],
] as const) {
  for (const footnote of ['pandoc', 'dpub', 'gcpm'] as const) {
    test(`\`^[...]\` stays as text ${name}: ${footnote}`, () => {
      assert.strictEqual(stringify(md, { partial: true, footnote }), html);
    });
  }
}
