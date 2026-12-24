import type * as hast from 'hast';

const childElement = (
  parent: hast.Root | hast.Element,
  tagName: string,
): hast.Element | undefined => {
  const children: readonly hast.RootContent[] = parent.children;
  return children.find(
    (child): child is hast.Element =>
      child.type === 'element' && child.tagName === tagName,
  );
};

/**
 * Find the node that holds the content of a tree: the `<body>` of a document
 * (`<html>` with a `<body>` at the root), or the root of a fragment.
 * @param tree - Document or fragment.
 * @returns `<body>` of the document, or `tree` when it is a fragment.
 */
export const bodyOrRoot = (tree: hast.Root): hast.Root | hast.Element => {
  const html = childElement(tree, 'html');
  return (html && childElement(html, 'body')) ?? tree;
};
