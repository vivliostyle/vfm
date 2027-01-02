import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { stripIndent } from 'common-tags';
import type * as hast from 'hast';
import { toString } from 'hast-util-to-string';
import type { Extension as FromMarkdownExtension } from 'mdast-util-from-markdown';
import type { Processor } from 'unified';
import { visit } from 'unist-util-visit';
import * as v from 'valibot';
import { VFile } from 'vfile';
import {
  type FileSystem,
  readMetadata,
  StringifyMarkdownOptionsSchema,
  VFM,
} from '../src/index.ts';
import { buildHtmlTestingCode, buildProcessorTestingCode } from './utils.ts';

test(
  'simple code',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: null
    `,
    `<pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre>`,
  ),
);

test(
  'code with title',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js:app.js
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: null
    `,
    `<figure><figcaption>app.js</figcaption><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
  ),
);

test(
  'code title with spaces',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js:my app.js
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: null
    `,
    `<figure><figcaption>my app.js</figcaption><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
  ),
);

test(
  'code title is inline Markdown and the attribute list that ends it goes to the code',
  buildProcessorTestingCode(
    stripIndent`
    ~~~js:[a](./link){href="#foobar"} {data-comment="this is attr of code"}
    'Hello code'
    ~~~
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: null
    `,
    `<figure><figcaption><a href="#foobar">a</a></figcaption><pre class="language-js"><code data-comment="this is attr of code" class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
  ),
);

test(
  'code title with inline HTML',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js:[*l*i<span>n</span>k](./foobar)
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: null
    `,
    `<figure><figcaption><a href="./foobar"><em>l</em>i<span>n</span>k</a></figcaption><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
  ),
);

test(
  'code title resolves a reference defined in the document',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`js:[app.js]
    'Hello code'
    \`\`\`

    [app.js]: ./app.js
    `,
    `<figure><figcaption><a href="./app.js">app.js</a></figcaption><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
  ),
);

test('a transform of a syntax extension is applied to the code title once, as to a heading', () => {
  /**
   * Register a syntax extension whose transform adds `!` to every text.
   */
  function exclaimText(this: Processor): void {
    const data = this.data() as {
      fromMarkdownExtensions?: FromMarkdownExtension[] | undefined;
    };
    (data.fromMarkdownExtensions ??= []).push({
      transforms: [
        (tree) => {
          visit(tree, 'text', (text) => {
            text.value += '!';
          });
        },
      ],
    });
  }

  buildHtmlTestingCode(
    stripIndent`
    # app.js

    \`\`\`js:app.js
    'Hello code'
    \`\`\`
    `,
    `<section class="level1"><h1 id="appjs">app.js!</h1><figure><figcaption>app.js!</figcaption><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure></section>`,
    { plugins: { preMdast: [exclaimText] } },
  )();
});

test('a transform of a syntax extension that returns a new tree leaves the code title as it is', () => {
  /**
   * Register a syntax extension whose transform returns a copy of the tree.
   */
  function copyTree(this: Processor): void {
    const data = this.data() as {
      fromMarkdownExtensions?: FromMarkdownExtension[] | undefined;
    };
    (data.fromMarkdownExtensions ??= []).push({
      transforms: [(tree) => structuredClone(tree)],
    });
  }

  buildHtmlTestingCode(
    stripIndent`
    \`\`\`js:*app*.js {.a}
    'Hello code'
    \`\`\`
    `,
    `<figure><figcaption><em>app</em>.js</figcaption><pre class="language-js"><code class="language-js a"><span class="token string">'Hello code'</span></code></pre></figure>`,
    { plugins: { preMdast: [copyTree] } },
  )();
});

test(
  'code title in a list in a block quote',
  buildHtmlTestingCode(
    stripIndent`
    > - \`\`\`js:*app*.js {.b}
    >   'Hello code'
    >   \`\`\`
    `,
    `<blockquote>
<ul>
<li>
<figure><figcaption><em>app</em>.js</figcaption><pre class="language-js"><code class="language-js b"><span class="token string">'Hello code'</span></code></pre></figure>
</li>
</ul>
</blockquote>`,
  ),
);

test(
  'escapes in the code title',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`py:\\_\\_init\\_\\_.py \\{.a}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "py"
          meta: null
    `,
    `<figure><figcaption>__init__.py {.a}</figcaption><pre class="language-py"><code class="language-py"><span class="token string">'Hello code'</span></code></pre></figure>`,
  ),
);

test(
  'the first colon of the first word starts the title',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js:a:b
    'Hello code'
    \`\`\`

    \`\`\`:app.js
    'Hello code'
    \`\`\`

    \`\`\`js:
    'Hello code'
    \`\`\`

    \`\`\`js a:b
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[4]
    ├─0 code "'Hello code'"
    │     lang: "js"
    │     meta: null
    ├─1 code "'Hello code'"
    │     lang: ":app.js"
    │     meta: null
    ├─2 code "'Hello code'"
    │     lang: "js"
    │     meta: null
    └─3 code "'Hello code'"
          lang: "js"
          meta: "a:b"
    `,
    `<figure><figcaption>a:b</figcaption><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>
<pre class="language-:app.js"><code class="language-:app.js">'Hello code'</code></pre>
<pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre>
<pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre>`,
  ),
);

test(
  'parseFigcaptionAsInline disabled keeps the code title as written',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js:**a** \\*b\\* &amp; c {.d}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: null
    `,
    `<figure><figcaption>**a** *b* &#x26; c</figcaption><pre class="language-js"><code class="language-js d"><span class="token string">'Hello code'</span></code></pre></figure>`,
    { parseFigcaptionAsInline: false },
  ),
);

test(
  'parseFigcaptionAsInline disabled keeps whitespace written as character references',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`js:&nbsp;app&nbsp;
    'Hello code'
    \`\`\`
    `,
    `<figure><figcaption>\u00A0app\u00A0</figcaption><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
    { parseFigcaptionAsInline: false },
  ),
);

test(
  'parseFigcaptionAsInline disabled keeps whitespace other than spaces and tabs around the title',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`js:\u3000app\u3000
    'Hello code'
    \`\`\`
    `,
    `<figure><figcaption>\u3000app\u3000</figcaption><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
    { parseFigcaptionAsInline: false },
  ),
);

test(
  'parseFigcaptionAsInline disabled drops the whitespace before the attribute list as a heading does',
  buildHtmlTestingCode(
    stripIndent`
    # &nbsp;app&nbsp; {.b}

    \`\`\`js:&nbsp;app&nbsp; {.b}
    'Hello code'
    \`\`\`
    `,
    `<section class="level1"><h1 class="b" id="app">\u00A0app</h1><figure><figcaption>\u00A0app</figcaption><pre class="language-js"><code class="language-js b"><span class="token string">'Hello code'</span></code></pre></figure></section>`,
    { parseFigcaptionAsInline: false },
  ),
);

test(
  'parseFigcaptionAsInline disabled leaves out the attribute list that whitespace follows',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`js:app.js {.b}&#32;
    'Hello code'
    \`\`\`
    `,
    `<figure><figcaption>app.js</figcaption><pre class="language-js"><code class="language-js b"><span class="token string">'Hello code'</span></code></pre></figure>`,
    { parseFigcaptionAsInline: false },
  ),
);

test(
  'code with id attribute',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js {#code-id}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: "{#code-id}"
    `,
    `<pre class="language-js"><code id="code-id" class="language-js"><span class="token string">'Hello code'</span></code></pre>`,
  ),
);

test(
  'code with title and id attribute',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js:app.js {#code-id}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: null
    `,
    `<figure><figcaption>app.js</figcaption><pre class="language-js"><code id="code-id" class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
  ),
);

test(
  'code with multiple attributes',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js {#code-id .highlight data-line="1"}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: "{#code-id .highlight data-line=\\"1\\"}"
    `,
    `<pre class="language-js"><code id="code-id" class="language-js highlight" data-line="1"><span class="token string">'Hello code'</span></code></pre>`,
  ),
);

test(
  'the language class is written once when the attributes of a code repeat it',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`js {.highlight .language-js}
    'Hello code'
    \`\`\`
    `,
    `<pre class="language-js"><code class="language-js highlight"><span class="token string">'Hello code'</span></code></pre>`,
  ),
);

test(
  'code attributes are parsed and filtered as the attributes of a heading',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`js {#a.b #c onclick="f()" hidden title="T"}
    'Hello code'
    \`\`\`

    # h {#a.b #c onclick="f()" hidden title="T"}
    `,
    `<pre class="language-js"><code id="a" class="language-js b" hidden title="T"><span class="token string">'Hello code'</span></code></pre>
<section class="level1"><h1 id="a" class="b" hidden title="T">h</h1></section>`,
  ),
);

test(
  'only the last attribute list goes to the code',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js:app.js {.a} {.b}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: null
    `,
    `<figure><figcaption>app.js {.a}</figcaption><pre class="language-js"><code class="language-js b"><span class="token string">'Hello code'</span></code></pre></figure>`,
  ),
);

test(
  'an attribute list right after an inline element of the title goes to that element',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`js:[app](./app.js){.a}
    'Hello code'
    \`\`\`

    \`\`\`js:[app](./app.js){.a} {.b}
    'Hello code'
    \`\`\`
    `,
    `<figure><figcaption><a href="./app.js" class="a">app</a></figcaption><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>
<figure><figcaption><a href="./app.js" class="a">app</a></figcaption><pre class="language-js"><code class="language-js b"><span class="token string">'Hello code'</span></code></pre></figure>`,
  ),
);

test(
  'the last attribute list goes to the code when the info string is not inline Markdown',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`js:*app*{.a}
    'Hello code'
    \`\`\`

    \`\`\`js *app*{.a}
    'Hello code'
    \`\`\`
    `,
    `<figure><figcaption>*app*</figcaption><pre class="language-js"><code class="language-js a"><span class="token string">'Hello code'</span></code></pre></figure>
<pre class="language-js"><code class="language-js a"><span class="token string">'Hello code'</span></code></pre>`,
    { parseFigcaptionAsInline: false },
  ),
);

test(
  'an empty attribute list keeps the list before it in the title',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`js:app {.js} {}
    'Hello code'
    \`\`\`
    `,
    `<figure><figcaption>app {.js}</figcaption><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
  ),
);

test(
  'an attribute list that does not end the info string is not applied',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js {.a} x
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: "{.a} x"
    `,
    `<pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre>`,
  ),
);

test(
  'an info string that holds only an attribute list is a language',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`{.a}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "{.a}"
          meta: null
    `,
    `<pre class="language-{.a}"><code class="language-{.a}">'Hello code'</code></pre>`,
  ),
);

test(
  'meta other than the attribute list is not interpreted',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js x=1 title=app.js {#code-id}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: "x=1 title=app.js {#code-id}"
    `,
    `<pre class="language-js"><code id="code-id" class="language-js"><span class="token string">'Hello code'</span></code></pre>`,
  ),
);

test(
  'attribute list on the line after code is text',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js {data-foo="bar"}
    'Hello code'
    \`\`\`
    {.c}
    `,
    stripIndent`
    root[2]
    ├─0 code "'Hello code'"
    │     lang: "js"
    │     meta: "{data-foo=\\"bar\\"}"
    └─1 paragraph[1]
        └─0 text "{.c}"
    `,
    `<pre class="language-js"><code data-foo="bar" class="language-js"><span class="token string">'Hello code'</span></code></pre>
<p>{.c}</p>`,
  ),
);

test(
  'code with title and id: assignIdToFigcaption moves ID from code to figcaption',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js:*app*.js {#code-id}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: null
    `,
    `<figure><figcaption id="code-id"><em>app</em>.js</figcaption><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
    { assignIdToFigcaption: true },
  ),
);

test(
  'code with id but no title: assignIdToFigcaption has no effect (no figcaption)',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js {#code-id}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: "{#code-id}"
    `,
    `<pre class="language-js"><code id="code-id" class="language-js"><span class="token string">'Hello code'</span></code></pre>`,
    { assignIdToFigcaption: true },
  ),
);

test(
  'languagesWithoutPreClass: the `<pre>` of a listed language has no class',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`js
    'Hello code'
    \`\`\`

    \`\`\`css
    a {}
    \`\`\`
    `,
    `<pre><code class="language-js"><span class="token string">'Hello code'</span></code></pre>\n<pre class="language-css"><code class="language-css"><span class="token selector">a</span> <span class="token punctuation">{</span><span class="token punctuation">}</span></code></pre>`,
    { languagesWithoutPreClass: ['js'] },
  ),
);

test(
  'languagesWithoutPreClass: code with a title',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`js:app.js
    'Hello code'
    \`\`\`
    `,
    `<figure><figcaption>app.js</figcaption><pre><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
    { languagesWithoutPreClass: ['js'] },
  ),
);

test(
  'code in raw HTML is highlighted by its language class',
  buildHtmlTestingCode(
    `<pre><code class="sample language-js">'&lt;b&gt;'</code></pre>`,
    `<pre><code class="sample language-js"><span class="token string">'&#x3C;b>'</span></code></pre>`,
  ),
);

test(
  'code in a language unknown to Prism is left as is',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`unknown-language
    'Hello code'
    \`\`\`
    `,
    `<pre class="language-unknown-language"><code class="language-unknown-language">'Hello code'</code></pre>`,
  ),
);

test(
  'inline code with a language class is left as is',
  buildHtmlTestingCode(
    `<p><code class="language-js">'Hello code'</code></p>`,
    `<p><code class="language-js">'Hello code'</code></p>`,
  ),
);

test(
  'code after an unclosed inline tag is highlighted',
  buildHtmlTestingCode(
    stripIndent`
    # heading

    <b>text

    \`\`\`js
    'Hello code'
    \`\`\`
    `,
    `<section class="level1"><h1 id="heading">heading</h1><p><b>text</b></p><pre class="language-js"><b><code class="language-js"><span class="token string">'Hello code'</span></code></b></pre></section>`,
  ),
);

test(
  'code in a footnote is highlighted',
  buildHtmlTestingCode(
    stripIndent`
    text[^1]

    [^1]: note

        \`\`\`js
        'Hello code'
        \`\`\`
    `,
    `<p>text<a href="#fn1" class="footnote-ref" id="fnref1" role="doc-noteref"><sup>1</sup></a></p>\n<section id="footnotes" class="footnotes footnotes-end-of-document" role="doc-endnotes">\n<hr>\n<ol>\n<li id="fn1"><p>note</p>\n<pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre>\n<a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></li>\n</ol>\n</section>`,
    { footnote: 'pandoc' },
  ),
);

test(
  'replace rules see the highlighted tokens',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`js
    const a = b;
    \`\`\`
    `,
    `<pre class="language-js"><code class="language-js"><span class="token keyword">const</span> a <span class="token operator">=</span> b<span class="token punctuation">;</span></code></pre>`,
    { replace: [{ test: /const a/, match: () => () => 'REPLACED' }] },
  ),
);

const dataVfmSrcMd = stripIndent`
  \`\`\`js {data-vfm-src="fixtures/answer.js"}
  \`\`\`
`;

test('loads and highlights the file referenced by `data-vfm-src`', () => {
  const file = VFM({ partial: true }).processSync(
    new VFile({
      path: path.join(import.meta.dirname, 'input.md'),
      value: dataVfmSrcMd,
    }),
  );
  assert.strictEqual(
    String(file),
    `<pre class="language-js"><code data-vfm-src="fixtures/answer.js" class="language-js"><span class="token keyword module">export</span> <span class="token keyword">const</span> answer <span class="token operator">=</span> <span class="token number">42</span><span class="token punctuation">;</span></code></pre>`,
  );
  assert.deepStrictEqual(file.messages, []);
});

test('loads the file referenced by `data-vfm-src` into a code block with a title', () => {
  const file = VFM({ partial: true }).processSync(
    new VFile({
      path: path.join(import.meta.dirname, 'input.md'),
      value: stripIndent`
        \`\`\`js:answer.js {data-vfm-src="fixtures/answer.js"}
        \`\`\`
      `,
    }),
  );
  assert.strictEqual(
    String(file),
    `<figure><figcaption>answer.js</figcaption><pre class="language-js"><code data-vfm-src="fixtures/answer.js" class="language-js"><span class="token keyword module">export</span> <span class="token keyword">const</span> answer <span class="token operator">=</span> <span class="token number">42</span><span class="token punctuation">;</span></code></pre></figure>`,
  );
});

test('warns and does not load `data-vfm-src` when the processed file has no path', () => {
  const file = VFM({ partial: true }).processSync(dataVfmSrcMd);
  assert.strictEqual(
    String(file),
    `<pre class="language-js"><code data-vfm-src="fixtures/answer.js" class="language-js"></code></pre>`,
  );
  assert.deepStrictEqual(file.messages.map(String), [
    '1:1-2:4: Cannot load `fixtures/answer.js`: the processed file has no path to resolve `data-vfm-src` against',
  ]);
  assert.strictEqual(file.messages[0]?.fatal, false);
});

test('reads the file referenced by `data-vfm-src` through the `fileSystem` option', () => {
  const paths: string[] = [];
  const fileSystem: FileSystem = {
    readFileSync: (path) => {
      paths.push(path);
      return 'const a = b;';
    },
  };
  const file = VFM({ partial: true, fileSystem }).processSync(
    new VFile({
      path: '/work/docs/input.md',
      value: '```js {data-vfm-src="../a.js"}\n```',
    }),
  );
  assert.strictEqual(
    String(file),
    `<pre class="language-js"><code data-vfm-src="../a.js" class="language-js"><span class="token keyword">const</span> a <span class="token operator">=</span> b<span class="token punctuation">;</span></code></pre>`,
  );
  assert.deepStrictEqual(paths, ['/work/a.js']);
});

const threeStatements: FileSystem = {
  readFileSync: () => 'const a = 1;\nconst b = 2;\nconst c = 3;\n',
};

test('loads the lines selected by the fragment of `data-vfm-src`', () => {
  const file = VFM({ partial: true, fileSystem: threeStatements }).processSync(
    new VFile({
      path: '/work/input.md',
      value: '```js {data-vfm-src="a.js#L2-L3"}\n```',
    }),
  );
  assert.strictEqual(
    String(file),
    `<pre class="language-js"><code data-vfm-src="a.js#L2-L3" class="language-js"><span class="token keyword">const</span> b <span class="token operator">=</span> <span class="token number">2</span><span class="token punctuation">;</span>\n<span class="token keyword">const</span> c <span class="token operator">=</span> <span class="token number">3</span><span class="token punctuation">;</span></code></pre>`,
  );
  assert.deepStrictEqual(file.messages, []);
});

test('warns and loads the whole file for an invalid fragment in `data-vfm-src`', () => {
  const file = VFM({ partial: true, fileSystem: threeStatements }).processSync(
    new VFile({
      path: '/work/input.md',
      value: '```js {data-vfm-src="a.js#L3-L9"}\n```',
    }),
  );
  assert.strictEqual(
    String(file),
    `<pre class="language-js"><code data-vfm-src="a.js#L3-L9" class="language-js"><span class="token keyword">const</span> a <span class="token operator">=</span> <span class="token number">1</span><span class="token punctuation">;</span>\n<span class="token keyword">const</span> b <span class="token operator">=</span> <span class="token number">2</span><span class="token punctuation">;</span>\n<span class="token keyword">const</span> c <span class="token operator">=</span> <span class="token number">3</span><span class="token punctuation">;</span></code></pre>`,
  );
  assert.deepStrictEqual(file.messages.map(String), [
    "/work/input.md:1:1-2:4: Invalid fragment in `a.js#L3-L9`: expected `L<n>` or `L<first>-L<last>` within the file's line range (first <= last); loading the whole file",
  ]);
  assert.strictEqual(file.messages[0]?.fatal, false);
});

const sourcesByExtension: FileSystem = {
  readFileSync: (path) =>
    path.endsWith('.tex')
      ? '% Pythagorean theorem\nx^2 + y^2 = z^2\n'
      : 'const a = 1;\nconst b = 2;\n',
};

const loadedEquation = `<math display="block" class="tml-display" style="display:block math;"><mrow><msup><mi>x</mi><mn class="tml-sml-pad">2</mn></msup><mo>+</mo><msup><mi>y</mi><mn class="tml-sml-pad">2</mn></msup><mo>=</mo><msup><mi>z</mi><mn class="tml-sml-pad">2</mn></msup></mrow></math>`;

test('converts the formula that `data-vfm-src` loads into a `math` code block', () => {
  const file = VFM({
    partial: true,
    fileSystem: sourcesByExtension,
  }).processSync(
    new VFile({
      path: '/work/input.md',
      value: '```math {data-vfm-src="eq.tex#L2"}\n```',
    }),
  );
  assert.strictEqual(String(file), loadedEquation);
  assert.deepStrictEqual(file.messages, []);
});

test('loads the files referenced by `data-vfm-src` in a footnote', () => {
  const file = VFM({
    partial: true,
    fileSystem: sourcesByExtension,
    footnote: 'pandoc',
  }).processSync(
    new VFile({
      path: '/work/input.md',
      value:
        'text[^a]\n\n[^a]: note\n\n    ```math {data-vfm-src="eq.tex#L2"}\n    ```\n\n    ```js {data-vfm-src="a.js#L1"}\n    ```',
    }),
  );
  assert.strictEqual(
    String(file),
    `<p>text<a href="#fn1" class="footnote-ref" id="fnref1" role="doc-noteref"><sup>1</sup></a></p>\n<section id="footnotes" class="footnotes footnotes-end-of-document" role="doc-endnotes">\n<hr>\n<ol>\n<li id="fn1"><p>note</p>\n${loadedEquation}\n<pre class="language-js"><code data-vfm-src="a.js#L1" class="language-js"><span class="token keyword">const</span> a <span class="token operator">=</span> <span class="token number">1</span><span class="token punctuation">;</span></code></pre>\n<a href="#fnref1" class="footnote-back" role="doc-backlink">↩\uFE0E</a></li>\n</ol>\n</section>`,
  );
  assert.deepStrictEqual(file.messages, []);
});

test('`preHast` plugins see the code that `data-vfm-src` loads', () => {
  const seen: string[] = [];
  VFM({
    partial: true,
    fileSystem: sourcesByExtension,
    plugins: {
      preHast: [
        () => (tree) => {
          visit(tree as hast.Root, 'element', (node) => {
            if (node.tagName === 'code') {
              seen.push(toString(node));
            }
          });
        },
      ],
    },
  }).processSync(
    new VFile({
      path: '/work/input.md',
      value: '```js {data-vfm-src="a.js#L2"}\n```',
    }),
  );
  assert.deepStrictEqual(seen, ['const b = 2;']);
});

const indentedStatement: FileSystem = {
  readFileSync: () => 'function f() {\n  return 1;\n}\n',
};

for (const [name, markdown, html] of [
  [
    'removes leading indentation from the lines loaded by `data-vfm-src`',
    '```js {data-vfm-src="a.js#L2"}\n```',
    `<pre class="language-js"><code data-vfm-src="a.js#L2" class="language-js"><span class="token keyword control-flow">return</span> <span class="token number">1</span><span class="token punctuation">;</span></code></pre>`,
  ],
  [
    'keeps indentation with `data-vfm-no-strip-indent` on the code block',
    '```js {data-vfm-no-strip-indent data-vfm-src="a.js#L2"}\n```',
    `<pre class="language-js"><code data-vfm-no-strip-indent="" data-vfm-src="a.js#L2" class="language-js">  <span class="token keyword control-flow">return</span> <span class="token number">1</span><span class="token punctuation">;</span></code></pre>`,
  ],
  [
    'keeps indentation with `data-vfm-no-strip-indent` on an ancestor and removes it with `data-vfm-strip-indent` inside',
    '<div data-vfm-no-strip-indent>\n\n```js {data-vfm-src="a.js#L2"}\n```\n\n```js {data-vfm-strip-indent data-vfm-src="a.js#L2"}\n```\n\n</div>',
    `<div data-vfm-no-strip-indent="">\n<pre class="language-js"><code data-vfm-src="a.js#L2" class="language-js">  <span class="token keyword control-flow">return</span> <span class="token number">1</span><span class="token punctuation">;</span></code></pre>\n<pre class="language-js"><code data-vfm-strip-indent="" data-vfm-src="a.js#L2" class="language-js"><span class="token keyword control-flow">return</span> <span class="token number">1</span><span class="token punctuation">;</span></code></pre>\n</div>`,
  ],
] as const) {
  test(name, () => {
    const file = VFM({
      partial: true,
      fileSystem: indentedStatement,
    }).processSync(new VFile({ path: '/work/input.md', value: markdown }));
    assert.strictEqual(String(file), html);
    assert.deepStrictEqual(file.messages, []);
  });
}

test('keeps indentation in code blocks without `data-vfm-strip-indent` when `codeSrcLoader.stripIndent` is `false`', () => {
  const file = VFM({
    partial: true,
    fileSystem: indentedStatement,
    codeSrcLoader: { stripIndent: false },
  }).processSync(
    new VFile({
      path: '/work/input.md',
      value:
        '```js {data-vfm-src="a.js#L2"}\n```\n\n```js {data-vfm-strip-indent data-vfm-src="a.js#L2"}\n```',
    }),
  );
  assert.strictEqual(
    String(file),
    `<pre class="language-js"><code data-vfm-src="a.js#L2" class="language-js">  <span class="token keyword control-flow">return</span> <span class="token number">1</span><span class="token punctuation">;</span></code></pre>\n<pre class="language-js"><code data-vfm-strip-indent="" data-vfm-src="a.js#L2" class="language-js"><span class="token keyword control-flow">return</span> <span class="token number">1</span><span class="token punctuation">;</span></code></pre>`,
  );
});

test('vfm.codeSrcLoader overrides the option', () => {
  const value =
    '---\nvfm:\n  codeSrcLoader:\n    stripIndent: false\n---\n\n```js {data-vfm-src="a.js#L2"}\n```';
  assert.strictEqual(
    readMetadata(value).vfm?.codeSrcLoader?.stripIndent,
    false,
  );
  const file = VFM(
    {
      partial: true,
      fileSystem: indentedStatement,
      codeSrcLoader: { stripIndent: true },
    },
    readMetadata(value),
  ).processSync(new VFile({ path: '/work/input.md', value }));
  assert.strictEqual(
    String(file),
    `<pre class="language-js"><code data-vfm-src="a.js#L2" class="language-js">  <span class="token keyword control-flow">return</span> <span class="token number">1</span><span class="token punctuation">;</span></code></pre>`,
  );
});

test('`StringifyMarkdownOptionsSchema` keeps the `fileSystem` option as given', () => {
  const fileSystem: FileSystem = { readFileSync: () => '' };
  assert.strictEqual(
    v.parse(StringifyMarkdownOptionsSchema, { fileSystem }).fileSystem,
    fileSystem,
  );
});

test(
  'wraps each highlighted line with `data-vfm-wrap-code-lines` and splits a token that spans multiple lines',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`js {data-vfm-wrap-code-lines}
    const a = b;
    /* c

    d */
    e;
    \`\`\`
    `,
    `<pre class="language-js"><code data-vfm-wrap-code-lines="" class="language-js"><span class="code-line"><span class="token keyword">const</span> a <span class="token operator">=</span> b<span class="token punctuation">;</span></span>\n<span class="code-line"><span class="token comment">/* c</span></span>\n<span class="code-line"></span>\n<span class="code-line"><span class="token comment">d */</span></span>\n<span class="code-line">e<span class="token punctuation">;</span></span></code></pre>`,
  ),
);

test(
  'wraps lines with `data-vfm-wrap-code-lines` on an ancestor and leaves them unwrapped with `data-vfm-no-wrap-code-lines` inside',
  buildHtmlTestingCode(
    stripIndent`
    <div data-vfm-wrap-code-lines>

    \`\`\`text
    a
    \`\`\`

    \`\`\`text {data-vfm-no-wrap-code-lines}
    b
    \`\`\`

    </div>
    `,
    `<div data-vfm-wrap-code-lines="">\n<pre class="language-text"><code class="language-text"><span class="code-line">a</span></code></pre>\n<pre class="language-text"><code data-vfm-no-wrap-code-lines="" class="language-text">b</code></pre>\n</div>`,
  ),
);

test(
  'wraps the lines of code blocks without `data-vfm-no-wrap-code-lines` when `wrapCodeLines` is `true`',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`text
    a
    b
    \`\`\`

    \`\`\`text {data-vfm-no-wrap-code-lines}
    c
    \`\`\`
    `,
    `<pre class="language-text"><code class="language-text"><span class="code-line">a</span>\n<span class="code-line">b</span></code></pre>\n<pre class="language-text"><code data-vfm-no-wrap-code-lines="" class="language-text">c</code></pre>`,
    { wrapCodeLines: true },
  ),
);

test(
  'wraps the lines of code blocks with `data-vfm-wrap-code-lines` when `wrapCodeLines` is `false`',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`text
    a
    \`\`\`

    \`\`\`text {data-vfm-wrap-code-lines}
    b
    \`\`\`
    `,
    `<pre class="language-text"><code class="language-text">a</code></pre>\n<pre class="language-text"><code data-vfm-wrap-code-lines="" class="language-text"><span class="code-line">b</span></code></pre>`,
    { wrapCodeLines: false },
  ),
);

test('wraps the lines loaded by `data-vfm-src`', () => {
  const file = VFM({ partial: true, fileSystem: threeStatements }).processSync(
    new VFile({
      path: '/work/input.md',
      value: '```js {data-vfm-wrap-code-lines data-vfm-src="a.js#L2-L3"}\n```',
    }),
  );
  assert.strictEqual(
    String(file),
    `<pre class="language-js"><code data-vfm-wrap-code-lines="" data-vfm-src="a.js#L2-L3" class="language-js"><span class="code-line"><span class="token keyword">const</span> b <span class="token operator">=</span> <span class="token number">2</span><span class="token punctuation">;</span></span>\n<span class="code-line"><span class="token keyword">const</span> c <span class="token operator">=</span> <span class="token number">3</span><span class="token punctuation">;</span></span></code></pre>`,
  );
});

const tenNarrowThenWide = stripIndent`
  const a = "あいう";
  b;
`;

test(
  'inserts break markers into highlighted code with `insertCodeBreakMarker.breakAt`',
  buildHtmlTestingCode(
    `\`\`\`js\n${tenNarrowThenWide}\n\`\`\``,
    `<pre class="language-js"><code class="language-js"><span class="token keyword">const</span> a <span class="token operator">=</span> <span class="token string"><span class="code-break-marker"></span>"あいう"</span><span class="token punctuation">;</span>\nb<span class="token punctuation">;</span></code></pre>`,
    { insertCodeBreakMarker: { breakAt: 10, markSize: 0 } },
  ),
);

test(
  'inserts break markers inside the lines wrapped by `data-vfm-wrap-code-lines`',
  buildHtmlTestingCode(
    `\`\`\`js {data-vfm-wrap-code-lines}\n${tenNarrowThenWide}\n\`\`\``,
    `<pre class="language-js"><code data-vfm-wrap-code-lines="" class="language-js"><span class="code-line"><span class="token keyword">const</span> a <span class="token operator">=</span> <span class="token string"><span class="code-break-marker"></span>"あいう"</span><span class="token punctuation">;</span></span>\n<span class="code-line">b<span class="token punctuation">;</span></span></code></pre>`,
    { insertCodeBreakMarker: { breakAt: 10, markSize: 0 } },
  ),
);

test(
  'inserts no break markers with `data-vfm-no-insert-code-break-marker`',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`text {data-vfm-no-insert-code-break-marker}
    abcdefghijk
    \`\`\`
    `,
    `<pre class="language-text"><code data-vfm-no-insert-code-break-marker="" class="language-text">abcdefghijk</code></pre>`,
    { insertCodeBreakMarker: { breakAt: 10, markSize: 0 } },
  ),
);

test(
  'inserts no break marker when the rest of the line is as wide as `insertCodeBreakMarker.markSize`',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`text
    abcdefghijk
    abcdefghijkl
    \`\`\`
    `,
    `<pre class="language-text"><code class="language-text">abcdefghijk\nabcdefghij<span class="code-break-marker"></span>kl</code></pre>`,
    { insertCodeBreakMarker: { breakAt: 10, markSize: 1 } },
  ),
);

test(
  'inserts no break markers without `insertCodeBreakMarker.breakAt`',
  buildHtmlTestingCode(
    stripIndent`
    \`\`\`text
    abcdefghijk
    \`\`\`
    `,
    `<pre class="language-text"><code class="language-text">abcdefghijk</code></pre>`,
  ),
);

for (const [name, insertCodeBreakMarker, html] of [
  [
    'advances a tab to the next tab stop, 4 half-width characters apart, when inserting break markers',
    { breakAt: 6, markSize: 0 },
    '<pre class="language-text"><code class="language-text">\tab<span class="code-break-marker"></span>cde</code></pre>',
  ],
  [
    'places tab stops `insertCodeBreakMarker.tabSize` apart',
    { breakAt: 6, markSize: 0, tabSize: 2 },
    '<pre class="language-text"><code class="language-text">\tabcd<span class="code-break-marker"></span>e</code></pre>',
  ],
] as const) {
  test(
    name,
    buildHtmlTestingCode('```text\n\tabcde\n```\n', html, {
      insertCodeBreakMarker,
    }),
  );
}
