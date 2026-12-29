# プラグインオプション (Plugin options)

VFM はプラグインのオプションを [valibot](https://valibot.dev/) スキーマとして宣言し、スキーマとそこから推論した TypeScript 型を export しています。型推論と実行時検証を単一の情報源で両立します。

`StringifyMarkdownOptionsSchema` は `stringify` / `VFM` API のオプション全体を検証します。

```ts
import { StringifyMarkdownOptionsSchema } from '@vivliostyle/vfm';
import * as v from 'valibot';

const options = v.parse(StringifyMarkdownOptionsSchema, userInput);
```

スキーマは `v.intersect` で構成されており、プラグインごとのサブスキーマも個別に export されているため、下流のツール (例: [Vivliostyle CLI](https://github.com/vivliostyle/vivliostyle-cli)) は必要なものだけ再利用できます。export された各スキーマには、`Schema` 接尾辞を除いた同名の推論型があります (例: `FigureOptionsSchema` と `FigureOptions`)。

| スキーマ | 説明 |
| --- | --- |
| `StringifyMarkdownOptionsSchema` | `stringify` / `VFM` のオプション全体 (`editPlugins` と `replace` を含む)。次期バージョン (`packages-next/vfm`) では `editPlugins` を `plugins` に置き換え。[hooks.md](./hooks.md#plugins) の「Plugins」を参照。 |
| `SerializablePluginOptionsSchema` | シリアライズ可能なデータとして表現できるプラグインオプション。プログラムからの入力と YAML フロントマターの共通コア。 |
| `VFMSettingsSchema` | YAML フロントマターの `vfm:` フィールド。 |
| `LineBreaksOptionsSchema` | `hardLineBreaks`。次期バージョン (`packages-next/vfm`) では `lineBreaks`。モードのスキーマは `LineBreaksModeSchema`。[vfm.md](./vfm.md#%E6%94%B9%E8%A1%8C-line-breaks) の「改行 (Line breaks)」を参照。 |
| `MathOptionsSchema` / `MathRendererSchema` | `math` と `mathRenderer`。次期バージョン (`packages-next/vfm`) では 2 つのオプションとともに廃止。[vfm.md](./vfm.md#%E6%95%B0%E5%BC%8F%E3%83%AC%E3%83%B3%E3%83%80%E3%83%A9%E3%83%BC-math-renderer) の「数式レンダラー (Math renderer)」を参照。 |
| `DocumentSerializableOptionsSchema` | `partial`。 |
| `FormatOptionsSchema` | `disableFormatHtml`。次期バージョン (`packages-next/vfm`) では廃止。[vfm.md](./vfm.md#html-%E3%81%AE%E6%95%B4%E5%BD%A2-html-format) の「HTML の整形 (HTML format)」を参照。 |
| `CodeOptionsSchema` | コードブロックのキャプション向け `assignIdToFigcaption`。次期バージョン (`packages-next/vfm`) では `languagesWithoutPreClass` も含む。[vfm.md](./vfm.md#pre-%E3%81%AB%E3%82%AF%E3%83%A9%E3%82%B9%E3%82%92%E4%BB%98%E3%81%91%E3%81%AA%E3%81%84%E8%A8%80%E8%AA%9E-languages-without-the-class-of-pre) の「pre にクラスを付けない言語 (Languages without the class of pre)」を参照。 |
| `FigureOptionsSchema` / `ImgFigcaptionOrderSchema` / `CaptionlessImagePolicySchema` | `imgFigcaptionOrder`、`assignIdToFigcaption`、`captionlessImagePolicy`。`captionlessImagePolicy` と `CaptionlessImagePolicySchema` は次期バージョン (`packages-next/vfm`) では廃止。[vfm.md](./vfm.md#%E3%82%AD%E3%83%A3%E3%83%97%E3%82%B7%E3%83%A7%E3%83%B3%E3%81%AA%E3%81%97%E7%94%BB%E5%83%8F%E3%81%AE%E3%83%9D%E3%83%AA%E3%82%B7%E3%83%BC-captionless-image-policy) の「キャプションなし画像のポリシー (Captionless image policy)」を参照。 |
| `FigcaptionInlineOptionsSchema` | `parseFigcaptionAsInline`。 |
| `FootnoteOptionsSchema` / `FootnoteModeSchema` / `YamlFootnoteOptionsSchema` | `footnote`。`Yaml` 版はカスタマイズ用フィールドを YAML で表現できる値に制限する。 |
| `ReplaceOptionsSchema` / `ReplaceRuleSchema` | `replace` フックのルール。 |
| `PluginsOptionsSchema` / `UserPluginsSchema` | `plugins`。次期バージョン (`packages-next/vfm`) のみ。 |
| `FileSystemOptionsSchema` | `fileSystem`。次期バージョン (`packages-next/vfm`) のみ。[vfm.md](./vfm.md#%E3%83%95%E3%82%A1%E3%82%A4%E3%83%AB%E3%81%8B%E3%82%89%E8%AA%AD%E3%81%BF%E8%BE%BC%E3%82%80-load-from-a-file) の「ファイルから読み込む (Load from a file)」を参照。 |
| `CodeSrcLoaderOptionsSchema` | `codeSrcLoader`。次期バージョン (`packages-next/vfm`) のみ。[vfm.md](./vfm.md#%E3%83%95%E3%82%A1%E3%82%A4%E3%83%AB%E3%81%8B%E3%82%89%E8%AA%AD%E3%81%BF%E8%BE%BC%E3%82%80-load-from-a-file) の「ファイルから読み込む (Load from a file)」を参照。 |
| `WrapCodeLinesOptionsSchema` | `wrapCodeLines`。次期バージョン (`packages-next/vfm`) のみ。[vfm.md](./vfm.md#%E3%82%B3%E3%83%BC%E3%83%89%E3%81%AE%E8%A1%8C%E3%82%92%E5%9B%B2%E3%82%80-wrap-code-lines) の「コードの行を囲む (Wrap code lines)」を参照。 |
| `InsertCodeBreakMarkerOptionsSchema` | `insertCodeBreakMarker`。次期バージョン (`packages-next/vfm`) のみ。[vfm.md](./vfm.md#%E3%82%B3%E3%83%BC%E3%83%89%E3%81%AB%E6%94%B9%E8%A1%8C%E3%83%9E%E3%83%BC%E3%82%AB%E3%83%BC%E3%82%92%E6%8C%BF%E5%85%A5%E3%81%99%E3%82%8B-insert-code-break-markers) の「コードに改行マーカーを挿入する (Insert code break markers)」を参照。 |
| `RewriteRelativeHrefExtensionsOptionsSchema` | `rewriteRelativeHrefExtensions`。 |
| `TableOptionsSchema` / `TableCellPresetSchema` / `YamlTableOptionsSchema` | `table`。`Yaml` 版は文字列プリセットのみ受け付ける。 |

各スキーマのフィールドは `v.description(...)` を持つため、オプションのドキュメントをスキーマから機械的に生成できます。
