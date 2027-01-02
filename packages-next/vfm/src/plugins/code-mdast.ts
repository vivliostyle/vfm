import type { Code, Heading, PhrasingContent, Root, Text } from 'mdast';
import type {
  CompileContext,
  Extension,
  Token,
} from 'mdast-util-from-markdown';
import { decodeString } from 'micromark-util-decode-string';

/**
 * Not a standard mdast `Code` shape, but in practice subsequent transforms
 * treat these `children` as genuine, as they do for the caption of an image.
 */
export type CodeWithTitle = Code & {
  /** Title of the code as inline Markdown. */
  children?: PhrasingContent[] | undefined;
};

declare module 'mdast' {
  interface CodeData {
    /** Title of the code as plain text. */
    figcaptionTitle?: string | undefined;
    /**
     * Title of the code as inline Markdown, from the end of parsing until
     * `attachCodeTitle` makes it `children` of the code.
     */
    figcaptionChildren?: PhrasingContent[] | undefined;
  }

  interface TextData {
    /**
     * Marks the text that stands for the language while an info string is
     * processed as a heading line. It never reaches the tree.
     */
    isCodeLanguagePlaceholder?: true | undefined;
  }
}

export interface CodeFromMarkdownOptions {
  /** Keep the title as inline Markdown, not as plain text. */
  parseFigcaptionAsInline: boolean;
}

interface InfoAsHeading {
  attributes: NonNullable<Heading['data']>['hProperties'];
  content: PhrasingContent[];
  /** Offset where the attribute list that the heading took starts. */
  attributesStart: number | undefined;
}

/**
 * Replace the inline elements of an info string that is not output as inline
 * Markdown with text. An attribute list right after an element goes to that
 * element, which here would drop it.
 */
const inlineElementsToText = (content: PhrasingContent[]): PhrasingContent[] =>
  content.map((node) =>
    node.type === 'text' || node.type === 'attributeInline'
      ? node
      : { type: 'text', value: 'INLINE_ELEMENT', position: node.position },
  );

/**
 * Process what follows the language the way a heading line is processed, so
 * that the attribute list that ends it goes to the code as one that ends a
 * heading goes to the heading. A heading takes a list only after other text,
 * which here is the language, so a placeholder text stands for it.
 */
const processAsHeading = (
  context: CompileContext,
  content: PhrasingContent[],
): InfoAsHeading => {
  const languagePlaceholder: Text = {
    type: 'text',
    value: 'LANGUAGE_PLACEHOLDER',
    data: { isCodeLanguagePlaceholder: true },
  };
  const lastNonBlank = content.findLast(
    (node) => node.type !== 'text' || node.value.trim() !== '',
  );
  let tree: Root = {
    type: 'root',
    children: [
      {
        type: 'heading',
        depth: 1,
        children: [languagePlaceholder, ...content],
      },
    ],
  };
  for (const transform of context.config.transforms) {
    tree = transform(tree) || tree;
  }
  const heading = tree.children[0];
  if (heading?.type !== 'heading') {
    return { attributes: undefined, content, attributesStart: undefined };
  }

  const remaining = heading.children.filter(
    (child) =>
      !(child.type === 'text' && child.data?.isCodeLanguagePlaceholder),
  );
  const lastStart = lastNonBlank?.position?.start.offset;
  const isLastTaken =
    lastNonBlank?.type === 'attributeInline' &&
    !remaining.some((child) => child.position?.start.offset === lastStart);
  return {
    attributes: heading.data?.hProperties,
    content: remaining,
    attributesStart: isLastTaken ? lastStart : undefined,
  };
};

const exitAfterLanguage = (
  kind: 'title' | 'meta',
  { parseFigcaptionAsInline }: CodeFromMarkdownOptions,
) =>
  function (this: CompileContext, token: Token): undefined {
    const fragment = this.stack[this.stack.length - 1];
    this.resume();
    const code = this.stack[this.stack.length - 1];
    if (fragment?.type !== 'fragment' || code?.type !== 'code') return;

    const source = this.sliceSerialize(token);
    const phrasing = fragment.children as PhrasingContent[];
    const isInlineMarkdown = kind === 'title' && parseFigcaptionAsInline;
    const { attributes, content, attributesStart } = processAsHeading(
      this,
      isInlineMarkdown ? phrasing : inlineElementsToText(phrasing),
    );
    if (attributes) {
      code.data = { ...code.data, hProperties: attributes };
    }
    if (kind === 'meta') {
      code.meta = decodeString(source);
    } else if (parseFigcaptionAsInline) {
      if (content.length > 0) {
        code.data = { ...code.data, figcaptionChildren: content };
      }
    } else {
      const isListTaken = attributesStart !== undefined;
      const titleSource = isListTaken
        ? source.slice(0, attributesStart - token.start.offset)
        : source;
      const decoded = decodeString(titleSource.replace(/^[ \t]+|[ \t]+$/g, ''));
      const title = isListTaken ? decoded.replace(/\s+$/, '') : decoded;
      if (title) code.data = { ...code.data, figcaptionTitle: title };
    }
  };

/**
 * Create the `mdast-util-from-markdown` extension for the info string that
 * `codeSyntax` tokenizes.
 *
 * The attribute list that ends the info string becomes `data.hProperties` of
 * the code. The title becomes `data.figcaptionChildren` of the code, or with
 * `parseFigcaptionAsInline` off its source text becomes
 * `data.figcaptionTitle`. `meta` is kept as written.
 *
 * The transforms of every registered syntax are already applied to
 * `data.figcaptionChildren`. It stays out of `children` during parsing so that
 * they are not applied again with the rest of the document.
 * @param options - Options.
 * @returns Extension to register on a remark processor
 *   (`fromMarkdownExtensions`).
 */
export const codeFromMarkdown = (
  options: CodeFromMarkdownOptions,
): Extension => ({
  enter: {
    codeFencedFenceTitle() {
      this.buffer();
    },
  },
  exit: {
    codeFencedFenceTitle: exitAfterLanguage('title', options),
    codeFencedFenceMeta: exitAfterLanguage('meta', options),
  },
});

/**
 * Make the title that `codeFromMarkdown` left in `data.figcaptionChildren`
 * the `children` of its code.
 * @param code - Code.
 */
export const attachCodeTitle = (code: CodeWithTitle): void => {
  const { figcaptionChildren, ...data } = code.data ?? {};
  if (!figcaptionChildren) return;
  code.children = figcaptionChildren;
  if (Object.keys(data).length > 0) {
    code.data = data;
  } else {
    delete code.data;
  }
};
