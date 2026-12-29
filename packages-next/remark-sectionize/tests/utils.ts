import raw from 'rehype-raw';
import rehypeStringify from 'rehype-stringify';
import { mdast as attribute } from '@vivliostyle/remark-attribute-next';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { mdast as section } from '../src/section.ts';

/**
 * Render Markdown through remark-gfm, the VFM attribute plugin (for
 * `{#id .class hidden}` on headings), sectionize, remark-rehype and
 * rehype-raw.
 * @param md - Markdown source.
 * @returns HTML.
 */
export const stringify = (md: string): string => {
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(attribute, { scope: 'permissive' })
    .use(section)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(raw);
  return String(processor.use(rehypeStringify).processSync(md));
};
