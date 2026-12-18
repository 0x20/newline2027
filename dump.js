// NewLine 2027: the hexdump ("xxd -strata").
//
// A character grid drawn on canvas, like the top of the poster. From top to
// bottom it shows layers of the same data in different forms:
//   1. xxd of the mini-code id table (the CSV from codes.js), four panes wide
//   2. the rows of the big code as bits
//   3. the code's payload as uppercase hex
//   4. the id table as plain text, dissolving into the white page
// The NEWLINE logo (element with data-logo) is a set of grid cells filled pink.
// Elements with data-clear punch a hole in the grid, so text never sits on the dump.
//
// Two canvases use it: .hero .dump (the hero) and .dump.foot (the end of the page).

(function hexdump() {
  const PINK = '#ff2e6e', PAPER = '#ececec', CHAR = '#b0b0b0', GUTTER = '#8c8c8c', RULE = '#5a5a5a';
  const FONT = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ------------------------------------------------------------ the layers, as endless line generators
  const TABLE = CODES.table();
  const BYTES = new TextEncoder().encode(TABLE);
  const hex2 = n => n.toString(16).padStart(2, '0');

  // xxd: "00000040  0a 31 2c 32 2c 34 34 2c  68 74 74 70 3a 2f 2f 6e  |.1,2,44,http://n|"
  function xxdLine(k) {
    const off = (k * 16) % BYTES.length;
    let hex = '', asc = '';
    for (let j = 0; j < 16; j++) {
      const b = BYTES[(off + j) % BYTES.length];
      hex += hex2(b) + ' ' + (j === 7 ? ' ' : '');
      asc += b >= 32 && b < 127 ? String.fromCharCode(b) : '.';
    }
    return (k * 16).toString(16).padStart(8, '0') + '  ' + hex + ' |' + asc + '|';
  }
  const PANE = xxdLine(0).length + 3;

  const M = CODES.bigMatrix();
  const bits = r => M[r % M.length].map(d => (d ? '1' : '0')).join('');
  const LETTERS = 'qhwmvhdnstbqskcgr9pzt3y9awyf';
  // "73.18 111101111011010000101  qh.17 101110100..."
  function bitsLine(k) {
    let s = '';
    for (let p = 0; s.length < 400; p++) {
      const r = (k + p * 5) % 21;
      s += `${LETTERS[(k + p) % LETTERS.length]}${LETTERS[(k * 3 + p) % LETTERS.length]}.${hex2(r)} ${bits(r)}  `;
    }
    return s;
  }
  const PAYLOAD = new TextEncoder().encode(CODES.BASE + ' // 21x21 ECC-L // ' + CODES.BASE + '/00 .. /C8 // ');
  // "sk:L5 41 16 87 47 47 03 A2 F2 F6 E7 ..."
  function upperLine(k) {
    let s = `${LETTERS[k % LETTERS.length]}${LETTERS[(k + 7) % LETTERS.length]}:L${(k % 9) + 1} `;
    for (let j = 0; s.length < 400; j++) s += hex2(PAYLOAD[(k * 11 + j) % PAYLOAD.length]).toUpperCase() + ' ';
    return s;
  }
  // "03,12 http://newline.gent/cx  03,13 http://newline.gent/9g ..."
  function textLine(k) {
    let s = '';
    for (let j = 0; s.length < 400; j++) {
      const i = (k * 6 + j) % CODES.COUNT;
      s += `${hex2(Math.floor(i / 21))},${hex2(i % 21)} ${CODES.pretty(i).replace('https', 'http')}  `;
    }
    return s;
  }

  // small deterministic random, so the dump does not change on every resize
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  }

  // ------------------------------------------------------------ one canvas
  function Dump(canvas, kind) {
    const host = kind === 'hero' ? canvas.parentElement : canvas;
    const g = canvas.getContext('2d');
    let grid = null;            // { cols, rows, cw, lh, f, text[], style[], bg[], shift[], rules[], logoTop, logoRows }
    let reveal = 1;             // 0..1, how much of the logo is drawn (intro)

    const ST = { DUMP: 0, CLEAR: 1, PINK: 2, TAG: 3, GUT: 4 };

    function layout() {
      const W = host.clientWidth;
      if (!W) return false;
      const f = parseFloat(getComputedStyle(canvas).fontSize) || 12;
      g.font = `${f}px ${FONT}`;
      const cw = g.measureText('0000000000').width / 10;
      const lh = Math.round(f * 1.5);
      const cols = Math.ceil(W / cw) + 2;
      const wide = cols > 110;
      const x0 = wide ? 9 : 4;     // where the hero content starts, in columns

      if (kind === 'hero') {
        host.style.setProperty('--cw', cw + 'px');
        host.style.setProperty('--lh', lh + 'px');
        host.style.setProperty('--x', x0 * cw + 'px');
      }

      // ---- the logo: size it, give its element the height, then measure everything else
      let logo = null;
      const logoEl = kind === 'hero' && host.querySelector('[data-logo]');
      if (logoEl) {
        const word = logoEl.dataset.logo;
        const hostRect = host.getBoundingClientRect();
        const avail = Math.floor((logoEl.getBoundingClientRect().width) / cw);
        const one = BLOCKFONT.cells(word);
        let L = [word], pw = Math.floor(avail / one);
        if (pw < 2) {
          const half = Math.ceil(word.length / 2) - (word.length > 4 ? 1 : 0);    // NEWLINE -> NEW / LINE
          L = [word.slice(0, half), word.slice(half)];
          pw = Math.max(1, Math.floor(avail / Math.max(...L.map(l => BLOCKFONT.cells(l)))));
        }
        pw = Math.min(pw, 6);
        const ph = Math.max(1, Math.round(pw * cw / lh));
        const lineRows = BLOCKFONT.ROWS * ph, gapRows = ph * 2;
        const total = L.length * lineRows + (L.length - 1) * gapRows;
        logoEl.style.height = total * lh + 'px';
        const top = Math.round((logoEl.getBoundingClientRect().top - host.getBoundingClientRect().top) / lh);
        const left = Math.round((logoEl.getBoundingClientRect().left - hostRect.left) / cw);
        logo = { L, pw, ph, lineRows, gapRows, top, left, total };
      }

      // the logo has its height now, so the host has its final size
      const H = host.clientHeight;
      if (!H) return false;
      const rows = Math.ceil(H / lh);
      grid = { cols, rows, cw, lh, f, W, H, text: [], style: [], bg: [], shift: new Int8Array(rows), rules: [], logo };
      for (let r = 0; r < rows; r++) {
        grid.style.push(new Uint8Array(cols));
        grid.bg.push(new Uint8Array(cols).fill(1));
      }

      // ---- holes under text
      const holes = [];
      if (kind === 'hero') {
        const hostRect = host.getBoundingClientRect();
        host.querySelectorAll('[data-clear]').forEach(el => {
          const r = el.getBoundingClientRect();
          if (!r.width) return;
          const t = Math.floor((r.top - hostRect.top) / lh), b = Math.ceil((r.bottom - hostRect.top) / lh) - 1;
          const l = Math.floor((r.left - hostRect.left) / cw) - 1, rr = Math.ceil((r.right - hostRect.left) / cw);
          holes.push({ t, b, l, r: rr, el });
          for (let y = Math.max(0, t); y <= Math.min(rows - 1, b); y++)
            for (let x = Math.max(0, l); x <= Math.min(cols - 1, rr); x++) grid.style[y][x] = ST.CLEAR;
        });
      }
      const rowOf = sel => { const h = holes.find(h => h.el.matches(sel)); return h ? h.t : -1; };

      // ---- which layer each row belongs to
      const zB = kind === 'hero' ? rowOf('.tag') : -1;
      const zC = kind === 'hero' ? rowOf('.bar') : -1;
      const zD = kind === 'hero' ? rowOf('.strip') : 0;
      function layer(r) {
        if (zD >= 0 && r >= zD) return 4;
        if (zC >= 0 && r >= zC - 1) return 3;
        if (zB >= 0 && r >= zB) return 2;
        return 1;
      }

      // ---- text of every row: a 4 column gutter with the row number, then the layer
      for (let r = 0; r < rows; r++) {
        const n = kind === 'hero' ? r : r + 0x30;
        let s = hex2(n & 0xff).toUpperCase() + '  ';
        const L = layer(r);
        if (L === 1) {
          const panes = Math.ceil((cols - 4) / PANE);
          for (let p = 0; p < panes; p++) s += (xxdLine(r * panes + p) + '   ').slice(0, PANE);
        } else if (L === 2) s += bitsLine(r);
        else if (L === 3) s += upperLine(r);
        else s += textLine(r);
        grid.text.push(s.padEnd(cols).slice(0, cols));
        for (let x = 0; x < Math.min(2, cols); x++) if (grid.style[r][x] === ST.DUMP) grid.style[r][x] = ST.GUT;
      }

      // ---- logo cells
      if (logo) {
        const rnd = rng(7);
        logo.L.forEach((word, li) => {
          let cx = 0;
          const top = logo.top + li * (logo.lineRows + logo.gapRows);
          for (const ch of word) {
            const glyph = BLOCKFONT.glyph(ch);
            if (glyph) {
              for (let gy = 0; gy < BLOCKFONT.ROWS; gy++) {
                let gx = 0;
                while (gx < BLOCKFONT.COLS) {
                  if (glyph[gy][gx] !== '#') { gx++; continue; }
                  let ge = gx; while (ge < BLOCKFONT.COLS && glyph[gy][ge] === '#') ge++;
                  // ragged edges: now and then a run sticks out one character, like the poster
                  const rag = logo.pw >= 3;              // small pixels stay clean, or the letters get lost
                  const pre = rag && rnd() < 0.15 ? 1 : 0, ext = rag && rnd() < 0.2 ? 1 : 0;
                  for (let py = 0; py < logo.ph; py++) {
                    const y = top + gy * logo.ph + py;
                    if (y < 0 || y >= rows) continue;
                    const last = py === logo.ph - 1;
                    const xa = logo.left + (cx + gx) * logo.pw - (last ? 0 : pre);
                    const xb = logo.left + (cx + ge) * logo.pw + (last ? ext : 0);
                    for (let x = Math.max(0, xa); x < Math.min(cols, xb); x++) grid.style[y][x] = ST.PINK;
                  }
                  gx = ge;
                }
              }
              cx += BLOCKFONT.COLS + BLOCKFONT.GAP;
            } else cx += BLOCKFONT.SPACE + BLOCKFONT.GAP;
          }
        });
        // two glitched strata: the row is knocked sideways and a rule runs under it
        if (logo.total >= 8) {
          for (const f of [0.3, 0.72]) {
            const y = logo.top + Math.round(logo.total * f);
            if (y > 0 && y < rows) { grid.shift[y] = logo.pw >= 3 ? -2 : -1; grid.rules.push(y + 1); }
          }
        }
      }

      // ---- annotation tags on the right, on wide screens only
      if (kind === 'hero' && wide) {
        const tags = [
          [zB + 1, '.mat  21x21 module rows, 441 codes'],
          [zC - 2, '.ecc  codewords  |  data  |  reed-solomon'],
          [zD, '.url  mini-code id table'],
        ];
        for (const [y, label] of tags) {
          if (y < 1 || y >= rows) continue;
          const xa = cols - label.length - 6;
          let free = true;
          for (let x = xa - 1; x < xa + label.length + 1; x++) if (grid.style[y][x] !== ST.DUMP) free = false;
          if (!free) continue;
          grid.text[y] = grid.text[y].slice(0, xa) + label + grid.text[y].slice(xa + label.length);
          for (let x = xa; x < xa + label.length; x++) grid.style[y][x] = ST.TAG;
        }
      }

      // ---- dissolve: the grey strata crumble into the white page
      const rnd = rng(kind === 'hero' ? 42 : 99);
      const from = kind === 'hero' ? Math.max(zD + 2, rows - 10) : 0;
      const to = kind === 'hero' ? rows : rows;
      for (let y = from; y < to; y++) {
        let t = (y - from) / Math.max(1, to - from);           // 0 = solid, 1 = gone
        if (kind !== 'hero') t = 1 - t;                         // the foot builds up instead
        for (let x = 0; x < cols; x++) {
          if (grid.style[y][x] === ST.CLEAR) continue;
          const keepBg = rnd() > Math.pow(t, 0.7) * 1.05;
          const keepCh = rnd() > t * 1.25;
          if (!keepBg) grid.bg[y][x] = 0;
          if (!keepCh) grid.style[y][x] = ST.CLEAR;
          if (!keepBg && rnd() < 0.0025) { grid.bg[y][x] = 2; grid.style[y][x] = ST.CLEAR; }   // a stray pink cell
          // whole blocks drop out together, not single specks
          if (!keepBg && rnd() < 0.3 && x + 1 < cols) { grid.bg[y][x + 1] = 0; grid.style[y][x + 1] = ST.CLEAR; x++; }
        }
      }

      // ---- canvas size
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.ceil(W * dpr);
      canvas.height = Math.ceil(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      grid.dpr = dpr;
      return true;
    }

    function draw() {
      if (!grid) return;
      const { cols, rows, cw, lh, f, dpr, text, style, bg, shift, rules, logo } = grid;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, grid.W, grid.H);
      g.font = `${f}px ${FONT}`;
      g.textBaseline = 'middle';
      const cutRow = logo ? logo.top + Math.ceil(logo.total * reveal) : Infinity;

      for (let y = 0; y < rows; y++) {
        const ox = shift[y] * cw, ty = y * lh;
        const st = style[y], b = bg[y], line = text[y];
        // backgrounds, in runs
        let x = 0;
        while (x < cols) {
          let s = st[x] === ST.PINK || st[x] === ST.TAG ? (st[x] === ST.PINK && y >= cutRow ? 1 : 2) : b[x];
          let e = x + 1;
          const same = k => (st[k] === ST.PINK || st[k] === ST.TAG ? (st[k] === ST.PINK && y >= cutRow ? 1 : 2) : b[k]) === s;
          while (e < cols && same(e)) e++;
          if (s === 1) { g.fillStyle = PAPER; g.fillRect(ox + x * cw, ty, (e - x) * cw + 0.5, lh + 0.5); }
          else if (s === 2) { g.fillStyle = PINK; g.fillRect(ox + x * cw, ty, (e - x) * cw + 0.5, lh + 0.5); }
          x = e;
        }
        // characters, in runs of the same colour
        x = 0;
        while (x < cols) {
          const s = st[x];
          let e = x + 1;
          while (e < cols && st[e] === s) e++;
          if (s !== ST.CLEAR) {
            const pinkOn = s === ST.TAG || (s === ST.PINK && y < cutRow);
            g.fillStyle = pinkOn ? '#fff' : s === ST.GUT ? GUTTER : CHAR;
            g.fillText(line.slice(x, e), ox + x * cw, ty + lh / 2 + 0.5);
          }
          x = e;
        }
      }
      g.fillStyle = RULE;
      for (const y of rules) g.fillRect(0, y * lh - 0.5, grid.W, 1);
    }

    function render() {
      if (!layout()) return;
      draw();
    }

    function intro() {
      if (reduce || !grid || !grid.logo) { reveal = 1; draw(); return; }
      const t0 = performance.now(), ms = 700;
      reveal = 0;
      (function step(now) {
        reveal = Math.min(1, (now - t0) / ms);
        draw();
        if (reveal < 1) requestAnimationFrame(step);
      })(t0);
    }

    return { render, intro };
  }

  // ------------------------------------------------------------ wire up
  const dumps = [];
  const hero = document.querySelector('.hero .dump');
  if (hero) dumps.push(Dump(hero, 'hero'));
  document.querySelectorAll('.dump.foot').forEach(c => dumps.push(Dump(c, 'foot')));

  function renderAll() {
    if (typeof PX !== 'undefined') PX.renderAll();   // the date in the hero changes the hero's height
    dumps.forEach(d => d.render());
  }

  const ready = document.fonts && document.fonts.load
    ? Promise.all([document.fonts.load(`12px ${FONT}`), document.fonts.load(`800 24px ${FONT}`)]).catch(() => {})
    : Promise.resolve();
  // the hero only gets its final height here; a link to #program must still land on #program
  const startY = scrollY;
  ready.then(() => {
    renderAll();
    if (dumps[0]) dumps[0].intro();
    const target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target && Math.abs(scrollY - startY) < 4) target.scrollIntoView({ block: 'start' });
  });

  let t = 0, lastW = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === lastW) return;
    lastW = innerWidth;
    clearTimeout(t);
    t = setTimeout(renderAll, 150);
  });
})();
