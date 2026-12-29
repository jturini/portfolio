/* The figures under the articles. Each has two sides, chosen with a switch, plays once when
   it comes into view and again when the side changes, and then rests on its last frame. */
(function () {
    'use strict';

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const all = function (sel, from) { return Array.from(from.querySelectorAll(sel)); };

    function sides(story, play) {
        const buttons = all('.swap button', story);
        buttons.forEach(function (b) {
            b.addEventListener('click', function () {
                if (story.dataset.side === b.value) return;
                story.dataset.side = b.value;
                story.querySelector('.say').setAttribute('aria-live', 'polite');
                buttons.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
                play();
            });
        });
        if (still) return;
        const stop = Motion.inView(story, function () { stop(); play(); }, { amount: 0.45 });
    }

    /* ---------- Tomcat: the attacker's terminal, the server, and what passes between them ---------- */
    (function () {
        const lab = document.getElementById('w-tomcat');
        const steps = all('.steps button', lab);
        const VIEWS = { a: ['home', 'login', 'apps', 'apps'], b: ['home', 'file'] };
        const HOLD = 2600;
        let timer;

        function go(n) {
            const side = lab.dataset.side, views = VIEWS[side];
            lab.dataset.step = n;
            all('[data-at]', lab).forEach(function (el) {
                const mine = !el.dataset.on || el.dataset.on === side, at = Number(el.dataset.at);
                const only = el.hasAttribute('data-only');
                el.hidden = !mine || (only ? at !== n : at > n);
                el.classList.toggle('now', mine && at === n);
            });
            all('[data-view]', lab).forEach(function (v) { v.hidden = v.dataset.view !== views[n - 1]; });
            steps.forEach(function (b, i) {
                b.disabled = i >= views.length;
                b.classList.toggle('past', i < n);
                if (i === n - 1) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
            });
        }
        function play() {
            const last = VIEWS[lab.dataset.side].length;
            clearTimeout(timer);
            if (still) { go(last); return; }
            (function next(n) {
                go(n);
                if (n < last) timer = setTimeout(next, HOLD, n + 1);
            })(1);
        }
        steps.forEach(function (b, i) {
            b.addEventListener('click', function () {
                clearTimeout(timer);
                lab.querySelector('.say').setAttribute('aria-live', 'polite');
                go(i + 1);
            });
        });
        go(still ? 4 : 1);
        sides(lab, play);
    })();

    /* ---------- TCP: messages on their way to a server with a fixed number of places ---------- */
    (function () {
        const net = document.getElementById('w-tcp');
        const canvas = net.querySelector('canvas'), ctx = canvas.getContext('2d');
        const slots = all('.slots-tcp i', net), used = net.querySelector('.used');
        const TRIP = 0.85, FULL = slots.length;
        const END = { a: 5.6, b: 6.4 };
        const LATE = 5;                           // when somebody honest tries to get in
        let now = END.a, run, w = 0, h = 0, ink = '255, 255, 255', chip = '#17181A';

        const born = function (i) { return 0.15 + i * 0.08; };
        // Scattered, but the same way every time
        const spread = function (i) { const n = Math.sin(i * 12.9898 + 4) * 43758.5453; return n - Math.floor(n); };
        const lane = function (i) { return h * (i + 0.5) / 3; };

        function line(x0, y0, x1, y1, a) {
            ctx.strokeStyle = 'rgba(' + ink + ',' + a + ')';
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        }
        function tag(text, k, y, dim) {
            const size = w < 160 ? 10 : 12, wide = text.length * size * 0.6 + 14, tall = size + 10;
            const x = wide / 2 + (w - wide) * k;
            ctx.beginPath(); ctx.roundRect(x - wide / 2, y - tall / 2, wide, tall, 5);
            ctx.fillStyle = chip; ctx.fill();
            ctx.strokeStyle = 'rgba(' + ink + ',' + (dim ? 0.22 : 0.4) + ')'; ctx.stroke();
            ctx.font = '500 ' + size + "px 'JetBrains Mono', monospace";
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = 'rgba(' + ink + ',' + (dim ? 0.6 : 0.95) + ')';
            ctx.fillText(text, x, y + 0.5);
        }
        const ease = function (k) { return k * k * (3 - 2 * k); };

        function normal(t) {
            let taken = 0;
            for (let i = 0; i < 3; i++) {
                const y = lane(i), at = t - 0.2 - i * 1.15, leg = Math.floor(at / TRIP);
                const open = at >= TRIP * 3;
                line(0, y, w, y, open ? 0.75 : 0.13);
                if (at >= 0 && leg < 3) {
                    const k = ease(at / TRIP - leg);
                    tag(['SYN', 'SYN-ACK', 'ACK'][leg], leg === 1 ? 1 - k : k, y, leg === 1);
                }
                slots[i].className = open ? 'open' : at >= TRIP ? 'held' : '';
                if (at >= TRIP) taken++;
            }
            for (let i = 3; i < FULL; i++) slots[i].className = '';
            return taken;
        }
        function flood(t) {
            const from = lane(0.5), door = lane(2);
            let taken = 0;
            for (let i = 0; i < FULL; i++) {
                const to = h * (0.04 + 0.58 * spread(i)), at = (t - born(i)) / TRIP;
                if (at > 0) line(0, from, w, to, 0.07);
                if (at > 0 && at < 1) {
                    ctx.fillStyle = 'rgba(' + ink + ',0.95)';
                    ctx.fillRect(w * at - 3, from + (to - from) * at - 2, 6, 4);
                }
                // The answer goes out and nobody picks it up
                if (at > 1 && at < 1.7) {
                    const k = 1 - (at - 1);
                    ctx.fillStyle = 'rgba(' + ink + ',' + 0.45 * (1 - (at - 1) / 0.7) + ')';
                    ctx.fillRect(w * k - 2, from + (to - from) * k - 1, 4, 2);
                }
                slots[i].className = at >= 1 ? 'held' : '';
                if (at >= 1) taken++;
            }
            line(0, door, w, door, 0.13);
            if (t > LATE) tag('SYN', ease(Math.min(1, (t - LATE) / TRIP)), door, false);
            return taken;
        }
        function draw() {
            ctx.clearRect(0, 0, w, h);
            const bad = net.dataset.side === 'b';
            used.textContent = (bad ? flood : normal)(now);
            net.classList.toggle('refused', bad && now >= LATE + TRIP);
        }
        function layout() {
            const dpr = Math.min(2, window.devicePixelRatio || 1), style = getComputedStyle(net);
            w = canvas.clientWidth; h = canvas.clientHeight;
            canvas.width = w * dpr; canvas.height = h * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.lineWidth = 1;
            ink = style.getPropertyValue('--ink').trim();
            chip = style.getPropertyValue('--raise-2').trim();
            draw();
        }
        function play() {
            const end = END[net.dataset.side];
            if (run) run.stop();
            if (still) { now = end; draw(); return; }
            run = Motion.animate(0, end, { duration: end, ease: 'linear', onUpdate: function (v) { now = v; draw(); } });
        }
        new ResizeObserver(layout).observe(canvas);
        new MutationObserver(layout).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        document.fonts.ready.then(layout);
        if (!still) now = 0;
        sides(net, play);
    })();
})();
