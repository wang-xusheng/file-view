import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ExcelView,
  ImageView,
  MsgView,
  PdfView,
  WordView,
} from "@luo-luo/file-view";
import "@luo-luo/file-view/index.css";
import "./style.css";

const examples = [
  { name: "word-example.docx", label: "Word · DOCX", component: WordView },
  { name: "word-example.doc", label: "Word · DOC", component: WordView },
  { name: "test.pdf", label: "PDF", component: PdfView },
  { name: "test.xlsx", label: "Excel · XLSX", component: ExcelView },
  { name: "test.csv", label: "表格 · CSV", component: ExcelView },
  { name: "test.avif", label: "图片 · AVIF", component: ImageView },
];
const viewers = {
  doc: WordView,
  docx: WordView,
  pdf: PdfView,
  xlsx: ExcelView,
  csv: ExcelView,
  msg: MsgView,
  png: ImageView,
  jpg: ImageView,
  jpeg: ImageView,
  webp: ImageView,
  avif: ImageView,
};

function App() {
  const [exampleName, setExampleName] = useState(examples[0].name);
  const [localFile, setLocalFile] = useState(null);
  const [error, setError] = useState("");
  useEffect(
    () => () => {
      if (localFile) URL.revokeObjectURL(localFile.url);
    },
    [localFile],
  );

  const example = examples.find((item) => item.name === exampleName);
  const name = localFile?.name ?? example.name;
  const url =
    localFile?.url ??
    `https://wang-xusheng.github.io/file-view/${example.name}`;
  const Viewer = localFile?.component ?? example.component;

  function selectFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const component = viewers[file.name.split(".").pop().toLowerCase()];
    if (!component) {
      setError(
        "请选择 Word、PDF、XLSX、CSV、MSG 或 PNG / JPEG / WebP / AVIF 文件。",
      );
      return;
    }
    setError("");
    setLocalFile({
      name: file.name,
      url: URL.createObjectURL(file),
      component,
    });
  }

  return (
    <main>
      <header>
        <div>
          <p className="eyebrow">REACT PLAYGROUND</p>
          <h1>file-view 在线沙盒</h1>
          <p className="description">
            直接在浏览器里预览 Word、PDF、表格、邮件和图片，也可以修改代码试试。
          </p>
        </div>
        <a
          href="https://github.com/wang-xusheng/file-view"
          target="_blank"
          rel="noreferrer"
        >
          GitHub · Star
        </a>
      </header>
      <div className="controls">
        <label>
          内置样例
          <select
            value={localFile ? "" : exampleName}
            onChange={(event) => {
              setExampleName(event.target.value);
              setLocalFile(null);
              setError("");
            }}
          >
            {localFile && (
              <option value="" disabled>
                正在预览本地文件
              </option>
            )}
            {examples.map((item) => (
              <option key={item.name} value={item.name}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="file-label">
          选择本地文件
          <input
            type="file"
            accept=".doc,.docx,.pdf,.xlsx,.csv,.msg,.png,.jpg,.jpeg,.webp,.avif"
            onChange={selectFile}
          />
        </label>
      </div>
      <p className="note">
        本地文件在浏览器中处理，不会由此示例上传。首次打开会下载预览所需的资源。
      </p>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <section aria-label="文件预览" className="viewer">
        <Viewer
          key={url}
          url={url}
          fileName={name}
          leftDom={<span className="file-name">{name}</span>}
        />
      </section>
      <footer>
        <span>Word 可通过工具栏下载原文件或转换后的 PDF。</span>
        <a
          href="https://wang-xusheng.github.io/file-view/"
          target="_blank"
          rel="noreferrer"
        >
          查看组件文档
        </a>
      </footer>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
