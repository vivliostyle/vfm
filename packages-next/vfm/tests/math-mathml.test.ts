import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stringify, type StringifyMarkdownOptions } from '../src/index.ts';

const options = {
  partial: true,
};

test('inline: $...$ becomes inline <math>', () => {
  const received = stringify('text$x = y$text', options);
  const expected =
    '<p>text<math><mrow><mi>x</mi><mo>=</mo><mi>y</mi></mrow></math>text</p>';
  assert.strictEqual(received, expected);
});

test('inline: single-line $$...$$ stays inline', () => {
  const received = stringify('text$$a$$text', options);
  const expected = '<p>text<math><mi>a</mi></math>text</p>';
  assert.strictEqual(received, expected);
});

test('display: flow $$ on its own lines becomes block <math>', () => {
  const received = stringify('$$\nx = y\n$$', options);
  const expected =
    '<math display="block" class="tml-display" style="display:block math;"><mrow><mi>x</mi><mo>=</mo><mi>y</mi></mrow></math>';
  assert.strictEqual(received, expected);
});

test('display: block math between paragraphs', () => {
  const received = stringify('before\n\n$$\nx=y\n$$\n\nafter', options);
  const expected = `<p>before</p>
<math display="block" class="tml-display" style="display:block math;"><mrow><mi>x</mi><mo>=</mo><mi>y</mi></mrow></math>
<p>after</p>`;
  assert.strictEqual(received, expected);
});

test('inline and display together', () => {
  const received = stringify('inline: $x = y$\n\n$$\n1 + 1 = 2\n$$', options);
  const expected = `<p>inline: <math><mrow><mi>x</mi><mo>=</mo><mi>y</mi></mrow></math></p>
<math display="block" class="tml-display" style="display:block math;"><mrow><mn>1</mn><mo>+</mo><mn>1</mn><mo>=</mo><mn>2</mn></mrow></math>`;
  assert.strictEqual(received, expected);
});

test('does not convert math syntax inside a raw HTML block', () => {
  const received = stringify('<div>$$x = y$$</div>', options);
  assert.strictEqual(received, '<div>$$x = y$$</div>');
});

test('converts the elements of raw HTML with the classes of math', () => {
  const received = stringify(
    '<code class="language-math">x</code> and <span class="math-inline">y</span>',
    options,
  );
  assert.strictEqual(
    received,
    '<p><math><mi>x</mi></math> and <math><mi>y</mi></math></p>',
  );
});

test('parse error falls back to a temml error span', () => {
  const received = stringify('$\\frac{$', options);
  assert.ok(received.includes('class="temml-error"'));
  assert.ok(!received.includes('<math'));
});

for (const value of ['mathjax', 'mathml']) {
  test(`the removed \`mathRenderer\` option is ignored: ${value}`, () => {
    const removed: Record<string, unknown> = {
      partial: true,
      mathRenderer: value,
    };
    assert.strictEqual(
      stringify('$x = y$', removed as StringifyMarkdownOptions),
      stringify('$x = y$', options),
    );
  });
}
