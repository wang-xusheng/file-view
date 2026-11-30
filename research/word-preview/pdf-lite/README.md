# DOC / DOCX → PDF 轻量 WASM 实验包

[下载自动补字体版 `word-pdf-lite-0.2.0.tgz`](word-pdf-lite-0.2.0.tgz)（[旧版 0.1.0](word-pdf-lite-0.1.0.tgz)）。无需安装 WordCraft、启动编辑器或配置跨源隔离。基于 WordCraft v0.19.1，直接调用 Rust 导入、字体、分页和 PDF 导出代码；未链接 `wordcraft-engine`、egui 或 wgpu。包内提供 ESM、TypeScript 声明、WASM、模块 Worker、第三方声明及重建源码。

| 体积（十进制） | 官方浏览器编辑器 | 本包 |
| --- | ---: | ---: |
| WASM 原始 | 71.11 MB | 16.32 MB |
| 同一 gzip 口径 | 24.68 MB | 6.00 MB |

仅比较 WASM，gzip 减少约 **76%**；启用 HTTP 压缩后才有相应传输收益。另有约 10 KB 未压缩 JS。默认带基础西文字体；完整简中 Noto 字体另需 16.44 MB 原始文件，可在 Worker 生命周期内只加载一次。没有内嵌可选的 `craft-i18n` 语言包或 `craft-fonts` 字体集；依赖树仍含布局所用的 `craft-proof`。自动断字、字体度量及分页不能假设与完整版完全相同。

## 浏览器使用

**自动补字体（0.2.0 Worker 默认开启）**：在部署机上解包，准备同源 `fonts/` 静态目录。下面的命令部署中日韩共用的 CJK SC 字体、泰文字体和阿拉伯文字体；省略末尾三个参数则准备全部 21 个候选字体。GitHub 下载仅发生在部署阶段。

```sh
python3 -m pip install fonttools   # 部署机 Python 虚拟环境
python3 package/prepare-fonts.py /path/to/public/vendor/word-pdf/fonts CJK Thai Arabic
```

将 Worker 和 WASM 放在 `fonts/` 的上一级目录。转换时先用已加载字体排版：字形齐全则不请求字体或索引；缺字时才取 `fonts/index.json`，按字体真实字符映射选择覆盖缺字最多的字体，同分选较小者，安装后重试。只请求静态文件名，不发送正文。成功安装的字体在同一 Worker 内复用；跨 Worker 靠静态资源 HTTP 缓存。网络失败会返回错误，可重新提交；目录没有相应字形则保留缺字错误。下载单位是整份字体，不是逐字子集；CJK SC 不能保证所有地区惯用字形或罕见字。

**字体保真**：自动补的是缺失字形，不是 Word 指定的字体。实测指定 `w:eastAsia="宋体"` 的「宋体测试」，未提供宋体时，PDF 中实际字体为 `FZVGAJ+NotoSansCJKsc-Regular`（子集）。要保留原字体，应在转换前用 `font` 消息加载有相应授权的原字体，并确保文档字体名能匹配；不能等某个字缺失才判断是否用了正确字体。

将 `.tgz` 中 `package/` 下的 `worker.js`、`word_pdf_lite.js`、`word_pdf_lite_bg.wasm` 放入同一静态目录，例如 `/vendor/word-pdf/`（WASM MIME 为 `application/wasm`）。也可以用包管理器从本地 `.tgz` 安装；打包器需保留 WASM 和字体目录的相对 URL。下面是单文件调用，`file` 是浏览器 `File`；启用自动补字时不必传 `fontFile`。仍可手工提供指定字体，或用 `{type:'convert', id, bytes, autoFonts:false}` 禁止补字联网。多文件场景可以复用同一 Worker，按 `id` 分发响应。

```js
async function toPdf(file, fontFile) {
  const worker = new Worker('/vendor/word-pdf/worker.js', { type: 'module' });
  function send(id, type, bytes, name) {
    return new Promise((resolve, reject) => {
      worker.onerror = event => reject(new Error(event.message));
      worker.onmessage = ({ data }) =>
        data.ok ? resolve(data.pdf) : reject(new Error(data.error));
      worker.postMessage({ id, type, name, bytes }, [bytes]);
    });
  }
  try {
    if (fontFile) await send(1, 'font', await fontFile.arrayBuffer(), fontFile.name);
    const pdf = await send(2, 'convert', await file.arrayBuffer());
    return new Blob([pdf], { type: 'application/pdf' });
  } finally {
    worker.terminate();
  }
}
```

自有 Worker 也可以直接 `import init, { addFont, convertToPdf } from './word_pdf_lite.js'`；`await init()` 后可选 `addFont('name.otf', fontUint8Array)`，再调用同步的 `convertToPdf(docUint8Array)` 取得 PDF `Uint8Array`。转换错误会抛异常。销毁 Worker 会释放实例和已添加的字体。

## 验证与边界

在 macOS Chromium 153 的普通同源静态站，用 Playwright 驱动**独立模块 Worker**，取得 PDF 后用 PDF.js 读取所有页面。0.2.0 的 21 次转换及字体请求记录在包内 `build-source/smoke-results.json`：英文和法文带重音文字均为零请求；二进制 DOC 触发中文字体，模拟 HTTP 503 后重新提交成功；中英泰混排只追加泰文字体（37,752 bytes），后续文档不重复请求；不在目录中的码点仍报错。

- `rich.docx` / `rich-lo.doc`：关闭自动补字且缺字时拒绝导出；加载 Noto 后两种格式都得到 2 页，中文、页眉页脚、合并单元格文字、第二页标记和图片操作保留。缺字负例单独测试的是 DOCX。
- 自动分页：20 页，全部 200 段标记按序保留，与[官方 Web 包](../WORDCRAFT.md)本轮页数一致。另测独立 DOC 图片、表格单元格内容、两页页眉页脚、Word6 正文及 DOCX 脚注、文本框、Strict OOXML。
- 东亚编码 Word95 样例、损坏的 DOCX 和改名为 `.doc` 的 RTF 均返回错误。只接入二进制 DOC 和 DOCX 读入器，没有 RTF 回退、密码接口或 altChunk 外部格式导入器。
- 转换器拒绝检测到的缺字形或缺图；这不等于完整兼容性检查。未测 Word 权威视觉基准、Safari/Firefox、移动端、峰值内存或超大文件。

## 重建与复测

解压 `.tgz` 后，`package/build-source/` 中有适配器源码及 `Cargo.lock`。实际使用 `rustc 1.98.0`、`wasm-bindgen-cli 0.2.129`。准备对应 CLI 和 `wasm32-unknown-unknown` target；不设置 `CRAFT_FONTS_DIR` / `CRAFT_I18N_DIR`。从该目录执行：

```sh
git clone --depth 1 --branch v0.19.1 https://github.com/storytold/wordcraft.git wordcraft
git -C wordcraft rev-parse HEAD  # 5d658dc033f3139926839bffd6ae0eef558c210c
cargo build --locked --release --target wasm32-unknown-unknown
wasm-bindgen --target web --out-dir .. target/wasm32-unknown-unknown/release/word_pdf_lite.wasm
```

沿用[首轮实验](../README.md)的 `fixtures/` 和 `node_modules/`，先用 `prepare-fonts.py` 准备字体目录（至少 `CJK Thai`），可在 `build-source/` 复测：`WORD_PDF_PKG_DIR=.. WORD_FONT_DIR=/absolute/path/to/fonts WORD_EVIDENCE_DIR=/absolute/path/to/previous-experiment NODE_PATH=$(npm root -g) node smoke.cjs`。组件库没有引入运行时依赖。
