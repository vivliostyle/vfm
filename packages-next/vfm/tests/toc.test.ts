import { test } from 'node:test';
import { buildHtmlTestingCode, buildProcessorTestingCode } from './utils.ts';

// `[[toc]]` is not a VFM syntax (#331). The remark 8 version turned it into
// an empty `<div>` and dropped every other `[[name]]` line through
// remark-shortcodes; here the brackets are plain CommonMark text.

test(
  '[[toc]] stays as text',
  buildProcessorTestingCode(
    '[[toc]]',
    `
root[1]
└─0 paragraph[1]
    └─0 text "[[toc]]"
`,
    '<p>[[toc]]</p>',
  ),
);

for (const [name, md, html] of [
  ['with attributes', '[[toc id="toc"]]', '<p>[[toc id="toc"]]</p>'],
  ['followed by a line', '[[toc]]\n目次？', '<p>[[toc]]\n目次？</p>'],
  ['surrounded by whitespace', '  [[ toc ]]  ', '<p>[[ toc ]]</p>'],
  ['other name', '[[foobar]]', '<p>[[foobar]]</p>'],
  ['inline position', 'text [[toc]] text', '<p>text [[toc]] text</p>'],
  ['empty', '[[]]', '<p>[[]]</p>'],
] as const) {
  test(`not a shortcode: ${name}`, () => {
    buildHtmlTestingCode(md, html)();
  });
}

test(
  '[[toc]] between sections',
  buildHtmlTestingCode(
    '# h\n\n[[toc]]\n\n## h2',
    '<section class="level1"><h1 id="h">h</h1><p>[[toc]]</p><section class="level2"><h2 id="h2">h2</h2></section></section>',
  ),
);

test(
  'the inner brackets are a reference link when the label is defined',
  buildHtmlTestingCode(
    '[[toc]]\n\n[toc]: #toc',
    '<p>[<a href="#toc">toc</a>]</p>',
  ),
);
