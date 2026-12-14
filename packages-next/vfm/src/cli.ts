#!/usr/bin/env node

import fs from 'fs';
import meow from 'meow';
import readline from 'readline';
import * as v from 'valibot';
import { stringify, StringifyMarkdownOptionsSchema } from './index.js';

const cli = meow(
  `
    Usage
      $ vfm <filename>
      $ echo <string> | vfm

    Options
      --style, -s                  Custom stylesheet path/URL
      --partial, -p                Output markdown fragments
      --title                      Document title (ignored in partial mode)
      --language                   Document language (ignored in partial mode)
      --hard-line-breaks           Add <br> at the position of hard line breaks, without needing spaces
      --disable-math               Disable math syntax
      --math-renderer              Math renderer (mathjax or mathml)
      --img-figcaption-order       Order of img and figcaption elements in figure (img-figcaption or figcaption-img)
      --assign-id-to-figcaption    Assign ID to figcaption instead of img/code
      --captionless-image-policy   How to render an empty-alt image (paragraph, figure, or figure-with-figcaption)
      --parse-figcaption-as-inline Re-parse figcaption text as inline markdown (math, ruby, footnotes, etc.)
      --footnote                   Footnote output mode (pandoc, dpub, or gcpm)
      --table-cell                 How each table cell is emitted (align-attribute, align-class, or align-style)
      --rewrite-relative-href-extensions   Rewrite relative document href extensions to .html (repeatable, e.g. md)

    Examples
      $ vfm input.md
`,
  {
    importMeta: import.meta,
    flags: {
      style: {
        type: 'string',
        shortFlag: 's',
        isMultiple: true,
      },
      partial: {
        type: 'boolean',
        shortFlag: 'p',
      },
      title: {
        type: 'string',
      },
      language: {
        type: 'string',
      },
      hardLineBreaks: {
        type: 'boolean',
      },
      // Removed with the HTML formatting and not forwarded to `stringify`.
      // It stays declared as a boolean so that the parser does not take the
      // next argument as its value: `vfm --disable-format-html input.md`
      // would otherwise lose the file name and read stdin.
      disableFormatHtml: {
        type: 'boolean',
      },
      disableMath: {
        type: 'boolean',
      },
      mathRenderer: {
        type: 'string',
        choices: ['mathjax', 'mathml'],
      },
      imgFigcaptionOrder: {
        type: 'string',
        choices: ['img-figcaption', 'figcaption-img'],
      },
      assignIdToFigcaption: {
        type: 'boolean',
      },
      captionlessImagePolicy: {
        type: 'string',
        choices: ['paragraph', 'figure', 'figure-with-figcaption'],
      },
      parseFigcaptionAsInline: {
        type: 'boolean',
      },
      footnote: {
        type: 'string',
        choices: ['pandoc', 'dpub', 'gcpm'],
      },
      tableCell: {
        type: 'string',
        choices: ['align-attribute', 'align-class', 'align-style'],
      },
      rewriteRelativeHrefExtensions: {
        type: 'string',
        isMultiple: true,
      },
    },
  },
);

/**
 * Convert `input` with the CLI flags and print the HTML.
 * @param input - Markdown source.
 */
function compile(input: string) {
  // meow keeps `mathRenderer`, `imgFigcaptionOrder`, `captionlessImagePolicy`,
  // `footnote`, and `tableCell` typed as plain `string`, so `v.parse` is needed
  // to narrow them to their literal unions.
  const options = v.parse(StringifyMarkdownOptionsSchema, {
    partial: cli.flags.partial,
    style: cli.flags.style,
    title: cli.flags.title,
    language: cli.flags.language,
    hardLineBreaks: cli.flags.hardLineBreaks,
    math: cli.flags.disableMath === undefined ? true : !cli.flags.disableMath,
    mathRenderer: cli.flags.mathRenderer,
    imgFigcaptionOrder: cli.flags.imgFigcaptionOrder,
    assignIdToFigcaption: cli.flags.assignIdToFigcaption,
    captionlessImagePolicy: cli.flags.captionlessImagePolicy,
    parseFigcaptionAsInline: cli.flags.parseFigcaptionAsInline,
    footnote: cli.flags.footnote,
    table: cli.flags.tableCell ? { cell: cli.flags.tableCell } : undefined,
    rewriteRelativeHrefExtensions: cli.flags.rewriteRelativeHrefExtensions,
  });
  // eslint-disable-next-line no-console
  console.log(stringify(input, options));
}

type Cli = typeof cli;

/**
 * Entry point: convert the file given as the first argument, or read stdin
 * and convert on a line `EOD` or when the input pauses.
 * @param cli - Parsed command line.
 */
function main(cli: Cli) {
  try {
    const filepath = cli.input[0];

    if (filepath) {
      return compile(fs.readFileSync(filepath).toString());
    }

    let buffer = '';
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: false,
    });

    rl.on('pause', () => {
      compile(buffer);
      buffer = '';
    });

    rl.on('line', (line) => {
      if (line === 'EOD') {
        compile(buffer);
        buffer = '';
        return;
      }
      buffer += line + '\n';
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.log(err);
  }
}

main(cli);
