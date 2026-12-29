import assert from 'node:assert/strict';
import { inspectNoColor as unistInspectNoColor } from 'unist-util-inspect';
import { type StringifyMarkdownOptions, VFM } from '../src/index.ts';

/**
 * Utility for testing MDAST and HTML strings generated from Markdown.
 * @param input - Markdown string.
 * @param expectedMdast - Expected MDAST string.
 * @param expectedHtml - Expected HTML string.
 * @param options - Option for convert Markdown to VFM (HTML).
 */
export const buildProcessorTestingCode =
  (
    input: string,
    expectedMdast: string,
    expectedHtml: string,
    { partial = true, ...rest }: StringifyMarkdownOptions = {},
  ) =>
  (): any => {
    const vfm = VFM({ partial, ...rest }).freeze();
    const R = / \(.+?\)$/gm; // Remove position information
    // Remove data field from MDAST comparison.
    // The data field is not part of the MDAST structure itself, but is used for
    // coordination with subsequent processing (e.g., hProperties for HAST conversion).
    // Therefore, validating the final HTML output is sufficient to confirm that the data
    // was applied correctly.
    const D = /\n[ │]+data: .+/gm;
    assert.strictEqual(
      unistInspectNoColor(vfm.parse(input)).replace(R, '').replace(D, ''),
      expectedMdast.trim().replace(D, ''),
    );
    assert.strictEqual(String(vfm.processSync(input)), expectedHtml);
  };

/**
 * Utility for testing only the HTML string generated from Markdown, for cases
 * where the intermediate MDAST is uninteresting or the input spans a whole
 * document. Mirrors the option defaults of {@link buildProcessorTestingCode}.
 * @param input - Markdown string.
 * @param expectedHtml - Expected HTML string.
 * @param options - Option for convert Markdown to VFM (HTML).
 */
export const buildHtmlTestingCode =
  (
    input: string,
    expectedHtml: string,
    { partial = true, ...rest }: StringifyMarkdownOptions = {},
  ) =>
  (): void => {
    assert.strictEqual(
      String(VFM({ partial, ...rest }).processSync(input)),
      expectedHtml,
    );
  };
