/* The headline says he builds APIs and studies how to attack them, so it can be attacked:
   the pointer breaks the letters into grains and they put themselves back together.
   At rest it is drawn exactly as the text underneath, which stays selectable and readable
   by assistive technology. Under reduced motion only that text is shown. */
(function () {
    'use strict';

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const title = document.querySelector('h1'), hero = document.querySelector('.hero');
    const GRAIN = 3, PAD = 90, REACH = 58, SHED = 72;   // px; SHED is the stretch at the very end that never quite holds
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    const sheet = document.createElement('canvas'), ink = sheet.getContext('2d', { willReadFrequently: true });
    canvas.setAttribute('aria-hidden', 'true');
    title.append(canvas);

    let grains = [], dpr = 1, W = 0, H = 0, running = false;
    const pointer = { x: -999, y: -999, vx: 0, vy: 0, on: false };

    function build() {
        const box = title.getBoundingClientRect(), style = getComputedStyle(title);
        dpr = Math.min(2, window.devicePixelRatio || 1);
        W = Math.ceil(box.width) + PAD * 2;
        H = Math.ceil(box.height) + PAD * 2;
        canvas.width = sheet.width = W * dpr;
        canvas.height = sheet.height = H * dpr;
        canvas.style.width = W + 'px';
        canvas.style.height = H + 'px';

        // Each character goes where the browser put it, so wrapping and kerning match
        ink.setTransform(dpr, 0, 0, dpr, 0, 0);
        ink.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
        ink.fillStyle = style.getPropertyValue('--title');
        const rise = ink.measureText('H').fontBoundingBoxAscent, range = document.createRange();
        let end = { x: 0, y: 0 };
        title.querySelectorAll('span').forEach(function (span) {
            const node = span.firstChild;
            for (let i = 0; i < node.length; i++) {
                range.setStart(node, i);
                range.setEnd(node, i + 1);
                const r = range.getBoundingClientRect(), x = r.left - box.left + PAD, y = r.top - box.top + PAD;
                if (!r.width) continue;
                ink.fillText(node.data[i], x, y + rise);
                end = { x: x + r.width, y: y };
            }
        });

        let n = 11;
        const rnd = function () { n = (n * 16807) % 2147483647; return n / 2147483647; };
        const data = ink.getImageData(0, 0, sheet.width, sheet.height).data, step = GRAIN * dpr;
        grains = [];
        for (let y = 0; y < H; y += GRAIN) {
            for (let x = 0; x < W; x += GRAIN) {
                let seen = false;
                for (let b = 0; b < step && !seen; b++) for (let a = 0; a < step && !seen; a++) {
                    const i = ((Math.round(y * dpr) + b) * sheet.width + Math.round(x * dpr) + a) * 4 + 3;
                    seen = data[i] > 8;
                }
                if (!seen) continue;
                const near = y > end.y ? Math.max(0, 1 - (end.x - x) / SHED) : 0, loose = rnd() < near * 0.2;
                const far = loose ? 4 + Math.pow(rnd(), 1.8) * 74 : 0;
                grains.push({
                    x: x, y: y, hx: far, hy: loose ? (rnd() - 0.6) * far * 0.45 : 0, fade: loose ? 1 - far / 105 : 1,
                    dx: far, dy: 0, vx: 0, vy: 0, mass: 0.5 + Math.pow(rnd(), 2) * 5
                });
                const g = grains[grains.length - 1];
                g.dy = g.hy;
            }
        }
        draw();
    }

    function draw() {
        const s = GRAIN * dpr;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(sheet, 0, 0);
        const moved = grains.filter(function (g) { return Math.abs(g.dx) > 0.3 || Math.abs(g.dy) > 0.3; });
        moved.forEach(function (g) { ctx.clearRect(g.x * dpr, g.y * dpr, s, s); });
        moved.forEach(function (g) {
            ctx.globalAlpha = g.fade;
            ctx.drawImage(sheet, g.x * dpr, g.y * dpr, s, s, Math.round((g.x + g.dx) * dpr), Math.round((g.y + g.dy) * dpr), s, s);
        });
        ctx.globalAlpha = 1;
    }

    function tick(time, ms) {
        const f = Math.min(2, ms / 16.7);
        let busy = false;
        for (let i = 0; i < grains.length; i++) {
            const g = grains[i];
            if (pointer.on) {
                const px = g.x + g.dx - pointer.x, py = g.y + g.dy - pointer.y, r = Math.hypot(px, py) || 1;
                if (r < REACH) {
                    const push = Math.pow(1 - r / REACH, 2) * 5.5 / g.mass * f;
                    g.vx += px / r * push + pointer.vx * 0.05 * (1 - r / REACH);
                    g.vy += py / r * push + pointer.vy * 0.05 * (1 - r / REACH);
                }
            }
            if (!g.vx && !g.vy && g.dx === g.hx && g.dy === g.hy) continue;
            const drag = Math.pow(0.86, f);
            g.vx = (g.vx + (g.hx - g.dx) * 0.03 * f) * drag;
            g.vy = (g.vy + (g.hy - g.dy) * 0.03 * f) * drag;
            g.dx += g.vx * f;
            g.dy += g.vy * f;
            if (Math.abs(g.vx) + Math.abs(g.vy) < 0.02 && Math.abs(g.hx - g.dx) + Math.abs(g.hy - g.dy) < 0.3) {
                g.dx = g.hx; g.dy = g.hy; g.vx = g.vy = 0;
            } else busy = true;
        }
        pointer.vx *= 0.8;
        pointer.vy *= 0.8;
        draw();
        if (!busy) { running = false; gsap.ticker.remove(tick); }
    }
    function strike(e) {
        const box = canvas.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
        if (pointer.on) { pointer.vx = x - pointer.x; pointer.vy = y - pointer.y; }
        pointer.x = x;
        pointer.y = y;
        pointer.on = x > 0 && y > 0 && x < W && y < H;
        if (pointer.on && !running) { running = true; gsap.ticker.add(tick); }
    }
    const release = function () { pointer.on = false; };
    hero.addEventListener('pointermove', strike);
    hero.addEventListener('pointerdown', strike);
    hero.addEventListener('pointerleave', release);
    hero.addEventListener('pointercancel', release);
    hero.addEventListener('pointerup', function (e) { if (e.pointerType === 'touch') release(); });

    document.fonts.load("500 40px 'Funnel Display'").catch(function () {}).then(function () {
        build();
        title.classList.add('grainy');
        new ResizeObserver(build).observe(title);
        document.addEventListener('site:language', build);
        new MutationObserver(build).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    });
})();
