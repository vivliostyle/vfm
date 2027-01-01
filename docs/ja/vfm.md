# Vivliostyle Flavored Markdown

Vivliostyle Flavored Markdown (VFM) は本の執筆のために最適化された Markdown 記法です。Vivliostyle とその関連プロジェクトのために標準化され、公開されています。VFMは [CommonMark](https://commonmark.org/) および [GitHub Flavored Markdown (GFM)](https://github.github.com/gfm/) をベースにして実装されています。

## 目次

VFM の記法と機能を見出しカッコ内のアルファベット昇順（`A`〜`Z`）で並べています。

- [コード (Code)](#%E3%82%B3%E3%83%BC%E3%83%89-code)
  - [キャプションをつける (with caption)](#%E3%82%AD%E3%83%A3%E3%83%97%E3%82%B7%E3%83%A7%E3%83%B3%E3%82%92%E3%81%A4%E3%81%91%E3%82%8B-with-caption)
  - [pre にクラスを付けない言語 (Languages without the class of pre)](#pre-%E3%81%AB%E3%82%AF%E3%83%A9%E3%82%B9%E3%82%92%E4%BB%98%E3%81%91%E3%81%AA%E3%81%84%E8%A8%80%E8%AA%9E-languages-without-the-class-of-pre)
  - [ファイルから読み込む (Load from a file)](#%E3%83%95%E3%82%A1%E3%82%A4%E3%83%AB%E3%81%8B%E3%82%89%E8%AA%AD%E3%81%BF%E8%BE%BC%E3%82%80-load-from-a-file)
  - [コードの行を囲む (Wrap code lines)](#%E3%82%B3%E3%83%BC%E3%83%89%E3%81%AE%E8%A1%8C%E3%82%92%E5%9B%B2%E3%82%80-wrap-code-lines)
  - [コードに改行マーカーを挿入する (Insert code break markers)](#%E3%82%B3%E3%83%BC%E3%83%89%E3%81%AB%E6%94%B9%E8%A1%8C%E3%83%9E%E3%83%BC%E3%82%AB%E3%83%BC%E3%82%92%E6%8C%BF%E5%85%A5%E3%81%99%E3%82%8B-insert-code-break-markers)
- [コマンドライン (Command line)](#%E3%82%B3%E3%83%9E%E3%83%B3%E3%83%89%E3%83%A9%E3%82%A4%E3%83%B3-command-line)
- [強調と CJK (Emphasis and CJK)](#%E5%BC%B7%E8%AA%BF%E3%81%A8-cjk-emphasis-and-cjk)
- [脚注 (Footnotes)](#%E8%84%9A%E6%B3%A8-footnotes)
  - [脚注モード (Footnote mode)](#%E8%84%9A%E6%B3%A8%E3%83%A2%E3%83%BC%E3%83%89-footnote-mode)
  - [インライン脚注 (Inline footnotes)](#%E3%82%A4%E3%83%B3%E3%83%A9%E3%82%A4%E3%83%B3%E8%84%9A%E6%B3%A8-inline-footnotes)
- [フロントマター／前付け (Frontmatter)](#%E3%83%95%E3%83%AD%E3%83%B3%E3%83%88%E3%83%9E%E3%82%BF%E3%83%BC%EF%BC%8F%E5%89%8D%E4%BB%98%E3%81%91-frontmatter)
  - [定義済みのプロパティ (Defined properties)](#%E5%AE%9A%E7%BE%A9%E6%B8%88%E3%81%BF%E3%81%AE%E3%83%97%E3%83%AD%E3%83%91%E3%83%86%E3%82%A3-defined-properties)
  - [プロパティのオプション (Priority with options)](#%E3%83%97%E3%83%AD%E3%83%91%E3%83%86%E3%82%A3%E3%81%AE%E3%82%AA%E3%83%97%E3%82%B7%E3%83%A7%E3%83%B3-priority-with-options)
  - [class プロパティの結合 (Merge class properties)](#class-%E3%83%97%E3%83%AD%E3%83%91%E3%83%86%E3%82%A3%E3%81%AE%E7%B5%90%E5%90%88-merge-class-properties)
- [強制改行（オプション） (Hard new line (optional))](#%E5%BC%B7%E5%88%B6%E6%94%B9%E8%A1%8C%E3%82%AA%E3%83%97%E3%82%B7%E3%83%A7%E3%83%B3-hard-new-line-optional)
- [HTML の整形 (HTML format)](#html-%E3%81%AE%E6%95%B4%E5%BD%A2-html-format)
- [画像 (Image)](#%E7%94%BB%E5%83%8F-image)
  - [単一行キャプション (with caption and single line)](#%E5%8D%98%E4%B8%80%E8%A1%8C%E3%82%AD%E3%83%A3%E3%83%97%E3%82%B7%E3%83%A7%E3%83%B3-with-caption-and-single-line)
  - [キャプションなし画像のポリシー (Captionless image policy)](#%E3%82%AD%E3%83%A3%E3%83%97%E3%82%B7%E3%83%A7%E3%83%B3%E3%81%AA%E3%81%97%E7%94%BB%E5%83%8F%E3%81%AE%E3%83%9D%E3%83%AA%E3%82%B7%E3%83%BC-captionless-image-policy)
  - [img と figcaption の順序 (Order of img and figcaption)](#img-%E3%81%A8-figcaption-%E3%81%AE%E9%A0%86%E5%BA%8F-order-of-img-and-figcaption)
  - [figcaption への ID 付与 (Assign ID to figcaption)](#figcaption-%E3%81%B8%E3%81%AE-id-%E4%BB%98%E4%B8%8E-assign-id-to-figcaption)
  - [キャプションのインライン Markdown 解析 (Parse figcaption as inline markdown)](#%E3%82%AD%E3%83%A3%E3%83%97%E3%82%B7%E3%83%A7%E3%83%B3%E3%81%AE%E3%82%A4%E3%83%B3%E3%83%A9%E3%82%A4%E3%83%B3-markdown-%E8%A7%A3%E6%9E%90-parse-figcaption-as-inline-markdown)
  - [alt と figcaption の文字列 (Text of alt and figcaption)](#alt-%E3%81%A8-figcaption-%E3%81%AE%E6%96%87%E5%AD%97%E5%88%97-text-of-alt-and-figcaption)
- [改行 (Line breaks)](#%E6%94%B9%E8%A1%8C-line-breaks)
  - [東アジアの文字の間の改行 (East Asian line breaks)](#%E6%9D%B1%E3%82%A2%E3%82%B8%E3%82%A2%E3%81%AE%E6%96%87%E5%AD%97%E3%81%AE%E9%96%93%E3%81%AE%E6%94%B9%E8%A1%8C-east-asian-line-breaks)
  - [改行を保持する要素 (Elements that keep their line breaks)](#%E6%94%B9%E8%A1%8C%E3%82%92%E4%BF%9D%E6%8C%81%E3%81%99%E3%82%8B%E8%A6%81%E7%B4%A0-elements-that-keep-their-line-breaks)
- [リンク (Link)](#%E3%83%AA%E3%83%B3%E3%82%AF-link)
  - [相対リンク拡張子の書き換え (Rewrite relative href extensions)](#%E7%9B%B8%E5%AF%BE%E3%83%AA%E3%83%B3%E3%82%AF%E6%8B%A1%E5%BC%B5%E5%AD%90%E3%81%AE%E6%9B%B8%E3%81%8D%E6%8F%9B%E3%81%88-rewrite-relative-href-extensions)
- [数式 (Math equation)](#%E6%95%B0%E5%BC%8F-math-equation)
  - [数式レンダラー (Math renderer)](#%E6%95%B0%E5%BC%8F%E3%83%AC%E3%83%B3%E3%83%80%E3%83%A9%E3%83%BC-math-renderer)
- [そのままのHTML (Raw HTML)](#%E3%81%9D%E3%81%AE%E3%81%BE%E3%81%BE%E3%81%AEhtml-raw-html)
  - [Markdownをつける (with Markdown)](#markdown%E3%82%92%E3%81%A4%E3%81%91%E3%82%8B-with-markdown)
- [ルビ (Ruby)](#%E3%83%AB%E3%83%93-ruby)
  - [ルビにおけるパイプのエスケープ (Escape pipe in ruby body)](#%E3%83%AB%E3%83%93%E3%81%AB%E3%81%8A%E3%81%91%E3%82%8B%E3%83%91%E3%82%A4%E3%83%97%E3%81%AE%E3%82%A8%E3%82%B9%E3%82%B1%E3%83%BC%E3%83%97-escape-pipe-in-ruby-body)
  - [モノルビ (Mono ruby)](#%E3%83%A2%E3%83%8E%E3%83%AB%E3%83%93-mono-ruby)
  - [入れ子のルビ (Nested ruby)](#%E5%85%A5%E3%82%8C%E5%AD%90%E3%81%AE%E3%83%AB%E3%83%93-nested-ruby)
  - [ルビの括弧 (Ruby parentheses)](#%E3%83%AB%E3%83%93%E3%81%AE%E6%8B%AC%E5%BC%A7-ruby-parentheses)
- [セクション分け (Sectionization)](#%E3%82%BB%E3%82%AF%E3%82%B7%E3%83%A7%E3%83%B3%E5%88%86%E3%81%91-sectionization)
- [ショートコード (Shortcode)](#%E3%82%B7%E3%83%A7%E3%83%BC%E3%83%88%E3%82%B3%E3%83%BC%E3%83%89-shortcode)
- [打ち消し線 (Strikethrough)](#%E6%89%93%E3%81%A1%E6%B6%88%E3%81%97%E7%B7%9A-strikethrough)
- [表 (Table)](#%E8%A1%A8-table)
  - [セル揃えの出力 (Cell alignment output)](#%E3%82%BB%E3%83%AB%E6%8F%83%E3%81%88%E3%81%AE%E5%87%BA%E5%8A%9B-cell-alignment-output)

## コード (Code)

**VFM**

````md
```javascript
function main() {}
```
````

**HTML**

```html
<pre class="language-javascript">
<code class="language-javascript"><span class="token keyword">function</span> <span class="token function">main</span><span class="token punctuation">(</span><span class="token punctuation">)</span> <span class="token punctuation">{</span><span class="token punctuation">}</span>
</code></pre>
```

**CSS**

```css
pre {
}
pre code {
}
```

VFM は構文強調に [Prism](https://prismjs.com/) を利用しています。

### キャプションをつける (with caption)

**VFM**

````md
```javascript:app.js
function main() {}
```
````

あるいは

````md
```javascript title=app.js
function main() {}
```
````

**HTML**

```html
<figure class="language-javascript">
  <figcaption>app.js</figcaption>
  <pre>
    <code class="language-javascript">
      function main() {}
    </code>
  </pre>
</figure>
```

**CSS**

```css
figure[class^='language-'] {
}
figure[class^='language-'] figcaption {
}
figure[class^='language-'] pre {
}
figure[class^='language-'] pre code {
}
```

VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) では、コードブロックの `<figure>` にクラスがありません。言語はコードの性質なので、どちらのバージョンでも `<pre>` と `<code>` がそのクラスを持ちます。

| VFM | 現行 | 次期 |
| --- | --- | --- |
| ```` ```js:app.js ```` | `<figure class="language-js"><figcaption>app.js</figcaption><pre class="language-js"><code class="language-js">...</code></pre></figure>` | `<figure><figcaption>app.js</figcaption><pre class="language-js"><code class="language-js">...</code></pre></figure>` |

`<figure>` のクラスを前提にした CSS は適用されなくなります。`<figure>` は、言語のクラスを持つ中の `<pre>` で選択します。

| 選択する `<figure>` | 現行 | 次期 |
| --- | --- | --- |
| すべてのコードブロック | `figure[class^='language-']` | `figure:has(> pre)` |
| 特定の言語のコードブロック | `figure.language-javascript` | `figure:has(> pre.language-javascript)` |

```css
figure:has(> pre) {
}
figure:has(> pre) figcaption {
}
figure:has(> pre.language-javascript) {
}
figure:has(> pre.language-javascript) figcaption {
}
```

### pre にクラスを付けない言語 (Languages without the class of pre)

VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) では、`languagesWithoutPreClass` オプションで、`<pre>` に `language-*` クラスを付けないフェンス コード ブロックの言語を列挙できます。`<code>` は、どの言語でもそのクラスを持ちます。

- `stringify` / `VFM` API のオプション : `languagesWithoutPreClass: ['mermaid']`
- CLI オプション : `--languages-without-pre-class mermaid` (複数回指定可)
- フロントマター : `vfm:` プロパティへ `languagesWithoutPreClass: [mermaid]`

**VFM**

````md
```mermaid
graph TD
```
````

**HTML** (`languagesWithoutPreClass: ['mermaid']`)

```html
<pre><code class="language-mermaid"><span class="token keyword">graph</span> TD</code></pre>
```

`math` は、オプションの指定にかかわらず常にこの言語に含まれます。言語が `math` のフェンス コード ブロックはディスプレイ数式になり、変換処理は `language-math` クラスを持つ `<pre>` をインライン数式として扱うためです。[数式レンダラー (Math renderer)](#%E6%95%B0%E5%BC%8F%E3%83%AC%E3%83%B3%E3%83%80%E3%83%A9%E3%83%BC-math-renderer) を参照してください。

### ファイルから読み込む (Load from a file)

VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) では、`data-vfm-src` 属性を持つコードブロックに、属性で指定したファイルの内容を読み込みます。属性は、フェンス コード ブロックの info string 末尾の属性リストに書きます。値は Markdown ファイルを基準にした相対 URL です。ファイル名に URL で特別な意味を持つ文字が含まれる場合は、`#` を `%23`、`%` を `%25` のようにパーセント エンコードします。

**VFM**

````md
```javascript {data-vfm-src="./app.js"}
```
````

**app.js**

```javascript
function main() {}
```

**HTML**

```html
<pre class="language-javascript"><code data-vfm-src="./app.js" class="language-javascript"><span class="token keyword">function</span> <span class="token function">main</span><span class="token punctuation">(</span><span class="token punctuation">)</span> <span class="token punctuation">{</span><span class="token punctuation">}</span></code></pre>
```

読み込んだファイルの内容は、そのブロックの言語でハイライトされます。フェンス コード ブロックの中にテキストが書かれていた場合は、読み込んだ内容で置き換えられます。ファイル末尾の改行は取り除かれるため、同じコードをフェンス コード ブロックに直接書いた場合と同じ出力になります。`data-vfm-src` は `<code>` 要素の属性なので、Raw HTML で書いたコードブロック (`<pre><code data-vfm-src="./app.js"></code></pre>`) でも同じようにファイルを読み込みます。言語が `math` のフェンス コード ブロックでは、読み込んだ内容が数式として MathML に変換されます。

URL のフラグメントで、読み込む行を指定できます。形式は GitHub の行指定と同じです。

| フラグメント | 行 |
| --- | --- |
| `#L2` | 2 行目。 |
| `#L2-L4` | 2 行目から 4 行目まで。開始行を終了行より大きくすることはできません。 |

**VFM**

````md
```javascript {data-vfm-src="./app.js#L2-L3"}
```
````

フラグメントが有効な行指定でない場合は、ファイル全体を読み込み、警告を報告します。書式が不正なもの (`#L0`、`#L2-4` など)、開始行が終了行より大きいもの (`#L4-L2` など)、ファイルにない行を含むもの (3 行のファイルに対する `#L2-L9` など) が該当します。

```
input.md:1:1-2:4: Invalid fragment in `./app.js#L2-L9`: expected `L<n>` or `L<first>-L<last>` within the file's line range (first <= last); loading the whole file
```

読み込んだ行から先頭のインデントを取り除きます。スペースとタブ以外の文字を含む行を対象に、先頭のスペースとタブの最小文字数だけ、各行の先頭からインデントを取り除きます。次のファイルの 2 行目と 3 行目は、`if (x) {` と `  y();` として読み込まれます。

```javascript
function main() {
  if (x) {
    y();
  }
}
```

コードブロックまたはその祖先要素に `data-vfm-no-strip-indent` 属性を付けると、インデントを残します。祖先要素に付けた場合でも、その内側にあるコードブロックまたはより近い祖先要素に `data-vfm-strip-indent` 属性を付けると、インデントを取り除きます。両方の属性が指定されている場合は、コードブロックにより近い要素の属性が優先されます。

````md
```javascript {data-vfm-no-strip-indent data-vfm-src="./app.js#L2-L3"}
```
````

次の例では、1 つ目のコードブロックはインデントを残し、2 つ目のコードブロックはインデントを取り除きます。

````md
<div data-vfm-no-strip-indent>

```javascript {data-vfm-src="./app.js#L2-L3"}
```

```javascript {data-vfm-strip-indent data-vfm-src="./app.js#L2-L3"}
```

</div>
````

`codeSrcLoader` オプションの `stripIndent` を `false` にすると、ファイルから読み込むコードブロックのインデントを既定で残します。この場合でも、コードブロックまたはその祖先要素に `data-vfm-strip-indent` 属性を付けると、インデントを取り除きます。

- `VFM` API のオプション : `codeSrcLoader: { stripIndent: false }`
- フロントマター : `vfm:` プロパティへ `codeSrcLoader: { stripIndent: false }`

相対 URL の基準になるパスは、プロセッサーが処理するファイルの `path` です。`VFM(options).process(new VFile({ path: 'input.md', value }))` のように指定します。[Vivliostyle CLI](https://github.com/vivliostyle/vivliostyle-cli) はこのパスを設定します。`stringify` と `vfm` コマンドは、パスを設定せずに Markdown を処理します。

ファイルを読み込めない場合は、コードブロックの内容をそのまま出力し、警告を報告します。Markdown にパスがない場合、`data-vfm-src` がローカルのファイルを指していない場合 (`https:` の URL など)、ファイルの読み取りに失敗した場合が該当します。

```
input.md:1:1-2:4: Cannot load `./missing.js`: ENOENT: no such file or directory, open '/work/missing.js'
```

警告は `VFM(options).process()` が返すファイルの `messages` プロパティに格納され、Vivliostyle CLI ではログに出力されます。

`VFM` API の `fileSystem` オプションには、`readFileSync` メソッドを持つファイル読み込み用のオブジェクトを指定します。`readFileSync` は `/` 区切りの絶対パスを受け取ってファイルのテキストを返し、読み取れない場合は例外を投げます。デフォルトは `nodeFileSystem` で、Node.js を使ってファイルを UTF-8 として読み込みます。

```js
import { VFM, nodeFileSystem } from '@vivliostyle/vfm';

const files = new Map([['/work/app.js', 'function main() {}\n']]);

const processor = VFM({
  fileSystem: {
    readFileSync: (path) =>
      files.get(path) ?? nodeFileSystem.readFileSync(path),
  },
});
```

### コードの行を囲む (Wrap code lines)

VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) では、`data-vfm-wrap-code-lines` 属性を付けたコードブロックの各行を `<span class="code-line">` で囲みます。この要素を使うと行単位で CSS を適用でき、行番号などを表示できます。属性は、フェンス コード ブロックの info string 末尾の属性リストに書きます。

**VFM**

````md
```javascript {data-vfm-wrap-code-lines}
function main() {
  run();
}
```
````

**HTML**

```html
<pre class="language-javascript"><code data-vfm-wrap-code-lines="" class="language-javascript"><span class="code-line"><span class="token keyword">function</span> <span class="token function">main</span><span class="token punctuation">(</span><span class="token punctuation">)</span> <span class="token punctuation">{</span></span>
<span class="code-line">  <span class="token function">run</span><span class="token punctuation">(</span><span class="token punctuation">)</span><span class="token punctuation">;</span></span>
<span class="code-line"><span class="token punctuation">}</span></span></code></pre>
```

コメントのように複数行にまたがるシンタックス ハイライトのトークンは、行ごとの要素に分割します。

**CSS**

次の CSS は行番号を表示します。行が複数行に折り返された場合、行番号はその先頭の行に表示されます。行番号は改ページをまたいでも連続します。

```css
pre {
  position: relative;
  padding-left: 3.8em;
  counter-reset: line;
}
.code-line::before {
  counter-increment: line;
  content: counter(line);
  position: absolute;
  left: 0;
  width: 3em;
  text-align: right;
}
```

特定のコードブロックの行番号を別の値から始めるには、コードブロックの `style` 属性で CSS のカウンターをリセットします。次の例では、行番号が 43 から始まります。

````md
```javascript {data-vfm-wrap-code-lines style="counter-reset: line 42"}
function main() {}
```
````

祖先要素に `data-vfm-wrap-code-lines` 属性を付けると、その中にあるすべてのコードブロックの行を囲みます。その要素の中でも、コードブロックまたはより近い祖先要素に `data-vfm-no-wrap-code-lines` 属性を付けると、行を囲みません。両方の属性が指定されている場合は、コードブロックにより近い要素の属性が優先されます。

````md
<div data-vfm-wrap-code-lines>

```javascript
function main() {}
```

```javascript {data-vfm-no-wrap-code-lines}
function main() {}
```

</div>
````

`wrapCodeLines` オプションを `true` にすると、文書内のすべてのコードブロックの行を囲みます。コードブロックまたはその祖先要素に `data-vfm-no-wrap-code-lines` 属性を付けると、行を囲みません。

- `stringify` / `VFM` API のオプション : `wrapCodeLines: true`
- CLI オプション : `--wrap-code-lines`
- フロントマター : `vfm:` プロパティへ `wrapCodeLines: true`

### コードに改行マーカーを挿入する (Insert code break markers)

VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) では、`insertCodeBreakMarker` オプションを指定すると、コードブロックの行が 1 行分の幅を超える位置ごとに、空の `<span class="code-break-marker">` を挿入します。この要素を使うと、CSS でその位置に記号を表示して強制的に改行できます。幅は半角文字の数を単位とする整数です。文字の幅は [string-width](https://github.com/sindresorhus/string-width) で数えます。たとえば、[East Asian Width](https://www.unicode.org/reports/tr11/) が Wide または Fullwidth の文字は 2、濁点付きの半角カナ (`ｶﾞ`) も 2 です。オプションの `breakAt` には、1 行分の幅を指定します。`markSize` は必須で、改行マーカーの位置に CSS で表示する記号の幅を指定します。改行位置から行末までの幅が `markSize` 以下の場合は、残りが記号のための余白に収まるので、改行マーカーを挿入しません。

- `stringify` / `VFM` API のオプション : `insertCodeBreakMarker: { breakAt: 40, markSize: 3 }`
- CLI オプション : `--insert-code-break-marker-break-at 40 --insert-code-break-marker-mark-size 3`
- フロントマター : `vfm:` プロパティへ `insertCodeBreakMarker: { breakAt: 40, markSize: 3 }`

**VFM**

````md
```text
あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほ
```
````

**HTML** (`insertCodeBreakMarker: { breakAt: 40, markSize: 3 }`)

```html
<pre class="language-text"><code class="language-text">あいうえおかきくけこさしすせそたちつてと<span class="code-break-marker"></span>なにぬねのはひふへほ</code></pre>
```

**CSS**

次の CSS は、改行マーカーの位置に記号を表示し、その後ろで改行します。記号は 1 行分の文字の後ろに付くので、`breakAt` には、コードブロックの幅に入る半角文字の数から `markSize` を引いた値を指定します。`<pre>` は行を折り返さないので、それでも幅を超えた行はコードブロックからはみ出します。

```css
pre {
  tab-size: 4;
}
.code-break-marker::before {
  content: ' ↩\A';
}
```

`content` の `\A` (改行文字) は、擬似要素が `<pre>` の `white-space: pre` を継承するので改行になります。

タブは次のタブ位置まで進みます。タブ位置の間隔は `tabSize` にコードのフォントの半角文字の数で指定し、既定値は `4` です。`<pre>` と `<code>` のフォントサイズが同じであれば、CSS の `tab-size: 4` と一致します。CSS はタブ位置を `<pre>` 要素のフォントで計算するので、`<code>` にだけフォントサイズを指定している場合は、`tab-size` を長さで指定します (3mm のフォントなら `tab-size: 6mm`)。

- `stringify` / `VFM` API のオプション : `insertCodeBreakMarker: { breakAt: 40, markSize: 3, tabSize: 8 }`
- CLI オプション : `--insert-code-break-marker-tab-size 8`
- フロントマター : `vfm:` プロパティへ `insertCodeBreakMarker: { breakAt: 40, markSize: 3, tabSize: 8 }`

`breakAt` を指定すると、すべてのコードブロックに改行マーカーを挿入します。コードブロックまたはその祖先要素に `data-vfm-no-insert-code-break-marker` 属性を付けると、改行マーカーを挿入しません。祖先要素に付けた場合でも、その内側にあるコードブロックまたはより近い祖先要素に `data-vfm-insert-code-break-marker` 属性を付けると、改行マーカーを挿入します。両方の属性が指定されている場合は、コードブロックにより近い要素の属性が優先されます。

````md
```text {data-vfm-no-insert-code-break-marker}
あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほ
```
````

## コマンドライン (Command line)

`vfm` コマンドは、引数に指定したファイルを変換します。ファイルを指定しなければ、標準入力のテキストを変換します。

```bash
vfm input.md
echo "# Title" | vfm --partial
```

VFM の現行バージョン (`packages/vfm`、remark-parse 8) は、コマンドラインを [meow](https://github.com/sindresorhus/meow) で解析します。VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) は、Node.js の [`util.parseArgs`](https://nodejs.org/api/util.html#utilparseargsconfig) で解析し、解釈できない指定をエラーにします。エラーは捕捉されない例外になり、Node.js がスタック トレースとともに標準エラー出力へ表示します。終了コードは `1` です。

| コマンドライン | 現行バージョン | 次期バージョン |
| --- | --- | --- |
| 未知のオプション : `vfm --partail input.md` | `input.md` がオプションの値になり、`vfm` は標準入力を待ちます。 | `Unknown option '--partail'.` で始まるエラーになります。 |
| キャメルケースのオプション名 : `vfm --hardLineBreaks input.md` | `--hard-line-breaks` と同じです。 | 未知のオプションとしてエラーになります。 |
| 値を取らないオプションへの値 : `vfm --partial=false input.md` | `--partial` を指定しないときと同じです。 | エラー : `Option '-p, --partial' does not take an argument` |
| 値のないオプション : `vfm input.md --title` | オプションは無視されます。 | エラー : `Option '--title <value>' argument missing` |
| 選択肢にない値 : `vfm --img-figcaption-order foo input.md` | スタック トレースを表示します。 | エラー : `Invalid type: Expected ("img-figcaption" \| "figcaption-img") but received "foo"` |
| 複数のファイル名 : `vfm a.md b.md` | 2 つ目以降のファイル名は無視されます。 | エラー : `Too many arguments. Expected 1 file name but got 2.` |
| 読めないファイル : `vfm none.md` | スタック トレースを標準出力へ表示します。終了コードは `0` です。 | エラー : `ENOENT: no such file or directory, open 'none.md'` |
| 変換中のエラー (`input.md` の YAML フロントマターが不正など) : `vfm input.md` | スタック トレースを標準出力へ表示します。終了コードは `0` です。 | `unexpected end of the stream within a flow collection (2:1)` で始まるエラーになります。 |
| 廃止したオプション : `--disable-format-html`、`--captionless-image-policy <value>`、`--hard-line-breaks`、`--math-renderer <value>`、`--disable-math` | 機能します。 | ヘルプに表示されません。指定しても無視され、ファイル名は失われません。 |

次期バージョンのヘルプは、現行バージョンのヘルプと以下のオプションが異なります。これら以外のオプションは、どちらのヘルプにも表示されます。

- 次期バージョンのヘルプだけに表示されるオプション
  - `--line-breaks`
  - `--languages-without-pre-class`
  - `--wrap-code-lines`
  - `--insert-code-break-marker-break-at`
  - `--insert-code-break-marker-mark-size`
  - `--insert-code-break-marker-tab-size`
  - `--no-parse-figcaption-as-inline`
  - `--help`
  - `--version`
- 現行バージョンのヘルプだけに表示されるオプション
  - `--hard-line-breaks`
  - `--disable-format-html`
  - `--disable-math`
  - `--math-renderer`
  - `--captionless-image-policy`
  - `--parse-figcaption-as-inline`
- 補足
  - `--help` と `--version` はどちらのバージョンでも機能します。現行バージョンはヘルプに表示しません。
  - `--parse-figcaption-as-inline` は次期バージョンの既定です。指定は受け付けられ、ヘルプには代わりに `--no-parse-figcaption-as-inline` が表示されます。
  - 現行バージョンのヘルプだけに表示されるその他のオプションは、上の表にある廃止したオプションです。

## 強調と CJK (Emphasis and CJK)

強調 (`*` / `_`)、強い強調 (`**` / `__`)、打ち消し線 (`~~`) は CommonMark と GFM に従います。CommonMark は区切り記号の前後の文字からそれが開きか閉じかを判定します ([flanking delimiter run](https://spec.commonmark.org/0.31.2/#left-flanking-delimiter-run))。区切り記号の内側が約物で外側が文字の場合は強調として認識されません。日本語、中国語、韓国語は単語を空白で区切らないため、`**構文木（AST）**に変換` は記号がそのまま残ってしまいます。

そのため VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) は [remark-cjk-friendly](https://github.com/tats-u/markdown-cjk-friendly/tree/main/packages/remark-cjk-friendly) と [remark-cjk-friendly-gfm-strikethrough](https://github.com/tats-u/markdown-cjk-friendly/tree/main/packages/remark-cjk-friendly-gfm-strikethrough) により [CommonMark の CJK friendly 修正仕様](https://github.com/tats-u/markdown-cjk-friendly/blob/main/specification.md)を採用します。`*` や `~` に CJK 文字が隣接する場合は約物の判定を省略します。現行バージョン (`packages/vfm`、remark-parse 8) にこの規則はありませんが、flanking 規則を緩く適用するため、CJK の文章の大半で両バージョンの出力は一致します。

現行バージョンと次期バージョンの比較を表に示します。

| VFM | 現行 | 次期 |
| --- | --- | --- |
| `これは**強調**です` | `これは<strong>強調</strong>です` | 同じ |
| `内に**@rule**を書き` | `内に<strong>@rule</strong>を書き` | 同じ |
| `を **構文木（AST）**に変換` | `を <strong>構文木（AST）</strong>に変換` | 同じ |
| `これは*「斜体」*です` | `これは<em>「斜体」</em>です` | 同じ |
| `これは~~（削除）~~です` | `これは<del>（削除）</del>です` | 同じ |
| `それは、__「強調」__である。` | `それは、<strong>「強調」</strong>である。` | `それは、__「強調」__である。` |
| `日本語_斜体_日本語` | `日本語<em>斜体</em>日本語` | `日本語_斜体_日本語` |
| `English **(note)**text` | `English <strong>(note)</strong>text` | `English **(note)**text` |

末尾の 3 行は次期バージョンで出力が変わります。

- `_` と `__`
  - CommonMark は文字に挟まれたアンダースコアを区切り記号として扱いません (`snake_case`)。CJK friendly 修正仕様もこの規則を変えません。
  - `*` / `**` を使うか、区切り記号の外側に空白を入れてください: `それは、 __「強調」__ である。`
- CJK 文字を含まない文章
  - CommonMark の規則をそのまま適用します。GitHub と同じ挙動です。
  - 区切り記号の外側に空白を入れてください: `English **(note)** text`

## 脚注 (Footnotes)

脚注の定義は [Pandoc](https://pandoc.org/MANUAL.html#footnotes) のようになります。

**VFM**

```markdown
VFM は GitHub リポジトリで開発しています[^1].
イシューは GitHub で管理します[^イシュー].

[^1]: [VFM](https://github.com/vivliostyle/vfm)

[^イシュー]: [イシュー](https://github.com/vivliostyle/vfm/issues)
```

**HTML**

```html
    <p>
      VFM は GitHub リポジトリで開発しています<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.
      イシューは GitHub で管理します<a id="fnref2" href="#fn2" class="footnote-ref" role="doc-noteref"><sup>2</sup></a>.
    </p>
    <section class="footnotes" role="doc-endnotes">
      <hr>
      <ol>
        <li id="fn1" role="doc-endnote"><a href="https://github.com/vivliostyle/vfm">VFM</a><a href="#fnref1" class="footnote-back" role="doc-backlink">↩</a></li>
        <li id="fn2" role="doc-endnote"><a href="https://github.com/vivliostyle/vfm/issues">イシュー</a><a href="#fnref2" class="footnote-back" role="doc-backlink">↩</a></li>
      </ol>
    </section>
```

**CSS**

```css
.footnotes {
}
```

VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) では、`footnote: 'pandoc'` は [Pandoc](https://pandoc.org/) 3.15 と同じ脚注 HTML を出力します。前述の例は次の HTML になります。

```html
<p>VFM は GitHub リポジトリで開発しています<a href="#fn1" class="footnote-ref" id="fnref1" role="doc-noteref"><sup>1</sup></a>.
イシューは GitHub で管理します<a href="#fn2" class="footnote-ref" id="fnref2" role="doc-noteref"><sup>2</sup></a>.</p>
<section id="footnotes" class="footnotes footnotes-end-of-document" role="doc-endnotes">
<hr>
<ol>
<li id="fn1"><p><a href="https://github.com/vivliostyle/vfm">VFM</a><a href="#fnref1" class="footnote-back" role="doc-backlink">↩︎</a></p></li>
<li id="fn2"><p><a href="https://github.com/vivliostyle/vfm/issues">イシュー</a><a href="#fnref2" class="footnote-back" role="doc-backlink">↩︎</a></p></li>
</ol>
</section>
```

現行バージョンと次期バージョンの違いは次の表のとおりです。

| | 現行バージョン | 次期バージョン |
| --- | --- | --- |
| `<section>` の属性 | `class="footnotes"` | `id="footnotes"` と `class="footnotes footnotes-end-of-document"` |
| `<li>` の属性 | `id` と `role="doc-endnote"` | `id` |
| 単一段落の脚注 | 内容を `<li>` の直下に出力 | 内容を `<p>` で囲んで出力 |
| バックリンクの文字 | `↩` (U+21A9) | `↩︎` (U+21A9 + U+FE0E [VARIATION SELECTOR-15]。iOS で矢印が絵文字として表示されるのを防ぐため) |
| 末尾が段落以外 (リストなど) の脚注のバックリンク | 独立した `<p>` で囲む | 末尾ブロックの後で改行し、`<li>` の直下に出力 |
| 脚注参照 (`<a>`) の属性順 | `id`、`href`、`class`、`role` | `href`、`class`、`id`、`role` |

`[role='doc-endnote']` を指定している CSS は、次期バージョンでは適用されません。代わりに `.footnotes > ol > li` を使用してください。

どちらのバージョンでも、同じ定義への複数の参照は 1 つの脚注を共有します。各参照には同じ脚注番号が付き、2 回目以降の参照には `fnref1-1`、`fnref1-2` のような `id` が振られ、脚注には各参照へのバックリンクが付きます。一方、Pandoc 3.15 は参照ごとに別々の脚注を出力します。脚注の共有については [Pandoc で議論中](https://github.com/jgm/pandoc/issues/1603)です。

### 脚注モード (Footnote mode)

脚注の出力方法を `footnote` オプションで選択します (`pandoc`、`dpub`、`gcpm`)。既定値は、VFM の現行バージョン (`packages/vfm`、remark-parse 8) では `pandoc`、次期バージョン (`packages-next/vfm`、remark 13 世代) では `dpub` です。

- `stringify` / `VFM` API のオプション : `footnote: 'dpub'`
- CLI オプション : `--footnote dpub`
- フロントマター : `vfm:` プロパティへ `footnote: 'dpub'`

**VFM**

```markdown
VFM は GitHub リポジトリで開発しています[^1]。

[^1]: [VFM](https://github.com/vivliostyle/vfm)
```

**HTML** (`footnote: 'pandoc'`、既定、現行バージョン)

文書末尾の後注 (endnote) セクションへ脚注を集めます。前述の例を参照してください。

**HTML** (`footnote: 'dpub'`、既定、次期バージョン)

[DPUB-ARIA](https://www.w3.org/TR/dpub-aria-1.1/) に従い、各脚注を `<aside role="doc-footnote">` 要素として、脚注の定義の位置へ配置します。

```html
<p>
  VFM は GitHub リポジトリで開発しています<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>。
</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a><a href="https://github.com/vivliostyle/vfm">VFM</a></aside>
```

**HTML** (`footnote: 'gcpm'`)

[CSS GCPM](https://www.w3.org/TR/css-gcpm-3/#footnotes) による脚注フロートのために、参照位置へ各脚注を `<span class="footnote">` としてインラインに埋め込みます。

```html
<p>
  VFM は GitHub リポジトリで開発しています<span class="footnote" id="fn-1" role="doc-footnote"><a href="https://github.com/vivliostyle/vfm">VFM</a></span>。
</p>
```

**CSS**

```css
/* dpub */
aside.footnote {
}

/* gcpm */
span.footnote {
  float: footnote;
}
```

`dpub` モードと `gcpm` モードでは、脚注定義の先頭の段落だけが脚注の内容として出力されます。

**VFM**

```markdown
VFM は GitHub リポジトリで開発しています[^1]。

[^1]: [VFM](https://github.com/vivliostyle/vfm)

    イシューは GitHub で管理します。
```

**HTML** (`footnote: 'dpub'`)

```html
<p>VFM は GitHub リポジトリで開発しています<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>。</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a><a href="https://github.com/vivliostyle/vfm">VFM</a></aside>
```

2 つ目の段落は出力されません。

VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) では、出力されなかった内容について警告を報告します。

```
input.md:5:5-5:25: Footnote content after the first paragraph is omitted in `dpub` mode
```

警告は `VFM(options).process()` が返すファイルの `messages` プロパティに格納され、[Vivliostyle CLI](https://github.com/vivliostyle/vivliostyle-cli) ではログに出力されます。

現行バージョンと次期バージョンの違いは次の表のとおりです。

| 脚注定義 | 現行 | 次期 |
| --- | --- | --- |
| 段落の後に別のブロックが続く | 最初の段落を出力 | 最初の段落を出力し、警告を報告 |
| 段落以外のブロック (リストなど) で始まる | すべてのブロックを出力。`gcpm` モードではブロックが脚注の外に出て、本文として出力される | 空の脚注を出力し、警告を報告 |

VFM の次期バージョンでは、`dpub` モードに `allowBlockContent` オプションがあります。`true` を指定すると、脚注定義のすべてのブロックが脚注の内容として出力され、警告は報告されません。段落は、段落 1 つの脚注定義のものも含めて `<p>` で出力されます。既定値は `false` です。

- `stringify` / `VFM` API のオプション : `footnote: { mode: 'dpub', allowBlockContent: true }`
- フロントマター : `vfm:` プロパティへ `footnote: { mode: 'dpub', allowBlockContent: true }`

前述の例は、`allowBlockContent: true` では次の HTML になります。

```html
<p>VFM は GitHub リポジトリで開発しています<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>。</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a><p><a href="https://github.com/vivliostyle/vfm">VFM</a></p>
<p>イシューは GitHub で管理します。</p></aside>
```

### インライン脚注 (Inline footnotes)

VFM の現行バージョン (`packages/vfm`、remark-parse 8) は、[Pandoc](https://pandoc.org/MANUAL.html#extension-inline_notes) と同じく `^[...]` をインライン脚注として読みます。脚注の内容を参照の位置に記述します。

**VFM**

```markdown
脚注は行の中に記述することもできます^[この部分が脚注です。].
```

**HTML** (現行バージョン、`footnote: 'pandoc'`)

```html
<p>脚注は行の中に記述することもできます<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p>
<section class="footnotes" role="doc-endnotes">
  <hr>
  <ol>
    <li id="fn1" role="doc-endnote">この部分が脚注です。<a href="#fnref1" class="footnote-back" role="doc-backlink">↩</a></li>
  </ol>
</section>
```

現行バージョンの `dpub` モードは、インライン脚注の `<aside>` を、参照を含むブロック要素の直後へ配置します。

VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) にインライン脚注の記法はありません。`^[...]` は CommonMark と同じくただの文字列です。脚注は参照と定義 (`[^1]` と `[^1]: ...`) で記述してください。

**HTML** (次期バージョン)

```html
<p>脚注は行の中に記述することもできます^[この部分が脚注です。].</p>
```

## フロントマター／前付け (Frontmatter)

フロントマター／前付けは Markdown ファイル単位でメタデータを定義するための方法です。ファイルの冒頭へ YAML で記述します。

YAML の解析には [js-yaml](https://www.npmjs.com/package/js-yaml) を使用しています。スキーマは [JSON_SCHEMA](https://yaml.org/spec/1.2/spec.html#id2803231) です。

js-yaml の解析は `key:` を `key: null` にします。しかし VFM はこれを空の文字列として扱います。属性値のプロパティとして `key:` または `key:""` が指定された場合は `key=""` を出力します。

**VFM**

```yaml
---
id: 'my-page'
lang: 'ja'
dir: 'ltr'
class: 'my-class'
title: 'Title'
html:
  data-color-mode: 'dark'
  data-light-theme: 'light'
  data-dark-theme: 'dark'
body:
  id: 'body'
  class: 'foo bar'
base:
  target: '_top'
  href: 'https://www.example.com/'
meta:
  - name: 'theme-color'
    media: '(prefers-color-scheme: light)'
    content: 'red'
  - name: 'theme-color'
    media: '(prefers-color-scheme: dark)'
    content: 'darkred'
link:
  - rel: 'stylesheet'
    href: 'sample1.css'
  - rel: 'stylesheet'
    href: 'sample2.css'
script:
  - type: 'text/javascript'
    src: 'sample1.js'
  - type: 'text/javascript'
    src: 'sample2.js'
vfm:
  math: false
  theme: 'theme.css'
  partial: false
  hardLineBreaks: false
  disableFormatHtml: false
author: 'Author'
---

テキスト
```

**HTML**

```html
<!doctype html>
<html data-color-mode="dark" data-light-theme="light" data-dark-theme="dark" id="my-page" lang="ja" dir="ltr" class="my-class">
  <head>
    <meta charset="utf-8">
    <title>Title</title>
    <base target="_top" href="https://www.example.com/">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" media="(prefers-color-scheme: light)" content="red">
    <meta name="theme-color" media="(prefers-color-scheme: dark)" content="darkred">
    <meta name="author" content="Author">
    <link rel="stylesheet" href="sample1.css">
    <link rel="stylesheet" href="sample2.css">
    <script type="text/javascript" src="sample1.js"></script>
    <script type="text/javascript" src="sample2.js"></script>
  </head>
  <body id="body" class="my-class foo bar">
    <p>テキスト</p>
  </body>
</html>
```

**CSS**

```css
.my-class {
}

.foo.bar {
}
```

### 定義済みのプロパティ (Defined properties)

| プロパティ | データ型 | 説明 |
| -------: | :--------: | --- |
| `id`     | `String`   | `<html id="...">` |
| `lang`   | `String`   | `<html lang="...">` |
| `dir`    | `String`   | `<html dir="...">`、指定可能な値は `ltr`、`rtl` または `auto`。 |
| `class`  | `String`   | `<html class="...">` と `<body class="...">` へ反映される。|
| `title`  | `String`   | `<title>...</title>` がない場合、コンテンツの最初の見出しがタイトルになる。 |
| `html`   | `Object`   | `<html key="value">`、キーと値のペアが `<html>` の属性になる。 |
| `body`   | `Object`   | `<body key="value">`、キーと値のペアが `<body>` の属性になる。 |
| `base`   | `Object`   | `<base key="value">`、キーと値のペアが `<base>` の属性になる。 |
| `meta`   | `Object[]` |  `<meta key="value">`、キーと値のペアが `<meta>` の属性となる。 |
| `link`   | `Object[]` | `<meta key="value">`、キーと値のペアが `<link>` の属性となる。 |
| `script` | `Object[]` | `<script key="value">`、キーと値のペアが `<script>` の属性となる。 |
| `vfm`    | `Object`   | VFM の設定。 |
| `head`   | -          | 将来の利用に予約済み。 |
| `style`  | -          | 将来の利用に予約済み。 |
| その他 |`String`|`<meta name="key" content="value">`、キーと値のペアは単独の `<meta>` になる。 |

**vfm**

| プロパティ| データ型| 初期値 | 説明 |
| ------------------: | :-------: | :-----: | --- |
| `math`              | `Boolean` | `true`  | 数式を有効にする。次期バージョンでは廃止し、数式は常に有効。[数式レンダラー (Math renderer)](#%E6%95%B0%E5%BC%8F%E3%83%AC%E3%83%B3%E3%83%80%E3%83%A9%E3%83%BC-math-renderer) を参照。 |
| `mathRenderer`      | `String`  | `'mathjax'` | 数式レンダラー。指定可能な値は `'mathjax'` または `'mathml'`。次期バージョンでは廃止。[数式レンダラー (Math renderer)](#%E6%95%B0%E5%BC%8F%E3%83%AC%E3%83%B3%E3%83%80%E3%83%A9%E3%83%BC-math-renderer) を参照。 |
| `partial`           | `Boolean` | `false` | Markdown 部分だけを HTML 化する。`<body>` 以上は出力されない。 |
| `hardLineBreaks`    | `Boolean` | `false` | 空白を必要とせず強制改行の位置へ `<br>` を追加。次期バージョンでは `lineBreaks` に置き換え。[改行 (Line breaks)](#%E6%94%B9%E8%A1%8C-line-breaks) を参照。 |
| `disableFormatHtml` | `Boolean` | `false` | HTML の自動整形を無効にする。次期バージョンでは廃止。[HTML の整形 (HTML format)](#html-%E3%81%AE%E6%95%B4%E5%BD%A2-html-format) を参照。 |
| `theme`             | `String`  | -       | Vivliostyle の theme パッケージか、CSS ファイルをそのまま指定する。 |
| `imgFigcaptionOrder` | `String` | `'img-figcaption'` | `figure` 内の `img` と `figcaption` の順序。指定可能な値は `'img-figcaption'` または `'figcaption-img'`。[img と figcaption の順序 (Order of img and figcaption)](#img-%E3%81%A8-figcaption-%E3%81%AE%E9%A0%86%E5%BA%8F-order-of-img-and-figcaption) を参照。 |
| `assignIdToFigcaption` | `Boolean` | `false` | ID を `img` / `code` ではなく `figcaption` へ付与する。[figcaption への ID 付与 (Assign ID to figcaption)](#figcaption-%E3%81%B8%E3%81%AE-id-%E4%BB%98%E4%B8%8E-assign-id-to-figcaption) を参照。 |
| `codeSrcLoader` | `Object` | -     | `data-vfm-src` で読み込むコードの設定。例 : `stripIndent: false`。次期バージョンのみ。[ファイルから読み込む (Load from a file)](#%E3%83%95%E3%82%A1%E3%82%A4%E3%83%AB%E3%81%8B%E3%82%89%E8%AA%AD%E3%81%BF%E8%BE%BC%E3%82%80-load-from-a-file) を参照。 |
| `languagesWithoutPreClass` | `String[]` | -     | `<pre>` に `language-*` クラスを付けないフェンス コード ブロックの言語。次期バージョンのみ。[pre にクラスを付けない言語 (Languages without the class of pre)](#pre-%E3%81%AB%E3%82%AF%E3%83%A9%E3%82%B9%E3%82%92%E4%BB%98%E3%81%91%E3%81%AA%E3%81%84%E8%A8%80%E8%AA%9E-languages-without-the-class-of-pre) を参照。 |
| `wrapCodeLines` | `Boolean` | `false` | コードブロックの各行を `<span class="code-line">` で囲む。次期バージョンのみ。[コードの行を囲む (Wrap code lines)](#%E3%82%B3%E3%83%BC%E3%83%89%E3%81%AE%E8%A1%8C%E3%82%92%E5%9B%B2%E3%82%80-wrap-code-lines) を参照。 |
| `insertCodeBreakMarker` | `Object` | -     | コードブロックの行が 1 行分の幅を超える位置に挿入する改行マーカーの設定。例 : `breakAt: 40, markSize: 3`。次期バージョンのみ。[コードに改行マーカーを挿入する (Insert code break markers)](#%E3%82%B3%E3%83%BC%E3%83%89%E3%81%AB%E6%94%B9%E8%A1%8C%E3%83%9E%E3%83%BC%E3%82%AB%E3%83%BC%E3%82%92%E6%8C%BF%E5%85%A5%E3%81%99%E3%82%8B-insert-code-break-markers) を参照。 |
| `captionlessImagePolicy` | `String` | `'paragraph'` | `alt` が空の画像だけからなる段落の出力方法。指定可能な値は `'paragraph'`、`'figure'` または `'figure-with-figcaption'`。[キャプションなし画像のポリシー (Captionless image policy)](#%E3%82%AD%E3%83%A3%E3%83%97%E3%82%B7%E3%83%A7%E3%83%B3%E3%81%AA%E3%81%97%E7%94%BB%E5%83%8F%E3%81%AE%E3%83%9D%E3%83%AA%E3%82%B7%E3%83%BC-captionless-image-policy) を参照。次期バージョンでは廃止。 |
| `parseFigcaptionAsInline` | `Boolean` | `false` | キャプションのテキストをインライン Markdown として再解析する。次期バージョンの既定値は `true`。[キャプションのインライン Markdown 解析 (Parse figcaption as inline markdown)](#%E3%82%AD%E3%83%A3%E3%83%97%E3%82%B7%E3%83%A7%E3%83%B3%E3%81%AE%E3%82%A4%E3%83%B3%E3%83%A9%E3%82%A4%E3%83%B3-markdown-%E8%A7%A3%E6%9E%90-parse-figcaption-as-inline-markdown) を参照。 |
| `footnote`          | `String`  | `'pandoc'` | 脚注の出力モード。指定可能な値は `'pandoc'`、`'dpub'` または `'gcpm'`。次期バージョンでの既定値は `'dpub'`。[脚注モード (Footnote mode)](#%E8%84%9A%E6%B3%A8%E3%83%A2%E3%83%BC%E3%83%89-footnote-mode) を参照。 |
| `rewriteRelativeHrefExtensions` | `Boolean` または `String[]` | `false` | 相対リンクの拡張子を `.html` へ書き換える。[相対リンク拡張子の書き換え (Rewrite relative href extensions)](#%E7%9B%B8%E5%AF%BE%E3%83%AA%E3%83%B3%E3%82%AF%E6%8B%A1%E5%BC%B5%E5%AD%90%E3%81%AE%E6%9B%B8%E3%81%8D%E6%8F%9B%E3%81%88-rewrite-relative-href-extensions) を参照。 |
| `table`             | `Object`  | -       | 表の出力設定。例: `cell: 'align-class'`。[セル揃えの出力 (Cell alignment output)](#%E3%82%BB%E3%83%AB%E6%8F%83%E3%81%88%E3%81%AE%E5%87%BA%E5%8A%9B-cell-alignment-output) を参照。 |

### プロパティのオプション (Priority with options)

同じ目的の仕様が複数ある場合、優先順位は以下の通りになります。

1. フロントマター／前付け
2. VFM オプション

フロントマター／前付けにおいて `html` プロパティでルートの `id` と重複した `id` が指定されている場合、ルートで定義された方が優先されます。

```yaml
---
id: 'sample1'
html:
  id: 'sample2'
---
```

この例では `sample1` が採用されました。

```html
<html id="sample1">
</html>
```

### class プロパティの結合 (Merge class properties)

最上層と `html`、`body` の `class` プロパティはスペース区切りで結合されます。

```yaml
---
class: 'root'
html:
  class: 'html'
body:
  class: 'body sample'
---
```

以下は結合された例です。

```html
<html class="root html">
  <body class="root body sample">
  </body>
</html>
```

## 強制改行（オプション） (Hard new line (optional))

- 改行すると行末へ `<br/>` が付きます
- 2 行連続の改行は新しいブロックを生成します

この機能はオプションです。Node.js API はオプションとして `hardLineBreaks: true`、CLI では `--hard-line-breaks` を指定することで有効化されます。VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) では、`lineBreaks: 'hard'` と `--line-breaks hard` です。[改行 (Line breaks)](#%E6%94%B9%E8%A1%8C-line-breaks) を参照してください。

**VFM**

```md
はじめまして。

Vivliostyle Flavored Markdown（略して VFM）の世界へようこそ。
VFM は出版物の執筆に適した Markdown 方言であり、Vivliostyle プロジェクトのために策定・実装されました。
```

**HTML**

```html
<!-- hardLineBreaks: true -->
<p>はじめまして。</p>
<p>
  Vivliostyle Flavored Markdown（略して VFM）の世界へようこそ。<br />
  VFM は出版物の執筆に適した Markdown 方言であり、Vivliostyle
  プロジェクトのために策定・実装されました。
</p>

<!-- hardLineBreaks: false (Default) -->
<p>はじめまして。</p>
<p>
  Vivliostyle Flavored Markdown（略して VFM）の世界へようこそ。 VFM
  は出版物の執筆に適した Markdown 方言であり、Vivliostyle
  プロジェクトのために策定・実装されました。
</p>
```

**CSS**

```css
p {
}
```

## HTML の整形 (HTML format)

VFM の現行バージョン (`packages/vfm`、remark-parse 8) は、出力する HTML を整形します。ブロック要素ごとに改行し、インデントを付けます。`disableFormatHtml: true` (CLI は `--disable-format-html`、フロントマターは `vfm.disableFormatHtml`) を指定すると整形しません。

VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) は HTML を整形しません。出力は、現行バージョンで `disableFormatHtml: true` を指定したときと同じです。

- HTML は整形しなくても機能します。Vivliostyle Viewer は出力をそのまま読み込みます。
- 整形は空白を追加するので、描画結果が変わることがあります。現行バージョンでは、`mathRenderer: 'mathml'` のインライン数式で `<math>` の内側と前後に改行とインデントが入ります。
- 出力の構造を読みたいときは、[Prettier](https://prettier.io/) など好みのツールで整形してください。

**VFM**

```md
# Title

Text *em*

- item
```

**HTML**

現行バージョン:

```html
<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <title>Title</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
  </head>
  <body>
    <section class="level1">
      <h1 id="title">Title</h1>
      <p>Text <em>em</em></p>
      <ul>
        <li>item</li>
      </ul>
    </section>
  </body>
</html>
```

次期バージョン:

```html
<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>Title</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body>
<section class="level1"><h1 id="title">Title</h1><p>Text <em>em</em></p><ul>
<li>item</li>
</ul></section>
</body>
</html>
```

次期バージョンで廃止するものを表に示します。

| 廃止するもの | 種別 | 次期バージョンでの扱い |
| --- | --- | --- |
| `disableFormatHtml` | `stringify` / `VFM` のオプション | 無視されます。`StringifyMarkdownOptions` 型に含まれないので、TypeScript ではエラーになります。 |
| `vfm.disableFormatHtml` | フロントマター | 無視されます。`readMetadata` の結果にも含まれません。 |
| `--disable-format-html` | CLI | ヘルプに表示されません。指定しても無視されます。 |
| `FormatOptionsSchema` / `FormatOptions` | エクスポート | 削除しました。 |
| `RehypeFormatPlugin` | `editPlugins` のスロット型 | `hastPlugins` 末尾のスロットとともに削除しました。 |

次期バージョンでプロセッサーの中で HTML を整形するには、[rehype-format](https://github.com/rehypejs/rehype-format) などの整形プラグインをプロセッサーに連結します。`plugins.postHast` ([Plugins](./hooks.md#plugins) を参照) は VFM が文書を仕上げる前に実行されます。`<body>` の本文の前後の改行はその後に追加されるので、整形されません。

```js
import rehypeFormat from 'rehype-format';
import { readMetadata, VFM } from '@vivliostyle/vfm';

const html = String(
  VFM({}, readMetadata(markdown)).use(rehypeFormat).processSync(markdown),
);
```

## 画像 (Image)

**VFM**

```md
![](./fig1.png)
```

**HTML**

```html
<img src="./fig1.png" />
```

**CSS**

```css
img {
}
```

### 単一行キャプション (with caption and single line)

単一行で書かれた画像はキャプション付きで `<figure>` 内へ包み込みます。

**VFM**

```md
![Figure 1](./fig1.png)

![Figure 2](./fig2.png "Figure 2"){id="image" data-sample="sample"}

text ![Figure 3](./fig3.png)
```

**HTML**

```html
<figure>
  <img src="./fig1.png" alt="Figure 1">
  <figcaption aria-hidden="true">Figure 1</figcaption>
</figure>
<figure>
  <img src="./fig2.png" alt="Figure 2" title="Figure 2" id="image" data-sample="sample">
  <figcaption aria-hidden="true">Figure 2</figcaption>
</figure>
<p>text 
  <img src="./fig3.png" alt="Figure 3">
</p>
```

**CSS**

```css
figure img {
}
figure figcaption {
}
```

`<figcaption>` は画像の `alt` と内容が重複するため、標準では `aria-hidden` になります。`{alt=...}` 属性で明示された `alt` がキャプションと異なる場合は、両方が支援技術へ公開されます。

**VFM**

```md
![Figure 3](./fig3.png){alt="Photo of fig 3"}
```

**HTML**

```html
<figure>
  <img src="./fig3.png" alt="Photo of fig 3">
  <figcaption>Figure 3</figcaption>
</figure>
```

### キャプションなし画像のポリシー (Captionless image policy)

キャプション (`alt`) のない画像だけで構成された段落の出力方法を `captionlessImagePolicy` オプションで制御します (`paragraph`、`figure`、`figure-with-figcaption`)。

- `stringify` / `VFM` API のオプション : `captionlessImagePolicy: 'figure'`
- CLI オプション : `--captionless-image-policy figure`
- フロントマター : `vfm:` プロパティへ `captionlessImagePolicy: 'figure'`

**VFM**

```md
![](./divider.svg)
```

**HTML** (`captionlessImagePolicy: 'paragraph'`, default)

```html
<p>
  <img src="./divider.svg">
</p>
```

**HTML** (`captionlessImagePolicy: 'figure'`)

```html
<figure>
  <img src="./divider.svg">
</figure>
```

**HTML** (`captionlessImagePolicy: 'figure-with-figcaption'`)

空の `<figcaption>` はアクセシビリティ ツリーのノイズを避けるため `aria-hidden` のままになります。この値を指定すると、キャプションの有無に関わらず CSS カウンターや `imgFigcaptionOrder` / `assignIdToFigcaption` を一律に適用できます。

```html
<figure>
  <img src="./divider.svg">
  <figcaption aria-hidden="true"></figcaption>
</figure>
```

**CSS**

```css
figure img {
}
figure figcaption {
}
```

VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) に `captionlessImagePolicy` オプションはありません。画像だけの段落は、キャプションの有無にかかわらず、常に `<figcaption>` を持つ `<figure>` になります。出力は、現行バージョン (`packages/vfm`、remark-parse 8) で `captionlessImagePolicy: 'figure-with-figcaption'` を指定したときと同じです。ただし次期バージョンは空の `alt` にも `alt=""` を出力します。

- 空のキャプションは CSS で扱えます。`figcaption:empty` で空のキャプションを、`figure:has(> figcaption:empty)` でその `figure` を選択できます。
- `p > img` を前提にした CSS はこれらの画像に適用されなくなり、`figure` 向けの CSS (余白、ページ分割の制御) が適用されます。
- ほかのテキストと同じ段落にある画像は、`<p>` の中のインライン画像のままです。
- 画像を段落のまま出力するには、HTML で `<p><img src="./divider.svg" alt=""></p>` と書きます。

現行バージョンの既定の出力と次期バージョンの比較を表に示します。

| VFM | 現行 (既定) | 次期 |
| --- | --- | --- |
| `![](./divider.svg)` | `<p><img src="./divider.svg"></p>` | `<figure><img src="./divider.svg" alt=""><figcaption aria-hidden="true"></figcaption></figure>` |
| `![](./divider.svg){#d}` | `<p><img src="./divider.svg" id="d"></p>` | `<figure><img src="./divider.svg" alt="" id="d"><figcaption aria-hidden="true"></figcaption></figure>` |
| `![](./divider.svg)<!-- c -->` | `<p><img src="./divider.svg"><!-- c --></p>` | `<figure><img src="./divider.svg" alt=""><!-- c --><figcaption aria-hidden="true"></figcaption></figure>` |
| `text ![](./a.png) text` | `<p>text <img src="./a.png"> text</p>` | `<p>text <img src="./a.png" alt=""> text</p>` |
| `![cap](./a.png)` | `<figure><img src="./a.png" alt="cap"><figcaption aria-hidden="true">cap</figcaption></figure>` | 同じ |

次期バージョンで廃止するものを表に示します。

| 廃止するもの | 種別 | 次期バージョンでの扱い |
| --- | --- | --- |
| `captionlessImagePolicy` | `stringify` / `VFM` のオプション | 無視されます。`StringifyMarkdownOptions` 型に含まれないので、TypeScript ではエラーになります。 |
| `vfm.captionlessImagePolicy` | フロントマター | 無視されます。`readMetadata` の結果にも含まれません。 |
| `--captionless-image-policy` | CLI | ヘルプに表示されません。フラグとその値は無視されます。 |
| `CaptionlessImagePolicySchema` / `CaptionlessImagePolicy` | エクスポート | 削除しました。 |

### img と figcaption の順序 (Order of img and figcaption)

`<figure>` 内の `<img>` と `<figcaption>` の順序を `imgFigcaptionOrder` オプションで制御します (`img-figcaption` または `figcaption-img`、初期値は `img-figcaption`)。

- `stringify` / `VFM` API のオプション : `imgFigcaptionOrder: 'figcaption-img'`
- CLI オプション : `--img-figcaption-order figcaption-img`
- フロントマター : `vfm:` プロパティへ `imgFigcaptionOrder: 'figcaption-img'`

**VFM**

```md
![Figure 1](./fig1.png)
```

**HTML** (`imgFigcaptionOrder: 'figcaption-img'`)

```html
<figure>
  <figcaption aria-hidden="true">Figure 1</figcaption>
  <img src="./fig1.png" alt="Figure 1">
</figure>
```

### figcaption への ID 付与 (Assign ID to figcaption)

`assignIdToFigcaption: true` を指定すると、画像に書かれた `id` 属性が `<img>` ではなく `<figcaption>` へ付与されます。

- `stringify` / `VFM` API のオプション : `assignIdToFigcaption: true`
- CLI オプション : `--assign-id-to-figcaption`
- フロントマター : `vfm:` プロパティへ `assignIdToFigcaption: true`

**VFM**

```md
![Figure 2](./fig2.png){id="image"}
```

**HTML** (`assignIdToFigcaption: true`)

```html
<figure>
  <img src="./fig2.png" alt="Figure 2">
  <figcaption aria-hidden="true" id="image">Figure 2</figcaption>
</figure>
```

### キャプションのインライン Markdown 解析 (Parse figcaption as inline markdown)

`parseFigcaptionAsInline` オプションを有効にすると、キャプションのテキストをインライン Markdown (強調、ルビ、数式、脚注など) として再解析します。画像の `alt` は描画済みキャプションのプレーン テキストから導出されます。既定値は、VFM の現行バージョン (`packages/vfm`、remark-parse 8) では `false`、次期バージョン (`packages-next/vfm`、remark 13 世代) では `true` です。

- 現行バージョンで有効にする指定
  - `stringify` / `VFM` API のオプション : `parseFigcaptionAsInline: true`
  - CLI オプション : `--parse-figcaption-as-inline`
  - フロントマター : `vfm:` プロパティへ `parseFigcaptionAsInline: true`
- 次期バージョンで無効にする指定
  - `stringify` / `VFM` API のオプション : `parseFigcaptionAsInline: false`
  - CLI オプション : `--no-parse-figcaption-as-inline`。`--parse-figcaption-as-inline` も受理し、既定と同じ動作になります。
  - フロントマター : `vfm:` プロパティへ `parseFigcaptionAsInline: false`

**VFM**

```md
![**Figure** {V|ビ} $x$](./fig1.png)
```

**HTML** (`parseFigcaptionAsInline: true`、現行バージョン)

```html
<figure>
  <img src="./fig1.png" alt="Figure Vビ \(x\)">
  <figcaption aria-hidden="true"><strong>Figure</strong> <ruby>V<rt>ビ</rt></ruby> <span class="math inline" data-math-typeset="true">\(x\)</span></figcaption>
</figure>
```

**HTML** (`parseFigcaptionAsInline: true`、既定、次期バージョン)

次期バージョンではルビに [`<rp>`](#%E3%83%AB%E3%83%93%E3%81%AE%E6%8B%AC%E5%BC%A7-ruby-parentheses) が付くため、`alt` の読みは括弧付きになります。数式は [MathML](#%E6%95%B0%E5%BC%8F%E3%83%AC%E3%83%B3%E3%83%80%E3%83%A9%E3%83%BC-math-renderer) になり、その LaTeX ソースが `alt` に入ります。

```html
<figure><img src="./fig1.png" alt="Figure V (ビ) x"><figcaption aria-hidden="true"><strong>Figure</strong> <ruby>V<rp> (</rp><rt>ビ</rt><rp>)</rp></ruby> <math><mi>x</mi></math></figcaption></figure>
```

**HTML** (`parseFigcaptionAsInline: false`、既定、現行バージョン)

```html
<figure>
  <img src="./fig1.png" alt="**Figure** {V|ビ} $x$">
  <figcaption aria-hidden="true">**Figure** {V|ビ} $x$</figcaption>
</figure>
```

**HTML** (`parseFigcaptionAsInline: false`、次期バージョン)

```html
<figure><img src="./fig1.png" alt="Figure V (ビ) x"><figcaption aria-hidden="true">Figure V (ビ) x</figcaption></figure>
```

`parseFigcaptionAsInline` が `true` で、`{alt=...}` や HTML で書いた `<figure>` 内の `<img>` で `alt` を明示した場合、次期バージョンは書かれたとおりに出力します。現行バージョンはキャプションの文字列で置き換えます。

**VFM**

```md
![**Figure** 1](./fig1.png){alt="Photo of fig 1"}
```

**HTML** (`parseFigcaptionAsInline: true`、既定、次期バージョン)

```html
<figure>
  <img src="./fig1.png" alt="Photo of fig 1">
  <figcaption><strong>Figure</strong> 1</figcaption>
</figure>
```

### alt と figcaption の文字列 (Text of alt and figcaption)

`parseFigcaptionAsInline` が `false` の場合、キャプションは Markdown として描画されません。現行バージョンでは既定の動作で、次期バージョンでは `parseFigcaptionAsInline: false` の指定が必要です。`alt` 属性と `<figcaption>` の内容は、現行バージョン (`packages/vfm`、remark-parse 8) と次期バージョン (`packages-next/vfm`、remark 13 世代) で異なります。

- 現行バージョン
  - キャプションの Markdown ソースをそのまま出力します。
- 次期バージョン
  - キャプションのプレーン テキストを出力します。`alt` に対する [CommonMark の推奨](https://spec.commonmark.org/0.31.2/#images)どおりです。強調、リンク、コードは文字列だけが残り、脚注 (`[^1]`) は取り除かれます。
  - ルビは親文字の後ろに括弧付きのルビ文字が残ります。[`<rp>`](#%E3%83%AB%E3%83%93%E3%81%AE%E6%8B%AC%E5%BC%A7-ruby-parentheses) を含む `<ruby>` 要素の文字列と同じです。[モノルビ](#%E3%83%A2%E3%83%8E%E3%83%AB%E3%83%93-mono-ruby)のルビ文字は連結されます。`![{漢字|かん|じ}](i.png)` は `漢字 (かんじ)` になります。
  - 数式は、`$` を除いた LaTeX ソースが残ります。

現行バージョンと次期バージョンの比較を表に示します。`alt` と `<figcaption>` は常に同じ文字列になります。

| VFM | 現行 | 次期 |
| --- | --- | --- |
| `![Figure 1](i.png)` | `Figure 1` | 同じ |
| `![**bold**](i.png)` | `**bold**` | `bold` |
| `![{Ruby\|るび}](i.png)` | `{Ruby\|るび}` | `Ruby (るび)` |
| `![graph[^1]](i.png)` | `graph[^1]` | `graph` |
| `![Fig: [text](url)](i.png)` | `Fig: [text](url)` | `Fig: text` |
| `![$x$ text](i.png)` (`math: true`) | `$x$ text` | `x text` |

`parseFigcaptionAsInline` が `true` の場合 (次期バージョンの既定)、どちらのバージョンでも `<figcaption>` はインライン Markdown として描画され、`alt` はそこから導出されます。現行バージョンでは、キャプションにルビの描画、脚注、リンクが必要な場合に指定してください。両バージョンの出力は、[明示した `alt`](#%E3%82%AD%E3%83%A3%E3%83%97%E3%82%B7%E3%83%A7%E3%83%B3%E3%81%AE%E3%82%A4%E3%83%B3%E3%83%A9%E3%82%A4%E3%83%B3-markdown-%E8%A7%A3%E6%9E%90-parse-figcaption-as-inline-markdown) の扱い、ルビの `<rp>`、数式、脚注が異なります。ルビの `alt` は次期バージョンで `Ruby (るび)`、現行バージョンで `Rubyるび` になります。このときモノルビは 1 文字ごとに読みが続き、`漢 (かん)字 (じ)` になります。数式の `alt` は、次期バージョンでは LaTeX ソースになり、`![$x = y$](i.png)` は `x = y` です。現行バージョンでは `\(x = y\)` になります。脚注は、次期バージョンでは `parseFigcaptionAsInline: false` の場合と同じく `alt` に含まれません。`![graph[^1]](i.png)` の `alt` は `graph` になり、脚注は `<figcaption>` に出力されます。現行バージョンでは `alt` に脚注番号が入って `graph1` になり、`footnote: 'gcpm'` の場合は注の本文が入ります。

## 改行 (Line breaks)

ブラウザーは、HTML のソースにある改行をスペースとして描画します。単語をスペースで区切る言語では、このスペースが必要です。日本語と中国語は単語の間にスペースを入れないので、段落を複数行に分けて書くと、出力された改行のたびにスペースが入ります。

VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) は、改行の出力を `lineBreaks` オプションで選びます。CLI は `--line-breaks`、フロントマターは `vfm.lineBreaks` です。

| 値 | 改行の出力 |
| --- | --- |
| `'east-asian'` (既定) | 東アジアの文字の間の改行は出力しない。それ以外の改行は改行。 |
| `'soft'` | 改行。 |
| `'hard'` | Markdown の段落の中の改行は、`<br>` と改行。[強制改行（オプション） (Hard new line (optional))](#%E5%BC%B7%E5%88%B6%E6%94%B9%E8%A1%8C%E3%82%AA%E3%83%97%E3%82%B7%E3%83%A7%E3%83%B3-hard-new-line-optional) を参照。 |

**VFM**

```md
日本語の文章を書くときに、
適当に改行を入れながら
English text
を埋め込む。
```

**HTML**

```html
<!-- lineBreaks: 'east-asian' (Default) -->
<p>日本語の文章を書くときに、適当に改行を入れながら
English text
を埋め込む。</p>

<!-- lineBreaks: 'soft' -->
<p>日本語の文章を書くときに、
適当に改行を入れながら
English text
を埋め込む。</p>

<!-- lineBreaks: 'hard' -->
<p>日本語の文章を書くときに、<br>
適当に改行を入れながら<br>
English text<br>
を埋め込む。</p>
```

VFM の現行バージョン (`packages/vfm`、remark-parse 8) では、このオプションの代わりに `hardLineBreaks` があります。

| | 現行バージョン | 次期バージョン |
| --- | --- | --- |
| 段落の改行ごとに `<br>` を出力 | `hardLineBreaks: true`、`--hard-line-breaks`、`vfm.hardLineBreaks: true` | `lineBreaks: 'hard'`、`--line-breaks hard`、`vfm.lineBreaks: hard` |
| `hardLineBreaks`、`--hard-line-breaks`、`vfm.hardLineBreaks` | 機能します。 | 指定しても無視されます。 |
| 東アジアの文字の間の改行 | 出力されます。 | 出力されません。`lineBreaks: 'soft'` で出力されます。 |
| コードスパンの中の改行 | スペースとして出力されます。 | 改行として出力され、東アジアの文字の間の改行は出力されません。`lineBreaks: 'soft'` ではスペースとして出力されます。 |

### 東アジアの文字の間の改行 (East Asian line breaks)

既定値の `lineBreaks: 'east-asian'` では、次のいずれかに当てはまる改行を、前後のスペースとタブとともに出力しません。

- 前後の文字がどちらも東アジアの文字である。[East Asian Width](https://www.unicode.org/reports/tr11/) が Wide、Fullwidth、Halfwidth のいずれかの文字です。ハングルと絵文字は含みません。
- 言語が日本語か中国語で、前後の文字の一方が東アジアの約物、全角チルダ (U+FF5E)、全角スペース (U+3000) のいずれかである。
- ゼロ幅スペース (U+200B) が隣にある。

それ以外の改行は、そのまま出力します。

言語は、出力の中で改行を囲む要素のうち、最も近い `lang` 属性の値です。raw HTML の `lang` 属性と、`<body>`・`<html>` の `lang` 属性が該当します。`<html>` にはフロントマターの `lang` または `language` オプションの値が付き、フロントマターの `html` と `body` でも属性を指定できます。`partial` の出力には `<html>` と `<body>` がないので、raw HTML の `lang` 属性だけが言語を決めます。`ja`、`zh` と、`zh-Hant` のように `ja-` または `zh-` で始まるタグが、日本語と中国語です。

| VFM | 言語 | HTML |
| --- | --- | --- |
| `日本語⏎日本語` | すべて | `日本語日本語` |
| `日本語、⏎English` | `ja` | `日本語、English` |
| `日本語、⏎English` | なし、または `en` | `日本語、⏎English` |
| `日本語！　⏎English` (`！` の後に全角スペース) | `ja` | `日本語！　English` |
| `日本語⏎English` | `ja` | `日本語⏎English` |
| `한국어⏎한국어` | `ko` | `한국어⏎한국어` |

この規則は、Markdown の改行と raw HTML の改行に同じように適用されます。

- 前後の文字は、インライン要素の中まで含めて特定します。`**強調**⏎続き` は `<strong>強調</strong>続き` になります。
- ブロックレベルの要素、`<br>`、画像、数式は文字として扱わず、これらに隣接する改行は出力します。
- 脚注の呼び出しとルビのルビ文字は、前後の文字の特定では存在しないものとして扱います。`本文[^1]⏎続き` では `本文` と `続き` がつながります。
- コードスパンの改行は、`lineBreaks` のほかの値ではスペースとして出力しますが、この値では改行のまま出力し、同じ規則を適用します。`` `コード⏎スパン` `` は `<code>コードスパン</code>` になります。
- `<title>` の文字列にも、文書の言語でこの規則を適用します。

次のものは、そのまま出力します。

- `<pre>`、`<listing>`、`<plaintext>`、`<xmp>`、`<textarea>` の内容。ブラウザーが改行を保持する要素です。コードブロックは `<pre>` になります。
- `<script>` と `<style>` の内容。
- 画像の `alt` などの属性値。

### 改行を保持する要素 (Elements that keep their line breaks)

オプションをオブジェクトで指定すると、内容をそのまま出力する要素を `ignore` にセレクターのリストで指定できます。既定値は `pre, listing, plaintext, xmp, textarea` で、`DEFAULT_LINE_BREAKS_IGNORE` として export しています。指定した値は既定値と入れ替わるので、既定値に追加するときは既定値も含めて書きます。`<script>` と `<style>` は、どの値でもそのまま出力します。

VFM は CSS を読みません。スタイルシートも `style` 属性も対象外です。CSS で改行を保持するようにした要素は、そのセレクターを指定してください。`style` 属性でそうした要素は、属性セレクター `[style*="white-space"]` で指定できます。

```js
import { DEFAULT_LINE_BREAKS_IGNORE, stringify } from '@vivliostyle/vfm';

stringify(markdown, {
  lineBreaks: {
    mode: 'east-asian',
    ignore: `${DEFAULT_LINE_BREAKS_IGNORE}, .verse`,
  },
});
```

```yaml
vfm:
  lineBreaks:
    mode: east-asian
    ignore: 'pre, listing, plaintext, xmp, textarea, .verse'
```

**VFM**

```md
<div class="verse">

古池や
蛙飛びこむ

</div>

本文
続き
```

**HTML**

```html
<div class="verse">
<p>古池や
蛙飛びこむ</p>
</div>
<p>本文続き</p>
```

セレクターは文書全体と照合します。`partial` では本文と照合します。

## リンク (Link)

標準の Markdown リンクです。

### 相対リンク拡張子の書き換え (Rewrite relative href extensions)

相対リンクの `href` 末尾の拡張子を `.html` へ書き換えます。Markdown ファイルごとに HTML へ変換する、複数ファイル構成の本で有用です。`true` は `['md']` の短縮形で、配列 (例: `['md', 'adoc']`) を渡すと対象の拡張子を広げられます。

- `stringify` / `VFM` API のオプション : `rewriteRelativeHrefExtensions: true`
- CLI オプション : `--rewrite-relative-href-extensions md` (繰り返し指定可)
- フロントマター : `vfm:` プロパティへ `rewriteRelativeHrefExtensions: true`

書き換えの対象は、参照が相対 (スキームなし、ホストなし、パスが `/` で始まらない) である `<a>` と `<area>` 要素だけです。クエリー文字列とフラグメントは維持されます。書き換えは純粋に構文的なもので、ファイル システムは参照しません。対象の `*.html` を実際に生成するのは利用側の責任です。

**VFM**

```md
[Chapter 2](./chapter2.md#intro)

[Remote](https://example.com/page.md)
```

**HTML** (`rewriteRelativeHrefExtensions: true`)

```html
<p><a href="./chapter2.html#intro">Chapter 2</a></p>
<p><a href="https://example.com/page.md">Remote</a></p>
```

## 数式 (Math equation)

[MathJax](https://www.mathjax.org/) により処理したHTMLを出力します。VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) は MathML を出力し、数式は常に有効です。[数式レンダラー (Math renderer)](#%E6%95%B0%E5%BC%8F%E3%83%AC%E3%83%B3%E3%83%80%E3%83%A9%E3%83%BC-math-renderer) を参照してください。

数式は標準で有効化されています。無効にする場合は以下を指定してください。

- `stringify` API のオプション : `math: false`
- `VFM` API のオプション : `math: false`
- CLI オプション : `--disable-math`
- フロントマター : `vfm:` プロパティへ `math: false`
  - 参照 : [フロントマター／前付け (Frontmatter)](#frontmatter)
  - これは `stringify` よりも優先されますが `VFM` ではそうなりません

VFM における MathJax のインライン記法は `$...$`、ディスプレイ記法は `$$...$$` となります。

また `$x = y\n1 + 1 = 2$` や `$$\nx = y\n$$` のような複数行もサポートします。ただし `$x = y\n\n1 + 1 = 2$ ` のように空行 `\n\n` がある場合は段落として分かれるため数式にはなりません。

OK:

- `$...$`, `$$...$$` ...範囲指定が一致
- `$...\n...$`, `$$\n...\n$$` ...同じ段落内
- `$...\$...$`, `$...\$...\\\$..$`,  `$$...\$...\\\$...$$` ...奇数個の `\` により `$` をエスケープ（無効化）する

NG:

- `$...$$`, `$$...$` ...範囲指定が不一致
- `$...\n\n...$`, `$$...\n\n...$$` ...改行によって段落へ分離されてしまう
- `$ ...$` ...スペース (スペース、タブ文字、改行など)、インライン開始の `$` 直後に ` ` がある
- `$... $` ...スペース (スペース、タブ文字、改行など)、インライン終了の `$` 直前に ` ` がある
- `$...$5` ...インライン終了の `$` 直後に数字 `0...N` がある


**VFM**

```markdown
inline:$x = y$

display: $$1 + 1 = 2$$
```

**HTML**

`math` が有効で数式記法か `<math>` タグが存在する場合は MathJax 処理用の `<script>` も出力します。

```html
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <script async src="https://cdnjs.cloudflare.com/ajax/libs/mathjax/2.7.9/MathJax.js?config=TeX-MML-AM_CHTML"></script>
  </head>
  <body>
    <p>inline: <span class="math inline" data-math-typeset="true>"\(x = y\)</span></p>
    <p>display: <span class="math display" data-math-typeset="true">$$1 + 1 = 2$$</span></p>
  </body>
</html>
```

**CSS**

```css
.math.inline {
}

.math.display {
}
```

### 数式レンダラー (Math renderer)

`math` が有効なときに使用するレンダラーを `mathRenderer` オプションで選択します (`mathjax` または `mathml`、初期値は `mathjax`)。

- `stringify` / `VFM` API のオプション : `mathRenderer: 'mathml'`
- CLI オプション : `--math-renderer mathml`
- フロントマター : `vfm:` プロパティへ `mathRenderer: 'mathml'`

`'mathjax'` は前述の例のように LaTeX ソースを維持し、実行時レンダリングのために MathJax を読み込む `<script>` を出力します。`'mathml'` は [Temml](https://temml.org/) によりビルド時に LaTeX を MathML へ変換します。実行時のスクリプトは出力されません。

`'mathml'` では、開始と終了の `$$` がそれぞれ単独行になっている数式はディスプレイ モード `<math display="block">` として描画されます。

**VFM**

```markdown
inline: $x = y$

$$
1 + 1 = 2
$$
```

**HTML** (`mathRenderer: 'mathml'`)

```html
<p>inline: 
  <math>
    <mrow>
      <mi>x</mi>
      <mo>=</mo>
      <mi>y</mi>
    </mrow>
  </math>
</p>
<math display="block" class="tml-display" style="display:block math;">
  <mrow>
    <mn>1</mn>
    <mo>+</mo>
    <mn>1</mn>
    <mo>=</mo>
    <mn>2</mn>
  </mrow>
</math>
```

**CSS**

```css
math {
}
math[display='block'] {
}
```

VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) に `mathRenderer` オプションと `math` オプションはありません。数式は常に有効です。数式は [remark-math](https://github.com/remarkjs/remark-math) で解析し、Temml を使う [rehype-mathml](https://github.com/Daiji256/rehype-mathml) で MathML へ変換します。

- インライン数式は、段落の中で同じ個数の `$` に挟んで書きます。`$x = y$` と `$$x = y$$` はどちらもインライン数式です。
- 1 個の `$` に挟むインライン数式には、通貨記号などの `$` を数式にしないための条件があります。[Pandoc の `tex_math_dollars`](https://pandoc.org/MANUAL.html#extension-tex_math_dollars) と同じ条件で、現行バージョンの条件とも同じです。条件を満たさない場合は、開始の `$` からそのまま出力します。
  - 開始の `$` の直後が空白 (スペース、タブ、改行など) ではない
  - 終了の `$` の直前が空白ではない
  - 終了の `$` の直後が数字 (`0` から `9`) ではない
- この条件により、`There are $3 and $4 bread.` や `$20,000 and $30,000` のように `$` が続く文は数式になりません。`$5 or 3$ each` のように条件を満たす本文の `$` は `\$` と書きます。
- 2 個以上の `$` に挟むインライン数式に、この条件はありません。`$$ x = y $$` と `$$x = y$$7` は数式になります。
- ディスプレイ数式は、フェンス コード ブロックと同じ形のブロックです。`$$` だけの行、数式の行、`$$` だけの行の順に書きます。直前の段落はそこで終わります。数式の中に空行を書けます。終了の `$$` の行がない場合は、その数式を含むブロックの終わりまでが数式になります。
- 言語が `math` のフェンス コード ブロックもディスプレイ数式になります。タイトルがある場合は、タイトルを `<figcaption>` に持つ `<figure>` になります。
- raw HTML の要素にクラス `language-math`、`math-inline`、`math-display` のいずれかがあると、その要素を MathML へ変換します。
- MathJax の `<script>` は出力しません。数式記法でも、raw HTML の `<math>` でも同じです。
- `.math.inline` と `.math.display` を前提にした CSS は適用されなくなり、`math` と `math[display='block']` 向けの CSS が適用されます。
- 画像の `alt` には、キャプションにある数式の LaTeX ソースが入ります。

現行バージョンの既定の出力と次期バージョンの比較を表に示します。`⏎` は改行です。`x = y` の MathML は `<math><mrow><mi>x</mi><mo>=</mo><mi>y</mi></mrow></math>`、ディスプレイ数式は `<math display="block" class="tml-display" style="display:block math;">` です。

| VFM | 現行 (既定) | 次期 |
| --- | --- | --- |
| `$x = y$` | `<span class="math inline" data-math-typeset="true">\(x = y\)</span>` | `x = y` のインライン MathML |
| `$$x = y$$` | `<span class="math display" data-math-typeset="true">$$x = y$$</span>` | `x = y` のインライン MathML |
| `$$⏎x = y⏎$$` | `<p><span class="math display" data-math-typeset="true">$$⏎x = y⏎$$</span></p>` | `x = y` のディスプレイ数式 |
| `text⏎$$⏎x = y⏎$$` | `text` と `<span class="math display">` を持つ 1 つの `<p>` | `<p>text</p>` と `x = y` のディスプレイ数式 |
| `$$⏎x⏎⏎y⏎$$` | `$$⏎x` と `y⏎$$` をそのまま出力した 2 つの `<p>` | `x⏎⏎y` のディスプレイ数式 |
| `$$x⏎y$$` | `<span class="math display" data-math-typeset="true">$$x⏎y$$</span>` | `y$$` のディスプレイ数式になり、LaTeX のエラーになります。`x` は出力されません。 |
| `$ x = y$`、`$x = y $` | そのまま出力します。 | そのまま出力します。 |
| `$x = y$7` | そのまま出力します。 | そのまま出力します。 |
| `There are $3 and $4 bread.` | そのまま出力します。 | そのまま出力します。 |
| `$5 or 3$ each` | `5 or 3` のインライン数式と ` each` | `5 or 3` のインライン MathML と ` each` になります。`\$5 or 3\$ each` と書きます。 |
| `$3 and $4 or $x = y$` | `3 and $4 or $x = y` のインライン数式 | `$3 and $4 or ` と、`x = y` のインライン MathML |
| `$$ x = y $$`、`$$x = y$$7` | `<span class="math display">` になります。 | `x = y` のインライン MathML。後者は `7` が続きます。 |
| `$x = 5\$ + 4$` | `<span class="math inline" data-math-typeset="true">\(x = 5\$ + 4\)</span>` | 数式は最初の `$` で終わって `x = 5\` になり、LaTeX のエラーになります。`$$x = 5\$ + 4$$` と書きます。 |
| `$$$x = y$$$` | そのまま出力します。 | `x = y` のインライン MathML |
| ```` ```math⏎x = y⏎``` ```` | `<pre class="language-math"><code class="language-math">x = y</code></pre>` | `x = y` のディスプレイ数式 |
| `<math><mi>x</mi></math>` | そのまま出力し、`<head>` に MathJax の `<script>` を追加します。 | そのまま出力します。`<script>` は追加しません。 |
| `![$x = y$](i.png)` (`parseFigcaptionAsInline: true`) | `alt="\(x = y\)"` | `alt="x = y"` |

次期バージョンで廃止するものを表に示します。

| 廃止するもの | 種別 | 次期バージョンでの扱い |
| --- | --- | --- |
| `mathRenderer` | `stringify` / `VFM` のオプション | 無視されます。`'mathjax'` を指定しても MathML を出力します。`StringifyMarkdownOptions` 型に含まれないので、TypeScript ではエラーになります。 |
| `vfm.mathRenderer` | フロントマター | 無視されます。`readMetadata` の結果にも含まれません。 |
| `--math-renderer` | CLI | ヘルプに表示されません。フラグとその値は無視されます。 |
| `MathRendererSchema` / `MathRenderer` | エクスポート | 削除しました。 |
| `math` | `stringify` / `VFM` のオプション | 無視されます。`false` を指定しても MathML を出力します。`StringifyMarkdownOptions` 型に含まれないので、TypeScript ではエラーになります。 |
| `vfm.math` | フロントマター | 無視されます。`readMetadata` の結果にも含まれません。 |
| `--disable-math` | CLI | ヘルプに表示されません。指定しても無視されます。 |
| `MathOptionsSchema` / `MathOptions` | エクスポート | 削除しました。 |

## そのままのHTML (Raw HTML)

**VFM**

```markdown
<div class="custom">
  <p>Hey</p>
</div>
```

**HTML**

```html
<div class="custom">
  <p>Hey</p>
</div>
```

### Markdownをつける (with Markdown)

**VFM**

```markdown
<div class="custom">

# Heading

</div>
```

**HTML**

```html
<div class="custom">
  <section class="level1">
    <h1 id="heading">Heading</h1>
  </section>
</div>
```

## ルビ (Ruby)

**VFM**

```
This is {Ruby|ルビ}
```

**HTML**

```html
This is <ruby>Ruby<rt>ルビ</rt></ruby>
```

**CSS**

```css
ruby {
}
ruby rt {
}
```

### ルビにおけるパイプのエスケープ (Escape pipe in ruby body)

区切り記号となるパイプ `|` をエスケープ (無効化) したい場合は直前に `\` を追加します。

**VFM**

```
{a\|b|c}
```

**HTML**

```html
<p><ruby>a|b<rt>c</rt></ruby></p>
```

### モノルビ (Mono ruby)

ルビ文字を `|` で区切ると、親文字の 1 文字ごとにルビを付けられます。ルビ文字の数が親文字の文字数と一致する場合、それぞれの文字に `<rt>` が付きます。[でんでんマークダウン](https://conv.denshochan.com/markdown#ruby)の「モノルビ風の熟語ルビ」記法です。

**VFM**

```
{電子出版|でん|し|しゅっ|ぱん}
```

**HTML**

```html
<p><ruby>電<rt>でん</rt>子<rt>し</rt>出<rt>しゅっ</rt>版<rt>ぱん</rt></ruby></p>
```

次期バージョンはそれぞれの `<rt>` の前後に `<rp>` も出力します。[ルビの括弧](#%E3%83%AB%E3%83%93%E3%81%AE%E6%8B%AC%E5%BC%A7-ruby-parentheses)を参照してください。この節の HTML では省略しています。

- ルビ文字の数
  - 親文字の文字数と異なる場合、ルビ文字は連結され、グループ ルビとして親文字の全体に付きます。`{電子出版|でんし|しゅっぱん}` は `<ruby>電子出版<rt>でんししゅっぱん</rt></ruby>` になります。
  - ルビ文字は空にできます。`{紫陽花|あじ||さい}` では `陽` の `<rt>` が空になります。
- 親文字の文字
  - 1 文字は書記素クラスター、つまり読み手が 1 文字と認識する単位です。異体字セレクター付きの漢字、結合文字を伴う文字、BMP 外の文字はいずれも 1 文字として数えます。
  - 親文字はプレーン テキストでなければなりません。強調、リンク、入れ子のルビなどのインライン Markdown を含む親文字は、常にグループ ルビになります。
- 文字としてのパイプ
  - ルビ文字の中のエスケープされたパイプ `\|` は、親文字と同じく区切りではなくパイプ文字になります。`{a|b\|c}` は `<ruby>a<rt>b|c</rt></ruby>` になります。

モノルビは VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) の機能です。現行バージョン (`packages/vfm`、remark-parse 8) は 2 つ目以降の `|` をルビ文字にそのまま残します。現行バージョンと次期バージョンの比較を表に示します。

| VFM | 現行 | 次期 |
| --- | --- | --- |
| `{漢字\|かんじ}` | `<ruby>漢字<rt>かんじ</rt></ruby>` | 同じ |
| `{漢字\|かん\|じ}` | `<ruby>漢字<rt>かん\|じ</rt></ruby>` | `<ruby>漢<rt>かん</rt>字<rt>じ</rt></ruby>` |
| `{a\|b\|c}` | `<ruby>a<rt>b\|c</rt></ruby>` | `<ruby>a<rt>bc</rt></ruby>` |
| `{a\|b\\|c}` | `<ruby>a<rt>b\\|c</rt></ruby>` | `<ruby>a<rt>b\|c</rt></ruby>` |

### 入れ子のルビ (Nested ruby)

ルビを別のルビの親文字にできます。波括弧は内側から対応するため、内側のルビが先に確定し、外側のルビがそれを修飾します。読みと意味のように、同じ親文字へ 2 つのルビを付ける場合に使います。

**VFM**

```
{{東京|とうきょう}|Tokyo}
```

**HTML**

```html
<p><ruby><ruby>東京<rt>とうきょう</rt></ruby><rt>Tokyo</rt></ruby></p>
```

次期バージョンはそれぞれの `<rt>` の前後に `<rp>` も出力します。[ルビの括弧](#%E3%83%AB%E3%83%93%E3%81%AE%E6%8B%AC%E5%BC%A7-ruby-parentheses)を参照してください。この節の HTML では省略しています。

Markdown として解析されるのは親文字だけです。ルビ文字はそのままの文字列で、最初の `}` で終わるため、ルビ文字の中にルビを入れ子にすることはできません。外側のルビの親文字はプレーン テキストではないため、外側のルビが[モノルビ](#%E3%83%A2%E3%83%8E%E3%83%AB%E3%83%93-mono-ruby)になることはありません。内側のルビは `{{東京|とう|きょう}|Tokyo}` のようにモノルビにできます。

入れ子のルビは VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) の機能です。現行バージョン (`packages/vfm`、remark-parse 8) は最も外側の `{` から対応させるため、外側の波括弧が文字として残ります。現行バージョンと次期バージョンの比較を表に示します。

| VFM | 現行 | 次期 |
| --- | --- | --- |
| `{a\|b}` | `<ruby>a<rt>b</rt></ruby>` | 同じ |
| `{{a\|b}\|c}` | `<ruby>{a<rt>b</rt></ruby>\|c}` | `<ruby><ruby>a<rt>b</rt></ruby><rt>c</rt></ruby>` |
| `{{a\|b}{c\|d}\|e}` | `<ruby>{a<rt>b</rt></ruby><ruby>c<rt>d</rt></ruby>\|e}` | `<ruby><ruby>a<rt>b</rt></ruby><ruby>c<rt>d</rt></ruby><rt>e</rt></ruby>` |
| `{a\|{b\|c}}` | `<ruby>a<rt>{b\|c</rt></ruby>}` | `<ruby>a<rt>{bc</rt></ruby>}` |

2 つのルビの配置 (上下に分けるか、重ねるか) はブラウザーと [`ruby-position`](https://developer.mozilla.org/docs/Web/CSS/ruby-position) などの CSS に依存します。

### ルビの括弧 (Ruby parentheses)

VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) は、それぞれの `<rt>` の前後に [`<rp>`](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/rp) 要素を出力します。ルビに対応していない環境のための括弧で、そこでは `Ruby (ルビ)` と読めます。ルビに対応したブラウザーは `<rp>` を表示しません。

**VFM**

```
This is {Ruby|ルビ}
```

**HTML**

```html
This is <ruby>Ruby<rp> (</rp><rt>ルビ</rt><rp>)</rp></ruby>
```

**CSS**

```css
ruby rp {
}
```

- 括弧
  - 開きの `<rp>` は空白と `(`、閉じの `<rp>` は `)` です。親文字は日本語とは限らないため ASCII 文字とし、英文と同じく親文字と括弧の間を空白で区切ります。
  - 括弧は固定です。変更や削除のオプションはありません。
- モノルビ
  - それぞれの `<rt>` に `<rp>` の対が付きます。空のルビ文字には付きません。
- 画像の `alt`
  - 括弧を含むルビの文字列が `alt` 属性に残ります (`alt="Ruby (ルビ)"`)。[alt と figcaption の文字列](#alt-%E3%81%A8-figcaption-%E3%81%AE%E6%96%87%E5%AD%97%E5%88%97-text-of-alt-and-figcaption)を参照してください。

現行バージョン (`packages/vfm`、remark-parse 8) は `<rp>` を出力しません。現行バージョンと次期バージョンの比較を表に示します。

| VFM | 現行 | 次期 |
| --- | --- | --- |
| `{漢字\|かんじ}` | `<ruby>漢字<rt>かんじ</rt></ruby>` | `<ruby>漢字<rp> (</rp><rt>かんじ</rt><rp>)</rp></ruby>` |
| `{漢字\|かん\|じ}` | `<ruby>漢字<rt>かん\|じ</rt></ruby>` | `<ruby>漢<rp> (</rp><rt>かん</rt><rp>)</rp>字<rp> (</rp><rt>じ</rt><rp>)</rp></ruby>` |
| `{漢字\|\|じ}` | `<ruby>漢字<rt>\|じ</rt></ruby>` | `<ruby>漢<rt></rt>字<rp> (</rp><rt>じ</rt><rp>)</rp></ruby>` |
| `{{a\|b}\|c}` | `<ruby>{a<rt>b</rt></ruby>\|c}` | `<ruby><ruby>a<rp> (</rp><rt>b</rt><rp>)</rp></ruby><rp> (</rp><rt>c</rt><rp>)</rp></ruby>` |

## セクション分け (Sectionization)

見出しを階層的なセクションにします。

- 見出しの行が `#` ではじまり同数以上の `#` で終わる場合はセクションを分けません
  - `### Not Sectionize ###` （同じ数の `#` で囲まれている） -- セクション分けしない
  - `### Sectionize ##` （閉じの `#` の数が足りない） -- セクション分けする
- `#` だけからなる行により `#` の数と一致する深さのセクションを終了させることができる
  - 例: `### Heading 3` で開始したセクションは `###` で終了させられる
- 親が `blockquote` の場合はセクションを分けません
- 見出しの深さへ一致するように、セクションの `levelN` クラスを設定します

**VFM**

```md
# Plain

# Introduction {#intro}

# Welcome {.title}

# Level 1

## Level 2

### Level 3

##

Level 2 was ended by `##`.

## Not Sectionize {.just-a-heading} ##

> # Not Sectionize in Blockquote
```

**HTML**

```html
<section class="level1">
  <h1 id="plain">Plain</h1>
</section>
<section class="level1">
  <h1 id="intro">Introduction</h1>
</section>
<section class="level1">
  <h1 class="title" id="welcome">Welcome</h1>
</section>
<section class="level1">
  <h1 id="level-1">Level 1</h1>
  <section class="level2">
    <h2 id="level-2">Level 2</h2>
    <section class="level3">
      <h3 id="level-3">Level 3</h3>
    </section>
  </section>
  <p>Level 2 was ended by <code>##</code>.</p>
  <h2 class="just-a-heading" id="not-sectionize">Not Sectionize</h2>
  <blockquote>
    <h1 id="not-sectionize-in-blockquote">Not Sectionize in Blockquote</h1>
  </blockquote>
</section>
```

**CSS**

```css
body > section {
}

section:has(> #intro) {
}

section:has(> h1.title) {
}

.level1 {
}
.level2 {
}

blockquote > h1 {
}
```

## ショートコード (Shortcode)

VFM の現行バージョン (`packages/vfm`、remark-parse 8) は、`[[name]]` だけの行をショートコードとして読みます。`[[toc]]` は空の `<div>` になり、それ以外の名前のショートコードは出力から取り除かれます。どちらの出力にも用途はありません。目次は生成されません。

VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) にショートコードの記法はありません。`[[toc]]` などの `[[name]]` の行は、CommonMark と同じくただの文字列です。

現行バージョンと次期バージョンの比較を表に示します。

| VFM | 現行 | 次期 |
| --- | --- | --- |
| `[[toc]]` | `<div></div>` | `<p>[[toc]]</p>` |
| `[[toc id="toc"]]` | `<div></div>` | `<p>[[toc id="toc"]]</p>` |
| `[[foo]]` | (出力なし) | `<p>[[foo]]</p>` |
| `text [[toc]]` | `<p>text [[toc]]</p>` | 同じ |

- 次期バージョンでは CommonMark と同じく、文書が `[toc]: #toc` のようにラベルを定義していると、内側の `[toc]` は参照リンクになります。
- 目次を生成するには、[Vivliostyle CLI](https://github.com/vivliostyle/vivliostyle-cli) など出版物を組み立てるツールの機能を使ってください。

## 打ち消し線 (Strikethrough)

打ち消し線は [GFM](https://github.github.com/gfm/#strikethrough-extension-) に従います。チルダ 2 個 `~~` で囲んだ文字列が `<del>` になります。

**VFM**

```md
これは~~削除~~です。
```

**HTML**

```html
<p>これは<del>削除</del>です。</p>
```

VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) では、チルダ 1 個 `~` で囲んだ文字列も打ち消し線になります。GFM 仕様 (one or two tildes) と GitHub の表示に合わせた挙動です。現行バージョン (`packages/vfm`、remark-parse 8) は `~~` だけを認識します。

- 開きと閉じのチルダは同じ個数でなければなりません。`~a~~` や 3 個以上のチルダ (`~~~a~~~`) は打ち消し線になりません。
- 内側に空白があるチルダは開きにも閉じにもなりません。`10 ~ 20` はそのまま残ります。
- 段落内にチルダが 1 個だけなら対になる相手が無いため、そのまま残ります。2 個あると、それぞれを範囲の意味で書いていても対になります。

現行バージョンと次期バージョンの比較を表に示します。

| VFM | 現行 | 次期 |
| --- | --- | --- |
| `これは~~削除~~です` | `これは<del>削除</del>です` | 同じ |
| `これは~削除~です` | `これは~削除~です` | `これは<del>削除</del>です` |
| `H~2~O` | `H~2~O` | `H<del>2</del>O` |
| `10~20` | `10~20` | 同じ |
| `3~5 個、または 7~9 個` | `3~5 個、または 7~9 個` | `3<del>5 個、または 7</del>9 個` |
| `3\~5 個、または 7\~9 個` | `3~5 個、または 7~9 個` | 同じ |

次期バージョンでチルダを文字として残すには、最後の行のように `\` でエスケープするか、範囲には波ダッシュ `〜` (U+301C) など別の文字を使ってください。VFM に下付き文字の記法はありません。`H<sub>2</sub>O` のように HTML で書いてください。

## 表 (Table)

[GFM の表](https://github.github.com/gfm/#tables-extension-) をサポートします。

### セル揃えの出力 (Cell alignment output)

区切り行に書かれた列の揃えは、標準では HTML4 の `align` 属性として出力されます。各セル (`th` / `td`) が揃えをどう表現するかを `table.cell` オプションで選択します (`align-attribute`、`align-class` または `align-style`、初期値は `align-attribute`)。

- `stringify` / `VFM` API のオプション : `table: { cell: 'align-class' }`
- CLI オプション : `--table-cell align-class`
- フロントマター : `vfm:` プロパティの `table:` へ `cell: 'align-class'`

`'align-class'` は代わりに `table-align-{left|center|right}` クラスを出力します。これは HTML5 / EPUB 3.3 に適合します。VFM は対応する CSS を同梱しないため、スタイル設定はテーマの責任です。`'align-style'` は代わりにインラインの `style="text-align: ..."` を出力します。これは HTML5 / EPUB 3.3 に適合し、CSS なしで揃えが描画されます。

Node.js API では `table.cell` へ関数 (`TableCellHook`) を指定して各セルを自由にカスタマイズすることもできます。TypeScript の型情報を参照してください。

**VFM**

```md
| Left | Center | Right | None |
|:-----|:------:|------:|------|
| a    | b      | c     | d    |
```

**HTML** (`table.cell: 'align-attribute'`, default)

```html
<table>
  <thead>
    <tr>
      <th align="left">Left</th>
      <th align="center">Center</th>
      <th align="right">Right</th>
      <th>None</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="left">a</td>
      <td align="center">b</td>
      <td align="right">c</td>
      <td>d</td>
    </tr>
  </tbody>
</table>
```

**HTML** (`table.cell: 'align-class'`)

```html
<table>
  <thead>
    <tr>
      <th class="table-align-left">Left</th>
      <th class="table-align-center">Center</th>
      <th class="table-align-right">Right</th>
      <th>None</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td class="table-align-left">a</td>
      <td class="table-align-center">b</td>
      <td class="table-align-right">c</td>
      <td>d</td>
    </tr>
  </tbody>
</table>
```

**HTML** (`table.cell: 'align-style'`)

```html
<table>
  <thead>
    <tr>
      <th style="text-align: left">Left</th>
      <th style="text-align: center">Center</th>
      <th style="text-align: right">Right</th>
      <th>None</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td style="text-align: left">a</td>
      <td style="text-align: center">b</td>
      <td style="text-align: right">c</td>
      <td>d</td>
    </tr>
  </tbody>
</table>
```

**CSS**

```css
.table-align-left {
  text-align: left;
}
.table-align-center {
  text-align: center;
}
.table-align-right {
  text-align: right;
}
```
