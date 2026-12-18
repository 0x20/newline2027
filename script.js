// ---------------------------------------------------------------- decode effect: text resolves out of hex when it scrolls in
(function decode() {
    const GLYPHS = '0123456789abcdef';
    const targets = document.querySelectorAll('[data-decode]');
    if (!targets.length || !('IntersectionObserver' in window)) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    function run(el) {
        if (el.children.length) return;
        const final = el.textContent;
        const start = performance.now(), dur = 400 + Math.min(500, final.length * 10);
        function tick(now) {
            const p = Math.min(1, (now - start) / dur);
            const solved = Math.floor(p * final.length);
            let out = final.slice(0, solved);
            for (let i = solved; i < final.length; i++) {
                out += final[i] === ' ' ? ' ' : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
            }
            el.textContent = out;
            if (p < 1) requestAnimationFrame(tick); else el.textContent = final;
        }
        requestAnimationFrame(tick);
    }

    const io = new IntersectionObserver(entries => {
        for (const e of entries) if (e.isIntersecting) { run(e.target); io.unobserve(e.target); }
    }, { threshold: 0.6 });
    targets.forEach(el => io.observe(el));
    window.decodeElement = run;
})();

// ---------------------------------------------------------------- DJ names under the silent disco rows
(function populateDjs() {
    const targets = document.querySelectorAll('[data-djs-day]');
    if (!targets.length) return;
    fetchScheduleDays().then(days => {
        for (const row of targets) {
            const day = days.find(d => d.date === row.dataset.djsDay);
            if (!day) continue;
            const n = row.querySelector('.n');
            for (const s of day.sessions) {
                const name = speakersText(s) || s.title;
                if (!name) continue;
                const span = document.createElement('span');
                span.className = 'dj';
                span.textContent = name;
                n.appendChild(span);
            }
        }
    }).catch(() => {});
})();

// ---------------------------------------------------------------- live schedule from pretalx
(function renderSchedule() {
    const container = document.getElementById('schedule');
    if (!container) return;
    const fallbackPage = container.dataset.schedulePage;

    // "2027-05-22" -> "SAT 22 MAY"
    function dayLabel(iso) {
        const [y, m, d] = iso.split('-').map(Number);
        const date = new Date(y, m - 1, d);
        const wd = date.toLocaleDateString('en-GB', { weekday: 'short' });
        const mo = date.toLocaleDateString('en-GB', { month: 'short' });
        return `${wd} ${d} ${mo}`.toUpperCase();
    }

    fetchScheduleDays()
        .then(days => {
            const rows = [];
            for (const day of days) {
                if (!day.sessions.length) continue;
                const d = document.createElement('div');
                d.className = 'day';
                d.textContent = dayLabel(day.date);
                rows.push(d);
                for (const s of day.sessions) rows.push(buildRow(s));
            }
            if (!rows.length) { renderFallback(container, fallbackPage); return; }
            container.replaceChildren(...rows);
        })
        .catch(() => renderFallback(container, fallbackPage));

    function buildRow(s) {
        const row = document.createElement('div');
        row.className = 'row';

        const t = document.createElement('span');
        t.className = 't';
        t.textContent = s.start || '';
        row.appendChild(t);

        const dots = document.createElement('span');
        dots.className = 'dots';
        row.appendChild(dots);

        const n = document.createElement('span');
        n.className = 'n';
        if (s.url) {
            const a = document.createElement('a');
            a.href = s.url; a.target = '_blank'; a.rel = 'noopener';
            a.textContent = s.title || 'Untitled';
            n.appendChild(a);
        } else {
            n.appendChild(document.createTextNode(s.title || 'Untitled'));
        }
        const bits = [speakersText(s), formatDuration(s.duration), s.room].filter(Boolean);
        if (bits.length) {
            const small = document.createElement('small');
            small.textContent = bits.join(' / ');
            n.appendChild(small);
        }
        row.appendChild(n);
        return row;
    }

    function renderFallback(el, page) {
        const day = document.createElement('div');
        day.className = 'day';
        day.textContent = 'TALKS & WORKSHOPS';
        const row = document.createElement('div');
        row.className = 'row status';
        const n = document.createElement('span');
        n.className = 'n';
        n.textContent = 'SCHEDULE NOT PUBLISHED YET. ';
        if (page) {
            const a = document.createElement('a');
            a.href = page; a.target = '_blank'; a.rel = 'noopener';
            a.textContent = 'CHECK THE CFP SITE';
            n.appendChild(a);
        }
        row.appendChild(n);
        el.replaceChildren(day, row);
    }
})();

// ---------------------------------------------------------------- map: scrolling passes over it until it is clicked
(function mapGuard() {
    document.querySelectorAll('.map').forEach(map => {
        const off = () => map.classList.remove('live');
        map.addEventListener('click', () => map.classList.add('live'));
        map.addEventListener('mouseleave', off);
        addEventListener('scroll', off, { passive: true });
    });
})();
