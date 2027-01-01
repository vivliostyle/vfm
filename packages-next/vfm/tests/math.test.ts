import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stringify, type StringifyMarkdownOptions } from '../src/index.ts';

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
  assert.strictEqual(received, expected);
});

test('inline: multiline', () => {
  const md = `$x = y
1 + 1 = 2$`;
  const received = stringify(md, options);
  const expected =
    '<p><math><mrow><mi>x</mi><mo>=</mo><mi>y</mi><mn>1</mn><mo>+</mo><mn>1</mn><mo>=</mo><mn>2</mn></mrow></math></p>';
  assert.strictEqual(received, expected);
});

test('inline: whitespace inside the single dollars is not a formula', () => {
  for (const md of ['$ x = y$', '$x = y $', '$ x = y $', '$x = y\t$']) {
    assert.strictEqual(stringify(md, options), `<p>${md}</p>`);
  }
});

test('inline: a line ending inside the single dollars is not a formula', () => {
  for (const md of ['$\nx = y$', '$x = y\n$']) {
    assert.strictEqual(stringify(md, options), `<p>${md}</p>`);
  }
});

test('inline: a digit after the closing single dollar is not a formula', () => {
  const received = stringify('$x = y$7', options);
  const expected = '<p>$x = y$7</p>';
  assert.strictEqual(received, expected);
});

test('inline: dollars as currency signs are text', () => {
  for (const md of [
    'There are $3 and $4 bread.',
    '$20,000 and $30,000',
    '$3-$4',
    '$3、$4、$5',
    '$3〜$4',
    'US$3 and US$4',
    '3$ and 4$',
    '$PATH 90 $PATH',
  ]) {
    assert.strictEqual(stringify(md, options), `<p>${md}</p>`);
  }
});

test('inline: a formula after dollars as currency signs', () => {
  const received = stringify('$3 and $4 or $x = y$', options);
  const expected = `<p>$3 and $4 or ${xEqualsY}</p>`;
  assert.strictEqual(received, expected);
});

test('inline: a price before and a price after are a formula', () => {
  const received = stringify('$5 or 3$ each', options);
  const expected =
    '<p><math><mrow><mn>5</mn><mi>o</mi><mi>r</mi><mn>3</mn></mrow></math> each</p>';
  assert.strictEqual(received, expected);
});

test('inline: dollars as currency signs in a heading, a table and a caption', () => {
  assert.strictEqual(
    stringify('# $3 and $4', options),
    '<section class="level1"><h1 id="3-and-4">$3 and $4</h1></section>',
  );
  assert.match(
    stringify('| $3 | $4 |\n| --- | --- |', options),
    /<th>\$3<\/th><th>\$4<\/th>/,
  );
  assert.strictEqual(
    stringify('![$3 and $4](a.png)', options),
    '<figure><img src="a.png" alt="$3 and $4"><figcaption aria-hidden="true">$3 and $4</figcaption></figure>',
  );
});

test('inline: two dollars take whitespace and a digit after them', () => {
  const received = stringify('$$ x = y $$ and $$x = y$$7', options);
  const expected = `<p>${xEqualsY} and ${xEqualsY}7</p>`;
  assert.strictEqual(received, expected);
});

test('inline: escaped dollars are text', () => {
  const received = stringify('There are \\$3 and \\$4 bread.', options);
  const expected = '<p>There are $3 and $4 bread.</p>';
  assert.strictEqual(received, expected);
});

test('inline: a dollar in a formula of two dollars', () => {
  const received = stringify('$$x = 5\\$ + 4$$', options);
  const expected =
    '<p><math><mrow><mi>x</mi><mo>=</mo><mn>5</mn><mi>$</mi><mo>+</mo><mn>4</mn></mrow></math></p>';
  assert.strictEqual(received, expected);
});

test('inline: exclusive other markdown syntax', () => {
  const received = stringify('text$**bold**$text', options);
  const expected = `<p>text${bold}text</p>`;
  assert.strictEqual(received, expected);
});

test('inline: two dollars', () => {
  const md = `text$$1 + 1 = 2$$text
$$a$$`;
  const received = stringify(md, options);
  const expected = `<p>text${onePlusOne}text
<math><mi>a</mi></math></p>`;
  assert.strictEqual(received, expected);
});

test('inline: two dollars, exclusive other markdown syntax', () => {
  const received = stringify('text$$**bold**$$text', options);
  const expected = `<p>text${bold}text</p>`;
  assert.strictEqual(received, expected);
});

test('inline: three dollars', () => {
  const received = stringify('text$$$a$$$text', options);
  const expected = '<p>text<math><mi>a</mi></math>text</p>';
  assert.strictEqual(received, expected);
});

test('inline: one and two dollars', () => {
  const received = stringify(
    'inline: $x = y$\n\ndisplay: $$1 + 1 = 2$$',
    options,
  );
  const expected = `<p>inline: ${xEqualsY}</p>
<p>display: ${onePlusOne}</p>`;
  assert.strictEqual(received, expected);
});

test('inline: a blank line ends the paragraph', () => {
  const received = stringify('$x = y\n\n1 + 1 = 2$', options);
  const expected = '<p>$x = y</p>\n<p>1 + 1 = 2$</p>';
  assert.strictEqual(received, expected);
});

test('display', () => {
  const md = `$$
x=y
1 + 1 = 2
$$`;
  const received = stringify(md, options);
  assert.strictEqual(received, blockXEqualsYOnePlusOne);
});

test('display: blank line', () => {
  const md = `$$
x = y

1 + 1 = 2
$$`;
  const received = stringify(md, options);
  assert.strictEqual(received, blockXEqualsYOnePlusOne);
});

test('display: after the line of a paragraph', () => {
  const received = stringify('text\n$$\nx=y\n1 + 1 = 2\n$$', options);
  const expected = `<p>text</p>\n${blockXEqualsYOnePlusOne}`;
  assert.strictEqual(received, expected);
});

test('display: without the closing dollars', () => {
  const received = stringify('$$\nx=y\n\n1 + 1 = 2', options);
  assert.strictEqual(received, blockXEqualsYOnePlusOne);
});

test('display: fenced code of the language `math`', () => {
  const received = stringify('```math\nx=y\n1 + 1 = 2\n```', options);
  assert.strictEqual(received, blockXEqualsYOnePlusOne);
});

test('display: fenced code of the language `math` with a title', () => {
  const received = stringify('```math:Equation\nx=y\n1 + 1 = 2\n```', options);
  const expected = `<figure><figcaption>Equation</figcaption>${blockXEqualsYOnePlusOne}</figure>`;
  assert.strictEqual(received, expected);
});

test('display: fenced code of the language `math` with `languagesWithoutPreClass`', () => {
  const received = stringify('```math\nx=y\n1 + 1 = 2\n```', {
    ...options,
    languagesWithoutPreClass: ['js'],
  });
  assert.strictEqual(received, blockXEqualsYOnePlusOne);
});

test('footnote: pandoc', () => {
  const received = stringify('a[^1]\n\n[^1]: $x = y$', {
    ...options,
    footnote: 'pandoc',
  });
  const expected = `<p>a<a href="#fn1" class="footnote-ref" id="fnref1" role="doc-noteref"><sup>1</sup></a></p>\n<section id="footnotes" class="footnotes footnotes-end-of-document" role="doc-endnotes">\n<hr>\n<ol>\n<li id="fn1"><p>${xEqualsY}<a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></p></li>\n</ol>\n</section>`;
  assert.strictEqual(received, expected);
});

test('footnote: dpub', () => {
  const received = stringify('a[^1]\n\n[^1]: $x = y$', {
    ...options,
    footnote: 'dpub',
  });
  const expected = `<p>a<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></p>\n<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>${xEqualsY}</aside>`;
  assert.strictEqual(received, expected);
});

test('footnote: gcpm', () => {
  const received = stringify('a[^1]\n\n[^1]: $x = y$', {
    ...options,
    footnote: 'gcpm',
  });
  const expected = `<p>a<span class="footnote" id="fn-1" role="doc-footnote">${xEqualsY}</span></p>`;
  assert.strictEqual(received, expected);
});

test('document', () => {
  const received = stringify('$x=y$');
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
  assert.strictEqual(received, expected);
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
  assert.strictEqual(received, expected);
});

for (const value of [true, false]) {
  test(`the removed \`math\` option is ignored: ${value}`, () => {
    const removed: Record<string, unknown> = { partial: true, math: value };
    assert.strictEqual(
      stringify('$x = y$', removed as StringifyMarkdownOptions),
      `<p>${xEqualsY}</p>`,
    );
  });
}
