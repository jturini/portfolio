/* The hero background: characters adrift at three depths, pushed aside by the pointer. */
(function () {
    'use strict';

    const hero = document.querySelector('.hero');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const dust = (function () {
        const view = document.createElement('canvas');
        view.className = 'dust';
        view.setAttribute('aria-hidden', 'true');
        hero.prepend(view);
        const pen = view.getContext('2d');
        // far to near: fewer, larger, brighter, quicker
        const DEPTHS = [
            { share: 0.66, size: 7, alpha: 0.3, speed: 3.5, set: '..:' },
            { share: 0.27, size: 10, alpha: 0.5, speed: 7, set: '.:+' },
            { share: 0.07, size: 14, alpha: 0.75, speed: 12, set: '+x*' }
        ];
        const pointer = { x: 0, y: 0, power: 0 };
        let W, H, dpr, motes = [], stamps, quiet;

        function stamp(char, size, color) {
            const c = document.createElement('canvas'), s = Math.ceil(size * dpr * 1.4);
            c.width = c.height = s;
            const p = c.getContext('2d');
            p.font = '500 ' + size * dpr + "px 'JetBrains Mono', monospace";
            p.textAlign = 'center';
            p.textBaseline = 'middle';
            p.fillStyle = color;
            p.fillText(char, s / 2, s / 2);
            return c;
        }
        function build() {
            const box = hero.getBoundingClientRect();
            const color = getComputedStyle(hero).color;
            const fresh = W !== box.width || !motes.length;
            W = box.width; H = box.height;
            dpr = Math.min(2, window.devicePixelRatio || 1);
            view.width = W * dpr;
            view.height = H * dpr;
            stamps = DEPTHS.map(function (d) { return Array.from(d.set, function (c) { return stamp(c, d.size, color); }); });
            const t = document.querySelector('.hero-text').getBoundingClientRect();
            quiet = { left: t.left - box.left, right: t.right - box.left, top: t.top - box.top, bottom: t.bottom - box.top };
            if (fresh) {
                // A repeatable scatter, thinner on the left, where the text is
                let n = 7;
                const rnd = function () { n = (n * 16807) % 2147483647; return n / 2147483647; };
                motes = [];
                DEPTHS.forEach(function (d, k) {
                    for (let i = W * H / 1500 * d.share; i > 0; i--) {
                        const x = Math.pow(rnd(), W > 760 ? 0.72 : 1);
                        motes.push({ k: k, x: x * W, y: rnd() * H, g: Math.floor(rnd() * d.set.length), phase: rnd() * 6.28, pace: 0.6 + rnd() * 0.8, dx: 0, dy: 0 });
                    }
                });
            }
            paint(0);
        }
        let time = 0;
        function paint(dt) {
            time += dt;
            pen.clearRect(0, 0, view.width, view.height);
            const reach = 150;
            for (let i = 0; i < motes.length; i++) {
                const m = motes[i], d = DEPTHS[m.k];
                if (dt) {
                    // Rises slowly and sways on a shared current, so neighbours move together
                    const sway = Math.sin(m.y * 0.006 + time * 0.22) + 0.6 * Math.sin(m.x * 0.005 - time * 0.16 + m.phase * 0.3);
                    m.x += sway * d.speed * m.pace * dt;
                    m.y -= d.speed * m.pace * (0.75 + 0.35 * Math.sin(m.x * 0.007 + time * 0.1)) * dt;
                    if (m.y < -20) m.y = H + 20;
                    if (m.x < -20) m.x = W + 20; else if (m.x > W + 20) m.x = -20;
                }
                let near = 0;
                if (pointer.power > 0.01) {
                    const px = m.x - pointer.x, py = m.y - pointer.y, r = Math.hypot(px, py) || 1;
                    near = Math.max(0, 1 - r / reach) * pointer.power;
                    const push = near * near * 34 * (0.4 + m.k * 0.4);
                    m.dx += (px / r * push - m.dx) * 0.12;
                    m.dy += (py / r * push - m.dy) * 0.12;
                } else { m.dx *= 0.94; m.dy *= 0.94; }
                let a = d.alpha * (0.62 + 0.38 * Math.sin(time * 0.7 * m.pace + m.phase)) * Math.min(1, (H - m.y) / 160) * Math.min(1, Math.max(0.12, (m.y - 44) / 70));  // fades out behind the header
                if (m.x > quiet.left - 20 && m.x < quiet.right && m.y > quiet.top - 10 && m.y < quiet.bottom + 10) a *= 0.4;
                a = Math.min(1, a + near * 0.45);
                if (a < 0.02) continue;
                pen.globalAlpha = a;
                const s = stamps[m.k][m.g];
                pen.drawImage(s, Math.round((m.x + m.dx) * dpr - s.width / 2), Math.round((m.y + m.dy) * dpr - s.height / 2));
            }
        }
        return { view: view, build: build, paint: paint, pointer: pointer };
    })();

    dust.build();
    document.fonts.load("500 12px 'JetBrains Mono'").then(dust.build);
    new MutationObserver(dust.build).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    new ResizeObserver(dust.build).observe(hero);
    if (still) return;

    /* ---------- Motion ---------- */
    gsap.from(dust.view, { opacity: 0, duration: 2, delay: 0.4, ease: 'power1.inOut' });
    // The dust only moves while the hero is on screen
    const drift = function (time, ms) { dust.paint(Math.min(0.05, ms / 1000)); };
    new IntersectionObserver(function (e) {
        if (e[e.length - 1].isIntersecting) gsap.ticker.add(drift); else gsap.ticker.remove(drift);
    }).observe(hero);
    hero.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        const area = hero.getBoundingClientRect();
        gsap.to(dust.pointer, { x: e.clientX - area.left, y: e.clientY - area.top, power: 1, duration: 0.35, ease: 'power2.out', overwrite: true });
    });
    hero.addEventListener('pointerleave', function () {
        gsap.to(dust.pointer, { power: 0, duration: 0.8, overwrite: true });
    });
})();
