# @luo-luo/file-view

[在线示例](https://wang-xusheng.github.io/file-view/) · [GitHub](https://github.com/wang-xusheng/file-view) · [MIT 许可证](https://github.com/wang-xusheng/file-view/blob/master/LICENSE)

在 React 页面中预览 PDF、Word、Outlook 邮件、图片和表格。每种格式有独立的组件，均从 `@luo-luo/file-view` 具名导出，并附带 TypeScript 类型。

## 快速开始

在已有 `react` 和 `react-dom` 的项目中安装：

```bash
npm install @luo-luo/file-view
# 或 pnpm add @luo-luo/file-view
```

下面的例子会读取应用提供的 `/files/report.docx`，在浏览器中转换并展示。引入组件样式，并为预览容器指定高度：

```tsx
import { WordView } from '@luo-luo/file-view';
import '@luo-luo/file-view/index.css';

export default function ReportPreview() {
  return (
    <div style={{ height: '75vh' }}>
      <WordView url="/files/report.docx" fileName="报告.docx" leftDom="报告预览" />
    </div>
  );
}
```

## 选择组件

| 组件 | 输入 | 示例 |
| --- | --- | --- |
| `PdfView` | PDF | [缩放、旋转与全屏阅读](https://wang-xusheng.github.io/file-view/PdfView.html) |
| `WordView` | DOCX、Word 97–2003 二进制 DOC | [切换 DOC/DOCX、选择本地文件、下载 PDF](https://wang-xusheng.github.io/file-view/WordView.html) |
| `MsgView` | Outlook MSG | [查看发件人、收件人、正文和附件](https://wang-xusheng.github.io/file-view/MsgView.html) |
| `ImageView` | 浏览器支持的图片及 HEIC | [AVIF 和 HEIC 预览](https://wang-xusheng.github.io/file-view/ImageView.html) |
| `ExcelView` | XLSX、CSV | [多工作表与 CSV 预览](https://wang-xusheng.github.io/file-view/ExcelView.html) |

## 属性

| 属性 | 类型 | 作用 |
| --- | --- | --- |
| `url` | `string` | 要读取的文件地址。`ImageView`、`MsgView`、`WordView` 必填。 |
| `fileName` | `string` | 可选的原始文件名，建议保留扩展名。PDF 的 Blob URL 识别和 CSV 解析会用到它。 |
| `leftDom` | `React.ReactNode` | 工具栏左侧的自定义内容，例如文件标题。 |
| `downloadAction` | `React.ReactNode` | 仅 `PdfView`：替换默认下载按钮。 |
| `workerUrl` | `string` | 仅 `WordView`：自行部署转换器时指定 Worker 地址；默认使用包内资源。 |

组件对应的属性类型也可直接导入，例如 `import type { WordViewProps } from '@luo-luo/file-view'`。

## 样式与交互

工具栏、加载状态和预览弹窗使用内置样式及 SVG 图标，无需安装 UI 组件库。可在预览容器上设置 CSS 变量，弹窗会继承容器的配色：

```css
.my-preview {
  --fv-primary: #1677ff;    /* 主按钮、焦点及加载动画 */
  --fv-text: #1a1d26;       /* 工具栏文字和图标 */
  --fv-border: #e5e6eb;     /* 控件边框 */
  --fv-hover: #eef3ff;      /* 控件悬停背景 */
  --fv-surface: #fff;       /* 弹窗和菜单背景 */
  --fv-background: #eef3ff; /* PDF、图片和邮件预览背景 */
}
```

组件内部的类名统一使用 `fv-` 前缀。若应用曾覆盖 `.pdf-view`、`.photo-view` 等内部样式，请同步更新选择器。PDF 和图片的全屏预览需要浏览器支持原生 `<dialog>` 的 `showModal()`。按 Esc 关闭弹窗；如果 Word 下载菜单已展开，首次按 Esc 只会收起菜单。

## 文件地址与运行环境

- **PDF：** 普通 URL 需要以 `.pdf` 结尾。若下载地址不带扩展名或带签名查询参数，可先取回 Blob，用 `URL.createObjectURL(blob)` 生成地址，并传入以 `.pdf` 结尾的 `fileName`。切换文件或卸载组件后，用 `URL.revokeObjectURL` 释放自己创建的地址。
- **CSV：** `ExcelView` 优先按 `fileName` 后缀选择解析方式，未传时才检查 URL。文件接口没有扩展名时，请显式传入如 `fileName="销售明细.csv"`。
- **Word：** 默认转换器需要浏览器支持模块 Worker 和 `DecompressionStream('gzip')`，构建工具需能处理 `new URL(..., import.meta.url)` 资源。字体按需加载；使用替代字体时，换行和分页可能与 Word 原稿不同。密码保护的文档及改名为 `.doc` 的 RTF 不受支持。
- **网络访问：** 跨域读取文件需要文件服务器允许 CORS。`PdfView` 默认从 jsDelivr 加载 PDF.js Worker 等资源；`WordView` 转换后也使用 `PdfView` 展示。

## 开源协议

本包的原创代码采用 [MIT 许可证](https://github.com/wang-xusheng/file-view/blob/master/packages/file-view/LICENSE)。第三方库和字体保留各自许可；Word 转换器的依赖许可随包提供于 `dist/word-pdf/third-party-licenses.tar.gz`。
