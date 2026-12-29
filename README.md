# file-view

[在线示例](https://wang-xusheng.github.io/file-view/) · [在线沙盒](https://stackblitz.com/github/wang-xusheng/file-view/tree/01bb604eb09cc98a1d0b411277f4cbe661c06935/examples/react?file=src%2Fmain.jsx) · [npm 包](https://www.npmjs.com/package/@luo-luo/file-view) · [MIT 许可证](LICENSE)

`@luo-luo/file-view` 是一组 React 文件预览组件。按附件格式选一个组件，传入文件地址，就能在页面内阅读合同、查看邮件或切换工作表。Word 文档在浏览器的 Web Worker 中转为 PDF，无需部署文档转换服务。

## 支持哪些文件？

| 文件格式 | 组件与在线示例 | 可以做什么 |
| --- | --- | --- |
| PDF | [PdfView](https://wang-xusheng.github.io/file-view/PdfView.html) | 缩放、旋转、全屏阅读和下载 |
| Word（`.docx`、Word 97–2003 `.doc`） | [WordView](https://wang-xusheng.github.io/file-view/WordView.html) | 分页预览，下载 Word 原件或转换后的 PDF |
| Outlook 邮件（`.msg`） | [MsgView](https://wang-xusheng.github.io/file-view/MsgView.html) | 阅读邮件头和正文，查看附件 |
| 图片（PNG、JPEG、WebP、AVIF、HEIC 等） | [ImageView](https://wang-xusheng.github.io/file-view/ImageView.html) | 缩放、旋转；HEIC 使用 libheif 解码 |
| 表格（`.xlsx`、`.csv`） | [ExcelView](https://wang-xusheng.github.io/file-view/ExcelView.html) | 切换工作表，查看单元格样式和合并区域，或阅读 CSV 数据 |

## 在 React 项目中使用

```bash
npm install @luo-luo/file-view
# 或 pnpm add @luo-luo/file-view
```

将一个 PDF 放在应用能以 `/files/report.pdf` 访问的位置，再渲染 `PdfView`。组件占用父容器的空间，因此示例给容器设置了高度。

```tsx
import { PdfView } from '@luo-luo/file-view';
import '@luo-luo/file-view/index.css';

export default function ReportPreview() {
  return (
    <div style={{ height: '75vh' }}>
      <PdfView url="/files/report.pdf" fileName="报告.pdf" leftDom="报告预览" />
    </div>
  );
}
```

预览跨域文件时，文件服务器须允许页面读取该资源（CORS）。要预览用户刚选中的文件，可以参考[本地 Word 文件示例](https://wang-xusheng.github.io/file-view/WordView.html#选择文件)。公共属性、Blob URL 用法和运行环境要求见[组件包 README](packages/file-view/README.md)。

## 在线沙盒

[![文件阅览室预览：左侧选择样例，右侧阅读带环面插图的 Word 手记，点击进入沙盒](docs/images/reading-room.png)](https://stackblitz.com/github/wang-xusheng/file-view/tree/01bb604eb09cc98a1d0b411277f4cbe661c06935/examples/react?file=src%2Fmain.jsx)

[在 StackBlitz 中打开并编辑](https://stackblitz.com/github/wang-xusheng/file-view/tree/01bb604eb09cc98a1d0b411277f4cbe661c06935/examples/react?file=src%2Fmain.jsx) · [查看示例源码](examples/react/README.md)

从目录选择示例，打开本地附件，或点击「打开链接」粘贴文件直链。跨域链接需由文件服务器允许读取（CORS）。首次进入沙盒需要等待依赖安装。

## 开发

工作区包含三个包，依赖在根目录统一安装：

| 目录 | 职责 |
| --- | --- |
| [`packages/file-view`](packages/file-view) | React 组件、TypeScript 类型和 Rspress 示例站 |
| [`packages/msg-parser-wasm`](packages/msg-parser-wasm/README.zh-CN.md) | Rust 编写的 Outlook MSG 解析器，提供打包器和浏览器两种 WASM 入口 |
| [`packages/word-pdf-lite`](packages/word-pdf-lite/README.md) | 可独立使用的 DOC/DOCX → PDF 转换器，含 Worker 和按需加载的字体 |

从源码构建需要 Node.js 20、pnpm 10.34.5、Rust stable 和 wasm-pack 0.15.0。已安装 Rust 后，在仓库根目录运行：

```bash
rustup target add wasm32-unknown-unknown
cargo install wasm-pack --version 0.15.0 --locked
pnpm install --frozen-lockfile
pnpm run doc
```

打开终端输出的示例站地址即可调试组件。首次构建需要联网下载 Rust 依赖、WASM 构建工具和默认字体。通过 npm 使用已发布组件无需安装 Rust。

| 根目录命令 | 用途 |
| --- | --- |
| `pnpm run dev` | 构建 WASM 依赖，监听 React 组件库变更 |
| `pnpm run build` | 构建整个工作区 |
| `pnpm run build:file-view` | 构建 React 组件库及其工作区依赖 |
| `pnpm run build:msg` / `pnpm run build:word` | 单独重新构建对应的 WASM 模块 |
| `pnpm run doc:build` / `pnpm run doc:preview` | 构建静态示例站到 `packages/file-view/doc_build/`，或预览已构建的站点 |
| `pnpm run lint` / `pnpm run format` | 检查代码，或用 Prettier 写入格式化结果 |

## 开源协议

本项目的原创代码采用 [MIT 许可证](LICENSE)。第三方库和字体遵循各自的许可证；Word 转换器的依赖许可见[第三方许可归档](packages/word-pdf-lite/third-party-licenses.tar.gz)。
