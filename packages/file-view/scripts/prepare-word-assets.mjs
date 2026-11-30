import { copyFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareFonts } from '../../word-pdf-lite/prepare-fonts.mjs';

const converter = fileURLToPath(new URL('../../word-pdf-lite/', import.meta.url));
const assets = fileURLToPath(new URL('../src/assets/word-pdf/', import.meta.url));

await mkdir(assets, { recursive: true });
for (const name of ['worker.js', 'word_pdf_lite.js', 'word_pdf_lite_bindings.js', 'word_pdf_lite_bg.wasm.gz']) {
  await copyFile(path.join(converter, 'dist', name), path.join(assets, name));
}
await rm(path.join(assets, 'word_pdf_lite_bg.wasm'), { force: true });
const license = 'third-party-licenses.tar.gz';
await copyFile(path.join(converter, license), path.join(assets, license));
await prepareFonts(path.join(assets, 'fonts'), ['CJK', 'Thai', 'Arabic'], path.join(converter, 'target/fonts'));
