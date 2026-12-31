import type * as hast from 'hast';
import {
  getAttribute,
  hasAttribute,
  removeAttribute,
  setAttribute,
} from 'hast-util-dom-attributes';
import { raw } from 'hast-util-raw';
import type * as mdast from 'mdast';
import type { Extension as FromMarkdownExtension } from 'mdast-util-from-markdown';
import type { State } from 'mdast-util-to-hast';
import { expandRaw } from '@vivliostyle/vfm-internal-utils-next';
import type { Plugin } from 'unified';
import { u } from 'unist-builder';
import { visit } from 'unist-util-visit';
import * as v from 'valibot';
import {
  imageLabelFromMarkdown,
  takeImageLabelContent,
} from './figure-mdast.ts';

// Expressed as `v.union` of `v.literal` so consumers' schema walkers
// (e.g. vivliostyle-cli's update-docs) can render the type via the
// existing union+literal branch without needing picklist support.
export const ImgFigcaptionOrderSchema = v.union([
  v.literal('img-figcaption'),
  v.literal('figcaption-img'),
]);
export type ImgFigcaptionOrder = v.InferInput<typeof ImgFigcaptionOrderSchema>;

export const FigureOptionsSchema = v.object({
  imgFigcaptionOrder: v.optional(
    v.pipe(
      ImgFigcaptionOrderSchema,
      v.description('Order of img and figcaption elements in figure.'),
    ),
  ),
  assignIdToFigcaption: v.optional(
    v.pipe(
      v.boolean(),
      v.description('Assign ID to figcaption instead of img/code.'),
    ),
  ),
});

export type FigureOptions = v.InferInput<typeof FigureOptionsSchema>;

export const FigcaptionInlineOptionsSchema = v.object({
  parseFigcaptionAsInline: v.optional(
    v.pipe(
      v.boolean(),
      v.description(
        'Re-parse figcaption text as inline markdown (math, ruby, emphasis, footnotes, etc.).',
      ),
    ),
  ),
});

export type FigcaptionInlineOptions = v.InferInput<
  typeof FigcaptionInlineOptionsSchema
>;

export const DEFAULT_PARSE_FIGCAPTION_AS_INLINE = true;

/**
 * Whether a value is an mdast `image` node.
 * @param maybeMdastNode - Value to test.
 * @returns `true` for an `image` node.
 */
const isImageNode = (
  maybeMdastNode: unknown,
): maybeMdastNode is mdast.Image => {
  if (!maybeMdastNode || typeof maybeMdastNode !== 'object') return false;
  return (maybeMdastNode as { type?: unknown }).type === 'image';
};

/**
 * Parse an HTML string into a hast root.
 * @param value - HTML.
 * @returns Root.
 */
const parseHtml = (value: string): hast.Root =>
  raw(u('root', [u('raw', value)])) as hast.Root;

/**
 * Whether an mdast `html` node consists of comments only, so that it does not
 * count as content next to an image.
 * @param node - Value to test.
 * @returns `true` for comment-only HTML.
 */
const isHtmlComment = (node: unknown): boolean => {
  if (!node || typeof node !== 'object') return false;
  const { type, value } = node as { type?: unknown; value?: unknown };
  if (type !== 'html' || typeof value !== 'string') return false;
  const { children } = parseHtml(value);
  // For broken input like an orphan close tag, avoid `[].every(...)` being
  // vacuously true on an empty parse. It is broken either way; see the
  // "garbage in, garbage out" tests for the output.
  return (
    children.length > 0 && children.every((child) => child.type === 'comment')
  );
};

/**
 * Find the single image of a paragraph that holds nothing else but HTML
 * comments.
 * @param maybeMdastNode - Value to test.
 * @returns The paragraph and its image, or `undefined`.
 */
const loneImageParagraph = (
  maybeMdastNode: unknown,
): { mdastParagraph: mdast.Paragraph; mdastImage: mdast.Image } | undefined => {
  if (!maybeMdastNode || typeof maybeMdastNode !== 'object') return undefined;
  const n = maybeMdastNode as { type?: unknown; children?: unknown };
  if (n.type !== 'paragraph') return undefined;
  if (!Array.isArray(n.children)) return undefined;
  const effective = n.children.filter((child) => !isHtmlComment(child));
  return effective.length === 1 && isImageNode(effective[0])
    ? {
        mdastParagraph: maybeMdastNode as mdast.Paragraph,
        mdastImage: effective[0],
      }
    : undefined;
};

/**
 * Not a standard mdast `Image` shape, but in practice subsequent transforms
 * treat these `children` as genuine. This lets the caption be processed in the
 * body's context (e.g. a footnote in it participates in the document-wide
 * numbering).
 */
type ImageWithParsedCaption = mdast.Image & {
  children?: mdast.PhrasingContent[] | undefined;
};

/**
 * remark plugin: when `parseFigcaptionAsInline` is on, attach the content of
 * the label of lone images as `children`.
 *
 * The content comes from the parse of the document itself
 * ({@link imageLabelFromMarkdown}), so every registered syntax (ruby, math,
 * attributes, footnotes, ...) applies as in body text. An image that does not
 * come from that parse keeps its literal alt text as the figcaption.
 * @param options - Figcaption options.
 * @returns Transformer.
 */
const attachImageLabelContent: Plugin<[FigcaptionInlineOptions?], mdast.Root> =
  function ({
    parseFigcaptionAsInline = DEFAULT_PARSE_FIGCAPTION_AS_INLINE,
  }: FigcaptionInlineOptions = {}) {
    if (!parseFigcaptionAsInline) return;

    const data = this.data() as {
      fromMarkdownExtensions?: FromMarkdownExtension[] | undefined;
    };
    (data.fromMarkdownExtensions ??= []).push(imageLabelFromMarkdown());

    return (tree) => {
      visit(tree, 'paragraph', (paragraph) => {
        const lone = loneImageParagraph(paragraph);
        if (!lone) return;
        const image: ImageWithParsedCaption = lone.mdastImage;
        const children = takeImageLabelContent(image);
        if (children) image.children = children;
      });
      visit(tree, 'image', (image) => {
        takeImageLabelContent(image);
      });
    };
  };

export { attachImageLabelContent as mdast };

/**
 * Build a `<figure>` from a lone-image paragraph. Returns `undefined` when the
 * node is not a lone-image paragraph. Callers compose this with their own
 * `<p>` fallback:
 *
 * ```ts
 * paragraph: (state, node, parent) =>
 *   buildFigure(state, node, options) ??
 *   defaultHandlers.paragraph(state, node, parent);
 * ```
 */
export const buildFigure = (
  state: State,
  maybeMdastNode: unknown,
  {
    imgFigcaptionOrder = 'img-figcaption',
    assignIdToFigcaption = false,
  }: FigureOptions = {},
): hast.Element | undefined => {
  const lone = loneImageParagraph(maybeMdastNode);
  if (!lone) return undefined;
  const { mdastParagraph } = lone;
  const mdastImage: ImageWithParsedCaption = lone.mdastImage;

  // An image without a caption (`![](url)`) is a figure too, with an empty
  // `<figcaption>`, so that CSS counters, `imgFigcaptionOrder` and
  // `assignIdToFigcaption` apply to every lone image alike (#334). The
  // content of the label counts as a caption: its plain-text alt can be empty
  // while the caption itself is not (a label made of footnotes only).
  const hasCaption = !!mdastImage.alt || !!mdastImage.children?.length;

  const hastImg = state.one(mdastImage, mdastParagraph);
  if (!hastImg || Array.isArray(hastImg) || hastImg.type !== 'element') {
    return undefined;
  }

  /**
   * Convert the paragraph's other children (HTML comments) to hast.
   * @param children - Phrasing content.
   * @returns Element content.
   */
  const toHast = (children: mdast.PhrasingContent[]): hast.ElementContent[] =>
    children.flatMap((child) => state.one(child, mdastParagraph) ?? []);
  const at = mdastParagraph.children.indexOf(mdastImage);
  const imgWithComments = [
    ...toHast(mdastParagraph.children.slice(0, at)),
    hastImg,
    ...toHast(mdastParagraph.children.slice(at + 1)),
  ];

  /**
   * Build `<figure>` in place of the paragraph: copy its position and honor its
   * `data` (`hProperties` etc.) like the default paragraph handler does.
   * @param children - Figure children.
   * @returns Figure element.
   */
  const figureOf = (children: hast.ElementContent[]): hast.Element => {
    const figure: hast.Element = {
      type: 'element',
      tagName: 'figure',
      properties: {},
      children,
    };
    state.patch(mdastParagraph, figure);
    return state.applyData(mdastParagraph, figure) as hast.Element;
  };

  const altText = mdastImage.alt ?? '';

  // By default the <figcaption> is aria-hidden so assistive technology does
  // not expose it and alt as duplicates (#75). But when an explicit {alt=...}
  // differs from it, exposing both is preferable for accessibility. See also
  // jgm/pandoc#6782.
  // The empty figcaption of an image without a caption stays hidden even
  // with an explicit alt, to avoid accessibility-tree noise.
  const explicitAlt = getAttribute(
    {
      type: 'element',
      tagName: 'img',
      properties: mdastImage.data?.hProperties ?? {},
      children: [],
    },
    'alt',
  );
  const figcaptionProps: hast.Properties =
    hasCaption && explicitAlt !== null && explicitAlt !== altText
      ? {}
      : { ariaHidden: 'true' };

  const hasInlineCaption = !!mdastImage.children?.length;
  // `Image.children` is VFM's own extension of the node (see
  // `ImageWithParsedCaption`); `state.all` only needs `children` at runtime.
  const figcaptionChildren = hasInlineCaption
    ? expandRaw(state.all(mdastImage as unknown as mdast.Paragraph))
    : // No empty text node for an image without a caption, so that the
      // figcaption is empty in the tree as well as in the HTML.
      altText
      ? [u('text', altText)]
      : [];
  const figcaption: hast.Element = {
    type: 'element',
    tagName: 'figcaption',
    properties: figcaptionProps,
    children: figcaptionChildren,
  };
  const imgId = getAttribute(hastImg, 'id');
  if (assignIdToFigcaption && imgId) {
    figcaption.properties = setAttribute(figcaption, 'id', imgId);
    hastImg.properties = removeAttribute(hastImg, 'id');
  }
  if (
    hasInlineCaption &&
    figcaptionChildren.length > 0 &&
    explicitAlt === null
  ) {
    hastImg.properties = setAttribute(
      hastImg,
      'alt',
      accessibleName(figcaption),
    );
  }

  return figureOf(
    imgFigcaptionOrder === 'figcaption-img'
      ? [figcaption, ...imgWithComments]
      : [...imgWithComments, figcaption],
  );
};

/** Whether a node is exposed to assistive tech (not `aria-hidden`/`hidden`). */
const isExposed = (node: hast.RootContent): boolean =>
  node.type !== 'element' ||
  !(
    getAttribute(node, 'aria-hidden') === 'true' || hasAttribute(node, 'hidden')
  );

/**
 * DPUB-ARIA roles of what a footnote leaves in running text: the call
 * (`doc-noteref`) in every footnote mode, and the note itself
 * (`doc-footnote`) that the `gcpm` mode outputs at the position of the call.
 * https://www.w3.org/TR/dpub-aria-1.1/
 */
const FOOTNOTE_ROLES = new Set(['doc-noteref', 'doc-footnote']);

/**
 * Whether a node is the call of a footnote or the note itself. A call is a
 * number that points out of the caption and a note is not part of the caption,
 * so neither belongs to the name of the image (#384).
 * @param node - Node to test.
 * @returns `true` for an element with a role of {@link FOOTNOTE_ROLES}.
 */
const isFootnote = (node: hast.RootContent): boolean =>
  node.type === 'element' &&
  (getAttribute(node, 'role') ?? '')
    .split(/\s+/)
    .some((role) => FOOTNOTE_ROLES.has(role));

/**
 * Whether a child contributes to the accessible name of its parent.
 * @param node - Child to test.
 * @returns `true` unless the child is hidden or a footnote.
 */
const isNamed = (node: hast.RootContent): boolean =>
  isExposed(node) && !isFootnote(node);

/**
 * A hast-level Accessible Name Computation that captures the essence rather
 * than the full algorithm.
 * https://www.w3.org/TR/accname-1.2/
 * It works purely from the hast, so rendered-state factors such as CSS
 * visibility are out of scope. `aria-hidden`/`hidden` descendants are dropped,
 * but the node passed in is treated as directly referenced: its own hidden
 * state is ignored, so the `<figcaption>` VFM hides by design still yields a
 * name from its content. Footnotes are dropped as well, see
 * {@link isFootnote}.
 */
const accessibleName = (node: hast.RootContent | hast.Root): string => {
  if (node.type === 'element') {
    const ariaLabel = getAttribute(node, 'aria-label');
    if (ariaLabel) return ariaLabel;
    if (node.tagName === 'img') return getAttribute(node, 'alt') ?? '';
    return node.children.filter(isNamed).map(accessibleName).join('');
  }
  if (node.type === 'text') return node.value;
  if (node.type === 'root') {
    return node.children.filter(isNamed).map(accessibleName).join('');
  }
  return '';
};

/**
 * Give each figure image without an `alt` the one derived from its rendered
 * `<figcaption>`. Runs after `rehype-raw` so inline HTML in a caption has been
 * expanded into real elements.
 *
 * CommonMark is not normative about what an `alt` may contain; it only
 * recommends "the plain string content"
 * (https://spec.commonmark.org/0.31.2/#images). Deriving it from the rendered
 * caption via accname departs from how typical CommonMark implementations
 * behave, but stays within that recommendation and is the more capable choice
 * for a conversion that targets HTML.
 *
 * A figure whose `<figcaption>` is empty is left alone.
 */
const deriveImgAltFromFigcaption: Plugin<
  [FigcaptionInlineOptions?],
  hast.Root
> = ({
  parseFigcaptionAsInline = DEFAULT_PARSE_FIGCAPTION_AS_INLINE,
}: FigcaptionInlineOptions = {}) =>
  !parseFigcaptionAsInline
    ? () => {}
    : (tree: hast.Root) => {
        visit(tree, 'element', (figure) => {
          if (figure.tagName !== 'figure') return;
          /**
           * Find the direct child element of the figure with `tagName`.
           * @param tagName - Element name.
           * @returns Element, or `undefined`.
           */
          const child = (tagName: string) =>
            figure.children.find(
              (c): c is hast.Element =>
                c.type === 'element' && c.tagName === tagName,
            );
          const img = child('img');
          const figcaption = child('figcaption');
          if (
            img &&
            figcaption &&
            figcaption.children.length > 0 &&
            !hasAttribute(img, 'alt')
          ) {
            img.properties = setAttribute(
              img,
              'alt',
              accessibleName(figcaption),
            );
          }
        });
      };

export { deriveImgAltFromFigcaption as hast };
