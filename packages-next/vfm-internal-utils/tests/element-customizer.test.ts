import type * as hast from 'hast';
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  applyElementFactory,
  buildElement,
  type ElementFactory,
} from '../src/index.ts';

describe('buildElement', () => {
  test('with no customizer, emits the structural props on the given tag', () => {
    const el = buildElement('td', { id: 's' }, [], undefined);
    assert.strictEqual(el.tagName, 'td');
    assert.partialDeepStrictEqual(el.properties, { id: 's' });
  });

  test('with a Properties customizer, user props win over structural', () => {
    const el = buildElement('td', { id: 's' }, [], { id: 'u' });
    assert.strictEqual(el.tagName, 'td');
    assert.partialDeepStrictEqual(el.properties, { id: 'u' });
  });

  test('with a Factory using a tag-less shorthand, substitutes the caller tag', () => {
    /**
     * Factory that uses a tag-less shorthand selector.
     */
    const factory: ElementFactory<'th', hast.Properties> =
      ({ h }) =>
      () =>
        h('.cell');
    const el = buildElement('th', {}, [], factory);
    assert.strictEqual(el.tagName, 'th');
    assert.deepStrictEqual(el.properties?.className, ['cell']);
  });

  test('with a Factory naming an explicit tag, preserves it over the caller tag', () => {
    const el = buildElement<'th' | 'td', hast.Properties>(
      'th',
      {},
      [],
      ({ h }) =>
        () =>
          h('td'),
    );
    assert.strictEqual(el.tagName, 'td');
  });

  test('a Factory receives the structural props and children per element', () => {
    const child: hast.Text = { type: 'text', value: 'x' };
    const el = buildElement(
      'td',
      { id: 's' },
      [child],
      ({ h }) =>
        (properties, children) =>
          h('td', properties, h('span', children)),
    );
    assert.partialDeepStrictEqual(el.properties, { id: 's' });
    assert.deepStrictEqual(el.children, [
      { type: 'element', tagName: 'span', properties: {}, children: [child] },
    ]);
  });
});

describe('applyElementFactory', () => {
  test('rejects a factory that is not curried', () => {
    /**
     * Factory in the former `(h, properties, children)` form: it returns an
     * element where the per-element builder is expected.
     */
    const legacy = (() => ({
      type: 'element',
      tagName: 'td',
      properties: {},
      children: [],
    })) as unknown as ElementFactory<'td', hast.Properties>;
    assert.throws(() => applyElementFactory(legacy), TypeError);
  });
});
