import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stringify } from '../src/index.ts';

test('undefined', () => {
  const received = stringify('text');
  const expected = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body>
<p>text</p>
</body>
</html>
`;
  assert.strictEqual(received, expected);
});

test('en', () => {
  const received = stringify('text', {
    language: 'en',
  });
  const expected = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body>
<p>text</p>
</body>
</html>
`;
  assert.strictEqual(received, expected);
});
