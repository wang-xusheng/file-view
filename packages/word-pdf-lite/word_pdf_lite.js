import initBindings from './word_pdf_lite_bindings.js';
export * from './word_pdf_lite_bindings.js';

let ready;
async function loadCompressed() {
  const response = await fetch(new URL('./word_pdf_lite_bg.wasm.gz', import.meta.url));
  if (!response.ok) throw new Error(`Cannot load Word WASM: HTTP ${response.status}`);
  const blob = await response.blob();
  // Some static hosts set Content-Encoding: gzip, so fetch has already decoded the bytes.
  const header = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  const stream = header[0] === 0x1f && header[1] === 0x8b
    ? blob.stream().pipeThrough(new DecompressionStream('gzip'))
    : blob.stream();
  return initBindings({
    module_or_path: new Response(stream, { headers: { 'Content-Type': 'application/wasm' } }),
  });
}

export default function init(options) {
  ready ??= (options === undefined ? loadCompressed() : initBindings(options)).catch(error => {
    ready = undefined;
    throw error;
  });
  return ready;
}
