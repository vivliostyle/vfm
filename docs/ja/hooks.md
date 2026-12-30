# Hooks

## Replace

```markdown
[icon1][notice]

[person][nod nod]
```

```js
const rules = [
  {
    test: /\[(.+?)\]\[(.+?)\]/,
    match: ([, a, b], h) => {
      return h(
        'div',
        {class: 'balloon'},
        h('img', {src: `./img/${a}.png`}),
        h('span', b),
      );
    },
  },
];

stringify(markdown, {
  partial: true,
  replace: rules,
});
```

```html
<p><div class="balloon"><img src="./img/icon1.png"><span>Notice</span></div></p>
<p><div class="balloon"><img src="./img/person.png"><span>Nod nod</span></div></p>
```

VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) では `match` がカリー化形になります。外側の関数は VFM が供給するもの (`{ h }`、hastscript の `h`) を受け取り、`test` の 1 件のマッチを受け取る関数を返します。脚注の factory (`footnote.call`、`footnote.body`、`footnote.duplicatedCall`) と、`table.cell` の関数が返す factory も同じ形式の `({ h }) => (properties, children) => element` です。現行の形式の関数は `TypeError` になります。

```js
const rules = [
  {
    test: /\[(.+?)\]\[(.+?)\]/,
    match:
      ({h}) =>
      ([, a, b]) => {
        return h(
          'div',
          {class: 'balloon'},
          h('img', {src: `./img/${a}.png`}),
          h('span', b),
        );
      },
  },
];
```

## Edit plugins

VFM がプロセッサを構築する直前に、内部で組み立てる unified プラグイン配列を `editPlugins` オプションで挿入・削除・置換します。以下は hast (Hypertext AST) 段階の末尾へ [rehype-autolink-headings](https://github.com/rehypejs/rehype-autolink-headings) を追加する例です。

```js
import { VFM } from '@vivliostyle/vfm';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';

const processor = VFM({
  editPlugins(plugins) {
    return {
      ...plugins,
      hastPlugins: [
        ...plugins.hastPlugins,
        [rehypeAutolinkHeadings, { behavior: 'append' }],
      ],
    };
  },
});
```

引数 `plugins` には VFM が組み立てた組み込みプラグインの一覧が渡されます。

- `mdastPlugins`: remark (Markdown AST) プラグイン。
- `mdastToHastHandlers`: mdast から hast への変換で使われる mdast-util-to-hast ハンドラー。
- `hastPlugins`: rehype (Hypertext AST) プラグイン。

戻り値が組み立て済みパイプラインを置き換えます。マイナー リリース間で挙動が安定しているのは、組み込みリストの先頭への追加と末尾への追加だけです。VFM はマイナーまたはパッチ リリースで組み込みプラグインの並べ替え・削除・挿入を行うことがあります。

VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) に `editPlugins` オプションはありません。代わりに [`plugins`](#plugins) を使ってください。

## Plugins

`plugins` オプションは VFM の次期バージョン (`packages-next/vfm`、remark 13 世代) の機能です。現行バージョン (`packages/vfm`、remark-parse 8) の `editPlugins` を置き換えるもので、利用者のプラグインとハンドラーを組み込みのものと一緒に実行します。以下は [rehype-autolink-headings](https://github.com/rehypejs/rehype-autolink-headings) で見出しにリンクを追加し、`<hr>` にクラスを付ける例です。

```js
import { VFM } from '@vivliostyle/vfm';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';

const processor = VFM({
  plugins: {
    postHast: [[rehypeAutolinkHeadings, { behavior: 'append' }]],
    handlers: {
      thematicBreak:
        ({ base }) =>
        (state, node, parent) => {
          const hr = base(state, node, parent);
          hr.properties.className = ['scene-break'];
          return hr;
        },
    },
  },
});
```

挿入点は、その時点のツリーの状態で定義します。VFM は組み込みプラグインの構成や順序をどのリリースでも変えることがありますが、この状態は維持します。いずれも省略できます。

| 挿入点 | 型 | ツリーの状態 |
| --- | --- | --- |
| `preMdast` | `PluggableList` | パース直後の mdast。VFM の mdast 変換 (セクション、見出しの ID など) より前。 |
| `postMdast` | `PluggableList` | VFM の変換を終えた mdast。hast への変換の直前。 |
| `handlers` | `Record<string, ({ base }) => Handler>` | mdast から hast への変換中。 |
| `preHast` | `PluggableList` | raw HTML を要素へ解決し、`data-vfm-src` を持つコードブロックにファイルの内容を読み込み、数式を MathML へ変換した hast。VFM のほかの hast 変換 (改行、`replace` など) より前。 |
| `postHast` | `PluggableList` | VFM の変換を終えた hast。 |

`PluggableList` は [unified](https://github.com/unifiedjs/unified) の型で、プラグイン、`[plugin, options]` のタプル、プリセットの配列です。

- `preHast` と `postHast` の hast は、出力と同じ構造です。`<html>`、`<head>`、`<body>` とその属性を持つ文書で、本文は `<body>` の中にあります。`partial` では本文だけです。どちらの場合にも本文へ追加するには、木に `<body>` があれば `<body>` に、なければ根に追加します。
- `VFM()` が返すプロセッサーに `.use()` で連結したプラグインは、`postHast` の後、VFM が文書を仕上げた後に実行されます。`<body>` の本文の前後に改行が入った状態です。
- `preMdast` と `postMdast` の順序は、プラグインの種類によって意味が異なります。
  - ツリーを変換するプラグインでは、実行順になります。
  - 構文を拡張するプラグインでは優先度になり、後から登録した側が優先されます。VFM の構文は `preMdast` より優先され、`postMdast` は VFM の構文より優先されます。
- 挿入点は互いに独立しており、組み込みプラグインからも独立しています。同じプラグインを複数の挿入点に指定できます。VFM が使っているプラグインを指定しても、組み込み側の設定は変わりません。

`handlers` のキーは mdast のノード型 (`paragraph`、`heading` など) です。外側の関数は `base` を受け取り、[mdast-util-to-hast のハンドラー](https://github.com/syntax-tree/mdast-util-to-hast#handler)を返します。

- `base` は、指定しなかった場合に使われるハンドラーです。VFM のハンドラー、なければ mdast-util-to-hast の既定のハンドラーになります。常に呼び出せるので、VFM がどの型を上書きしているかを知る必要はありません。
- 指定したハンドラーは `base` の代わりに使われます。出力を再利用するなら `base` を呼び出し、自前で組み立てるなら無視してください。
- `(state, node) => element` のようにカリー化していないハンドラーは `TypeError` になります。

`editPlugins` からの移行方法を表に示します。

| `editPlugins` | 次期バージョン |
| --- | --- |
| `mdastPlugins` の先頭に追加 | `plugins.preMdast` |
| `mdastPlugins` の末尾に追加 | `plugins.postMdast` |
| `mdastToHastHandlers` の項目を置換 | `plugins.handlers` |
| `hastPlugins` の先頭に追加 | `plugins.preHast`。raw HTML は要素へ解決済みで、数式は MathML へ変換済みです。 |
| `hastPlugins` の末尾に追加 | `plugins.postHast`。VFM の処理がすべて済んだ後に実行するならプロセッサーの `.use()`。 |
| 組み込みプラグインの削除、置換、並べ替え | できません。 |
