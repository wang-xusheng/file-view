# file-view 在线沙盒

使用已发布的 `@luo-luo/file-view@0.1.2`，在 React + Vite 中预览 Word、PDF、表格、Outlook MSG 和图片。示例不依赖仓库的其他目录，无需安装 Rust 或编译 WASM。

- 默认打开带曲面插图的 Word 手记。宽屏可从左侧目录切换文件，窄屏使用顶部选择框。
- 选择本地文件即可体验对应组件；本示例不会上传所选文件。
- 点击「打开链接」，粘贴可直接下载的 HTTPS 文件地址。支持带签名的查询参数。下载接口没有扩展名时，沙盒会读取服务器提供的文件名或内容类型，也可在「指定文件名」中填写原名。跨域文件服务器需允许 CORS；请求不携带登录 Cookie。
- 修改 `src/main.jsx` 可尝试组件属性；默认 Word 手记以 Base64 随示例提供，避免 StackBlitz 导入时丢失二进制文件。其余样例仍从项目的 GitHub Pages 站点加载。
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
