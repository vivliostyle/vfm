import rehypeFormat from 'rehype-format';
import rehypeStringify from 'rehype-stringify';
import { mdast as footnoteInline } from '@vivliostyle/remark-footnote-inline-next';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { expect, test } from 'vitest';
import { createPandocFootnotePlugin } from '../src/index.js';

/**
 * Render Markdown through the footnote-relevant subset of the VFM pipeline so
 * the plugin can be exercised in isolation. Output is partial (no `<head>` /
 * `<body>`), matching the expected strings migrated verbatim from
 * `vfm/tests/footnotes.test.ts`.
 * @param md - Markdown source.
 * @param options - Pass `format: false` to skip `rehype-format` and keep the
 *   plugin's raw HTML output.
 * @returns HTML.
 */
const stringify = (md: string, { format = true } = {}): string => {
  const { toHastHandlers, hastTransformer } = createPandocFootnotePlugin();
  return String(
    unified()
      .use([
        remarkParse,
        remarkGfm,
        footnoteInline,
        [
          remarkRehype,
          {
            allowDangerousHtml: true,
            handlers: Object.fromEntries(
              Object.entries(toHastHandlers).filter(([, v]) => v !== undefined),
            ),
          },
        ],
        hastTransformer,
        ...(format ? [rehypeFormat] : []),
        rehypeStringify,
      ])
      .processSync(md),
  );
};

test('Footnotes', () => {
  const md = `VFM is developed in the GitHub repository[^1].

[^1]: [VFM](https://github.com/vivliostyle/vfm)`;
  const received = stringify(md);
  const expected = `
<p>VFM is developed in the GitHub repository<a href="#fn1" class="footnote-ref" id="fnref1" role="doc-noteref"><sup>1</sup></a>.</p>
<section id="footnotes" class="footnotes footnotes-end-of-document" role="doc-endnotes">
  <hr>
  <ol>
    <li id="fn1">
      <p><a href="https://github.com/vivliostyle/vfm">VFM</a><a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p>
    </li>
  </ol>
</section>
`;
  expect(received).toBe(expected);
});

test('Inline', () => {
  const md = `Footnotes can also be written inline^[This part is a footnote.].`;
  const received = stringify(md);
  const expected = `
<p>Footnotes can also be written inline<a href="#fn1" class="footnote-ref" id="fnref1" role="doc-noteref"><sup>1</sup></a>.</p>
<section id="footnotes" class="footnotes footnotes-end-of-document" role="doc-endnotes">
  <hr>
  <ol>
    <li id="fn1">
      <p>This part is a footnote.<a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p>
    </li>
  </ol>
</section>
`;
  expect(received).toBe(expected);
});

test('Multiple', () => {
  const md = `VFM is developed in the GitHub repository[^1].
Issues are managed on GitHub[^Issues].
Footnotes can also be written inline^[This part is a footnote.].

[^1]: [VFM](https://github.com/vivliostyle/vfm)

[^Issues]: [Issues](https://github.com/vivliostyle/vfm/issues)
`;
  const received = stringify(md);
  const expected = `
<p>
  VFM is developed in the GitHub repository<a href="#fn1" class="footnote-ref" id="fnref1" role="doc-noteref"><sup>1</sup></a>.
  Issues are managed on GitHub<a href="#fn2" class="footnote-ref" id="fnref2" role="doc-noteref"><sup>2</sup></a>.
  Footnotes can also be written inline<a href="#fn3" class="footnote-ref" id="fnref3" role="doc-noteref"><sup>3</sup></a>.
</p>
<section id="footnotes" class="footnotes footnotes-end-of-document" role="doc-endnotes">
  <hr>
  <ol>
    <li id="fn1">
      <p><a href="https://github.com/vivliostyle/vfm">VFM</a><a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p>
    </li>
    <li id="fn2">
      <p><a href="https://github.com/vivliostyle/vfm/issues">Issues</a><a href="#fnref2" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p>
    </li>
    <li id="fn3">
      <p>This part is a footnote.<a href="#fnref3" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p>
    </li>
  </ol>
</section>
`;
  expect(received).toBe(expected);
});

test('same footnote referenced from multiple locations', () => {
  const md = `Aaa[^a] bbb[^b].

Ccc aaa[^a].

[^a]: Aaaaaa
[^b]: Bbbbbb`;
  const received = stringify(md);
  const expected = `
<p>Aaa<a href="#fn1" class="footnote-ref" id="fnref1" role="doc-noteref"><sup>1</sup></a> bbb<a href="#fn2" class="footnote-ref" id="fnref2" role="doc-noteref"><sup>2</sup></a>.</p>
<p>Ccc aaa<a href="#fn1" class="footnote-ref" id="fnref1-1" role="doc-noteref"><sup>1</sup></a>.</p>
<section id="footnotes" class="footnotes footnotes-end-of-document" role="doc-endnotes">
  <hr>
  <ol>
    <li id="fn1">
      <p>Aaaaaa<a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a><a href="#fnref1-1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p>
    </li>
    <li id="fn2">
      <p>Bbbbbb<a href="#fnref2" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p>
    </li>
  </ol>
</section>
`;
  expect(received).toBe(expected);
});

// https://github.com/vivliostyle/vfm/issues/197
test('issue #197: multiple references to the same definition link to the same note', () => {
  const md = `VFM は GitHub リポジトリで開発しています[^1].
イシューは GitHub で管理します[^イシュー].
脚注[^1]は行の中に記述することもできます^[この部分が脚注です。].

[^1]: [VFM](https://github.com/vivliostyle/vfm)

[^イシュー]: [イシュー](https://github.com/vivliostyle/vfm/issues)`;
  const received = stringify(md, { format: false });
  const expected = `<p>VFM は GitHub リポジトリで開発しています<a href="#fn1" class="footnote-ref" id="fnref1" role="doc-noteref"><sup>1</sup></a>.
イシューは GitHub で管理します<a href="#fn2" class="footnote-ref" id="fnref2" role="doc-noteref"><sup>2</sup></a>.
脚注<a href="#fn1" class="footnote-ref" id="fnref1-1" role="doc-noteref"><sup>1</sup></a>は行の中に記述することもできます<a href="#fn3" class="footnote-ref" id="fnref3" role="doc-noteref"><sup>3</sup></a>.</p>
<section id="footnotes" class="footnotes footnotes-end-of-document" role="doc-endnotes">
<hr>
<ol>
<li id="fn1"><p><a href="https://github.com/vivliostyle/vfm">VFM</a><a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a><a href="#fnref1-1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p></li>
<li id="fn2"><p><a href="https://github.com/vivliostyle/vfm/issues">イシュー</a><a href="#fnref2" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p></li>
<li id="fn3"><p>この部分が脚注です。<a href="#fnref3" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p></li>
</ol>
</section>`;
  expect(received).toBe(expected);
});

test('matches Pandoc line breaks in the footnotes section', () => {
  const md = `Text[^1].

[^1]: First paragraph.

    Second paragraph.`;
  const received = stringify(md, { format: false });
  const expected = `<p>Text<a href="#fn1" class="footnote-ref" id="fnref1" role="doc-noteref"><sup>1</sup></a>.</p>
<section id="footnotes" class="footnotes footnotes-end-of-document" role="doc-endnotes">
<hr>
<ol>
<li id="fn1"><p>First paragraph.</p>
<p>Second paragraph.<a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p></li>
</ol>
</section>`;
  expect(received).toBe(expected);
});

test('places the backlink after a non-paragraph last block', () => {
  const md = `Text[^1].

[^1]: note

    - item`;
  const received = stringify(md, { format: false });
  expect(received).toContain(`<li id="fn1"><p>note</p>
<ul>
<li>item</li>
</ul>
<a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></li>`);
});

test('renders a footnote reference inside a definition as a link to its note', () => {
  const md = `Text[^1].

[^1]: see[^2] and self[^1]

[^2]: two`;
  const received = stringify(md, { format: false });
  expect(received)
    .toContain(`<li id="fn1"><p>see<a href="#fn2" class="footnote-ref" id="fnref2" role="doc-noteref"><sup>2</sup></a> and self<a href="#fn1" class="footnote-ref" id="fnref1-1" role="doc-noteref"><sup>1</sup></a><a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a><a href="#fnref1-1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p></li>
<li id="fn2"><p>two<a href="#fnref2" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p></li>`);
});

test('assigns a separate number to a footnote nested in an inline footnote', () => {
  const md = `Text^[outer ^[inner] end].`;
  const received = stringify(md, { format: false });
  expect(received)
    .toContain(`<li id="fn1"><p>outer <a href="#fn2" class="footnote-ref" id="fnref2" role="doc-noteref"><sup>2</sup></a> end<a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p></li>
<li id="fn2"><p>inner<a href="#fnref2" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p></li>`);
});

test('raw HTML in a reference footnote', () => {
  const md = `Text[^1].

[^1]: Press <kbd>K</kbd>`;
  const received = stringify(md);
  const expected = `
<p>Text<a href="#fn1" class="footnote-ref" id="fnref1" role="doc-noteref"><sup>1</sup></a>.</p>
<section id="footnotes" class="footnotes footnotes-end-of-document" role="doc-endnotes">
  <hr>
  <ol>
    <li id="fn1">
      <p>Press <kbd>K</kbd><a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p>
    </li>
  </ol>
</section>
`;
  expect(received).toBe(expected);
});

test('raw HTML in an inline footnote', () => {
  const md = `Text^[Press <kbd>K</kbd>].`;
  const received = stringify(md);
  const expected = `
<p>Text<a href="#fn1" class="footnote-ref" id="fnref1" role="doc-noteref"><sup>1</sup></a>.</p>
<section id="footnotes" class="footnotes footnotes-end-of-document" role="doc-endnotes">
  <hr>
  <ol>
    <li id="fn1">
      <p>Press <kbd>K</kbd><a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p>
    </li>
  </ol>
</section>
`;
  expect(received).toBe(expected);
});

test('unclosed raw HTML ends with the footnote content', () => {
  const md = `First^[<b>one] and second^[two].`;
  const received = stringify(md);
  expect(received).toContain(
    '<p><b>one</b><a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p>',
  );
  expect(received).toContain(
    '<p>two<a href="#fnref2" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p>',
  );
});

// Regression test for https://github.com/vivliostyle/vfm/issues/129
// Footnote references placed inside table cells must resolve to the
// matching footnote body in definition order.

const issue129Md = `| Label     | Col |
|-----------|-----|
| bar[^fn1] | x   |
| baz[^fn2] | x   |
| bee[^fn3] | x   |

[^fn1]: fn1
[^fn2]: fn2
[^fn3]: fn3
`;

/**
 * Assert that every fragment occurs in `received`, in strictly ascending
 * order. Catches fixes that relabel ids correctly but leave the physical order
 * of `<ol>` / `<aside>` reversed.
 * @param received - HTML.
 * @param fragments - Fragments in the expected order.
 */
const expectInOrder = (received: string, fragments: string[]) => {
  fragments
    .map((fragment) => {
      const pos = received.indexOf(fragment);
      expect(pos, `fragment not found: ${fragment}`).toBeGreaterThanOrEqual(0);
      return { fragment, pos };
    })
    .flatMap((curr, i, arr) => {
      const prev = arr[i - 1];
      return prev === undefined ? [] : [{ prev, curr }];
    })
    .forEach(({ prev, curr }, i) => {
      expect(
        curr.pos,
        `fragments out of order at index ${i + 1}: ${curr.fragment}`,
      ).toBeGreaterThan(prev.pos);
    });
};

test('issue #129: table footnote calls resolve to matching bodies', () => {
  const received = stringify(issue129Md);
  expectInOrder(received, [
    '<td>bar<a href="#fn1" class="footnote-ref" id="fnref1" role="doc-noteref"><sup>1</sup></a></td>',
    '<td>baz<a href="#fn2" class="footnote-ref" id="fnref2" role="doc-noteref"><sup>2</sup></a></td>',
    '<td>bee<a href="#fn3" class="footnote-ref" id="fnref3" role="doc-noteref"><sup>3</sup></a></td>',
    '<p>fn1<a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p>',
    '<p>fn2<a href="#fnref2" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p>',
    '<p>fn3<a href="#fnref3" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p>',
  ]);
});
