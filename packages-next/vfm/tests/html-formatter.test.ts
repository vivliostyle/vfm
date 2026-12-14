import { test, expect } from 'vitest';
import { stringify, type StringifyMarkdownOptions } from '../src/index.js';

const md =
  'あああああああああああああああああああああああああ いいいいいいいいいいいいいいいいいいいいいい ううううううううううううううううううううううううう えええええええええええええええええええええええええ おおおおおおおおおおおおおおおおおおおおおおお\n\nかきくけこ\n\n# さしすせそ\n\n- たちつてと';

const expected = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>さしすせそ</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body>
<p>あああああああああああああああああああああああああ いいいいいいいいいいいいいいいいいいいいいい ううううううううううううううううううううううううう えええええええええええええええええええええええええ おおおおおおおおおおおおおおおおおおおおおおお</p>
<p>かきくけこ</p>
<section class="level1"><h1 id="さしすせそ">さしすせそ</h1><ul>
<li>たちつてと</li>
</ul></section>
</body>
</html>
`;

test('HTML is not formatted', () => {
  expect(stringify(md)).toBe(expected);
});

test('The removed `disableFormatHtml` option is ignored', () => {
  // The option is gone from the type, so pass it as a caller without type
  // checking would.
  const formatted: Record<string, unknown> = { disableFormatHtml: false };
  const unformatted: Record<string, unknown> = { disableFormatHtml: true };
  expect(stringify(md, formatted as StringifyMarkdownOptions)).toBe(expected);
  expect(stringify(md, unformatted as StringifyMarkdownOptions)).toBe(expected);
});
