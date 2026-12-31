const Globe = (() => {
    const FAR = 3.4;
    const DRIFT = .2;
    const LEAN = .14;

    const s = {
        box: null,
        words: [],
        w: 0,
        h: 0,
        r: 0,
        run: 0,
        last: 0,
        age: 0,
        yaw: 0,
        lean: LEAN,
        spin: DRIFT,
        aim: null,
        hold: 0,
        over: false,
        grab: null,
        front: null,
        calm: false
    };

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

    function turn(x, y, z) {
        const sy = Math.sin(s.yaw);
        const cy = Math.cos(s.yaw);
        const sp = Math.sin(s.lean);
        const cp = Math.cos(s.lean);
        const ax = x * cy + z * sy;
        const az = z * cy - x * sy;
        const zoom = (FAR - 1) / (FAR - (y * sp + az * cp));
        return { x: ax * zoom, y: (y * cp - az * sp) * zoom, z: y * sp + az * cp, zoom };
    }

    function fit() {
        const w = s.box.offsetWidth;
        const h = s.box.offsetHeight;
        if (!w || (w === s.w && h === s.h)) return;
        s.w = w;
        s.h = h;
        s.r = Math.min(w * .44, h * .48) * Math.sqrt(FAR * FAR - 1) / (FAR - 1);
    }

    function place(grow) {
        const middle = s.box.getBoundingClientRect();
        const room = Math.min(middle.left + middle.right, window.innerWidth * 2 - middle.left - middle.right) / 2 - 8;
        const swell = .8 + grow * .2;
        let best = null;
        let most = -9;
        s.words.forEach(word => {
            const at = turn(word.x, word.y, word.z);
            const near = clamp((at.z + .35) / 1.1, 0, 1);
            const { style } = word.el;
            const size = at.zoom * swell;
            const edge = Math.max(0, room - word.el.offsetWidth * size / 2);
            style.transform = `translate(-50%, -50%) translate3d(${clamp(at.x * s.r * swell, -edge, edge).toFixed(1)}px, ${(-at.y * s.r * swell).toFixed(1)}px, 0) scale(${size.toFixed(3)})`;
            style.opacity = ((.07 + near * near * .93) * grow).toFixed(3);
            style.zIndex = Math.round(at.z * 50) + 60;
            word.near = at.z;
            const score = at.z - Math.abs(at.y) * .25 + (word.el === s.front ? .03 : 0);
            if (score > most) {
                most = score;
                best = word.el;
            }
        });
        if (best === s.front) return;
        if (s.front) s.front.classList.remove('is-front');
        best.classList.add('is-front');
        s.front = best;
    }

    function step(now) {
        s.run = requestAnimationFrame(step);
        if (document.hidden) return;
        const dt = Math.min(.05, (now - s.last) / 1000 || .016);
        s.last = now;
        fit();
        s.age += dt;
        const { age } = s;
        const grow = s.calm ? 1 : 1 - Math.pow(1 - clamp(age / 1.1, 0, 1), 4);
        if (s.aim) {
            const k = 1 - Math.exp(-dt * 7);
            s.yaw += wrap(s.aim.yaw - s.yaw) * k;
            s.lean += (s.aim.lean - s.lean) * k;
            s.spin = 0;
            if (now > s.hold) s.aim = null;
        } else if (!s.grab) {
            const rest = s.calm ? 0 : s.over ? DRIFT * .22 : DRIFT;
            s.spin += (rest - s.spin) * (1 - Math.exp(-dt * 1.7));
            s.yaw += s.spin * dt;
            s.lean += (LEAN + (s.calm ? 0 : Math.sin(age * .35) * .1) - s.lean) * (1 - Math.exp(-dt * .9));
        }
        place(grow);
    }

    function drag() {
        s.box.addEventListener('pointerdown', event => {
            if (!s.run || event.button) return;
            s.grab = { id: event.pointerId, x: event.clientX, y: event.clientY, far: 0, at: performance.now(), word: event.target.closest('li') };
            s.aim = null;
            s.spin = 0;
        });
        window.addEventListener('pointermove', event => {
            const { grab } = s;
            if (!grab || event.pointerId !== grab.id) return;
            const now = performance.now();
            const dx = event.clientX - grab.x;
            const dy = event.pointerType === 'mouse' ? event.clientY - grab.y : 0;
            const dt = Math.max(.004, (now - grab.at) / 1000);
            grab.far += Math.abs(dx) + Math.abs(dy);
            grab.x = event.clientX;
            grab.y = event.clientY;
            grab.at = now;
            s.yaw += dx / s.r;
            s.lean = clamp(s.lean + dy / s.r, -.8, .8);
            s.spin = clamp(s.spin * .6 + dx / s.r / dt * .4, -7, 7);
            if (grab.far > 6) s.box.classList.add('is-held');
        });
        ['pointerup', 'pointercancel'].forEach(type => window.addEventListener(type, event => {
            const { grab } = s;
            if (!grab || event.pointerId !== grab.id) return;
            s.grab = null;
            s.box.classList.remove('is-held');
            if (performance.now() - grab.at > 90 || s.calm) s.spin = 0;
            const word = type === 'pointerup' && grab.far < 7 && s.words.find(({ el }) => el === grab.word);
            if (!word) return;
            s.aim = { yaw: -word.lon, lean: clamp(word.lat, -.8, .8) };
            s.hold = performance.now() + 2600;
        }));
        s.box.addEventListener('pointerenter', event => { s.over = event.pointerType === 'mouse'; });
        s.box.addEventListener('pointerleave', () => { s.over = false; });
    }

    return {
        init(box) {
            s.box = box;
            s.words = [...box.querySelectorAll('li')].map(el => {
                const lat = el.dataset.lat * Math.PI / 180;
                const lon = el.dataset.lon * Math.PI / 180;
                return { el, lat, lon, x: Math.cos(lat) * Math.sin(lon), y: Math.sin(lat), z: Math.cos(lat) * Math.cos(lon) };
            });
            drag();
        },
        run(on) {
            cancelAnimationFrame(s.run);
            s.run = 0;
            s.grab = null;
            if (!on) return;
            s.age = 0;
            s.last = 0;
            s.yaw = s.calm ? 0 : -1.5;
            s.lean = LEAN;
            s.spin = s.calm ? 0 : 3.1;
            s.aim = null;
            s.w = 0;
            s.run = requestAnimationFrame(step);
        },
        calm(on) { s.calm = on; },
        still(yaw, lean = LEAN) {
            cancelAnimationFrame(s.run);
            s.run = 0;
            s.w = 0;
            fit();
            s.yaw = yaw;
            s.lean = lean;
            place(1);
        }
    };
})();
