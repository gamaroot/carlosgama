const Diorama = (() => {
    const DIST = 44;
    const EYE = 13;
    const SPAN = { left: -70, right: 560, top: -60, bottom: 350 };
    const INK = '#333333';
    const WHITE = '#fffdf8';
    const ORANGE = '#f8a51c';
    const CAMO = { base: '#8d9862', dark: '#5f6b42', pale: '#b6bd8b', earth: '#94784f', seam: '#6f7a4b', belt: '#4b4a39' };
    const BRICK = '#ffcd3c';
    const LIGHT = [-.6, .85, .42];
    const CREW = [[-8.6, 3], [-4, 3]];
    const HOME = { x: 9.4, turn: .3, w: 6.8, h: 4.8, d: 5.6 };
    const GATE = { x: 1.4, w: 2.4, h: 4.2 };
    const NEXT = { x: 19.9, z: -1.6, turn: .24, w: 5.6, h: 4.4, d: 4.8 };
    const DECK = [-1.6, 4.1];
    const ROAD = [[-18, -39], [-33, -25], [-34, 0], [-17.1, 0]];
    const SUN = [136, 122];
    const HOLES = [[[1, 5], [2, 5], [2, 4]], [[1, 1], [2, 1], [2, 0]], [[0, 3], [1, 3]]];
    const SETS = { study: Popup, advise: Pyramid, game: Phone };
    const SHOWN = {
        help: { ms: 500, eye: () => EYE, side: () => 0 },
        study: { ms: 500, eye: () => Popup.EYE, side: () => 0 },
        advise: { ms: 500, eye: Pyramid.eye, side: Pyramid.side },
        game: { ms: 500, eye: Phone.eye, side: Phone.side }
    };

    const ROPE = { pay: 11.1, hook: 12.4, free: 20, home: 21.3 };
    const s = {
        shades: [],
        hooks: [],
        T: null,
        ok: false,
        ready: {},
        art: null,
        light: null,
        canvas: null,
        renderer: null,
        scene: null,
        camera: null,
        kit: null,
        size: '',
        phase: 1,
        stamp: 0,
        grip: null,
        drop: null,
        calm: false,
        dirty: false,
        lang: '',
        run: 0,
        clock: 0,
        last: 0,
        mx: 0,
        my: 0,
        ex: 0,
        ey: EYE,
        quality: 1,
        load: 0,
        ticks: 0,
        strikes: 0
    };

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const mix = (a, b, k) => a + (b - a) * k;
    const ramp = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
    const soft = u => u * u * (3 - 2 * u);
    const out = u => 1 - Math.pow(1 - u, 3);
    const back = u => 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);
    const wx = x => (x - 240) / 10;
    const wy = y => (256 - y) / 10;
    const bell = (x, z, cx, cz, rx, rz, h) => h * Math.exp(-(((x - cx) / rx) ** 2) - ((z - cz) / rz) ** 2);
    const land = (x, z) => bell(x, z, -21, -24, 14, 7.5, 7.4) + bell(x, z, 17, -31, 17, 8, 6.4) + bell(x, z, -2, -38, 15, 7, 4.4);

    const code = (x, y, z, fine) => ((Math.round(x * fine) + 32768) * 65536 + Math.round(y * fine) + 32768) * 65536 + Math.round(z * fine) + 32768;

    function shade(source, limit) {
        const T = s.T;
        const g = source.index ? source.toNonIndexed() : source;
        const pos = g.attributes.position;
        const units = [];
        const areas = [];
        const near = new Map();
        const keys = [];
        const a = new T.Vector3();
        const b = new T.Vector3();
        const c = new T.Vector3();
        for (let i = 0; i < pos.count; i += 3) {
            a.fromBufferAttribute(pos, i);
            b.fromBufferAttribute(pos, i + 1).sub(a);
            c.fromBufferAttribute(pos, i + 2).sub(a);
            const n = b.cross(c);
            const area = n.length();
            units.push(area > 1e-9 ? n.clone().divideScalar(area) : new T.Vector3());
            areas.push(area);
            for (let k = 0; k < 3; k++) {
                const key = code(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k), 400);
                keys.push(key);
                if (area <= 1e-9) continue;
                if (!near.has(key)) near.set(key, []);
                near.get(key).push(i / 3);
            }
        }
        const normal = new Float32Array(pos.count * 3);
        const rim = new Float32Array(pos.count * 3);
        const rims = new Map();
        near.forEach((faces, key) => {
            const seen = new Set();
            const sum = new T.Vector3();
            faces.forEach(face => {
                const mark = code(units[face].x, units[face].y, units[face].z, 12);
                if (seen.has(mark)) return;
                seen.add(mark);
                sum.add(units[face]);
            });
            sum.normalize();
            const lean = faces.reduce((least, face) => Math.min(least, sum.dot(units[face])), 1);
            rims.set(key, sum.divideScalar(clamp(lean, .5, 1)));
        });
        keys.forEach((key, i) => {
            const own = units[Math.floor(i / 3)];
            const faces = near.get(key) || [];
            const sum = new T.Vector3();
            faces.forEach(face => {
                if (units[face].dot(own) >= limit) sum.addScaledVector(units[face], areas[face]);
            });
            (sum.lengthSq() ? sum.normalize() : sum.copy(own)).toArray(normal, i * 3);
            if (rims.has(key)) rims.get(key).toArray(rim, i * 3);
        });
        g.setAttribute('normal', new T.BufferAttribute(normal, 3));
        g.setAttribute('rim', new T.BufferAttribute(rim, 3));
        return g;
    }

    const part = (g, tone, edge = .09, limit = .6) => ({ g: shade(g, limit), tone, edge });

    function place(g, x, y, z, rx, ry, rz) {
        if (rx) g.rotateX(rx);
        if (ry) g.rotateY(ry);
        if (rz) g.rotateZ(rz);
        return g.translate(x || 0, y || 0, z || 0);
    }

    function join(parts) {
        const T = s.T;
        const count = parts.reduce((sum, item) => sum + item.g.attributes.position.count, 0);
        const pos = new Float32Array(count * 3);
        const nor = new Float32Array(count * 3);
        const col = new Float32Array(count * 3);
        const rim = new Float32Array(count * 3);
        let at = 0;
        parts.forEach(({ g, tone, edge }) => {
            const { position, normal, rim: grow } = g.attributes;
            const color = new T.Color(tone);
            pos.set(position.array, at * 3);
            nor.set(normal.array, at * 3);
            for (let i = 0; i < position.count; i++) {
                color.toArray(col, (at + i) * 3);
                for (let k = 0; k < 3; k++) rim[(at + i) * 3 + k] = position.array[i * 3 + k] + grow.array[i * 3 + k] * edge;
            }
            at += position.count;
        });
        const body = new T.BufferGeometry();
        body.setAttribute('position', new T.BufferAttribute(pos, 3));
        body.setAttribute('normal', new T.BufferAttribute(nor, 3));
        body.setAttribute('color', new T.BufferAttribute(col, 3));
        const line = new T.BufferGeometry();
        line.setAttribute('position', new T.BufferAttribute(rim, 3));
        return { body, line };
    }

    function solid(parts, cast = true, paint = s.kit.toon) {
        const T = s.T;
        const { body, line } = join(parts);
        const group = new T.Group();
        const mesh = new T.Mesh(body, paint);
        mesh.castShadow = cast;
        mesh.receiveShadow = cast;
        group.add(mesh, new T.Mesh(line, s.kit.ink));
        return group;
    }

    const cube = (w, h, d) => new s.T.BoxGeometry(w, h, d);
    const ball = (r, n = 14) => new s.T.SphereGeometry(r, n, Math.round(n * .7));
    const rod = (low, high, h, n = 10) => new s.T.CylinderGeometry(high, low, h, n);

    function outline(points, depth, bevel = 0) {
        const T = s.T;
        const g = new T.ExtrudeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))), { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2 });
        return g.translate(0, 0, bevel - depth / 2);
    }

    function brick(w, h, d, r, bevel = .16) {
        const points = [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy], corner) => Array.from({ length: 6 }, (unused, i) => {
            const a = (corner + i / 5) * Math.PI / 2;
            return [sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r];
        }));
        return outline(points, d, bevel);
    }

    function heart(size, depth, bevel) {
        return outline(Array.from({ length: 28 }, (unused, i) => {
            const a = -i / 28 * Math.PI * 2;
            return [Math.sin(a) ** 3 * size, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 * size];
        }).reverse(), depth, bevel);
    }

    function between(a, b, r) {
        const T = s.T;
        const from = new T.Vector3(...a);
        const dir = new T.Vector3(...b).sub(from);
        const g = new T.CylinderGeometry(r, r, dir.length(), 7);
        g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize()));
        return g.translate(from.x + dir.x / 2, from.y + dir.y / 2, from.z + dir.z / 2);
    }

    function tile(w, d, h, rows, cols, row, col, tone) {
        const length = Math.hypot(h, d / 2);
        const tilt = Math.atan2(h, d / 2);
        const along = (row + .5) / rows * length;
        const g = place(cube(w / cols * .97, .2, length / rows * 1.14), 0, .14, 0, .07);
        g.translate(((col + .5) / cols - .5) * w, 0, along).rotateX(tilt).translate(0, h, 0);
        return part(g, tone, .055, .9);
    }

    function gable(w, d, h, rows, cols, tones, under, wall, skip) {
        const parts = [
            part(place(outline([[-d * .46, 0], [d * .46, 0], [0, h * .94]], w * .93), 0, .04, 0, 0, Math.PI / 2), under, .05, .9),
            part(place(outline([[-d * .4, 0], [d * .4, 0], [0, h * .84]], w * .95), 0, .04, 0, 0, Math.PI / 2), wall, .05, .9),
            part(place(rod(.24, .24, w * 1.01, 8), 0, h + .14, 0, 0, 0, Math.PI / 2), tones[0], .055)
        ];
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const tone = tones[(row * 5 + col * 3) % 7 % tones.length];
                if (!skip.some(([r, c]) => r === row && c === col)) parts.push(tile(w, d, h, rows, cols, row, col, tone));
                const rear = tile(w, d, h, rows, cols, row, col, tone);
                ['position', 'normal', 'rim'].forEach(name => {
                    const list = rear.g.attributes[name].array;
                    for (let i = 0; i < list.length; i += 3) {
                        list[i] *= -1;
                        list[i + 2] *= -1;
                    }
                });
                parts.push(rear);
            }
        }
        return parts;
    }

    function pane(w, h) {
        const group = new s.T.Group();
        group.add(solid([
            part(cube(w + .3, .16, .3).translate(0, h / 2 + .08, .06), WHITE, .06),
            part(cube(w + .5, .2, .5).translate(0, -h / 2 - .1, .12), WHITE, .06),
            part(cube(.16, h, .3).translate(-w / 2 - .06, 0, .06), WHITE, .06),
            part(cube(.16, h, .3).translate(w / 2 + .06, 0, .06), WHITE, .06),
            part(cube(.12, h, .16).translate(0, 0, .1), WHITE, .035),
            part(cube(w, .12, .16).translate(0, 0, .1), WHITE, .035)
        ], false));
        const glass = new s.T.Mesh(new s.T.BoxGeometry(w, h, .1), s.kit.glass);
        group.add(glass);
        return group;
    }

    function door(w, h, tone, open) {
        const T = s.T;
        const group = new T.Group();
        if (!open) group.add(new T.Mesh(new T.BoxGeometry(w, h, .08).translate(0, h / 2, .02), s.kit.dark));
        const hinge = new T.Group();
        hinge.position.set(-w / 2, 0, .1);
        hinge.add(solid([
            part(brick(w, h, .24, .22, .05).translate(w / 2, h / 2, .02), tone, .07),
            part(ball(.13, 8).translate(w - .32, h * .46, .22), INK, .01)
        ], false));
        group.add(hinge);
        group.hinge = hinge;
        return group;
    }

    function firstHome() {
        const T = s.T;
        const { w, h, d } = HOME;
        const group = new T.Group();
        group.position.set(HOME.x, 0, 0);
        group.rotation.y = HOME.turn;
        group.add(solid([
            part(outline([[-w / 2, 0], [GATE.x - GATE.w / 2, 0], [GATE.x - GATE.w / 2, GATE.h], [GATE.x + GATE.w / 2, GATE.h], [GATE.x + GATE.w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], .4).translate(0, 0, d / 2 - .2), WHITE, .09, .9),
            part(cube(w, h, .4).translate(0, h / 2, .2 - d / 2), WHITE),
            part(cube(.4, h, d - .8).translate(w / 2 - .2, h / 2, 0), WHITE),
            part(cube(.4, h, d - .8).translate(.2 - w / 2, h / 2, 0), WHITE),
            part(cube(w - .8, .1, d - .8).translate(0, .06, 0), '#cbb892', 0)
        ]));
        const front = pane(1.7, 1.5);
        front.position.set(-1.7, 2.85, d / 2);
        const side = pane(1.7, 1.5);
        side.position.set(-w / 2, 2.85, 0);
        side.rotation.y = -Math.PI / 2;
        const entry = door(GATE.w, GATE.h, '#f0b765', true);
        entry.position.set(GATE.x, 0, d / 2);
        const room = new T.Mesh(new T.BoxGeometry(w - .82, h - .1, d - .82).translate(0, h / 2, 0), s.kit.room);
        const wreck = solid([
            [[-3.1, 4.6, 2.4], [-1.1, 6.9, .6]],
            [[-1.9, 4.6, -2.4], [-1.7, 6.2, -1.2]],
            [[3.1, 4.6, 2.4], [1.7, 6.3, 1]],
            [[1, 4.6, -2.4], [1.9, 6.4, -.6]],
            [[-.4, 4.6, 2.4], [-.8, 5.9, 1.6]],
            [[3.1, 4.6, -1.6], [2.4, 6, -.6]]
        ].map(([a, b]) => part(between(a, b, .17), '#a5835a', .06)));
        group.add(front, side, entry, wreck, room);
        group.room = room;
        group.entry = entry;
        group.wreck = wreck;
        return group;
    }

    function secondHome() {
        const { w, h, d } = NEXT;
        const group = new s.T.Group();
        group.position.set(NEXT.x, 0, NEXT.z);
        group.rotation.y = NEXT.turn;
        const rw = 7.6;
        const rd = 6.8;
        const rh = 3;
        const roof = solid(gable(rw, rd, rh, 3, 6, ['#dba36f', '#d1965f', '#e2b083'], '#433e38', '#c48c5c', HOLES.flat()));
        roof.position.y = h;
        group.add(solid([part(cube(w, h, d).translate(0, h / 2, 0), WHITE)]), roof);
        const front = pane(1.6, 1.4);
        front.position.set(1.25, 2.6, d / 2);
        const side = pane(1.6, 1.4);
        side.position.set(-w / 2, 2.6, 0);
        side.rotation.y = -Math.PI / 2;
        const entry = door(1.9, 3.8, '#9cc7ac');
        entry.position.set(-1.25, 0, d / 2);
        group.patches = HOLES.map(cells => {
            const patch = solid(cells.map(([row, col], i) => tile(rw, rd, rh, 3, 6, row, col, i % 2 ? '#fbb84a' : ORANGE)));
            const middle = cells.reduce((sum, [, col]) => sum + ((col + .5) / 6 - .5) * rw / cells.length, 0);
            const holder = new s.T.Group();
            holder.position.set(middle, h + rh * .45, rd * .28);
            patch.position.set(-middle, -rh * .45, -rd * .28);
            holder.add(patch);
            group.add(holder);
            return holder;
        });
        group.add(front, side, entry);
        group.top = h + rh + .3;
        return group;
    }

    function wheel() {
        const group = new s.T.Group();
        const spokes = [0, 1, 2].map(i => part(place(cube(1.3, .14, .72), 0, 0, 0, 0, 0, i * Math.PI / 3), '#8a857c', .01));
        group.add(solid([
            part(place(rod(.95, .95, .62, 20), 0, 0, 0, Math.PI / 2), '#3d3b38', .06),
            part(place(rod(.5, .5, .68, 14), 0, 0, 0, Math.PI / 2), WHITE, .04)
        ].concat(spokes)));
        return group;
    }

    function truck() {
        const T = s.T;
        const group = new T.Group();
        const cab = [[2.75, 1.35], [5.75, 1.35], [5.75, 3], [5, 4.55], [4.55, 4.95], [2.75, 4.95]];
        const body = [
            part(cube(8.3, .5, 4.5).translate(-1.5, 2.12, 0), '#fff6e6'),
            part(cube(11, .4, 2.6).translate(0, 1.55, 0), '#6d675e', .06),
            part(outline(cab, 4.3, .14), ORANGE),
            part(cube(.5, .4, 4.5).translate(5.75, 1.35, 0), '#f4ede0', .06),
            part(place(cube(.12, 1.35, 3.5), 5.44, 3.82, 0, 0, 0, .45), '#e9f4f4', .05)
        ];
        [-1, 1].forEach(side => {
            body.push(part(outline([[3.15, 3.2], [5.1, 3.2], [4.6, 4.5], [3.15, 4.5]], .14).translate(0, 0, side * 2.18), '#e9f4f4', .05));
            body.push(part(ball(.3, 10).translate(5.78, 2.2, side * 1.45), '#fff3c9', .05));
            body.push(part(cube(8.3, .34, .16).translate(-1.5, 2.5, side * 2.18), '#f4d9a8', .05));
        });
        group.add(solid(body));
        group.wheels = [[-3.7, 1], [-3.7, -1], [3.9, 1], [3.9, -1]].map(([x, side]) => {
            const item = wheel();
            item.position.set(x, .98, side * 2.05);
            group.add(item);
            return item;
        });
        return group;
    }

    const patch = ([x, y, wide, high, seed]) => Array.from({ length: 18 }, (unused, i) => {
        const a = i / 18 * Math.PI * 2;
        const r = 1 + Math.sin(a * 2 + seed) * .24 + Math.sin(a * 3 + seed * 2) * .17;
        return [x + Math.cos(a) * wide * r, y + Math.sin(a) * high * r];
    });
    const print = (list, z, turn) => list.map(([tone, ...spot]) => part(outline(patch(spot), .05).translate(0, 0, z).rotateY(turn), tone, 0));

    function cap() {
        const crown = [[CAMO.dark, -.6, 4.74, .27, .11, 2], [CAMO.earth, .15, 4.86, .3, .1, 4], [CAMO.pale, .72, 4.72, .2, .1, 1]];
        return [
            part(brick(2.4, .7, 1.8, .24, .12).translate(0, 4.72, 0), CAMO.base, .075),
            ...print(crown, .9, 0),
            part(cube(2.42, .13, 1.82).translate(0, 4.45, 0), CAMO.seam, 0),
            part(brick(2.1, .95, .13, .4, .03).rotateX(Math.PI / 2 + .2).translate(0, 4.34, 1.2), CAMO.base, .06)
        ];
    }

    function fatigues() {
        const face = [[CAMO.dark, -.62, 2.3, .34, .2, 1], [CAMO.earth, .66, 1.42, .36, .2, 3], [CAMO.pale, .5, 2.36, .3, .15, 5], [CAMO.dark, -.12, 1.3, .3, .17, 2], [CAMO.pale, -.86, 1.4, .2, .17, 4]];
        const flank = [[CAMO.dark, -.26, 2, .28, .2, 2], [CAMO.earth, .3, 1.5, .27, .19, 6], [CAMO.pale, -.3, 1.3, .2, .13, 1]];
        return [
            part(brick(2.62, 2.34, 1.75, .5).translate(0, 1.6, 0), CAMO.base, .085),
            ...print(face, .875, 0), ...print(face, .875, Math.PI),
            ...print(flank, 1.31, Math.PI / 2), ...print(flank, 1.31, -Math.PI / 2),
            part(cube(.07, 1.3, .04).translate(0, 1.84, .9), CAMO.seam, 0),
            ...[-1, 1].flatMap(side => [
                part(outline([[side * .06, 2.62], [side * .72, 2.7], [side * .46, 2.26]], .1, .02).translate(0, 0, .9), CAMO.base, .04),
                part(brick(.66, .5, .1, .09, .02).translate(side * .66, 1.72, .9), CAMO.base, .035),
                part(cube(.66, .15, .13).translate(side * .66, 1.95, .9), CAMO.seam, 0)
            ]),
            part(brick(2.7, .32, 1.84, .1, .06).translate(0, .98, 0), CAMO.belt, .04),
            part(brick(.46, .36, .1, .07, .02).translate(0, .98, .95), '#d9b45a', .035)
        ];
    }

    function robot(tool, enlisted) {
        const T = s.T;
        const group = new T.Group();
        const inner = new T.Group();
        const eyes = [-1, 1].map(side => part(ball(.17, 9).scale(1, 1, .5).translate(side * .43, 3.85, .87), INK, 0));
        inner.add(solid([
            part(brick(2.3, 1.75, 1.7, .55), '#ffffff', .085),
            part(ball(.2, 10).translate(0, enlisted ? 1.76 : 1.42, 0), ORANGE, .06),
            part(rod(.05, .05, .5, 6).translate(0, enlisted ? 1.4 : 1.05, 0), INK, .02)
        ].map(item => ({ ...item, g: item.g.translate(0, 3.78, 0) })).concat(eyes, enlisted ? fatigues() : [
            part(brick(2.62, 2.34, 1.75, .5).translate(0, 1.6, 0), '#ffffff', .085),
            part(heart(.46, .2, .04).translate(0, 1.62, .9), '#d95f4b', 0)
        ], [-1, 1].map(side => part(brick(.76, .5, 1.05, .2, .08).translate(side * .64, .26, .12), enlisted ? '#3b372f' : '#55514b', .05)))));
        const grin = outline(Array.from({ length: 11 }, (unused, i) => [Math.cos(Math.PI + i / 10 * Math.PI) * .34, Math.sin(Math.PI + i / 10 * Math.PI) * .32]), .12).translate(0, 3.5, .86);
        group.grin = new T.Mesh(grin, new T.MeshBasicMaterial({ color: ORANGE }));
        group.line = new T.Mesh(new T.BoxGeometry(.52, .11, .1).translate(0, 3.38, .86), s.kit.flat);
        group.arms = [-1, 1].map(side => {
            const arm = new T.Group();
            const parts = [part(rod(enlisted ? .24 : .17, enlisted ? .24 : .17, 1.4, 9).translate(0, -.7, 0), enlisted ? CAMO.base : '#55514b', .04), part(ball(.31, 11).translate(0, -1.5, 0), ORANGE, .06)];
            if (enlisted) parts.push(part(rod(.27, .27, .2, 9).translate(0, -1.2, 0), CAMO.seam, 0), part(ball(.2, 8).scale(1.3, 1.2, 1.3).translate(0, -.5, 0), CAMO.dark, 0));
            arm.add(solid(parts));
            if (tool && side > 0) {
                group.hammer = solid([part(between([0, 0, -.5], [0, 0, 1.5], .11), '#a5835a', .05), part(brick(.55, 1.15, .6, .12, .06).translate(0, 0, 1.6), '#55514b', .05)]);
                group.hammer.position.y = -1.5;
                arm.add(group.hammer);
            }
            arm.position.set(side * 1.42, 2.3, 0);
            inner.add(arm);
            return arm;
        });
        if (enlisted) inner.add(solid(cap(), false));
        group.jets = solid([-1, 1].map(side => part(place(new T.ConeGeometry(.3, 1.3, 9), side * .64, -.55, .1, Math.PI), '#fbc36b', .04)), false);
        inner.add(group.grin, group.line, group.jets);
        group.add(inner);
        group.inner = inner;
        return group;
    }

    function person(shirt, trousers, long) {
        const T = s.T;
        const group = new T.Group();
        const inner = new T.Group();
        const smile = new T.TorusGeometry(.17, .032, 5, 10, Math.PI);
        const barrel = (r, h, bevel) => new T.LatheGeometry([[0, 0], [r - bevel, 0], [r - bevel * .3, bevel * .3], [r, bevel], [r, h - bevel], [r - bevel * .3, h - bevel * .3], [r - bevel, h], [0, h]].map(([x, y]) => new T.Vector2(x, y)), 18);
        const hair = [
            part(barrel(.52, .56, .2).scale(1, 1, 1.02).translate(0, 3.13, -.05), '#4b3527', .05),
            part(brick(.98, .5, .34, .14, .05).translate(0, 2.98, -.35), '#4b3527', .05)
        ];
        if (long) hair.push(part(brick(1.12, 1.25, .36, .2, .06).translate(0, 2.52, -.42), '#4b3527', .05));
        inner.add(solid(hair.concat([
            part(outline([[-.67, 1.33], [.67, 1.33], [.5, 2.42], [-.5, 2.42]], .66, .04), shirt, .06, .9),
            part(cube(1.3, .24, .66).translate(0, 1.2, 0), trousers, .05),
            part(rod(.24, .24, .14, 12).translate(0, 2.47, 0), BRICK, .03),
            part(barrel(.45, .74, .13).translate(0, 2.52, 0), BRICK, .055),
            part(place(smile, 0, 2.83, .43, 0, 0, Math.PI), INK, 0),
            part(ball(.065, 7).scale(1, 1.25, .6).translate(-.16, 2.98, .43), INK, 0),
            part(ball(.065, 7).scale(1, 1.25, .6).translate(.16, 2.98, .43), INK, 0)
        ])));
        group.legs = [-1, 1].map(side => {
            const leg = new T.Group();
            leg.add(solid([
                part(brick(.62, 1.02, .6, .06, .03).translate(0, -.52, -.03), trousers, .05),
                part(brick(.62, .3, .82, .06, .03).translate(0, -.93, .08), trousers, .05)
            ]));
            leg.position.set(side * .335, 1.12, 0);
            inner.add(leg);
            return leg;
        });
        group.arms = [-1, 1].map(side => {
            const arm = new T.Group();
            arm.add(solid([
                part(ball(.23, 10).translate(side * .06, 0, 0), shirt, .045),
                part(between([side * .08, 0, 0], [side * .2, -.52, .02], .185), shirt, .045),
                part(ball(.185, 9).translate(side * .2, -.52, .02), shirt, .045),
                part(between([side * .2, -.52, .02], [side * .2, -.86, .2], .17), shirt, .045),
                part(place(new T.TorusGeometry(.17, .075, 7, 14, Math.PI * 1.45), side * .2, -1.08, .32, 0, side * .3, Math.PI * .775), BRICK, .035)
            ]));
            arm.position.set(side * .58, 2.2, 0);
            inner.add(arm);
            return arm;
        });
        group.add(inner);
        group.inner = inner;
        return group;
    }

    function crate() {
        const parts = [part(cube(1.7, 1.6, 1.7).translate(0, .8, 0), '#f6dcae', .08)];
        parts.push(part(cube(.42, 1.64, 1.76).translate(0, .8, 0), ORANGE, 0));
        parts.push(part(cube(1.76, 1.64, .42).translate(0, .8, 0), ORANGE, 0));
        return solid(parts);
    }

    function cloud(tone, size, x, y, z) {
        const T = s.T;
        const group = new T.Group();
        const { body, line } = join([part(ball(1, 22), tone, .05)]);
        group.position.set(x, y, z);
        group.puffs = [[-4.4, -.1, 0, 2.1], [-2, 1.1, -.5, 2.7], [1.3, 1.5, .1, 3.1], [4.3, .1, -.2, 2.3], [-1.2, -.5, 1, 2.2], [1.9, -.5, 1.1, 2.3]].map(([px, py, pz, r]) => {
            const puff = new T.Group();
            puff.position.set(px * size, py * size, pz * size);
            puff.size = r * size;
            puff.add(new T.Mesh(body, s.kit.toon), new T.Mesh(line, s.kit.ink));
            group.add(puff);
            return puff;
        });
        return group;
    }

    function swarm(geo, count, ink, scene = s.scene) {
        const T = s.T;
        const layers = [new T.InstancedMesh(geo.body, s.kit.pale, count), new T.InstancedMesh(geo.line, ink, count)];
        const pin = new T.Object3D();
        layers.forEach(layer => {
            layer.frustumCulled = false;
            scene.add(layer);
        });
        return {
            set(i, x, y, z, size) {
                pin.position.set(x, y, z);
                pin.scale.setScalar(Math.max(size, 1e-4));
                pin.updateMatrix();
                layers.forEach(layer => layer.setMatrixAt(i, pin.matrix));
            },
            done(on) {
                layers.forEach(layer => {
                    layer.visible = on;
                    layer.instanceMatrix.needsUpdate = true;
                });
            }
        };
    }

    function ground() {
        const T = s.T;
        const cols = 84;
        const rows = 54;
        const g = new T.PlaneGeometry(108, 62, cols, rows).rotateX(-Math.PI / 2).translate(0, 0, -18);
        const pos = g.attributes.position;
        const tint = new Float32Array(pos.count * 4);
        const near = new T.Color('#ecd9ae');
        const far = new T.Color('#e9dab9');
        const top = new T.Color('#f1e6cb');
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const z = pos.getZ(i);
            const y = land(x, z);
            pos.setY(i, y);
            const k = DIST / (DIST - z);
            const across = Math.abs(x * k + .6) / 31;
            const depth = ramp(z, 3, 12.5);
            const wide = 1 - soft(ramp(Math.hypot(across, z > 0 ? depth * .8 : 0), .56, .98));
            const tone = near.clone().lerp(far, ramp(-z, 2, 16)).lerp(top, clamp(y / 9, 0, 1) * .8);
            tone.toArray(tint, i * 4);
            tint[i * 4 + 3] = wide * (1 - soft(depth)) * (1 - soft(ramp(-z, 20, 42)) * (1 - soft(clamp(y / 2.6, 0, 1))));
        }
        g.setAttribute('color', new T.BufferAttribute(tint, 4));
        g.computeVertexNormals();
        const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, transparent: true }));
        mesh.receiveShadow = true;
        s.kit.land = mesh.material;
        s.scene.add(mesh);
        const grass = [[-10.6, 4.6], [-6.8, -4], [3.4, -3.4], [13.4, 4.4], [24, 2.6], [-24, 3.4], [6.6, 5.6], [-15, -6]].flatMap(([x, z], n) => [-1, 0, 1].map(i => part(place(new T.ConeGeometry(.1, .7 + (n + i) % 2 * .25, 5).translate(0, .35, 0), x + i * .2, land(x, z), z, 0, 0, i * -.35), '#8fae78', .025)));
        const trees = [[2.6, -15, 1.1], [5.8, -19, .9], [27, -13, 1.15], [-6.4, -21, .95], [23.6, -18, .85]].flatMap(([x, z, size]) => [
            part(rod(.24, .18, 1.7, 7).translate(0, .8, 0), '#a5835a', .06),
            part(ball(1.35, 13).scale(1, .95, 1).translate(0, 2.7, 0), '#a9c294', .08),
            part(ball(.95, 12).translate(.85, 2.1, .3), '#9ab985', .08),
            part(ball(.85, 12).translate(-.85, 2.2, .2), '#b5cba2', .08)
        ].map(item => ({ ...item, g: item.g.scale(size, size, size).translate(x, land(x, z), z) })));
        s.scene.add(solid(grass, false), solid(trees));
    }

    function sunrise() {
        const T = s.T;
        const group = new T.Group();
        group.add(solid([part(ball(7.8, 34), '#ffc24d', .22)], false, s.kit.glow));
        return group;
    }

    function blot() {
        const T = s.T;
        const g = new T.CircleGeometry(1, 30).rotateX(-Math.PI / 2);
        const tint = new Float32Array(g.attributes.position.count * 4);
        const tone = new T.Color('#6b430f');
        for (let i = 0; i < tint.length / 4; i++) {
            tone.toArray(tint, i * 4);
            tint[i * 4 + 3] = i ? 0 : .5;
        }
        g.setAttribute('color', new T.BufferAttribute(tint, 4));
        const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
        mesh.renderOrder = 2;
        mesh.visible = false;
        s.shades.push(mesh.material);
        return mesh;
    }

    function stage() {
        const T = s.T;
        const steps = new T.DataTexture(new Uint8Array(16).map((unused, i) => (i < 8 ? 0 : i < 10 ? 138 : 255)), 16, 1, T.RedFormat);
        steps.minFilter = steps.magFilter = T.NearestFilter;
        steps.needsUpdate = true;
        s.kit = {
            toon: new T.MeshToonMaterial({ vertexColors: true, gradientMap: steps }),
            ink: new T.MeshBasicMaterial({ color: INK, side: T.BackSide }),
            glow: new T.MeshToonMaterial({ vertexColors: true, gradientMap: steps, emissive: '#d9820a', emissiveIntensity: .42 }),
            pale: new T.MeshBasicMaterial({ vertexColors: true }),
            frost: new T.MeshBasicMaterial({ color: '#7f909c', side: T.BackSide }),
            haze: new T.MeshBasicMaterial({ color: '#c9b07c', side: T.BackSide }),
            flat: new T.MeshBasicMaterial({ color: INK }),
            dark: new T.MeshBasicMaterial({ color: '#433e38' }),
            room: new T.MeshBasicMaterial({ color: '#5b5146', side: T.BackSide }),
            glass: new T.MeshBasicMaterial({ color: '#6e6a63' }),
            rope: new T.MeshBasicMaterial({ color: '#8a6f4d' }),
            upright: new T.Quaternion(),
            raised: new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, Math.PI / 2))
        };
        s.scene = new T.Scene();
        s.camera = new T.PerspectiveCamera(40, 1.6, 4, 160);
        const k = s.kit;
        k.fill = new T.AmbientLight('#ffffff', 2);
        k.key = new T.DirectionalLight('#ffffff', 1);
        k.key.position.set(...LIGHT.map(v => v * 60));
        k.key.castShadow = true;
        k.key.shadow.mapSize.setScalar(window.innerWidth < 860 ? 1024 : 2048);
        Object.assign(k.key.shadow.camera, { left: -36, right: 36, top: 26, bottom: -26, near: 5, far: 130 });
        k.key.shadow.bias = -.0006;
        k.key.shadow.normalBias = .07;
        s.scene.add(k.fill, k.key);
    }

    function props() {
        const T = s.T;
        const k = s.kit;
        k.crates = [0, 1, 2].map(crate);
        k.kin = [person('#5f93d6', '#3f4c63', false), person('#58ab7c', '#7a4f35', true), person('#f3932e', '#4d78b8', false)];
        k.kin[2].scale.setScalar(.7);
        k.sun = sunrise();
        k.clouds = [cloud('#c2bcb0', .72, 0, 21.6, -5), cloud('#c2bcb0', .86, 17.6, 21, -4), cloud('#a39e93', 1.02, 8.6, 19.6, 1)];
        k.sling = new T.Group();
        k.roof = new T.Group();
        k.lid = new T.Group();
        k.lid.add(solid(gable(8.6, 7.6, 3.2, 3, 7, [ORANGE, '#f9b13b', '#f39a10'], '#c97f12', '#e8971a', [])));
        k.roof.add(k.lid);
        k.sling.add(k.roof);
        k.ropes = [0, 1, 2, 3].map(() => {
            const rope = new T.Mesh(new T.CylinderGeometry(.075, .075, 1, 6), k.rope);
            rope.visible = false;
            return rope;
        });
        k.blot = blot();
        s.scene.add(k.sun, k.sling, ...k.ropes, k.blot, ...k.crates, ...k.kin, ...k.clouds);
        const stone = join([part(ball(.24, 8), '#dfedf6', .055)]);
        k.hail = swarm(stone, 46, k.frost);
        k.ice = swarm(stone, 30, k.frost);
        k.dust = swarm(join([part(ball(.6, 10), '#fff6e2', .05)]), 10, k.haze);
    }

    function settle(view) {
        lens();
        s.renderer.compile(SETS[view] ? SETS[view].scene() : s.scene, s.camera);
        s.ready[view] = true;
    }

    function keep(name, make) {
        return () => {
            s.kit[name] = make();
            s.scene.add(...[s.kit[name]].flat());
        };
    }

    const TOOLS = { T: () => s.T, kit: () => s.kit, spot, LIGHT, part, place, solid, join, cube, ball, rod, outline, brick, between, robot, swarm, blot, dim: material => s.shades.push(material), clamp, mix, ramp, soft, out, back, wx, wy };

    const BUILD = [
        ground,
        keep('home', firstHome),
        keep('next', secondHome),
        keep('truck', truck),
        keep('crew', () => [robot(false, true), robot(false, true), robot(true, true)]),
        props
    ];

    function road(u) {
        const m = 1 - u;
        const b = [m * m * m, 3 * m * m * u, 3 * m * u * u, u * u * u];
        const d = [-3 * m * m, 3 * m * m - 6 * m * u, 6 * m * u - 3 * u * u, 3 * u * u];
        const sum = (w, i) => ROAD.reduce((total, point, n) => total + point[i] * w[n], 0);
        return { x: sum(b, 0), z: sum(b, 1), dx: sum(d, 0), dz: sum(d, 1) };
    }

    function driveTruck(t) {
        const { truck: item } = s.kit;
        const u = 1 - Math.pow(1 - soft(ramp(t, 6.8, 10.9)), 1.5);
        const { x, z, dx, dz } = road(u);
        const len = Math.hypot(dx, dz) || 1;
        const reach = 3.6;
        const fore = land(x + dx / len * reach, z + dz / len * reach);
        const rear = land(x - dx / len * reach, z - dz / len * reach);
        const moving = u > 0 && u < 1 ? 1 : 0;
        item.position.set(x, (fore + rear) / 2 - 5 * (1 - soft(ramp(u, 0, .16))) + Math.abs(Math.sin(t * 19)) * .07 * moving, z);
        item.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(fore - rear, reach * 2), 'YXZ');
        item.visible = t > 6.8;
        item.wheels.forEach(part => { part.rotation.z = -u * 46; });
        item.updateMatrixWorld();
    }

    function poseRopes(t) {
        const k = s.kit;
        const T = s.T;
        const ends = s.grip && s.grip.ends;
        const paid = soft(ramp(t, ROPE.pay, ROPE.hook)) * (1 - soft(ramp(t, ROPE.free, ROPE.home)));
        const fan = soft(ramp(paid, .45, 1));
        const up = new T.Vector3(0, 1, 0);
        k.sling.updateMatrixWorld(true);
        k.ropes.forEach((rope, i) => {
            rope.visible = Boolean(ends) && paid > .01;
            const corner = new T.Vector3(i % 2 ? 3.1 : -3.1, 1.75, i < 2 ? 1.9 : -1.9).applyMatrix4(k.roof.matrixWorld);
            if (t < ROPE.free) s.hooks[i] = corner;
            if (!rope.visible) return;
            const from = new T.Vector3(wx(ends[i % 2].x), wy(ends[i % 2].y), 0);
            const line = (s.hooks[i] || corner).clone().sub(from);
            const dir = new T.Vector3(0, line.y, 0).lerp(line, fan).multiplyScalar(paid);
            rope.position.copy(from).addScaledVector(dir, .5);
            rope.scale.set(1, dir.length(), 1);
            rope.quaternion.setFromUnitVectors(up, dir.normalize());
        });
    }

    function poseRoof(t) {
        const k = s.kit;
        const T = s.T;
        const rest = new T.Vector3(HOME.x, HOME.h, 0);
        const load = k.truck.localToWorld(new T.Vector3(DECK[0], DECK[1], 0));
        const air = t >= 12 && t < 20.02;
        const grip = s.grip && s.grip.held ? s.grip : null;
        let hand = null;
        if (air) {
            const size = s.grip ? s.grip.size : 1;
            const u = soft(ramp(t, 14, 18));
            const rope = 3.4 + 5.8 * size;
            const y = mix(wy(214), wy(172), soft(ramp(t, 13, 14))) - (wy(172) - wy(205)) * soft(ramp(t, 18, 19.7));
            hand = grip ? { x: wx(grip.x), y: wy(grip.y), rope, size, a: -grip.angle * Math.PI / 180 } : { x: mix(wx(53), HOME.x, u), y: y + rope, rope, size, a: 0 };
        }
        const seat = t < 12 ? load : rest;
        const turn = t < 12 ? k.truck.rotation.y : HOME.turn * soft(ramp(t, 14, 17.5));
        k.sling.position.set(0, 0, 0);
        k.sling.rotation.set(0, 0, 0);
        k.roof.rotation.set(0, turn, t < 12 ? k.truck.rotation.z : 0, 'YXZ');
        if (hand) {
            const blend = soft(ramp(t, ROPE.hook, 13));
            k.sling.position.set(mix(load.x, hand.x, blend), mix(load.y + hand.rope, hand.y, blend), 0);
            k.sling.rotation.z = hand.a * blend;
            k.roof.position.set(0, -hand.rope, 0);
            s.drop = { x: k.sling.position.x + Math.sin(k.sling.rotation.z) * hand.rope, y: k.sling.position.y - Math.cos(k.sling.rotation.z) * hand.rope };
        } else if (t >= 20 && s.drop && t < 20.5) {
            const u = ramp(t, 20, 20.5);
            k.roof.position.set(mix(s.drop.x, rest.x, soft(u)), mix(s.drop.y, rest.y, u * u), 0);
        } else {
            k.roof.position.copy(seat);
        }
        poseRopes(t);
        const beat = ramp(t, 20.5, 22.4);
        const press = beat > 0 && beat < 1 ? Math.sin(beat * Math.PI * 4) * Math.pow(1 - beat, 2) * .2 : 0;
        k.sling.visible = t > 6.8;
        k.lid.scale.set(1 + press * .4, 1 - press, 1 + press * .4);
        k.home.wreck.visible = t < 20.3;
        k.home.wreck.scale.y = t < 19.4 ? 1 : mix(1, .72, ramp(t, 19.4, 20.2));
    }

    function reachOut(bot, front, spread) {
        bot.arms.forEach((arm, i) => arm.rotation.set(front, 0, (i ? 1 : -1) * spread));
    }

    function cheer(bot, lag, amount) {
        const leap = Math.sin((s.clock + lag) * 3.7);
        bot.inner.position.y = Math.abs(leap) * .75 * amount;
        bot.arms.forEach((arm, i) => arm.rotation.set(mix(arm.rotation.x, -.15, amount), 0, (i ? 1 : -1) * mix(Math.abs(arm.rotation.z), 1.5 + leap * leap * 1.2, amount)));
    }

    function mood(bot, happy, flying) {
        bot.grin.visible = happy;
        bot.line.visible = !happy;
        bot.jets.visible = flying;
        if (flying) bot.jets.scale.y = .8 + Math.sin(s.clock * 50) * .2;
    }

    function poseCrew(t) {
        const k = s.kit;
        const joy = soft(ramp(t, 22.8, 23.4));
        const door = k.truck.localToWorld(new s.T.Vector3(4, 2.4, 2.4));
        CREW.forEach(([x, z], i) => {
            const bot = k.crew[i];
            const u = ramp(t, 11 + i * .9, 12.7 + i * .9);
            const e = soft(u);
            const round = clamp(t - 14 - i, 0, 5.999);
            const turn = round % 2;
            const busy = t >= 13.6 + i && t < 20.6;
            const yaw = !busy ? 0 : turn < .5 ? -1.15 : turn < 1 ? mix(-1.15, 1.15, soft((turn - .5) * 2)) : turn < 1.5 ? 1.15 : mix(1.15, -1.15, soft((turn - 1.5) * 2));
            const lead = soft(ramp(t, 13.2 + i, 13.9 + i)) * (1 - soft(ramp(t, 20.6, 21.2)));
            bot.visible = u > 0;
            bot.position.set(mix(door.x, x, e), mix(door.y, 0, e) + Math.sin(u * Math.PI) * 2.6, mix(door.z, z, e));
            bot.scale.setScalar(mix(.35, 1, out(u)));
            bot.rotation.y = busy ? yaw : mix(1.2, .1, e) * (1 - joy);
            bot.inner.position.y = u === 1 ? Math.abs(Math.sin(turn * Math.PI)) * .12 * lead : 0;
            reachOut(bot, -1.35 * lead, mix(.22 + Math.pow(Math.sin(u * Math.PI), 2) * 1.35, -.06, lead));
            if (joy) cheer(bot, i * .2, joy);
            mood(bot, lead > .3 || joy > .3 || u < 1, false);
        });
        poseRoofer(t, joy);
    }

    function poseRoofer(t, joy) {
        const k = s.kit;
        const bot = k.crew[2];
        const u = ramp(t, 8.8, 11.4);
        const e = out(u);
        const walk = mix(1.7, mix(-1.7, 0, soft(ramp(t, 17.6, 18.4))), soft(ramp(t, 14.6, 15.4)));
        const step = [[14.6, 15.4], [17.6, 18.4]].reduce((sum, [a, b]) => sum + Math.sin(ramp(t, a, b) * Math.PI) * 1.1, 0);
        const seat = k.next.localToWorld(new s.T.Vector3(walk, k.next.top, 0));
        bot.visible = u > 0;
        bot.position.set(mix(33, seat.x, e), mix(25, seat.y, soft(u)) + step, mix(6, seat.z, e));
        bot.rotation.set(0, mix(-.9, .12, e), (1 - e) * .3);
        const work = ramp(t, 11.6, 12) * (1 - ramp(t, 20.6, 21));
        const swing = Math.pow(Math.abs(Math.sin(s.clock * 6.2)), .7);
        bot.inner.position.y = 0;
        bot.inner.rotation.x = .16 * work;
        bot.arms[0].rotation.set(-.5 * work, 0, mix(-.9, -.35, e));
        bot.arms[1].rotation.set(mix(-.3, -.75 - swing * 1.15, work), 0, mix(.9, .12, e));
        if (joy) cheer(bot, .45, joy);
        bot.hammer.quaternion.identity();
        if (joy) bot.hammer.quaternion.slerp(s.kit.upright.setFromEuler(bot.arms[1].rotation).invert().multiply(s.kit.raised), joy);
        mood(bot, work > 0 || joy > .3 || u < 1, u > 0 && u < 1);
        k.next.patches.forEach((patch, i) => {
            const at = [14, 17, 20][i];
            const grow = ramp(t, at, at + .8);
            patch.visible = grow > 0;
            patch.scale.setScalar(Math.max(.01, back(grow)));
        });
    }

    function poseCrates(t) {
        const k = s.kit;
        const T = s.T;
        const pile = [[-.95, 0, .4], [.95, 0, .6], [.05, 1.62, .5]];
        k.crates.forEach((item, i) => {
            const at = t - 14 - i * 2;
            const deck = k.truck.localToWorld(new T.Vector3(-4.05 + i * 2.5, 2.4, .6));
            const held = n => {
                const bot = k.crew[n];
                const yaw = bot.rotation.y;
                return new T.Vector3(bot.position.x + Math.sin(yaw) * 2.05, 1.35 + bot.inner.position.y, bot.position.z + Math.cos(yaw) * 2.05);
            };
            const stack = new T.Vector3(...pile[i]);
            const legs = [[deck, () => held(0), 2.6], [() => held(0), () => held(1), .9], [() => held(1), stack, 1.5]];
            const read = v => (typeof v === 'function' ? v() : v);
            item.visible = t > 6.8;
            item.rotation.set(0, 0, 0);
            if (at < 0) {
                item.position.copy(deck);
                item.quaternion.copy(k.truck.quaternion);
                return;
            }
            const leg = Math.min(2, Math.floor(at));
            const [from, to, lift] = legs[leg];
            const u = leg === 2 && at >= 3 ? 1 : ramp(at - leg, 0, .5);
            const e = soft(u);
            item.position.copy(read(from)).lerp(read(to), e);
            item.position.y += Math.sin(u * Math.PI) * lift;
            if (leg === 0 && u < 1) item.position.z += Math.sin(u * Math.PI) * 2.2;
            const yaw = leg === 0 ? k.crew[0].rotation.y : leg === 1 ? k.crew[1].rotation.y : 0;
            item.rotation.y = leg === 2 ? mix(k.crew[1].rotation.y, [.14, -.1, .3][i], e) : yaw * e;
        });
    }

    function poseKin(t) {
        const k = s.kit;
        const T = s.T;
        const open = soft(ramp(t, 21.5, 22.5));
        k.home.entry.hinge.rotation.y = open * 1.62;
        k.home.room.visible = t > 21;
        [[14.6, 4.4, .2], [5.2, 5.4, 0], [3, 5.2, .5]].forEach(([x, z, lag], i) => {
            const item = k.kin[i];
            const start = 22.6 + i * .8;
            const u = ramp(t, start, start + 2.8);
            const route = [[GATE.x + .08, -1.1], [GATE.x + .08, .6], [GATE.x + .08, 4.8]].map(([px, pz]) => k.home.localToWorld(new T.Vector3(px, 0, pz))).concat(new T.Vector3(x, 0, z));
            const leg = u < .2 ? 0 : u < .56 ? 1 : 2;
            const part = [ramp(u, 0, .2), ramp(u, .2, .56), out(ramp(u, .56, 1))][leg];
            const [from, to] = [route[leg], route[leg + 1]];
            const arrive = ramp(t, start + 2.5, start + 3);
            const turn = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
            const face = leg ? mix(turn(route[1], route[2]), turn(route[2], route[3]), leg === 2 ? soft(ramp(part, 0, .3)) : 0) : turn(from, to);
            item.visible = u > 0;
            item.position.copy(from).lerp(to, part);
            item.rotation.y = face * (1 - soft(arrive));
            const stride = Math.sin(t * 9 + i) * (1 - arrive);
            const beat = (s.clock + lag) * 2.9;
            item.inner.position.y = mix(Math.abs(stride) * .06, Math.abs(Math.sin(beat)) * .5, arrive);
            item.legs.forEach((limb, n) => { limb.rotation.x = stride * (n ? .55 : -.55); });
            item.arms.forEach((arm, n) => {
                const side = n ? 1 : -1;
                const wave = Math.sin((s.clock + lag) * 8 + n) * .22;
                arm.rotation.set(mix(stride * (n ? -.6 : .6), -2.75 + wave, arrive), 0, side * mix(.04, .26, arrive));
            });
        });
    }

    function poseSky(t) {
        const k = s.kit;
        const T = s.T;
        const storm = 1 - soft(ramp(t, 7, 10.5));
        const warm = soft(ramp(t, 21, 24.5));
        k.clouds.forEach((item, i) => {
            const lag = i * .35;
            const drift = Math.pow(ramp(t, 7 + lag, 13), 1.6);
            item.visible = t < 13;
            item.position.x = [0, 17.6, 8.6][i] + drift * 9 + Math.sin(s.clock * .7 + i * 2) * .25;
            item.puffs.forEach((puff, n) => {
                const fade = soft(ramp(t, 8.2 + lag + n * .3, 10.6 + lag + n * .3));
                const breath = 1 + Math.sin(s.clock * 2.1 + n * 1.7 + i) * .035;
                const size = Math.max(.001, puff.size * breath * (1 - fade));
                puff.visible = fade < .94;
                puff.scale.set(size, size * .84, size);
            });
        });
        const rise = ramp(t, 20.9, 24.8);
        const far = (DIST + 46) / DIST;
        const sx = wx(SUN[0]) * far;
        const sy = EYE + (wy(SUN[1]) - EYE) * far;
        k.sun.visible = rise > 0;
        k.sun.position.set(sx, mix(sy - 17, sy, rise < 1 ? back(rise) : 1), -46);
        const fill = mix(mix(.64, .66, storm), .68, warm);
        const key = mix(mix(.36, .22, storm), .42, warm);
        k.fill.intensity = fill * Math.PI;
        k.key.intensity = key * Math.PI;
        k.fill.color.set('#ffffff').lerp(new T.Color('#e9edf2'), storm).lerp(new T.Color('#fff9ee'), warm);
        k.land.color.setScalar(1 / (fill + key * .76));
        k.key.color.set('#ffffff').lerp(new T.Color('#fff0d2'), warm);
        k.glass.color.set('#6e6a63').lerp(new T.Color('#ffd98a'), soft(ramp(t, 21, 22.4)));
        return { storm, warm, rise };
    }

    function poseBits(t) {
        const k = s.kit;
        const noise = n => {
            const v = Math.sin(n * 12.9898) * 43758.5453;
            return v - Math.floor(v);
        };
        const hailing = t < 8.2;
        if (hailing) {
            for (let i = 0; i < 46; i++) {
                const x = mix(-5, 24, noise(i + 1));
                const z = mix(-6, 6.5, noise(i + 71));
                const span = .75 + noise(i + 31) * .4;
                const u = (s.clock / span + noise(i + 11)) % 1;
                const over = Math.abs(x - NEXT.x) < 3.8 && Math.abs(z - NEXT.z) < 3.3;
                const floor = over ? NEXT.h + 3.2 * (1 - Math.abs(z - NEXT.z) / 3.4) + .3 : .24;
                const fall = Math.min(1, u / .68);
                const hop = u > .68 ? (u - .68) / .32 : 0;
                const y = hop ? floor + Math.sin(hop * Math.PI) * 1.5 : mix(17, floor, fall * fall * .5 + fall * .5);
                const size = (.75 + noise(i + 51) * .6) * (1 - ramp(t, 7 + noise(i) * .7, 7.4 + noise(i) * .7)) * (hop > .7 ? (1 - hop) / .3 : 1);
                k.hail.set(i, x + hop * (noise(i + 91) - .5) * 2.4, y, z + hop * .8, size);
            }
        }
        k.hail.done(hailing);
        const icy = t < 14;
        if (icy) {
            for (let i = 0; i < 30; i++) {
                const x = mix(-7, 22.5, noise(i + 201));
                const z = mix(3.2, 6.4, noise(i + 241));
                k.ice.set(i, x, .1, z, (.8 + noise(i + 261) * .7) * (1 - soft(ramp(t, 9 + noise(i + 281) * 2, 11.4 + noise(i + 281) * 2))));
            }
        }
        k.ice.done(icy);
        const burst = ramp(t, 20.45, 22.2);
        const dusty = burst > 0 && burst < 1;
        if (dusty) {
            for (let i = 0; i < 10; i++) {
                const a = i / 10 * Math.PI * 2 + .3;
                const r = 4.2 + out(burst) * 2.4;
                k.dust.set(i, HOME.x + Math.cos(a) * r, HOME.h + .2 + burst * 1.1, Math.sin(a) * r * .8, Math.sin(Math.min(1, burst * 1.15) * Math.PI) * (.8 + noise(i) * .6));
            }
        }
        k.dust.done(dusty);
        const spot = s.grip;
        k.blot.visible = !!spot;
        if (spot) {
            const x = wx(spot.x);
            const high = Math.max(0, wy(spot.y));
            const size = clamp(3.4 - high * .06, 1.6, 3.4);
            k.blot.position.set(x, land(x, 0) + .05, 0);
            k.blot.scale.set(size, 1, size * .7);
            k.blot.material.opacity = clamp(1 - high * .035, .3, 1);
        }
    }

    function spot(point) {
        s.camera.updateMatrixWorld();
        point.project(s.camera);
        return [
            (SPAN.left + (point.x + 1) / 2 * (SPAN.right - SPAN.left)) / 480 * s.art.offsetWidth,
            (SPAN.top + (1 - point.y) / 2 * (SPAN.bottom - SPAN.top)) / 300 * s.art.offsetHeight
        ];
    }

    function lift(set) {
        const item = set.front && !s.calm ? set.front() : null;
        s.front.hidden = !item;
        if (!item) return;
        const { camera, canvas, front, renderer } = s;
        camera.layers.set(1);
        renderer.render(set.scene(), camera);
        camera.layers.set(0);
        const at = item.getWorldPosition(new s.T.Vector3()).project(camera);
        const half = Math.ceil(canvas.width / (SPAN.right - SPAN.left) * 42);
        const x = Math.round((at.x + 1) / 2 * canvas.width) - half;
        const y = Math.round((1 - at.y) / 2 * canvas.height) - half;
        const box = canvas.getBoundingClientRect();
        const scale = box.width / canvas.width;
        if (front.width !== half * 2) front.width = front.height = half * 2;
        Object.assign(front.style, { width: `${half * 2 * scale}px`, height: `${half * 2 * scale}px`, transform: `translate(${box.left + x * scale}px, ${box.top + y * scale}px)` });
        const pen = front.getContext('2d');
        pen.clearRect(0, 0, half * 2, half * 2);
        pen.drawImage(canvas, x, y, half * 2, half * 2, 0, 0, half * 2, half * 2);
    }

    function clutch(set, t) {
        const hold = set.grasp && s.touch && !s.calm ? set.grasp(t) : null;
        if (!hold) return;
        const box = s.canvas.getBoundingClientRect();
        const { x, y } = hold.point.project(s.camera);
        s.touch([box.left + (x + 1) / 2 * box.width, box.top + (1 - y) / 2 * box.height], hold.weight);
    }

    function lens() {
        const near = 4;
        const k = near / DIST;
        const left = (wx(SPAN.left) - s.ex) * k;
        const right = (wx(SPAN.right) - s.ex) * k;
        const top = (wy(SPAN.top) - s.ey) * k;
        const bottom = (wy(SPAN.bottom) - s.ey) * k;
        s.camera.position.set(s.ex, s.ey, DIST);
        s.camera.projectionMatrix.makePerspective(left, right, top, bottom, near, 160);
        s.camera.projectionMatrixInverse.copy(s.camera.projectionMatrix).invert();
    }

    function shine(rise) {
        if (!s.light) return;
        const { x, y, z } = s.kit.sun.position;
        const k = DIST / (DIST - z);
        const ax = (s.ex + (x - s.ex) * k) * 10 + 240;
        const ay = 256 - (s.ey + (y - s.ey) * k) * 10;
        s.light.style.transform = `translate(${(ax - 136).toFixed(1)}px, ${(ay - 152).toFixed(1)}px)`;
        s.light.style.opacity = soft(clamp(rise * 1.6, 0, 1)).toFixed(3);
    }

    function fit() {
        const w = s.art.offsetWidth;
        const h = s.art.offsetHeight;
        const key = `${w}|${h}|${s.quality}|${window.devicePixelRatio}`;
        if (key === s.size || !w) return;
        s.size = key;
        s.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * s.quality);
        s.renderer.setSize(w * (SPAN.right - SPAN.left) / 480, h * (SPAN.bottom - SPAN.top) / 300, false);
        s.dirty = true;
    }

    function draw(t) {
        const set = SETS[s.art.dataset.view];
        s.shades.forEach(Sky.shade);
        if (set) {
            lens();
            set.draw(t, s.clock, s.grip);
            lift(set);
            s.renderer.render(set.scene(), s.camera);
            clutch(set, t);
            return;
        }
        driveTruck(t);
        const { rise } = poseSky(t);
        poseRoof(t);
        poseCrew(t);
        poseCrates(t);
        poseKin(t);
        poseBits(t);
        lens();
        shine(rise);
        s.renderer.render(s.scene, s.camera);
    }

    function quit() {
        s.ok = false;
        release();
    }

    function pace(real) {
        if (real > .4) return;
        s.load += real;
        if (++s.ticks < 40) return;
        const slow = s.load / s.ticks > .045;
        s.load = 0;
        s.ticks = 0;
        if (!slow) {
            s.strikes = 0;
            return;
        }
        if (s.quality > .55) s.quality *= .75;
        else if (++s.strikes > 1) quit();
    }

    function stand(t) {
        const { eye, side } = SHOWN[s.art.dataset.view];
        s.ex = side(t);
        s.ey = eye(t);
    }

    function frame(now) {
        if (!s.run) return;
        s.run = requestAnimationFrame(frame);
        if (document.hidden) return;
        const real = clamp((now - s.last) / 1000 || .016, .001, 1);
        s.last = now;
        fit();
        if (s.calm) {
            const { lang } = document.documentElement;
            if (!s.dirty && s.lang === lang) return;
            s.dirty = false;
            s.lang = lang;
            stand(s.phase);
            draw(s.phase);
            return;
        }
        const dt = Math.min(real, .05);
        const { ms, eye, side } = SHOWN[s.art.dataset.view];
        const t = s.phase + Math.min(1, (now - s.stamp) / ms);
        s.clock += dt;
        s.ex += (side(t) + s.mx * 6 + Math.sin(s.clock * .42) * 1.7 - s.ex) * Math.min(1, dt * 2.6);
        s.ey += (eye(t) - s.my * 2.6 + Math.sin(s.clock * .31 + 1) * .6 - s.ey) * Math.min(1, dt * 2.6);
        draw(t);
        pace(real);
    }

    function release() {
        cancelAnimationFrame(s.run);
        s.run = 0;
        if (!s.art) return;
        s.art.classList.remove('is-solid');
        s.canvas.remove();
        s.front.hidden = true;
        if (s.light) s.light.removeAttribute('style');
        s.art = null;
        s.light = null;
    }

    return {
        init(T, idle, pick, done) {
            s.T = T;
            const run = steps => new Promise((resolve, reject) => {
                const next = () => {
                    try {
                        steps.shift()();
                    } catch (error) {
                        reject(error);
                        return;
                    }
                    if (steps.length) idle(next);
                    else resolve(true);
                };
                next();
            });
            try {
                s.canvas = document.createElement('canvas');
                s.canvas.className = 'art__solid';
                s.front = document.createElement('canvas');
                s.front.className = 'front';
                s.front.hidden = true;
                document.body.append(s.front);
                Object.assign(s.canvas.style, {
                    left: `${SPAN.left / 4.8}%`,
                    top: `${SPAN.top / 3}%`,
                    width: `${(SPAN.right - SPAN.left) / 4.8}%`,
                    height: `${(SPAN.bottom - SPAN.top) / 3}%`
                });
                s.renderer = new T.WebGLRenderer({ canvas: s.canvas, alpha: true, antialias: true });
                s.renderer.setClearColor(0x000000, 0);
                s.renderer.shadowMap.enabled = true;
                s.renderer.shadowMap.type = T.PCFSoftShadowMap;
                s.canvas.addEventListener('webglcontextlost', quit);
            } catch (error) {
                return Promise.resolve(false);
            }
            s.ok = true;
            const plans = { help: BUILD };
            Object.entries(SETS).forEach(([view, set]) => { plans[view] = [() => set.start(TOOLS)].concat(set.BUILD); });
            const left = Object.keys(plans);
            const march = () => {
                if (!left.length) return true;
                const [view] = left.splice(left.indexOf(pick(left)), 1);
                return run(plans[view].concat(() => settle(view), () => done(view))).then(march);
            };
            return run([stage]).then(march).catch(error => {
                console.warn(error);
                return false;
            });
        },
        ready(view) { return s.ok && Boolean(s.ready[view]); },
        show(art, at = 1) {
            if (!s.ok || !art || !s.ready[art.dataset.view]) return false;
            if (s.art !== art) {
                release();
                s.art = art;
                s.light = art.querySelector('.hp-sun');
                stand(s.calm ? +art.dataset.phases || 1 : at);
                art.append(s.canvas);
                art.classList.add('is-solid');
            }
            s.size = '';
            s.dirty = true;
            s.last = 0;
            s.ticks = 0;
            s.load = 0;
            if (!s.run) s.run = requestAnimationFrame(frame);
            return true;
        },
        hide() {
            cancelAnimationFrame(s.run);
            s.run = 0;
            s.grip = null;
            if (s.front) s.front.hidden = true;
        },
        release,
        phase(art, value) {
            if (art !== s.art) return;
            s.phase = value;
            s.stamp = performance.now();
            s.dirty = true;
        },
        tow(grip) { s.grip = grip; },
        hands(touch) { s.touch = touch; },
        point(x, y) {
            s.mx = x;
            s.my = y;
        },
        calm(on) { s.calm = on; },
        still(t) {
            cancelAnimationFrame(s.run);
            s.run = 0;
            if (!s.ok || !s.art) return false;
            fit();
            s.clock = t * .5;
            s.phase = t;
            stand(t);
            draw(t);
            return true;
        }
    };
})();
