# @vivliostyle/remark-attribute

remark plugin for the attribute syntax `{#id .class key=value}` used by [VFM](https://github.com/vivliostyle/vfm). It replaces [remark-attr](https://github.com/arobase-che/remark-attr), which only works with remark-parse 8.

```markdown
# Heading {#intro .title}

![caption](./img.png){#fig1 data-sample="sample"}

Use **this**{.strong} word.
```

```html
<h1 id="intro" class="title">Heading</h1>
<p><img src="./img.png" alt="caption" id="fig1" data-sample="sample"></p>
<p>Use <strong class="strong">this</strong> word.</p>
```

## Exports

- `mdast`: remark plugin. Registers the micromark syntax extension and the `mdast-util-from-markdown` extension on the processor. Takes `Options`.
- `attributeSyntax()`, `attributeFromMarkdown(options)`: the two extensions, for use without remark.
- `Options`, `AttributeInline`: types.

## Syntax

An attribute list is `{` … `}` on one line with any of:

- `#id`
- `.class` (several may be given; they are joined)
- `key`, `key=value`, `key="value"`, `key='value'`

When a name other than `class` is given more than once, the first value is kept, as an HTML parser does with a repeated attribute. `#id` and `id=` are the same name, and so are names that are one attribute in HTML, such as `title` and `TITLE`. The values of `class`, written as `.class` or as `class=`, are joined into one set of class names: each class is kept once, in the order of its first appearance.

Where it is written decides what it applies to:

- **Inline**: right after `**strong**`, `*emphasis*`, `` `code` ``, `~~delete~~`, `[link](url)`, `![image](url)`, a link / image reference or a footnote reference, with no space in between. The attributes go to that node.
- **Heading**: at the end of a heading line (`# Title {.class}`). The attributes go to the heading, and trailing whitespace is removed from the text. An inline list keeps its target at the end of a heading line too: `# *Title*{.class}` gives the class to the emphasis, and `# *Title* {.class}`, with a space, to the heading. When the line ends with several lists, the last one goes to the heading and the others are handled as inline lists. A heading that holds nothing but the attribute list keeps it as text.

Attribute lists that do not attach to anything stay in the text as written.

Values are decoded for character references. Attributes are written to `data.hProperties` under their hast property names, such as `dataFoo` for `data-foo`, and replace a value that `data.hProperties` already holds for the attribute; `mdast-util-to-hast` turns them into HTML attributes. A boolean attribute written without a value, such as `{disabled}`, is `true`. Classes are written as `className`, an array of class names, after the classes that `data.hProperties` already holds.

## Options

- `scope` (`'none' | 'global' | 'specific' | 'extended' | 'permissive' | 'every'`, default `'extended'`): which attribute names are kept, following remark-attr. VFM uses `'permissive'` (everything except DOM event handlers).
- `extend` (`Record<string, string[]>`): extra attribute names per mdast node type (or `'*'`) for the `'extended'` scope.
- `allowDangerousDOMEventHandlers` (`boolean`, default `false`): keep `on*` attributes.
- `enableAtxHeaderInline` (`boolean`, default `true`): attach a trailing attribute list to the heading itself.

## Fenced code

The info string of a fenced code block (`` ```js {#code-id} ``) is not handled here: CommonMark makes it a string, not inline content. VFM tokenizes it as inline content in its own code plugin, so an attribute list in it is an inline attribute list, and gives the one that ends it to the code the way a heading gets the one that ends its line.
