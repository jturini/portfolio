/* ASCII outside the hero: a field of points rising behind the contact section, up to
   the edge of the footer. The pointer lights it from wherever it is. */
(function () {
    'use strict';

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const COLS = 360, RAMP = ' .:-=+';   // .field in styles.css is COLS x 0.6em wide
    const FINE = 288 / COLS;             // keeps the waves and the light the same size, however small the points

    const section = document.getElementById('contato');
    const field = document.createElement('pre');
    field.className = 'field';
    field.setAttribute('aria-hidden', 'true');
    section.prepend(field);
    const torch = { x: COLS / 2, y: 20, power: 0 };
    let depth = 0;

    function draw() {
        let out = '';
        for (let y = 0; y < depth; y++) {
            const base = 0.75 * Math.pow(y / depth, 1.7), wy = y * FINE;   // denser on the way down
            for (let x = 0; x < COLS; x++) {
                const wx = x * FINE;
                const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, dice = n - Math.floor(n);
                const wave = 0.5 + 0.3 * Math.sin(wx * 0.045 + 1.4 * Math.sin(wy * 0.11)) + 0.2 * Math.sin(wy * 0.19 - wx * 0.021);
                let v = wave * base;
                if (torch.power > 0.01) {
                    const dx = (x - torch.x) * 0.6 * FINE, dy = (y - torch.y) * FINE;
                    v += torch.power * Math.exp(-(dx * dx + dy * dy) / 130);
                }
                out += dice < v ? RAMP[Math.min(RAMP.length - 1, 1 + Math.floor(v * 4 * (1 - dice)))] : ' ';
            }
            out += '\n';
        }
        field.textContent = out;
    }
    function layout() {
        depth = Math.ceil(section.offsetHeight / parseFloat(getComputedStyle(field).fontSize));
        draw();
    }
    layout();
    document.fonts.ready.then(layout);
    document.addEventListener('site:language', layout);
    let wait, width = window.innerWidth;
    window.addEventListener('resize', function () {
        if (window.innerWidth === width) return;
        width = window.innerWidth;
        clearTimeout(wait);
        wait = setTimeout(layout, 150);
    });

    if (still) return;
    function light(to) { gsap.to(torch, Object.assign({ duration: 0.7, ease: 'power2.out', overwrite: true, onUpdate: draw }, to)); }
    const off = function () { if (torch.power > 0.01) light({ power: 0 }); };
    const main = document.querySelector('main');
    main.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        const box = field.getBoundingClientRect();
        if (e.clientY > box.top && e.clientY < box.bottom) {
            light({ x: (e.clientX - box.left) / box.width * COLS, y: (e.clientY - box.top) / box.height * depth, power: 0.6 });
        } else off();
    });
    main.addEventListener('pointerleave', off);
})();
