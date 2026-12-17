/**
 * micromark extension for the attribute syntax `{#id .class key=value}`.
 *
 * A `text` construct is registered at `{`: an inline attribute list
 * (`inlineAttributes`). Where it attaches (the preceding inline node, or the
 * heading it ends) is decided by the `mdast-util-from-markdown` extension.
 *
 * The list must fit on one line. An attribute list that does not parse is
 * left to the other constructs, so plain `{` text is unaffected.
 */

import { codes } from 'micromark-util-symbol';
import type { Construct, Extension } from 'micromark-util-types';
import {
  factoryAttributes,
  type AttributeTokenTypes,
} from './factory-attributes.js';

declare module 'micromark-util-types' {
  interface TokenTypeMap {
    inlineAttributes: 'inlineAttributes';
    inlineAttributesMarker: 'inlineAttributesMarker';
    inlineAttribute: 'inlineAttribute';
    inlineAttributeId: 'inlineAttributeId';
    inlineAttributeIdMarker: 'inlineAttributeIdMarker';
    inlineAttributeIdValue: 'inlineAttributeIdValue';
    inlineAttributeClass: 'inlineAttributeClass';
    inlineAttributeClassMarker: 'inlineAttributeClassMarker';
    inlineAttributeClassValue: 'inlineAttributeClassValue';
    inlineAttributeName: 'inlineAttributeName';
    inlineAttributeInitializerMarker: 'inlineAttributeInitializerMarker';
    inlineAttributeValueLiteral: 'inlineAttributeValueLiteral';
    inlineAttributeValue: 'inlineAttributeValue';
    inlineAttributeValueMarker: 'inlineAttributeValueMarker';
    inlineAttributeValueData: 'inlineAttributeValueData';
  }
}

/** Token types of the inline form. */
export const inlineTokenTypes: AttributeTokenTypes = {
  attributes: 'inlineAttributes',
  attributesMarker: 'inlineAttributesMarker',
  attribute: 'inlineAttribute',
  attributeId: 'inlineAttributeId',
  attributeIdMarker: 'inlineAttributeIdMarker',
  attributeIdValue: 'inlineAttributeIdValue',
  attributeClass: 'inlineAttributeClass',
  attributeClassMarker: 'inlineAttributeClassMarker',
  attributeClassValue: 'inlineAttributeClassValue',
  attributeName: 'inlineAttributeName',
  attributeInitializerMarker: 'inlineAttributeInitializerMarker',
  attributeValueLiteral: 'inlineAttributeValueLiteral',
  attributeValue: 'inlineAttributeValue',
  attributeValueMarker: 'inlineAttributeValueMarker',
  attributeValueData: 'inlineAttributeValueData',
};

const attributeText: Construct = {
  name: 'attributeText',
  tokenize: function (effects, ok, nok) {
    return factoryAttributes(effects, ok, nok, inlineTokenTypes, true);
  },
};

/**
 * Create the micromark extension for attribute lists.
 * @returns Extension to register on a remark processor
 *   (`micromarkExtensions`).
 */
export const attributeSyntax = (): Extension => ({
  text: { [codes.leftCurlyBrace]: attributeText },
});
