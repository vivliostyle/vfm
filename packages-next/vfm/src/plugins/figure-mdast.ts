import type { Image, PhrasingContent, Root } from 'mdast';
import type {
  CompileContext,
  Extension,
  Token,
} from 'mdast-util-from-markdown';

declare module 'mdast' {
  interface ImageData {
    /**
     * Content of the label of the image as nodes, from the end of parsing
     * until `takeImageLabelContent` takes it.
     */
    figcaptionChildren?: PhrasingContent[] | undefined;
  }
}

type EventKind = 'enter' | 'exit';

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
    /** Event that the listeners of the image label last ran for. */
    imageLabelEvent?: { kind: EventKind; token: Token } | undefined;
  }
}

/**
 * Tell whether a listener already ran for an event, and remember the event.
 *
 * `mdast-util-from-markdown` calls a listener once per registration of the
 * extension. A processor copied from one that was already used holds every
 * extension twice.
 * @param context - Compile context.
 * @param kind - Kind of the event.
 * @param token - Token of the event.
 * @returns `true` when a listener already ran for the event.
 */
const isRepeatedEvent = (
  context: CompileContext,
  kind: EventKind,
  token: Token,
): boolean => {
  const last = context.data.imageLabelEvent;
  if (last?.kind === kind && last.token === token) return true;
  context.data.imageLabelEvent = { kind, token };
  return false;
};

const capture = (
  context: CompileContext,
  kind: EventKind,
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
  if (isRepeatedEvent(this, 'enter', token)) return;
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

function afterExit(this: CompileContext, token: Token): undefined {
  if (isRepeatedEvent(this, 'exit', token)) return;
  const label = this.data.imageLabelCapture;
  if (!label) return;
  if (token === label.labelText) {
    label.phase = 'after';
  } else if (token === label.image) {
    this.data.imageLabelCapture = undefined;
    const parent = this.stack[this.stack.length - 1];
    const image =
      parent && 'children' in parent ? parent.children.at(-1) : undefined;
    if (image?.type !== 'image') return;
    const figcaptionChildren = compileLabel(this, label);
    if (figcaptionChildren.length > 0) {
      image.data = { ...image.data, figcaptionChildren };
    }
  } else if (label.phase === 'inside') {
    capture(this, 'exit', token);
  }
}

/**
 * Create the `mdast-util-from-markdown` extension that keeps the content of
 * image labels as nodes, in `data.figcaptionChildren` of each outermost image.
 * `Image.alt` and the `children` of the tree stay as they are.
 *
 * The tokens of a label are compiled a second time outside the image, so the
 * handles of every registered syntax produce the nodes they produce in body
 * text, not the plain text they leave for `alt`. An image inside the label of
 * another image is part of the content of the outer one.
 *
 * The transforms of every registered syntax are already applied to the
 * content. It stays out of `children` during parsing so that they are not
 * applied again with the rest of the document.
 * @returns Extension to register on a remark processor
 *   (`fromMarkdownExtensions`).
 */
export const imageLabelFromMarkdown = (): Extension => ({
  beforeEnter,
  afterExit,
});

/**
 * Take the content that `imageLabelFromMarkdown` left in
 * `data.figcaptionChildren` of an image, removing it from `data`.
 * @param image - Image.
 * @returns Content of the label, or `undefined` when the image has none.
 */
export const takeImageLabelContent = (
  image: Image,
): PhrasingContent[] | undefined => {
  const { figcaptionChildren, ...data } = image.data ?? {};
  if (!figcaptionChildren) return undefined;
  if (Object.keys(data).length > 0) {
    image.data = data;
  } else {
    delete image.data;
  }
  return figcaptionChildren;
};
