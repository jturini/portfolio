/* ASCII outside the hero: one field of points, seen again at the opening of every
   section and at the end of the page. The pointer lights it from wherever it is. */
(function () {
    'use strict';

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const COLS = 360, RAMP = ' .:-=+';   // .field in styles.css is COLS x 0.6em wide
    const FINE = 288 / COLS;             // keeps the waves and the light the same size, however small the points

    // How dense the field is on its way down, from 0 (top) to 1 (bottom)
    const rising = function (d) { return 0.75 * Math.pow(d, 1.7); };                       // up to the edge of the page
    const passing = function (d) { return 0.62 * Math.pow(Math.sin(Math.PI * Math.pow(d, 0.7)), 1.6); }; // gone before the content

    function makeField(section, density, shift, height) {
        const pre = document.createElement('pre');
        pre.className = 'field';
        pre.setAttribute('aria-hidden', 'true');
        section.prepend(pre);
        const torch = { x: COLS / 2, y: 20, power: 0 };
        let depth = 0;

        function draw() {
            let out = '';
            for (let y = 0; y < depth; y++) {
                const base = density(y / depth), row = y + shift, wy = row * FINE;
                for (let x = 0; x < COLS; x++) {
                    const wx = x * FINE;
                    const n = Math.sin(x * 12.9898 + row * 78.233) * 43758.5453, dice = n - Math.floor(n);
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
            pre.textContent = out;
        }
        function light(to) { gsap.to(torch, Object.assign({ duration: 0.7, ease: 'power2.out', overwrite: true, onUpdate: draw }, to)); }
        return {
            layout: function () {
                depth = Math.ceil(height(section) / parseFloat(getComputedStyle(pre).fontSize));
                draw();
            },
            point: function (e) {
                const box = pre.getBoundingClientRect();
                if (e && e.clientY > box.top && e.clientY < box.bottom) {
                    light({ x: (e.clientX - box.left) / box.width * COLS, y: (e.clientY - box.top) / box.height * depth, power: 0.6 });
                } else if (torch.power > 0.01) light({ power: 0 });
            }
        };
    }

    const opening = function (section) {
        const intro = section.querySelector('.intro');
        return intro.offsetTop + intro.offsetHeight;
    };
    const fields = ['sobre', 'projetos', 'artigos', 'formacao'].map(function (id, i) {
        return makeField(document.getElementById(id), passing, 60 * (i + 1), opening);
    });
    fields.push(makeField(document.getElementById('contato'), rising, 0, function (s) { return s.offsetHeight; }));

    function layout() { fields.forEach(function (f) { f.layout(); }); }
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
    const main = document.querySelector('main');
    main.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'touch') fields.forEach(function (f) { f.point(e); });
    });
    main.addEventListener('pointerleave', function () { fields.forEach(function (f) { f.point(null); }); });
})();
