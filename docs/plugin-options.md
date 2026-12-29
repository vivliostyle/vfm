# Plugin options

VFM declares its plugin options as [valibot](https://valibot.dev/) schemas, and exports the schemas together with their inferred TypeScript types. Type inference and runtime validation are handled by a single source of truth.

`StringifyMarkdownOptionsSchema` validates the whole options of the `stringify` / `VFM` API.

```ts
import { StringifyMarkdownOptionsSchema } from '@vivliostyle/vfm';
import * as v from 'valibot';

const options = v.parse(StringifyMarkdownOptionsSchema, userInput);
```

The schema is composed with `v.intersect`, and per-plugin sub-schemas are exported individually so downstream tools (e.g. [Vivliostyle CLI](https://github.com/vivliostyle/vivliostyle-cli)) can reuse only what they need. Each exported schema has a matching inferred type of the same name without the `Schema` suffix (e.g. `FigureOptionsSchema` and `FigureOptions`).

| Schema | Description |
| --- | --- |
| `StringifyMarkdownOptionsSchema` | Whole options of `stringify` / `VFM` (includes `editPlugins` and `replace`). In the next version (`packages-next/vfm`), `plugins` replaces `editPlugins`. Refer to "Plugins" in [hooks.md](./hooks.md#plugins). |
| `SerializablePluginOptionsSchema` | Plugin options that can be expressed as serializable data. The shared core between programmatic input and YAML frontmatter. |
| `VFMSettingsSchema` | The `vfm:` field of YAML frontmatter. |
| `LineBreaksOptionsSchema` | `hardLineBreaks`. In the next version (`packages-next/vfm`), `lineBreaks`, with `LineBreaksModeSchema` for its modes. Refer to "Line breaks" in [vfm.md](./vfm.md#line-breaks). |
| `MathOptionsSchema` / `MathRendererSchema` | `math` and `mathRenderer`. Removed in the next version (`packages-next/vfm`), with the two options. Refer to "Math renderer" in [vfm.md](./vfm.md#math-renderer). |
| `DocumentSerializableOptionsSchema` | `partial`. |
| `FormatOptionsSchema` | `disableFormatHtml`. Removed in the next version (`packages-next/vfm`). Refer to "HTML format" in [vfm.md](./vfm.md#html-format). |
| `CodeOptionsSchema` | `assignIdToFigcaption` for code block captions. In the next version (`packages-next/vfm`), also `languagesWithoutPreClass`. Refer to "Languages without the class of pre" in [vfm.md](./vfm.md#languages-without-the-class-of-pre). |
| `FigureOptionsSchema` / `ImgFigcaptionOrderSchema` / `CaptionlessImagePolicySchema` | `imgFigcaptionOrder`, `assignIdToFigcaption` and `captionlessImagePolicy`. `captionlessImagePolicy` and `CaptionlessImagePolicySchema` are removed in the next version (`packages-next/vfm`). Refer to "Captionless image policy" in [vfm.md](./vfm.md#captionless-image-policy). |
| `FigcaptionInlineOptionsSchema` | `parseFigcaptionAsInline`. |
| `FootnoteOptionsSchema` / `FootnoteModeSchema` / `YamlFootnoteOptionsSchema` | `footnote`. The `Yaml` variant restricts customizer fields to YAML-safe values. |
| `ReplaceOptionsSchema` / `ReplaceRuleSchema` | `replace` hook rules. |
| `PluginsOptionsSchema` / `UserPluginsSchema` | `plugins`. Only in the next version (`packages-next/vfm`). |
| `FileSystemOptionsSchema` | `fileSystem`. Only in the next version (`packages-next/vfm`). Refer to "Load from a file" in [vfm.md](./vfm.md#load-from-a-file). |
| `CodeSrcLoaderOptionsSchema` | `codeSrcLoader`. Only in the next version (`packages-next/vfm`). Refer to "Load from a file" in [vfm.md](./vfm.md#load-from-a-file). |
| `WrapCodeLinesOptionsSchema` | `wrapCodeLines`. Only in the next version (`packages-next/vfm`). Refer to "Wrap code lines" in [vfm.md](./vfm.md#wrap-code-lines). |
| `InsertCodeBreakMarkerOptionsSchema` | `insertCodeBreakMarker`. Only in the next version (`packages-next/vfm`). Refer to "Insert code break markers" in [vfm.md](./vfm.md#insert-code-break-markers). |
| `RewriteRelativeHrefExtensionsOptionsSchema` | `rewriteRelativeHrefExtensions`. |
| `TableOptionsSchema` / `TableCellPresetSchema` / `YamlTableOptionsSchema` | `table`. The `Yaml` variant accepts only the string presets. |

Each schema field carries a `v.description(...)`, so documentation for the options can be rendered mechanically from the schemas.
