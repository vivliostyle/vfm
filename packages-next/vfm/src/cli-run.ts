import fs from 'fs';
import readline from 'readline';
import { parseArgs } from 'util';
import * as v from 'valibot';
import {
  stringify,
  type StringifyMarkdownOptions,
  StringifyMarkdownOptionsSchema,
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
    --no-parse-figcaption-as-inline   Output figcaption as plain text instead of inline markdown (math, ruby, footnotes, etc.)
    --footnote                   Footnote output mode (pandoc, dpub, or gcpm)
    --table-cell                 How each table cell is emitted (align-attribute, align-class, or align-style)
    --rewrite-relative-href-extensions   Rewrite relative document href extensions to .html (repeatable, e.g. md)
    --help                       Show this help
    --version                    Show the version

  Examples
    $ vfm input.md
`;

/**
 * Options of the command line. An option that is not declared here is an
 * error, so that it cannot take the file name as its value.
 */
const optionsConfig = {
  style: { type: 'string', short: 's', multiple: true },
  partial: { type: 'boolean', short: 'p' },
  title: { type: 'string' },
  language: { type: 'string' },
  'hard-line-breaks': { type: 'boolean' },
  'disable-math': { type: 'boolean' },
  'math-renderer': { type: 'string' },
  'img-figcaption-order': { type: 'string' },
  'assign-id-to-figcaption': { type: 'boolean' },
  // The default. Declared so that the flag of the earlier versions is
  // accepted. The last of this and its `no-` form on the command line wins.
  'parse-figcaption-as-inline': { type: 'boolean' },
  'no-parse-figcaption-as-inline': { type: 'boolean' },
  footnote: { type: 'string' },
  'table-cell': { type: 'string' },
  'rewrite-relative-href-extensions': { type: 'string', multiple: true },
  help: { type: 'boolean' },
  version: { type: 'boolean' },
  // Removed options. They are accepted and ignored, and not in the help.
  'disable-format-html': { type: 'boolean' },
  'captionless-image-policy': { type: 'string' },
} as const;

/** Values that the options with a fixed set of values accept. */
const choices = {
  'math-renderer': ['mathjax', 'mathml'],
  'img-figcaption-order': ['img-figcaption', 'figcaption-img'],
  footnote: ['pandoc', 'dpub', 'gcpm'],
  'table-cell': ['align-attribute', 'align-class', 'align-style'],
} as const;

/** What the command line asks for. */
export type CliCommand =
  | { type: 'help' }
  | { type: 'version' }
  | {
      type: 'convert';
      /** File to convert. Stdin is read when it is not given. */
      filepath: string | undefined;
      options: StringifyMarkdownOptions;
    };

/** Streams that the CLI reads and writes. */
export type CliStreams = {
  stdin: NodeJS.ReadableStream;
  stdout: NodeJS.WritableStream;
};

/**
 * Parse the command line arguments.
 * @param args - Arguments without the executable and the script, as `process.argv.slice(2)`.
 * @returns What the command line asks for.
 * @throws On an unknown option, a missing or invalid option value, or more than one file name.
 */
export function parseCliArgs(args: string[]): CliCommand {
  const { values, positionals, tokens } = parseArgs({
    args,
    options: optionsConfig,
    allowPositionals: true,
    tokens: true,
  });
  if (values.help) {
    return { type: 'help' };
  }
  if (values.version) {
    return { type: 'version' };
  }

  if (positionals.length > 1) {
    throw new Error(
      `Too many arguments. Expected 1 file name but got ${positionals.length}.`,
    );
  }

  for (const [name, allowed] of Object.entries(choices)) {
    const value = values[name as keyof typeof choices];
    if (
      value !== undefined &&
      !(allowed as readonly string[]).includes(value)
    ) {
      throw new Error(
        `Option '--${name}' must be one of ${allowed.join(', ')}, but got '${value}'.`,
      );
    }
  }

  // `values` does not tell the order of `--parse-figcaption-as-inline` and
  // `--no-parse-figcaption-as-inline`, so the last one is taken from the tokens.
  const figcaptionOption = tokens.findLast(
    (token) =>
      token.kind === 'option' &&
      (token.name === 'parse-figcaption-as-inline' ||
        token.name === 'no-parse-figcaption-as-inline'),
  );

  // `parseArgs` types the options that have choices as plain `string`, so
  // `v.parse` is needed to narrow them to their literal unions.
  const options = v.parse(StringifyMarkdownOptionsSchema, {
    partial: values.partial,
    style: values.style,
    title: values.title,
    language: values.language,
    hardLineBreaks: values['hard-line-breaks'],
    math: !values['disable-math'],
    mathRenderer: values['math-renderer'],
    imgFigcaptionOrder: values['img-figcaption-order'],
    assignIdToFigcaption: values['assign-id-to-figcaption'],
    parseFigcaptionAsInline:
      figcaptionOption?.kind !== 'option' ||
      figcaptionOption.name === 'parse-figcaption-as-inline',
    footnote: values.footnote,
    table: values['table-cell'] ? { cell: values['table-cell'] } : undefined,
    rewriteRelativeHrefExtensions: values['rewrite-relative-href-extensions'],
  });

  return { type: 'convert', filepath: positionals[0], options };
}

/**
 * Read `description` and `version` of this package.
 * @returns The two fields of `package.json`.
 */
function readPackage(): { description: string; version: string } {
  return JSON.parse(
    fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
  );
}

/**
 * Run the CLI: convert the file given as the argument, or read stdin and
 * convert on a line `EOD` and at the end of the input.
 * @param args - Arguments without the executable and the script, as `process.argv.slice(2)`.
 * @param streams - Streams to read and write.
 * @returns Promise that is fulfilled when the conversion is done. It is rejected with the error of the command line, of reading the input or of the conversion.
 */
export async function run(args: string[], streams: CliStreams): Promise<void> {
  const { stdin, stdout } = streams;

  // Node.js reports a write to a pipe whose reader has exited, as `head` does
  // in `vfm input.md | head`, with an `EPIPE` error event, which is an
  // uncaught exception without a listener. Any other error stays one.
  stdout.on('error', (err) => {
    if (err instanceof Error && 'code' in err && err.code === 'EPIPE') {
      return;
    }
    throw err;
  });

  const command = parseCliArgs(args);
  if (command.type === 'help') {
    stdout.write(`\n  ${readPackage().description}\n${usage}\n`);
    return;
  }
  if (command.type === 'version') {
    stdout.write(`${readPackage().version}\n`);
    return;
  }

  const { filepath, options } = command;

  /**
   * Convert `markdown` with the CLI options and print the HTML.
   * @param markdown - Markdown source.
   */
  const compile = (markdown: string) => {
    stdout.write(`${stringify(markdown, options)}\n`);
  };

  if (filepath) {
    compile(fs.readFileSync(filepath, 'utf8'));
    return;
  }

  let buffer = '';
  const rl = readline.createInterface({ input: stdin, terminal: false });
  for await (const line of rl) {
    if (line === 'EOD') {
      compile(buffer);
      buffer = '';
    } else {
      buffer += line + '\n';
    }
  }
  compile(buffer);
}
