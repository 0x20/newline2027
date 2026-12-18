// NewLine 2027: the code made of codes.
// 21x21 modules. A dark module is a grey square with a black mini code in it,
// a light module is white with a grey mini code. From a distance it scans as
// HTTPS://NEWLINE.GENT, up close every module is HTTPS://NEWLINE.GENT/<id>.
(function mosaic() {
  const canvas = document.querySelector('.mosaic');
  if (!canvas) return;
  const box = canvas.parentElement;
  const hl = box.querySelector('.hl');
  const out = document.querySelector('.readout');
  const field = k => out && out.querySelector(`[data-f="${k}"]`);
  const miniCv = out && out.querySelector('.mini');

  const DARK_BG = '#808080', DARK_FG = '#000', LIGHT_BG = '#fff', LIGHT_FG = '#8a8a8a';
  const QUIET = 1;                       // modules of white around the code (the page is white too)
  const M = CODES.bigMatrix(), N = M.length, SPAN = N + QUIET * 2;

  function draw() {
    const W = box.clientWidth;
    if (!W) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const S = Math.round(W * dpr);
    canvas.width = canvas.height = S;
    const g = canvas.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, S, S);
    const at = k => Math.round((k + QUIET) * S / SPAN);
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const x0 = at(c), x1 = at(c + 1), y0 = at(r), y1 = at(r + 1), size = x1 - x0;
        const dark = M[r][c];
        g.fillStyle = dark ? DARK_BG : LIGHT_BG;
        g.fillRect(x0, y0, size, y1 - y0);
        // the mini code fills 78% of its module, centred
        const inner = size * 0.78, pad = (size - inner) / 2;
        CODES.paint(g, CODES.mini(r * N + c), x0 + pad, y0 + pad, inner, dark ? DARK_FG : LIGHT_FG);
      }
    }
  }

  // ---------------------------------------------------------------- readout
  let current = -1;
  function show(i) {
    if (!out || i === current) return;
    current = i;
    const r = Math.floor(i / N), c = i % N, dark = M[r][c];
    field('id').textContent = CODES.id(i).toLowerCase();
    field('row').textContent = String(r).padStart(2, '0');
    field('col').textContent = String(c).padStart(2, '0');
    field('mod').textContent = dark ? 'dark' : 'light';
    const a = document.createElement('a');
    a.href = '/' + CODES.id(i).toLowerCase();
    a.textContent = CODES.pretty(i).replace('https://', '');
    field('url').replaceChildren(a);
    if (field('found')) field('found').textContent = `${CODES.found().size} / ${CODES.COUNT}`;

    if (miniCv) {
      const g = miniCv.getContext('2d'), S = miniCv.width;
      g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
      const m = CODES.mini(i), q = 2, cell = Math.floor(S / (m.length + q * 2));
      const off = Math.floor((S - cell * m.length) / 2);
      CODES.paint(g, m, off, off, cell * m.length, '#000');
    }
    if (hl) {
      const step = box.clientWidth / SPAN;
      hl.hidden = false;
      hl.style.left = (c + QUIET) * step + 'px';
      hl.style.top = (r + QUIET) * step + 'px';
      hl.style.width = hl.style.height = step + 'px';
    }
  }

  function pick(e) {
    const rect = canvas.getBoundingClientRect();
    const step = rect.width / SPAN;
    const c = Math.floor((e.clientX - rect.left) / step) - QUIET;
    const r = Math.floor((e.clientY - rect.top) / step) - QUIET;
    if (r < 0 || c < 0 || r >= N || c >= N) return;
    show(r * N + c);
  }
  canvas.addEventListener('pointermove', pick);
  canvas.addEventListener('pointerdown', pick);

  draw();
  show(Math.floor(N * N / 2));
  let t = 0, lastW = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === lastW) return;
    lastW = innerWidth;
    clearTimeout(t);
    t = setTimeout(() => { draw(); const i = current; current = -1; show(i); }, 150);
  });
})();
