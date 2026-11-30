# file-view 工作区

[![npm 版本](https://img.shields.io/npm/v/@luo-luo/file-view)](https://www.npmjs.com/package/@luo-luo/file-view) · [在线文档与示例](https://wang-xusheng.github.io/file-view/)

三个包使用 pnpm workspace 统一安装和构建：

| 目录 | 包 | 职责 |
| --- | --- | --- |
| [`packages/file-view`](packages/file-view) | `@luo-luo/file-view` | React 预览组件、Rslib 构建及 Rspress 示例站 |
| [`packages/msg-parser-wasm`](packages/msg-parser-wasm) | `msg-parser-wasm` | 从 Rust 构建 MSG 解析器；`MsgView` 通过 `workspace:*` 使用本地包 |
| [`packages/word-pdf-lite`](packages/word-pdf-lite) | `word-pdf-lite` | 独立的 DOC/DOCX → PDF 转换器、Worker 和按需字体工具 |

Word 转换器可以单独使用；现有 React 组件的导入方式不变。

基于 React 的文件预览组件库.
| 文件类型 | 内部依赖 | 预览组件 |
|--------|---------|---------|
| .pdf | react-pdf、pdf.js | PdfView |
| .msg | msg-parser-wasm | MsgView |
| .docx、.doc | word-pdf-lite | [WordView](packages/file-view/docs/WordView.mdx) |
| (.avif、 .webp、 .png、 .jpg、 .jpeg...)及.heic | fabric、libheif | ImageView |
| .xlsx、.csv | exceljs、@univerjs | ExcelView |

## 安装

```bash
npm install @luo-luo/file-view
# 或使用 pnpm
pnpm add @luo-luo/file-view
```

## 使用

```tsx
import { PdfView } from '@luo-luo/file-view';
import '@luo-luo/file-view/index.css';

<div style={{ width: '600px', height: '800px' }}>
  <PdfView
    url="https://example.com/document.pdf"
    fileName="document.pdf"
    leftDom={<span>合同预览</span>}
  />
</div>
```

## API

| 属性 | 类型 | 说明 |
|------|------|------|
| `url` | `string` | 文件地址 |
| `fileName` | `string` | 文件名，用于下载默认名称及弹窗标题 |
| `leftDom` | `React.ReactNode` | 工具栏左侧自定义内容 |

## 开发

使用 Node.js 20、pnpm 10.34.5、Rust（已验证 1.98.0）和 `wasm-pack` 0.15.0。在仓库根目录执行：

```bash
rustup target add wasm32-unknown-unknown
cargo install wasm-pack --version 0.15.0 --locked  # 尚未安装时
pnpm install --frozen-lockfile
pnpm run build     # 构建三个包；先编译 MSG，再构建依赖它的 React 库
pnpm run build:file-view  # 构建组件库及其两个 WASM 依赖
pnpm run build:msg        # MSG：pkg/bundler/ 与 pkg/web/
pnpm run build:word       # Word：packages/word-pdf-lite/dist/
pnpm run dev       # 监听模式
pnpm run doc       # 启动文档开发服务器
pnpm run doc:build # 静态站输出至 packages/file-view/doc_build/
pnpm run lint      # 代码检查
pnpm run format    # 代码格式化
```

首次构建需要联网获取 Cargo 依赖、匹配的 wasm-bindgen 工具和默认字体。组件库构建时用 Node.js 准备 Word 资源和字体索引，后续构建复用已下载的字体。两个 Rust 包分别使用各自的 `Cargo.lock`；WordCraft 由 Cargo 按提交获取。修改 Rust 后重新运行对应的 `build:msg` 或 `build:word`。

## License
MIT
