// NewLine 2027: the codes, and the pixel type.
//
// The big code is a version 1 QR (21x21, ECC L) for HTTPS://NEWLINE.GENT.
// Each of its 441 modules is a code of its own: HTTPS://NEWLINE.GENT/<id>,
// with <id> the module index in base 36 (00 .. C8). Those paths do not exist:
// GitHub Pages serves 404.html for them, which turns them into "found code" pages.
// Everything is encoded in alphanumeric mode (uppercase only) so it all fits in version 1.

const CODES = (() => {
  const BASE = 'HTTPS://NEWLINE.GENT';
  const N = 21, COUNT = N * N;

  function matrix(text) {
    const q = qrcode(1, 'L');
    q.addData(text, 'Alphanumeric');
    q.make();
    const n = q.getModuleCount(), m = [];
    for (let r = 0; r < n; r++) { const row = []; for (let c = 0; c < n; c++) row.push(q.isDark(r, c)); m.push(row); }
    return m;
  }

  const id = i => i.toString(36).toUpperCase().padStart(2, '0');
  const url = i => `${BASE}/${id(i)}`;
  const pretty = i => `https://newline.gent/${id(i).toLowerCase()}`;

  let big = null;
  const minis = new Map();
  function bigMatrix() { return big || (big = matrix(BASE)); }
  function mini(i) { if (!minis.has(i)) minis.set(i, matrix(url(i))); return minis.get(i); }

  // "/0a", "/0A/", "/0a.html" -> 10, anything else -> -1
  function fromPath(path) {
    const m = /^\/([0-9a-z]{2})(?:\/|\.html)?$/i.exec(path || '');
    if (!m) return -1;
    const i = parseInt(m[1], 36);
    return i < COUNT ? i : -1;
  }

  // the mini-code id table, as text: what the hexdump in the hero is a dump of
  function table() {
    let s = 'row,col,id,url\n';
    for (let i = 0; i < COUNT; i++) s += `${Math.floor(i / N)},${i % N},${i},${pretty(i).replace('https://', 'http://')}\n`;
    return s;
  }

  // codes found on this device (404.html adds to it)
  const KEY = 'newline-2027-found';
  function found() {
    try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { return new Set(); }
  }
  function markFound(i) {
    const f = found(); f.add(i);
    try { localStorage.setItem(KEY, JSON.stringify([...f])); } catch (e) {}
    return f;
  }

  // draw a code matrix on a 2d context, in device pixels, merging runs of dark modules
  function paint(g, m, x, y, size, color) {
    const n = m.length, s = size / n;
    g.fillStyle = color;
    for (let r = 0; r < n; r++) {
      const y0 = Math.round(y + r * s), y1 = Math.round(y + (r + 1) * s);
      let c = 0;
      while (c < n) {
        if (!m[r][c]) { c++; continue; }
        let e = c; while (e < n && m[r][e]) e++;
        const x0 = Math.round(x + c * s), x1 = Math.round(x + e * s);
        g.fillRect(x0, y0, x1 - x0, y1 - y0);
        c = e;
      }
    }
  }

  return { BASE, N, COUNT, id, url, pretty, bigMatrix, mini, fromPath, table, found, markFound, paint };
})();

// ---------------------------------------------------------------- pixel type
// Elements with data-px="TEXT" get the text drawn as pink pixel letters (the
// date on the poster): 5x7 glyphs, square cells, a gap between pixel rows.
// The cell size comes from the CSS custom property --cell and shrinks to fit;
// long text breaks over two lines when the cells would get too small.
const PX = (() => {
  const PINK = '#ff2e6e';
  const MIN_CELL = 4.5;

  function lines(text, avail, want) {
    const one = BLOCKFONT.cells(text);
    if (avail / one >= Math.min(want, MIN_CELL) || !text.includes(' ')) return [text];
    // two lines, split at the space that balances them best
    const words = text.split(' ');
    let best = null;
    for (let k = 1; k < words.length; k++) {
      const a = words.slice(0, k).join(' '), b = words.slice(k).join(' ');
      const w = Math.max(BLOCKFONT.cells(a), BLOCKFONT.cells(b));
      if (!best || w < best.w) best = { w, l: [a, b] };
    }
    return best.l;
  }

  function render(el) {
    const text = el.dataset.px;
    if (!text) return;
    const want = parseFloat(getComputedStyle(el).getPropertyValue('--cell')) || 10;
    const color = getComputedStyle(el).getPropertyValue('--px-color').trim() || PINK;
    // the width to fit in: the nearest block that is not sized by its content
    const box = el.closest('.hero-in, .s, main, body');
    const cs = getComputedStyle(box);
    const avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (!avail) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const L = lines(text, avail, want);
    const widest = Math.max(...L.map(l => BLOCKFONT.cells(l)));
    const cell = Math.max(1, Math.floor(Math.min(want, avail / widest) * dpr));   // device px
    const rowsPx = BLOCKFONT.ROWS * cell, lineGap = cell * 2;
    const cv = el.querySelector('canvas') || el.appendChild(document.createElement('canvas'));
    cv.width = widest * cell;
    cv.height = L.length * rowsPx + (L.length - 1) * lineGap;
    cv.style.width = cv.width / dpr + 'px';
    cv.style.height = cv.height / dpr + 'px';
    const g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    g.fillStyle = color;
    L.forEach((line, li) => {
      let cx = 0;
      const top = li * (rowsPx + lineGap);
      for (const ch of line) {
        const rows = BLOCKFONT.glyph(ch);
        if (rows === null || rows === undefined) { cx += BLOCKFONT.SPACE + BLOCKFONT.GAP; continue; }
        for (let r = 0; r < BLOCKFONT.ROWS; r++) {
          let c = 0;
          while (c < BLOCKFONT.COLS) {
            if (rows[r][c] !== '#') { c++; continue; }
            let e = c; while (e < BLOCKFONT.COLS && rows[r][e] === '#') e++;
            // pixel rows are 72% tall: the scanline gap from the poster
            g.fillRect((cx + c) * cell, top + r * cell, (e - c) * cell, Math.max(1, Math.round(cell * 0.72)));
            c = e;
          }
        }
        cx += BLOCKFONT.COLS + BLOCKFONT.GAP;
      }
    });
  }

  function renderAll(root = document) { root.querySelectorAll('[data-px]').forEach(render); }

  let t = 0, lastW = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === lastW) return;           // mobile address bar showing/hiding: nothing to do
    lastW = innerWidth;
    clearTimeout(t); t = setTimeout(() => renderAll(), 120);
  });

  return { render, renderAll, PINK };
})();
