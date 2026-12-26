/* Animated project figures.
   Each scene is a pure function of time: render(t) draws the exact state at
   t seconds. That keeps pausing, looping and switching language trivial.
   Scenes run only while on screen, and hold still under reduced motion. */
(function () {
    'use strict';

    const $ = function (id) { return document.getElementById(id); };
    const L = function () { return document.documentElement.lang === 'en' ? 1 : 0; };
    const clamp = function (v) { return Math.min(1, Math.max(0, v)); };
    const span = function (t, from, to) { return clamp((t - from) / (to - from)); };
    const ease = function (p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; };
    const setText = function (node, text) { if (node.textContent !== text) node.textContent = text; };
    function el(tag, cls, parent) {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (parent) parent.append(node);
        return node;
    }

    /* ---------- Inventory API: a stock shelf, one box per unit, moved by the calls below it ---------- */
    function apiScene() {
        const WIDE = 5, TALL = 7, STEP = 3.6;
        const START = [24, 8, 31, 0];
        // Every change is undone later on, so the loop closes on itself
        const OPS = [
            { m: 'GET', p: '/api/produtos', body: '', code: '200 OK' },
            { m: 'POST', p: '/api/produtos', body: '{ "nome": "Webcam", … }', code: '201 Created', bay: 3, to: 12 },
            { m: 'PUT', p: '/api/produtos/2', body: '{ "quantidade": 26 }', code: '200 OK', bay: 1, to: 26 },
            { m: 'DELETE', p: '/api/produtos/4', body: '', code: '204 No Content', bay: 3, to: 0 },
            { m: 'PUT', p: '/api/produtos/2', body: '{ "quantidade": 8 }', code: '200 OK', bay: 1, to: 8 }
        ];
        const bays = Array.from(document.querySelectorAll('#api-rack li')).map(function (bay) {
            const box = bay.querySelector('.slots');
            return {
                bay: bay, count: bay.querySelector('b'),
                slots: Array.from({ length: WIDE * TALL }, function (_, k) {
                    const slot = el('i', '', box);
                    slot.style.gridArea = (TALL - Math.floor(k / WIDE)) + ' / ' + (k % WIDE + 1);   // filled from the floor up
                    return { node: slot, was: '' };
                })
            };
        });
        const track = $('api-calls');
        const calls = Array.from({ length: 4 }, function () {
            const row = el('li', '', track);
            return { row: row, m: el('b', '', row), p: el('span', '', row), body: el('code', '', row), code: el('span', 'reply', row) };
        });
        return {
            length: STEP * OPS.length, rest: STEP * 3 - 0.4,
            render: function (t) {
                const now = Math.min(OPS.length - 1, Math.floor(t / STEP)), u = t - now * STEP, op = OPS[now];
                const stock = START.slice();
                OPS.slice(0, now).forEach(function (o) { if (o.to !== undefined) stock[o.bay] = o.to; });

                bays.forEach(function (b, n) {
                    const mine = op.bay === n, from = stock[n], to = mine ? op.to : from, gap = 1.1 / Math.max(1, Math.abs(to - from));
                    let count = 0;
                    b.slots.forEach(function (slot, k) {
                        let on = k < Math.min(from, to) ? 1 : 0, lit = 0;
                        if (k >= from && k < to) {                              // falls into place, then cools down
                            const start = 0.95 + (k - from) * gap;
                            on = Math.pow(span(u, start, start + 0.3), 2);
                            lit = 1 - span(u, start + 0.3, start + 1.1);
                        } else if (k >= to && k < from) {                       // taken from the top
                            const start = 0.95 + (from - 1 - k) * gap;
                            on = 1 - ease(span(u, start, start + 0.3));
                            lit = span(u, start - 0.15, start);
                        } else if (on && op.m === 'GET') {                      // counted as the reading passes
                            lit = clamp(1 - Math.abs(n * WIDE + k % WIDE + 2 - span(u, 0.9, 2.2) * (WIDE * 4 + 4)) / 2.5);
                        }
                        if (on > 0.5) count++;
                        const state = on.toFixed(2) + ' ' + lit.toFixed(2);
                        if (state === slot.was) return;
                        slot.was = state;
                        slot.node.style.setProperty('--on', on.toFixed(2));
                        slot.node.style.setProperty('--lit', lit.toFixed(2));
                    });
                    setText(b.count, String(count));
                    b.bay.classList.toggle('active', (mine || op.m === 'GET') && u > 0.8 && u < 3);
                    b.bay.classList.toggle('empty', !count);
                });

                // The log: earlier calls move up as the new one is typed
                calls.forEach(function (c, i) {
                    const o = OPS[(now - 3 + i + OPS.length) % OPS.length], current = i === 3;
                    const type = function (s, a, z) { return current ? s.slice(0, Math.ceil(s.length * span(u, a, z))) : s; };
                    setText(c.m, type(o.m, 0.1, 0.25));
                    setText(c.p, type(o.p, 0.25, 0.55));
                    setText(c.body, type(o.body, 0.55, 0.85));
                    setText(c.code, !current || u > 2.35 ? o.code : '');
                    c.row.style.opacity = current ? 1 : 0.45 + 0.55 * (i === 2 ? 1 - span(u, 0, 0.3) : 0);
                });
                track.style.transform = 'translateY(' + (-25 * ease(span(u, 0, 0.3))).toFixed(2) + '%)';
            }
        };
    }

    /* ---------- PyCat: a real session, and the bytes that make it ----------
       Commands, prompt and default port come from netcat.py. What crosses the
       wire is exactly what is sent, line breaks included. */
    function pycatScene() {
        const server = $('nc-server'), client = $('nc-client'), link = $('nc-link'), note = $('nc-note');
        // at: start time. type: seconds spent typing (absent = printed at once)
        const SERVER = [
            { at: 0.4, type: 1.1, cmd: true, text: ['python3 netcat.py -l -c -p 5555'] },
            { at: 1.8, text: ['[*] Escutando em 0.0.0.0:5555', '[*] Listening on 0.0.0.0:5555'] },
            { at: 5.3, text: ['[*] Conexão aceita de 10.0.0.9:51514', '[*] Connection accepted from 10.0.0.9:51514'] }
        ];
        const CLIENT = [
            { at: 2.2, type: 1.2, cmd: true, text: ['python3 netcat.py -t 10.0.0.5 -p 5555'] },
            { at: 6.6, prompt: true, type: 0.6, wait: 0.4, text: ['whoami'] },
            { at: 10.5, text: ['felipe'] },
            { at: 10.5, prompt: true, type: 0.5, wait: 0.5, text: ['uname'] },
            { at: 14.4, text: ['Linux'] },
            { at: 14.4, prompt: true, text: [''] }
        ];
        const PACKETS = [
            { at: 3.5, for: 0.6, up: true, flag: 'SYN' },
            { at: 4.1, for: 0.6, flag: 'SYN ACK' },
            { at: 4.7, for: 0.6, up: true, flag: 'ACK' },
            { at: 5.4, for: 1.2, data: 'Shell> ' },
            { at: 7.7, for: 1.2, up: true, data: 'whoami\n' },
            { at: 9.1, for: 1.4, data: 'felipe\nShell> ' },
            { at: 11.6, for: 1.2, up: true, data: 'uname\n' },
            { at: 13, for: 1.4, data: 'Linux\nShell> ' }
        ];
        const pick = function (arr) { return arr[L()] || arr[0]; };
        function build(box, script) {
            return script.map(function (s) {
                const line = el('p', '', box);
                if (s.cmd || s.prompt) el('span', 'ps', line).textContent = s.cmd ? '$ ' : 'Shell> ';
                return { s: s, line: line, out: el('span', s.cmd || s.prompt ? 'typed' : '', line) };
            });
        }
        const sLines = build(server, SERVER), cLines = build(client, CLIENT);
        function draw(lines, t) {
            let last = lines[0];
            lines.forEach(function (o) {
                const shown = t >= o.s.at || o === lines[0];
                o.line.hidden = !shown;
                o.line.classList.remove('cursor');
                if (!shown) return;
                last = o;
                const start = o.s.at + (o.s.wait || 0), text = pick(o.s.text);
                setText(o.out, o.s.type ? text.slice(0, Math.floor(text.length * span(t, start, start + o.s.type))) : text);
            });
            last.line.classList.add('cursor');
        }
        const cars = Array.from({ length: 14 }, function () { return el('i', 'byte', link); });
        let w = 0, h = 0, size = 0;
        const measure = function () { w = link.clientWidth; h = link.clientHeight; size = cars[0].offsetWidth; };
        new ResizeObserver(measure).observe(link);
        // The wire leaves the server at 8% of the width, crosses, and enters the client at 92%
        function place(d) {
            const a = w * 0.08, run = w * 0.84, half = h / 2;
            if (d < half) return [a, d];
            if (d < half + run) return [a + d - half, half];
            return [a + run, d - run];
        }
        return {
            length: 17, rest: 9.75,
            render: function (t) {
                if (!w) measure();
                draw(sLines, t);
                draw(cLines, t);
                const p = PACKETS.find(function (x) { return t >= x.at && t < x.at + x.for; });
                link.classList.toggle('live', !!p);
                const items = p ? (p.flag ? [p.flag] : Array.from(p.data, function (c) { return c.charCodeAt(0).toString(16).padStart(2, '0'); })) : [];
                const total = w * 0.84 + h, step = size + 2;
                const head = p ? span(t, p.at, p.at + p.for) * (total + items.length * step) : 0;
                cars.forEach(function (car, i) {
                    const d = head - i * step, on = i < items.length && d > 0 && d < total;
                    car.style.opacity = on ? Math.min(1, d / 14, (total - d) / 14) : 0;
                    if (!on) return;
                    const at = place(p.up ? total - d : d);
                    car.style.transform = 'translate(' + at[0].toFixed(1) + 'px,' + at[1].toFixed(1) + 'px) translate(-50%,-50%)';
                    car.classList.toggle('flag', !!p.flag);
                    setText(car, items[i]);
                });
                note.style.opacity = p && p.data ? 1 : 0;
                if (p && p.data) setText(note, JSON.stringify(p.data) + ', ' + p.data.length + ' bytes');
            }
        };
    }

    /* ---------- Brain scan CNN ----------
       Layer sizes follow model.py (224 input, then 16, 32 and 64 maps, 512 units,
       2 classes); six maps are drawn per layer. The scans are synthetic and the
       filters are plain edge detectors, not the trained weights, but the
       convolutions and pooling below really run. */
    function cnnScene() {
        const N = 48, ROWS = 8, SCAN = 3.2;
        const canvas = $('cnn-canvas'), ctx = canvas.getContext('2d');
        const pct = $('cnn-pct'), count = $('cnn-count');
        const FILTERS = [
            [-1, -1, -1, -1, 8, -1, -1, -1, -1], [-1, 0, 1, -2, 0, 2, -1, 0, 1], [-1, -2, -1, 0, 0, 0, 1, 2, 1],
            [1, 0, -1, 2, 0, -2, 1, 0, -1], [0, 1, 2, -1, 0, 1, -2, -1, 0], [1, 2, 1, 0, 0, 0, -1, -2, -1]
        ];
        // A synthetic axial slice. spot: bright region { x, y, r }, or null for a healthy scan
        function scan(n, spot, k, tall) {
            const out = new Float32Array(n * n), c = (n - 1) / 2;
            for (let y = 0; y < n; y++) {
                for (let x = 0; x < n; x++) {
                    const u = (x - c) / (n * 0.4), v = (y - c) / (n * tall), d = Math.hypot(u, v), a = Math.atan2(v, u);
                    let o = 0;
                    if (d < 1) o = 0.78;                                                         // skull
                    if (d < 0.9) o = 0.1;                                                        // fluid
                    if (d < 0.84 + 0.03 * Math.sin(a * 13 + k)) {
                        o = 0.36 + 0.13 * Math.sin(u * 15 + 3 * Math.sin(v * 7 + k)) * Math.cos(v * 13 + 2 * Math.sin(u * 6 + k));
                        if (Math.abs(u) < 0.03) o = 0.12;                                        // midline
                        if (Math.hypot((Math.abs(u) - 0.17) / 0.11, (v + 0.02) / 0.27) < 1) o = 0.06; // ventricles
                        const m = spot ? Math.hypot((u - spot.x) / spot.r, (v - spot.y) / (spot.r * 0.85)) : 9;
                        if (m < 1) o = 0.98 - 0.25 * m;
                    }
                    out[y * n + x] = o;
                }
            }
            return out;
        }
        // 3x3 convolution, ReLU, 2x2 max pooling, normalised to 0..1
        function layer(src, n, k) {
            const h = n / 2, out = new Float32Array(h * h);
            let max = 0.0001;
            for (let y = 1; y < n - 1; y++) {
                for (let x = 1; x < n - 1; x++) {
                    let s = 0;
                    for (let j = 0; j < 9; j++) s += k[j] * src[(y + Math.floor(j / 3) - 1) * n + x + (j % 3) - 1];
                    const q = (y >> 1) * h + (x >> 1);
                    if (s > out[q]) out[q] = s;
                    if (s > max) max = s;
                }
            }
            return out.map(function (v) { return v / max; });
        }
        function picture(data, n, floor) {
            const c = document.createElement('canvas');
            c.width = c.height = n;
            const p = c.getContext('2d'), img = p.createImageData(n, n);
            for (let i = 0; i < n * n; i++) {
                const g = 14 + Math.pow(data[i], 0.8) * 236;
                img.data.set([g, g, g, floor || data[i] ? 255 : 0], i * 4);
            }
            p.putImageData(img, 0, 0);
            return c;
        }
        const slice = scan(N, { x: 0.46, y: -0.34, r: 0.2 }, 0, 0.47), input = picture(slice, N, false);
        let maps = FILTERS.map(function () { return slice; }), n = N;
        const stacks = [0, 1, 2].map(function () {
            maps = maps.map(function (m, i) { return layer(m, n, FILTERS[i]); });
            n /= 2;
            return maps.map(function (m) { return picture(m, n, true); });
        });

        // Published test report: 80 images, 38 healthy (1 missed) and 42 with a tumour (2 missed)
        const TOTAL = 80, WRONG = [22, 51, 67];
        let seed = 11;
        const rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
        const kinds = Array.from({ length: TOTAL }, function (_, i) { return i < 42; });
        for (let i = TOTAL - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), a = kinds[i]; kinds[i] = kinds[j]; kinds[j] = a; }
        [true, true, false].forEach(function (want, w) {                      // two missed tumours, one false alarm
            if (kinds[WRONG[w]] === want) return;
            const j = kinds.findIndex(function (k, i) { return k === want && WRONG.indexOf(i) < 0; });
            kinds[j] = kinds[WRONG[w]];
            kinds[WRONG[w]] = want;
        });
        const minis = kinds.map(function (sick) {
            const side = rnd() < 0.5 ? -1 : 1;
            const spot = sick ? { x: side * (0.3 + rnd() * 0.25), y: rnd() * 0.9 - 0.45, r: 0.17 + rnd() * 0.14 } : null;
            return picture(scan(24, spot, rnd() * 6, 0.44 + rnd() * 0.04), 24, false);
        });
        const UNITS = Array.from({ length: 15 }, function () { return Math.pow(rnd(), 1.6); });

        let W = 0, H = 0, hover = null, now = 0;
        const white = function (a) { return 'rgba(255,255,255,' + a + ')'; };
        function fit() {
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            W = canvas.clientWidth;
            H = Math.round(W * 0.25 + 46 + W / 20 * 4);
            canvas.style.height = H + 'px';
            canvas.width = W * dpr;
            canvas.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        function frame(x, y, s, a) {
            ctx.strokeStyle = white(a);
            ctx.lineWidth = 1;
            ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(s) - 1, Math.round(s) - 1);
        }
        // What the filter sees, and the single point it produces
        function project(sx, sy, sw, dx, dy, dw) {
            ctx.strokeStyle = white(0.3);
            ctx.lineWidth = 0.75;
            ctx.beginPath();
            [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (c) { ctx.moveTo(sx + c[0] * sw, sy + c[1] * sw); ctx.lineTo(dx + c[0] * dw, dy + c[1] * dw); });
            ctx.stroke();
            ctx.fillStyle = white(0.14);
            ctx.fillRect(sx, sy, sw, sw);
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(sx, sy, sw, sw);
            ctx.fillStyle = '#fff';
            ctx.fillRect(dx, dy, dw, dw);
        }
        function sweep(p) {
            const s = p * ROWS, row = Math.min(ROWS - 1, Math.floor(s));
            return [s >= ROWS ? 1 : s % 1, row / (ROWS - 1)];
        }
        function render(t) {
            now = t;
            if (!W) fit();
            if (!W) return;
            const I = W * 0.25, cy = I / 2, o = W * 0.0105;
            const at = [{ x: 0.285, s: 0.15 }, { x: 0.5, s: 0.105 }, { x: 0.675, s: 0.068 }].map(function (d) { return { x: d.x * W, s: d.s * W, y: cy - d.s * W / 2 + 2.5 * o }; });
            const p = hover ? [1, 1, 1] : [span(t, 0.3, SCAN), span(t, SCAN, SCAN + 0.8), span(t, SCAN + 0.8, SCAN + 1.5)];
            ctx.clearRect(0, 0, W, H);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(input, 0, 0, I, I);

            stacks.forEach(function (stack, k) {
                const d = at[k];
                for (let i = stack.length - 1; i >= 0; i--) {
                    const x = d.x + i * o, y = d.y - i * o, q = clamp(p[k] * 1.25 - i * 0.05);
                    ctx.fillStyle = '#0D0E0F';
                    ctx.fillRect(x, y, d.s, d.s);
                    if (q > 0) {
                        const m = stack[i], cut = Math.max(1, Math.round(m.height * q));
                        ctx.globalAlpha = 1 - i * 0.11;
                        ctx.drawImage(m, 0, 0, m.width, cut, x, y, d.s, d.s * cut / m.height);
                        ctx.globalAlpha = 1;
                    }
                    frame(x, y, d.s, i ? 0.16 : 0.32);
                }
            });

            // Dense layer and the two classes
            const ux = W * 0.85, ox = W * 0.94, fire = hover ? 1 : span(t, SCAN + 1.5, SCAN + 1.9), say = hover ? 1 : span(t, SCAN + 1.9, SCAN + 2.2);
            const outs = [cy - W * 0.05, cy + W * 0.05], gap = I * 0.86 / (UNITS.length - 1), last = at[2];
            UNITS.forEach(function (v, i) {
                const y = cy - I * 0.43 + i * gap;
                ctx.lineWidth = 0.6;
                ctx.strokeStyle = white(0.05 + 0.16 * v * fire);
                ctx.beginPath(); ctx.moveTo(last.x + last.s + 5 * o, cy); ctx.lineTo(ux, y); ctx.stroke();
                outs.forEach(function (oy, j) {
                    ctx.strokeStyle = white(0.04 + (j ? 0.38 : 0.06) * v * say);
                    ctx.beginPath(); ctx.moveTo(ux, y); ctx.lineTo(ox, oy); ctx.stroke();
                });
                ctx.fillStyle = '#0D0E0F';
                ctx.beginPath(); ctx.arc(ux, y, W * 0.0062, 0, 7); ctx.fill();
                ctx.fillStyle = white(0.16 + 0.84 * v * fire);
                ctx.beginPath(); ctx.arc(ux, y, W * 0.0052, 0, 7); ctx.fill();
            });
            const small = W < 420 ? 9.5 : 12;
            ctx.textAlign = 'center';
            outs.forEach(function (oy, j) {
                ctx.beginPath(); ctx.arc(ox, oy, W * 0.0145, 0, 7);
                ctx.fillStyle = '#17181A'; ctx.fill();
                ctx.fillStyle = white(j ? say : 0.05 * say); ctx.fill();
                ctx.strokeStyle = white(0.4); ctx.lineWidth = 1; ctx.stroke();
                ctx.font = '500 ' + small + 'px Inter, sans-serif';
                ctx.fillStyle = j && say > 0.5 ? '#F7F8F8' : '#8A8F98';
                ctx.fillText((L() ? ['Healthy', 'Tumor'] : ['Saudável', 'Tumor'])[j], Math.min(ox, W - small * 2.2), j ? oy + W * 0.0145 + small + 3 : oy - W * 0.0145 - 6);
            });

            // The filter: on its own schedule, or wherever the visitor points
            const K = I * 0.125;
            const link = function (from, size, to, uv) {
                const f = size * 0.14, c = to.s / 12;
                project(from.x + uv[0] * (size - f), from.y + uv[1] * (size - f), f, to.x + uv[0] * (to.s - c), to.y + uv[1] * (to.s - c), c);
            };
            if (hover || (p[0] > 0 && p[0] < 1)) {
                const uv = hover || sweep(p[0]), c = at[0].s / 12;
                project(uv[0] * (I - K), uv[1] * (I - K), K, at[0].x + uv[0] * (at[0].s - c), at[0].y + uv[1] * (at[0].s - c), c);
            } else if (p[1] > 0 && p[1] < 1) link(at[0], at[0].s, at[1], sweep(p[1]));
            else if (p[2] > 0 && p[2] < 1) link(at[1], at[1].s, at[2], sweep(p[2]));

            ctx.font = '400 ' + small + 'px Inter, sans-serif';
            ctx.fillStyle = '#7D828B';
            const word = L() ? ' maps' : ' mapas', ly = I + small + 9;
            ctx.fillText('224 × 224', I / 2, ly);
            at.forEach(function (d, k) { ctx.fillText([16, 32, 64][k] + word, d.x + d.s / 2 + 2.5 * o, ly); });
            ctx.fillText('512', ux, ly);

            // The test set, one scan at a time
            const cell = W / 20, top = I + 46, seen = hover ? TOTAL : span(t, 5.7, 9) * TOTAL;
            let right = 0;
            minis.forEach(function (m, i) {
                const x = (i % 20) * cell, y = top + Math.floor(i / 20) * cell, s = cell - 3, miss = WRONG.indexOf(i) >= 0;
                const on = clamp((seen - i) / 2);
                ctx.globalAlpha = 0.16 + (miss ? 0.2 : 0.8) * on;
                ctx.imageSmoothingEnabled = true;
                ctx.drawImage(m, x, y, s, s);
                ctx.globalAlpha = 1;
                if (miss && on) frame(x - 1, y - 1, s + 2, 0.9 * on);
                if (i < Math.floor(seen) && !miss) right++;
            });
            setText(pct, Math.floor(right / TOTAL * 100) + '%');
            setText(count, L() ? right + ' of 80 test images right' : right + ' de 80 imagens de teste certas');
        }
        new ResizeObserver(function () { if (canvas.clientWidth !== W) { fit(); render(now); } }).observe(canvas);
        canvas.addEventListener('pointermove', function (e) {
            const b = canvas.getBoundingClientRect(), x = (e.clientX - b.left) / (W * 0.25), y = (e.clientY - b.top) / (W * 0.25);
            const inside = x < 1 && y < 1;
            if (!inside && !hover) return;
            hover = inside ? [clamp((x - 0.0625) / 0.875), clamp((y - 0.0625) / 0.875)] : null;
            render(now);
        });
        canvas.addEventListener('pointerleave', function () { if (hover) { hover = null; render(now); } });
        return { length: 13, rest: 12.5, render: render };
    }

    /* ---------- Player ---------- */
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const LABEL = { play: ['Reproduzir animação', 'Play animation'], pause: ['Pausar animação', 'Pause animation'] };
    const players = [['fig-api', apiScene], ['fig-pycat', pycatScene], ['fig-cnn', cnnScene]].map(function (def) {
        const box = $(def[0]), scene = def[1]();
        return { box: box, scene: scene, button: box.querySelector('.play'), t: still ? scene.rest : 0, playing: !still, seen: false };
    });

    function sync(p) {
        const label = LABEL[p.playing ? 'pause' : 'play'][L()];
        p.button.setAttribute('aria-label', label);
        p.button.title = label;
        p.button.classList.toggle('paused', !p.playing);
        p.scene.render(p.t);
    }

    // GSAP moves each scene's clock; a scene runs only while on screen and not paused by the visitor
    function run(p) { p.clock.paused(!(p.playing && p.seen)); }
    const watcher = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            const p = players.find(function (x) { return x.box === e.target; });
            p.seen = e.isIntersecting;
            run(p);
        });
    }, { threshold: 0.35 });

    players.forEach(function (p) {
        p.clock = gsap.fromTo(p, { t: 0 }, {
            t: p.scene.length, duration: p.scene.length, ease: 'none', repeat: -1, paused: true, immediateRender: false,
            onUpdate: function () { p.scene.render(p.t); }
        });
        p.clock.time(p.t, true);
        p.button.addEventListener('click', function () {
            p.playing = !p.playing;
            sync(p);
            run(p);
        });
        sync(p);
        watcher.observe(p.box);
    });
    document.addEventListener('site:language', function () { players.forEach(sync); });
})();
