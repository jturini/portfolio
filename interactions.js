/* Motion (motion.dev) answers what the visitor does, and assembles the
   "About" figures once, in the order the real thing would happen.
   GSAP keeps the continuous scenes (dust.js, figures.js).
   Under reduced motion none of this runs and everything is simply in place. */
(function () {
    'use strict';
    if (!window.Motion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const animate = Motion.animate, stagger = Motion.stagger;
    const SNAP = { type: 'spring', stiffness: 520, damping: 42 };
    const all = function (sel, from) { return Array.from((from || document).querySelectorAll(sel)); };

    /* ---------- Selection that travels ----------
       The highlight lives inside the active element and starts where the last one was. */
    const last = {}, holder = {};
    function mark(key, active, travel) {
        if (holder[key]) {
            holder[key].classList.remove('has-mark');
            const old = holder[key].querySelector('.mark');
            if (old) old.remove();
        }
        holder[key] = active;
        if (!active) { last[key] = null; return; }
        const m = document.createElement('i');
        m.className = 'mark';
        m.dataset.key = key;
        active.classList.add('has-mark');
        active.prepend(m);
        const to = active.getBoundingClientRect(), y = window.scrollY, from = last[key];
        // The header is fixed to the window; everything else moves with the page
        last[key] = to.width ? { left: to.left, top: to.top + (key === 'nav' || key === 'lang' ? 0 : y), width: to.width } : null;
        if (!travel || !from || !to.width) return;
        animate(m, {
            x: [from.left - to.left, 0], y: [from.top - last[key].top, 0], width: [from.width + 'px', to.width + 'px']
        }, SNAP).finished.then(function () { m.style.width = ''; });
    }

    /* ---------- App window ---------- */
    let rows = {}, shown = null;
    const byId = function () {
        const out = {};
        all('#list .item').forEach(function (r) { out[r.dataset.item] = r; });
        return out;
    };
    document.addEventListener('app:before', function () {
        rows = {};
        const now = byId();
        Object.keys(now).forEach(function (id) { rows[id] = now[id].getBoundingClientRect().top; });
    });
    function afterRender() {
        const now = byId(), first = shown === null;
        const active = document.querySelector('#list [aria-current]');
        mark('filter', document.querySelector('#filters [aria-pressed="true"]'), !first);
        mark('row', active, !first && active.dataset.item in rows);
        if (!first) {
            let fresh = 0;
            Object.keys(now).forEach(function (id) {
                const moved = rows[id] - now[id].getBoundingClientRect().top;
                if (!(id in rows)) animate(now[id], { opacity: [0, 1] }, { duration: 0.25, delay: 0.06 + 0.03 * fresh++ });
                else if (moved) animate(now[id], { y: [moved, 0] }, SNAP);
            });
            if (active.dataset.item !== shown) {
                animate(all('#detail > *'), { opacity: [0, 1], x: [10, 0] }, { duration: 0.28, delay: stagger(0.04), ease: 'easeOut' });
            }
        }
        shown = active.dataset.item;
        pressable(all('#detail .btn'));
    }
    document.addEventListener('app:after', afterRender);

    /* ---------- Buttons, header ---------- */
    function pressable(nodes) {
        Motion.press(nodes, function (node) {
            animate(node, { scale: 0.96 }, SNAP);
            return function () { animate(node, { scale: 1 }, SNAP); };
        });
    }
    pressable(all('.links .btn, .nav-cta').filter(function (b) { return !b.closest('#detail'); }));
    afterRender();

    // The highlight follows the pointer along the links, then returns to the current section
    const nav = document.querySelector('.site-nav');
    nav.classList.add('marked');
    const here = function (travel) { mark('nav', nav.querySelector('[aria-current]'), travel !== false); };
    let hovering = false;
    document.addEventListener('site:section', function () { if (!hovering) here(); });
    all('a', nav).forEach(function (a) {
        a.addEventListener('pointerenter', function (e) {
            if (e.pointerType === 'touch') return;
            hovering = true;
            mark('nav', a, true);
        });
    });
    nav.addEventListener('pointerleave', function () { hovering = false; here(); });
    const language = function (travel) { mark('lang', document.querySelector('.lang [aria-pressed="true"]'), travel); };
    language(false);
    document.addEventListener('site:language', function () { language(true); here(false); });
    let turns = 0;
    document.getElementById('theme-toggle').addEventListener('click', function () {
        animate(this.querySelector('svg'), { rotate: ++turns * 180 }, { type: 'spring', stiffness: 260, damping: 22 });
    });
    document.addEventListener('site:menu', function (e) {
        if (e.detail) animate(all('.site-nav a'), { opacity: [0, 1], y: [-8, 0] }, { duration: 0.24, delay: stagger(0.035), ease: 'easeOut' });
    });

    /* ---------- "About" figures: each assembles once, when it comes into view ---------- */
    const POP = { type: 'spring', stiffness: 420, damping: 24 };
    const at = function (o, delay) { return Object.assign({}, o, { delay: delay }); };
    function once(sel, nodes, play) {
        const box = document.querySelector(sel);
        const parts = nodes(box);
        parts.forEach(function (p) { p.style.opacity = 0; });
        const stop = Motion.inView(box, function () { stop(); play(box); }, { amount: 0.55 });
    }

    // The lookup is handed down: each layer appears, then the value lands in it
    once('.query', function (b) { return all('li, em', b); }, function (b) {
        all('li', b).forEach(function (row, i) {
            animate(row, { opacity: [0, 1], y: [-8, 0] }, { duration: 0.4, delay: i * 0.4, ease: 'easeOut' });
            animate(row.querySelector('em'), { opacity: [0, 1], y: [-14, 0] }, at(POP, i * 0.4 + 0.3));
        });
    });

    // The shield comes first and protection spreads outwards along the wires
    once('.hub', function (b) { return all('.node, .wires circle', b).concat(all('.wires > path', b)); }, function (b) {
        animate(b.querySelector('.core'), { opacity: [0, 1] }, { duration: 0.4 });
        animate(b.querySelector('.wires > path'), { opacity: [0, 1], pathLength: [0, 1] }, { duration: 1.1, delay: 0.3, ease: 'easeInOut' });
        animate(all('.wires circle', b), { opacity: [0, 1] }, { duration: 0.2, delay: stagger(0.13, { startDelay: 0.45 }) });
        animate(['.a', '.b', '.d', '.c', '.e'].map(function (s) { return b.querySelector(s); }), { opacity: [0, 1] }, { duration: 0.35, delay: stagger(0.17, { startDelay: 0.5 }) });
    });

    // Commit, pipeline, deploy; only then does the bar fill and the status appear
    once('.flow', function (b) { return Array.from(b.children).concat(all('.bar, .ready', b.parentNode)); }, function (b) {
        animate(Array.from(b.children), { opacity: [0, 1], x: [-6, 0] }, { duration: 0.3, delay: stagger(0.2), ease: 'easeOut' });
        const bar = b.parentNode.querySelector('.bar');
        bar.style.transformOrigin = 'left';
        animate(bar, { opacity: [0, 1], scaleX: [0, 1] }, { duration: 0.9, delay: 1.1, ease: 'easeInOut' });
        animate(b.parentNode.querySelector('.ready'), { opacity: [0, 1] }, { duration: 0.3, delay: 1.95 });
    });

    // The monitoring line is plotted left to right, readings land as it passes them
    once('.chart', function (b) { return all('svg, i', b); }, function (b) {
        const T = 1.5;
        animate(b.querySelector('svg'), { opacity: [1, 1], clipPath: ['inset(0% 100% 0% 0%)', 'inset(0% 0% 0% 0%)'] }, { duration: T, ease: 'linear' });
        all('i', b).forEach(function (dot) {
            animate(dot, { opacity: [0, 1], scale: [0, 1] }, at(POP, T * parseFloat(dot.style.left) / 100));
        });
    });

    once('#formacao .records', function (b) { return all('.status', b); }, function (b) {
        animate(all('.status', b), { opacity: [0, 1], scale: [0.3, 1] }, at(POP, stagger(0.14)));
    });
})();
