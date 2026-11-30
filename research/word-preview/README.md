# DOCX / 二进制 DOC 纯前端预览可行性报告

调研日期：2026-11-30。交付范围：选型、隔离实验、接入建议；未实施组件。

**补充调查：[WordCraft 替代评估](WORDCRAFT.md)**。v0.19.1 浏览器实测已验证常见 DOCX / Word 97 类 DOC → PDF、图片与表格及补字体后的断网中文转换，可列为优先试点候选；旧 DOC 覆盖和分页一致性仍不足以支持全面替代 LibreOffice。下文保留首轮候选的结果与证据。

## 1. 决策摘要

**两种格式都有纯前端技术路径，但不存在本轮已验证的“轻量、跨浏览器、完整还原任意 Word 文件”的统一方案。**

| 格式 / 效果档位 | 可行性结论 | 推荐与依据 |
| --- | --- | --- |
| DOCX：内容可读 | **可行，已有样例实测。** 正文、中文、列表、PNG、合并表格、脚注、文本框可读；不代表所有对象都支持。 | 首选 Mammoth 1.13.0；如果产品主要是看文件而不是抽取语义，可直接用 docx-preview。 |
| DOCX：版式还原 | **有限还原可行；Word 等价还原未证实。** docx-preview 能保留页面尺寸、显式分页、颜色、页眉页脚，但不做自动分页。 | 轻量近似预览选 docx-preview 0.4.1；自动分页是硬要求时，评估浏览器 LibreOffice WASM → PDF。 |
| 二进制 DOC：内容可读 | **有条件可行。** WASM Office 引擎能够读取本轮 Word 97 类及 Word 6/95 样例；较小的文本解析器只能降级读取部分 DOC。 | 需要图片和表格时选 LibreOffice WASM 技术路线；office-oxide-wasm 0.1.8 仅适合作为明确标注的部分正文提取候选。 |
| 二进制 DOC：版式还原 | **有条件的分页预览可行；完整保真未证实。** 本轮图片、表格、页眉页脚、分页和补字体后的中文可见。 | 浏览器 Worker 中用 LibreOffice WASM 转 PDF，再在浏览器显示。存在资源、字体、部署及封装授权条件，不能作为零配置轻量组件直接交付。 |

**状态边界：** 已完成本轮技术可行性调查和有限样例验证，可用于决策。未完成生产级跨浏览器/真实业务文件/与 Microsoft Word 对照的完整验收。对“任意文件都完整保真”的结论是**证据不足**，不是证明所有纯前端方案不可行。

### 本报告对两档能力的定义

- **内容可读**：主要文字有序可读，关键图片和表格信息可以查看；允许字体、换行和分页变化。仅抽出正文而遗漏图片/表格结构，单独称为“文本降级”，不视为完整内容预览。
- **版式还原**：进一步保留页面尺寸、分页、字体样式、图片/表格布局、页眉页脚。有限样例的页面结构可验证；是否达到 Word 的相同换行、页码、浮动定位，需要 Word 导出的基准 PDF/截图及容差标准。
- 二进制 DOC 以 CFB/OLE、`WordDocument` 流及 FIB 字段确认，不能凭扩展名或“Word 支持”判断。RTF/HTML 改名为 `.doc` 不计入 DOC 支持。

证据标记：**[实测]** 本轮 Chromium 实验；**[源码]** 实际阅读代码；**[资料]** 官方仓库/包/格式文档声明；**[未验证]** 未获得对应实验证据。上游测试宣传不计为本轮实测。

## 2. 仓库架构与接入约束

已阅读：

- [`package.json`](../../package.json)：ESM 包，React/ReactDOM peer `>=16.9.0`，开发版本 19.2.4；现有依赖包含 react-pdf、pdfjs-dist、WASM 邮件解析器、ExcelJS/Univer。
- [`src/index.tsx`](../../src/index.tsx)：分别导出 PdfView、MsgView、ImageView、ExcelView，没有 Word 导出。
- [`rslib.config.ts`](../../rslib.config.ts)：Rslib，`target: web`；有独立 HEIC Worker 入口和 WASM 静态资源复制先例。
- [`src/msg-view/MsgView.tsx`](../../src/msg-view/MsgView.tsx)：`url/fileName/leftDom`，浏览器 fetch、加载状态、工具栏、正文容器。
- [`src/pdf-view/PdfView.tsx`](../../src/pdf-view/PdfView.tsx)：可复用 PDF 展示思路，但 `ispdf` 按 URL 后缀判断，普通 `blob:` URL 无法直接通过；Worker、CMap/WASM 当前指向 CDN。

**架构结论 [源码/推断]：**

1. Mammoth 和 docx-preview 都不是 React 专属库，可以在挂载后的独立 DOM 容器中使用，不需要另一个 React renderer。需隔离 React 管理的节点与第三方生成的子树。
2. 按现有 API 风格可规划独立 Word 预览入口，但 DOCX 和 DOC 应有不同的格式识别/引擎选择；不要一律交给 ZIP 解析器。
3. 未来接入应处理 URL 变化时的旧任务结果、卸载清理、Blob URL 释放、失败及不完整预览状态。大文件解析适合 Worker；docx-preview 最后的 DOM 渲染仍在主线程。
4. WASM→PDF 路线需要调整 PDF 输入契约才能接 Blob/bytes，保留原始 Word 下载与转换后 PDF 展示的区分。这是接入建议，本轮没有修改它。
5. WASM/字体/PDF Worker 可以自托管；下载静态程序资源不等于服务端转换。若要求完全离线，必须将这些资源也预缓存或本地部署。
6. React 16.9–19、StrictMode 生命周期、SSR、Rslib 产物和宿主项目集成均**未实测**；框架无关 API 不能代替 React 版本验收。实验 PDF.js 为 5.6.205，仓库固定的 pdfjs-dist 是 5.3.31，不能据此声称现有 PdfView 已适配。

## 3. 候选方案比较

### 3.1 主候选

| 候选 | 格式与内容 | 图片、表格、版式 | 浏览器/React 与性能 | 许可证及维护 |
| --- | --- | --- | --- | --- |
| **Mammoth 1.13.0** | 官方仅 DOCX；浏览器 `convertToHtml({arrayBuffer})`。真实 DOC 被拒绝 [实测]。 | PNG、合并表格、脚注、文本框本轮通过；颜色、页眉页脚和分页在样例输出中未保留。官方明确重语义、不复制版式，表格边框忽略。 | Chromium 通过；提供 browser bundle，无 React 绑定。其他浏览器及大文件上限未测。整体 ZIP/XML 解析，可能有高 CPU/内存输入，官方建议隔离及超时。 | BSD-2-Clause；npm 最新发布 2026-09-26；仓库最近提交 2026-10-16。 |
| **docx-preview 0.4.1** | DOCX→DOM；真实 DOC 被拒绝 [实测]。 | PNG、合并表格、中文、颜色、显式分页、页眉页脚通过。**200 段自动流排只有一个长页面**。文档说明不实现实时自动分页，字段/TOC 有限制，部分功能 experimental。 | Chromium 通过，DOM 命令式 API；只承诺 `renderAsync` 稳定。`ignoreLastRenderedPageBreak` 默认 true；设 false 只是利用文件里的旧分页标记，不是重新排版。 | Apache-2.0；npm 2026-09-21；仓库最近提交 2026-11-24。 |
| **office-oxide-wasm 0.1.8** | 声明 DOCX/DOC 等六格式；本轮部分 DOC 正文可读，但 Word6/95 静默空结果。 | 已发布包的 DOC 无表格结构和图片；标题有重复/启发式误判。DOCX 图片生成 `<img>` 但未解码，脚注/文本框内容缺失。**本轮不选作完整预览。** | 浏览器 `/web` 子路径需要 `await init()`；同步提取后调用 `free()`。无需 LO 那种线程隔离，但需要 WASM 资源加载。React 无关。 | MIT OR Apache-2.0；npm 0.1.8 发布于 2026-07-22。源码主线已经到 core v0.1.17（2026-11-10），不能把主线新能力算到旧发布包。 |
| **LibreOffice WASM + serverless-office-converter 源码封装** | 本轮 DOCX、真实 DOC、Word6/95→PDF 均成功；转换发生在浏览器 Worker。 | PNG、表格线/结构、显式及自动分页、页眉页脚可见；原资源包缺 CJK 字体，补 Noto 后中文恢复。没有 Word 参考版式，不能声称像素一致。 | Chromium 实测；上游声明当前桌面 Chrome/Edge/Firefox/Safari，本轮只证实 Chromium。需要 Worker、SharedArrayBuffer、跨源隔离、HTTPS/localhost；引擎按任务串行。 | LO core MPL-2.0，xz 解码器 MIT；**封装仓库没有根 LICENSE，package.json 无 license，README 的授权说明仅明确指向 LO runtime**，封装代码授权待确认。仓库最后提交 2026-11-08。 |

**版本差异特别说明：** office_oxide 的 `v0.1.8/src/convert_doc.rs` 是将文本逐行转换、启发式猜标题；当前主线 `convert_doc.rs` 已出现结构化表格、子文档和图片处理。两者源码都查阅过。npm WASM 二进制与 Rust tag 的可复现构建对应关系未核验，实际支持以本轮固定 npm 产物为准，不用主线源码覆盖失败结果。

### 3.2 补充路径及排除依据

- **word-extractor 1.0.4**：官方支持 DOC/DOCX 文本提取，MIT，npm 最新发布 2021-07-26。定位 Node.js，使用 Buffer，并有 `require('fs')` 文件读取代码。浏览器适配需要剥离/替代 Node 依赖；本轮未做移植，也没有图片/排版渲染证据。因此不作为可直接接入的浏览器 viewer；不是宣称它绝对无法移植。
- **ZetaJS / ZetaOffice**：官方提供浏览器 LibreOffice/UNO 及 convertpdf 示例；ZetaJS LICENSE 为 MIT，底层 Office、字体等仍各有授权。作为授权更明确的后续集成入口值得评估，但**本轮没有运行该发行版**，不能继承另一个 LO build 的实测结果和资源大小。
- **NativeDocuments docx-wasm**：包描述声明 DOC/DOCX→PDF，客户端仓库有浏览器运行示例；需要开发凭据/商业许可，开发密钥会周期联网，README 标注完整离线仍 TODO。npm 最新为 2019-06-25 的 `2.2.13-1561490777`，授权为 `SEE LICENSE IN license.txt`。没有凭据/当前条款，未实测，不推荐作为当前可交付方案；历史发布时间不等于证明厂商已停止维护。
- **Alpaq92/JSDoc**：搜索索引宣称二进制 DOC 浏览器解析，但实际 clone 返回 Repository not found、README 请求 404，无法审计源码/授权/样例。仅记录为不可核实线索，未纳入可行性依据。
- 第三方在线 Office iframe、服务端 LibreOffice 转换不满足本 Goal，不作为支持路径。

## 4. 样例来源与格式确认

证据包：[`word-preview-evidence.tar.gz`](./word-preview-evidence.tar.gz)，校验文件：[`SHA256SUMS`](./SHA256SUMS)。解包后的 `evidence/fixtures.json` 记录来源链接、大小、SHA-256、魔数和 DOCX 部件；`results.json.docValidation` 记录二进制 DOC 流、FIB 和摘要。

| 样例 | 来源/授权 | 覆盖范围 |
| --- | --- | --- |
| `rich.docx` | 实验原创内容及 PNG，CC0；`prepare.mjs` 用 docx 9.16.2 生成 | 英文、中文、红色加粗、列表、PNG、两列合并表格、显式分页、页眉页脚 |
| `auto-pages.docx` | 实验原创，CC0 | 200 段、约 8.8 万字符，无显式分页；ZIP 仅约 10.7 KB，不能代表大图片文件 |
| `rich-lo.doc` | 同一原创内容；**浏览器** LO WASM 从 `rich.docx` 导出 | 对照性 DOC 样例；与转换引擎同源，不能单独证明真实 Word DOC 兼容性 |
| `simple-table.doc` | Apache POI 测试数据，保留 Apache-2.0 LICENSE/NOTICE | 文件正文说明由 Word 97 SR2 创建，2 行×3 列表格和前后正文 |
| `PngPicture.doc` | 同上 | 独立来源 DOC 图片（含上游测试 logo，不作为自有素材使用） |
| `HeaderFooterUnicode.doc` | 同上 | 两页、页眉页脚、欧元/英镑及法文字符 |
| `Word6.doc`、`Word95.doc` | 同上 | 更早版本的二进制 DOC；作为额外兼容性探测 |
| `strict-format.docx`、`footnotes.docx`、`text-box.docx` | Mammoth 测试数据，保留 BSD-2-Clause LICENSE | OOXML Strict 简单文本、脚注、文本框 |
| `fake.doc`、`broken.docx` | 实验原创 | RTF 改后缀、无效 ZIP 的负向对照 |

Apache POI 固定提交：`52401ba0d834014c098a60873f24022ee401df3f`；Mammoth fixture 固定提交：`5171a9072f8b7343ab1c9ed3a15d6d372cb59b67`。

**格式确认 [实测]：**

- 有效 DOCX 以 JSZip 打开并确认 `word/document.xml` 等部件，不仅检查 `PK`。
- 6 个有效 DOC 均为 `d0cf11e0a1b11ae1` CFB 签名，并存在 `WordDocument` 流。
- `simple-table.doc` / `HeaderFooterUnicode.doc` FIB `wIdent=a5ec, nFib=c1`；`PngPicture.doc` / `rich-lo.doc` 为 `a5ec/101`；Word6/95 为 `a5dc/65`。旧版本样例并没有伪装成 OOXML。
- POI 文件名只是来源标签，版本判断同时保留二进制字段。没有用 DOCX 改后缀冒充 DOC。

**未覆盖：** 加密、损坏的真实 Office 容器、复杂域/目录、修订批注、公式、SmartArt、嵌入 OLE、WMF/EMF、浮动环绕、多栏、跨页合并表格、复杂分节、RTL、罕见中文字符、超大图像和长时间多次打开等。

## 5. 浏览器实验结果

环境：macOS arm64；Node v20.20.2；Playwright 驱动 Chromium **153.0.8010.12**，无头模式。基础视口 1300×1000，字体修复实验 1000×950。

### 5.1 DOCX

- `rich.docx`：
  - **docx-preview**：2 个页面容器，约 793.72×1122.53 CSS px；1 个表格，首格 `colSpan=2`；PNG 成功解码（原图 64×32）；中文正确；红色 `rgb(204,0,0)`、粗体 700；页眉页脚可见。
  - **Mammoth**：正文、中文、列表、表格及 PNG 可读；红字变黑，保留加粗；没有页面容器，页眉页脚未输出。符合内容模式，不符合版式模式。
  - **oxide**：表格存在；图片标签有但 `naturalWidth=0`、src 为空，不能以“1 个 img”判成功。
- `auto-pages.docx`：Mammoth 和 docx-preview 的 200 个 `PARA-000`～`PARA-199` 标记都在；docx-preview 只有一个高 **21792 px** 的页面容器，LO 输出 **17 页**。这是自动分页缺失的具体反例，17 页不是 Word 正确页数的证明。
- Strict 简单样例：三者都显示 `Test`；不能扩大为所有 Strict 文件完整支持。
- 脚注和文本框：Mammoth/docx-preview 保留样例内容；oxide 脚注仅剩 `Ouch.`，文本框为空。
- 实际 DOC 传入 Mammoth/docx-preview：均报 ZIP 错误；无效 DOCX 也被拒绝。

### 5.2 二进制 DOC

| 样例 | office-oxide-wasm 0.1.8 | LibreOffice WASM→PDF |
| --- | --- | --- |
| `simple-table.doc` | 正文与单元格文字存在，但没有 table，结构扁平化 | 一页；截图有 2×3 表格线与各单元格，前后正文可见 |
| `PngPicture.doc` | 只剩文本，没有图片；HTML 出现标题重复 | 一页；PDF image operator 1，截图实际有图片 |
| `HeaderFooterUnicode.doc` | 主要正文可读，页眉页脚丢失 | 两页；页眉、页脚和 £/€/法文可读 |
| `Word6.doc` / `Word95.doc` | **API 不抛异常，但文本为空，判内容失败** | 各一页，有真实正文；Word95 有不同颜色的文字 |
| `rich-lo.doc` | 中文正文可提取；表格扁平，图片和页眉页脚丢失 | 两页，PNG、合并表格、页眉页脚可见；中文需补字体 |

### 5.3 字体问题与修复实验

第一次 LO 转换 `rich.docx` 和 `rich-lo.doc`：

- PDF 页面中文位置基本空白；PDF.js 提取的中文映射也异常，出现重复“中”。
- 上游 `build/data-exclude.txt` 明确剔除了 `Noto*` 等字体；不能用浏览器系统自带中文字体推定 WASM 内的排版引擎也能访问它。

第二轮仅在隔离实验静态资源中增加 **NotoSansCJKsc-Regular.otf**：

- 字体来自 Noto 官方仓库固定提交，SIL OFL-1.1，16,437,364 bytes，SHA-256 见 `font-check.json`。
- `font-check.cjs` 将字体加入实验返回的 `soffice.data`/metadata，原下载引擎文件未覆盖；没有修改组件库或引擎算法。
- 两种格式的 PDF 均正确显示并提取 `中文测试：你好世界`，保持 2 页及 1 张图。
- 这只证明此样例的字体缺失可修复，不保证所有 CJK、原文指定字体、字形度量或换行都一致。

### 5.4 纯前端边界

- 实验服务器只有静态 **GET** 路由；文件 bytes 通过 Playwright 本地传入页面，转换由页面/Worker 执行。
- 浏览器路由阻断所有非本地 origin；主实验静态服务器记录 29 次 GET，无上传接口。
- 程序资源加载后 `context.setOffline(true)`：Mammoth、docx-preview、oxide 仍处理 DOCX；LO 仍产出 PDF。补字体实验中，断网后的真实 DOC→PDF 也成功。
- Python 只解压静态 WASM 资源；Node 只生成原创 DOCX、检查容器、保存证据、托管静态文件。没有用 Node/本地桌面 LibreOffice 代替浏览器转换。
- 这些网络结果针对本轮样例，未证明含外链图片/HTML 的所有文件都绝不发起外部请求；未来接入仍需明确外链资源策略。

### 5.5 性能与资源成本

本机单次观察值，不是 benchmark/P95/移动端指标：

| 项目 | 观察 |
| --- | --- |
| rich DOCX DOM 解析/渲染并等图片解码 | docx-preview 约 18.0 ms；Mammoth 约 5.6 ms |
| 200 段 DOCX | docx-preview 约 20.0 ms；Mammoth 约 17.1 ms；LO 转 PDF 约 122 ms，不含 PDF 页面渲染 |
| LO 普通 DOC 转 PDF（已启动） | 本轮约 11.7–38.1 ms；rich DOCX 约 88.1 ms |
| 补 CJK 后第一次 rich DOCX 转换 | 约 422 ms；随后 rich DOC 约 37.7 ms |
| LO 引擎启动 | 本机 loopback、**已提前解压资源**约 628 ms；不包含生产网络下载/xz 解压，不能当作首访指标 |
| docx-preview min + JSZip min | 原文件合计 173,308 B；分别 gzip 合计约 49,108 B |
| Mammoth browser min（含依赖） | 405,060 B；gzip 约 100,376 B |
| oxide WASM（不含 JS glue） | 1,047,437 B；gzip 约 481,151 B |
| LO 发布资源 manifest | xz 合计 29,703,608 B；WASM 94,511,770 B，data 51,010,084 B；CJK 字体为额外资源 |

上游声明此 LO build 预留约 1 GB WASM 内存，部分手机无法分配；本轮没有测进程峰值 RSS。DOM 方案也不是流式 Office viewer：ZIP 解压、HTML/图片字符串、DOM 和 Blob 会叠加占用内存。图片多、大表格、巨量节点、ZIP 解压膨胀、频繁切换均未建立阈值，不能从 10 KB 压缩文本样例推导“支持任意大文件”。

控制台保留了 LO 的 `__syscall_mprotect` 和 Embind 实例清理警告；本轮转换完成，但长时间反复使用的资源回收没有验证。

## 6. 选型与接入建议

### 推荐顺序

1. **默认先做 DOCX 近似预览：docx-preview；明确把效果叫作近似预览。** 若主要需求是内容检索、移动端流式阅读，使用 Mammoth 的语义 HTML 更合适。不要默认同时把两套引擎打进首次加载包。
2. **DOC 完整内容/分页需求单列为重型可选能力。** 浏览器 LibreOffice WASM→PDF 的技术路径已得到证据，但先确认授权清晰的发行版/封装、静态资源部署、字体与宿主跨源隔离条件。当前测试封装适合证明技术路径，不能未经授权澄清直接作为可分发依赖。
3. **若宿主不接受大资源或 COOP/COEP，DOC 只能明确降级或暂不支持。** office-oxide-wasm 0.1.8 不能宣传成 DOC viewer；空结果不能当作空文档成功。仅正文降级时优先使用 `plainText()`，避免已观察到的启发式 HTML 标题误判。
4. **若要求与 Word 完全相同的版式、全浏览器且零部署要求，当前不能给出满足约束的已验证选型。** 不把后端/在线预览偷偷加入兜底。

### 建议的未来接入边界（未实施）

- 输入先识别 ZIP+OOXML / CFB+WordDocument / 其他；明确旧 Word6/95 范围，加密与损坏文件返回可解释错误。
- 提供“近似排版 / 内容阅读 / 部分文本”效果说明，记录引擎、版本、解析消息及降级原因。
- 按需加载，WASM Worker 任务串行和超时，避免主界面等待期间卡死；异常后可以重建隔离 Worker。
- PDF 输出通过 Blob/bytes 接入已有 PDF 展示层，同时下载仍指向源 Word 文件。自托管 PDF Worker、字体/CMap 等资源后再验证离线模式。
- HTML 输出有真实安全契约：Mammoth 官方明确**不清洗 HTML**；接入应清洗链接/HTML 或使用受控隔离容器。docx-preview 支持 altChunk，按需求关闭或隔离。此项来自候选官方说明，不是额外审批流程。
- COOP/COEP 是宿主页级部署条件，不是普通 React prop；需要检查跨源资源、嵌入方式和宿主既有 Service Worker。实验直接发送 headers，没有测试上游 Service Worker 自行隔离方案。

## 7. 复现

优先使用证据包中的固定样例，避免重新生成 ZIP 时间戳影响 hash。

```sh
# 在组件库外的空临时目录解包；下面的命令均在该临时目录执行
tar -xzf /path/to/word-preview-evidence.tar.gz
npm ci

# 精确恢复本轮测试的 LO 静态引擎及封装
git clone https://github.com/Skitionek/serverless-office-converter.git lo-converter
git -C lo-converter checkout 510d93b5ff884736c7b5c1ea446264dccf118adf
python3 unpack-runtime.py

# 环境已全局安装 Playwright/Chromium；无需在线预览服务
NODE_PATH=$(npm root -g) node experiment.cjs
NODE_PATH=$(npm root -g) node font-check.cjs
node check-evidence.cjs
```

`experiment.cjs` 自动监听随机 localhost 端口并在结束时关闭；重跑会覆盖解包目录里的结果，先复制原证据以便对照。字体检查首次会从固定官方 URL 下载字体到本地，随后处理文件时不需要外部网络。

可选重建原创 DOCX/下载源样例：先将 docxjs、mammoth-source、office-oxide-source、lo-converter 四个源码仓库检出 `evidence/versions.json` 的提交，再运行 `node prepare.mjs`。这会更新采集时间、npm 当前元信息和生成文件；**重现本次结果不需要此步**。锁文件固定实验运行依赖。

证据目录：

- `results.json`：27 次 DOM/内容调用、8 次 LO→PDF、容器确认、环境、离线结果。
- `font-check.json`：字体来源/hash、两次修复后 PDF、真实 DOC 断网转换。
- `preview-* / mammoth-* / oxide-*.json`：完整 HTML、文本、可用 IR、图片解码、分页和错误。
- `*.png`、`*.pdf`：截图及浏览器生成的 PDF；`lo-*` 是未补字体，`font-fixed-*` 是补字体后。为控制仓库体积，未打包 200 段样例的四张超长 PNG；其完整 PDF、DOM/文本和测量结果均保留，运行实验可重建 PNG。
- `fixtures.json`、`versions.json`、`console.json`、`requests.json`、LICENSE/NOTICE：来源、锁定版本、警告及请求日志。
- `checks.json`：15 项证据一致性断言通过，**包括确认候选失败反例**，不表示所有候选通过功能验收。
- `experiment.cjs`、`harness.html`、`font-check.cjs`、`prepare.mjs`：完整最小实验；不是组件库实现。

## 8. 尚未解决的问题与继续条件

| 未决问题 | 已尝试/现有证据 | 解除条件 |
| --- | --- | --- |
| 是否达到业务要求的“版式还原” | 原创 OOXML、独立 POI DOC、截图/页面结构/文本均有证据；缺少 Word 权威对照 | 提供有权使用的代表性 DOC/DOCX、原始字体及 Word 导出 PDF；定义分页、换行、定位可接受偏差 |
| 当前 LO 封装能否合法作为库依赖发布 | 已查根目录、package.json、README；仅明确 core/runtime 授权 | 封装作者明确许可；或选授权明确的 ZetaJS/自建适配并重新验证 |
| 目标浏览器及设备能否承担资源成本 | 仅 macOS Chromium，单次小样例；上游兼容性声明另列 | 确定 Chrome/Edge/Firefox/Safari/iOS/Android 最低版本、首屏预算、最大文件/图片量及内存预算，再做对应实验 |
| NativeDocuments 等商业路线 | 已查 README/包元数据；无开发凭据及现行条款 | 如继续评估，需有效试用许可和允许的离线授权方式 |
| office_oxide 主线改进是否可替代重型引擎 | 主线源码有新特性，npm 0.1.8 已实测有缺失 | 等可追溯的新 WASM 发布，或受控构建后独立验证；不能用主线宣传替代二进制验收 |

本轮在上述证据边界停止扩展验证。业务文件保真、非 Chromium 和封装授权问题均未解决，报告不宣称它们已经完整验证。

## 9. 一手资料与源码索引

所有网页/包查询日期为 2026-11-30；可变页面用于背景，实验版本以锁文件和固定 commit 为准。

1. Microsoft [MS-DOC 二进制格式定义](https://learn.microsoft.com/en-us/openspecs/office_file_formats/ms-doc/ccd7b486-7881-484c-a137-51170af7cc22)。
2. docx-preview [README/API/分页限制](https://github.com/VolodymyrBaydalka/docxjs/blob/c533f383069008d4a1e05c6171ef8777fd078385/README.md)、[HTML renderer 源码](https://github.com/VolodymyrBaydalka/docxjs/blob/c533f383069008d4a1e05c6171ef8777fd078385/src/html-renderer.ts)、[npm 元信息](https://registry.npmjs.org/docx-preview)。
3. Mammoth [README/支持范围/安全契约](https://github.com/mwilliamson/mammoth.js/blob/791a189230977143cde64dbf9f1d24dce96ac8a1/README.md)、[转换源码](https://github.com/mwilliamson/mammoth.js/blob/791a189230977143cde64dbf9f1d24dce96ac8a1/lib/document-to-html.js)、[npm 元信息](https://registry.npmjs.org/mammoth)。
4. office-oxide-wasm [npm 元信息](https://registry.npmjs.org/office-oxide-wasm)、[v0.1.8 DOC 转 IR](https://github.com/yfedoseev/office_oxide/blob/v0.1.8/src/convert_doc.rs)、[当前主线 DOC 转 IR](https://github.com/yfedoseev/office_oxide/blob/5f4ce46a4e66ea5159b0728d06936de287d507c6/src/convert_doc.rs)。
5. LO 测试封装 [README/范围及限制](https://github.com/Skitionek/serverless-office-converter/blob/510d93b5ff884736c7b5c1ea446264dccf118adf/README.md)、[Worker 的浏览器内文件系统和消息流](https://github.com/Skitionek/serverless-office-converter/blob/510d93b5ff884736c7b5c1ea446264dccf118adf/web/office-converter/engine-worker.js)、[UNO 转换](https://github.com/Skitionek/serverless-office-converter/blob/510d93b5ff884736c7b5c1ea446264dccf118adf/web/office-converter/lo-thread.js)、[资源 manifest](https://github.com/Skitionek/serverless-office-converter/blob/510d93b5ff884736c7b5c1ea446264dccf118adf/web/office-converter/lo/manifest.json)、[剔除字体的构建配置](https://github.com/Skitionek/serverless-office-converter/blob/510d93b5ff884736c7b5c1ea446264dccf118adf/build/data-exclude.txt)。
6. [ZetaJS 官方 README](https://github.com/allotropia/zetajs)、[MIT LICENSE](https://github.com/allotropia/zetajs/blob/main/LICENSE)、[convertpdf 示例](https://github.com/allotropia/zetajs/tree/main/examples/convertpdf)、[LibreOffice WASM 构建说明](https://git.libreoffice.org/core/+/refs/heads/master/static/README.wasm.md)。
7. word-extractor [官方说明](https://github.com/morungos/node-word-extractor)、[文件系统代码](https://github.com/morungos/node-word-extractor/blob/8480e3dc063ab1057d928ed54a125cc1fe7cb19f/lib/file-reader.js)、[npm 元信息](https://registry.npmjs.org/word-extractor)。
8. NativeDocuments [客户端说明及凭据/离线要求](https://github.com/NativeDocuments/docx-wasm-client-side)、[包元信息](https://registry.npmjs.org/@nativedocuments/docx-wasm)。
9. Apache POI [测试文件目录](https://github.com/apache/poi/tree/52401ba0d834014c098a60873f24022ee401df3f/test-data/document)、[LICENSE](https://github.com/apache/poi/blob/52401ba0d834014c098a60873f24022ee401df3f/legal/LICENSE)、[NOTICE](https://github.com/apache/poi/blob/52401ba0d834014c098a60873f24022ee401df3f/legal/NOTICE)。
10. Noto CJK [字体原文件](https://github.com/notofonts/noto-cjk/blob/f8d157532fbfaeda587e826d4cd5b21a49186f7c/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Regular.otf)、[OFL LICENSE](https://github.com/notofonts/noto-cjk/blob/f8d157532fbfaeda587e826d4cd5b21a49186f7c/Sans/LICENSE)。
