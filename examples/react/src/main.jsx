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
import study from "./samples/torus-study.docx.b64?raw";
import { LinkForm, LinkedMessage } from "./LinkForm";
import "./style.css";

const demoBase = "https://wang-xusheng.github.io/file-view/";
const docxType =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const examples = [
  {
    name: "torus-study.docx",
    title: "环面几何手记",
    url: `data:${docxType};base64,${study.trim()}`,
  },
  { name: "word-example.docx", title: "分页与图文排版" },
  { name: "word-example.doc", title: "旧版 Word 文档" },
  { name: "test.pdf", title: "PDF 阅读样本" },
  { name: "test.xlsx", title: "多工作表数据" },
  { name: "test.csv", title: "CSV 数据表" },
  { name: "test.avif", title: "AVIF 图像" },
];
const formats = {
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
const extension = (name) => name.split(".").pop().toLowerCase();

function FileMark({ name }) {
  const type = extension(name);
  return (
    <span className={`file-mark mark-${type}`} aria-hidden="true">
      {type.toUpperCase()}
    </span>
  );
}

function App() {
  const [sample, setSample] = useState(examples[0]);
  const [openedFile, setOpenedFile] = useState(null);
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [error, setError] = useState("");
  useEffect(
    () => () => {
      if (openedFile) URL.revokeObjectURL(openedFile.url);
    },
    [openedFile],
  );

  const file = openedFile ?? sample;
  const url = file.url ?? demoBase + file.name;
  const Viewer = formats[extension(file.name)];
  function openSample(item) {
    setShowLinkForm(false);
    setSample(item);
    setOpenedFile(null);
    setError("");
  }
  function selectFile(event) {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (!picked) return;
    if (!Object.hasOwn(formats, extension(picked.name))) {
      setError(
        "请选择 Word、PDF、XLSX、CSV、MSG 或 PNG / JPEG / WebP / AVIF 文件。",
      );
      return;
    }
    openFile(picked);
  }
  function openFile(picked, message, source = "本地文件") {
    setError("");
    setShowLinkForm(false);
    setOpenedFile({
      name: picked.name,
      source,
      message,
      url: URL.createObjectURL(picked),
    });
  }
  return (
    <div className="playground">
      <header className="masthead">
        <div className="mast-inner">
          <a
            className="brand"
            href="https://github.com/wang-xusheng/file-view"
            target="_blank"
            rel="noreferrer"
          >
            <span className="brand-mark" aria-hidden="true" />
            file-view
          </a>
          <nav aria-label="项目链接">
            <a href={demoBase} target="_blank" rel="noreferrer">
              组件文档
            </a>
            <a
              className="github"
              href="https://github.com/wang-xusheng/file-view"
              target="_blank"
              rel="noreferrer"
            >
              GitHub <span aria-hidden="true">↗</span>
            </a>
          </nav>
        </div>
      </header>
      <main className="desk">
        <div className="intro">
          <div>
            <h1>
              文件阅览室
              <span className="title-dot" aria-hidden="true">
                .
              </span>
            </h1>
            <p>翻阅示例，或打开自己的文件。本地文件仅在浏览器内处理。</p>
          </div>
          <div className="open-actions">
            <button
              type="button"
              className="open-link"
              aria-expanded={showLinkForm}
              aria-controls="link-form"
              onClick={() => {
                setShowLinkForm(!showLinkForm);
                setError("");
              }}
            >
              打开链接
            </button>
            <label className="open-file">
              <span className="plus" aria-hidden="true">
                ＋
              </span>
              打开本地文件
              <input
                type="file"
                aria-label="打开本地文件"
                accept={Object.keys(formats)
                  .map((type) => "." + type)
                  .join(",")}
                onChange={selectFile}
              />
            </label>
          </div>
        </div>
        {showLinkForm && (
          <LinkForm
            onCancel={() => setShowLinkForm(false)}
            onOpen={(picked, message) => openFile(picked, message, "链接文件")}
          />
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="workbench">
          <aside className="library" aria-label="示例文件">
            <div className="library-heading">
              <h2>示例文件</h2>
              <span>{examples.length} 份</span>
            </div>
            <div className="file-list">
              {examples.map((item) => (
                <button
                  key={item.name}
                  className="file-row"
                  aria-pressed={!openedFile && sample === item}
                  onClick={() => openSample(item)}
                >
                  <FileMark name={item.name} />
                  <span className="row-name">{item.title}</span>
                </button>
              ))}
            </div>
            <select
              className="file-select"
              aria-label="切换示例文件"
              value={openedFile ? "" : sample.name}
              onChange={(event) =>
                openSample(
                  examples.find((item) => item.name === event.target.value),
                )
              }
            >
              {openedFile && (
                <option value="" disabled>
                  正在阅读{openedFile.source}
                </option>
              )}
              {examples.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.title} · {extension(item.name).toUpperCase()}
                </option>
              ))}
            </select>
          </aside>
          <section className="reader" aria-label="文件预览">
            <div className="viewer">
              {openedFile?.message ? (
                <LinkedMessage message={openedFile.message} file={openedFile} />
              ) : (
                <Viewer
                  key={url}
                  url={url}
                  fileName={file.name}
                  leftDom={
                    <span className="filename" title={file.name}>
                      {file.name}
                    </span>
                  }
                />
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
