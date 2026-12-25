import fs from 'fs';
import os from 'os';
import path from 'path';
import { PassThrough, Writable } from 'stream';
import { text } from 'stream/consumers';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { parseCliArgs, run } from '../src/cli-run.js';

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
 * @returns Text written to stdout.
 */
async function runCli(args: string[], input?: string) {
  const stdin = new PassThrough();
  const stdout = new PassThrough();
  const running = run(args, { stdin, stdout });
  stdin.end(input);
  await running;
  stdout.end();
  return text(stdout);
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
  expect(await runCli([file, '--partial'])).toBe('<p><em>text</em></p>\n');
});

test('stdout whose reader has exited', async () => {
  const stdout = new Writable({
    write(chunk, encoding, callback) {
      callback(Object.assign(new Error('write EPIPE'), { code: 'EPIPE' }));
    },
  });
  const closed = new Promise((resolve) => stdout.on('close', resolve));
  await run([file], { stdin: new PassThrough(), stdout });
  await closed;
});

test('file that does not exist', async () => {
  await expect(runCli([path.join(dir, 'none.md')])).rejects.toMatchObject({
    code: 'ENOENT',
  });
});

test('stdin', async () => {
  expect(await runCli(['-p'], '*text*\n')).toBe('<p><em>text</em></p>\n');
});

test('stdin separated by EOD', async () => {
  expect(await runCli(['-p'], 'a\nEOD\nb\n')).toBe('<p>a</p>\n<p>b</p>\n');
});

test('stdin that cannot be read', async () => {
  const stdin = new PassThrough();
  const running = run(['-p'], { stdin, stdout: new PassThrough() });
  stdin.destroy(new Error('read ECONNRESET'));
  await expect(running).rejects.toThrow('read ECONNRESET');
});

test('malformed YAML frontmatter in a file', async () => {
  const bad = path.join(dir, 'bad.md');
  fs.writeFileSync(bad, '---\ntitle: [\n---\n\ntext\n');
  await expect(runCli([bad])).rejects.toMatchObject({
    name: 'YAMLException',
    message:
      'unexpected end of the stream within a flow collection (2:1)\n\n 1 | title: [\n 2 | \n-----^',
  });
});

test('malformed YAML frontmatter in stdin', async () => {
  await expect(
    runCli(['-p'], '---\ntitle: [\n---\nEOD\ntext\n'),
  ).rejects.toMatchObject({ name: 'YAMLException' });
});

test('no options', () => {
  expect(parseConvert(['input.md'])).toEqual({
    type: 'convert',
    filepath: 'input.md',
    options: { parseFigcaptionAsInline: true },
  });
  expect(parseConvert([]).filepath).toBeUndefined();
});

test('every option', () => {
  const { filepath, options } = parseConvert([
    '--partial',
    '--title',
    'Title',
    '--language=ja',
    '--line-breaks',
    'east-asian',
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
    lineBreaks: 'east-asian',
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

test('boolean options take a `--no-` form', () => {
  const { options } = parseConvert([
    '--no-partial',
    '--no-assign-id-to-figcaption',
  ]);
  expect(options).toEqual({
    partial: false,
    assignIdToFigcaption: false,
    parseFigcaptionAsInline: true,
  });
  expect(parseConvert(['--partial', '--no-partial']).options.partial).toBe(
    false,
  );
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
    '--languages-without-pre-class',
    'mermaid',
    '--languages-without-pre-class',
    'dot',
    'input.md',
  ]);
  expect(filepath).toBe('input.md');
  expect(options.style).toEqual(['a.css', 'b.css']);
  expect(options.languagesWithoutPreClass).toEqual(['mermaid', 'dot']);
  expect(options.rewriteRelativeHrefExtensions).toEqual(['md', 'markdown']);
});

test('removed options are ignored and keep the file name', () => {
  const command = parseConvert([
    '--disable-format-html',
    '--captionless-image-policy',
    'figure',
    '--hard-line-breaks',
    '--math-renderer',
    'mathjax',
    '--disable-math',
    'input.md',
  ]);
  expect(command).toEqual(parseConvert(['input.md']));
  for (const negated of ['--no-hard-line-breaks', '--no-disable-math']) {
    expect(parseConvert([negated, 'input.md'])).toEqual(
      parseConvert(['input.md']),
    );
  }
});

test('unknown option', async () => {
  const error = { code: 'ERR_PARSE_ARGS_UNKNOWN_OPTION' };
  expect(() => parseCliArgs(['--partail', 'input.md'])).toThrow(
    expect.objectContaining(error),
  );
  await expect(runCli(['--partail', file])).rejects.toMatchObject(error);
});

test('option without its value', () => {
  expect(() => parseCliArgs(['input.md', '--title'])).toThrow(
    expect.objectContaining({ code: 'ERR_PARSE_ARGS_INVALID_OPTION_VALUE' }),
  );
});

test('value that is not one of the choices', async () => {
  for (const name of [
    '--line-breaks',
    '--img-figcaption-order',
    '--footnote',
    '--table-cell',
  ]) {
    for (const value of ['foo', '']) {
      expect(() => parseCliArgs([`${name}=${value}`])).toThrow(
        expect.objectContaining({ name: 'ValiError' }),
      );
    }
  }

  await expect(
    runCli(['--img-figcaption-order', 'foo', file]),
  ).rejects.toMatchObject({
    name: 'ValiError',
    message:
      'Invalid type: Expected ("img-figcaption" | "figcaption-img") but received "foo"',
  });
});

test('more than one file name', async () => {
  await expect(runCli([file, file])).rejects.toThrow(
    'Too many arguments. Expected 1 file name but got 2.',
  );
});

test('--help', async () => {
  const stdout = await runCli(['--help']);
  expect(stdout).toContain('$ vfm <filename>');
  expect(stdout).not.toContain('--disable-format-html');
  expect(stdout).not.toContain('--captionless-image-policy');
  expect(stdout).not.toContain('--hard-line-breaks');
  expect(stdout).not.toContain('--math-renderer');
  expect(stdout).not.toContain('--disable-math');
});

test('--version', async () => {
  expect(await runCli(['--version'])).toMatch(/^\d+\.\d+\.\d+/);
});
