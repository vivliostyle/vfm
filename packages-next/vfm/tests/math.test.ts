import { test, expect } from 'vitest';
import { stringify } from '../src/index.js';

const options = {
  partial: true,
};

const xEqualsY = '<math><mrow><mi>x</mi><mo>=</mo><mi>y</mi></mrow></math>';
const onePlusOne =
  '<math><mrow><mn>1</mn><mo>+</mo><mn>1</mn><mo>=</mo><mn>2</mn></mrow></math>';
const bold =
  '<math><mrow><mo form="prefix" stretchy="false">∗</mo><mo form="prefix" stretchy="false">∗</mo><mi>b</mi><mi>o</mi><mi>l</mi><mi>d</mi><mo>∗</mo><mo form="prefix" stretchy="false">∗</mo></mrow></math>';
const blockXEqualsYOnePlusOne =
  '<math display="block" class="tml-display" style="display:block math;"><mrow><mi>x</mi><mo>=</mo><mi>y</mi><mn>1</mn><mo>+</mo><mn>1</mn><mo>=</mo><mn>2</mn></mrow></math>';

test('inline', () => {
  const md = `text$x = y$text
$a$
$(x = y)$
$|x = y|$`;
  const received = stringify(md, options);
  const expected = `<p>text${xEqualsY}text
<math><mi>a</mi></math>
<math><mrow><mo fence="true" form="prefix" stretchy="false">(</mo><mi>x</mi><mo>=</mo><mi>y</mi><mo fence="true" form="postfix" stretchy="false">)</mo></mrow></math>
<math><mrow><mi>|</mi><mi>x</mi><mo>=</mo><mi>y</mi><mi>|</mi></mrow></math></p>`;
  expect(received).toBe(expected);
});

test('inline: multiline', () => {
  const md = `$x = y
1 + 1 = 2$`;
  const received = stringify(md, options);
  const expected =
    '<p><math><mrow><mi>x</mi><mo>=</mo><mi>y</mi><mn>1</mn><mo>+</mo><mn>1</mn><mo>=</mo><mn>2</mn></mrow></math></p>';
  expect(received).toBe(expected);
});

test('inline: spaces inside the dollars', () => {
  const received = stringify('$ x = y$ and $x = y $', options);
  const expected = `<p>${xEqualsY} and ${xEqualsY}</p>`;
  expect(received).toBe(expected);
});

test('inline: a digit after the closing dollar', () => {
  const received = stringify('$x = y$7', options);
  const expected = `<p>${xEqualsY}7</p>`;
  expect(received).toBe(expected);
});

test('inline: two dollars in a sentence are a formula', () => {
  const received = stringify('There are $3 and $4 bread.', options);
  const expected =
    '<p>There are <math><mrow><mn>3</mn><mi>a</mi><mi>n</mi><mi>d</mi></mrow></math>4 bread.</p>';
  expect(received).toBe(expected);
});

test('inline: escaped dollars are text', () => {
  const received = stringify('There are \\$3 and \\$4 bread.', options);
  const expected = '<p>There are $3 and $4 bread.</p>';
  expect(received).toBe(expected);
});

test('inline: a dollar in a formula of two dollars', () => {
  const received = stringify('$$x = 5\\$ + 4$$', options);
  const expected =
    '<p><math><mrow><mi>x</mi><mo>=</mo><mn>5</mn><mi>$</mi><mo>+</mo><mn>4</mn></mrow></math></p>';
  expect(received).toBe(expected);
});

test('inline: exclusive other markdown syntax', () => {
  const received = stringify('text$**bold**$text', options);
  const expected = `<p>text${bold}text</p>`;
  expect(received).toBe(expected);
});

test('inline: two dollars', () => {
  const md = `text$$1 + 1 = 2$$text
$$a$$`;
  const received = stringify(md, options);
  const expected = `<p>text${onePlusOne}text
<math><mi>a</mi></math></p>`;
  expect(received).toBe(expected);
});

test('inline: two dollars, exclusive other markdown syntax', () => {
  const received = stringify('text$$**bold**$$text', options);
  const expected = `<p>text${bold}text</p>`;
  expect(received).toBe(expected);
});

test('inline: three dollars', () => {
  const received = stringify('text$$$a$$$text', options);
  const expected = '<p>text<math><mi>a</mi></math>text</p>';
  expect(received).toBe(expected);
});

test('inline: one and two dollars', () => {
  const received = stringify(
    'inline: $x = y$\n\ndisplay: $$1 + 1 = 2$$',
    options,
  );
  const expected = `<p>inline: ${xEqualsY}</p>
<p>display: ${onePlusOne}</p>`;
  expect(received).toBe(expected);
});

test('inline: a blank line ends the paragraph', () => {
  const received = stringify('$x = y\n\n1 + 1 = 2$', options);
  const expected = '<p>$x = y</p>\n<p>1 + 1 = 2$</p>';
  expect(received).toBe(expected);
});

test('display', () => {
  const md = `$$
x=y
1 + 1 = 2
$$`;
  const received = stringify(md, options);
  expect(received).toBe(blockXEqualsYOnePlusOne);
});

test('display: blank line', () => {
  const md = `$$
x = y

1 + 1 = 2
$$`;
  const received = stringify(md, options);
  expect(received).toBe(blockXEqualsYOnePlusOne);
});

test('display: after the line of a paragraph', () => {
  const received = stringify('text\n$$\nx=y\n1 + 1 = 2\n$$', options);
  const expected = `<p>text</p>\n${blockXEqualsYOnePlusOne}`;
  expect(received).toBe(expected);
});

test('display: without the closing dollars', () => {
  const received = stringify('$$\nx=y\n\n1 + 1 = 2', options);
  expect(received).toBe(blockXEqualsYOnePlusOne);
});

test('display: fenced code of the language `math`', () => {
  const received = stringify('```math\nx=y\n1 + 1 = 2\n```', options);
  expect(received).toBe(blockXEqualsYOnePlusOne);
});

test('display: fenced code of the language `math` with a title', () => {
  const received = stringify('```math:Equation\nx=y\n1 + 1 = 2\n```', options);
  const expected = `<figure><figcaption>Equation</figcaption>${blockXEqualsYOnePlusOne}</figure>`;
  expect(received).toBe(expected);
});

test('footnote', () => {
  const received = stringify('a^[$x = y$]', options);
  const expected = `<p>a<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></p><section class="footnotes" role="doc-endnotes"><hr><ol><li id="fn1" role="doc-endnote">${xEqualsY}<a href="#fnref1" class="footnote-back" role="doc-backlink">↩</a></li></ol></section>`;
  expect(received).toBe(expected);
});

test('footnote: dpub', () => {
  const received = stringify('a^[$x = y$]', { ...options, footnote: 'dpub' });
  const expected = `<p>a<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></p><aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>${xEqualsY}</aside>`;
  expect(received).toBe(expected);
});

test('footnote: gcpm', () => {
  const received = stringify('a^[$x = y$]', { ...options, footnote: 'gcpm' });
  const expected = `<p>a<span class="footnote" id="fn-1" role="doc-footnote">${xEqualsY}</span></p>`;
  expect(received).toBe(expected);
});

test('document', () => {
  const received = stringify('$x=y$', { math: true });
  const expected = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body>
<p>${xEqualsY}</p>
</body>
</html>
`;
  expect(received).toBe(expected);
});

test('<math> of raw HTML is output as it is', () => {
  const md = '- MathML: <math><mi>x</mi><mo>=</mo><mi>y</mi></math>.';
  const received = stringify(md);
  const expected = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body>
<ul>
<li>MathML: <math><mi>x</mi><mo>=</mo><mi>y</mi></math>.</li>
</ul>
</body>
</html>
`;
  expect(received).toBe(expected);
});

test('disable with options', () => {
  const md = '$x = y$';
  const received = stringify(md, {
    math: false,
    partial: true,
  });
  const expected = '<p>$x = y$</p>';
  expect(received).toBe(expected);
});

test('disable with options: fenced code of the language `math`', () => {
  const received = stringify('```math\nx = y\n```', {
    math: false,
    partial: true,
  });
  const expected =
    '<pre class="language-math"><code class="language-math">x = y</code></pre>';
  expect(received).toBe(expected);
});

test('disable with frontmatter, override options', () => {
  const markdown = `---
vfm:
  math: false
---
$x=y$
`;
  const received = stringify(markdown, { math: true });
  const expected = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body>
<p>$x=y$</p>
</body>
</html>
`;
  expect(received).toBe(expected);
});
