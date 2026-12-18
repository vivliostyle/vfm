#!/usr/bin/env node

import fs from 'fs';
import readline from 'readline';
import { parseArgs } from 'util';
import * as v from 'valibot';
import {
  FootnoteModeSchema,
  ImgFigcaptionOrderSchema,
  MathRendererSchema,
  stringify,
  type StringifyMarkdownOptions,
  TableCellPresetSchema,
} from './index.js';

const usage = `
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
    --parse-figcaption-as-inline Re-parse figcaption text as inline markdown (math, ruby, footnotes, etc.)
    --footnote                   Footnote output mode (pandoc, dpub, or gcpm)
    --table-cell                 How each table cell is emitted (align-attribute, align-class, or align-style)
    --rewrite-relative-href-extensions   Rewrite relative document href extensions to .html (repeatable, e.g. md)

  Examples
    $ vfm input.md
`;

const removedOptionsAcceptedAndIgnored = {
  'disable-format-html': { type: 'boolean' },
  'captionless-image-policy': { type: 'string' },
} as const;

/**
 * Print a command line error to stderr and exit with status 1.
 * @param message - Description of the error.
 */
function exitWithUsageError(message: string): never {
  // eslint-disable-next-line no-console
  console.error(`error: ${message}`);
  process.exit(1);
}

/**
 * Parse `process.argv`, exiting with an error on an unknown option or a
 * missing option value.
 * @returns Option values and positional arguments.
 */
function parseCommandLine() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        style: { type: 'string', short: 's', multiple: true },
        partial: { type: 'boolean', short: 'p' },
        title: { type: 'string' },
        language: { type: 'string' },
        'hard-line-breaks': { type: 'boolean' },
        'disable-math': { type: 'boolean' },
        'math-renderer': { type: 'string' },
        'img-figcaption-order': { type: 'string' },
        'assign-id-to-figcaption': { type: 'boolean' },
        'parse-figcaption-as-inline': { type: 'boolean' },
        footnote: { type: 'string' },
        'table-cell': { type: 'string' },
        'rewrite-relative-href-extensions': { type: 'string', multiple: true },
        help: { type: 'boolean' },
        version: { type: 'boolean' },
        ...removedOptionsAcceptedAndIgnored,
      },
    });
  } catch (err) {
    return exitWithUsageError(err instanceof Error ? err.message : String(err));
  }
}

/**
 * Narrow the value of an option to one of the choices of `schema`, exiting
 * with an error on any other value.
 * @param option - Option name as written on the command line.
 * @param schema - Schema of the accepted choices.
 * @param value - Value given on the command line.
 * @returns The value as one of the choices, or `undefined` when not given.
 */
function parseChoice<TSchema extends v.GenericSchema<string>>(
  option: string,
  schema: TSchema,
  value: string | undefined,
): v.InferOutput<TSchema> | undefined {
  if (value === undefined) {
    return undefined;
  }
  const result = v.safeParse(schema, value);
  if (!result.success) {
    return exitWithUsageError(
      `option '${option}': ${result.issues[0].message}`,
    );
  }
  return result.output;
}

const { values: flags, positionals } = parseCommandLine();

if (flags.help || flags.version) {
  const pkg = JSON.parse(
    fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
  );
  // eslint-disable-next-line no-console
  console.log(flags.help ? `\n  ${pkg.description}\n${usage}` : pkg.version);
  process.exit(0);
}

if (positionals.length > 1) {
  exitWithUsageError(
    `too many arguments. Expected 1 file name but got ${positionals.length}.`,
  );
}

const tableCell = parseChoice(
  '--table-cell',
  TableCellPresetSchema,
  flags['table-cell'],
);

const options: StringifyMarkdownOptions = {
  partial: flags.partial,
  style: flags.style,
  title: flags.title,
  language: flags.language,
  hardLineBreaks: flags['hard-line-breaks'],
  math: !flags['disable-math'],
  mathRenderer: parseChoice(
    '--math-renderer',
    MathRendererSchema,
    flags['math-renderer'],
  ),
  imgFigcaptionOrder: parseChoice(
    '--img-figcaption-order',
    ImgFigcaptionOrderSchema,
    flags['img-figcaption-order'],
  ),
  assignIdToFigcaption: flags['assign-id-to-figcaption'],
  parseFigcaptionAsInline: flags['parse-figcaption-as-inline'],
  footnote: parseChoice('--footnote', FootnoteModeSchema, flags.footnote),
  table: tableCell ? { cell: tableCell } : undefined,
  rewriteRelativeHrefExtensions: flags['rewrite-relative-href-extensions'],
};

/**
 * Convert `input` with the CLI flags and print the HTML.
 * @param input - Markdown source.
 */
function compile(input: string) {
  // eslint-disable-next-line no-console
  console.log(stringify(input, options));
}

/**
 * Entry point: convert the file given as the first argument, or read stdin
 * and convert on a line `EOD` or when the input pauses.
 * @param filepath - File to convert. Stdin is read when it is not given.
 */
function main(filepath: string | undefined) {
  try {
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

main(positionals[0]);
