import fs from 'fs';
import os from 'os';
import path from 'path';
import { PassThrough, Writable } from 'stream';
import { text } from 'stream/consumers';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { parseCliArgs, run } from '../src/cli-run.ts';

let dir: string;
let file: string;

before(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vfm-cli-'));
  file = path.join(dir, 'input.md');
  fs.writeFileSync(file, '*text*\n');
});

after(() => {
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
  assert.strictEqual(
    await runCli([file, '--partial']),
    '<p><em>text</em></p>\n',
  );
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
  await assert.rejects(runCli([path.join(dir, 'none.md')]), {
    code: 'ENOENT',
  });
});

test('stdin', async () => {
  assert.strictEqual(
    await runCli(['-p'], '*text*\n'),
    '<p><em>text</em></p>\n',
  );
});

test('stdin separated by EOD', async () => {
  assert.strictEqual(
    await runCli(['-p'], 'a\nEOD\nb\n'),
    '<p>a</p>\n<p>b</p>\n',
  );
});

test('stdin that cannot be read', async () => {
  const stdin = new PassThrough();
  const running = run(['-p'], { stdin, stdout: new PassThrough() });
  stdin.destroy(new Error('read ECONNRESET'));
  await assert.rejects(running, { message: /read ECONNRESET/ });
});

test('malformed YAML frontmatter in a file', async () => {
  const bad = path.join(dir, 'bad.md');
  fs.writeFileSync(bad, '---\ntitle: [\n---\n\ntext\n');
  await assert.rejects(runCli([bad]), {
    name: 'YAMLException',
    message:
      'unexpected end of the stream within a flow collection (2:1)\n\n 1 | title: [\n 2 | \n-----^',
  });
});

test('malformed YAML frontmatter in stdin', async () => {
  await assert.rejects(runCli(['-p'], '---\ntitle: [\n---\nEOD\ntext\n'), {
    name: 'YAMLException',
  });
});

test('no options', () => {
  const { filepath, options } = parseConvert(['input.md']);
  assert.strictEqual(filepath, 'input.md');
  assert.strictEqual(options.parseFigcaptionAsInline, true);
  assert.strictEqual(parseConvert([]).filepath, undefined);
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
    '--wrap-code-lines',
    '--no-parse-figcaption-as-inline',
    '--footnote',
    'dpub',
    '--table-cell',
    'align-class',
    '--insert-code-break-marker-break-at-em',
    '37.5',
    '--insert-code-break-marker-mark-em',
    '1.5',
    'input.md',
  ]);
  assert.strictEqual(filepath, 'input.md');
  assert.strictEqual(options.partial, true);
  assert.deepStrictEqual(options.insertCodeBreakMarker, {
    breakAtEm: 37.5,
    markEm: 1.5,
  });
  assert.strictEqual(options.title, 'Title');
  assert.strictEqual(options.language, 'ja');
  assert.strictEqual(options.lineBreaks, 'east-asian');
  assert.strictEqual(options.imgFigcaptionOrder, 'figcaption-img');
  assert.strictEqual(options.assignIdToFigcaption, true);
  assert.strictEqual(options.wrapCodeLines, true);
  assert.strictEqual(options.parseFigcaptionAsInline, false);
  assert.strictEqual(options.footnote, 'dpub');
  assert.deepStrictEqual(options.table, { cell: 'align-class' });
});

test('--parse-figcaption-as-inline is accepted as the default', () => {
  const { options } = parseConvert(['--parse-figcaption-as-inline']);
  assert.strictEqual(options.parseFigcaptionAsInline, true);
});

test('the last of the figcaption flag and its negation wins', () => {
  const positive = '--parse-figcaption-as-inline';
  const negative = '--no-parse-figcaption-as-inline';
  assert.strictEqual(
    parseConvert([negative, positive]).options.parseFigcaptionAsInline,
    true,
  );
  assert.strictEqual(
    parseConvert([positive, negative]).options.parseFigcaptionAsInline,
    false,
  );
});

test('boolean options take a `--no-` form', () => {
  const { options } = parseConvert([
    '--no-partial',
    '--no-assign-id-to-figcaption',
    '--no-wrap-code-lines',
  ]);
  assert.strictEqual(options.partial, false);
  assert.strictEqual(options.assignIdToFigcaption, false);
  assert.strictEqual(options.wrapCodeLines, false);
  assert.strictEqual(
    parseConvert(['--partial', '--no-partial']).options.partial,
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
  assert.strictEqual(filepath, 'input.md');
  assert.deepStrictEqual(options.style, ['a.css', 'b.css']);
  assert.deepStrictEqual(options.languagesWithoutPreClass, ['mermaid', 'dot']);
  assert.deepStrictEqual(options.rewriteRelativeHrefExtensions, [
    'md',
    'markdown',
  ]);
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
  assert.deepStrictEqual(command, parseConvert(['input.md']));
  for (const negated of ['--no-hard-line-breaks', '--no-disable-math']) {
    assert.deepStrictEqual(
      parseConvert([negated, 'input.md']),
      parseConvert(['input.md']),
    );
  }
});

test('unknown option', async () => {
  const error = { code: 'ERR_PARSE_ARGS_UNKNOWN_OPTION' };
  assert.throws(() => parseCliArgs(['--partail', 'input.md']), error);
  await assert.rejects(runCli(['--partail', file]), error);
});

test('option without its value', () => {
  assert.throws(() => parseCliArgs(['input.md', '--title']), {
    code: 'ERR_PARSE_ARGS_INVALID_OPTION_VALUE',
  });
});

test('value that is not one of the choices', async () => {
  for (const name of [
    '--line-breaks',
    '--img-figcaption-order',
    '--footnote',
    '--table-cell',
  ]) {
    for (const value of ['foo', '']) {
      assert.throws(() => parseCliArgs([`${name}=${value}`]), {
        name: 'ValiError',
      });
    }
  }

  await assert.rejects(runCli(['--img-figcaption-order', 'foo', file]), {
    name: 'ValiError',
    message:
      'Invalid type: Expected ("img-figcaption" | "figcaption-img") but received "foo"',
  });
});

test('--insert-code-break-marker-break-at-em that is not a positive number', () => {
  for (const value of ['foo', '', '0', '-1', 'Infinity']) {
    assert.throws(
      () =>
        parseCliArgs([
          `--insert-code-break-marker-break-at-em=${value}`,
          '--insert-code-break-marker-mark-em=1.5',
        ]),
      { name: 'ValiError' },
    );
  }
});

test('--insert-code-break-marker-break-at-em without --insert-code-break-marker-mark-em', () => {
  assert.throws(
    () => parseCliArgs(['--insert-code-break-marker-break-at-em=40']),
    { name: 'ValiError' },
  );
});

test('--insert-code-break-marker-mark-em accepts 0', () => {
  assert.deepStrictEqual(
    parseConvert([
      '--insert-code-break-marker-break-at-em=40',
      '--insert-code-break-marker-mark-em=0',
    ]).options.insertCodeBreakMarker,
    { breakAtEm: 40, markEm: 0 },
  );
});

test('--insert-code-break-marker-mark-em that is not a number of 0 or more', () => {
  for (const value of ['foo', '', '-1', 'Infinity']) {
    assert.throws(
      () =>
        parseCliArgs([
          '--insert-code-break-marker-break-at-em=40',
          `--insert-code-break-marker-mark-em=${value}`,
        ]),
      { name: 'ValiError' },
    );
  }
});

test('--insert-code-break-marker-tab-stop-em sets `tabStopEm` with or without the row width', () => {
  assert.deepStrictEqual(
    parseConvert([
      '--insert-code-break-marker-break-at-em=40',
      '--insert-code-break-marker-mark-em=1.5',
      '--insert-code-break-marker-tab-stop-em=4',
    ]).options.insertCodeBreakMarker,
    { breakAtEm: 40, markEm: 1.5, tabStopEm: 4 },
  );
  assert.deepStrictEqual(
    parseConvert([
      '--insert-code-break-marker-mark-em=1.5',
      '--insert-code-break-marker-tab-stop-em=4',
    ]).options.insertCodeBreakMarker,
    { markEm: 1.5, tabStopEm: 4 },
  );
});

test('--insert-code-break-marker-tab-stop-em that is not a positive number', () => {
  for (const value of ['foo', '', '0', '-1', 'Infinity']) {
    assert.throws(
      () =>
        parseCliArgs([
          '--insert-code-break-marker-mark-em=1.5',
          `--insert-code-break-marker-tab-stop-em=${value}`,
        ]),
      { name: 'ValiError' },
    );
  }
});

test('more than one file name', async () => {
  await assert.rejects(runCli([file, file]), {
    message: /Too many arguments\. Expected 1 file name but got 2\./,
  });
});

test('--help', async () => {
  const stdout = await runCli(['--help']);
  assert.ok(stdout.includes('$ vfm <filename>'));
  assert.ok(!stdout.includes('--disable-format-html'));
  assert.ok(!stdout.includes('--captionless-image-policy'));
  assert.ok(!stdout.includes('--hard-line-breaks'));
  assert.ok(!stdout.includes('--math-renderer'));
  assert.ok(!stdout.includes('--disable-math'));
});

test('--version', async () => {
  assert.match(await runCli(['--version']), /^\d+\.\d+\.\d+/);
});
