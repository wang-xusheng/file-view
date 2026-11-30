import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import opentype from 'opentype.js';

const noto = 'https://raw.githubusercontent.com/notofonts/noto-fonts/ffebf8c1ee449e544955a7e813c54f9b73848eac';
const cjk = 'https://raw.githubusercontent.com/notofonts/noto-cjk/f8d157532fbfaeda587e826d4cd5b21a49186f7c/Sans';
const supported = [
  'CJK', 'Latin', 'Arabic', 'Hebrew', 'Devanagari', 'Thai', 'Bengali', 'Tamil', 'Telugu', 'Kannada',
  'Malayalam', 'Gujarati', 'Gurmukhi', 'Khmer', 'Myanmar', 'Lao', 'Sinhala', 'Ethiopic', 'Georgian',
  'Armenian', 'Symbols2',
];

async function writeAtomic(file, data) {
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, data);
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}

async function download(url, cacheDir) {
  const cached = cacheDir && path.join(cacheDir, createHash('sha256').update(url).digest('hex'));
  if (cached) {
    try {
      return await readFile(cached);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(90_000) });
  if (!response.ok) throw new Error(`Failed to download ${url}: HTTP ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (cached) await writeAtomic(cached, bytes);
  return bytes;
}

function fontRanges(bytes) {
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const { glyphIndexMap } = opentype.parse(buffer, { lowMemory: true }).tables.cmap;
  const ranges = [];
  // Integer keys iterate in ascending order. Glyph zero means the character is missing.
  for (const [key, glyph] of Object.entries(glyphIndexMap)) {
    if (!glyph) continue;
    const code = Number(key);
    const last = ranges.at(-1);
    if (last && last[1] + 1 === code) last[1] = code;
    else ranges.push([code, code]);
  }
  return ranges;
}

function fontUrl(script) {
  if (script === 'CJK') return `${cjk}/OTF/SimplifiedChinese/NotoSansCJKsc-Regular.otf`;
  const family = script === 'Latin' ? 'NotoSans' : `NotoSans${script}`;
  return `${noto}/hinted/ttf/${family}/${family}-Regular.ttf`;
}

export async function prepareFonts(output, scripts, cacheDir) {
  const selected = new Set(scripts.length ? scripts : supported);
  for (const script of selected) {
    if (!supported.includes(script)) throw new Error(`Unknown font: ${script}`);
  }
  await mkdir(output, { recursive: true });
  if (cacheDir) await mkdir(cacheDir, { recursive: true });
  const catalog = [];
  for (const script of selected) {
    const url = fontUrl(script);
    const file = path.posix.basename(url);
    const bytes = await download(url, cacheDir);
    catalog.push({ file, bytes: bytes.length, ranges: fontRanges(bytes) });
    await writeAtomic(path.join(output, file), bytes);
  }
  if (selected.has('CJK')) {
    await writeAtomic(path.join(output, 'OFL-CJK.txt'), await download(`${cjk}/LICENSE`, cacheDir));
  }
  if ([...selected].some(script => script !== 'CJK')) {
    await writeAtomic(path.join(output, 'OFL-Noto.txt'), await download(`${noto}/LICENSE`, cacheDir));
  }
  await writeAtomic(path.join(output, 'index.json'), JSON.stringify(catalog));
  console.log(`Prepared ${catalog.length} fonts in ${output}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { positionals: [output, ...scripts], values } = parseArgs({
    allowPositionals: true,
    options: { 'cache-dir': { type: 'string' } },
  });
  if (!output) throw new Error('Usage: node prepare-fonts.mjs [--cache-dir DIR] OUTPUT [CJK Thai ...]');
  await prepareFonts(output, scripts, values['cache-dir']);
}
