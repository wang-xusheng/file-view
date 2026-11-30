# word-pdf-lite

在浏览器内把 DOCX 或二进制 DOC 转为 PDF。Rust 适配器使用 [WordCraft v0.19.1](https://github.com/storytold/wordcraft/tree/5d658dc033f3139926839bffd6ae0eef558c210c) 的导入、字体、分页和 PDF 模块。来源与依赖许可随包保存在 `third-party-licenses.tar.gz`。

在工作区根目录运行 `pnpm run build:word`。`dist/` 可作为同源静态目录部署。Worker 和默认的 `init()` 加载经 `wasm-opt -Oz` 优化的 `word_pdf_lite_bg.wasm.gz`，使用浏览器的 `DecompressionStream` 解压，不需要服务器开启 gzip。独立转换包保留原始 `.wasm` 供显式初始化；React 组件包只分发压缩版。

旧版 `.doc` 解析器由 Cargo 从 [craft-libs fork 的固定提交](https://github.com/wang-xusheng/craft-libs/commit/f451adaf38aecc4ab5e8a89f9cd2e7992c553bc9) 获取。该分支基于 WordCraft 使用的 `93dac78`，集成了上游 [#1855（Data 流行属性）](https://github.com/storytold/craft-libs/pull/1855)、[#1856（逐行列宽）](https://github.com/storytold/craft-libs/pull/1856)、[#2414（纵向合并）](https://github.com/storytold/craft-libs/pull/2414) 和[组合回归用例](https://github.com/storytold/craft-libs/pull/4413)。当 WordCraft 升级到包含这些修复的上游版本时，可移除 `Cargo.toml` 中对应的 Git 补丁。

```js
const worker = new Worker('/vendor/word-pdf/worker.js', { type: 'module' });
worker.onmessage = ({ data }) => {
  if (data.ok) {
    const pdf = new Blob([data.pdf], { type: 'application/pdf' });
    // 将 pdf 交给预览器。
  } else {
    console.error(data.error);
  }
  worker.terminate();
};
const bytes = await file.arrayBuffer();
worker.postMessage({ id: 1, type: 'convert', bytes }, [bytes]);
```

Worker 默认在缺字时才请求同源的 `fonts/index.json` 和覆盖这些字符的字体。CJK 字体以 WOFF2 分片：GB 2312 一级常用字与常用标点在同一片，其余字符按码点分组。所需分片在同一 Worker 内复用。独立部署转换器时可用 Node.js 生成字体目录，例如：

```bash
node packages/word-pdf-lite/prepare-fonts.mjs /path/to/public/vendor/word-pdf/fonts CJK Thai Arabic
```

也可以向 Worker 发送 `type: 'font'`、`name`、`bytes`（ArrayBuffer）预加载指定字体，或在转换消息中设置 `autoFonts: false` 禁用自动下载。不需要内置 Worker 的调用方可以 `import init, { addFont, convertToPdf } from 'word-pdf-lite'`。React 组件用法和格式限制见 [WordView 文档](../file-view/docs/WordView.mdx)。
