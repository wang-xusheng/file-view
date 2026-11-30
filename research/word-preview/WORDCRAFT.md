# WordCraft 能否替代 LibreOffice WASM → PDF？

调研日期：2026-11-30。结论：**可以作为常见 DOCX / Word 97 类 DOC 的纯前端分页预览候选，已有浏览器转 PDF 实证；目前不足以全面替代 LibreOffice 的格式覆盖与版式能力。值得优先做业务样本试点。**

后续产物：[只转 PDF 的轻量 WASM 包与 Worker 实测](pdf-lite/README.md)。以下结果仍指官方 Web 编辑器发行版。

## 1. 锁定版本与验证方法

- 官方 [v0.19.1](https://github.com/storytold/wordcraft/releases/tag/v0.19.1)，源码 commit `5d658dc033f3139926839bffd6ae0eef558c210c`。
- 下载官方 `wordcraft-web-0.19.1.zip`，24,860,696 bytes；SHA-256 `4124c4979e85619f00c12129b87164c841befeffafd752ab07cfe6ddc02a051a`，与 GitHub release digest 一致。运行发布产物，不是桌面 CLI，也没有修改其 WASM。
- Playwright + macOS Chromium 153.0.8010.12，1400×1000，静态本地 HTTP，无 COOP/COEP，`crossOriginIsolated=false`、`SharedArrayBuffer=undefined`。页面使用 WebGL 路径。
- 复用[前一轮报告](README.md)的 13 个来源明确、格式已核验的样例；另做两次补字体后断网转换，共 15 次调用。13 次取得实际 PDF，2 次明确拒绝输入；“成功导出”不等于保真通过。
- 接口链路实测：`window.wordcraft.execute('file.open', {path, data: base64})` → `file.strictReport` → `file.exportPdf` → canvas 的 `wordcraft:save` 事件返回 PDF 字节 → PDF.js 提取文本、图片操作及截图。

## 2. 实测结果

| 样例 / 能力 | 结果与边界 |
| --- | --- |
| 原创 `rich.docx`、其真实二进制版本 `rich-lo.doc` | 均输出 2 页，保留 PNG、合并表格、红色粗体、列表、页眉页脚、显式分页；默认发布包缺中文，见下文 |
| Apache POI `simple-table.doc` | 表格为可见的 2×3 网格，六个单元格及表前后文字保留 |
| `PngPicture.doc` | PDF 图片操作及截图均确认图片存在 |
| `HeaderFooterUnicode.doc` | 2 页，页眉页脚、欧元符号、法文重音文字保留 |
| `auto-pages.docx` | 自动排成 **20 页**，200 个段落标记全部保留；前轮 LO 为 **17 页**。字体替代、排版实现等均可能影响页数，缺 Word 基准，不能判断哪一个正确 |
| `footnotes.docx` / `text-box.docx` / `strict-format.docx` | PDF 分别可提取注释正文、文本框文字、Strict OOXML 正文；不是全部相关特性的验收 |
| `Word6.doc` | 本轮简单正文成功，1 页 |
| `Word95.doc` | 明确失败：`Word 6.0/95 text in an East Asian code page is not read yet` |
| `fake.doc` | 实际为 RTF，成功识别并读取；不得把这次成功计作二进制 DOC 支持 |
| `broken.docx` | 明确报告无效 ZIP，而非输出空白成功 |

### 中文与 strict 检查

默认包对两个 rich 样例均报告 **9 个不同的缺失字形**，严格导出拒绝；非严格导出仍产生 PDF，但中文不可读。发布包附有 CJK 字体许可文件，不等于实际构建已带齐可用字形。

通过 `font.add` 加载与前轮相同的 `NotoSansCJKsc-Regular.otf`（16,437,364 bytes，OFL），两者严格检查通过，PDF 中 `中文测试：你好世界` 完整可见、可提取。加载引擎和字体后将浏览器设为 offline，两次导入、排版、PDF 导出成功。PDF 生成完毕后才恢复网络，供独立 PDF.js 页面加载本地 worker 做显示验证。没有后端转换或外部请求。

**`strict: passed` 只证明该检查所覆盖的缺字形/缺图问题未发现，不证明分页正确、没有丢失任意对象、也不证明与 Word 等价。** DOC 导入丢弃的内容未必进入缺图报告。

### 更正 Word 6/95 的范围判断

此前根据文档概述说“Word 6/95 不支持”过于绝对。发布版锁定的 `craft-doc-binary` 已有部分 Word 6/95 reader：本轮 Word6 正文可读，但 Word95 东亚编码被拒绝。其[固定版本实现](https://github.com/storytold/craft-libs/blob/93dac78c93a7f1fd66e2022edeb089233b1dc45a/crates/doc-binary/src/word6.rs)明确说明，该旧格式路径尚不读取节、页眉页脚、注释、图片、边框、底纹、制表符等。不能按现代 DOC 的成功结果推断这些老格式。

## 3. 与 LibreOffice 路线比较

| 维度 | WordCraft v0.19.1 | 前轮 LibreOffice WASM |
| --- | --- | --- |
| 纯浏览器 DOC/DOCX → PDF | 本轮已验证 | 前轮已验证 |
| 常见内容 | 本轮图片、表格、分页、页眉页脚可用 | 对应样例可用 |
| 很老的 DOC | 部分 Word6 正文可读；Word95 样例失败 | 本轮对照样例 Word6/95 可读 |
| 中文 | 默认包失败，动态补字体成功 | 默认包失败，补字体成功 |
| 分页一致性 | 长文档 20 页 | 同文档 17 页；两者均缺 Word 权威对照 |
| 主资源体积 | WASM **71,109,056 bytes**；本地 gzip **24,676,541 bytes**，另加 JS、字体 | WASM 约 94.5 MB、data 约 51 MB；runtime xz 约 29.7 MB，另有字体 |
| 部署 | 普通静态站即可运行本轮 WebGL 路径，无 SAB / 隔离头要求 | 所测封装涉及 Worker、资源解包及线程隔离配置 |
| 宿主对接 | 命令 API + 返回文件字节的 host bridge，已验证 | Worker/UNO 转换封装，已验证 |
| 许可 | 项目代码明确 MIT OR Apache-2.0；字体/其他素材另有许可，品牌素材不属于代码双许可 | LO runtime 有明确许可；所测第三方封装根许可仍未解决 |
| 成熟度 | 官方明确 alpha，自估约 60% real-work ready；分页保真、真实文档、charts/SmartArt 等仍是待办 | 引擎更成熟，但本次浏览器封装也未完成生产验收 |

体积单位使用十进制 MB；gzip 是本地压缩测量，不是公网实测流量。**WordCraft 部署文档中的“WASM 13 MB / 压缩 5 MB”不符合本轮发布产物。** 相比 LO，它少了独立大 data 包，但压缩首包仍为数十 MB，不能按轻量 JS viewer 预算。

本地单轮引擎 ready 约 269 ms，成功样例 `file.open` 调用约 31–206 ms。这些仅为本地状态下的命令往返时间，**不包含完整 PDF 导出、远程下载、全部异步排版成本**，也没有与 LO 同条件基准对比。峰值内存、大文件、移动端与 UI 卡顿未验证，不能据此称为“更快/更省内存”。

## 4. 对当前 React 组件库的接入建议

**短期建议：把 WordCraft 作为受控的转换适配器试点，再复用 PDF 展示层。**

1. 自托管并懒加载固定版本静态资源及所需字体。
2. 用独立同源页面承载 canvas 应用。源码提供 `?host=parent` 的同源 iframe 消息桥，也提供 `data-host="page"` 的 DOM 事件桥；本轮实测的是后者。
3. 等待 `wordcraft:ready` 后添加字体、导入文件、运行 strict 检查并导出 PDF；监听 `wordcraft:save` 接收 bytes。
4. 由 React 包装层处理请求排队、文件切换、错误和资源释放，再把 PDF 字节交给展示层。当前 `src/pdf-view/PdfView.tsx` 的 URL 后缀检查对普通 blob URL 不友好，未来需要适配；PDF.js 资源也应本地托管以满足完整离线要求。

以上为接入设计，尚未在本库实施或验证 React 生命周期、SSR/Rslib 打包。官方现成包是完整 egui canvas 编辑器，命令由应用帧循环处理，**不是已验证可直接塞进 Worker 的无界面转换 SDK**。iframe 隐藏/后台节流、销毁重建和连续多文件的资源释放需要专项验证；iframe 也不等于已隔离 CPU 开销。

若要长期做成干净的 `convert(ArrayBuffer) → Uint8Array` Worker 引擎，可以研究抽取 Rust 导入、字体、布局和 PDF crates，再写小型 wasm-bindgen 包。这需要自行构建和维护，本轮未实施，不能假设下载官方 Web ZIP 就已具备这种形态。

**选型建议：**

- 主要是现代 DOCX、Word 97–2003 DOC，接受合理排版差异：WordCraft 值得列为优先试点候选，宿主 API 和项目许可更清晰。
- 要覆盖任意旧 DOC，或要求与 Word 高度一致：目前不能全面替掉 LO。即使采用 LO，也仍需真实业务样本、原字体与 Word 导出基准验收。
- 只需轻量 DOCX 阅读：原先 Mammoth / docx-preview 的定位仍成立。

## 5. 证据与复现

补充证据包：`wordcraft-evidence.tar.gz`，校验值见 `SHA256SUMS`。包含实验脚本、release 元信息、15 次结果、PDF、截图、文档检查 JSON、请求日志、10 项证据一致性断言和发布包许可文本；不打包 WASM、node_modules 或大字体。原始样例、来源、许可及依赖锁文件复用 `word-preview-evidence.tar.gz`。

完整本机实验目录：`/private/var/folders/8z/9vw6pd5x17x38gqfr3hpg2080000gp/T/opencode/wordcraft-research-JZQmfS/`。

在解压补充包的根目录运行；先按主报告恢复原实验环境和字体，再下载上述 release ZIP（校验 hash），解压至 `web/wordcraft-web-0.19.1/`：

```bash
WORD_EVIDENCE_DIR=/absolute/path/to/previous-experiment \
PDFJS_DIR=/absolute/path/to/previous-experiment/node_modules/pdfjs-dist \
NOTO_FONT=/absolute/path/to/NotoSansCJKsc-Regular.otf \
NODE_PATH=$(npm root -g) node experiment.cjs
node check-evidence.cjs
```

`checks.json` 的通过包含对失败反例的确认，并非“全部文件兼容”。非 Chromium、移动设备、复杂浮动对象/公式/图表、密码文档、业务保真、峰值内存和长期维护稳定性均未验证。

## 6. 固定版本来源

- [README：架构、许可、alpha 与成熟度](https://github.com/storytold/wordcraft/blob/5d658dc033f3139926839bffd6ae0eef558c210c/README.md)
- [Web API 入口](https://github.com/storytold/wordcraft/blob/5d658dc033f3139926839bffd6ae0eef558c210c/apps/wordcraft-web/src/api.rs)、[host bridge](https://github.com/storytold/wordcraft/blob/5d658dc033f3139926839bffd6ae0eef558c210c/apps/wordcraft-web/src/host.rs)
- [浏览器导出处理](https://github.com/storytold/wordcraft/blob/5d658dc033f3139926839bffd6ae0eef558c210c/crates/ui-egui/src/app/commands.rs)、[文件命令与 strict 检查](https://github.com/storytold/wordcraft/blob/5d658dc033f3139926839bffd6ae0eef558c210c/crates/engine/src/cmd/file.rs)、[字体命令](https://github.com/storytold/wordcraft/blob/5d658dc033f3139926839bffd6ae0eef558c210c/crates/engine/src/cmd/font.rs)
- [DOC 模型桥接](https://github.com/storytold/wordcraft/blob/5d658dc033f3139926839bffd6ae0eef558c210c/crates/docbin/src/lib.rs)、[锁定共享解析器版本](https://github.com/storytold/wordcraft/blob/5d658dc033f3139926839bffd6ae0eef558c210c/Cargo.toml)
- [已知差距](https://github.com/storytold/wordcraft/blob/5d658dc033f3139926839bffd6ae0eef558c210c/docs/gaps.md)、[文件格式覆盖](https://github.com/storytold/wordcraft/blob/5d658dc033f3139926839bffd6ae0eef558c210c/docs/file-format-parity.md)
