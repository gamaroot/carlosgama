const Guide = (() => {
    const ARM = 17;
    const REACH = ARM * 2;
    const SHOULDER = { l: [-37, 8], r: [37, 8] };
    const HOLD = [47, 38];
    const COLS = 6;
    const ROWS = 4;
    const STILL = [0b101010, 0b010101, 0b101010, 0b010101];
    const RIBS = Array.from({ length: 19 }, (unused, i) => {
        const x = -27 + i * 3;
        const y = -44.8 - (1 - x * x / 841) * 3.6;
        return `M${x} ${y.toFixed(1)}l${(x * .012).toFixed(2)}-4.600`;
    }).join('');
    const WOOL = [0, 1].map(side => Array.from({ length: 170 }, (unused, i) => {
        const pick = n => {
            const v = Math.sin((i + side * 97) * 12.9898 + n * 78.233) * 43758.5453;
            return v - Math.floor(v);
        };
        const turn = pick(1) * Math.PI * 2;
        const far = Math.sqrt(pick(2)) * .93;
        const lean = pick(3) * Math.PI;
        const x = 5 + Math.cos(turn) * far * 38;
        const y = -61.5 + Math.sin(turn) * far * 9.6 + Math.max(0, x - 24) * .3;
        return `M${x.toFixed(1)} ${y.toFixed(1)}l${(Math.cos(lean) * 1.1).toFixed(2)} ${(Math.sin(lean) * .8).toFixed(2)}`;
    }).join(''));
    const BITS = Array.from({ length: COLS * ROWS }, (_, i) => `<rect class="rig__bit" x="${-23 + i % COLS * 8}" y="${11 + Math.floor(i / COLS) * 8}" width="6" height="6" rx="1.5" opacity=".2"/>`).join('');
    const POSES = {
        idle: { l: [-46, 42], r: [46, 42], tilt: 0, smile: .2, look: [0, 0] },
        wave: { l: [-46, 42], r: [60, -25], tilt: 5, smile: 1, look: [0, 0] },
        cheer: { l: [-60, -30], r: [60, -30], tilt: 0, smile: 1, look: [0, -.4] },
        point: { l: [-74, 5], r: [46, 42], tilt: -3, smile: .55, look: [-.8, .3] },
        carry: { l: [-18, 31], r: [18, 31], tilt: 2, smile: .7, look: [-.3, .5], prop: 1 },
        grad: { l: [-60, -28], r: [58, -36], tilt: 3, smile: 1, look: [.5, -.4], prop: 1, grip: 1 },
        bring: { l: [-26, 33], r: [26, 33], tilt: 0, smile: .8, look: [0, .3], prop: 1 },
        lift: { l: [-28, 42], r: [28, 42], tilt: 0, smile: .45, look: [0, .9] },
        gaze: { l: [-46, 42], r: [46, 42], tilt: 3, smile: .1, look: [1.2, -.7] },
        hoist: { l: [-38, -49], r: [38, -49], tilt: 0, smile: .55, look: [0, -.5], reach: 1.68 },
        strain: { l: [-38, -59], r: [38, -39], tilt: 7, smile: 0, look: [0, -.9], reach: 1.98 },
        turn: { l: [-46, 42], r: [47, 38], tilt: 2, smile: .45, look: [.8, .8] },
        type: { l: [-15, 37], r: [15, 37], tilt: 3, smile: 0, look: [0, 1] },
        think: { l: [-14, 37], r: [16, -4], tilt: 8, smile: 0, look: [-.7, -.8] },
        note: { l: [-25, 3], r: [14, 32], tilt: 0, smile: .5, look: [-1, 0], pad: 1 }
    };
    const CRATE = `<path class="rig__box rig__box--top" d="M0-14l12 6.500-12 6.500-12-6.500z"/><path class="rig__box rig__box--left" d="M-12-7.500l12 6.500v14l-12-6.500z"/><path class="rig__box rig__box--right" d="M12-7.500l-12 6.500v14l12-6.500z"/>`;
    const PAGE = { x: -18, y: -2, right: 11, top: -13, gap: 2.5, lines: [22, 17, 21], beat: 4.4 };
    const NIB = [10.3, 12.2];

    const spring = (x = 0) => ({ x, v: 0 });
    const step = (sp, to, k, c, dt) => {
        sp.v += ((to - sp.x) * k - sp.v * c) * dt;
        sp.x += sp.v * dt;
        return sp.x;
    };
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const n = v => Math.round(v * 100) / 100;

    const s = {
        el: null,
        p: {},
        body: null,
        lead: null,
        home: { x: 0, y: 0 },
        scale: 1,
        calm: false,
        x: 0,
        y: 0,
        px: 0,
        py: 0,
        vx: 0,
        vy: 0,
        fly: null,
        pose: 'idle',
        aim: null,
        time: 0,
        last: 0,
        lx: spring(-46),
        ly: spring(42),
        rx: spring(46),
        ry: spring(42),
        tilt: spring(),
        bank: spring(),
        ant: spring(),
        squash: spring(),
        hop: spring(),
        smile: spring(.2),
        lookX: spring(),
        lookY: spring(),
        prop: spring(),
        pad: spring(),
        grip: spring(),
        reach: spring(1),
        zoom: 1,
        zoomTo: 1,
        cap: spring(),
        capped: false,
        beret: spring(),
        wool: { press: 0, slant: 0 },
        roof: null,
        dandy: spring(),
        since: 0,
        blink: 0,
        nextBlink: 2,
        talk: 0,
        flip: 1,
        pointer: null,
        bits: [],
        hist: [0, 0, 0, 0],
        count: 0,
        tick: 0,
        boot: 0,
        icon: null,
        frames: new Set()
    };

    function build(body) {
        body.innerHTML = `<svg class="rig" viewBox="-128 -128 256 256" aria-hidden="true" focusable="false">
<defs><radialGradient id="rigFelt" gradientUnits="userSpaceOnUse" cx="-8" cy="-70" r="58"><stop offset="0" stop-color="#4b5063"/><stop offset=".45" stop-color="#363a4b"/><stop offset="1" stop-color="#20232f"/></radialGradient><radialGradient id="rigNap"><stop offset="0" stop-color="#7a8096" stop-opacity=".42"/><stop offset="1" stop-color="#7a8096" stop-opacity="0"/></radialGradient><linearGradient id="rigFlame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d2"/><stop offset=".42" stop-color="#f8c06a"/><stop offset="1" stop-color="#f8a51c" stop-opacity="0"/></linearGradient></defs>
<g data-p="root">
<g data-p="jetL"><path class="rig__flame" d="M-6.500 0C-6.500 13-3 20 0 27 3 20 6.500 13 6.500 0z"/></g>
<g data-p="jetR"><path class="rig__flame" d="M-6.500 0C-6.500 13-3 20 0 27 3 20 6.500 13 6.500 0z"/></g>
<rect class="rig__nozzle" x="-18.500" y="50" width="15" height="6.500" rx="2.500"/>
<rect class="rig__nozzle" x="3.500" y="50" width="15" height="6.500" rx="2.500"/>
<g data-p="body">
<rect class="rig__shell" x="-33" y="-1" width="66" height="54" rx="14"/>
<rect class="rig__screen" x="-26" y="8" width="52" height="36" rx="8"/>${BITS}
</g>
<g data-p="head">
<path class="rig__stalk" data-p="stalk" d="M0-51V-64"/>
<circle class="rig__glow" data-p="glow" r="10"/>
<circle class="rig__bulb" data-p="bulb" r="6"/>
<rect class="rig__shell" x="-30" y="-51" width="60" height="46" rx="13"/>
<g data-p="face">
<ellipse class="rig__eye" data-p="eyeL" cx="-10" cy="-33" rx="4.600" ry="4.600"/>
<ellipse class="rig__eye" data-p="eyeR" cx="10" cy="-33" rx="4.600" ry="4.600"/>
<path class="rig__mouth" data-p="mouth" d="M-6-19H6"/>
<g data-p="stache" opacity="0"><path class="rig__stache" d="M0-1.700C-2.200-4.200-6.200-3.900-8.800-1.300-10.600.500-12.900.300-14.200-3.400-15.200 1.600-12 4.300-8.200 3.900-4.600 3.500-1.700 2.400 0 .900 1.700 2.400 4.600 3.500 8.200 3.900 12 4.300 15.200 1.600 14.200-3.400 12.900.300 10.600.500 8.800-1.300 6.200-3.900 2.200-4.200 0-1.700z"/></g>
</g>
<g data-p="beret" opacity="0">
<path class="rig__stem" d="M5.200-72C4.700-74.800 5.400-76.800 7.300-78.400"/>
<path class="rig__band" d="M-29.500-51C-12-56.500 12-56.500 29.500-50.500L28.800-43.600C12-48.600-12-48.800-28.600-44.600z"/>
<path class="rig__knit" d="${RIBS}"/>
<path class="rig__felt" d="M-29-48.600C-38-50.500-41-57-34.500-62.800-27-69.400-10-73.800 6-73.400 25-72.900 44-66 49-56 52-49.200 47.500-42.400 40-42.600 34.500-42.800 31-46.600 27-49.200 12-54.600-12-54.200-29-48.600z"/>
<ellipse class="rig__nap" cx="-9" cy="-65.500" rx="25" ry="7.500" transform="rotate(-9 -9 -65.500)"/>
<path class="rig__fold" d="M-19-51.700C-20.500-55.200-20-58.600-17.600-61.400M-5-53.200C-6-56.400-5.400-59.800-3.400-62.600M10-52.900C10.400-56.400 12.200-59.600 15-61.800M23-50.400C24.800-53.600 27.600-56 31-57.200M9-70.600C22-68.400 36-62 41.500-53.500"/>
<path class="rig__wool" d="${WOOL[0]}"/>
<path class="rig__wool rig__wool--deep" d="${WOOL[1]}"/>
<path class="rig__fuzz" d="M-29-48.600C-38-50.500-41-57-34.500-62.800-27-69.400-10-73.800 6-73.400 25-72.900 44-66 49-56 52-49.200 47.500-42.400 40-42.600 34.500-42.800 31-46.600 27-49.200 12-54.600-12-54.200-29-48.600z"/>
</g>
<g data-p="cap" opacity="0">
<path class="rig__cap" d="M-21-60v11.500c11 6.500 31 6.500 42 0V-60z"/>
<path class="rig__cap" d="M0-76l40 14L0-48l-40-14z"/>
<path class="rig__tassel" data-p="tassel" d="M0-62l30 5v20"/>
<circle class="rig__bulb" cy="-62" r="3.400"/>
</g>
</g>
<path class="rig__arm" data-p="armL"/>
<path class="rig__arm" data-p="armR"/>
<g data-p="prop" opacity="0">${CRATE}</g>
<g data-p="pen" opacity="0">
<path class="rig__pen" d="M-11-2.800H17V2.800H-11z"/>
<path class="rig__pen rig__pen--end" d="M17-2.800h3a1.500 1.500 0 0 1 1.500 1.500v2.600a1.500 1.500 0 0 1-1.500 1.500h-3z"/>
<path class="rig__nib" d="M-16 0l5-2.600v5.200z"/>
</g>
<circle class="rig__hand" data-p="handL" r="7.600"/>
<g data-p="pad" opacity="0">
<rect class="rig__pad" x="-16" y="-19" width="32" height="38" rx="4"/>
<path class="rig__pad rig__pad--top" d="M-16-12v-3a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v3z"/>
<path class="rig__coil" d="M-10-22v6M-3.300-22v6M3.300-22v6M10-22v6"/>
</g>
<circle class="rig__hand" data-p="handR" r="7.600"/>
</g>
</svg>`;
        body.querySelectorAll('[data-p]').forEach(el => { s.p[el.dataset.p] = el; });
        s.bits = [...body.querySelectorAll('.rig__bit')].map(el => ({ el, v: 0, o: .2 }));
    }

    function notes() {
        const at = s.calm ? PAGE.beat * 2.2 : s.time - s.since;
        const line = Math.floor(at / PAGE.beat) % PAGE.lines.length;
        const u = at / PAGE.beat % 1;
        return { line, u, read: clamp(u / .5, 0, .999), write: clamp((u - .54) / .4, 0, 1) };
    }

    function targets(t) {
        const pose = POSES[s.pose] || POSES.idle;
        const live = s.calm ? 0 : 1;
        let l = [pose.l[0], pose.l[1]];
        let r = [pose.r[0], pose.r[1]];
        let look = pose.look;

        if (s.pose === 'wave') {
            const a = Math.sin(t * 9) * .42 * live;
            const dx = r[0] - SHOULDER.r[0];
            const dy = r[1] - SHOULDER.r[1];
            r = [SHOULDER.r[0] + dx * Math.cos(a) - dy * Math.sin(a), SHOULDER.r[1] + dx * Math.sin(a) + dy * Math.cos(a)];
        } else if (s.pose === 'cheer') {
            const b = Math.sin(t * 11) * 8 * live;
            l[1] += b;
            r[1] -= b;
        } else if (s.pose === 'grad') {
            const b = Math.sin(t * 5.5) * 5 * live;
            l[1] += b;
            r[1] += b;
        } else if (s.pose === 'strain') {
            const b = Math.sin(t * 43) * 1.5 * live;
            l[1] += b;
            r[1] -= b;
        } else if (s.pose === 'type') {
            const b = Math.sin(t * 16) * 3.6 * live;
            l[1] += b;
            r[1] -= b;
        } else if (s.pose === 'carry') {
            const b = Math.sin(t * 2.6) * 1.2 * live;
            l[1] += b;
            r[1] += b;
        } else if (s.pose === 'note') {
            const q = notes();
            const box = s.aim || { x: s.x - 400, y: s.y, w: 0, h: 0 };
            const dx = box.x + box.w / 2 - s.x;
            const dy = box.y + box.h / 2 - s.y;
            const d = Math.hypot(dx, dy) || 1;
            const row = q.read * 2;
            const rows = PAGE.lines.length * 2 - 1;
            if (q.u < .5) {
                look = [
                    clamp(dx / d * 1.15 + (row % 1 - .5) * 1.4, -1.9, 1.9),
                    clamp(dy / d * 1.2 + ((q.line * 2 + Math.floor(row)) / rows - .5) * .9, -1.4, 1.2)
                ];
                l[1] += Math.sin(t * 2.4) * 1.2 * live;
            } else {
                const busy = q.write > 0 && q.write < 1 ? live : 0;
                look = [.25 - q.write * .5, 1.35];
                l = [
                    r[0] + PAGE.x + PAGE.right - q.write * PAGE.lines[q.line] - NIB[0],
                    r[1] + PAGE.y + PAGE.top + q.line * PAGE.gap - NIB[1] + Math.sin(t * 27) * 1.8 * busy
                ];
            }
        } else if (s.pose === 'point' && s.aim) {
            const side = s.aim.x < s.x ? 'l' : 'r';
            const sh = SHOULDER[side];
            const dx = (s.aim.x - s.x) / s.scale - sh[0];
            const dy = (s.aim.y - s.y) / s.scale - sh[1];
            const d = Math.hypot(dx, dy) || 1;
            const a = Math.sin(t * 3.4) * .07 * live;
            const ux = dx / d * Math.cos(a) - dy / d * Math.sin(a);
            const uy = dx / d * Math.sin(a) + dy / d * Math.cos(a);
            const hand = [sh[0] + ux * (REACH + 4), sh[1] + uy * (REACH + 4)];
            look = [clamp(dx / d, -1, 1), clamp(dy / d, -1, 1)];
            if (side === 'l') {
                l = hand;
                r = [46, 42];
            } else {
                r = hand;
                l = [-46, 42];
            }
        } else {
            l[1] += Math.sin(t * 2.1) * 1.3 * live;
            r[1] += Math.sin(t * 2.1 + 1.2) * 1.3 * live;
        }
        return { pose, l, r, look };
    }

    function arm(side, hx, hy, path, hand, reach) {
        const full = REACH * reach;
        const bone = ARM * reach;
        const sh = SHOULDER[side];
        let dx = hx - sh[0];
        let dy = hy - sh[1];
        let d = Math.hypot(dx, dy) || .001;
        if (d > full) {
            dx *= full / d;
            dy *= full / d;
            d = full;
        }
        const a = Math.atan2(dy, dx) + Math.acos(clamp(d / full, -1, 1)) * (side === 'l' ? 1 : -1);
        const ex = sh[0] + Math.cos(a) * bone;
        const ey = sh[1] + Math.sin(a) * bone;
        const fx = sh[0] + dx;
        const fy = sh[1] + dy;
        const soft = (x, y) => `${n(ex + (x - ex) * .7)} ${n(ey + (y - ey) * .7)}`;
        path.setAttribute('d', `M${sh[0]} ${sh[1]}L${soft(sh[0], sh[1])}Q${n(ex)} ${n(ey)} ${soft(fx, fy)}L${n(fx)} ${n(fy)}`);
        hand.setAttribute('cx', n(fx));
        hand.setAttribute('cy', n(fy));
        return [fx, fy];
    }

    function display(t, dt, speed) {
        let rows = s.icon || STILL;
        let sweep = false;
        if (!s.calm) {
            if (speed > 80) {
                const at = Math.round(Math.abs(t * 9 % (COLS * 2 - 2) - (COLS - 1)));
                rows = Array(ROWS).fill(1 << at);
                s.boot = 0;
            } else if (s.boot < 1) {
                s.boot = Math.min(1, s.boot + dt / .8);
                sweep = true;
                if (s.boot === 1) {
                    s.hist = Array(ROWS).fill(0);
                    s.tick = 0;
                }
            } else if (s.icon && s.talk <= 0) {
                rows = Math.sin(t * 5) > -.75 ? s.icon : Array(ROWS).fill(0);
            } else if (s.talk > 0) {
                rows = Array(ROWS).fill(0);
                for (let c = 0; c < COLS; c++) {
                    const h = 1 + Math.floor((Math.sin(t * 13 + c * 1.9) * .5 + .5) * (ROWS - .01));
                    for (let r = ROWS - h; r < ROWS; r++) rows[r] |= 1 << (COLS - 1 - c);
                }
            } else {
                s.tick += dt;
                if (s.tick >= .24) {
                    s.tick = 0;
                    s.count = (s.count + 1) % (1 << COLS);
                    s.hist.push(s.count);
                    s.hist.shift();
                }
                rows = s.hist;
            }
        }
        s.bits.forEach((bit, i) => {
            const c = i % COLS;
            const r = Math.floor(i / COLS);
            const q = s.boot * 1.5 - (c + r) * .1;
            const on = sweep ? q > 0 && q < .34 : rows[r] >> (COLS - 1 - c) & 1;
            bit.v += ((on ? 1 : 0) - bit.v) * Math.min(1, dt * 16);
            const o = Math.round((.2 + bit.v * .8) * 40) / 40;
            if (o === bit.o) return;
            bit.o = o;
            bit.el.setAttribute('opacity', o);
        });
    }

    function frame(now) {
        requestAnimationFrame(frame);
        const real = clamp((now - s.last) / 1000 || .016, .001, 1);
        const dt = Math.min(real, .034);
        s.last = now;
        s.time += dt;
        const t = s.time;
        const p = s.p;
        const live = s.calm ? 0 : 1;

        if (s.fly) {
            const f = s.fly;
            f.t = Math.min(1, f.t + real * 1000 / f.dur);
            const e = ease(f.t);
            s.home.x = f.x0 + (f.x1 - f.x0) * (f.round ? (1 - Math.cos(Math.PI * e)) / 2 : e);
            s.home.y = f.y0 + (f.y1 - f.y0) * e - Math.sin(Math.PI * e) * f.lift;
            if (f.t === 1) {
                s.fly = null;
                s.squash.v += 2.4;
                f.done();
            }
        }

        follow(s.lead);
        s.lead = null;
        s.zoom = s.calm ? s.zoomTo : s.zoom + (s.zoomTo - s.zoom) * Math.min(1, real * 6);
        const size = s.scale * s.zoom;
        const k = 1 / size;
        s.vx += ((s.x - s.px) / real * k - s.vx) * Math.min(1, real * 14);
        s.vy += ((s.y - s.py) / real * k - s.vy) * Math.min(1, real * 14);
        s.px = s.x;
        s.py = s.y;
        const speed = Math.hypot(s.vx, s.vy);

        const goal = targets(t);
        const dragX = clamp(s.vx * .034, -11, 11);
        const dragY = clamp(s.vy * .034, -11, 11);
        const lx = step(s.lx, goal.l[0] - dragX, 190, 18, dt);
        const ly = step(s.ly, goal.l[1] - dragY, 190, 18, dt);
        const rx = step(s.rx, goal.r[0] - dragX, 190, 18, dt);
        const ry = step(s.ry, goal.r[1] - dragY, 190, 18, dt);

        const bank = step(s.bank, clamp(s.vx * .042, -19, 19), 110, 15, dt);
        const ant = step(s.ant, clamp(-s.vx * .1, -48, 48) + Math.sin(t * 1.7) * 3 * live, 80, 5.5, dt);
        const squash = clamp(step(s.squash, 0, 230, 12, dt), -.2, .2);
        const hop = step(s.hop, 0, 170, 11, dt);
        const smile = clamp(step(s.smile, goal.pose.smile, 120, 16, dt), 0, 1.15);
        const prop = clamp(step(s.prop, goal.pose.prop || 0, 150, 15, dt), 0, 1.2);
        const pad = clamp(step(s.pad, goal.pose.pad || 0, 150, 15, dt), 0, 1.2);
        const grip = clamp(step(s.grip, goal.pose.grip || 0, 110, 15, dt), 0, 1);
        for (let left = Math.min(real, .2); left > 0; left -= .02) step(s.cap, s.capped ? 1 : 0, s.capped ? 95 : 260, s.capped ? 12 : 26, Math.min(left, .02));
        const cap = clamp(s.cap.x, 0, 1.06);
        const french = document.documentElement.lang === 'fr';
        const chic = french && !s.capped && cap < .25;
        if (!s.dressed) {
            s.beret.x = chic ? 1 : 0;
            s.dandy.x = french ? 1 : 0;
        }
        s.dressed = true;
        for (let left = Math.min(real, .2); left > 0; left -= .02) step(s.beret, chic ? 1 : 0, chic ? 110 : 260, chic ? 11 : 26, Math.min(left, .02));
        const beret = clamp(s.beret.x, 0, 1.08);
        for (let left = Math.min(real, .2); left > 0; left -= .02) step(s.dandy, french ? 1 : 0, 150, 12, Math.min(left, .02));
        const dandy = clamp(s.dandy.x, 0, 1.2);
        const reach = clamp(step(s.reach, goal.pose.reach || 1, 170, 20, dt), 1, 2);

        let lookX = goal.look[0];
        let lookY = goal.look[1];
        if (speed > 60) {
            lookX = clamp(s.vx / 320, -1, 1);
            lookY = clamp(s.vy / 320, -1, 1);
        } else if (s.pointer && now - s.pointer.at < 2600 && s.pose !== 'type' && s.pose !== 'think' && s.pose !== 'note') {
            lookX = clamp((s.pointer.x - s.x) / 280, -1, 1);
            lookY = clamp((s.pointer.y - s.y) / 280, -1, 1);
        }
        const ex = step(s.lookX, lookX, 95, 16, dt);
        const ey = step(s.lookY, lookY, 95, 16, dt);
        const tilt = step(s.tilt, goal.pose.tilt - bank * .4 + ex * 2.5, 120, 13, dt);

        if (s.flip < 1) s.flip = Math.min(1, s.flip + real / .7);
        const turn = Math.cos(Math.PI * 2 * ease(s.flip));
        const bob = Math.sin(t * 2.3) * 3.4 * live;
        const sway = Math.sin(t * 1.3) * 1.4 * live;
        const lift = bob + hop;

        p.root.setAttribute('transform', `translate(${n(sway)} ${n(lift)}) rotate(${n(bank)}) translate(0 53) scale(${n((1 + squash * .8) * turn)} ${n(1 - squash)}) translate(0 -53)`);
        const bow = pad * clamp(ey, 0, 1.4);
        p.head.setAttribute('transform', `translate(${n(pad * clamp(ex, -1.9, 1.9) * 1.3)} ${n(Math.sin(t * 2.3 - .7) * .9 * live + bow * 2)}) rotate(${n(tilt)} 0 -5)`);
        p.face.setAttribute('transform', `translate(${n(ex * (3.6 + pad))} ${n(ey * 2.6 + bow * .9)})`);

        const rad = ant * Math.PI / 180;
        const tx = Math.sin(rad) * 13;
        const ty = -51 - Math.cos(rad) * 13;
        const bx = Math.sin(rad) * 16;
        const by = -51 - Math.cos(rad) * 16;
        const pulse = Math.sin(t * (s.pose === 'think' ? 9 : 3.2)) * live;
        p.stalk.setAttribute('d', `M0 -51Q0 -58 ${n(tx)} ${n(ty)}`);
        p.bulb.setAttribute('cx', n(bx));
        p.bulb.setAttribute('cy', n(by));
        p.glow.setAttribute('cx', n(bx));
        p.glow.setAttribute('cy', n(by));
        p.glow.setAttribute('r', n(9.5 + pulse * 2.2));
        p.glow.setAttribute('opacity', n(.2 + pulse * .1));

        const lean = bank * Math.PI / 180;
        const seen = (x, y) => {
            const hu = x * (1 + squash * .8) * turn;
            const hv = 53 + (y - 53) * (1 - squash);
            return { x: (sway + hu * Math.cos(lean) - hv * Math.sin(lean)) * size, y: (lift + hu * Math.sin(lean) + hv * Math.cos(lean)) * size };
        };
        const nod = tilt * Math.PI / 180;
        const headX = pad * clamp(ex, -1.9, 1.9) * 1.3;
        const headY = Math.sin(t * 2.3 - .7) * .9 * live + bow * 2;
        const above = (x, y) => seen(headX + x * Math.cos(nod) - (y + 5) * Math.sin(nod), headY - 5 + x * Math.sin(nod) + (y + 5) * Math.cos(nod));
        p.cap.setAttribute('opacity', n(clamp(s.capped ? cap * 2.4 - .2 : cap * 2.5 - 1.5, 0, 1)));
        p.cap.setAttribute('transform', `translate(0 ${n((cap - 1) * 74)}) rotate(${n((1 - cap) * 22 - 3)} 0 -56)`);
        p.beret.setAttribute('opacity', n(clamp(chic ? beret * 2.4 - .2 : beret * 2.5 - 1.5, 0, 1)));
        const hang = clamp(ant * .5, -26, 26) * Math.PI / 180;
        p.tassel.setAttribute('d', `M0 -62L30 -57L${n(30 + Math.sin(hang) * 21)} ${n(-57 + Math.cos(hang) * 21)}`);

        s.nextBlink -= dt;
        if (s.nextBlink <= 0) {
            s.blink = .15;
            s.nextBlink = 2.2 + Math.random() * 3.6;
        }
        s.blink = Math.max(0, s.blink - dt);
        const lid = (s.blink > 0 ? 1 - Math.sin(Math.PI * (1 - s.blink / .15)) * .9 : 1) * (1 - bow * .24);
        p.eyeL.setAttribute('ry', n(4.6 * lid));
        p.eyeR.setAttribute('ry', n(4.6 * lid));

        s.talk = Math.max(0, s.talk - dt);
        const open = s.talk > 0 ? Math.abs(Math.sin(t * 17)) * 5 * live : 0;
        const mw = 6 + 3 * smile;
        const my = -19.5 - smile * 1.5 + dandy * 3.9;
        const depth = (10 * smile + open) * 1.25;
        p.mouth.setAttribute('d', `M${n(-mw)} ${n(my)}H${n(mw)}C${n(mw)} ${n(my + depth)} ${n(-mw)} ${n(my + depth)} ${n(-mw)} ${n(my)}Z`);
        p.mouth.style.stroke = smile > .4 || open > 1 ? '#f8a51c' : '#555555';
        const worn = n(clamp(dandy * 2.5 - .5, 0, 1));
        p.stache.setAttribute('opacity', worn);
        p.stache.setAttribute('transform', `translate(0 ${n(-20.8 - open * .16)}) rotate(${n(Math.sin(t * 17) * open * .5)}) scale(${n(dandy)} ${n(dandy * (1 + open * .02))})`);

        const thrust = .8 + Math.min(1.1, speed * .0022) + Math.max(0, -s.vy) * .0011;
        const flick = 1 + (Math.sin(t * 47) * .09 + Math.sin(t * 31 + 1) * .07) * live;
        const flack = 1 + (Math.sin(t * 43 + 2) * .09 + Math.sin(t * 29) * .07) * live;
        p.jetL.setAttribute('transform', `translate(-11 54) scale(${n(1.08 - thrust * .1)} ${n(thrust * flick)})`);
        p.jetR.setAttribute('transform', `translate(11 54) scale(${n(1.08 - thrust * .1)} ${n(thrust * flack)})`);

        const hl = arm('l', lx, ly, p.armL, p.handL, reach);
        const hr = arm('r', rx, ry, p.armR, p.handR, reach);
        p.prop.setAttribute('opacity', n(clamp(prop * 1.6, 0, 1)));
        const mix = side => (hl[side] + hr[side]) / 2 * (1 - grip) + hr[side] * grip;
        p.prop.setAttribute('transform', `translate(${n(mix(0))} ${n(mix(1) - 2)}) rotate(${n(grip * -28)}) scale(${n(Math.max(.01, prop))}) translate(${n(grip * 21)} 0)`);
        p.pad.setAttribute('opacity', n(clamp(pad * 1.6, 0, 1)));
        p.pad.setAttribute('transform', `translate(${n(hr[0] + PAGE.x)} ${n(hr[1] + PAGE.y)}) scale(${n(Math.max(.01, pad))})`);
        p.pen.setAttribute('opacity', n(clamp(pad * 1.6, 0, 1)));
        p.pen.setAttribute('transform', `translate(${n(hl[0])} ${n(hl[1])}) rotate(-130) scale(${n(Math.max(.01, pad))})`);
        display(t, dt, speed);

        const hands = { ...seen((hl[0] + hr[0]) / 2, (hl[1] + hr[1]) / 2 - 7.6), ends: [seen(...hl), seen(...hr)] };
        place();
        s.body = { sway, lift, lean, wide: (1 + squash * .8) * turn, high: 1 - squash, size };
        s.roof = null;
        s.frames.forEach(cb => cb(s.x, s.y, lift * size, hands));
        const load = crush(above, tilt + bank);
        const give = load.press >= s.wool.press ? 1 : 1 - Math.exp(-dt * 26);
        s.wool.press += (load.press - s.wool.press) * give;
        s.wool.slant += (load.slant - s.wool.slant) * give;
        const { press, slant } = s.wool;
        const bare = n((1 - clamp(Math.max(cap, beret) * 3 - 1.6, 0, 1)) * (1 - clamp(press * 3, 0, 1)));
        p.stalk.setAttribute('opacity', bare);
        p.bulb.setAttribute('opacity', bare);
        if (bare < 1) p.glow.setAttribute('opacity', 0);
        p.beret.setAttribute('transform', `translate(0 ${n(s.capped ? 0 : (beret - 1) * 62)}) rotate(${n((1 - beret) * -20 + clamp(ant * .12, -5, 5) * (1 - press) + slant)} 0 -46) translate(0 -46) scale(${n(1 + press * .06)} ${n((1 - press) * (1 - Math.max(0, beret - 1) * 2))}) translate(0 46)`);
    }

    function crush(above, angle) {
        if (!s.roof) return { press: 0, slant: 0 };
        const { x, y, slope } = s.roof;
        let fit = 1;
        [[-24, -68], [-8, -73.4], [8, -73.4], [24, -72]].forEach(([u, v]) => {
            const base = above(u, -46);
            const top = above(u, v);
            const room = (y + slope * (s.x + base.x - x) - s.y - base.y) / (top.y - base.y - slope * (top.x - base.x));
            if (room > -1) fit = Math.min(fit, Math.max(room, .3));
        });
        return { press: 1 - fit, slant: clamp(Math.atan(slope) * 180 / Math.PI - angle, -10, 10) * clamp((1 - fit) * 2, 0, 1) };
    }

    function touch([px, py], weight) {
        const { sway, lift, lean, wide, high, size } = s.body;
        const cos = Math.cos(lean);
        const sin = Math.sin(lean);
        const a = HOLD[0] * wide;
        const b = 53 + (HOLD[1] - 53) * high;
        s.lead = { x: px - (sway + a * cos - b * sin) * size, y: py - (lift + a * sin + b * cos) * size, weight };
        follow(s.lead);
        const hx = s.rx.x + (HOLD[0] - s.rx.x) * weight;
        const hy = s.ry.x + (HOLD[1] - s.ry.x) * weight;
        arm('r', hx, hy, s.p.armR, s.p.handR, 1);
        Object.assign(s.rx, { x: hx, v: 0 });
        Object.assign(s.ry, { x: hy, v: 0 });
        place();
    }

    function follow(lead) {
        const weight = lead ? lead.weight : 0;
        s.x = s.home.x + (weight ? (lead.x - s.home.x) * weight : 0);
        s.y = s.home.y + (weight ? (lead.y - s.home.y) * weight : 0);
    }

    function place() {
        s.el.style.transform = `translate3d(${n(s.x)}px, ${n(s.y)}px, 0)${s.zoom < .999 ? ` scale(${s.zoom.toFixed(4)})` : ''}`;
    }

    function snap(x, y) {
        if (s.fly) {
            const f = s.fly;
            s.fly = null;
            f.done();
        }
        s.x = s.px = s.home.x = x;
        s.y = s.py = s.home.y = y;
        s.vx = s.vy = 0;
    }

    function flyTo(x, y, o = {}) {
        if (s.fly) {
            const f = s.fly;
            s.fly = null;
            f.done();
        }
        const d = Math.hypot(x - s.x, y - s.y);
        if (s.calm || d < 2) {
            snap(x, y);
            return Promise.resolve();
        }
        return new Promise(done => {
            Object.assign(s.home, { x: s.x, y: s.y });
            s.fly = {
                x0: s.x,
                y0: s.y,
                x1: x,
                y1: y,
                t: 0,
                dur: o.dur || clamp(440 + d * .62, 560, 1180),
                lift: o.lift === undefined ? Math.min(64, d * .16) : o.lift,
                round: !!o.round,
                done
            };
            s.squash.v -= 1.6;
        });
    }

    function init(el, body) {
        s.el = el;
        build(body);
        window.addEventListener('pointermove', e => {
            if (e.pointerType === 'mouse') s.pointer = { x: e.clientX, y: e.clientY, at: performance.now() };
        }, { passive: true });
        requestAnimationFrame(frame);
    }

    return {
        init,
        snap,
        flyTo,
        size(bot) { s.scale = bot / 128; },
        zoom(k) { s.zoomTo = k; },
        pose(name, aim) {
            if (name !== s.pose) s.since = s.time;
            if (name === 'carry') s.p.prop.innerHTML = CRATE;
            s.pose = POSES[name] ? name : 'idle';
            s.aim = aim || null;
        },
        calm(on) { s.calm = on; },
        show(icon) { s.icon = icon; },
        touch,
        hold(markup) { s.p.prop.innerHTML = markup; },
        cap(on) { s.capped = on; },
        spin() { if (!s.calm) s.flip = 0; },
        hop() {
            if (s.calm) return;
            s.hop.v = -250;
            s.squash.v -= 2;
        },
        talk(seconds) { s.talk = seconds; },
        pos() { return { x: s.x, y: s.y }; },
        roof(surface) { s.roof = surface; },
        onFrame(cb) {
            s.frames.add(cb);
            return () => s.frames.delete(cb);
        }
    };
})();
