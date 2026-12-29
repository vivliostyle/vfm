/**
 * Pandoc endnote plugin.
 *
 * Outputs footnotes matching Pandoc 3.15. The `footnoteReference` and
 * `footnote` handlers emit in-text references (`<a class="footnote-ref"
 * role="doc-noteref">`) and collect note bodies; the `root` handler appends
 * `<section id="footnotes" role="doc-endnotes">` listing those notes in order
 * of first reference. Both the references and the endnote section match
 * Pandoc's element structure, attribute order, and line breaks.
 *
 *   $ pandoc --version | head -n 1
 *   pandoc 3.15
 *   $ printf 'Text[^1].\n\n[^1]: Footnote.' | pandoc -f markdown -t html
 *   <p>Text<a href="#fn1" class="footnote-ref" id="fnref1"
 *   role="doc-noteref"><sup>1</sup></a>.</p>
 *   <section id="footnotes" class="footnotes footnotes-end-of-document"
 *   role="doc-endnotes">
 *   <hr />
 *   <ol>
 *   <li id="fn1"><p>Footnote.<a href="#fnref1" class="footnote-back"
 *   role="doc-backlink">↩︎</a></p></li>
 *   </ol>
 *   </section>
 *
 * Unlike Pandoc, multiple references to the same definition share a single
 * note: each reference uses that note's number, and the note includes a
 * backlink to each reference (https://github.com/vivliostyle/vfm/issues/197).
 * Pandoc 3.15 emits a separately numbered note with a duplicated body for
 * each reference because its AST does not retain footnote definition labels.
 * Footnote sharing is under discussion in Pandoc, and its HTML format is
 * still undecided (https://github.com/jgm/pandoc/issues/1603).
 *
 * Nested footnotes are emitted as separate footnotes with their own numbers.
 * Pandoc 3.15 leaves footnote references inside definitions as plain text,
 * and for a footnote nested inside an inline footnote it emits a reference
 * that links to the outer note and omits the nested body.
 *
 * Until `mdast-util-to-hast` 10 the plugin rewrote the default endnote
 * footer instead. Version 13 changed every selected part of that footer
 * (`<section data-footnotes>`, `user-content-` ids, `<p>` wrapping), so the
 * structure is now produced directly and no longer depends on the upstream
 * markup.
 */

import type * as hast from 'hast';
import { h } from 'hastscript';
import type * as mdast from 'mdast';
import { defaultHandlers, type Handler, type State } from 'mdast-util-to-hast';
import * as v from 'valibot';

/** A collected endnote. */
type Note = {
  /** 1-based note number, assigned in order of first reference. */
  refIndex: number;
  /** Note body content, before backlinks are appended. */
  body: hast.ElementContent[];
  /** Number of in-text references to this note. */
  calls: number;
};

/** Notes collected while converting a document. */
type Collected = {
  /** Notes in order of first reference. */
  notes: Note[];
  /** Lookup map from definition key (`identifier.toUpperCase()`) to its note. */
  byDefinition: Map<string, Note>;
};

/**
 * Fresh collection state for one document.
 * @returns Empty state.
 */
const createCollected = (): Collected => ({
  notes: [],
  byDefinition: new Map(),
});

/**
 * Build the `id` for a footnote reference. The first reference to a note gets
 * `fnref1`, and subsequent references to the same note get `fnref1-1`,
 * `fnref1-2`, ...
 * @param refIndex - 1-based note number.
 * @param call - 1-based occurrence index of this reference to the note.
 * @returns Reference element `id`.
 */
const callId = (refIndex: number, call: number): string =>
  call === 1 ? `fnref${refIndex}` : `fnref${refIndex}-${call - 1}`;

/**
 * Build an in-text footnote reference (`<a class="footnote-ref"
 * role="doc-noteref">`).
 * @param refIndex - 1-based note number.
 * @param call - 1-based occurrence index of this reference to the note.
 * @returns Footnote reference element.
 */
const buildCall = (refIndex: number, call: number): hast.Element =>
  h(
    'a',
    {
      href: `#fn${refIndex}`,
      className: ['footnote-ref'],
      id: callId(refIndex, call),
      role: 'doc-noteref',
    },
    [h('sup', {}, String(refIndex))],
  );

/**
 * Build a backlink from a note to one of its references. Its text is U+21A9
 * followed by variation selector U+FE0E, matching Pandoc since 2.7.3: iOS
 * renders bare U+21A9 as a color emoji regardless of the page font, and the
 * selector requests text presentation.
 *
 * - Why Pandoc added it: https://github.com/jgm/pandoc/issues/5469
 * - Kindle showed a missing glyph next to the arrow, but Pandoc kept the
 *   selector: https://github.com/jgm/pandoc/issues/8213
 * - VoiceOver reads the selector aloud:
 *   https://github.com/jgm/pandoc/issues/11965
 * @param refIndex - 1-based note number.
 * @param call - 1-based occurrence index of the reference this backlink
 *   points to.
 * @returns Backlink element.
 */
const buildBacklink = (refIndex: number, call: number): hast.Element =>
  h(
    'a',
    {
      href: `#${callId(refIndex, call)}`,
      className: ['footnote-back'],
      role: 'doc-backlink',
    },
    '\u21A9\uFE0E',
  );

/**
 * Append backlinks to a note body: inside the last block when it is a `<p>`,
 * or on a new line after the last block otherwise. Leaves empty bodies
 * unchanged.
 * @param body - Note body.
 * @param backlinks - Backlink elements for the note's references.
 * @returns Note body with backlinks appended.
 */
const withBacklinks = (
  body: hast.ElementContent[],
  backlinks: hast.Element[],
): hast.ElementContent[] => {
  const lastBlock = body.findLast(
    (node) => node.type !== 'text' || node.value.trim() !== '',
  );
  if (!lastBlock) {
    return body;
  }
  if (lastBlock.type === 'element' && lastBlock.tagName === 'p') {
    lastBlock.children.push(...backlinks);
    return body;
  }
  return [...body, { type: 'text', value: '\n' }, ...backlinks];
};

/**
 * Register a new note on its first reference. The note is assigned its number
 * before its body is converted so any nested note receives a higher number.
 * @param collected - Collection state shared with the `root` handler.
 * @param key - Definition key used to reuse this note on later references, or
 *   `undefined` for inline footnotes.
 * @param body - Callback that converts the note body to hast nodes.
 * @returns Footnote reference element.
 */
const collectNote = (
  collected: Collected,
  key: string | undefined,
  body: () => hast.ElementContent[],
): hast.Element => {
  const note: Note = {
    refIndex: collected.notes.length + 1,
    body: [],
    calls: 1,
  };
  collected.notes.push(note);
  if (key !== undefined) {
    collected.byDefinition.set(key, note);
  }
  note.body = body();
  return buildCall(note.refIndex, 1);
};

/**
 * Record another reference to an existing note and return its reference
 * element.
 * @param note - Existing note to reference again.
 * @returns Footnote reference element.
 */
const callAgain = (note: Note): hast.Element => {
  note.calls++;
  return buildCall(note.refIndex, note.calls);
};

/**
 * Create the `footnoteReference` handler. The first reference to a definition
 * registers a note from the definition's blocks; subsequent references reuse
 * that note.
 * @param collected - Collection state shared with the `root` handler.
 * @returns Handler.
 */
const createFootnoteReferenceHandler =
  (collected: Collected): Handler =>
  (state, node) => {
    const key = String(node.identifier).toUpperCase();
    const def = state.footnoteById.get(key);
    if (!def) {
      return undefined;
    }
    const shared = collected.byDefinition.get(key);
    const call = shared
      ? callAgain(shared)
      : collectNote(collected, key, () => state.wrap(state.all(def), false));
    state.patch(node, call);
    return call;
  };

/**
 * Create the `footnote` handler for inline footnotes (`^[...]`, from the VFM
 * inline-footnote extension): register a single-paragraph note and return its
 * reference element.
 * @param collected - Collection state shared with the `root` handler.
 * @returns Handler.
 */
const createInlineFootnoteHandler =
  (collected: Collected): Handler =>
  (state, node) => {
    const call = collectNote(collected, undefined, () => [
      h('p', {}, state.all(node)),
    ]);
    state.patch(node, call);
    return call;
  };

/**
 * Create the `root` handler: convert the document, append the endnote section
 * and reset the collected state so a shared processor instance starts each
 * document from a clean slate.
 * @param collected - Collection state shared with the note handlers.
 * @returns Handler.
 */
const createRootHandler = (collected: Collected): Handler =>
  // The `Handler` type of mdast-util-to-hast returns element content, even
  // though `defaultHandlers.root` returns a hast root.
  ((state: State, node: mdast.Root) => {
    const root = defaultHandlers.root(state, node);
    if (collected.notes.length > 0) {
      const items = collected.notes.map((note) =>
        h(
          'li',
          { id: `fn${note.refIndex}` },
          withBacklinks(
            note.body,
            Array.from({ length: note.calls }, (_, i) =>
              buildBacklink(note.refIndex, i + 1),
            ),
          ),
        ),
      );
      root.children.push(
        { type: 'text', value: '\n' },
        h(
          'section',
          {
            id: 'footnotes',
            className: ['footnotes', 'footnotes-end-of-document'],
            role: 'doc-endnotes',
          },
          [
            '\n',
            h('hr'),
            '\n',
            h('ol', {}, ['\n', ...items.flatMap((item) => [item, '\n'])]),
            '\n',
          ],
        ),
      );
    }
    collected.notes.length = 0;
    collected.byDefinition.clear();
    return root;
  }) as unknown as Handler;

/**
 * Schema for Pandoc footnote options. Pandoc has no per-mode customizers,
 * so the schema only carries the discriminator. Exported for symmetry with
 * the DPUB and GCPM schemas, allowing VFM to compose a `v.variant('mode', ...)`
 * over all three modes uniformly.
 */
export const PandocFootnoteOptionsSchema = v.object({
  mode: v.literal('pandoc'),
});

export type PandocFootnoteOptions = v.InferInput<
  typeof PandocFootnoteOptionsSchema
>;

/**
 * Handlers returned by `createPandocFootnotePlugin`. `footnoteDefinition`
 * stays `undefined` so the default handler keeps dropping definitions from
 * the flow; the bodies are emitted by the `root` handler instead.
 */
export type PandocFootnotePlugin = {
  toHastHandlers: {
    root: Handler;
    footnoteDefinition: undefined;
    footnoteReference: Handler;
    footnote: Handler;
  };
};

/**
 * Create the Pandoc endnote plugin: mdast-to-hast handlers that emit footnote
 * references, collect notes and append the endnote section to the root.
 * @returns Handlers.
 */
export const createPandocFootnotePlugin = (): PandocFootnotePlugin => {
  const collected = createCollected();
  return {
    toHastHandlers: {
      root: createRootHandler(collected),
      footnoteDefinition: undefined,
      footnoteReference: createFootnoteReferenceHandler(collected),
      footnote: createInlineFootnoteHandler(collected),
    },
  };
};
