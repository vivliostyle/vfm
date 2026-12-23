// MIT (c) Titus Wormer <https://wooorm.com>
// Ported from `micromark-core-commonmark`:
// https://github.com/micromark/micromark/blob/c890f37cd9c00fd934b08ba203fb5af4df51a58e/packages/micromark-core-commonmark/dev/lib/code-fenced.js
// https://github.com/micromark/micromark/blob/c890f37cd9c00fd934b08ba203fb5af4df51a58e/packages/micromark-core-commonmark/dev/lib/partial-non-lazy-continuation.js

import { factorySpace } from 'micromark-factory-space';
import { markdownLineEnding, markdownSpace } from 'micromark-util-character';
import { codes, constants, types } from 'micromark-util-symbol';
import type {
  Code,
  Construct,
  Extension,
  State,
  TokenType,
} from 'micromark-util-types';

declare module 'micromark-util-types' {
  interface TokenTypeMap {
    codeFencedFenceTitleMarker: 'codeFencedFenceTitleMarker';
    codeFencedFenceTitle: 'codeFencedFenceTitle';
  }
}

const nonLazyContinuation: Construct = {
  partial: true,
  tokenize(effects, ok, nok) {
    const after: State = (code) =>
      this.parser.lazy[this.now().line] ? nok(code) : ok(code);

    const start: State = (code) => {
      if (code === codes.eof) return nok(code);
      effects.enter(types.lineEnding);
      effects.consume(code);
      effects.exit(types.lineEnding);
      return after;
    };

    return start;
  },
};

const codeFencedWithTitle: Construct = {
  concrete: true,
  name: 'codeFencedWithTitle',
  tokenize(effects, ok, nok) {
    let initialPrefix = 0;
    let sizeOpen = 0;
    let marker: NonNullable<Code>;
    let afterLanguage: TokenType;

    const closeStart: Construct = {
      partial: true,
      tokenize: (effects, ok, nok) => {
        let size = 0;

        const sequenceCloseAfter: State = (code) => {
          if (code === codes.eof || markdownLineEnding(code)) {
            effects.exit(types.codeFencedFence);
            return ok(code);
          }
          return nok(code);
        };

        const sequenceClose: State = (code) => {
          if (code === marker) {
            size++;
            effects.consume(code);
            return sequenceClose;
          }
          if (size < sizeOpen) return nok(code);
          effects.exit(types.codeFencedFenceSequence);
          return markdownSpace(code)
            ? factorySpace(effects, sequenceCloseAfter, types.whitespace)(code)
            : sequenceCloseAfter(code);
        };

        const beforeSequenceClose: State = (code) => {
          if (code !== marker) return nok(code);
          effects.enter(types.codeFencedFenceSequence);
          return sequenceClose(code);
        };

        const start: State = (code) => {
          effects.enter(types.codeFencedFence);
          return markdownSpace(code)
            ? factorySpace(
                effects,
                beforeSequenceClose,
                types.linePrefix,
                this.parser.constructs.disable.null?.includes('codeIndented')
                  ? undefined
                  : constants.tabSize,
              )(code)
            : beforeSequenceClose(code);
        };

        const startBefore: State = (code) => {
          effects.enter(types.lineEnding);
          effects.consume(code);
          effects.exit(types.lineEnding);
          return start;
        };

        return startBefore;
      },
    };

    const after: State = (code) => {
      effects.exit(types.codeFenced);
      return ok(code);
    };

    const contentChunk: State = (code) => {
      if (code === codes.eof || markdownLineEnding(code)) {
        effects.exit(types.codeFlowValue);
        return beforeContentChunk(code);
      }
      effects.consume(code);
      return contentChunk;
    };

    const beforeContentChunk: State = (code) => {
      if (code === codes.eof || markdownLineEnding(code)) {
        return effects.check(nonLazyContinuation, atNonLazyBreak, after)(code);
      }
      effects.enter(types.codeFlowValue);
      return contentChunk(code);
    };

    const contentStart: State = (code) =>
      initialPrefix > 0 && markdownSpace(code)
        ? factorySpace(
            effects,
            beforeContentChunk,
            types.linePrefix,
            initialPrefix + 1,
          )(code)
        : beforeContentChunk(code);

    const contentBefore: State = (code) => {
      effects.enter(types.lineEnding);
      effects.consume(code);
      effects.exit(types.lineEnding);
      return contentStart;
    };

    const atNonLazyBreak: State = (code) =>
      effects.attempt(closeStart, after, contentBefore)(code);

    const openEnd: State = (code) => {
      effects.exit(types.codeFencedFence);
      return this.interrupt
        ? ok(code)
        : effects.check(nonLazyContinuation, atNonLazyBreak, after)(code);
    };

    const isFenceMarkerInBacktickFence = (code: Code): boolean =>
      code === codes.graveAccent && code === marker;

    const afterLanguageContent: State = (code) => {
      if (code === codes.eof || markdownLineEnding(code)) {
        effects.exit(types.chunkText);
        effects.exit(afterLanguage);
        return openEnd(code);
      }
      if (isFenceMarkerInBacktickFence(code)) return nok(code);
      effects.consume(code);
      return afterLanguageContent;
    };

    const afterLanguageStart: State = (code) => {
      if (code === codes.eof || markdownLineEnding(code)) return openEnd(code);
      effects.enter(afterLanguage);
      effects.enter(types.chunkText, {
        contentType: constants.contentTypeText,
      });
      return afterLanguageContent(code);
    };

    const afterLanguageBefore: State = (code) =>
      markdownSpace(code)
        ? factorySpace(effects, afterLanguageStart, types.whitespace)(code)
        : afterLanguageStart(code);

    const language: State = (code) => {
      if (
        code === codes.eof ||
        markdownLineEnding(code) ||
        markdownSpace(code) ||
        code === codes.colon
      ) {
        effects.exit(types.chunkString);
        effects.exit(types.codeFencedFenceInfo);
        if (code !== codes.colon) {
          afterLanguage = types.codeFencedFenceMeta;
          return afterLanguageBefore(code);
        }
        effects.enter('codeFencedFenceTitleMarker');
        effects.consume(code);
        effects.exit('codeFencedFenceTitleMarker');
        afterLanguage = 'codeFencedFenceTitle';
        return afterLanguageBefore;
      }
      if (isFenceMarkerInBacktickFence(code)) return nok(code);
      effects.consume(code);
      return language;
    };

    const languageStart: State = (code) => {
      if (code === codes.eof || markdownLineEnding(code)) return openEnd(code);
      if (isFenceMarkerInBacktickFence(code)) return nok(code);
      effects.enter(types.codeFencedFenceInfo);
      effects.enter(types.chunkString, {
        contentType: constants.contentTypeString,
      });
      effects.consume(code);
      return language;
    };

    const sequenceOpen: State = (code) => {
      if (code === marker) {
        sizeOpen++;
        effects.consume(code);
        return sequenceOpen;
      }
      if (sizeOpen < constants.codeFencedSequenceSizeMin) return nok(code);
      effects.exit(types.codeFencedFenceSequence);
      return markdownSpace(code)
        ? factorySpace(effects, languageStart, types.whitespace)(code)
        : languageStart(code);
    };

    const start: State = (code) => {
      const tail = this.events[this.events.length - 1];
      initialPrefix =
        tail && tail[1].type === types.linePrefix
          ? tail[2].sliceSerialize(tail[1], true).length
          : 0;
      marker = code as NonNullable<Code>;
      effects.enter(types.codeFenced);
      effects.enter(types.codeFencedFence);
      effects.enter(types.codeFencedFenceSequence);
      return sequenceOpen(code);
    };

    return start;
  },
};

/**
 * Create the micromark extension for fenced code whose info string is
 * `language:title {attributes}` or `language meta {attributes}`.
 *
 * The language ends at the first `:` after its first character, or at
 * whitespace. What follows `:` is `codeFencedFenceTitle`, and what follows
 * whitespace is `codeFencedFenceMeta`. Both run to the end of the line and are
 * tokenized as text, like the content of a heading, so an attribute list in
 * them is an inline attribute list.
 * @returns Extension to register on a remark processor
 *   (`micromarkExtensions`).
 */
export const codeSyntax = (): Extension => ({
  flow: {
    [codes.graveAccent]: codeFencedWithTitle,
    [codes.tilde]: codeFencedWithTitle,
  },
  disable: { null: ['codeFenced'] },
});
