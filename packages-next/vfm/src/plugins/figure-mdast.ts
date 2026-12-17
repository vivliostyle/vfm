import type { Nodes, PhrasingContent, Root } from 'mdast';
import type {
  CompileContext,
  Extension,
  Token,
} from 'mdast-util-from-markdown';

interface ImageLabelCapture {
  image: Token;
  labelText?: Token | undefined;
  phase: 'before' | 'inside' | 'after';
  replays: Array<() => void>;
}

declare module 'mdast-util-from-markdown' {
  interface CompileData {
    /** Label of the outermost image being compiled. */
    imageLabelCapture?: ImageLabelCapture | undefined;
  }
}

/** Phrasing content of image labels, keyed by the image node. */
export type ImageLabelContents = WeakMap<Nodes, PhrasingContent[]>;

const capture = (
  context: CompileContext,
  kind: 'enter' | 'exit',
  token: Token,
): void => {
  const handles = context.config[kind];
  if (!Object.hasOwn(handles, token.type)) return;
  const handle = handles[token.type];
  context.data.imageLabelCapture?.replays.push(() =>
    handle?.call(context, token),
  );
};

function beforeEnter(this: CompileContext, token: Token): undefined {
  const label = this.data.imageLabelCapture;
  if (!label) {
    if (token.type === 'image') {
      this.data.imageLabelCapture = {
        image: token,
        phase: 'before',
        replays: [],
      };
    }
  } else if (label.phase === 'inside') {
    capture(this, 'enter', token);
  } else if (label.phase === 'before' && token.type === 'labelText') {
    label.labelText = token;
    label.phase = 'inside';
  }
}

const compileLabel = (
  context: CompileContext,
  { replays }: ImageLabelCapture,
): PhrasingContent[] => {
  context.buffer();
  const fragment = context.stack[context.stack.length - 1];
  for (const replay of replays) replay();
  context.resume();
  if (fragment?.type !== 'fragment' || fragment.children.length === 0) {
    return [];
  }

  let tree: Root = {
    type: 'root',
    children: [{ type: 'paragraph', children: fragment.children }],
  };
  for (const transform of context.config.transforms) {
    tree = transform(tree) || tree;
  }
  const paragraph = tree.children[0];
  return paragraph?.type === 'paragraph' ? paragraph.children : [];
};

/**
 * Create the `mdast-util-from-markdown` extension that keeps the content of
 * image labels as nodes. `Image.alt` and the tree stay as they are.
 *
 * The tokens of a label are compiled a second time outside the image, so the
 * handles of every registered syntax produce the nodes they produce in body
 * text, not the plain text they leave for `alt`. An image inside the label of
 * another image is part of the content of the outer one.
 * @param contents - Receives the content of each outermost image.
 * @returns Extension to register on a remark processor
 *   (`fromMarkdownExtensions`).
 */
export const imageLabelFromMarkdown = (
  contents: ImageLabelContents,
): Extension => ({
  beforeEnter,
  afterExit(token) {
    const label = this.data.imageLabelCapture;
    if (!label) return;
    if (token === label.labelText) {
      label.phase = 'after';
    } else if (token === label.image) {
      this.data.imageLabelCapture = undefined;
      const parent = this.stack[this.stack.length - 1];
      const image =
        parent && 'children' in parent ? parent.children.at(-1) : undefined;
      if (image) contents.set(image, compileLabel(this, label));
    } else if (label.phase === 'inside') {
      capture(this, 'exit', token);
    }
  },
});
