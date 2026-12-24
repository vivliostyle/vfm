import { eastAsianWidthType } from 'get-east-asian-width';
import type * as hast from 'hast';
import { selectAll } from 'hast-util-select';
import type { InlineCode } from 'mdast';
import type { Handler } from 'mdast-util-to-hast';
import type * as unist from 'unist';
import * as v from 'valibot';

/**
 * Default selector of the elements whose line breaks are kept: the elements
 * that preserve line breaks in the user agent style sheet of HTML.
 */
export const DEFAULT_IGNORE = 'pre, listing, plaintext, xmp, textarea';

export const EastAsianLineBreaksOptionsSchema = v.object({
  lang: v.optional(
    v.pipe(
      v.string(),
      v.description(
        'Language of the text outside every `lang` attribute, as a BCP 47 language tag.',
      ),
    ),
  ),
  ignore: v.optional(
    v.pipe(
      v.string(),
      v.description(
        `Selector list of the elements whose line breaks are kept. An empty string selects no element. Default: \`${DEFAULT_IGNORE}\`.`,
      ),
    ),
  ),
});

export type EastAsianLineBreaksOptions = v.InferInput<
  typeof EastAsianLineBreaksOptionsSchema
>;

// The element lists below follow the user agent style sheet of the HTML
// Standard.
// https://html.spec.whatwg.org/multipage/rendering.html

const SOURCE_TEXT_ELEMENTS = new Set(['script', 'style']);

const UNRENDERED_ELEMENTS = new Set([
  'area',
  'base',
  'basefont',
  'datalist',
  'link',
  'meta',
  'noembed',
  'noframes',
  'noscript',
  'param',
  'rp',
  'template',
]);

const BLOCK_LEVEL_ELEMENTS = new Set([
  'address',
  'article',
  'aside',
  'blockquote',
  'body',
  'caption',
  'center',
  'col',
  'colgroup',
  'dd',
  'details',
  'dialog',
  'dir',
  'div',
  'dl',
  'dt',
  'fieldset',
  'figcaption',
  'figure',
  'footer',
  'form',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hgroup',
  'hr',
  'html',
  'legend',
  'li',
  'listing',
  'main',
  'menu',
  'nav',
  'ol',
  'optgroup',
  'option',
  'p',
  'plaintext',
  'pre',
  'search',
  'section',
  'summary',
  'table',
  'tbody',
  'td',
  'tfoot',
  'th',
  'thead',
  'tr',
  'ul',
  'xmp',
]);

const INLINE_BLOCK_ELEMENTS = new Set(['button', 'marquee', 'textarea']);

// `<head>` is not rendered, but the text of its `<title>` is the title of the
// document, where white space collapses as in rendered text.
// https://html.spec.whatwg.org/multipage/dom.html#document.title
const HEAD_AND_TITLE = new Set(['head', 'title']);

const ATOMIC_INLINE_ELEMENTS = new Set([
  'audio',
  'br',
  'canvas',
  'embed',
  'iframe',
  'img',
  'input',
  'math',
  'meter',
  'object',
  'picture',
  'progress',
  'select',
  'svg',
  'video',
]);

const WHITE_SPACE_RUN = /[ \t\r\n]+/g;
const LINE_ENDING = /[\r\n]/;
const DEFAULT_IGNORABLE = /^\p{Default_Ignorable_Code_Point}$/u;
const EMOJI = /^\p{Emoji}$/u;
const HANGUL = /^\p{Script=Hangul}$/u;
const PUNCTUATION = /^\p{P}$/u;
const JAPANESE_OR_CHINESE = /^(?:ja|zh)(?:-|$)/i;
const ZERO_WIDTH_SPACE = '\u200B';
const WON_SIGN = '\u20A9';
const FULLWIDTH_TILDE = '\uFF5E';
const IDEOGRAPHIC_SPACE = '\u3000';

type Range = { start: number; end: number };

const widthOf = (character: string) =>
  eastAsianWidthType(character.codePointAt(0) ?? 0);

const joinsWithoutSpace = (character: string): boolean => {
  const width = widthOf(character);
  return (
    (width === 'fullwidth' ||
      width === 'halfwidth' ||
      (width === 'wide' && !EMOJI.test(character))) &&
    !HANGUL.test(character) &&
    character !== WON_SIGN
  );
};

const isEastAsianPunctuation = (character: string): boolean => {
  const width = widthOf(character);
  return (
    (width === 'fullwidth' || width === 'halfwidth' || width === 'wide') &&
    ((PUNCTUATION.test(character) && character !== WON_SIGN) ||
      character === FULLWIDTH_TILDE ||
      character === IDEOGRAPHIC_SPACE)
  );
};

const characterBefore = (text: string, end: number): string | undefined => {
  let index = end;
  while (index > 0) {
    const length =
      index >= 2 && (text.codePointAt(index - 2) ?? 0) > 0xffff ? 2 : 1;
    const character = text.slice(index - length, index);
    if (!DEFAULT_IGNORABLE.test(character)) return character;
    index -= length;
  }
  return undefined;
};

const characterAfter = (text: string, start: number): string | undefined => {
  let index = start;
  while (index < text.length) {
    const character = String.fromCodePoint(text.codePointAt(index) ?? 0);
    if (!DEFAULT_IGNORABLE.test(character)) return character;
    index += character.length;
  }
  return undefined;
};

const findDiscardedRanges = (
  text: string,
  langAt: (offset: number) => string | undefined,
): Range[] => {
  const ranges: Range[] = [];
  for (const match of text.matchAll(WHITE_SPACE_RUN)) {
    const start = match.index;
    const end = start + match[0].length;
    const lineEnding = match[0].search(LINE_ENDING);
    if (lineEnding === -1) continue;

    if (
      text[start - 1] === ZERO_WIDTH_SPACE ||
      text[end] === ZERO_WIDTH_SPACE
    ) {
      ranges.push({ start, end });
      continue;
    }

    const before = characterBefore(text, start);
    const after = characterAfter(text, end);
    if (before === undefined || after === undefined) continue;

    if (
      (joinsWithoutSpace(before) && joinsWithoutSpace(after)) ||
      (JAPANESE_OR_CHINESE.test(langAt(start + lineEnding) ?? '') &&
        (isEastAsianPunctuation(before) || isEastAsianPunctuation(after)))
    ) {
      ranges.push({ start, end });
    }
  }
  return ranges;
};

const withoutRanges = (text: string, ascendingRanges: Range[]): string => {
  const kept: string[] = [];
  let position = 0;
  for (const { start, end } of ascendingRanges) {
    kept.push(text.slice(position, start));
    position = end;
  }
  kept.push(text.slice(position));
  return kept.join('');
};

/**
 * Discard the line breaks of a text that stand between East Asian characters,
 * together with the spaces and tabs around them.
 *
 * A line break is discarded when both characters around it are East Asian
 * wide, fullwidth or halfwidth characters other than Hangul and emoji, when
 * `lang` is Japanese or Chinese and one of the two is East Asian punctuation
 * or an ideographic space, or when a zero width space is next to it. Every
 * other line break is kept as it is.
 * @param text - Text.
 * @param lang - Language of the text, as a BCP 47 language tag.
 * @returns Text without the discarded line breaks.
 */
export const discardEastAsianLineBreaksInText = (
  text: string,
  lang?: string,
): string =>
  withoutRanges(
    text,
    findDiscardedRanges(text, () => lang),
  );

type Piece = { node: hast.Text; lang: string | undefined };

const discardInRun = (run: Piece[]): void => {
  const starts: number[] = [];
  let text = '';
  for (const { node } of run) {
    starts.push(text.length);
    text += node.value;
  }
  const pieceAt = (offset: number): number => {
    let low = 0;
    let high = run.length - 1;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if ((starts[middle] ?? 0) <= offset) {
        low = middle;
      } else {
        high = middle - 1;
      }
    }
    return low;
  };

  const rangesOfPieces = run.map((): Range[] => []);
  const ranges = findDiscardedRanges(
    text,
    (offset) => run[pieceAt(offset)]?.lang,
  );
  for (const { start, end } of ranges) {
    const last = pieceAt(end - 1);
    for (let index = pieceAt(start); index <= last; index += 1) {
      const pieceStart = starts[index] ?? 0;
      rangesOfPieces[index]?.push({
        start: Math.max(start - pieceStart, 0),
        end: Math.min(end - pieceStart, run[index]?.node.value.length ?? 0),
      });
    }
  }
  run.forEach(({ node }, index) => {
    const rangesOfPiece = rangesOfPieces[index] ?? [];
    if (rangesOfPiece.length > 0) {
      node.value = withoutRanges(node.value, rangesOfPiece);
    }
  });
};

const isHidden = ({ properties }: hast.Element): boolean =>
  properties.hidden === true ||
  (typeof properties.hidden === 'string' &&
    properties.hidden.toLowerCase() !== 'until-found');

const langOf = (
  { properties }: hast.Element,
  inherited: string | undefined,
): string | undefined => {
  const lang = properties.lang ?? properties.xmlLang;
  return typeof lang === 'string' ? lang : inherited;
};

/**
 * Discard the line breaks of a tree that stand between East Asian characters,
 * by the rule of {@link discardEastAsianLineBreaksInText}.
 *
 * The characters around a line break are looked for through inline elements,
 * up to the nearest block-level element, replaced element or `<br>`. The
 * language is that of the nearest `lang` attribute. The text of `<title>` is
 * processed like that of a block. The contents of the
 * elements selected by `ignore`, of `<script>` and of `<style>` are kept as
 * they are. CSS is not read: an element that a style sheet or a `style`
 * attribute sets to preserve line breaks is kept only when `ignore` selects
 * it.
 * @param tree - Tree, changed in place.
 * @param options - Options.
 */
export const discardEastAsianLineBreaks = (
  tree: hast.Root,
  { lang: rootLang, ignore = DEFAULT_IGNORE }: EastAsianLineBreaksOptions = {},
): void => {
  const ignored = new Set<hast.Element>(
    ignore.trim() === '' ? [] : selectAll(ignore, tree),
  );

  let run: Piece[] = [];
  const closeRun = () => {
    discardInRun(run);
    run = [];
  };
  const visitInOwnRun = (element: hast.Element, lang: string | undefined) => {
    const outer = run;
    run = [];
    visit(element, lang);
    closeRun();
    run = outer;
  };

  const visit = (
    parent: hast.Root | hast.Element,
    lang: string | undefined,
  ) => {
    for (const child of parent.children) {
      if (child.type === 'text') {
        run.push({ node: child, lang });
        continue;
      }
      if (child.type !== 'element') continue;

      const { tagName } = child;
      const { role } = child.properties;
      if (
        UNRENDERED_ELEMENTS.has(tagName) ||
        isHidden(child) ||
        role === 'doc-noteref'
      ) {
        continue;
      }
      if (
        ignored.has(child) ||
        SOURCE_TEXT_ELEMENTS.has(tagName) ||
        ATOMIC_INLINE_ELEMENTS.has(tagName)
      ) {
        closeRun();
        continue;
      }

      const childLang = langOf(child, lang);
      const isBlockLevel = BLOCK_LEVEL_ELEMENTS.has(tagName);
      if (tagName === 'rt' || (role === 'doc-footnote' && !isBlockLevel)) {
        visitInOwnRun(child, childLang);
      } else if (
        isBlockLevel ||
        INLINE_BLOCK_ELEMENTS.has(tagName) ||
        HEAD_AND_TITLE.has(tagName)
      ) {
        closeRun();
        visitInOwnRun(child, childLang);
      } else {
        visit(child, childLang);
      }
    }
  };

  visit(tree, rootLang);
  closeRun();
};

/**
 * rehype plugin: {@link discardEastAsianLineBreaks} on the tree.
 * @param options - Options.
 * @returns Transformer.
 */
export const eastAsianLineBreaks =
  (options: EastAsianLineBreaksOptions = {}) =>
  (tree: unist.Node) => {
    discardEastAsianLineBreaks(tree as hast.Root, options);
  };

/**
 * `mdast-util-to-hast` handler of `inlineCode` that keeps the line breaks of a
 * code span, where the default handler outputs spaces, so that the plugin
 * joins the lines of East Asian text in a code span as well.
 * @param state - State of `mdast-util-to-hast`.
 * @param node - Code span.
 * @returns `<code>` element.
 */
export const handlerInlineCode: Handler = (state, node: InlineCode) => {
  const text: hast.Text = { type: 'text', value: node.value };
  state.patch(node, text);
  const code: hast.Element = {
    type: 'element',
    tagName: 'code',
    properties: {},
    children: [text],
  };
  state.patch(node, code);
  return state.applyData(node, code);
};
