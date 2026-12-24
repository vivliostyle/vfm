import { bodyOrRoot } from '@vivliostyle/vfm-internal-utils-next';
import type * as hast from 'hast';
import {
  getClassList,
  setAttribute,
  setClassList,
} from 'hast-util-dom-attributes';
import { h, type Child } from 'hastscript';
import { u } from 'unist-builder';
import type { VFile } from 'vfile';
import * as v from 'valibot';
import { applyToText, type LineBreaksOptions } from './line-breaks.js';
import type { Attribute, Metadata } from './metadata.js';

/**
 * Create AST properties from attributes.
 * @param attributes - Attributes.
 * @returns Properties.
 */
const createProperties = (attributes?: Array<Attribute>): KeyValue => {
  if (!attributes) {
    return {};
  }

  const props: KeyValue = {};
  for (const attr of attributes) {
    props[attr.name] = attr.value;
  }

  return props;
};

/**
 * Create Markdown AST for `<head>`.
 * @param data - Metadata.
 * @param vfile - VFile.
 * @param lineBreaks - Line break options, applied to the title.
 * @returns AST of `<head>`.
 */
const createHead = (
  data: Metadata,
  vfile: VFile,
  { lineBreaks }: LineBreaksOptions,
): Child[] => {
  const head = [u('text', '\n'), h('meta', { charset: 'utf-8' })];

  // <title>...</title>
  {
    const title = typeof data.title === 'string' ? data.title : vfile.stem;
    if (typeof title === 'string') {
      head.push(
        u('text', '\n'),
        h('title', [applyToText(title, { lineBreaks, lang: data.lang })]),
      );
    }
  }

  // <base>
  if (data.base) {
    const props = createProperties(data.base);
    head.push(u('text', '\n'), h('base', props));
  }

  // <meta>
  {
    // Add viewport of default
    const meta: Array<Array<Attribute>> = data.meta ? [...data.meta] : [];
    meta.unshift([
      { name: 'name', value: 'viewport' },
      { name: 'content', value: 'width=device-width, initial-scale=1' },
    ]);

    for (const attributes of meta) {
      const props = createProperties(attributes);
      head.push(u('text', '\n'), h('meta', props));
    }

    head.push(u('text', '\n'));
  }

  // <link>
  if (data.link) {
    for (const attributes of data.link) {
      const props = createProperties(attributes);
      head.push(u('text', '\n'), h('link', props));
    }

    head.push(u('text', '\n'));
  }

  // <script>
  if (data.script) {
    for (const attributes of data.script) {
      const props = createProperties(attributes);
      head.push(u('text', '\n'), h('script', props));
    }

    head.push(u('text', '\n'));
  }

  return head;
};

/**
 * Put the classes of the root `class` of the metadata before the classes of
 * an element.
 * @param element - `<html>` or `<body>`.
 * @param metadata - Metadata.
 * @returns The element.
 */
const prependRootClass = (
  element: hast.Element,
  metadata: Metadata,
): hast.Element => {
  if (typeof metadata.class === 'string') {
    element.properties = setClassList(element, [
      ...getClassList({ ...element, properties: { class: metadata.class } }),
      ...getClassList(element),
    ]);
  }
  return element;
};

/**
 * Create Markdown AST for `<body>`.
 * @param metadata - Metadata.
 * @param tree - Tree of Markdown AST.
 * @returns AST of `<body>`.
 */
const createBody = (metadata: Metadata, tree: hast.Root) => {
  // <body>...</body>
  const contents: Child[] = [...tree.children];

  // <body class="root-class body-class1 body-class2 ...">
  return prependRootClass(
    h('body', createProperties(metadata.body), ...contents),
    metadata,
  );
};

/**
 * Create properties for `<html>`.
 * Sets the value defined for `html` in Frontmatter.
 * However, if `id`,` lang`, `dir`, and `class` are defined in the root, those are given priority.
 * @param metadata - Metadata.
 * @param tree - Tree of Markdown AST.
 * @param vfile - VFile.
 * @param lineBreaks - Line break options, applied to the title.
 * @returns AST of `<html>`.
 */
const createHTML = (
  metadata: Metadata,
  tree: hast.Root,
  vfile: VFile,
  lineBreaks: LineBreaksOptions,
) => {
  // hastscript 9 reads a text node in the properties position as properties,
  // so children are always passed after an explicit properties object.
  const html = h('html', createProperties(metadata.html), [
    u('text', '\n'),
    h('head', {}, ...createHead(metadata, vfile, lineBreaks)),
    u('text', '\n'),
    createBody(metadata, tree),
    u('text', '\n'),
  ]);

  if (typeof metadata.id === 'string') {
    html.properties = setAttribute(html, 'id', metadata.id);
  }

  if (typeof metadata.lang === 'string') {
    html.properties = setAttribute(html, 'lang', metadata.lang);
  }

  if (typeof metadata.dir === 'string') {
    html.properties = setAttribute(html, 'dir', metadata.dir);
  }

  // <html class="root-class html-class1 html-class2 ...">
  return prependRootClass(html, metadata);
};

/**
 * User-input subset of {@link DocumentOptions}. `metadata` is supplied
 * internally by VFM, so it is not part of the schema.
 */
export const DocumentSerializableOptionsSchema = v.object({
  partial: v.optional(
    v.pipe(v.boolean(), v.description('Output markdown fragments.')),
  ),
});

export type DocumentOptions = {
  metadata: Metadata;
} & v.InferInput<typeof DocumentSerializableOptionsSchema> &
  LineBreaksOptions;

/**
 * Put the content of `<body>` on its own lines in the output: a line break
 * after `<body>` when it has content, and one before `</body>`. A fragment
 * has no `<body>` and is left as it is.
 * @returns Transformer.
 */
export const formatBody = () => (tree: hast.Root) => {
  const body = bodyOrRoot(tree);
  if (body.type !== 'element') return;
  if (body.children.length > 0) {
    body.children.unshift(u('text', '\n'));
  }
  body.children.push(u('text', '\n'));
};

/**
 * Build the document around the content: `<html>` with the attributes of the
 * metadata, `<head>`, and `<body>` that holds the content. With `partial` the
 * content is left as a fragment.
 * @param data - Options.
 * @returns Transformer.
 */
export const mdast = (
  { metadata: data, partial = false, lineBreaks }: DocumentOptions = {
    metadata: {},
  },
) =>
  partial
    ? () => {}
    : (tree: hast.Root, vfile: VFile): hast.Root => {
        return {
          type: 'root',
          children: [
            // hast 3 doctypes carry no name; `<!doctype html>` is implied.
            { type: 'doctype' },
            u('text', '\n'),
            createHTML(data, tree, vfile, { lineBreaks }),
            u('text', '\n'),
          ],
        };
      };
