import initBindings from './word_pdf_lite_bindings.js';
export * from './word_pdf_lite_bindings.js';

/** Without an explicit module, download and initialise the bundled gzip-compressed WASM. */
export default function init(options?: Parameters<typeof initBindings>[0]): ReturnType<typeof initBindings>;
