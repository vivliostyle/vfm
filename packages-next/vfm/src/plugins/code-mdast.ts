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
  }
}

export interface CodeFromMarkdownOptions {
  /** Keep the title as inline Markdown (`children`), not as plain text. */
  parseFigcaptionAsInline: boolean;
}

interface InfoAsHeading {
  attributes: NonNullable<Heading['data']>['hProperties'];
  content: PhrasingContent[];
  /** Offset where the attribute list that the heading took starts. */
  attributesStart: number | undefined;
}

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
    (child) => child !== languagePlaceholder,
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
    const { attributes, content, attributesStart } = processAsHeading(
      this,
      fragment.children as PhrasingContent[],
    );
    if (attributes) {
      code.data = { ...code.data, hProperties: attributes };
    }
    if (kind === 'meta') {
      code.meta = decodeString(source);
    } else if (parseFigcaptionAsInline) {
      if (content.length > 0) (code as CodeWithTitle).children = content;
    } else {
      const isListTaken = attributesStart !== undefined;
      const titleSource = isListTaken
        ? source.slice(0, attributesStart - token.start.offset)
        : source;
      const decoded = decodeString(titleSource.trim());
      const title = isListTaken ? decoded.replace(/\s+$/, '') : decoded;
      if (title) code.data = { ...code.data, figcaptionTitle: title };
    }
  };

/**
 * Create the `mdast-util-from-markdown` extension for the info string that
 * `codeSyntax` tokenizes.
 *
 * The attribute list that ends the info string becomes `data.hProperties` of
 * the code. The title becomes `children` of the code, or with
 * `parseFigcaptionAsInline` off its source text becomes
 * `data.figcaptionTitle`. `meta` is kept as written.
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
