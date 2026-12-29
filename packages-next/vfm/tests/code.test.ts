import { test } from 'node:test';
import { stripIndent } from 'common-tags';
import type { Extension as FromMarkdownExtension } from 'mdast-util-from-markdown';
import type { Processor } from 'unified';
import { visit } from 'unist-util-visit';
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
