import type * as hast from 'hast';
import type { Handler as ToHastHandler } from 'mdast-util-to-hast';
import { visit } from 'unist-util-visit';
import * as v from 'valibot';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  alignByAttribute,
  alignByClass,
  alignByStyle,
  TableCellHookSchema,
  withTableCellTransform,
} from '../src/index.ts';
import { defaultTableHandler, el, stringify } from './utils.ts';

const baseTableHandler: ToHastHandler = defaultTableHandler;

test('provides the table cell hook schema', () => {
  assert.strictEqual(v.parse(TableCellHookSchema, alignByStyle), alignByStyle);
  assert.throws(() => v.parse(TableCellHookSchema, 'align-style'));
});

test('enhances the supplied handler with a function hook', () => {
  const handler = (() => undefined) as ToHastHandler;
  assert.notStrictEqual(withTableCellTransform(alignByStyle)(handler), handler);
});

test('passes the generated cell node and preserves its position', () => {
  const markdown = ['| A |', '| :-: |', '| x |'].join('\n');
  let transformedCells = 0;
  stringify(markdown, {
    cell: ({ state }) => {
      const transform = alignByStyle({ state });
      return (cell) => {
        const output = transform(cell);
        assert.deepStrictEqual(output[0]?.position, cell.node.position);
        transformedCells += 1;
        return output;
      };
    },
  });
  assert.strictEqual(transformedCells, 2);
});

test('enhances the output of a supplied table handler', () => {
  /**
   * Base handler that tags the `<table>` it produced with `data-source`.
   */
  const handler: ToHastHandler = (state, node, parent) => {
    const result = baseTableHandler(state, node, parent);
    [result]
      .flat()
      .filter((produced) => !!produced)
      .forEach((produced) => {
        visit(produced, 'element', (element) => {
          if (element.tagName !== 'table') return;
          (element.properties ??= {}).dataSource = 'supplied-handler';
        });
      });
    return result;
  };
  const markdown = ['| A |', '| :-: |', '| x |'].join('\n');
  const received = stringify(markdown, {
    cell: alignByStyle,
    tableHandler: handler,
  });
  assert.ok(received.includes('<table data-source="supplied-handler">'));
  assert.ok(received.includes('<td style="text-align: center">x</td>'));
});

for (const [cell, expected] of [
  [alignByClass, 'class="existing table-align-center" style="color: red"'],
  [alignByStyle, 'class="existing" style="color: red; text-align: center"'],
] as const) {
  test('preserves properties emitted by the supplied handler', () => {
    /**
     * Base handler that gives every cell an existing class and style.
     */
    const handler: ToHastHandler = (state, node, parent) => {
      const result = baseTableHandler(state, node, parent);
      [result]
        .flat()
        .filter((produced) => !!produced)
        .forEach((produced) => {
          visit(produced, 'element', (element) => {
            if (element.tagName !== 'th' && element.tagName !== 'td') return;
            element.properties = {
              ...element.properties,
              className: ['existing'],
              style: 'color: red',
            };
          });
        });
      return result;
    };
    const markdown = ['| A |', '| :-: |', '| x |'].join('\n');
    const received = stringify(markdown, { cell, tableHandler: handler });
    assert.ok(received.includes(`<td ${expected}>x</td>`));
  });
}

for (const [cell, expected] of [
  [alignByClass, 'class="0 existing table-align-center" style="0"'],
  [alignByStyle, 'class="0 existing" style="0; text-align: center"'],
] as const) {
  test('stringifies arbitrary property values', () => {
    /**
     * Base handler that puts off-type values (numbers) into cell properties.
     */
    const handler: ToHastHandler = (state, node, parent) => {
      const result = baseTableHandler(state, node, parent);
      [result]
        .flat()
        .filter((produced) => !!produced)
        .forEach((produced) => {
          visit(produced, 'element', (element) => {
            if (element.tagName !== 'th' && element.tagName !== 'td') return;
            // Intentionally off-type values; the hook must stringify them.
            element.properties = {
              ...element.properties,
              className: [0, 'existing'],
              style: 0,
            } as unknown as hast.Properties;
          });
        });
      return result;
    };
    const markdown = ['| A |', '| :-: |', '| x |'].join('\n');
    const received = stringify(markdown, { cell, tableHandler: handler });
    assert.ok(received.includes(`<td ${expected}>x</td>`));
  });
}

test('preserves className tokens', () => {
  const markdown = ['| A |', '| :-: |', '| x |'].join('\n');
  let transformedCells = 0;
  stringify(markdown, {
    cell: ({ state }) => {
      const transform = alignByClass({ state });
      return (cell) => {
        const output = transform({
          ...cell,
          properties: {
            ...cell.properties,
            className: ['a', 'b'],
          },
        });
        const transformed = output[0];
        assert.strictEqual(transformed?.type, 'element');
        if (transformed?.type !== 'element') return output;
        assert.deepStrictEqual(transformed.properties?.className, [
          'a',
          'b',
          'table-align-center',
        ]);
        transformedCells += 1;
        return output;
      };
    },
  });
  assert.strictEqual(transformedCells, 2);
});

for (const [cell, expected] of [
  [alignByAttribute, 'align="center"'],
  [alignByClass, 'class="table-align-center"'],
  [alignByStyle, 'style="text-align: center"'],
] as const) {
  test('does not reinterpret hast node data', () => {
    /**
     * Base handler that attaches mdast-style `data` to every cell.
     */
    const handler: ToHastHandler = (state, node, parent) => {
      const result = baseTableHandler(state, node, parent);
      [result]
        .flat()
        .filter((produced) => !!produced)
        .forEach((produced) => {
          visit(produced, 'element', (element) => {
            if (element.tagName !== 'th' && element.tagName !== 'td') return;
            // mdast-style `data` on a hast node must be left alone, not applied.
            element.data = {
              hName: 'div',
              hProperties: { className: ['from-data'] },
              hChildren: [{ type: 'text', value: 'replaced' }],
            } as unknown as hast.ElementData;
          });
        });
      return result;
    };
    const markdown = ['| A |', '| :-: |', '| x |'].join('\n');
    const received = stringify(markdown, { cell, tableHandler: handler });
    assert.ok(received.includes(`<td ${expected}>x</td>`));
    assert.ok(!received.includes('from-data'));
    assert.ok(!received.includes('replaced'));
  });
}

test('transforms a cell returned at the top level', () => {
  const handler = (() => ({
    type: 'element',
    tagName: 'td',
    properties: { align: 'center', className: ['existing'] },
    children: [{ type: 'text', value: 'x' }],
  })) as ToHastHandler;
  const result = withTableCellTransform(alignByClass)(handler)(
    undefined as never,
    undefined,
    undefined,
  );
  assert.deepStrictEqual(result, {
    type: 'element',
    tagName: 'td',
    properties: {
      className: ['existing', 'table-align-center'],
    },
    children: [{ type: 'text', value: 'x' }],
  });
});

test('adds the alignment class to classes given as a `class` string', () => {
  const handler = (() => ({
    type: 'element',
    tagName: 'td',
    properties: { align: 'center', class: 'a b  a' },
    children: [{ type: 'text', value: 'x' }],
  })) as ToHastHandler;
  const result = withTableCellTransform(alignByClass)(handler)(
    undefined as never,
    undefined,
    undefined,
  );
  assert.deepStrictEqual(result, {
    type: 'element',
    tagName: 'td',
    properties: {
      className: ['a', 'b', 'table-align-center'],
    },
    children: [{ type: 'text', value: 'x' }],
  });
});

test('accepts a function handler as the customization foundation', () => {
  const markdown = ['| A |', '| :-: |', '| x |'].join('\n');
  const received = stringify(markdown, {
    cell:
      () =>
      ({ tagName, align, properties, children }) => [
        el(
          tagName,
          {
            ...properties,
            className: [`${tagName}-${align ?? 'none'}`],
          },
          children,
        ),
      ],
  });
  assert.ok(received.includes('<th align="center" class="th-center">A</th>'));
  assert.ok(received.includes('<td align="center" class="td-center">x</td>'));
});
