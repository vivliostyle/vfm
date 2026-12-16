import { test } from 'vitest';
import { stripIndent } from 'common-tags';
import { buildHtmlTestingCode, buildProcessorTestingCode } from './utils.js';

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
          lang: "js:app.js"
          meta: null
    `,
    `<figure class="language-js"><figcaption>app.js</figcaption><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
  ),
);

test(
  'code with extra metadata',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js x=1 title=app.js
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: "x=1 title=app.js"
    `,
    `<figure class="language-js"><figcaption>app.js</figcaption><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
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
          lang: "js:app.js"
          meta: "{#code-id}"
    `,
    `<figure class="language-js"><figcaption>app.js</figcaption><pre class="language-js"><code id="code-id" class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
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
  'code with title metadata and id attribute',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js title=app.js {#code-id}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: "title=app.js {#code-id}"
    `,
    `<figure class="language-js"><figcaption>app.js</figcaption><pre class="language-js"><code id="code-id" class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
  ),
);

test(
  'code with brace in title value',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js title={App}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: "title={App}"
    `,
    `<figure class="language-js"><figcaption>{App}</figcaption><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
  ),
);

test(
  'code with brace in title value and id attribute',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js title={App} {#code-id}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: "title={App} {#code-id}"
    `,
    `<figure class="language-js"><figcaption>{App}</figcaption><pre class="language-js"><code id="code-id" class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
  ),
);

test(
  'code with attr-like brace in title value',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js title={#my-id}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: "title={#my-id}"
    `,
    `<figure class="language-js"><figcaption>{#my-id}</figcaption><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
  ),
);

test(
  'code with attr-like brace continuing title value',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js title=title{#continue-title} {.this-is-expected-attr}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: "title=title{#continue-title} {.this-is-expected-attr}"
    `,
    `<figure class="language-js"><figcaption>title{#continue-title}</figcaption><pre class="language-js"><code class="language-js this-is-expected-attr"><span class="token string">'Hello code'</span></code></pre></figure>`,
  ),
);

test(
  'code with quoted title containing space and attr-like brace',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js title="title {#not-attr}" {#real-attr}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: "title=\\"title {#not-attr}\\" {#real-attr}"
    `,
    `<figure class="language-js"><figcaption>title {#not-attr}</figcaption><pre class="language-js"><code id="real-attr" class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
  ),
);

test(
  'code with title and id: assignIdToFigcaption moves ID from code to figcaption',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js:app.js {#code-id}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js:app.js"
          meta: "{#code-id}"
    `,
    `<figure class="language-js"><figcaption id="code-id">app.js</figcaption><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
    { assignIdToFigcaption: true },
  ),
);

test(
  'code with title metadata and id: assignIdToFigcaption moves ID from code to figcaption',
  buildProcessorTestingCode(
    stripIndent`
    \`\`\`js title=app.js {#code-id}
    'Hello code'
    \`\`\`
    `,
    stripIndent`
    root[1]
    └─0 code "'Hello code'"
          lang: "js"
          meta: "title=app.js {#code-id}"
    `,
    `<figure class="language-js"><figcaption id="code-id">app.js</figcaption><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre></figure>`,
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
    `<p>text<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></p><section class="footnotes" role="doc-endnotes"><hr><ol><li id="fn1" role="doc-endnote"><p>note</p><pre class="language-js"><code class="language-js"><span class="token string">'Hello code'</span></code></pre><a href="#fnref1" class="footnote-back" role="doc-backlink">↩</a></li></ol></section>`,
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
