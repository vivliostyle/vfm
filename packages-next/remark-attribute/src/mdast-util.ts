import type { Element } from 'hast';
import {
  getClassList,
  hasAttribute,
  setAttribute,
  setClassList,
} from 'hast-util-dom-attributes';
import { htmlElementAttributes } from 'html-element-attributes';
import type {
  Data,
  Heading,
  Node as MdastNode,
  Nodes,
  Parents,
  PhrasingContent,
  Root,
  Text,
} from 'mdast';
import type {
  CompileContext,
  Extension,
  Token,
} from 'mdast-util-from-markdown';
// Registers `hProperties` on mdast `Data`.
import type {} from 'mdast-util-to-hast';
import { parseEntities } from 'parse-entities';
import { visitParents } from 'unist-util-visit-parents';

declare module 'mdast-util-from-markdown' {
  interface CompileData {
    /** Attributes of the list being parsed, in source order. */
    attributeList?: Array<[string, string]> | undefined;
  }
}

/** Attribute list written inline, before it is attached to its target. */
export interface AttributeInline extends MdastNode {
  type: 'attributeInline';
  /** Parsed attributes as pairs of a name and a value, in source order. */
  attributes: Array<[string, string]>;
  /** Source text of the list, used when it attaches to nothing. */
  raw: string;
}

declare module 'mdast' {
  interface RootContentMap {
    attributeInline: AttributeInline;
  }
  interface PhrasingContentMap {
    attributeInline: AttributeInline;
  }
}

/** Scope of attribute names that are kept, following remark-attr. */
export type Scope =
  | 'none'
  | 'global'
  | 'specific'
  | 'extended'
  | 'permissive'
  | 'every';

export interface Options {
  /** Keep `on*` DOM event handler attributes (default `false`). */
  allowDangerousDOMEventHandlers?: boolean | undefined;
  /** Extra attribute names per mdast node type (or `'*'`), for `extended`. */
  extend?: Record<string, string[]> | undefined;
  /** Which attribute names are kept (default `'extended'`). */
  scope?: Scope | undefined;
  /** Attach a trailing attribute list to its heading (default `true`). */
  enableAtxHeaderInline?: boolean | undefined;
}

/** `data.hProperties` as declared by `mdast-util-to-hast`. */
type HProperties = NonNullable<Data['hProperties']>;

interface Config {
  allowDangerousDOMEventHandlers: boolean;
  extend: Record<string, string[]>;
  scope: Scope;
  enableAtxHeaderInline: boolean;
}

/**
 * Open an inline attribute list node and start collecting attributes.
 * @param token - The attribute list token.
 */
function enterAttributes(this: CompileContext, token: Token): undefined {
  this.data.attributeList = [];
  this.enter({ type: 'attributeInline', attributes: [], raw: '' }, token);
}

/**
 * Record an `#id` shortcut.
 * @param token - The id value token.
 */
function exitAttributeIdValue(this: CompileContext, token: Token): undefined {
  this.data.attributeList?.push([
    'id',
    parseEntities(this.sliceSerialize(token), { attribute: true }),
  ]);
}

/**
 * Record a `.class` shortcut.
 * @param token - The class value token.
 */
function exitAttributeClassValue(
  this: CompileContext,
  token: Token,
): undefined {
  this.data.attributeList?.push([
    'class',
    parseEntities(this.sliceSerialize(token), { attribute: true }),
  ]);
}

/**
 * Record an attribute name. The value, if any, is filled in by
 * {@link exitAttributeValue}.
 * @param token - The name token.
 */
function exitAttributeName(this: CompileContext, token: Token): undefined {
  this.data.attributeList?.push([this.sliceSerialize(token), '']);
}

/**
 * Record the value of the last attribute name.
 * @param token - The value token.
 */
function exitAttributeValue(this: CompileContext, token: Token): undefined {
  const last = this.data.attributeList?.at(-1);
  if (last) {
    last[1] = parseEntities(this.sliceSerialize(token), { attribute: true });
  }
}

/**
 * Store the attributes and the source text of an inline attribute list, then
 * close its node.
 * @param token - The attribute list token.
 */
function exitAttributes(this: CompileContext, token: Token): undefined {
  const list = this.data.attributeList;
  this.data.attributeList = undefined;
  const node = this.stack[this.stack.length - 1];
  if (node && node.type === 'attributeInline') {
    node.attributes = list ?? [];
    node.raw = this.sliceSerialize(token);
  }
  this.exit(token);
}

/** Phrasing content parents whose children may hold inline attribute lists. */
const hasPhrasingChildren = (node: Nodes): node is Parents =>
  node.type === 'paragraph' ||
  node.type === 'heading' ||
  node.type === 'link' ||
  node.type === 'emphasis' ||
  node.type === 'strong' ||
  node.type === 'delete' ||
  node.type === 'linkReference' ||
  node.type === 'tableCell';

/** Inline nodes an inline attribute list may attach to. */
const isInlineTarget = (node: PhrasingContent): boolean =>
  node.type === 'strong' ||
  node.type === 'emphasis' ||
  node.type === 'link' ||
  node.type === 'image' ||
  node.type === 'inlineCode' ||
  node.type === 'delete' ||
  node.type === 'linkReference' ||
  node.type === 'imageReference' ||
  node.type === 'footnoteReference';

/**
 * Whether a phrasing node is whitespace-only text.
 * @param node - Node to test.
 * @returns `true` for empty or whitespace text.
 */
const isBlankText = (node: PhrasingContent | undefined): boolean =>
  node !== undefined && node.type === 'text' && node.value.trim() === '';

/**
 * Attach an attribute list that ends a heading to the heading itself
 * (`# Title {.class}`), removing it and trailing whitespace from the text.
 * A heading that holds nothing else keeps the list as text.
 * @param heading - Heading.
 * @param index - Index of the attribute list in the heading's children.
 * @param config - Resolved options.
 * @returns `true` when the list was attached.
 */
function attachToHeading(
  heading: Heading,
  index: number,
  config: Config,
): boolean {
  const attribute = heading.children[index];
  if (!attribute || attribute.type !== 'attributeInline') return false;

  const after = heading.children.slice(index + 1);
  if (!after.every(isBlankText)) return false;

  const before = heading.children.slice(0, index);
  if (before.every(isBlankText)) return false;

  assignAttributes(heading, attribute.attributes, config);
  heading.children.splice(index);
  const last = heading.children[heading.children.length - 1];
  if (last && last.type === 'text') {
    last.value = last.value.replace(/\s+$/, '');
    if (last.value === '') heading.children.pop();
  }
  return true;
}

/**
 * Turn an unattached inline attribute list back into its source text.
 * @param node - Attribute list.
 * @returns Text node.
 */
const fallbackText = (node: AttributeInline): Text => ({
  type: 'text',
  value: node.raw,
  position: node.position,
});

/**
 * Attach inline attribute lists to the inline node right before them. Of the
 * others, the one that ends a heading goes to the heading, and the rest become
 * text again.
 * @param tree - Root.
 * @param config - Resolved options.
 */
function handleInlineAttributes(tree: Root, config: Config): void {
  visitParents(tree, (node) => {
    if (!hasPhrasingChildren(node)) return;
    const children = node.children as PhrasingContent[];
    const lastAttributeIndex = children.findLastIndex(
      (child) => child.type === 'attributeInline',
    );

    for (let index = children.length - 1; index >= 0; index--) {
      const child = children[index];
      if (!child || child.type !== 'attributeInline') continue;

      const target = index > 0 ? children[index - 1] : undefined;
      if (target && isInlineTarget(target)) {
        assignAttributes(target, child.attributes, config);
        children.splice(index, 1);
        continue;
      }

      const isAttachedToHeading =
        node.type === 'heading' &&
        config.enableAtxHeaderInline &&
        index === lastAttributeIndex &&
        attachToHeading(node, index, config);
      if (!isAttachedToHeading) {
        children[index] = fallbackText(child);
      }
    }
  });
}

/**
 * Create the `mdast-util-from-markdown` extension that turns attribute list
 * tokens into attributes (`data.hProperties`) of their targets.
 * @param options - Options.
 * @returns Extension to register on a remark processor
 *   (`fromMarkdownExtensions`).
 */
export function attributeFromMarkdown(
  options?: Readonly<Options> | null | undefined,
): Extension {
  const config: Config = {
    allowDangerousDOMEventHandlers:
      options?.allowDangerousDOMEventHandlers ?? false,
    extend: options?.extend ?? {},
    scope: options?.scope ?? 'extended',
    enableAtxHeaderInline: options?.enableAtxHeaderInline ?? true,
  };

  return {
    enter: {
      inlineAttributes: enterAttributes,
    },
    exit: {
      inlineAttributeIdValue: exitAttributeIdValue,
      inlineAttributeClassValue: exitAttributeClassValue,
      inlineAttributeName: exitAttributeName,
      inlineAttributeValue: exitAttributeValue,
      inlineAttributes: exitAttributes,
    },
    transforms: [(tree) => handleInlineAttributes(tree, config)],
  };
}

const domEventHandlers: ReadonlySet<string> = new Set([
  'onabort',
  'onautocomplete',
  'onautocompleteerror',
  'onblur',
  'oncancel',
  'oncanplay',
  'oncanplaythrough',
  'onchange',
  'onclick',
  'onclose',
  'oncontextmenu',
  'oncuechange',
  'ondblclick',
  'ondrag',
  'ondragend',
  'ondragenter',
  'ondragexit',
  'ondragleave',
  'ondragover',
  'ondragstart',
  'ondrop',
  'ondurationchange',
  'onemptied',
  'onended',
  'onerror',
  'onfocus',
  'oninput',
  'oninvalid',
  'onkeydown',
  'onkeypress',
  'onkeyup',
  'onload',
  'onloadeddata',
  'onloadedmetadata',
  'onloadstart',
  'onmousedown',
  'onmouseenter',
  'onmouseleave',
  'onmousemove',
  'onmouseout',
  'onmouseover',
  'onmouseup',
  'onmousewheel',
  'onpause',
  'onplay',
  'onplaying',
  'onprogress',
  'onratechange',
  'onreset',
  'onresize',
  'onscroll',
  'onseeked',
  'onseeking',
  'onselect',
  'onshow',
  'onsort',
  'onstalled',
  'onsubmit',
  'onsuspend',
  'ontimeupdate',
  'ontoggle',
  'onvolumechange',
  'onwaiting',
]);

/** mdast node type to the HTML tag name used for scope filtering. */
const tagNames: ReadonlyMap<string, string> = new Map([
  ['image', 'img'],
  ['imageReference', 'img'],
  ['link', 'a'],
  ['linkReference', 'a'],
  ['footnoteReference', 'a'],
  ['heading', 'h1'],
  ['strong', 'strong'],
  ['emphasis', 'em'],
  ['delete', 's'],
  ['inlineCode', 'code'],
  ['code', 'code'],
]);

type NameFilter = (name: string) => boolean;

/**
 * Combine two filters with "or".
 * @param a - First filter.
 * @param b - Second filter.
 * @returns Filter that accepts what either accepts.
 */
const either =
  (a: NameFilter, b: NameFilter): NameFilter =>
  (name) =>
    a(name) || b(name);

/**
 * Whether an attribute name is a DOM event handler.
 * @param name - Attribute name.
 * @returns `true` for `on*` handlers.
 */
const isDangerous: NameFilter = (name) => domEventHandlers.has(name);

/**
 * Whether an attribute name is a global attribute, `aria-*` or `data-*`.
 * @param name - Attribute name.
 * @returns `true` when global.
 */
const isGlobal: NameFilter = (name) =>
  (htmlElementAttributes['*']?.includes(name) ?? false) ||
  /^aria-[a-z][a-z.\-_\d]*$/.test(name) ||
  /^data-[a-z][a-z_.\-0-9]*$/.test(name);

/**
 * Build the attribute-name filter for a node, following remark-attr's scopes.
 * @param config - Resolved options.
 * @param nodeType - mdast node type of the target.
 * @returns Filter.
 */
function nameFilter(config: Config, nodeType: string): NameFilter {
  const { scope, extend, allowDangerousDOMEventHandlers } = config;
  const tagName = tagNames.get(nodeType) ?? '*';
  /** Filter built up by the fall-through cases below; starts by rejecting all. */
  let inScope: NameFilter = () => false;

  switch (scope) {
    case 'none':
      return inScope;

    case 'permissive':
    case 'every':
      return allowDangerousDOMEventHandlers
        ? () => true
        : (name) => !isDangerous(name);

    case 'extended': {
      const extendByTag = Object.fromEntries(
        Object.entries(extend).map(([type, names]) => [
          tagNames.get(type) ?? type,
          names,
        ]),
      );
      inScope = (name) =>
        (extendByTag[tagName]?.includes(name) ?? false) ||
        (extendByTag['*']?.includes(name) ?? false);
    }
    // Falls through
    case 'specific':
      inScope = either(
        inScope,
        (name) => htmlElementAttributes[tagName]?.includes(name) ?? false,
      );
    // Falls through
    case 'global':
      inScope = either(inScope, isGlobal);
      if (allowDangerousDOMEventHandlers) {
        inScope = either(inScope, isDangerous);
      }
  }
  return inScope;
}

/**
 * Wrap properties in an element, which is what the attribute utilities of
 * hast take.
 * @param properties - Properties.
 * @returns Element with these properties.
 */
const elementWith = (properties: HProperties): Element => ({
  type: 'element',
  tagName: 'div',
  properties,
  children: [],
});

/**
 * Add the class names of a `class` attribute value to properties.
 * @param properties - Properties.
 * @param value - Value of a `class` attribute.
 * @returns New properties whose `className` holds the class names that were
 *   there, then the added ones, each once.
 */
const addClassNames = (properties: HProperties, value: string): HProperties => {
  const element = elementWith(properties);
  return setClassList(element, [
    ...getClassList(element),
    ...getClassList(elementWith({ class: value })),
  ]);
};

/**
 * Whether a name written in an attribute list is the `class` attribute.
 * @param name - Attribute name.
 * @returns `true` for `class` and the other names hast reads as `class`.
 */
const isClass = (name: string): boolean =>
  hasAttribute(elementWith({ [name]: '' }), 'class');

/**
 * Whether property-information resolves an attribute name. `find` lowercases
 * the name and looks it up with the `in` operator, which also matches the
 * members inherited from `Object.prototype`. For those it returns `undefined`,
 * and hast-util-dom-attributes and hast-util-to-html throw a `TypeError`.
 * @see https://github.com/wooorm/property-information/pull/28
 * @param name - Attribute name.
 * @returns `false` for `constructor` and `__proto__` in any letter case.
 */
const isResolvable = (name: string): boolean =>
  !['constructor', '__proto__'].includes(name.toLowerCase());

/**
 * Write attributes to `data.hProperties` of a node, keeping only the names
 * the scope allows and property-information resolves. Classes are merged in
 * source order. Any other attribute keeps the first value written for it,
 * under one name or under names that are the same attribute in HTML, such as
 * `title` and `TITLE`.
 * @param node - Target node.
 * @param attributes - Pairs of a name and a value to write, in source order.
 * @param config - Resolved options.
 */
function assignAttributes(
  node: Nodes,
  attributes: Array<[string, string]>,
  config: Config,
): void {
  const allowed = nameFilter(config, node.type);
  const entries = attributes.filter(
    ([name]) => allowed(name) && isResolvable(name),
  );
  if (entries.length === 0) {
    return;
  }
  const data = (node.data ??= {});
  let properties: HProperties = data.hProperties ?? {};
  let written: HProperties = {};
  for (const [name, value] of entries) {
    if (isClass(name)) {
      properties = addClassNames(properties, value);
    } else if (!hasAttribute(elementWith(written), name)) {
      written = setAttribute(elementWith(written), name, value);
      properties = setAttribute(elementWith(properties), name, value);
    }
  }
  data.hProperties = properties;
}
