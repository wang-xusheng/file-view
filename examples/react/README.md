# file-view 在线沙盒

使用已发布的 `@luo-luo/file-view@0.1.2`，在 React + Vite 中预览 Word、PDF、表格、Outlook MSG 和图片。示例不依赖仓库的其他目录，无需安装 Rust 或编译 WASM。

- 内置 DOCX、DOC、PDF、XLSX、CSV 和 AVIF 样例。
- 选择本地文件即可体验对应组件；本示例不会上传所选文件。
- 修改 `src/main.jsx` 可尝试组件属性；样例文件从项目的 GitHub Pages 示例站加载，避免沙盒导入时丢失二进制文件。
- Word 工具栏支持下载原文件或转换后的 PDF。

## 本地运行

使用 Node.js 20.19+ 或 22.12+：

```bash
npm ci
npm run dev
```

生产构建：

```bash
npm run build
npm run preview
```

## 运行说明

首次启动需下载 npm 依赖并预构建，可能需要等待一段时间；预览时还会加载 Worker、WASM、字体及 PDF.js 的 CDN 资源。此沙盒需要联网，建议使用桌面版 Chrome 或 Edge 打开 StackBlitz。

`vite.config.js` 为组件依赖提供 Node 内置模块的浏览器兼容实现，并保留组件包的 Worker/WASM 相对路径。示例将 `@univerjs/icons` 固定到兼容 Univer 0.24 的版本。

Word 的分页和换行可能受替代字体影响，密码保护文档不受支持。完整 API 和格式限制见[组件文档](https://wang-xusheng.github.io/file-view/)。
