import fs from 'fs';
import os from 'os';
import path from 'path';
import { PassThrough, Writable } from 'stream';
import { text } from 'stream/consumers';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { CliUsageError, parseCliArgs, run } from '../src/cli-run.js';

let dir: string;
let file: string;

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vfm-cli-'));
  file = path.join(dir, 'input.md');
  fs.writeFileSync(file, '*text*\n');
});

afterAll(() => {
  fs.rmSync(dir, { recursive: true });
});

/**
 * Run the CLI with in-memory streams and wait until it settles.
 * @param args - Command line arguments.
 * @param input - Text given to stdin. Stdin is closed without it.
 * @returns Exit code and the text written to stdout and stderr.
 */
async function runCli(args: string[], input?: string) {
  const stdin = new PassThrough();
  const stdout = new PassThrough();
  const stderr = new PassThrough();
  const running = run(args, { stdin, stdout, stderr });
  stdin.end(input);
  const code = await running;
  stdout.end();
  stderr.end();
  return { code, stdout: await text(stdout), stderr: await text(stderr) };
}

/**
 * Parse the arguments of a conversion and return its options.
 * @param args - Command line arguments.
 * @returns File name and options given to `stringify`.
 */
function parseConvert(args: string[]) {
  const command = parseCliArgs(args);
  if (command.type !== 'convert') {
    throw new Error(`Unexpected command: ${command.type}`);
  }
  return command;
}

test('file', async () => {
  const received = await runCli([file, '--partial']);
  expect(received).toEqual({
    code: 0,
    stdout: '<p><em>text</em></p>\n',
    stderr: '',
  });
});

test('stdout whose reader has exited', async () => {
  const stdout = new Writable({
    write(chunk, encoding, callback) {
      callback(Object.assign(new Error('write EPIPE'), { code: 'EPIPE' }));
    },
  });
  const closed = new Promise((resolve) => stdout.on('close', resolve));
  const stderr = new PassThrough();
  const code = await run([file], { stdin: new PassThrough(), stdout, stderr });
  await closed;
  stderr.end();
  expect(code).toBe(0);
  expect(await text(stderr)).toBe('');
});

test('file that does not exist', async () => {
  const received = await runCli([path.join(dir, 'none.md')]);
  expect(received.code).toBe(1);
  expect(received.stdout).toBe('');
  expect(received.stderr).toMatch(/^error: ENOENT/);
});

test('stdin', async () => {
  const received = await runCli(['-p'], '*text*\n');
  expect(received).toEqual({
    code: 0,
    stdout: '<p><em>text</em></p>\n',
    stderr: '',
  });
});

test('stdin separated by EOD', async () => {
  const received = await runCli(['-p'], 'a\nEOD\nb\n');
  expect(received.stdout).toBe('<p>a</p>\n<p>b</p>\n');
});

test('malformed YAML frontmatter in a file', async () => {
  const bad = path.join(dir, 'bad.md');
  fs.writeFileSync(bad, '---\ntitle: [\n---\n\ntext\n');
  const received = await runCli([bad]);
  expect(received).toEqual({
    code: 1,
    stdout: '',
    stderr:
      'error: unexpected end of the stream within a flow collection (2:1)\n',
  });
});

test('malformed YAML frontmatter in stdin does not stop the next input', async () => {
  const received = await runCli(['-p'], '---\ntitle: [\n---\nEOD\ntext\n');
  expect(received).toEqual({
    code: 1,
    stdout: '<p>text</p>\n',
    stderr:
      'error: unexpected end of the stream within a flow collection (2:1)\n',
  });
});

test('no options', () => {
  expect(parseConvert(['input.md'])).toEqual({
    type: 'convert',
    filepath: 'input.md',
    options: { math: true, parseFigcaptionAsInline: true },
  });
  expect(parseConvert([]).filepath).toBeUndefined();
});

test('every option', () => {
  const { filepath, options } = parseConvert([
    '--partial',
    '--title',
    'Title',
    '--language=ja',
    '--hard-line-breaks',
    '--disable-math',
    '--math-renderer',
    'mathml',
    '--img-figcaption-order',
    'figcaption-img',
    '--assign-id-to-figcaption',
    '--no-parse-figcaption-as-inline',
    '--footnote',
    'dpub',
    '--table-cell',
    'align-class',
    'input.md',
  ]);
  expect(filepath).toBe('input.md');
  expect(options).toEqual({
    partial: true,
    title: 'Title',
    language: 'ja',
    hardLineBreaks: true,
    math: false,
    mathRenderer: 'mathml',
    imgFigcaptionOrder: 'figcaption-img',
    assignIdToFigcaption: true,
    parseFigcaptionAsInline: false,
    footnote: 'dpub',
    table: { cell: 'align-class' },
  });
});

test('--parse-figcaption-as-inline is accepted as the default', () => {
  const { options } = parseConvert(['--parse-figcaption-as-inline']);
  expect(options.parseFigcaptionAsInline).toBe(true);
});

test('the last of the figcaption flag and its negation wins', () => {
  const positive = '--parse-figcaption-as-inline';
  const negative = '--no-parse-figcaption-as-inline';
  expect(
    parseConvert([negative, positive]).options.parseFigcaptionAsInline,
  ).toBe(true);
  expect(
    parseConvert([positive, negative]).options.parseFigcaptionAsInline,
  ).toBe(false);
});

test('repeatable options take one value each', () => {
  const { filepath, options } = parseConvert([
    '-s',
    'a.css',
    '--style',
    'b.css',
    '--rewrite-relative-href-extensions',
    'md',
    '--rewrite-relative-href-extensions',
    'markdown',
    'input.md',
  ]);
  expect(filepath).toBe('input.md');
  expect(options.style).toEqual(['a.css', 'b.css']);
  expect(options.rewriteRelativeHrefExtensions).toEqual(['md', 'markdown']);
});

test('removed options are ignored and keep the file name', () => {
  const command = parseConvert([
    '--disable-format-html',
    '--captionless-image-policy',
    'figure',
    'input.md',
  ]);
  expect(command).toEqual(parseConvert(['input.md']));
});

test('unknown option', async () => {
  expect(() => parseCliArgs(['--partail', 'input.md'])).toThrow(CliUsageError);

  const received = await runCli(['--partail', file]);
  expect(received).toEqual({
    code: 1,
    stdout: '',
    stderr: "error: Unknown option '--partail'.\n",
  });
});

test('option without its value', () => {
  expect(() => parseCliArgs(['input.md', '--title'])).toThrow(CliUsageError);
});

test('value that is not one of the choices', async () => {
  for (const name of [
    '--math-renderer',
    '--img-figcaption-order',
    '--footnote',
    '--table-cell',
  ]) {
    expect(() => parseCliArgs([name, 'foo'])).toThrow(CliUsageError);
  }

  const received = await runCli(['--math-renderer', 'foo', file]);
  expect(received).toEqual({
    code: 1,
    stdout: '',
    stderr:
      "error: Option '--math-renderer' must be one of mathjax, mathml, but got 'foo'.\n",
  });
});

test('more than one file name', async () => {
  const received = await runCli([file, file]);
  expect(received).toEqual({
    code: 1,
    stdout: '',
    stderr: 'error: Too many arguments. Expected 1 file name but got 2.\n',
  });
});

test('--help', async () => {
  const received = await runCli(['--help']);
  expect(received.code).toBe(0);
  expect(received.stdout).toContain('$ vfm <filename>');
  expect(received.stdout).not.toContain('--disable-format-html');
  expect(received.stdout).not.toContain('--captionless-image-policy');
});

test('--version', async () => {
  const received = await runCli(['--version']);
  expect(received.code).toBe(0);
  expect(received.stdout).toMatch(/^\d+\.\d+\.\d+/);
});
