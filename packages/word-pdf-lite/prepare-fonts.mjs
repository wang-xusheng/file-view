import { Buffer } from 'node:buffer';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import opentype from 'opentype.js';
import subsetFont from 'subset-font';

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

function codePoints(bytes) {
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const { glyphIndexMap } = opentype.parse(buffer, { lowMemory: true }).tables.cmap;
  // Integer keys iterate in ascending order. Glyph zero means the character is missing.
  return Object.keys(glyphIndexMap).filter(key => glyphIndexMap[key]).map(Number);
}

function rangesOf(points) {
  const ranges = [];
  for (const code of points) {
    const last = ranges.at(-1);
    if (last && last[1] + 1 === code) last[1] = code;
    else ranges.push([code, code]);
  }
  return ranges;
}

function cjkShards(points) {
  // GB 2312 level one: the 3,755 frequently used simplified Chinese characters.
  const decoder = new TextDecoder('gb18030');
  const common = new Set();
  for (let row = 0xb0; row <= 0xd7; row++) {
    const last = row === 0xd7 ? 0xf9 : 0xfe;
    for (let col = 0xa1; col <= last; col++) {
      common.add(decoder.decode(Uint8Array.of(row, col)).codePointAt(0));
    }
  }
  const basic = [];
  const extra = [];
  for (const code of points) {
    const punctuation = (code >= 0x2000 && code <= 0x206f) || (code >= 0x3000 && code <= 0x303f)
      || (code >= 0xff00 && code <= 0xffef);
    (code < 128 || common.has(code) || punctuation ? basic : extra).push(code);
  }
  const shards = [['common', basic]];
  const size = 1536;
  for (let i = 0; i < extra.length; i += size) {
    shards.push([extra[i].toString(16), extra.slice(i, i + size)]);
  }
  return shards;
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
    const points = codePoints(bytes);
    if (script === 'CJK') {
      for (const [id, shard] of cjkShards(points)) {
        const family = `NotoSansCJKsc-${id}`;
        const file = `${family}.woff2`;
        // PDFs retain vector outlines and advances; omit screen-grid hinting instructions.
        const data = await subsetFont(Buffer.from(bytes), String.fromCodePoint(...shard), {
          targetFormat: 'woff2',
          noHinting: true,
        });
        await writeAtomic(path.join(output, file), data);
        catalog.push({ file, family, bytes: data.length, ranges: rangesOf(shard) });
      }
    } else {
      catalog.push({ file, bytes: bytes.length, ranges: rangesOf(points) });
      await writeAtomic(path.join(output, file), bytes);
    }
  }
  if (selected.has('CJK')) {
    await writeAtomic(path.join(output, 'OFL-CJK.txt'), await download(`${cjk}/LICENSE`, cacheDir));
  }
  if ([...selected].some(script => script !== 'CJK')) {
    await writeAtomic(path.join(output, 'OFL-Noto.txt'), await download(`${noto}/LICENSE`, cacheDir));
  }
  await writeAtomic(path.join(output, 'index.json'), JSON.stringify(catalog));
  if (selected.has('CJK')) await rm(path.join(output, path.basename(fontUrl('CJK'))), { force: true });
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
