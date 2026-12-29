// Content-Type also identifies files served by download endpoints without an extension.
const mimeTypes = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv",
  msg: "application/vnd.ms-outlook",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
};

function decodeName(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function dispositionName(header) {
  const encoded = /(?:^|;)\s*filename\*\s*=\s*UTF-8'[^']*'([^;]+)/i.exec(
    header,
  );
  if (encoded) return decodeName(encoded[1].trim());
  const plain = /(?:^|;)\s*filename\s*=\s*(?:"([^"]*)"|([^;]+))/i.exec(header);
  return (plain?.[1] ?? plain?.[2] ?? "").trim();
}

export async function fetchLinkedFile(address, filename, signal) {
  let url;
  try {
    url = new URL(address.trim());
  } catch {
    throw new Error("请输入完整的 HTTP 或 HTTPS 文件地址。");
  }
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw new Error("请输入不含用户名和密码的 HTTP 或 HTTPS 文件地址。");
  if (location.protocol === "https:" && url.protocol === "http:")
    throw new Error("当前沙盒使用 HTTPS，请使用 HTTPS 文件地址。");

  const response = await fetch(url, {
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!response.ok)
    throw new Error(
      `读取失败（HTTP ${response.status}），请检查链接和访问权限。`,
    );
  const mime = (response.headers.get("content-type") || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  if (mime === "text/html" || mime === "application/xhtml+xml")
    throw new Error("此链接返回了网页，请粘贴文件的直接下载地址。");

  const names = [
    filename,
    dispositionName(response.headers.get("content-disposition") || ""),
    decodeName(new URL(response.url || url).pathname.split("/").pop()),
    decodeName(url.pathname.split("/").pop()),
  ].map((name) => name.trim().split(/[\\/]/).pop());
  const ext = (name) =>
    name?.split(".").length > 1 ? name.split(".").pop().toLowerCase() : "";
  if (names[0] && !Object.hasOwn(mimeTypes, ext(names[0])))
    throw new Error("请填写带受支持扩展名的文件名，例如 report.pdf。");
  const named = names.find((name) => Object.hasOwn(mimeTypes, ext(name)));
  const type = named
    ? ext(named)
    : Object.keys(mimeTypes).find((key) => mimeTypes[key] === mime);
  if (!type)
    throw new Error(
      "无法识别文件格式，请在「指定文件名」中填写带扩展名的原文件名。",
    );
  const blob = await response.blob();
  if (!blob.size) throw new Error("文件为空，请检查下载地址。");
  return new File([blob], named || `文件.${type}`, { type: mimeTypes[type] });
}
