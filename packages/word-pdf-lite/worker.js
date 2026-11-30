import init, { addFont, convertToPdf } from './word_pdf_lite.js';

const ready = init();
const fontDirectory = new URL('./fonts/', import.meta.url);
const installed = new Set();
let catalog;
let queue = Promise.resolve();

async function fetchFontAsset(name) {
  const response = await fetch(new URL(name, fontDirectory), { mode: 'same-origin' });
  if (!response.ok) throw new Error(`Cannot load fonts/${name}: HTTP ${response.status}`);
  return response;
}

// Ranges come from each font's actual Unicode cmap, not the document's language.
function covers(ranges, code) {
  let lo = 0;
  let hi = ranges.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (ranges[mid][1] < code) lo = mid + 1;
    else hi = mid;
  }
  return lo < ranges.length && ranges[lo][0] <= code;
}

function chooseFont(points) {
  let best;
  let bestCount = 0;
  for (const font of catalog) {
    if (installed.has(font.file)) continue;
    const count = points.reduce((sum, code) => sum + Number(covers(font.ranges, code)), 0);
    if (count > bestCount || (count > 0 && count === bestCount && font.bytes < best.bytes)) {
      best = font;
      bestCount = count;
    }
  }
  return best;
}

async function convert(bytes, autoFonts) {
  for (;;) {
    try {
      return convertToPdf(bytes);
    } catch (error) {
      if (!autoFonts || !error.missingCodePoints) throw error;
      if (!catalog) {
        const response = await fetchFontAsset('index.json');
        const entries = await response.json();
        if (!Array.isArray(entries) || entries.some(font => !/^[\w-]+\.(otf|ttf)$/.test(font.file))) {
          throw new Error('Invalid fonts/index.json');
        }
        catalog = entries;
      }
      const font = chooseFont(error.missingCodePoints);
      if (!font) throw error;
      const response = await fetchFontAsset(font.file);
      addFont(font.file, new Uint8Array(await response.arrayBuffer()));
      installed.add(font.file);
    }
  }
}

async function handle({ id, type, bytes, name, autoFonts = true }) {
  try {
    await ready;
    if (!(bytes instanceof ArrayBuffer)) {
      throw new TypeError('bytes must be an ArrayBuffer');
    }
    if (type === 'font') {
      addFont(name, new Uint8Array(bytes));
      self.postMessage({ id, ok: true });
    } else if (type === 'convert') {
      const pdf = await convert(new Uint8Array(bytes), autoFonts);
      self.postMessage({ id, ok: true, pdf: pdf.buffer }, [pdf.buffer]);
    } else {
      throw new Error(`Unknown request type: ${type}`);
    }
  } catch (error) {
    self.postMessage({ id, ok: false, error: String(error) });
  }
}

// Keep a font install and its retry together even with concurrent convert messages.
self.onmessage = ({ data }) => {
  queue = queue.then(() => handle(data));
};
