import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { VFile } from 'vfile';
import { test, expect } from 'vitest';
import { mdast as section } from '../src/section.js';
import { stringify } from './utils.js';

// This test always fails, `remark-attr` does not handle empty headings.
/*
test('plain section', () => {
  const md = '# {.ok}';
  const received = stringify(md);
  const expected = '<section class="level1 ok"></section>';
  expect(received).toBe(expected);
});
*/

test('Leveling and copy attributes', () => {
  const md = '# こんにちは {#id1 .class1 key1=value1}';
  const received = stringify(md);
  const expected = `
<section class="level1">
  <h1 id="id1" class="class1" key1="value1">こんにちは</h1>
</section>
`;
  expect(received).toBe(expected);
});

test('Heading with hidden attribute', () => {
  const md = '# Heading {hidden}';
  const received = stringify(md);
  const expected = `
<section class="level1">
  <h1 hidden>Heading</h1>
</section>
`;
  expect(received).toBe(expected);
});

test('Heading with a value of the hidden attribute', () => {
  const md = '# Heading {hidden=until-found}';
  const received = stringify(md);
  const expected = `
<section class="level1">
  <h1 hidden="until-found">Heading</h1>
</section>
`;
  expect(received).toBe(expected);
});

test('Disable section with blockquote heading', () => {
  const md = '> # Not Sectionize';
  const received = stringify(md);
  const expected = `
<blockquote>
  <h1>Not Sectionize</h1>
</blockquote>
`;
  expect(received).toBe(expected);
});

test('Disable section with closing hashes', () => {
  const md = '### Not Sectionize ###';
  const received = stringify(md);
  const expected = `
<h3>Not Sectionize</h3>
`;
  expect(received).toBe(expected);
});

test('Do not disable section with insufficient closing hashes', () => {
  const md = '### Sectionize ##';
  const received = stringify(md);
  const expected = `
<section class="level3">
  <h3>Sectionize</h3>
</section>
`;
  expect(received).toBe(expected);
});

test('<h7> is not heading', () => {
  const md = '####### こんにちは {.test}';
  const received = stringify(md);
  const expected = `
<p>####### こんにちは {.test}</p>
`;
  expect(received).toBe(expected);
});

test('<h1>, ... <h6>', () => {
  const md = `# Heading 1
## Heading 2
### Heading 3
#### Heading 4
##### Heading 5
###### Heading 6`;
  const received = stringify(md);
  const expected = `
<section class="level1">
  <h1>Heading 1</h1>
  <section class="level2">
    <h2>Heading 2</h2>
    <section class="level3">
      <h3>Heading 3</h3>
      <section class="level4">
        <h4>Heading 4</h4>
        <section class="level5">
          <h5>Heading 5</h5>
          <section class="level6">
            <h6>Heading 6</h6>
          </section>
        </section>
      </section>
    </section>
  </section>
</section>
`;
  expect(received).toBe(expected);
});

test('<h1>, ... <h6> with attribute', () => {
  const md = `# Heading 1 {.depth1}
## Heading 2 {.depth2}
### Heading 3 {.depth3}
#### Heading 4 {.depth4}
##### Heading 5 {.depth5}
###### Heading 6 {.depth6}`;
  const received = stringify(md);
  const expected = `
<section class="level1">
  <h1 class="depth1">Heading 1</h1>
  <section class="level2">
    <h2 class="depth2">Heading 2</h2>
    <section class="level3">
      <h3 class="depth3">Heading 3</h3>
      <section class="level4">
        <h4 class="depth4">Heading 4</h4>
        <section class="level5">
          <h5 class="depth5">Heading 5</h5>
          <section class="level6">
            <h6 class="depth6">Heading 6</h6>
          </section>
        </section>
      </section>
    </section>
  </section>
</section>
`;
  expect(received).toBe(expected);
});

test('Complex structure', () => {
  const md = `# Heading 1
## Heading 2 {.foo}
# Heading 1`;
  const received = stringify(md);
  const expected = `
<section class="level1">
  <h1>Heading 1</h1>
  <section class="level2">
    <h2 class="foo">Heading 2</h2>
  </section>
</section>
<section class="level1">
  <h1>Heading 1</h1>
</section>
`;
  expect(received).toBe(expected);
});

test('Sample', () => {
  const md = `# Plain

  # Introduction {#intro}

  # Welcome {.title}

  # Level 1

  ## Level 2

  > # Not Sectionize`;
  const received = stringify(md);
  const expected = `
<section class="level1">
  <h1>Plain</h1>
</section>
<section class="level1">
  <h1 id="intro">Introduction</h1>
</section>
<section class="level1">
  <h1 class="title">Welcome</h1>
</section>
<section class="level1">
  <h1>Level 1</h1>
  <section class="level2">
    <h2>Level 2</h2>
    <blockquote>
      <h1>Not Sectionize</h1>
    </blockquote>
  </section>
</section>
`;
  expect(received).toBe(expected);
});

test('HTML block with headings', () => {
  const md = `# Heading 1

## Heading 2-1

<aside class="note">

### NOTE

This is a note.

</aside>

## Heading 2-2`;
  const received = stringify(md);
  const expected = `
<section class="level1">
  <h1>Heading 1</h1>
  <section class="level2">
    <h2>Heading 2-1</h2>
    <aside class="note">
      <section class="level3">
        <h3>NOTE</h3>
        <p>This is a note.</p>
      </section>
    </aside>
  </section>
  <section class="level2">
    <h2>Heading 2-2</h2>
  </section>
</section>
`;
  expect(received).toBe(expected);
});

test('Section-end marks', () => {
  const md = `# Heading 1

Depth 1

## Heading 2

Depth 2

### Heading 3

Depth 3

#### Heading 4

Depth 4

##### Heading 5

Depth 5

###### Heading 6

Depth 6

######

Depth 5 again

####

Depth 3 again

##

Depth 1 again`;
  const received = stringify(md);
  const expected = `
<section class="level1">
  <h1>Heading 1</h1>
  <p>Depth 1</p>
  <section class="level2">
    <h2>Heading 2</h2>
    <p>Depth 2</p>
    <section class="level3">
      <h3>Heading 3</h3>
      <p>Depth 3</p>
      <section class="level4">
        <h4>Heading 4</h4>
        <p>Depth 4</p>
        <section class="level5">
          <h5>Heading 5</h5>
          <p>Depth 5</p>
          <section class="level6">
            <h6>Heading 6</h6>
            <p>Depth 6</p>
          </section>
          <p>Depth 5 again</p>
        </section>
      </section>
      <p>Depth 3 again</p>
    </section>
  </section>
  <p>Depth 1 again</p>
</section>
`;
  expect(received).toBe(expected);
});

test('Level class in the properties of a section', () => {
  const file = new VFile('# Heading 1\n\n## Heading 2');
  const tree = unified().use(remarkParse).parse(file);
  section()(tree, file);
  const level1 = tree.children[0];
  expect(level1?.data?.hProperties).toEqual({ className: ['level1'] });
  expect(
    level1?.type === 'section' && level1.children[1]?.data?.hProperties,
  ).toEqual({ className: ['level2'] });
});

test('Level class of a section that is sectionized again', () => {
  const file = new VFile('# Heading 1');
  const tree = unified().use(remarkParse).parse(file);
  const sectionize = section();
  sectionize(tree, file);
  const level1 = tree.children[0];
  if (level1?.data) level1.data.hProperties = { id: 'a', class: 'level1' };
  sectionize(tree, file);
  expect(Object.entries(level1?.data?.hProperties ?? {})).toEqual([
    ['id', 'a'],
    ['className', ['level1']],
  ]);
});
