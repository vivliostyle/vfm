import { test, expect } from 'vitest';
import { stringify } from '../src/index.js';

test('Heading with attributes', () => {
  const received = stringify('# Heading {#foo}', {
    partial: true,
  });
  const expected = `<section class="level1"><h1 id="foo">Heading</h1></section>`;
  expect(received).toBe(expected);
});

test('Heading with several attribute lists', () => {
  const received = stringify('# Heading {.a} {.b}', {
    partial: true,
  });
  const expected = `<section class="level1"><h1 class="b" id="heading-a">Heading {.a}</h1></section>`;
  expect(received).toBe(expected);
});

test('Boolean attribute without a value', () => {
  const received = stringify('**bold**{disabled}', {
    partial: true,
  });
  const expected = `<p><strong disabled>bold</strong></p>`;
  expect(received).toBe(expected);
});

test('Attribute names that are one attribute in HTML', () => {
  const received = stringify('# Heading {ID=foo #bar}', {
    partial: true,
  });
  const expected = `<section class="level1"><h1 id="foo">Heading</h1></section>`;
  expect(received).toBe(expected);
});

test('Attribute names inherited from Object.prototype', () => {
  const received = stringify(
    '# Heading {__proto__=x constructor=y .a}\n\n**bold**{__proto__=x}',
    { partial: true },
  );
  const expected = `<section class="level1"><h1 class="a" id="heading">Heading</h1><p><strong>bold</strong></p></section>`;
  expect(received).toBe(expected);
});

test('Attribute list on the line after a heading', () => {
  const received = stringify('# Heading\n{#foo}', {
    partial: true,
  });
  const expected = `<section class="level1"><h1 id="heading">Heading</h1><p>{#foo}</p></section>`;
  expect(received).toBe(expected);
});

test('Attribute list on the line after a setext heading', () => {
  const received = stringify('Heading\n=======\n{#foo}', {
    partial: true,
  });
  const expected = `<section class="level1"><h1 id="heading">Heading</h1><p>{#foo}</p></section>`;
  expect(received).toBe(expected);
});

test('Attribute list on the line after a heading in a list', () => {
  const received = stringify('- # Heading\n  {#foo}', {
    partial: true,
  });
  const expected = `<ul>
<li>
<section class="level1"><h1 id="heading">Heading</h1><p>{#foo}</p></section>
</li>
</ul>`;
  expect(received).toBe(expected);
});
