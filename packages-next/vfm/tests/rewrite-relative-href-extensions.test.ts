import { stripIndent } from 'common-tags';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as v from 'valibot';
import {
  readMetadata,
  RewriteRelativeHrefExtensionsOptionsSchema,
  VFM,
} from '../src/index.ts';

test('exports RewriteRelativeHrefExtensionsOptionsSchema', () => {
  assert.deepStrictEqual(
    v.parse(RewriteRelativeHrefExtensionsOptionsSchema, {
      rewriteRelativeHrefExtensions: true,
    }),
    { rewriteRelativeHrefExtensions: true },
  );
});

test('rewrites relative links configured through YAML frontmatter', () => {
  const input = stripIndent`
    ---
    vfm:
      partial: true
      rewriteRelativeHrefExtensions: true
    ---
    [sibling](./sibling.md)
  `;
  assert.strictEqual(
    String(VFM({}, readMetadata(input)).processSync(input)),
    `<p><a href="./sibling.html">sibling</a></p>`,
  );
});

test('maps true to an md-to-html converter for the programmatic API', () => {
  assert.strictEqual(
    String(
      VFM({
        partial: true,
        rewriteRelativeHrefExtensions: true,
      }).processSync(`[markdown](./sibling.md) [asciidoc](./sibling.adoc)`),
    ),
    `<p><a href="./sibling.html">markdown</a> <a href="./sibling.adoc">asciidoc</a></p>`,
  );
});

test('applies relative href filtering in the VFM converter', () => {
  assert.strictEqual(
    String(
      VFM({
        partial: true,
        rewriteRelativeHrefExtensions: true,
      }).processSync(
        `[relative](./relative.md) [rooted](/rooted.md) [scheme](https://example.com/scheme.md) [authority](//example.com/authority.md)`,
      ),
    ),
    `<p><a href="./relative.html">relative</a> <a href="/rooted.md">rooted</a> <a href="https://example.com/scheme.md">scheme</a> <a href="//example.com/authority.md">authority</a></p>`,
  );
});

test('maps an extension list to an html converter', () => {
  const extensions = ['md', 'adoc'] as const;
  assert.strictEqual(
    String(
      VFM({
        partial: true,
        rewriteRelativeHrefExtensions: extensions,
      }).processSync(`[markdown](./a.md) [asciidoc](./b.adoc)`),
    ),
    `<p><a href="./a.html">markdown</a> <a href="./b.html">asciidoc</a></p>`,
  );
});

test('maps an empty source extension to html for extensionless files', () => {
  assert.strictEqual(
    String(
      VFM({
        partial: true,
        rewriteRelativeHrefExtensions: [''],
      }).processSync(
        `[plain](./chapter) [dotfile](./.chapter) [fragment](#part)`,
      ),
    ),
    `<p><a href="./chapter.html">plain</a> <a href="./.chapter.html">dotfile</a> <a href="#part">fragment</a></p>`,
  );
});
