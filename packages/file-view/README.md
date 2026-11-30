# @luo-luo/file-view

[![npm 版本](https://img.shields.io/npm/v/@luo-luo/file-view)](https://www.npmjs.com/package/@luo-luo/file-view) · [在线文档与示例](https://wang-xusheng.github.io/file-view/) · [GitHub 源码](https://github.com/wang-xusheng/file-view)

基于 React 的文件预览组件库。

| 文件类型 | 内部依赖 | 预览组件 |
|--------|---------|---------|
| .pdf | react-pdf、pdf.js | PdfView |
| .docx、.doc | word-pdf-lite | [WordView](https://wang-xusheng.github.io/file-view/WordView.html) |
| .msg | msg-parser-wasm | MsgView |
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

在[工作区根目录](https://github.com/wang-xusheng/file-view#开发)执行 `pnpm run build:file-view` 构建本包及所需的 MSG 和 Word 转换模块，或 `pnpm run doc` 启动示例站。

## License
MIT
