import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { ExtensionResolver } from '../src/index.ts';
import { hrefOf, leaveUnchanged, markdownToHtml, runRewrite } from './utils.ts';

describe('rewriteExtension: href rewriting spec', () => {
  describe('rewrites .md hrefs', () => {
    test('bare relative path (./sibling.md)', () => {
      assert.strictEqual(hrefOf(runRewrite('./sibling.md')), './sibling.html');
    });

    test('relative path without leading ./ (sibling.md)', () => {
      assert.strictEqual(hrefOf(runRewrite('sibling.md')), 'sibling.html');
    });

    test('parent-directory traversal (../sibling.md)', () => {
      assert.strictEqual(
        hrefOf(runRewrite('../sibling.md')),
        '../sibling.html',
      );
    });

    test('nested relative path (./sub/sibling.md)', () => {
      assert.strictEqual(
        hrefOf(runRewrite('./sub/sibling.md')),
        './sub/sibling.html',
      );
    });

    test('rewrites only the trailing .md, not intermediate ".md" segments', () => {
      assert.strictEqual(
        hrefOf(runRewrite('./a.md.backup.md')),
        './a.md.backup.html',
      );
    });
  });

  describe('rewrites independently of reference kind', () => {
    test('rooted path', () => {
      assert.strictEqual(hrefOf(runRewrite('/abs/file.md')), '/abs/file.html');
    });

    test('Windows path with forward slashes', () => {
      assert.strictEqual(
        hrefOf(runRewrite('C:/Users/foo/bar.md')),
        'c:/Users/foo/bar.html',
      );
    });

    test('Windows path with backslashes', () => {
      assert.strictEqual(
        hrefOf(runRewrite('C:\\Users\\foo\\bar.md')),
        'c:%5CUsers%5Cfoo%5Cbar.html',
      );
    });

    test('URL with a scheme and authority', () => {
      assert.strictEqual(
        hrefOf(runRewrite('https://example.com/foo.md')),
        'https://example.com/foo.html',
      );
    });

    test('authority-relative URL', () => {
      assert.strictEqual(
        hrefOf(runRewrite('//example.com/foo.md')),
        '//example.com/foo.html',
      );
    });

    test('URI with a scheme and no authority', () => {
      assert.strictEqual(
        hrefOf(runRewrite('custom:example.md')),
        'custom:example.html',
      );
    });

    test('preserves URL components around the path', () => {
      assert.strictEqual(
        hrefOf(
          runRewrite('https://user@example.com:8443/chapter.md?draft=#section'),
        ),
        'https://user@example.com:8443/chapter.html?draft=#section',
      );
    });
  });

  describe('preserves HTML-valid href tail components', () => {
    test('fragment (./sibling.md#section)', () => {
      assert.strictEqual(
        hrefOf(runRewrite('./sibling.md#section')),
        './sibling.html#section',
      );
    });

    test('empty fragment (./sibling.md#)', () => {
      assert.strictEqual(
        hrefOf(runRewrite('./sibling.md#')),
        './sibling.html#',
      );
    });

    test('query string (./sibling.md?v=1)', () => {
      assert.strictEqual(
        hrefOf(runRewrite('./sibling.md?v=1')),
        './sibling.html?v=1',
      );
    });

    test('empty query (./sibling.md?)', () => {
      assert.strictEqual(
        hrefOf(runRewrite('./sibling.md?')),
        './sibling.html?',
      );
    });

    test('multi-value query (./sibling.md?a=1&b=2)', () => {
      assert.strictEqual(
        hrefOf(runRewrite('./sibling.md?a=1&b=2')),
        './sibling.html?a=1&b=2',
      );
    });

    test('query + fragment (./sibling.md?v=1#section)', () => {
      assert.strictEqual(
        hrefOf(runRewrite('./sibling.md?v=1#section')),
        './sibling.html?v=1#section',
      );
    });

    test('fragment containing ? (./sibling.md#a?b)', () => {
      assert.strictEqual(
        hrefOf(runRewrite('./sibling.md#a?b')),
        './sibling.html#a?b',
      );
    });

    test('percent-encoded path (./my%20file.md)', () => {
      assert.strictEqual(
        hrefOf(runRewrite('./my%20file.md')),
        './my%20file.html',
      );
    });

    test('percent-encoded path with fragment + query', () => {
      assert.strictEqual(
        hrefOf(runRewrite('./my%20file.md?q=1#s')),
        './my%20file.html?q=1#s',
      );
    });
  });

  describe('leaves the href unchanged', () => {
    test('when the URI has no path', () => {
      assert.strictEqual(
        hrefOf(runRewrite('mailto:foo@example.com')),
        'mailto:foo@example.com',
      );
    });

    test('for tel: URLs', () => {
      assert.strictEqual(
        hrefOf(runRewrite('tel:+1234567890')),
        'tel:+1234567890',
      );
    });

    test('for non-.md relative paths (.html, .txt)', () => {
      assert.strictEqual(
        hrefOf(runRewrite('./sibling.html')),
        './sibling.html',
      );
      assert.strictEqual(hrefOf(runRewrite('./notes.txt')), './notes.txt');
    });

    test('for non-.md rooted paths (.html, .txt)', () => {
      assert.strictEqual(
        hrefOf(runRewrite('/abs/sibling.html')),
        '/abs/sibling.html',
      );
      assert.strictEqual(
        hrefOf(runRewrite('/abs/notes.txt')),
        '/abs/notes.txt',
      );
    });

    test('passes an empty extension when only a non-final segment has one', () => {
      let received: Parameters<ExtensionResolver>[0] | undefined;
      runRewrite('/dir.md/file', {
        resolveExtension: (parts) => {
          received = parts;
          return null;
        },
      });
      assert.partialDeepStrictEqual(received, {
        base: '/dir.md/file',
        extension: '',
      });
    });

    test('does not resolve an extension from a segment before a trailing slash', () => {
      let calls = 0;
      /**
       * Resolver that counts its calls and always answers `html`.
       */
      const resolveExtension: ExtensionResolver = () => {
        calls += 1;
        return 'html';
      };
      assert.strictEqual(
        hrefOf(runRewrite('./guide.md/', { resolveExtension })),
        './guide.md/',
      );
      assert.strictEqual(
        hrefOf(runRewrite('./guide.md//', { resolveExtension })),
        './guide.md//',
      );
      assert.strictEqual(calls, 0);
    });

    test('passes an empty extension for dotfiles', () => {
      let received: Parameters<ExtensionResolver>[0] | undefined;
      runRewrite('./.md', {
        resolveExtension: (parts) => {
          received = parts;
          return null;
        },
      });
      assert.partialDeepStrictEqual(received, { base: './.md', extension: '' });
    });

    test('does not call the resolver when the URI path is empty', () => {
      let calls = 0;
      /**
       * Resolver that counts its calls and always answers `html`.
       */
      const resolveExtension: ExtensionResolver = () => {
        calls += 1;
        return 'html';
      };
      assert.strictEqual(
        hrefOf(runRewrite('#section', { resolveExtension })),
        '#section',
      );
      assert.strictEqual(hrefOf(runRewrite('', { resolveExtension })), '');
      assert.strictEqual(calls, 0);
    });
  });

  describe('opt-out behaviour', () => {
    test('is a no-op when the converter returns null', () => {
      assert.strictEqual(
        hrefOf(
          runRewrite('./sibling.md', { resolveExtension: leaveUnchanged }),
        ),
        './sibling.md',
      );
    });
  });

  describe('custom extension converters', () => {
    test('passes an empty extension for a path without an extension', () => {
      let received: Parameters<ExtensionResolver>[0] | undefined;
      const tree = runRewrite('1', {
        resolveExtension: (parts) => {
          received = parts;
          return 'html';
        },
      });
      assert.partialDeepStrictEqual(received, { base: '1', extension: '' });
      assert.strictEqual(hrefOf(tree), '1.html');
    });

    test('uses the destination returned by the converter', () => {
      assert.strictEqual(
        hrefOf(
          runRewrite('./sibling.md', {
            resolveExtension: ({ extension }) =>
              extension === 'md' ? 'xhtml' : null,
          }),
        ),
        './sibling.xhtml',
      );
    });

    test('passes URI components and parsed extension parts to the converter', () => {
      let received: Parameters<ExtensionResolver>[0] | undefined;
      /**
       * Resolver that records the parts it receives.
       */
      const resolveExtension: ExtensionResolver = (parts) => {
        received = parts;
        return 'html';
      };
      runRewrite('https://example.com/chapter/sibling.md?draft=#section', {
        resolveExtension,
      });
      assert.deepStrictEqual(received, {
        scheme: 'https',
        userinfo: undefined,
        host: 'example.com',
        port: undefined,
        path: '/chapter/sibling.md',
        query: 'draft=',
        fragment: 'section',
        reference: 'uri',
        base: '/chapter/sibling',
        extension: 'md',
      });
    });

    test('rewrites only source extensions handled by the converter', () => {
      /**
       * Resolver that handles only `adoc`.
       */
      const resolveExtension: ExtensionResolver = ({ extension }) =>
        extension === 'adoc' ? 'html' : null;
      assert.strictEqual(
        hrefOf(runRewrite('./sibling.adoc', { resolveExtension })),
        './sibling.html',
      );
      assert.strictEqual(
        hrefOf(runRewrite('./sibling.md', { resolveExtension })),
        './sibling.md',
      );
    });

    test('rewrites multiple source extensions', () => {
      /**
       * Resolver that handles `md`, `adoc` and `re`.
       */
      const resolveExtension: ExtensionResolver = ({ extension }) =>
        ['md', 'adoc', 're'].includes(extension) ? 'html' : null;
      assert.strictEqual(
        hrefOf(runRewrite('./a.md', { resolveExtension })),
        './a.html',
      );
      assert.strictEqual(
        hrefOf(runRewrite('./b.adoc', { resolveExtension })),
        './b.html',
      );
      assert.strictEqual(
        hrefOf(runRewrite('./c.re', { resolveExtension })),
        './c.html',
      );
      assert.strictEqual(
        hrefOf(runRewrite('./d.txt', { resolveExtension })),
        './d.txt',
      );
    });

    test('extension matching is restricted to the trailing segment', () => {
      assert.strictEqual(
        hrefOf(
          runRewrite('./a.md.backup', {
            resolveExtension: markdownToHtml,
          }),
        ),
        './a.md.backup',
      );
    });

    test('passes the source extension without a leading dot', () => {
      /**
       * Resolver that handles only `md`.
       */
      const resolveExtension: ExtensionResolver = ({ extension }) =>
        extension === 'md' ? 'html' : null;
      assert.strictEqual(
        hrefOf(runRewrite('./sibling.md', { resolveExtension })),
        './sibling.html',
      );
    });
  });
});
