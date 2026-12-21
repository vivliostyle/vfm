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

/** Error in how the command line was written, reported without a stack trace. */
export class CliUsageError extends Error {}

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
  stderr: NodeJS.WritableStream;
};

/**
 * Tell whether `err` is an error that `parseArgs` throws for the arguments.
 * @param err - Caught value.
 * @returns `true` for an `ERR_PARSE_ARGS_*` error.
 */
function isParseArgsError(err: unknown): err is Error {
  return (
    err instanceof Error &&
    'code' in err &&
    typeof err.code === 'string' &&
    err.code.startsWith('ERR_PARSE_ARGS_')
  );
}

/**
 * Parse the command line arguments.
 * @param args - Arguments without the executable and the script, as `process.argv.slice(2)`.
 * @returns What the command line asks for.
 * @throws {CliUsageError} On an unknown option, a missing or invalid option value, or more than one file name.
 */
export function parseCliArgs(args: string[]): CliCommand {
  let parsed;
  try {
    parsed = parseArgs({
      args,
      options: optionsConfig,
      allowPositionals: true,
      tokens: true,
    });
  } catch (err) {
    if (isParseArgsError(err)) {
      // Node.js appends how to pass a positional argument that starts with
      // `-` to the unknown option error. Only the first sentence is kept.
      const message = err.message.replace(
        /\. To specify a positional.*$/s,
        '.',
      );
      throw new CliUsageError(message, { cause: err });
    }
    throw err;
  }

  const { values, positionals, tokens } = parsed;
  if (values.help) {
    return { type: 'help' };
  }
  if (values.version) {
    return { type: 'version' };
  }

  if (positionals.length > 1) {
    throw new CliUsageError(
      `Too many arguments. Expected 1 file name but got ${positionals.length}.`,
    );
  }

  for (const [name, allowed] of Object.entries(choices)) {
    const value = values[name as keyof typeof choices];
    if (
      value !== undefined &&
      !(allowed as readonly string[]).includes(value)
    ) {
      throw new CliUsageError(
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
 * Format a caught value as the one line that the CLI prints for an error.
 * @param err - Caught value.
 * @returns First line of the error message, after `error: `.
 */
function formatError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  return `error: ${message.split('\n', 1)[0]}\n`;
}

/**
 * Run the CLI: convert the file given as the argument, or read stdin and
 * convert on a line `EOD` or when the input pauses.
 * @param args - Arguments without the executable and the script, as `process.argv.slice(2)`.
 * @param streams - Streams to read and write.
 * @returns Exit code: `0`, or `1` when the command line or a conversion had an error. With stdin, it is settled when the input ends.
 */
export async function run(
  args: string[],
  streams: CliStreams,
): Promise<number> {
  const { stdin, stdout, stderr } = streams;

  // Node.js reports a write to a pipe whose reader has exited, as `head` does
  // in `vfm input.md | head`, with an `EPIPE` error event, which is an
  // uncaught exception without a listener. Any other error stays one.
  stdout.on('error', (err) => {
    if (err instanceof Error && 'code' in err && err.code === 'EPIPE') {
      return;
    }
    throw err;
  });

  let command;
  try {
    command = parseCliArgs(args);
  } catch (err) {
    if (err instanceof CliUsageError) {
      stderr.write(formatError(err));
      return 1;
    }
    throw err;
  }

  if (command.type === 'help') {
    stdout.write(`\n  ${readPackage().description}\n${usage}\n`);
    return 0;
  }
  if (command.type === 'version') {
    stdout.write(`${readPackage().version}\n`);
    return 0;
  }

  const { filepath, options } = command;
  let exitCode = 0;

  /**
   * Convert the Markdown that `read` returns with the CLI options and print
   * the HTML. An error of reading or converting, such as a file that does
   * not exist or a malformed YAML frontmatter, is printed and sets the exit
   * code to `1`.
   * @param read - Function that returns the Markdown source.
   */
  const compile = (read: () => string) => {
    try {
      stdout.write(`${stringify(read(), options)}\n`);
    } catch (err) {
      stderr.write(formatError(err));
      exitCode = 1;
    }
  };

  if (filepath) {
    compile(() => fs.readFileSync(filepath, 'utf8'));
    return exitCode;
  }

  let buffer = '';
  const rl = readline.createInterface({ input: stdin, terminal: false });

  /**
   * Convert the lines read so far and start over with an empty buffer.
   */
  const flush = () => {
    const input = buffer;
    buffer = '';
    compile(() => input);
  };

  rl.on('pause', flush);

  rl.on('line', (line) => {
    if (line === 'EOD') {
      flush();
      return;
    }
    buffer += line + '\n';
  });

  return new Promise((resolve) => {
    rl.on('close', () => resolve(exitCode));
  });
}
