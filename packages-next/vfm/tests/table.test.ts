import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as v from 'valibot';
import {
  stringify,
  TableCellHookSchema,
  TableOptionsSchema,
} from '../src/index.ts';
import { resolveTableCellHook } from '../src/plugins/table.ts';
import { alignByAttribute } from '@vivliostyle/mdast-to-hast-table-cell-next';

const tableMd = ['| A |', '| :-: |', '| x |'].join('\n');

test('resolves an omitted table cell option to alignByAttribute', () => {
  assert.strictEqual(resolveTableCellHook(), alignByAttribute);
});

test('exports TableOptionsSchema', () => {
  assert.deepStrictEqual(
    v.parse(TableOptionsSchema, { table: { cell: 'align-style' } }),
    { table: { cell: 'align-style' } },
  );
});

test('exports the VFM table cell hook schema', () => {
  /**
   * Minimal hook used only to check that the schema accepts functions.
   */
  const hook = () => ({});
  assert.strictEqual(v.parse(TableCellHookSchema, hook), hook);
});

test('applies table cell alignment output through the programmatic API', () => {
  const received = stringify(tableMd, {
    partial: true,
    table: { cell: 'align-style' },
  });
  assert.ok(received.includes('<th style="text-align: center">A</th>'));
  assert.ok(received.includes('<td style="text-align: center">x</td>'));
});

test('applies table cell alignment output through frontmatter', () => {
  const markdown = [
    '---',
    'vfm:',
    '  table:',
    '    cell: align-class',
    '---',
    '',
    tableMd,
  ].join('\n');
  const received = stringify(markdown, { partial: true });
  assert.ok(received.includes('<th class="table-align-center">A</th>'));
  assert.ok(received.includes('<td class="table-align-center">x</td>'));
});

test('applies a table cell function handler through VFM', () => {
  const received = stringify(tableMd, {
    partial: true,
    table: {
      cell: ({ align }) => (align ? { 'data-align': align } : {}),
    },
  });
  assert.ok(received.includes('<th data-align="center">A</th>'));
  assert.ok(received.includes('<td data-align="center">x</td>'));
});

test('passes undefined to VFM hooks for unaligned cells', () => {
  const markdown = ['| A | B |', '| :-: | --- |', '| x | y |'].join('\n');
  const received = stringify(markdown, {
    partial: true,
    table: {
      cell: ({ align }) =>
        align === undefined ? { 'data-unaligned': 'yes' } : {},
    },
  });
  assert.ok(received.includes('<th data-unaligned="yes">B</th>'));
  assert.ok(received.includes('<td data-unaligned="yes">y</td>'));
});

test('adapts a table cell factory through VFM', () => {
  const received = stringify(tableMd, {
    partial: true,
    table: {
      cell:
        ({ tagName }) =>
        ({ h }) =>
        (properties, children) =>
          h(tagName, properties, h('span.cell', children)),
    },
  });
  assert.ok(received.includes('<th><span class="cell">A</span></th>'));
  assert.ok(received.includes('<td><span class="cell">x</span></td>'));
});
