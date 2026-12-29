import React, { useEffect, useRef, useState } from "react";
import { parse_msg_file } from "msg-parser-wasm";
import { fetchLinkedFile } from "./linkedFile";

export function LinkForm({ onOpen, onCancel }) {
  const request = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => () => request.current?.abort(), []);

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    try {
      const file = await fetchLinkedFile(
        fields.get("url"),
        fields.get("filename"),
        controller.signal,
      );
      let message;
      if (file.name.toLowerCase().endsWith(".msg")) {
        const bytes = await file.arrayBuffer();
        if (controller.signal.aborted) return;
        try {
          message = parse_msg_file(new Uint8Array(bytes));
        } catch {
          throw new Error("无法解析 Outlook 邮件，请检查文件格式。");
        }
      }
      if (!controller.signal.aborted) onOpen(file, message);
    } catch (reason) {
      if (!controller.signal.aborted) {
        setError(
          reason instanceof TypeError
            ? "无法读取文件。请确认链接可直接下载，且文件服务器允许跨域读取（CORS）。"
            : reason.message,
        );
      }
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <form id="link-form" className="link-form" onSubmit={submit}>
      <label htmlFor="file-url">文件直链</label>
      <div className="link-fields">
        <input
          id="file-url"
          name="url"
          type="url"
          autoFocus
          required
          spellCheck={false}
          autoComplete="off"
          placeholder="https://example.com/report.pdf"
          readOnly={busy}
        />
        <button className="preview-link" type="submit" disabled={busy}>
          {busy ? "读取中…" : "预览文件"}
        </button>
        <button className="cancel-link" type="button" onClick={onCancel}>
          取消
        </button>
      </div>
      <details>
        <summary>指定文件名（可选）</summary>
        <label htmlFor="link-name">
          下载地址没有扩展名时，可填写原文件名。
        </label>
        <input
          id="link-name"
          name="filename"
          placeholder="例如 report.docx"
          autoComplete="off"
          readOnly={busy}
        />
      </details>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

// Render remote mail bodies as isolated documents. Other viewers consume the typed Blob URL.
export function LinkedMessage({ message, file }) {
  const headers = [message.sender_name, message.sender_email]
    .filter(Boolean)
    .join(" · ");
  return (
    <article className="linked-message">
      <a href={file.url} download={file.name}>
        下载原邮件
      </a>
      <h2>{message.subject || "无主题邮件"}</h2>
      {headers && <p>发件人　{headers}</p>}
      {!!message.recipients?.length && (
        <p>收件人　{message.recipients.join("，")}</p>
      )}
      {message.body_text ? (
        <pre>{message.body_text}</pre>
      ) : message.body_html ? (
        <iframe
          title="邮件正文"
          sandbox=""
          referrerPolicy="no-referrer"
          srcDoc={
            "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'\">" +
            message.body_html
          }
        />
      ) : (
        <p>暂无可显示的邮件正文。</p>
      )}
      {!!message.attachments?.length && (
        <ul aria-label="附件">
          {message.attachments.map((item, i) => (
            <li key={i}>{item.filename || "未命名附件"}</li>
          ))}
        </ul>
      )}
    </article>
  );
}
