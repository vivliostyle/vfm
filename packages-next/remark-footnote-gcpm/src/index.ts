/**
 * GCPM-style inline footnote plugin.
 *
 * Emits `<span class="footnote">` elements at the call site (per
 * css-gcpm-3 §3 footnotes). Duplicate references to the same definition
 * become `<a class="footnote-duplicated-call">` pointing at the original
 * footnote span.
 */

import {
  applyElementFactory,
  buildElement,
  type ElementFactory as FootnoteFactory,
  HastPropertiesSchema,
} from '@vivliostyle/vfm-internal-utils-next';
import type * as hast from 'hast';
import type { FootnoteDefinition } from 'mdast';
import type { Handler as ToHastHandler, State } from 'mdast-util-to-hast';
import type { Plugin } from 'unified';
import * as v from 'valibot';

export type { ElementFactory as FootnoteFactory } from '@vivliostyle/vfm-internal-utils-next';

// ---------------------------------------------------------------------------
// GCPM-specific types and schemas
// ---------------------------------------------------------------------------

export type GcpmBodyFactory = FootnoteFactory<
  'span',
  { id: `fn-${string}`; role: 'doc-footnote' }
>;

export type GcpmDuplicatedCallFactory = FootnoteFactory<
  'a',
  {
    href: `#fn-${string}`;
    class: 'footnote-duplicated-call';
    role: 'doc-noteref';
  }
>;

const gcpmBodySchema = v.union([
  HastPropertiesSchema,
  v.pipe(
    v.function() as v.GenericSchema<GcpmBodyFactory>,
    v.metadata({ typeString: 'GcpmBodyFactory' }),
  ),
]);

const gcpmDuplicatedCallSchema = v.union([
  HastPropertiesSchema,
  v.pipe(
    v.function() as v.GenericSchema<GcpmDuplicatedCallFactory>,
    v.metadata({ typeString: 'GcpmDuplicatedCallFactory' }),
  ),
]);

export const GcpmFootnoteOptionsSchema = v.object({
  mode: v.literal('gcpm'),
  body: v.optional(gcpmBodySchema),
  duplicatedCall: v.optional(gcpmDuplicatedCallSchema),
});

export type GcpmFootnoteOptions = v.InferInput<
  typeof GcpmFootnoteOptionsSchema
>;

/**
 * YAML-safe variant: `body` and `duplicatedCall` accept `hast.Properties`
 * only, since YAML cannot represent JavaScript functions.
 */
export const GcpmYamlFootnoteOptionsSchema = v.object({
  mode: v.literal('gcpm'),
  body: v.optional(HastPropertiesSchema),
  duplicatedCall: v.optional(HastPropertiesSchema),
});

export type GcpmYamlFootnoteOptions = v.InferInput<
  typeof GcpmYamlFootnoteOptionsSchema
>;

// ---------------------------------------------------------------------------
// GCPM handlers
// ---------------------------------------------------------------------------

type BuildFootnote = (
  id: `fn-${string}`,
  children: hast.ElementContent[],
) => hast.Element;

/**
 * Create the builder of the `<span class="footnote">` body from a factory.
 * The tag of the factory's result is forced to `span`.
 * @param factory - Body factory.
 * @returns Builder taking the body id and children.
 */
const createBuildFootnote = (factory: GcpmBodyFactory): BuildFootnote => {
  const build = applyElementFactory(factory);
  return (id, children) => {
    const result = build({ id, role: 'doc-footnote' as const }, children);
    result.tagName = 'span';
    return result;
  };
};

type BuildDuplicatedCall = (targetId: `fn-${string}`) => hast.Element;

/**
 * Create the builder of the `<a class="footnote-duplicated-call">` that
 * points at the first occurrence of a note.
 * @param customizer - Properties or factory for the link.
 * @returns Builder taking the id of the target body.
 */
const createBuildDuplicatedCall =
  (
    customizer: hast.Properties | GcpmDuplicatedCallFactory | undefined,
  ): BuildDuplicatedCall =>
  (targetId) =>
    buildElement(
      'a',
      {
        href: `#${targetId}`,
        class: 'footnote-duplicated-call',
        role: 'doc-noteref',
      } as {
        href: `#fn-${string}`;
        class: 'footnote-duplicated-call';
        role: 'doc-noteref';
      },
      [],
      customizer,
    );

/**
 * Create the `footnote` (inline note) handler: registers a synthetic
 * definition and emits the note body at the call site.
 * @param buildFootnote - Body builder.
 * @returns Handler.
 */
const createInlineFootnoteHandler =
  (buildFootnote: BuildFootnote): ToHastHandler =>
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
    return buildFootnote(`fn-${identifier}`, state.all(node));
  };

/**
 * Convert a footnote definition to its `<span>` content, using only its
 * leading paragraph. Any other blocks (or the whole definition if it does not
 * start with a paragraph) are omitted and reported as a VFile warning.
 *
 * Intentional limitation: footnotes allow phrasing content only. Although
 * CSS GCPM does not restrict which elements `float: footnote` applies to, it
 * places `::footnote-call` at the footnote element's original position. The
 * footnote element must therefore sit inside the paragraph where the call
 * appears, and HTML allows only phrasing content in a paragraph.
 * https://drafts.csswg.org/css-gcpm-3/#creating-footnotes
 * https://html.spec.whatwg.org/multipage/grouping-content.html#the-p-element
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
        'Footnote definition does not start with a paragraph; content is omitted in `gcpm` mode',
        first,
        'remark-footnote-gcpm:leading-paragraph',
      );
    }
    return [];
  }
  if (second) {
    state.options.file?.message(
      'Footnote content after the first paragraph is omitted in `gcpm` mode',
      second,
      'remark-footnote-gcpm:leading-paragraph',
    );
  }
  return state.all(first);
};

/**
 * Create the `footnoteReference` handler: the first reference to a definition
 * emits the note body inline, later references emit a duplicated-call link.
 * @param buildFootnote - Body builder.
 * @param buildDuplicatedCall - Duplicated-call builder.
 * @returns Handler.
 */
const createFootnoteReferenceHandler = (
  buildFootnote: BuildFootnote,
  buildDuplicatedCall: BuildDuplicatedCall,
): ToHastHandler => {
  const seen = new Set<string>();
  return (state, node) => {
    const identifier = String(node.identifier);
    const def = state.footnoteById.get(identifier.toUpperCase());
    if (!def) {
      return undefined;
    }

    if (seen.has(identifier)) {
      return buildDuplicatedCall(`fn-${identifier}`);
    }

    seen.add(identifier);
    return buildFootnote(`fn-${identifier}`, footnoteContent(state, def));
  };
};

// ---------------------------------------------------------------------------
// Plugin entrypoint
// ---------------------------------------------------------------------------

export type GcpmFootnotePlugin = {
  toHastHandlers: {
    footnoteDefinition: undefined;
    footnoteReference: ToHastHandler;
    footnote: ToHastHandler;
  };
  hastTransformer: Plugin;
};

/**
 * Transformer that does nothing; GCPM does all its work in the handlers.
 */
const noopPlugin: Plugin = () => () => {};

/**
 * Create the GCPM footnote plugin: the to-hast handlers and a no-op hast
 * transformer.
 * @param options - Mode and customizers for the body and duplicated calls.
 * @returns Handlers and transformer.
 */
export const createGcpmFootnotePlugin = (
  options: Partial<GcpmFootnoteOptions> = { mode: 'gcpm' },
): GcpmFootnotePlugin => {
  const body = options.body;
  const buildFootnote = createBuildFootnote(
    typeof body === 'function'
      ? body
      : typeof body === 'object'
        ? ((({ h }) =>
            (props, children) =>
              h('span', { ...props, ...body }, ...children)) as GcpmBodyFactory)
        : ((({ h }) =>
            (props, children) =>
              h(
                'span',
                { class: 'footnote', ...props },
                ...children,
              )) as GcpmBodyFactory),
  );
  const buildDuplicatedCall = createBuildDuplicatedCall(options.duplicatedCall);

  return {
    toHastHandlers: {
      footnoteDefinition: undefined,
      footnoteReference: createFootnoteReferenceHandler(
        buildFootnote,
        buildDuplicatedCall,
      ),
      footnote: createInlineFootnoteHandler(buildFootnote),
    },
    hastTransformer: noopPlugin,
  };
};
