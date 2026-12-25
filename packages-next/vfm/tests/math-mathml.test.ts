import { test, expect } from 'vitest';
import { stringify, type StringifyMarkdownOptions } from '../src/index.js';

const options = {
  partial: true,
};

test('inline: $...$ becomes inline <math>', () => {
  const received = stringify('text$x = y$text', options);
  const expected =
    '<p>text<math><mrow><mi>x</mi><mo>=</mo><mi>y</mi></mrow></math>text</p>';
  expect(received).toBe(expected);
});

test('inline: single-line $$...$$ stays inline', () => {
  const received = stringify('text$$a$$text', options);
  const expected = '<p>text<math><mi>a</mi></math>text</p>';
  expect(received).toBe(expected);
});

test('display: flow $$ on its own lines becomes block <math>', () => {
  const received = stringify('$$\nx = y\n$$', options);
  const expected =
    '<math display="block" class="tml-display" style="display:block math;"><mrow><mi>x</mi><mo>=</mo><mi>y</mi></mrow></math>';
  expect(received).toBe(expected);
});

test('display: block math between paragraphs', () => {
  const received = stringify('before\n\n$$\nx=y\n$$\n\nafter', options);
  const expected = `<p>before</p>
<math display="block" class="tml-display" style="display:block math;"><mrow><mi>x</mi><mo>=</mo><mi>y</mi></mrow></math>
<p>after</p>`;
  expect(received).toBe(expected);
});

test('inline and display together', () => {
  const received = stringify('inline: $x = y$\n\n$$\n1 + 1 = 2\n$$', options);
  const expected = `<p>inline: <math><mrow><mi>x</mi><mo>=</mo><mi>y</mi></mrow></math></p>
<math display="block" class="tml-display" style="display:block math;"><mrow><mn>1</mn><mo>+</mo><mn>1</mn><mo>=</mo><mn>2</mn></mrow></math>`;
  expect(received).toBe(expected);
});

test('does not convert math syntax inside a raw HTML block', () => {
  const received = stringify('<div>$$x = y$$</div>', options);
  expect(received).toBe('<div>$$x = y$$</div>');
});

test('converts the elements of raw HTML with the classes of math', () => {
  const received = stringify(
    '<code class="language-math">x</code> and <span class="math-inline">y</span>',
    options,
  );
  expect(received).toBe(
    '<p><math><mi>x</mi></math> and <math><mi>y</mi></math></p>',
  );
});

test('converts a code block of raw HTML with the class of math on <pre>', () => {
  const received = stringify(
    '<pre class="language-math a"><code class="language-math">x</code></pre>',
    options,
  );
  expect(received).toBe(
    '<math display="block" class="tml-display" style="display:block math;"><mi>x</mi></math>',
  );
});

test('parse error falls back to a temml error span', () => {
  const received = stringify('$\\frac{$', options);
  expect(received).toContain('class="temml-error"');
  expect(received).not.toContain('<math');
});

test.each(['mathjax', 'mathml'])(
  'the removed `mathRenderer` option is ignored: %s',
  (value) => {
    const removed: Record<string, unknown> = {
      partial: true,
      mathRenderer: value,
    };
    expect(stringify('$x = y$', removed as StringifyMarkdownOptions)).toBe(
      stringify('$x = y$', options),
    );
  },
);
