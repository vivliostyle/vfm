import type { Data, Parent, PhrasingContent } from 'mdast';
import type {
  CompileContext,
  Extension,
  Token,
} from 'mdast-util-from-markdown';

// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- kept as an interface so consumers can augment it like the other mdast `*Data` types.
export interface RubyData extends Data {}

/** Ruby annotation (`{base|ruby}` or `{base|ruby|ruby|...}`). */
export interface Ruby extends Parent {
  type: 'ruby';
  /**
   * Text of the `<rt>` element. When the source separates the ruby text with
   * `|`, the parts are joined without the separators.
   */
  rubyText: string;
  /**
   * Ruby texts of a mono ruby, one for each character of the base, in order.
   * Only set when the base is plain text and the number of `|` separated
   * parts equals the number of its characters ({@link splitRubyBase}).
   */
  rubyTexts?: string[] | undefined;
  children: PhrasingContent[];
  data?: RubyData | undefined;
}

declare module 'mdast' {
  interface PhrasingContentMap {
    ruby: Ruby;
  }
  interface RootContentMap {
    ruby: Ruby;
  }
}

/**
 * Text of the `<rp>` before an `<rt>`: the opening parenthesis shown where
 * ruby is not supported, so that `{Ruby|るび}` reads `Ruby (るび)`. ASCII
 * with a leading space, since the base is not necessarily CJK text (#330).
 */
export const RP_OPEN = ' (';

/** Text of the `<rp>` after an `<rt>`: the closing parenthesis. */
export const RP_CLOSE = ')';

const graphemeSegmenter = new Intl.Segmenter(undefined, {
  granularity: 'grapheme',
});

/**
 * Split the literal ruby text at unescaped `|`. An escaped pipe (`\|`) is a
 * pipe character; any other backslash stays as written.
 * @param source - Ruby text as written between the first `|` and `}`.
 * @returns The parts, at least one. A part can be empty (`a||b`).
 */
export const splitRubyText = (source: string): string[] => {
  const parts: string[] = [];
  let part = '';
  for (let index = 0; index < source.length; index++) {
    const char = source[index]!;
    if (char === '\\' && source[index + 1] === '|') {
      part += '|';
      index++;
    } else if (char === '|') {
      parts.push(part);
      part = '';
    } else {
      part += char;
    }
  }
  parts.push(part);
  return parts;
};

/**
 * Split the base of a ruby into the characters a mono ruby annotates. A
 * character is a grapheme cluster, so a kanji with a variation selector or a
 * letter with combining marks is one character.
 * @param node - `ruby` node.
 * @returns The characters, or `undefined` when the base is not plain text
 *   (emphasis, link, nested ruby and so on).
 */
export const splitRubyBase = (node: Ruby): string[] | undefined => {
  let text = '';
  for (const child of node.children) {
    if (child.type !== 'text') {
      return undefined;
    }
    text += child.value;
  }
  return Array.from(graphemeSegmenter.segment(text), (item) => item.segment);
};

/**
 * Enter a `ruby` node. `rubyText` is filled in by {@link exitRubyText}.
 * @param token - The `ruby` token.
 */
function enterRuby(this: CompileContext, token: Token): undefined {
  this.enter({ type: 'ruby', rubyText: '', children: [] }, token);
}

/**
 * Store the literal ruby text on the `ruby` node being built: the `|`
 * separated parts joined as `rubyText`, and the parts themselves as a
 * `rubyTexts` candidate that {@link exitRuby} confirms or drops.
 * @param token - The `rubyText` token.
 */
function exitRubyText(this: CompileContext, token: Token): undefined {
  const node = this.stack[this.stack.length - 1];
  if (node && node.type === 'ruby') {
    const parts = splitRubyText(this.sliceSerialize(token));
    node.rubyText = parts.join('');
    if (parts.length > 1) {
      node.rubyTexts = parts;
    }
  }
}

/**
 * Exit the `ruby` node. The `rubyTexts` candidate stays only when it makes a
 * mono ruby: a plain text base with as many characters as there are parts.
 * Otherwise the node is a group ruby with the joined `rubyText`.
 *
 * Inside an image label the ruby text is appended to the base in parentheses.
 * The label only serves as the image's `alt`, which `mdast-util-to-string`
 * builds from the text of the label's nodes: without this the reading would
 * be lost (`![{Ruby|るび}](i.png)` as `alt="Ruby"`). The result is
 * `alt="Ruby (るび)"`, the text of the `<ruby>` element with its `<rp>`. A
 * mono ruby is not split here: `![{漢字|かん|じ}](i.png)` is
 * `alt="漢字 (かんじ)"` (#330).
 * @param token - The `ruby` token.
 */
function exitRuby(this: CompileContext, token: Token): undefined {
  const node = this.stack[this.stack.length - 1];
  if (node && node.type === 'ruby') {
    if (
      node.rubyTexts &&
      splitRubyBase(node)?.length !== node.rubyTexts.length
    ) {
      delete node.rubyTexts;
    }
    if (
      node.rubyText !== '' &&
      this.stack.some((ancestor) => ancestor.type === 'image')
    ) {
      node.children.push({
        type: 'text',
        value: `${RP_OPEN}${node.rubyText}${RP_CLOSE}`,
      });
    }
  }
  this.exit(token);
}

/**
 * Create an `mdast-util-from-markdown` extension that turns the `ruby`
 * tokens of the micromark extension into `ruby` nodes.
 * @returns Extension to pass to `fromMarkdown` (`mdastExtensions`) or to
 *   register on a remark processor (`fromMarkdownExtensions`).
 */
export const rubyFromMarkdown = (): Extension => ({
  enter: { ruby: enterRuby },
  exit: { ruby: exitRuby, rubyText: exitRubyText },
});
