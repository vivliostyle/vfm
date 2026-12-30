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

In the next version of VFM (`packages-next/vfm`, remark 13 generation), `match` is curried. The outer function receives what VFM supplies (`{ h }`, the `h` of hastscript) and returns the function that receives one match of `test`. The footnote factories (`footnote.call`, `footnote.body`, `footnote.duplicatedCall`) and the factory returned by a `table.cell` function take the same form, `({ h }) => (properties, children) => element`. A function in the current form throws a `TypeError`.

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

Splice, drop, or extend the built-in unified plugin lists just before VFM builds the processor, with the `editPlugins` option. The following example appends [rehype-autolink-headings](https://github.com/rehypejs/rehype-autolink-headings) to the end of the hast (Hypertext AST) stage.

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

The argument `plugins` carries the built-in plugin lists assembled by VFM.

- `mdastPlugins`: remark (Markdown AST) plugins.
- `mdastToHastHandlers`: mdast-util-to-hast handlers used in the mdast to hast conversion.
- `hastPlugins`: rehype (Hypertext AST) plugins.

The return value replaces the assembled pipeline. Only head-prepend and tail-append to the built-in lists are behaviorally stable across minor releases: VFM may reorder, remove, or insert built-in plugins in any minor or patch release.

The next version of VFM (`packages-next/vfm`, remark 13 generation) has no `editPlugins` option. Use [`plugins`](#plugins) instead.

## Plugins

The `plugins` option is a feature of the next version of VFM (`packages-next/vfm`, remark 13 generation). It replaces `editPlugins` of the current version (`packages/vfm`, remark-parse 8), and runs your plugins and handlers together with the built-in ones. The following example appends [rehype-autolink-headings](https://github.com/rehypejs/rehype-autolink-headings) to the headings and adds a class to `<hr>`.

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

Each insertion point is defined by the state of the tree at that time. VFM may change its built-in plugins and their order in any release, but keeps these states. All of them are optional.

| Insertion point | Type | State of the tree |
| --- | --- | --- |
| `preMdast` | `PluggableList` | mdast right after parsing, before the mdast transforms of VFM (sections, heading IDs, etc.). |
| `postMdast` | `PluggableList` | mdast after the transforms of VFM, right before the conversion to hast. |
| `handlers` | `Record<string, ({ base }) => Handler>` | During the conversion from mdast to hast. |
| `preHast` | `PluggableList` | hast whose raw HTML is resolved to elements, whose code blocks with `data-vfm-src` have the content of their files and whose math is MathML, before the other hast transforms of VFM (line breaks, `replace`, etc.). |
| `postHast` | `PluggableList` | hast after the transforms of VFM. |

`PluggableList` is the type of [unified](https://github.com/unifiedjs/unified): a list of plugins, `[plugin, options]` tuples and presets.

- The hast of `preHast` and `postHast` has the structure of the output. It is the document, with `<html>`, `<head>` and `<body>` and their attributes, and the content is in `<body>`. With `partial` it is the content alone. To add to the content in both cases, add to `<body>` when the tree has one and to the root otherwise.
- A plugin chained with `.use()` to the processor that `VFM()` returns runs after `postHast`, when VFM has finished the document: the content of `<body>` is between line breaks.
- The order of `preMdast` and `postMdast` has a different meaning for each kind of plugin.
  - For a plugin that transforms the tree, it is the order of execution.
  - For a plugin that extends the syntax, it is the priority, where the one registered later wins. The syntax of VFM has priority over `preMdast`, and `postMdast` has priority over the syntax of VFM.
- The insertion points are independent of each other and of the built-in plugins. The same plugin can be given to several of them, and giving a plugin that VFM also uses does not change the settings of the built-in one.

`handlers` is keyed by mdast node type (`paragraph`, `heading`, etc.). The outer function receives `base` and returns a [handler of mdast-util-to-hast](https://github.com/syntax-tree/mdast-util-to-hast#handler).

- `base` is the handler that would run without yours: the one of VFM, or the default of mdast-util-to-hast. It can always be called, so you do not need to know which types VFM overrides.
- Your handler takes the place of `base`. Call `base` to reuse its output, or ignore it to build the output yourself.
- A handler that is not curried, such as `(state, node) => element`, throws a `TypeError`.

The table shows how to migrate from `editPlugins`.

| `editPlugins` | Next version |
| --- | --- |
| Prepend to `mdastPlugins` | `plugins.preMdast` |
| Append to `mdastPlugins` | `plugins.postMdast` |
| Replace an entry of `mdastToHastHandlers` | `plugins.handlers` |
| Prepend to `hastPlugins` | `plugins.preHast`. The raw HTML is already resolved to elements, and math is already MathML. |
| Append to `hastPlugins` | `plugins.postHast`, or `.use()` of the processor to run after everything that VFM does. |
| Remove, replace or reorder the built-in plugins | Not available. |
