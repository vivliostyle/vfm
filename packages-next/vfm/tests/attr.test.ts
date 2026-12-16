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

test('Heading with attributes, specification by line break', () => {
  const received = stringify('# Heading\n{#foo}', {
    partial: true,
  });
  const expected = `<section class="level1"><h1 id="foo">Heading</h1></section>`;
  expect(received).toBe(expected);
});

test('Setext heading with an attribute list on the next line', () => {
  const received = stringify('Heading\n=======\n{#foo}', {
    partial: true,
  });
  const expected = `<section class="level1"><h1 id="heading">Heading</h1><p>{#foo}</p></section>`;
  expect(received).toBe(expected);
});

test('Heading with attributes and inline elements, specification by line break', () => {
  const received = stringify('# Heading *test*\n{#foo}', {
    partial: true,
  });
  const expected = `<section class="level1"><h1 id="foo">Heading <em>test</em></h1></section>`;
  expect(received).toBe(expected);
});

test('Heading with attributes in a list, specification by line break', () => {
  const received = stringify('- # Heading\n  {#foo}', {
    partial: true,
  });
  const expected = `<ul>
<li>
<section class="level1"><h1 id="foo">Heading</h1></section>
</li>
</ul>`;
  expect(received).toBe(expected);
});
