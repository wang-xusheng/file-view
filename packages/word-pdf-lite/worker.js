import init, { addFont, addFontShard, convertToPdf } from './word_pdf_lite.js';

const installed = new Set();
let catalog;
let queue = Promise.resolve();

async function fetchFontAsset(name) {
  const response = await fetch(new URL(`./fonts/${name}`, import.meta.url), { mode: 'same-origin' });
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
        if (!Array.isArray(entries) || entries.some(font => !/^[\w-]+\.(otf|ttf|woff2)$/.test(font.file))) {
          throw new Error('Invalid fonts/index.json');
        }
        catalog = entries;
      }
      let missing = error.missingCodePoints;
      let font = chooseFont(missing);
      if (!font) throw error;
      while (font) {
        const response = await fetchFontAsset(font.file);
        const data = new Uint8Array(await response.arrayBuffer());
        if (font.family) addFontShard(font.family, data);
        else addFont(font.file, data);
        installed.add(font.file);
        missing = missing.filter(code => !covers(font.ranges, code));
        font = chooseFont(missing);
      }
    }
  }
}

async function handle({ id, type, bytes, name, autoFonts = true }) {
  try {
    await init();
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
