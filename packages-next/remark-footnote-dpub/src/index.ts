/**
 * DPUB-ARIA inline footnote plugin.
 *
 * Emits `<a role="doc-noteref">` calls and queues `<aside role="doc-footnote">`
 * bodies that the `root` handler inserts after each footnote definition's
 * position (or after the call site's nearest non-flow-container ancestor for
 * inline footnotes). Reference numbers are renumbered against the document
 * order of call sites in a final pass.
 *
 * The `root` handler runs before raw HTML is resolved to elements, so the
 * position it gives the `<aside>` of an inline footnote is provisional:
 * `settleDpubFootnotePositions`, a rehype plugin to run right after
 * rehype-raw, applies the same rule with the elements of raw HTML.
 */

import {
  bodyOrRoot,
  buildElement,
  type ElementFactory as FootnoteFactory,
  HastPropertiesSchema,
} from '@vivliostyle/vfm-internal-utils-next';
import type * as hast from 'hast';
import {
  getAttribute,
  getClassList,
  hasAttribute,
  removeAttribute,
  setAttribute,
} from 'hast-util-dom-attributes';
import { selectAll } from 'hast-util-select';
import { h } from 'hastscript';
import type { FootnoteDefinition, Root } from 'mdast';
import {
  defaultHandlers,
  type Handler as ToHastHandler,
  type State,
} from 'mdast-util-to-hast';
import { u } from 'unist-builder';
import * as v from 'valibot';

export type { ElementFactory as FootnoteFactory } from '@vivliostyle/vfm-internal-utils-next';

// ---------------------------------------------------------------------------
// DPUB-specific types and schemas
// ---------------------------------------------------------------------------

/** Backlink element placed at the head of a DPUB footnote body. */
type DpubBacklink = hast.Element & {
  tagName: 'a';
  children: [
    hast.Element & {
      tagName: 'sup';
      children: [hast.Text & { value: `${number}` }];
    },
  ];
  properties: {
    href: `#fnref${number}`;
    className: ['footnote-back'];
    role: 'doc-backlink';
  };
};

/** Children tuple passed to DPUB body factory / buildElement. */
export type DpubBodyChildren = [DpubBacklink, ...hast.ElementContent[]];

/** Sup element wrapping the reference number in a DPUB noteref. */
type DpubCallSup = hast.Element & {
  tagName: 'sup';
  children: [hast.Text & { value: `${number}` }];
};

/** Children tuple passed to DPUB call factory / buildElement. */
export type DpubCallChildren = [DpubCallSup];

export type DpubCallFactory = FootnoteFactory<
  'a',
  {
    id: `fnref${number}`;
    href: `#fn${number}`;
    class: 'footnote-ref';
    role: 'doc-noteref';
  },
  DpubCallChildren
>;

export type DpubBodyFactory = FootnoteFactory<
  'aside',
  { id: `fn${number}`; class: 'footnote'; role: 'doc-footnote' },
  DpubBodyChildren
>;

const dpubCallSchema = v.union([
  HastPropertiesSchema,
  v.pipe(
    v.function() as v.GenericSchema<DpubCallFactory>,
    v.metadata({ typeString: 'DpubCallFactory' }),
  ),
]);

const dpubBodySchema = v.union([
  HastPropertiesSchema,
  v.pipe(
    v.function() as v.GenericSchema<DpubBodyFactory>,
    v.metadata({ typeString: 'DpubBodyFactory' }),
  ),
]);

export const DpubFootnoteOptionsSchema = v.object({
  mode: v.literal('dpub'),
  call: v.optional(dpubCallSchema),
  body: v.optional(dpubBodySchema),
});

export type DpubFootnoteOptions = v.InferInput<
  typeof DpubFootnoteOptionsSchema
>;

/**
 * YAML-safe variant: `call` and `body` accept `hast.Properties` only,
 * since YAML cannot represent JavaScript functions.
 */
export const DpubYamlFootnoteOptionsSchema = v.object({
  mode: v.literal('dpub'),
  call: v.optional(HastPropertiesSchema),
  body: v.optional(HastPropertiesSchema),
});

export type DpubYamlFootnoteOptions = v.InferInput<
  typeof DpubYamlFootnoteOptionsSchema
>;

// ---------------------------------------------------------------------------
// DPUB handlers
// ---------------------------------------------------------------------------

/**
 * Convert a footnote definition to its `<aside>` content, using only its
 * leading paragraph. Any other blocks (or the whole definition if it does not
 * start with a paragraph) are omitted and reported as a VFile warning.
 *
 * Intentional limitation: footnotes allow phrasing content only.
 * Vivliostyle.js moves each `<aside role="doc-footnote">` referenced by an
 * `<a role="doc-noteref">` into the footnote area. Because the footnote is
 * separate from its call, HTML allows block elements inside the `<aside>`.
 * However, CSS GCPM footnote features still expect inline content. Since
 * `::footnote-marker` is inline by default, a block child starts on a new
 * line after the marker; block children also prevent
 * `footnote-display: inline` from placing footnotes on one line.
 * https://drafts.csswg.org/css-gcpm-3/#footnote-marker
 * https://drafts.csswg.org/css-gcpm-3/#footnote-types
 * https://github.com/vivliostyle/vivliostyle.js/blob/b17e0301bc1d28fad2ead2c9fd8a2eb8df00a2f4/packages/core/src/vivliostyle/assets.ts#L1546-L1563
 * @param state - mdast-util-to-hast state.
 * @param def - Footnote definition.
 * @returns Footnote content.
 */
const footnoteContent = (
  state: State,
  def: FootnoteDefinition,
): hast.ElementContent[] => {
  const [first, second] = def.children;
  if (first?.type !== 'paragraph') {
    if (first) {
      state.options.file?.message(
        'Footnote definition does not start with a paragraph; content is omitted in `dpub` mode',
        first,
        'remark-footnote-dpub:leading-paragraph',
      );
    }
    return [];
  }
  if (second) {
    state.options.file?.message(
      'Footnote content after the first paragraph is omitted in `dpub` mode',
      second,
      'remark-footnote-dpub:leading-paragraph',
    );
  }
  return state.all(first);
};

/**
 * Create the `footnoteReference` handler. Emits the `<a role="doc-noteref">`
 * call, assigns the note number on the first reference (duplicates reuse it
 * with a `-n` suffix on the call id) and queues the `<aside>` body in
 * `pending` for the `root` handler.
 * @param pending - Queued bodies by definition identifier.
 * @param nextIndex - Allocates the next note number.
 * @param assigned - Numbering state by definition identifier.
 * @param callCustomizer - Properties or factory for the call.
 * @param bodyCustomizer - Properties or factory for the body.
 * @returns Handler.
 */
const createDpubFootnoteReferenceHandler =
  (
    pending: Map<string, hast.Element>,
    nextIndex: () => number,
    assigned: Map<string, { refIndex: number; dupCount: number }>,
    callCustomizer: hast.Properties | DpubCallFactory | undefined,
    bodyCustomizer: hast.Properties | DpubBodyFactory | undefined,
  ): ToHastHandler =>
  (state, node) => {
    const identifier = String(node.identifier);
    const def = state.footnoteById.get(identifier.toUpperCase());
    if (!def) {
      return undefined;
    }

    const existing = assigned.get(identifier);

    if (existing) {
      // Duplicate reference: reuse the same footnote number
      const refIndex = existing.refIndex;
      const fnId = `fn${refIndex}` as `fn${number}`;
      existing.dupCount++;
      const callId =
        `fnref${refIndex}-${existing.dupCount}` as `fnref${number}`;

      return buildElement(
        'a',
        {
          id: callId,
          href: `#${fnId}`,
          class: 'footnote-ref' as const,
          role: 'doc-noteref' as const,
        },
        [h('sup', {}, u('text', `${refIndex}`))] as DpubCallChildren,
        callCustomizer,
      );
    }

    // First reference: assign a new number and create the aside
    const refIndex = nextIndex();
    assigned.set(identifier, { refIndex, dupCount: 0 });
    const callId = `fnref${refIndex}` as `fnref${number}`;
    const fnId = `fn${refIndex}` as `fn${number}`;

    const backlink: DpubBacklink = h(
      'a',
      { href: `#${callId}`, class: 'footnote-back', role: 'doc-backlink' },
      h('sup', {}, u('text', `${refIndex}`)),
    ) as DpubBacklink;

    const bodyChildren: DpubBodyChildren = [
      backlink,
      ...footnoteContent(state, def),
    ];

    pending.set(
      identifier,
      buildElement(
        'aside',
        { id: fnId, class: 'footnote' as const, role: 'doc-footnote' as const },
        bodyChildren,
        bodyCustomizer,
      ),
    );

    return buildElement(
      'a',
      {
        id: callId,
        href: `#${fnId}`,
        class: 'footnote-ref' as const,
        role: 'doc-noteref' as const,
      },
      [h('sup', {}, u('text', `${refIndex}`))] as DpubCallChildren,
      callCustomizer,
    );
  };

/**
 * Create the `footnote` (inline note) handler. Registers a synthetic
 * definition, emits the call and queues the `<aside>` in `inlinePending`
 * keyed by call id, so the `root` handler can place it after the call's
 * block.
 * @param inlinePending - Queued bodies by call id.
 * @param nextIndex - Allocates the next note number.
 * @param callCustomizer - Properties or factory for the call.
 * @param bodyCustomizer - Properties or factory for the body.
 * @returns Handler.
 */
const createDpubInlineFootnoteHandler =
  (
    inlinePending: Map<string, hast.Element>,
    nextIndex: () => number,
    callCustomizer: hast.Properties | DpubCallFactory | undefined,
    bodyCustomizer: hast.Properties | DpubBodyFactory | undefined,
  ): ToHastHandler =>
  (state, node) => {
    let no = 1;
    while (state.footnoteById.has(String(no))) {
      no++;
    }
    const identifier = String(no);
    const def: FootnoteDefinition = {
      type: 'footnoteDefinition',
      identifier,
      children: [{ type: 'paragraph', children: node.children }],
      position: node.position,
    };
    state.footnoteById.set(identifier, def);

    const refIndex = nextIndex();
    const callId = `fnref${refIndex}` as `fnref${number}`;
    const fnId = `fn${refIndex}` as `fn${number}`;

    const backlink: DpubBacklink = h(
      'a',
      { href: `#${callId}`, class: 'footnote-back', role: 'doc-backlink' },
      h('sup', {}, u('text', `${refIndex}`)),
    ) as DpubBacklink;

    const bodyChildren: DpubBodyChildren = [backlink, ...state.all(node)];

    inlinePending.set(
      callId,
      buildElement(
        'aside',
        { id: fnId, class: 'footnote' as const, role: 'doc-footnote' as const },
        bodyChildren,
        bodyCustomizer,
      ),
    );

    return buildElement(
      'a',
      {
        id: callId,
        href: `#${fnId}`,
        class: 'footnote-ref' as const,
        role: 'doc-noteref' as const,
      },
      [h('sup', {}, u('text', `${refIndex}`))] as DpubCallChildren,
      callCustomizer,
    );
  };

/**
 * Emit a placeholder element at the footnote definition position and record
 * the definition it stands for.
 * The default mdast-util-to-hast handler ignores footnoteDefinition nodes;
 * this override preserves the position in the hast tree so the `root` handler
 * can replace the placeholder with the queued aside.
 * @param definitions - Definition identifier by placeholder element.
 * @returns Handler.
 */
const createDpubFootnoteDefinitionHandler =
  (definitions: WeakMap<hast.Element, string>): ToHastHandler =>
  (_state, node) => {
    const placeholder = h('div');
    definitions.set(placeholder, String(node.identifier));
    return placeholder;
  };

/**
 * Attribute of an `<aside>` whose position the `root` handler found without
 * the elements of raw HTML. `settleDpubFootnotePositions` reads and removes
 * it, so it is not part of the output.
 */
const provisionalPositionAttribute =
  '_remark-footnote-dpub-provisional-position';

const withProvisionalPosition = (aside: hast.Element): hast.Element => {
  aside.properties = setAttribute(aside, provisionalPositionAttribute, '');
  return aside;
};

/**
 * Renumber the footnotes by the document order of their calls: rewrite every
 * `fnref${N}[-${dup}]` / `fn${N}` and the numbers shown in the calls and the
 * backlinks.
 * @param tree - Tree whose calls and `<aside>` elements are rewritten in place.
 */
const renumberByCallOrder = (tree: hast.Root | hast.Element) => {
  const oldToNewRefIndex = new Map<number, number>();
  let newCounter = 0;

  selectAll('a.footnote-ref', tree).forEach((anchor) => {
    const callId = getAttribute(anchor, 'id') ?? '';
    const match = /^fnref(\d+)(?:-(\d+))?$/.exec(callId);
    if (!match) return;
    const oldRefIndex = Number(match[1]);
    const dupSuffix = match[2];

    if (!oldToNewRefIndex.has(oldRefIndex)) {
      newCounter++;
      oldToNewRefIndex.set(oldRefIndex, newCounter);
    }
    const newRefIndex = oldToNewRefIndex.get(oldRefIndex) as number;

    anchor.properties = setAttribute(
      anchor,
      'id',
      dupSuffix === undefined
        ? `fnref${newRefIndex}`
        : `fnref${newRefIndex}-${dupSuffix}`,
    );
    anchor.properties = setAttribute(anchor, 'href', `#fn${newRefIndex}`);
    const sup = anchor.children.find(
      (c): c is hast.Element => c.type === 'element' && c.tagName === 'sup',
    );
    if (sup && sup.children[0]?.type === 'text') {
      sup.children[0].value = String(newRefIndex);
    }
  });

  selectAll('aside[role="doc-footnote"]', tree).forEach((aside) => {
    const id = getAttribute(aside, 'id') ?? '';
    const match = /^fn(\d+)$/.exec(id);
    if (!match) return;
    const oldRefIndex = Number(match[1]);
    const newRefIndex = oldToNewRefIndex.get(oldRefIndex);
    if (newRefIndex === undefined) return;

    aside.properties = setAttribute(aside, 'id', `fn${newRefIndex}`);

    const backlink = aside.children.find(
      (c): c is hast.Element =>
        c.type === 'element' &&
        c.tagName === 'a' &&
        getClassList(c).includes('footnote-back'),
    );
    if (backlink) {
      const oldHref = getAttribute(backlink, 'href') ?? '';
      const backMatch = /^#fnref(\d+)(-\d+)?$/.exec(oldHref);
      if (backMatch) {
        const suffix = backMatch[2] ?? '';
        backlink.properties = setAttribute(
          backlink,
          'href',
          `#fnref${newRefIndex}${suffix}`,
        );
      }
      const backSup = backlink.children.find(
        (c): c is hast.Element => c.type === 'element' && c.tagName === 'sup',
      );
      if (backSup && backSup.children[0]?.type === 'text') {
        backSup.children[0].value = String(newRefIndex);
      }
    }
  });
};

/**
 * Create the `root` handler: convert the document, replace
 * definition-position placeholders with queued asides, and insert
 * inline-footnote asides after their nearest non-flow-container ancestor.
 * @param pending - Queued bodies by definition identifier.
 * @param inlinePending - Queued bodies by call id.
 * @param definitions - Definition identifier by placeholder element.
 * @returns Handler.
 */
const createDpubRootHandler = (
  pending: Map<string, hast.Element>,
  inlinePending: Map<string, hast.Element>,
  definitions: WeakMap<hast.Element, string>,
): ToHastHandler =>
  // The `Handler` type of mdast-util-to-hast returns element content, even
  // though `defaultHandlers.root` returns a hast root.
  ((state: State, node: Root) => {
    const root = defaultHandlers.root(state, node);
    const placed = new Set<string>();

    // Phase 1: Replace placeholders with asides from reference footnotes
    /**
     * Replace each placeholder element with its queued `<aside>`;
     * placeholders of definitions that were never referenced are dropped.
     * @param parent - Node whose children are rewritten in place.
     */
    function walkAndReplace(parent: hast.Element | hast.Root) {
      const newChildren: (hast.RootContent | hast.ElementContent)[] = [];
      for (const child of parent.children) {
        const id =
          child.type === 'element' ? definitions.get(child) : undefined;
        if (id !== undefined) {
          const aside = pending.get(id);
          if (aside) {
            newChildren.push(aside);
            placed.add(id);
          }
          // Unreferenced definition: drop placeholder
          continue;
        }
        newChildren.push(child);
        if (child.type === 'element') {
          walkAndReplace(child);
        }
      }
      parent.children = newChildren;
    }

    walkAndReplace(root);

    // Phase 2: Insert inline footnote asides after nearest non-flow-container
    if (inlinePending.size > 0) {
      const remaining = new Set(inlinePending.keys());

      /**
       * Collect, in document order, the ids of inline-note calls below `node` that
       * still wait for their `<aside>`.
       * @param node - Subtree to search.
       * @returns Call ids.
       */
      const containsCall = (
        node: hast.RootContent | hast.ElementContent,
      ): string[] => {
        if (remaining.size === 0 || node.type !== 'element') {
          return [];
        }
        const id = getAttribute(node, 'id');
        return [
          ...(id !== null && remaining.has(id) ? [id] : []),
          ...node.children.flatMap((child) => containsCall(child)),
        ];
      };

      /**
       * Insert each pending inline-note `<aside>` right after the nearest
       * non-flow-container child that contains its call; recurse into flow
       * containers to find a more precise position.
       * @param parent - Node whose children are rewritten in place.
       */
      const processParent = (parent: hast.Element | hast.Root) => {
        const newChildren: (hast.RootContent | hast.ElementContent)[] = [];
        for (const child of parent.children) {
          newChildren.push(child);
          if (child.type !== 'element') {
            continue;
          }
          if (flowContainerTagNames.has(child.tagName)) {
            processParent(child);
          } else {
            for (const callId of containsCall(child)) {
              const aside = inlinePending.get(callId);
              if (aside) {
                newChildren.push(withProvisionalPosition(aside));
                remaining.delete(callId);
              }
            }
          }
        }
        parent.children = newChildren;
      };

      processParent(root);

      for (const callId of remaining) {
        const aside = inlinePending.get(callId);
        if (aside) {
          root.children.push(withProvisionalPosition(aside));
        }
      }
    }

    // Phase 3: Renumber refIndex based on DOM order of calls.
    //
    // The footnote handlers assign refIndex at handler-invocation time,
    // which mdast-util-to-hast <12.1.1 walks in reverse inside table
    // cells (issue #129).  Now that the tree is fully built, rewrite
    // every fnref${N}[-${dup}] / fn${N} using a mapping derived from
    // the document order of call sites.  When the upstream walker is
    // already fixed this mapping is the identity, making the pass a
    // no-op.
    renumberByCallOrder(root);

    return root;
  }) as unknown as ToHastHandler;

/**
 * Elements that accept flow content as children, into which aside
 * insertion recurses to find a more precise insertion point.
 * For all other elements the aside is placed immediately after the
 * element in its parent.
 *
 * Transparent elements are included because this set is only consulted
 * from within a flow container context, so they inherit flow content
 * model from their parent.
 * @see https://html.spec.whatwg.org/multipage/dom.html#flow-content
 * @see https://html.spec.whatwg.org/multipage/dom.html#transparent-content-models
 */
const flowContainerTagNames = new Set([
  'address',
  'article',
  'aside',
  'blockquote',
  'body',
  'dd',
  'details',
  'dialog',
  'div',
  'fieldset',
  'figcaption',
  'figure',
  'footer',
  'form',
  'header',
  'li',
  'main',
  'nav',
  'search',
  'section',
  'td',
  'th',
  // Transparent content model
  'a',
  'audio',
  'canvas',
  'del',
  'ins',
  'map',
  'object',
  'slot',
  'video',
]);

type Ancestor = hast.Root | hast.Element;

/**
 * rehype plugin: settle the position of each `<aside>` that the `root` handler
 * of {@link createDpubFootnotePlugin} placed provisionally. Run it right after
 * rehype-raw.
 *
 * The `root` handler places the `<aside>` of an inline footnote after the
 * nearest non-flow-container ancestor of its call. It runs before raw HTML is
 * resolved to elements, so it finds that ancestor in the Markdown structure
 * alone. This plugin applies the same rule with the elements of raw HTML: an
 * `<aside>` inside a non-flow container, such as a `<table>` written in raw
 * HTML, moves to right after the outermost such container, and the footnotes
 * are renumbered by the document order of their calls, which a moved
 * `<aside>` with a call in it changes. The attribute that marks a provisional
 * position is removed from every `<aside>` that has it.
 * @returns Transformer.
 */
export const settleDpubFootnotePositions = () => (tree: hast.Root) => {
  const provisional: { aside: hast.Element; ancestors: Ancestor[] }[] = [];
  const collect = (parent: Ancestor, ancestors: readonly Ancestor[]) => {
    const ancestorsOfChildren = [...ancestors, parent];
    for (const child of parent.children) {
      if (child.type !== 'element') {
        continue;
      }
      if (hasAttribute(child, provisionalPositionAttribute)) {
        provisional.push({ aside: child, ancestors: ancestorsOfChildren });
      }
      collect(child, ancestorsOfChildren);
    }
  };
  collect(bodyOrRoot(tree), []);

  const lastSettledAfter = new Map<hast.Element, hast.Element>();
  for (const { aside, ancestors } of provisional) {
    aside.properties = removeAttribute(aside, provisionalPositionAttribute);
    const outermost = ancestors.findIndex(
      (ancestor) =>
        ancestor.type === 'element' &&
        !flowContainerTagNames.has(ancestor.tagName),
    );
    const container = ancestors[outermost];
    const parentOfContainer = ancestors[outermost - 1];
    const parent = ancestors.at(-1);
    if (container?.type !== 'element' || !parentOfContainer || !parent) {
      continue;
    }
    parent.children.splice(parent.children.indexOf(aside), 1);
    const previous = lastSettledAfter.get(container) ?? container;
    parentOfContainer.children.splice(
      parentOfContainer.children.indexOf(previous) + 1,
      0,
      aside,
    );
    lastSettledAfter.set(container, aside);
  }

  if (lastSettledAfter.size > 0) {
    renumberByCallOrder(tree);
  }
};

// ---------------------------------------------------------------------------
// Plugin entrypoint
// ---------------------------------------------------------------------------

export type DpubFootnotePlugin = {
  toHastHandlers: {
    root: ToHastHandler;
    footnoteDefinition: ToHastHandler;
    footnoteReference: ToHastHandler;
    footnote: ToHastHandler;
  };
};

/**
 * Create the DPUB-ARIA footnote plugin: the to-hast handlers, including a
 * `root` handler that places the queued `<aside>` bodies.
 * @param options - Mode and customizers for calls and bodies.
 * @returns Handlers.
 */
export const createDpubFootnotePlugin = (
  options: Partial<DpubFootnoteOptions> = { mode: 'dpub' },
): DpubFootnotePlugin => {
  const pending = new Map<string, hast.Element>();
  const inlinePending = new Map<string, hast.Element>();
  const assigned = new Map<string, { refIndex: number; dupCount: number }>();
  let counter = 0;
  /**
   * Allocate the next note number.
   */
  const nextIndex = () => ++counter;
  const definitions = new WeakMap<hast.Element, string>();
  return {
    toHastHandlers: {
      root: createDpubRootHandler(pending, inlinePending, definitions),
      footnoteDefinition: createDpubFootnoteDefinitionHandler(definitions),
      footnoteReference: createDpubFootnoteReferenceHandler(
        pending,
        nextIndex,
        assigned,
        options.call,
        options.body,
      ),
      footnote: createDpubInlineFootnoteHandler(
        inlinePending,
        nextIndex,
        options.call,
        options.body,
      ),
    },
  };
};
