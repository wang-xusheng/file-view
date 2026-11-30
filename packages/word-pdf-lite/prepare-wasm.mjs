import { copyFile, readFile, rename, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

const wasm = 'dist/word_pdf_lite_bg.wasm';
await writeFile(`${wasm}.gz`, gzipSync(await readFile(wasm), { level: 9 }));
await rename('dist/word_pdf_lite.js', 'dist/word_pdf_lite_bindings.js');
await rename('dist/word_pdf_lite.d.ts', 'dist/word_pdf_lite_bindings.d.ts');
await copyFile('word_pdf_lite.js', 'dist/word_pdf_lite.js');
await copyFile('word_pdf_lite.d.ts', 'dist/word_pdf_lite.d.ts');
await copyFile('worker.js', 'dist/worker.js');
