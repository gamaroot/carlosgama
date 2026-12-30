const Popup = (() => {
    const W = 16.2;
    const D = 15;
    const SPINE = 3.6;
    const PAGE = 1.6;
    const HALF = .9;
    const EYE = 22;
    const CITY = .0335;
    const STATUE = .16;
    const PIVOT = 333.5;
    const CUE = { lid: [4, 7], one: [8.6, 12.4], leaf: [18, 21], two: [23.4, 28], flap: [31, 32.2], rise: [32.6, 35], take: 37 };
    const INK = '#333333';
    const PAPER = '#fffdf6';
    const ORANGE = '#f8a51c';
    const STAIRS = [[2, .95], [2, 1.75], [2, 2.55], [2, 3.35], [3.2, 4.15]];
    const FLAP = { x: -7.4, z: 1.5, w: 5.4, d: 3.7 };

    const s = {
        T: null,
        lib: null,
        scene: null,
        items: [],
        lid: null,
        spine: null,
        leaf: null,
        folds: [],
        flap: null,
        scroll: null
    };

    function grow(points, d) {
        const n = points.length;
        const area = points.reduce((sum, [x, y], i) => {
            const [a, b] = points[(i + 1) % n];
            return sum + x * b - a * y;
        }, 0);
        const way = area > 0 ? 1 : -1;
        const normal = (a, b) => {
            const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
            return [(b[1] - a[1]) / len * way, (a[0] - b[0]) / len * way];
        };
        return points.map((point, i) => {
            const u = normal(points[(i + n - 1) % n], point);
            const v = normal(point, points[(i + 1) % n]);
            const sum = [u[0] + v[0], u[1] + v[1]];
            const k = d / Math.max(.55, (sum[0] * u[0] + sum[1] * u[1]) || 1);
            return [point[0] + sum[0] * k, Math.max(0, point[1] + sum[1] * k)];
        });
    }

    const curve = (points, n = 40) => new s.T.SplineCurve(points.map(([x, y]) => new s.T.Vector2(x, y))).getPoints(n).map(({ x, y }) => [x, y]);

    function card(points, tone, o = {}) {
        const { part, outline } = s.lib;
        const z = o.z || 0;
        return [
            part(outline(grow(points, o.rim || .17), .1).translate(0, 0, z), PAPER, .05, .9),
            part(outline(points, .06).translate(0, 0, z + .07), tone, o.ink === undefined ? .035 : o.ink, .9)
        ];
    }

    const print = (points, tone, z, ink = 0) => s.lib.part(s.lib.outline(points, .03).translate(0, 0, z), tone, ink, .9);

    function sheets(quads) {
        const pos = [];
        quads.forEach(([a, b, c, d]) => pos.push(...a, ...b, ...c, ...a, ...c, ...d));
        const g = new s.T.BufferGeometry();
        g.setAttribute('position', new s.T.BufferAttribute(new Float32Array(pos), 3));
        return g;
    }

    function loft(rings) {
        const quads = [];
        const n = rings[0].length;
        rings.slice(1).forEach((ring, i) => {
            const low = rings[i];
            for (let k = 0; k < n; k++) quads.push([low[k], low[(k + 1) % n], ring[(k + 1) % n], ring[k]]);
        });
        const top = rings[rings.length - 1];
        const crown = [0, 1, 2].map(i => top.reduce((sum, point) => sum + point[i], 0) / n);
        for (let k = 0; k < n; k++) quads.push([top[k], top[(k + 1) % n], crown, crown]);
        return sheets(quads);
    }

    const lathe = (profile, n = 26) => new s.T.LatheGeometry(profile.map(([r, y]) => new s.T.Vector2(Math.max(r, .0001), y)), n);

    function windows(x, y, z, w, h, d, rows, cols, fill = [.62, .56], faces = 'flr') {
        const quads = [];
        const wall = (n, at) => {
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < n; c++) {
                    const u0 = .03 + (c + .5 - fill[0] / 2) / n * .94;
                    const u1 = .03 + (c + .5 + fill[0] / 2) / n * .94;
                    const v0 = y + (r + .5 - fill[1] / 2) / rows * h;
                    const v1 = y + (r + .5 + fill[1] / 2) / rows * h;
                    quads.push([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]);
                }
            }
        };
        const side = Math.max(1, Math.round(cols * d / w));
        const e = .015;
        if (faces.includes('f')) wall(cols, (u, v) => [x + (u - .5) * w, v, z + d / 2 + e]);
        if (faces.includes('r')) wall(side, (u, v) => [x + w / 2 + e, v, z + (.5 - u) * d]);
        if (faces.includes('l')) wall(side, (u, v) => [x - w / 2 - e, v, z + (u - .5) * d]);
        return sheets(quads);
    }

    function tower(w, h, d, tone, glass, rows, cols, o = {}) {
        const { part, cube } = s.lib;
        const x = o.x || 0;
        const y = o.y || 0;
        const z = o.z || 0;
        const parts = [part(cube(w, h, d).translate(x, y + h / 2, z), tone, .055)];
        if (rows) parts.push(part(windows(x, y + h * .03, z, w, h * .94, d, rows, cols, o.fill), glass, 0, .9));
        if (o.fold !== false) {
            [-1, 1].forEach(side => parts.push(part(cube(.05, h * .985, .05).translate(x + side * (w / 2 - .01), y + h / 2, z + d / 2 - .01), o.fold || PAPER, 0)));
        }
        return parts;
    }

    function paint(side, draw) {
        const T = s.T;
        const canvas = document.createElement('canvas');
        canvas.width = 1296;
        canvas.height = 1200;
        const c = canvas.getContext('2d');
        c.fillStyle = PAPER;
        c.fillRect(0, 0, 1296, 1200);
        c.save();
        c.translate(side === 'R' ? 0 : 1296, 600);
        c.scale(80, 80);
        c.lineJoin = c.lineCap = 'round';
        draw(c, side === 'R' ? 1 : -1);
        c.restore();
        const fold = c.createLinearGradient(side === 'R' ? 0 : 1296, 0, side === 'R' ? 150 : 1146, 0);
        fold.addColorStop(0, 'rgba(96, 66, 24, .34)');
        fold.addColorStop(.3, 'rgba(96, 66, 24, .12)');
        fold.addColorStop(1, 'rgba(96, 66, 24, 0)');
        c.fillStyle = fold;
        c.fillRect(0, 0, 1296, 1200);
        c.strokeStyle = INK;
        c.lineWidth = 9;
        c.strokeRect(0, 0, 1296, 1200);
        const map = new T.CanvasTexture(canvas);
        map.colorSpace = T.SRGBColorSpace;
        map.anisotropy = 8;
        return new T.MeshToonMaterial({ map, gradientMap: s.lib.kit().toon.gradientMap });
    }

    function shape(c, points, fill, width) {
        c.beginPath();
        points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
        c.closePath();
        c.fillStyle = fill;
        c.fill();
        if (!width) return;
        c.strokeStyle = INK;
        c.lineWidth = width;
        c.stroke();
    }

    function wire(c, points, tone, width, ends) {
        c.beginPath();
        points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
        c.strokeStyle = tone;
        c.lineWidth = width;
        c.stroke();
        if (!ends) return;
        [points[0], points[points.length - 1]].forEach(([x, y]) => {
            c.beginPath();
            c.arc(x, y, width * 1.35, 0, 7);
            c.fillStyle = PAPER;
            c.fill();
            c.strokeStyle = tone;
            c.lineWidth = width * .8;
            c.stroke();
        });
    }

    function board(c, way) {
        const inset = [[0, -6.9], [way * 15.6, -6.9], [way * 15.6, 6.9], [0, 6.9]];
        shape(c, inset, '#84c79f');
        shape(c, [[0, 5.9], [way * 15.6, 5.9], [way * 15.6, 6.9], [0, 6.9]], '#75b98f');
        const lines = way > 0
            ? [[[.4, 4.6], [1.6, 4.6], [2.6, 5.6], [9.4, 5.6]], [[8.3, 3.2], [9.4, 3.2], [10.4, 4.4], [14.8, 4.4]], [[8.3, 2.4], [14, 2.4], [14.9, 1.4], [14.9, -2]], [[1, 6.3], [10.6, 6.3], [11.4, 5.5], [15, 5.5]], [[.6, .4], [8.8, .4], [9.8, -.8], [12.6, -.8]]]
            : [[[-.4, 4.6], [-1.4, 4.6], [-2.2, 3.6], [-2.6, 3.6]], [[-7.6, 2.6], [-10.6, 2.6], [-11.8, 1.4], [-15, 1.4]], [[-7.6, 3.4], [-11.4, 3.4], [-12.6, 4.6], [-15, 4.6]], [[-7.6, 4.2], [-9.6, 4.2], [-11, 5.6], [-14.6, 5.6]], [[-.6, 6.2], [-6.4, 6.2], [-7.4, 5.4]], [[-.6, .8], [-6, .8], [-7, -.2], [-12.4, -.2]]];
        lines.forEach((points, i) => wire(c, points, i % 3 === 1 ? ORANGE : '#dcf2e2', .15, true));
    }

    function lawn(c, way) {
        const edge = x => -1.5 + Math.sin(x * .55 + .6) * .28;
        const xs = Array.from({ length: 25 }, (unused, i) => way * i / 24 * 15.6);
        shape(c, [[0, -6.9], [way * 15.6, -6.9], [way * 15.6, 6.9], [0, 6.9]], '#cfe6b6');
        shape(c, [[0, -6.9], [way * 15.6, -6.9], [way * 15.6, -3.4], [0, -3.4]], '#eadfc8');
        shape(c, [[0, -4], [way * 15.6, -4]].concat(xs.slice().reverse().map(x => [x, edge(x)])), '#9fd3ea');
        wire(c, xs.map(x => [x, edge(x)]), '#fffdf6', .16);
        wire(c, [[0, -4], [way * 15.6, -4]], '#c9b893', .1);
        for (let i = 0; i < 9; i++) wire(c, [[way * (1 + i * 1.65), -2.7 + i % 3 * .4], [way * (1.9 + i * 1.65), -2.7 + i % 3 * .4]], '#d6eef7', .1);
        for (let i = 0; i < 16; i++) wire(c, [[way * (1 + i * .93), 5.9 + (i * 7 % 5) * .16], [way * (1 + i * .93) + .12, 5.6 + (i * 7 % 5) * .16]], '#a6c98a', .1);
        if (way > 0) return;
        const { x, z, w, d } = FLAP;
        shape(c, [[x - w / 2, z], [x + w / 2, z], [x + w / 2, z + d], [x - w / 2, z + d]], '#ffe9b4', .07);
        shape(c, [[x - 2.3, z + .9], [x + 2.3, z + .9], [x + 2.3, z + 1.2], [x - 2.3, z + 1.2]], '#8a6a3a');
        [2, 2.5, 3].forEach((line, i) => wire(c, [[x - 2.1, z + line], [x + 1.9 - i * .7, z + line]], '#e3bd6d', .1));
    }

    function crest(c) {
        shape(c, [[0, -7.5], [16.2, -7.5], [16.2, 7.5], [0, 7.5]], '#e08a2c');
        shape(c, [[0, -7.5], [1.3, -7.5], [1.3, 7.5], [0, 7.5]], '#c9741d');
        [[2, .16], [2.45, .08]].forEach(([inset, width]) => {
            c.strokeStyle = '#ffe3a8';
            c.lineWidth = width;
            c.strokeRect(inset, inset - 8.8, 16.9 - inset * 2 + .6, 17.6 - inset * 2);
        });
        c.save();
        c.translate(8.75, -.3);
        shape(c, [[-1.9, .3], [1.9, .3], [1.9, 2], [1.2, 2.5], [0, 2.7], [-1.2, 2.5], [-1.9, 2]], '#ffe3a8');
        shape(c, [[0, -2.3], [4.1, -.4], [0, 1.5], [-4.1, -.4]], '#fff3d2');
        wire(c, [[0, -.4], [3.4, .4], [3.4, 2.2]], '#ffe3a8', .2);
        c.beginPath();
        c.arc(3.4, 2.5, .34, 0, 7);
        c.fillStyle = '#ffe3a8';
        c.fill();
        c.restore();
    }

    function strip(side, columns) {
        const T = s.T;
        const g = new T.BufferGeometry();
        const uv = [];
        const index = [];
        for (let i = 0; i <= columns; i++) {
            const u = side === 'R' ? i / columns : 1 - i / columns;
            uv.push(u, 1, u, 0);
            if (i === columns) break;
            const [a, d, b, c] = [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 3];
            index.push(...(side === 'R' ? [a, d, c, a, c, b] : [a, c, d, a, b, c]));
        }
        g.setAttribute('position', new T.BufferAttribute(new Float32Array((columns + 1) * 6), 3));
        g.setAttribute('normal', new T.BufferAttribute(new Float32Array((columns + 1) * 6), 3));
        g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
        g.setIndex(index);
        g.side = side;
        g.columns = columns;
        return g;
    }

    function trace(side, angle, bow, x) {
        const far = Math.abs(x);
        const start = angle - bow;
        const k = 2 * bow / W;
        const lean = start + k * far;
        const px = k > 1e-5 ? (Math.sin(lean) - Math.sin(start)) / k : far * Math.cos(angle);
        const py = k > 1e-5 ? (Math.cos(start) - Math.cos(lean)) / k : far * Math.sin(angle);
        const way = side === 'R' ? 1 : -1;
        const ax = way * Math.cos(lean);
        const ay = way * Math.sin(lean);
        return { x: SPINE + px, y: PAGE + py, ax, ay };
    }

    function bend(g, angle, bow, gap) {
        const pos = g.attributes.position;
        const nor = g.attributes.normal;
        for (let i = 0; i <= g.columns; i++) {
            const at = trace(g.side, angle, bow, i / g.columns * W);
            [-1, 1].forEach((end, k) => {
                pos.setXYZ(i * 2 + k, at.x - at.ay * gap, at.y + at.ax * gap, end * D / 2);
                nor.setXYZ(i * 2 + k, -at.ay, at.ax, 0);
            });
        }
        pos.needsUpdate = true;
        nor.needsUpdate = true;
        g.computeBoundingSphere();
    }

    function sheet(side, material, angle) {
        const mesh = new s.T.Mesh(strip(side, 20), material);
        mesh.receiveShadow = true;
        bend(mesh.geometry, angle, 0, .01);
        s.scene.add(mesh);
        return mesh;
    }

    function add(spread, page, x, z, o, body) {
        const { solid } = s.lib;
        const group = Array.isArray(body) ? solid(body) : body;
        group.matrixAutoUpdate = false;
        s.scene.add(group);
        const item = { spread, page, x, z, dir: 1, h: 4, q: 1.3, lag: 0, slide: 0, group, ...o };
        s.items.push(item);
        return group;
    }

    function binding() {
        const T = s.T;
        const { part, solid, cube } = s.lib;
        const block = way => solid([
            part(cube(W + .4, .26, D + .7).translate(way * (W + .4) / 2, .13 - HALF, 0), '#e08a2c', .07),
            part(cube(W - .05, .6, D - .08).translate(way * W / 2, -.32, 0), '#f5ead1', .05),
            part(cube(W - .01, .035, D - .03).translate(way * W / 2, -.18, 0), '#d8c49a', 0),
            part(cube(W - .01, .035, D - .03).translate(way * W / 2, -.33, 0), '#d8c49a', 0),
            part(cube(W - .01, .035, D - .03).translate(way * W / 2, -.48, 0), '#d8c49a', 0)
        ]);
        const base = block(1);
        base.position.set(SPINE, PAGE, 0);
        const lid = block(-1);
        const front = new T.Mesh(sheets([[[0, 0, -D / 2 - .35], [0, 0, D / 2 + .35], [-W - .4, 0, D / 2 + .35], [-W - .4, 0, -D / 2 - .35]]]), paint('R', crest));
        front.geometry.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1]), 2));
        front.geometry.computeVertexNormals();
        front.position.y = -HALF - .012;
        lid.add(front);
        lid.matrixAutoUpdate = false;
        const back = solid([part(new T.CylinderGeometry(HALF, HALF, D + .7, 18, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2), '#c9741d', .07)]);
        back.position.set(SPINE, PAGE, 0);
        s.scene.add(base, lid, back);
        s.lid = lid;
        s.spine = back;
    }

    function pages() {
        s.leaf = {
            left: sheet('L', paint('L', board), Math.PI),
            front: sheet('R', paint('R', board), 0),
            back: sheet('L', paint('L', lawn), 0),
            right: sheet('R', paint('R', lawn), 0)
        };
    }

    function panorama(z, beta, spread, right, left, o = {}) {
        const { solid } = s.lib;
        const wings = [solid(right), solid(left)];
        wings.forEach(wing => {
            wing.matrixAutoUpdate = false;
            s.scene.add(wing);
        });
        s.folds.push({ spread, z, beta: beta * Math.PI / 180, wings, ...o });
    }

    function bay() {
        const { soft, ramp } = s.lib;
        const top = (from, to, n, at) => Array.from({ length: n + 1 }, (unused, i) => {
            const x = from + (to - from) * i / n;
            return [x, at(x)];
        });
        const wing = way => {
            const span = 14.4;
            const shore = way > 0 ? span : 9.2;
            const slope = x => (way > 0 ? 1 : 1 - soft(ramp(-x, 9.6, span)));
            const hills = x => (3 + Math.sin(x * .46 + 1.1) * .95 + Math.sin(x * .95 + .4) * .4) * slope(x);
            const sea = x => 1.75 + Math.sin(x * 2.1) * .16;
            const low = x => .95 + Math.sin(x * 1.7 + 1) * .13;
            const face = (f, end) => [[0, 0], [way * end, 0]].concat(top(way * end, 0, 60, f));
            return card(face(hills, span), '#c4e2b4', { z: -.22 }).concat(card(face(sea, shore), '#9fd0e6', { z: 0 }), [print(face(low, shore), '#7fbddb', .13, .02)],
                [2.2, 5.6, 9.4, 12.6].filter(x => x < shore).map((x, i) => print([[way * x, .42 + i % 2 * .16], [way * (x + 1.3), .42 + i % 2 * .16], [way * (x + 1.3), .52 + i % 2 * .16], [way * x, .52 + i % 2 * .16]], '#dff1f8', .16)));
        };
        panorama(-4.7, 98.5, 1, wing(1), wing(-1));
    }

    function redeemer() {
        const { part, cube, outline, between, rod, ball } = s.lib;
        const k = STATUE;
        const stone = '#efe8da';
        const ring = (y, rx, rz, n = 28, pleat = 0) => Array.from({ length: n }, (unused, i) => {
            const a = i / n * Math.PI * 2;
            const r = pleat && i % 2 ? 1 - pleat : 1;
            return [Math.sin(a) * rx * r, y, Math.cos(a) * rz * r];
        });
        const cape = [[1.3, 34.1], [2.6, 33.6], [11, 32.5], [11, 31.3], [8.7, 28.4], [3.3, 27.8]];
        const fold = (a, b, r = .16) => part(between(a, b, r).scale(k, k, k), '#c6bba6', 0);
        const parts = [
            part(rod(4.75, 4.5, 7.2, 8).rotateY(Math.PI / 8).translate(0, 3.6, 0).scale(k, k, k), '#6d6157', .045),
            part(rod(5, 5, .7, 8).rotateY(Math.PI / 8).translate(0, 7.5, 0).scale(k, k, k), '#8a7c6f', .035),
            part(loft([ring(7.8, 2.95, 2.2, 32, .1), ring(12, 2.75, 2.05, 32, .09), ring(19.6, 2.7, 2.05, 32, .08)]).scale(k, k, k), stone, .045, .75),
            part(loft([ring(17.4, 3.3, 2.4), ring(19, 3.5, 2.55), ring(27.5, 3.45, 2.5), ring(31, 3.3, 2.35), ring(33, 2.7, 1.95), ring(33.9, 1.5, 1.2), ring(35, 1.05, .9)]).scale(k, k, k), stone, .045, .5),
            part(outline(cape.concat(cape.slice().reverse().map(([x, y]) => [-x, y])), 2.1).scale(k, k, k), stone, .045),
            part(cube(1.85, 18.2, 1.3).translate(-2.5, 22.7, 1.9).scale(k, k, k), '#f6f1e6', .022),
            part(ball(1, 14).scale(1.36, 1.95, 1.5).rotateX(.12).translate(0, 36.05, .4).scale(k, k, k), stone, .045),
            part(ball(1, 14).scale(1.62, 1.8, 1.35).translate(0, 35.6, -.35).scale(k, k, k), '#ddd3c0', .04),
            part(ball(1, 10).scale(1.65, .45, .8).translate(12.4, 31.95, 0).scale(k, k, k), stone, .035),
            part(ball(1, 10).scale(1.65, .45, .8).translate(-12.4, 31.95, 0).scale(k, k, k), stone, .035),
            fold([2.9, 31.2, 1.9], [-1.6, 21.5, 2.75], .24),
            fold([3.2, 28.6, 1.7], [-.6, 20, 2.75]),
            fold([1.5, 33, 1.75], [0, 30.6, 2.5]),
            fold([-1.5, 33, 1.75], [0, 30.6, 2.5]),
            fold([5, 32.6, 1.12], [4.3, 28.4, 1.12]),
            fold([7.4, 32.4, 1.12], [6.9, 28.6, 1.12]),
            fold([-5, 32.6, 1.12], [-4.3, 28.4, 1.12]),
            fold([-7.4, 32.4, 1.12], [-6.9, 28.6, 1.12])
        ];
        return parts;
    }

    function hill(points, tones, step) {
        const shape = curve(points, 46);
        const floor = shape.map(([x, y]) => [x, Math.max(0, y)]);
        return tones.flatMap((tone, i) => {
            const k = 1 - i * step;
            return card(floor.map(([x, y]) => [x * (k * .92 + .08) + i * .12, y * k]), tone, { z: (i - 1) * .75 });
        });
    }

    function corcovado() {
        const { part } = s.lib;
        const top = 6.4;
        const body = hill([[-4.9, 0], [-4.1, .9], [-3, 2.4], [-2, 4.3], [-1.2, 5.7], [-.8, top], [.8, top], [1.15, 5.6], [1.9, 4.1], [2.9, 2.4], [4, .9], [4.9, 0]], ['#a9d6a6', '#8cc695', '#74b585'], .2);
        const figure = redeemer();
        figure.forEach(item => item.g.translate(0, top, -.75));
        const deck = part(s.lib.rod(1, 1.1, .22, 10).translate(0, top + .02, -.75), '#ddd0b6', .04);
        add(1, 'L', -9.2, -4.9, { h: 12.6, q: 1.5, lag: .1 }, body.concat(deck, figure));
    }

    function sugarloaf() {
        const T = s.T;
        const { part, between, solid, brick, cube } = s.lib;
        const loaf = hill([[-3.2, 0], [-2.95, 2.4], [-2.4, 5.2], [-1.5, 7.6], [-.45, 9.1], [.5, 9.5], [1.45, 8.9], [2.3, 7.1], [2.95, 4.5], [3.35, 1.9], [3.5, 0]], ['#b4d9ae', '#94caa0', '#7dbb8e'], .17);
        loaf.forEach(item => item.g.translate(3.4, 0, 0));
        const urca = hill([[-2.5, 0], [-1.9, 1.5], [-1, 2.6], [0, 3], [1.1, 2.7], [2, 1.5], [2.6, 0]], ['#94caa0', '#7dbb8e'], .2);
        urca.forEach(item => item.g.translate(-3, 0, .2));
        const line = [[-3, 3.25, -.55], [3.3, 9.6, -.75]];
        const house = [part(cube(.8, .45, .6).translate(line[0][0], 3.2, -.55), '#fff3dc', .04), part(cube(.8, .4, .6).translate(3.8, 9.6, -.75), '#fff3dc', .04)];
        const group = solid(loaf.concat(urca, house, [part(between(...line, .035), INK, 0)]));
        const cabin = new T.Group();
        cabin.add(solid([
            part(brick(.95, .56, .6, .18, .05).translate(0, -.62, 0), '#d95f4b', .05),
            part(cube(.66, .2, .64).translate(0, -.56, 0), '#fff3dc', 0),
            part(between([0, -.34, 0], [0, .02, 0], .04), INK, 0)
        ]));
        group.add(cabin);
        group.cabin = cabin;
        group.line = line;
        s.cable = add(1, 'R', 8.7, -4.8, { h: 10, q: 1.6, lag: .22 }, group);
    }

    function sun() {
        const { part, rod, cube, solid } = s.lib;
        const group = new s.T.Group();
        const disc = solid([
            part(rod(2.75, 2.75, .12, 48).rotateX(Math.PI / 2), PAPER, .055),
            part(rod(2.5, 2.5, .1, 48).rotateX(Math.PI / 2).translate(0, 0, .08), '#ffc24d', .04),
            part(cube(.5, 2.4, .06).translate(0, -3.2, -.1), PAPER, .04)
        ]);
        group.add(disc);
        group.disc = disc;
        s.sun = add(1, 'M', -.2, -7, { h: 8.8, q: 1.2 }, group);
    }

    function computer() {
        const T = s.T;
        const { part, brick, cube, solid, join, kit } = s.lib;
        const body = [
            part(brick(6.5, 4.3, .8, .34, .08).translate(0, 3.35, 0), PAPER, .07),
            part(brick(5.8, 3.35, .12, .16, .02).translate(0, 3.55, .4), '#35322e', .02),
            part(cube(1.5, 1.1, .3).translate(0, .8, -.1), '#e0d8c8', .06),
            part(brick(3.2, .26, 1.7, .1, .04).translate(0, .15, .1), '#efe8da', .06),
            part(s.lib.ball(.1, 8).translate(0, 1.55, .44), '#7dc098', 0)
        ];
        const group = solid(body);
        const rows = [[[-2.5, 1.1, ORANGE]], [[-2.1, 2.2, PAPER], [.3, 1.1, '#8fc3e8']], [[-1.7, 1.8, '#7dc098'], [.3, .9, '#e07a66']], [[-1.7, 2.5, PAPER]], [[-2.5, .9, ORANGE]]];
        group.code = rows.flatMap((row, i) => row.map(([x, w, tone]) => {
            const bar = new T.Mesh(join([part(cube(w, .19, .04).translate(w / 2, 0, 0), tone, 0)]).body, kit().pale);
            bar.position.set(x, 4.72 - i * .56, .5);
            group.add(bar);
            return bar;
        }));
        s.desk = add(1, 'R', 4.7, 1.2, { h: 5.6, dir: -1, q: 1.1, lag: .3 }, group);
        const keys = [part(brick(5.2, .3, 1.7, .16, .05), PAPER, .06)];
        for (let r = 0; r < 3; r++) for (let c = 0; c < 11; c++) keys.push(part(cube(.32, .06, .32).translate((c - 5) * .43, .17, (r - 1) * .46), '#d9cfbb', 0));
        keys.forEach(item => item.g.translate(0, .17, 0));
        add(1, 'R', 4.7, 4.6, { h: .5, dir: -1, q: 1 }, keys);
    }

    function hardware() {
        const { part, brick, cube, rod } = s.lib;
        const chip = [
            part(brick(4.4, .62, 3.2, .1, .05).translate(0, .62, 0), '#3f3b37', .06),
            part(cube(2.1, .08, 1.6).translate(0, .96, 0), ORANGE, .03),
            part(cube(1.5, .04, 1.05).translate(0, 1.02, 0), '#ffd27a', 0)
        ];
        for (let i = 0; i < 8; i++) {
            const x = (i - 3.5) * .5;
            [1, -1].forEach(side => chip.push(part(cube(.2, .52, .34).translate(x, .3, side * 1.72), '#d9d2c4', .025)));
        }
        add(1, 'L', -5, 3.5, { h: 1.1, dir: -1, q: 1, lag: .12 }, chip);
        const memory = [];
        [[0, 0], [1.1, 1.5]].forEach(([x, z]) => {
            memory.push(part(cube(4.3, 1.75, .2).translate(x, .98, z), '#5fae7f', .055));
            memory.push(part(cube(4.1, .3, .24).translate(x, .22, z), '#f2c25e', .02));
            [-1.5, -.5, .5, 1.5].forEach(at => memory.push(part(cube(.66, .8, .14).translate(x + at, 1.18, z + .13), '#35322e', .02)));
        });
        add(1, 'R', 11.6, 2.4, { h: 2, dir: -1, q: 1.1, lag: .18 }, memory);
        [[-10.2, 5.6, '#8fb7e0'], [-1.5, 5.9, ORANGE], [9.3, 5.5, '#8fb7e0'], [14.6, 6, ORANGE]].forEach(([x, z, tone], i) => {
            add(1, x > 0 ? 'R' : 'L', x, z, { h: 1.3, dir: -1, q: 1, lag: .1 + i * .06 }, [part(rod(.4, .4, 1.15, 16).translate(0, .6, 0), tone, .05), part(rod(.4, .4, .1, 16).translate(0, 1.2, 0), '#efe8da', .03)]);
        });
    }

    function palms() {
        const { part, outline, place } = s.lib;
        const frond = curve([[0, .12], [.8, .62], [1.8, .6], [2.6, .02], [3, -.75], [2.4, -.32], [1.6, -.04], [.7, -.05], [0, -.12]], 34);
        const grow2 = (size, turn) => {
            const parts = [part(place(outline(curve([[-.26, 0], [-.2, 1.6], [.05, 3.2], [.42, 4.5], [.7, 4.45], [.42, 3.1], [.2, 1.6], [.26, 0]], 30), .2), 0, 0, 0), '#c08a55', .05)];
            [[0, 1, 0], [.62, 1, .05], [1.2, .85, -.05], [0, -1, .05], [.62, -1, 0], [1.2, -.85, .1]].forEach(([tilt, way, z], i) => {
                const g = outline(frond, .1).rotateZ(tilt).scale(Math.sign(way), 1, 1).scale(Math.abs(way), Math.abs(way), 1);
                if (way < 0) {
                    const p = g.index ? g.toNonIndexed() : g;
                    const a = p.attributes.position.array;
                    for (let n = 0; n < a.length; n += 9) for (let k = 3; k < 6; k++) [a[n + k], a[n + k + 3]] = [a[n + k + 3], a[n + k]];
                    parts.push(part(p.translate(.55, 4.5, z), i % 2 ? '#4f9d70' : '#62b283', .05));
                    return;
                }
                parts.push(part(g.translate(.55, 4.5, z), i % 2 ? '#4f9d70' : '#62b283', .05));
            });
            [.5, 2.4, 3.9].forEach((yaw, i) => parts.push(part(outline(frond, .1).rotateZ(.35).rotateY(yaw).translate(.55, 4.5, 0), i % 2 ? '#62b283' : '#4f9d70', .05)));
            parts.forEach(item => item.g.scale(size, size, size).rotateY(turn));
            return parts.map(item => part(item.g, item.tone, item.edge));
        };
        add(1, 'L', -14, 1.6, { h: 7, dir: -1, q: 1.4, lag: .26 }, grow2(1.02, .1));
        add(1, 'R', 14.6, -.6, { h: 6, q: 1.4, lag: .3 }, grow2(.9, -.2));
    }

    function sailboat() {
        const { part, outline, cube } = s.lib;
        const parts = card([[-1.25, .75], [1.35, .75], [.95, .12], [-.85, .12]], '#d95f4b').concat([
            part(cube(.1, 2.7, .1).translate(0, 2, 0), '#8a6a45', .035),
            part(outline([[.12, .98], [1.35, .98], [.12, 3.2]], .08), PAPER, .05),
            part(outline([[-.12, .98], [-.95, .98], [-.12, 2.8]], .08), ORANGE, .05)
        ]);
        add(1, 'L', -4.6, -1.3, { h: 3.4, q: 1.3, lag: .2, slide: 2.9 }, parts);
    }

    function needle() {
        const { part, cube, solid } = s.lib;
        const m = points => points.map(([r, y]) => [r * CITY, y * CITY]);
        const ring = (y, reach, half, core) => [0, 1, 2].flatMap(i => {
            const a = i * Math.PI * 2 / 3;
            const at = (along, across) => [(Math.sin(a) * along + Math.cos(a) * across) * CITY, y * CITY, (Math.cos(a) * along - Math.sin(a) * across) * CITY];
            const b = a + Math.PI / 3;
            return [at(core, -half), at(reach, -half), at(reach, half), at(core, half), [Math.sin(b) * core * 1.05 * CITY, y * CITY, Math.cos(b) * core * 1.05 * CITY]];
        });
        const legs = loft([[0, 31.5, 4.6], [8, 28.6, 4.2], [20, 26.2, 3.9], [40, 24, 3.6], [70, 22, 3.3], [110, 20, 3], [160, 17.8, 2.75], [220, 15.3, 2.5], [280, 12.7, 2.25], [PIVOT, 10.6, 2.05]].map(([y, reach, half]) => ring(y, reach, half, 7.2))).rotateY(.42);
        const lift = [0, 1, 2].map(i => part(cube(2.8 * CITY, 316 * CITY, .9 * CITY).translate(0, 168 * CITY, 7.3 * CITY).rotateY(.42 + Math.PI / 3 + i * Math.PI * 2 / 3), '#8ba3b0', 0));
        add(2, 'L', -2.5, -6.1, { h: 13.4, q: 2, lag: .05, name: 'mast' }, [part(legs, '#ece4d4', .05, .8)].concat(lift, [part(lathe(m([[19, 0], [18, 6], [0, 6]]), 6), '#ddd2bd', .045)]));
        const up = points => m(points.map(([r, y]) => [r, y - PIVOT]));
        const glass = '#5f7887';
        const red = '#d95f4b';
        const head = solid([
            part(lathe(up([[0, 333.2], [13, 333.2], [17.9, 333.2], [19.9, 333.7], [21.35, 335.15], [21.9, 337.1], [21.35, 339.05], [19.9, 340.5], [17, 341.2]]), 30), PAPER, .045),
            part(lathe(up([[17, 341.2], [21.9, 341.6], [22.9, 344.3], [17, 344.4]]), 30), glass, .02),
            part(lathe(up([[17, 344.4], [23.4, 344.4], [23.4, 345.8], [17, 345.9]]), 30), PAPER, .02),
            part(lathe(up([[17, 345.8], [23.7, 345.8], [23.9, 348.4], [17, 348.5]]), 30), glass, .02),
            part(lathe(up([[17, 348.4], [24.2, 348.4], [24.2, 350.2], [17, 350.3]]), 30), red, .02),
            part(lathe(up([[17, 350.2], [23.9, 350.2], [23.9, 353.4], [17, 353.5]]), 30), glass, .02),
            part(lathe(up([[17, 353.4], [23.6, 353.4], [23.2, 356], [17.2, 356], [17.2, 364.5], [16.4, 365.8], [7.4, 366.6], [7.4, 372], [5.7, 373], [5.6, 442], [0, 442]]), 24), '#ece4d4', .045),
            part(lathe(up([[5.6, 441.6], [7.6, 444.2], [8.5, 445.6], [8.5, 447.6], [7.4, 448.6], [4.3, 452], [0, 452]]), 18), PAPER, .04),
            part(lathe(up([[8, 445.4], [8.75, 445.4], [8.75, 447.4], [8, 447.4]]), 18), glass, 0),
            part(lathe(up([[4.25, 451], [4.25, 487], [0, 487]]), 12), PAPER, .035),
            part(lathe(up([[4.3, 487], [3.4, 489.6], [3.2, 503], [0, 503]]), 12), red, .035),
            part(lathe(up([[3.2, 503], [1.95, 505.4], [1.9, 522.5], [0, 522.5]]), 10), PAPER, .035),
            part(lathe(up([[1.9, 522.5], [1.5, 524.4], [1.4, 541], [.9, 541.5], [.5, 553.3], [0, 553.3]]), 10), red, .035)
        ]);
        head.matrixAutoUpdate = false;
        s.scene.add(head);
        s.head = head;
    }

    function stadium() {
        const T = s.T;
        const { part, cube } = s.lib;
        const r = 100 * CITY;
        const parts = [
            part(lathe([[r * 1.03, 0], [r * 1.03, 1.1], [r * .99, 1.18], [0, 1.18]], 40), '#efe4cf', .05, .8),
            part(lathe(Array.from({ length: 13 }, (unused, i) => [r * Math.cos(i / 12 * Math.PI / 2), 1.12 + 1.72 * Math.sin(i / 12 * Math.PI / 2)]), 40), PAPER, .05, .5)
        ];
        [-.52, 0, .52].forEach(at => {
            const half = Math.sqrt(1 - at * at);
            const arc = new T.TorusGeometry(1, .012, 5, 34, Math.PI).scale(r * half, 1.72 * half, 3).translate(0, 1.12, at * r);
            parts.push(part(arc, '#b9ab92', 0));
        });
        for (let i = 0; i < 22; i++) {
            const a = (i / 21 - .5) * Math.PI;
            parts.push(part(cube(.34, .42, .05).translate(0, .52, r * 1.035).rotateY(a), '#7d95a3', 0));
        }
        add(2, 'L', -7.3, -4, { h: 3, q: 1.2, lag: .16 }, parts);
    }

    function condos() {
        const glass = '#8fb4c8';
        const list = [[-15, -5.4, 34, 118, '#f3cdbb', 9], [-13.7, -6.2, 34, 160, '#cfe3ee', 12], [-12.4, -5, 32, 132, '#f4e0bb', 10], [-11.1, -6.3, 36, 176, '#cfe6d8', 13]];
        list.forEach(([x, z, w, h, tone, rows], i) => {
            const wide = w * CITY;
            const high = h * CITY;
            const parts = tower(wide, high, wide, tone, glass, rows, 3, { fill: [.7, .5] });
            parts.push(...tower(wide * .55, .4, wide * .55, tone, glass, 0, 0, { y: high, fold: false }));
            for (let r = 1; r < rows; r += 2) parts.push(s.lib.part(s.lib.cube(wide * .4, .05, .16).translate(-wide * .3, r / rows * high, wide / 2 + .06), PAPER, .015));
            add(2, 'L', x, z, { h: high, q: 1.3, lag: .08 + i * .05 }, parts);
        });
    }

    function downtown() {
        const { part, cube, outline, between } = s.lib;
        const m = v => v * CITY;
        const put = (x, z, h, lag, parts) => add(2, 'R', x, z, { h, q: 1.35, lag }, parts);
        const gold = ['#f5c04c', '#eaaf3c'];
        const saw = (w, h, x, z) => {
            const parts = [part(cube(w, h, w * .8).translate(x, h / 2, z), gold[0], .055)];
            for (let i = 0; i < 6; i++) parts.push(part(cube(w / 9, h * .97, .12).rotateY(0).translate(x + ((i + .5) / 6 - .5) * w, h * .485, z + w * .4), i % 2 ? '#ffd672' : gold[1], 0));
            for (let i = 1; i < 9; i++) parts.push(part(cube(w * 1.01, .035, .2).translate(x, h * i / 9, z + w * .4), '#dda136', 0));
            return parts;
        };
        put(1.9, -4.9, m(180), .1, saw(m(46), m(180), 0, 0).concat(saw(m(40), m(112), m(44), .35)));
        put(4.9, -6.3, m(223), .16, tower(m(75), m(223), m(37), '#3d4750', '#8795a0', 20, 14, { fill: [.36, .7], fold: '#6b7882' }));
        const first = tower(m(58), m(298), m(58), '#f8f5ec', '#9fb0ba', 26, 9, { fill: [.62, .5] });
        [-.3, .3].forEach(x => first.push(part(between([x, m(296), 0], [x, m(355), 0], .045), '#a9a294', .025)));
        put(7.5, -5.7, m(355), .22, first);
        const w = m(48);
        const scotia = tower(w, m(238), w * .9, '#bd5844', '#7f3528', 21, 8, { fill: [.72, .4], fold: '#e59a86' });
        scotia.push(part(outline([[-w / 2, m(238)], [w / 2, m(238)], [w / 2, m(275)], [w * .3, m(275)], [w * .3, m(262)], [w * .12, m(262)], [w * .12, m(250)], [-w * .12, m(250)], [-w * .12, m(262)], [-w * .3, m(262)], [-w * .3, m(275)], [-w / 2, m(275)]], w * .86), '#bd5844', .05, .9));
        put(9.7, -6.4, m(275), .28, scotia);
        const b = m(46);
        const place = tower(b, m(196), b, '#a9cbe2', '#e9f3f9', 17, 7, { fill: [.7, .46] });
        place.push(...tower(b * .74, m(18), b * .74, '#a9cbe2', '#e9f3f9', 2, 5, { y: m(196), fill: [.7, .46] }), ...tower(b * .46, m(13), b * .46, '#cfe2ee', '#e9f3f9', 0, 0, { y: m(214), fold: false }));
        place.push(part(between([0, m(226), 0], [0, m(261), 0], .05), '#8a97a0', .025));
        put(11.5, -5.1, m(261), .34, place);
        put(13.2, -6.5, m(239), .4, tower(m(57), m(239), m(36), '#d5d8d3', '#8f9a9c', 24, 1, { fill: [.97, .42] }));
        const sail = curve([[0, 0], [0, 3], [.04, 5.2], [.3, 6.5], [.62, 6.86], [.86, 6.4], [.92, 4.6], [.9, 2.4], [.9, 0]], 34);
        const lens = [part(outline(sail, .8), '#8fc7e6', .05)];
        for (let i = 1; i < 15; i++) lens.push(part(cube(.8, .04, .03).translate(.47, i * .42, .41), '#e4f3fa', 0));
        put(15.1, -5.6, 6.9, .44, lens);
        const lime = '#ecd9b2';
        const pane = '#a08a62';
        const hotel = tower(m(74), m(58), m(30), lime, pane, 5, 13).concat(tower(m(50), m(88), m(28), lime, pane, 8, 9, { fold: false }), tower(m(26), m(104), m(26), lime, pane, 9, 5, { fold: false }));
        const roof = (wide, y, high, deep) => part(outline([[-wide / 2, y], [wide / 2, y], [wide * .34, y + high], [-wide * .34, y + high]], deep), '#7fb7a2', .045, .9);
        hotel.push(roof(m(78), m(58), m(9), m(30)), roof(m(54), m(88), m(10), m(28)), roof(m(29), m(104), m(16), m(26)));
        put(13.6, -4.1, m(124), .3, hotel);
    }

    function shore() {
        const wing = way => {
            const span = 14.6;
            const rim = Array.from({ length: 61 }, (unused, i) => {
                const x = way * span * (1 - i / 60);
                return [x, .62 + Math.sin(x * 2) * .13];
            });
            return card([[0, 0], [way * span, 0]].concat(rim), '#8fcbe6', { rim: .12 });
        };
        panorama(-1.55, 97, 2, wing(1), wing(-1));
    }

    function trees() {
        const crown = curve([[0, 1.05], [-.95, 1.12], [-1.62, 1.6], [-1.82, 2.4], [-1.5, 3.25], [-.75, 3.85], [.15, 3.98], [1.05, 3.7], [1.68, 3], [1.8, 2.15], [1.45, 1.45], [.8, 1.1], [0, 1.05]], 44).slice(0, -1);
        const dusk = curve([[1.3, 3.35], [1.62, 2.9], [1.7, 2.2], [1.36, 1.5], [.75, 1.18], [0, 1.13], [-.9, 1.2], [-1.35, 1.5], [-.2, 1.62], [.75, 2.2], [1.3, 3.35]], 30).slice(0, -1);
        const { part, outline } = s.lib;
        [[-14.2, 1.4, 1.12, '#e2624c', '#c84c39'], [-11.6, .1, .86, '#f4a63c', '#dc8a22'], [-12.6, 5, .8, '#ef7f3b', '#d6652a'], [14.7, .9, 1.02, '#ef7f3b', '#d6652a'], [14.2, 5.2, .82, '#e2624c', '#c84c39']].forEach(([x, z, size, tone, dark], i) => {
            const turned = (items, yaw) => items.map(item => part(item.g.scale(size, size, size).rotateY(yaw), item.tone, item.edge, .9));
            const trunk = part(outline([[-.17, 0], [.17, 0], [.13, 1.5], [-.13, 1.5]], .14), '#a3744a', .045);
            const face = card(crown, tone, { rim: .1 }).concat([print(dusk, dark, .12), trunk]);
            const cross = [part(outline(crown.map(([a, b]) => [a * .8, b]), .08), dark, .035)];
            const yaw = x > 0 ? -.16 : .16;
            add(2, x > 0 ? 'R' : 'L', x, z, { h: 4 * size, dir: -1, q: 1.3, lag: .1 + i * .06 }, turned(face, yaw).concat(turned(cross, yaw + (x > 0 ? 1.57 : -1.57))));
        });
    }

    function steps() {
        const T = s.T;
        const { part, cube, robot, outline, solid } = s.lib;
        const parts = [];
        const joints = [];
        const spots = [];
        let x = -5.6;
        const d = 2.6;
        STAIRS.forEach(([w, h], i) => {
            const cx = x + w / 2;
            parts.push(part(cube(w, h - .24, d).translate(cx, (h - .24) / 2, 0), i % 2 ? '#d6965f' : '#dda06b', .055));
            parts.push(part(cube(w + .12, .3, d + .14).translate(cx, h - .13, 0), '#7cc18f', .05));
            for (let k = 0; k < w / .4; k++) parts.push(part(outline([[-.2, 0], [.2, 0], [0, -.24]], .06).translate(x + .2 + k * .4, h - .27, d / 2 + .06), '#5fa877', .02));
            const rows = Math.floor((h - .5) / .42);
            for (let r = 1; r <= rows; r++) {
                joints.push([x + .02, r * .42, w - .04, .045]);
                for (let k = r % 2 ? .3 : .75; k < w; k += .9) joints.push([x + k, r * .42 - .4, .045, .4]);
            }
            spots.push([cx, h]);
            x += w;
        });
        parts.push(part(sheets(joints.map(([a, b, w, h]) => [[a, b, d / 2 + .02], [a + w, b, d / 2 + .02], [a + w, b + h, d / 2 + .02], [a, b + h, d / 2 + .02]])), '#a8693a', 0));
        parts.push(part(outline(curve([[-.5, 0], [-.5, .9], [-.34, 1.3], [0, 1.45], [.34, 1.3], [.5, .9], [.5, 0]], 24), .08).translate(1.4, 0, d / 2 + .05), '#6b4426', .045));
        const group = solid(parts);
        const hero = robot();
        hero.scale.setScalar(.44);
        const flag = new T.Group();
        flag.add(solid([
            part(cube(.12, 2.7, .12).translate(0, 1.35, 0), '#8a6a45', .035),
            part(outline([[.08, 2.65], [1.5, 2.15], [.08, 1.65]], .08), ORANGE, .045)
        ]));
        flag.position.set(5, 4.15, -.4);
        group.add(hero, flag);
        group.hero = hero;
        group.flag = flag;
        group.path = [[-6.5, 0]].concat(spots.slice(0, 4), [[3.4, 4.15]]);
        s.steps = add(2, 'R', 8.6, 2.6, { h: 4.3, dir: -1, q: 1.15, lag: .12 }, group);
    }

    function flap() {
        const T = s.T;
        const { part, cube, brick, rod, outline, solid } = s.lib;
        const { w, d } = FLAP;
        const group = new T.Group();
        const door = solid([
            part(cube(w + .16, .05, d + .16).translate(0, 0, d / 2), '#cfe6b6', .05)
        ]);
        door.position.set(0, .04, 0);
        const loop = curve([[0, 0], [-.45, .55], [-1.1, .72], [-1.28, .22], [-1.02, -.2], [-.45, -.22], [0, 0]], 30).slice(0, -1);
        const scroll = new T.Group();
        const across = g => g.rotateZ(Math.PI / 2);
        scroll.add(solid([
            part(across(rod(.74, .74, 4.7, 22)), PAPER, .06),
            part(across(rod(.5, .5, 4.76, 18)), '#e6d8b8', 0),
            part(across(rod(.34, .34, 4.82, 16)), PAPER, 0),
            part(across(rod(.8, .8, .8, 22)), '#d95f4b', .05),
            part(cube(1.55, .05, .05).translate(-1.4, .36, .66), '#cdbd98', 0),
            part(cube(1.55, .05, .05).translate(1.4, .36, .66), '#cdbd98', 0),
            part(outline([[-.05, 0], [-.72, -1.4], [-.32, -1.3], [-.08, -1.68], [.22, -.1]], .1).translate(-.06, -.1, .88), '#d95f4b', .045),
            part(outline([[-.22, -.1], [.1, -1.6], [.34, -1.24], [.74, -1.32], [.05, 0]], .1).translate(.06, -.1, .84), '#c44d3a', .045),
            ...[-1, 1].flatMap(side => [
                part(outline(loop.map(([x, y]) => [x * side, y]), .2, .05).translate(0, 0, 1), '#ec7d68', .045),
                part(outline(loop.map(([x, y]) => [(x * .5 - .34) * side, y * .42 + .1]), .04).translate(0, 0, 1.12), '#b84634', 0)
            ]),
            part(brick(.5, .5, .34, .15, .06).translate(0, 0, 1.04), '#d95f4b', .045)
        ]));
        const strut = solid([part(cube(.8, 1, .06).translate(0, .5, 0), PAPER, .04)]);
        group.add(door, scroll, strut);
        group.matrixAutoUpdate = false;
        s.scene.add(group);
        s.flap = { group, door, scroll, strut };
    }

    function light() {
        const T = s.T;
        const { LIGHT } = s.lib;
        s.scene = new T.Scene();
        const fill = new T.AmbientLight('#fffaf0', .66 * Math.PI);
        const key = new T.DirectionalLight('#fff3dc', .4 * Math.PI);
        key.position.set(LIGHT[0] * 60, LIGHT[1] * 60, LIGHT[2] * 60);
        key.castShadow = true;
        key.shadow.mapSize.setScalar(window.innerWidth < 860 ? 1024 : 2048);
        Object.assign(key.shadow.camera, { left: -27, right: 27, top: 24, bottom: -20, near: 5, far: 120 });
        key.shadow.bias = -.0006;
        key.shadow.normalBias = .05;
        const floor = new T.Mesh(new T.PlaneGeometry(70, 40).rotateX(-Math.PI / 2), new T.ShadowMaterial({ color: '#6b430f', opacity: .16 }));
        floor.position.y = PAGE - HALF - .01;
        floor.receiveShadow = true;
        const halo = new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2);
        const tint = new Float32Array(halo.attributes.position.count * 4);
        const tone = new T.Color('#6b430f');
        for (let i = 0; i < tint.length / 4; i++) {
            tone.toArray(tint, i * 4);
            tint[i * 4 + 3] = i ? 0 : .62;
        }
        halo.setAttribute('color', new T.BufferAttribute(tint, 4));
        s.halo = new T.Mesh(halo, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
        s.halo.position.set(SPINE, PAGE - HALF - .02, .6);
        s.scene.add(fill, key, floor, s.halo);
    }

    function turning(t, [from, to], kind, grip) {
        const { clamp, soft, ramp, wx, wy } = s.lib;
        if (t < from) return 0;
        if (t >= to) return Math.PI;
        if (grip && grip.held === kind) return clamp(Math.atan2(Math.max(0, wy(grip.y) - PAGE), wx(grip.x) - SPINE), 0, Math.PI);
        return Math.PI * soft(ramp(t, from, to - .1));
    }

    function rising(item, wide, since) {
        const { clamp } = s.lib;
        const u = clamp(wide / Math.PI, 0, 1);
        let up = Math.pow(u, item.q);
        if (wide < Math.PI / 2 && item.page !== 'M') up = Math.min(up, Math.asin(clamp(.9 * Math.abs(item.x) * Math.tan(wide) / item.h, 0, 1)) / (Math.PI / 2));
        const late = Math.max(0, since - item.lag);
        const shake = u < 1 ? 0 : Math.sin(late * 6.4) * Math.exp(-late * 1.9) * .17;
        return up * Math.PI / 2 + shake;
    }

    function hinge(group, at, z, up, dir) {
        const sin = Math.sin(up);
        const cos = Math.cos(up) * dir;
        group.matrix.set(at.ax, -at.ay * sin, 0, at.x, at.ay, at.ax * sin, 0, at.y, 0, cos, 1, z, 0, 0, 0, 1);
        group.matrixWorldNeedsUpdate = true;
    }

    function poseFolds(pose) {
        const T = s.T;
        s.folds.forEach(({ spread, z, beta, wings }) => {
            const { low, high, wide } = pose[spread];
            const shown = wide > .05 && pose.show[spread];
            wings.forEach(wing => { wing.visible = shown; });
            if (!shown) return;
            const reach = angle => new T.Vector3(Math.cos(angle) * Math.sin(beta), Math.sin(angle) * Math.sin(beta), Math.cos(beta));
            const right = reach(low);
            const left = reach(Math.min(high, low + Math.PI - .001));
            const middle = (low + high) / 2;
            const crease = right.clone().cross(left).normalize();
            if (crease.x * Math.cos(middle) + crease.y * Math.sin(middle) < 0) crease.negate();
            [right, left.negate()].forEach((axis, i) => {
                wings[i].matrix.makeBasis(axis, crease, axis.clone().cross(crease)).setPosition(SPINE, PAGE, z);
                wings[i].matrixWorldNeedsUpdate = true;
            });
        });
    }

    function poseItems(t, pose) {
        s.head.visible = false;
        s.items.forEach(item => {
            const { low, high, wide, bow, since } = pose[item.spread];
            const up = rising(item, wide, since);
            item.group.visible = pose.show[item.spread] && up > .035;
            if (!item.group.visible) return;
            const x = item.x + item.slide * pose[item.spread].act;
            let at;
            if (item.page === 'M') {
                const middle = (low + high) / 2;
                at = { ax: Math.sin(middle), ay: -Math.cos(middle) };
                at.x = SPINE + at.ax * x;
                at.y = PAGE + at.ay * x;
            } else {
                at = trace(item.page, item.page === 'R' ? low : high, bow[item.page], x);
            }
            hinge(item.group, at, item.z, up, item.dir);
            if (item.name === 'mast') poseHead(t, item, up);
        });
    }

    function poseHead(t, item, up) {
        const { ramp, back } = s.lib;
        const base = new s.T.Vector3(0, PIVOT * CITY, 0).applyMatrix4(item.group.matrix);
        const u = ramp(t, CUE.leaf[1] - .5, CUE.leaf[1] + 1.1);
        const rise = Math.max(.03, back(u)) * Math.PI / 2;
        s.head.visible = item.group.visible && up > .3;
        hinge(s.head, { ax: item.group.matrix.elements[0], ay: item.group.matrix.elements[1], x: base.x, y: base.y }, base.z, rise, u < 1 ? -1 : 1);
    }

    function poseScenes(t, pose, clock) {
        const { ramp, soft, mix, back, out } = s.lib;
        const one = pose[1].act;
        const [a, b] = s.cable.line;
        const along = mix(.1, .9, one);
        s.cable.cabin.position.set(mix(a[0], b[0], along), mix(a[1], b[1], along), mix(a[2], b[2], along) + .35);
        s.cable.cabin.rotation.z = Math.sin(clock * 2.2) * .05;
        s.sun.disc.position.y = mix(.4, 6, one);
        s.desk.code.forEach((bar, i) => {
            const at = CUE.lid[1] + .5 + i * .42;
            bar.scale.x = Math.max(.001, ramp(t, at, at + .42));
        });
        const two = pose[2].act;
        const { hero, flag, path } = s.steps;
        const v = Math.min(two * 5, 4.9999);
        const i = Math.floor(v);
        const e = two >= 1 ? 1 : soft(ramp(v - i, .1, .9));
        const joy = two >= 1 ? soft(ramp(t, CUE.two[1], CUE.two[1] + .6)) : 0;
        hero.position.set(mix(path[i][0], path[i + 1][0], e), mix(path[i][1], path[i + 1][1], e) + Math.sin(e * Math.PI) * .8, .1);
        hero.inner.position.y = Math.abs(Math.sin(clock * 3.7)) * .8 * joy;
        hero.rotation.y = mix(.7, 0, joy);
        hero.arms.forEach((arm, n) => arm.rotation.set(0, 0, (n ? 1 : -1) * mix(e > 0 && e < 1 ? 1.3 : .3, 2.5 + Math.sin(clock * 9) * .2, joy)));
        hero.grin.visible = true;
        hero.line.visible = false;
        hero.jets.visible = false;
        const wave = back(ramp(t, CUE.two[1] - .5, CUE.two[1] + .5));
        flag.visible = wave > .02;
        flag.rotation.z = (1 - wave) * -1.5;
        const { group, door, scroll, strut } = s.flap;
        group.visible = pose.show[2] && pose[2].wide > .4;
        const at = trace('L', pose[2].high, pose[2].bow.L, FLAP.x);
        hinge(group, at, FLAP.z, Math.PI / 2, 1);
        door.children[1].visible = t > CUE.flap[0];
        door.rotation.x = -soft(ramp(t, ...CUE.flap)) * 2.05 - Math.sin(Math.max(0, t - CUE.flap[1]) * 5) * Math.exp(-Math.max(0, t - CUE.flap[1]) * 1.6) * .12 * (t > CUE.flap[1] ? 1 : 0);
        const rise = out(ramp(t, ...CUE.rise));
        const gone = t >= CUE.take ? ramp(t, CUE.take, CUE.take + .7) : 0;
        const high = mix(.2, 9.4, rise) + Math.sin(clock * 2.2) * .14 * rise;
        scroll.visible = rise > 0 && t < CUE.take;
        scroll.position.set(0, high, 1.05);
        scroll.rotation.set(0, (1 - rise) * -Math.PI * 2, Math.sin(clock * 1.7) * .05 * rise);
        scroll.scale.setScalar(mix(.35, 1, soft(ramp(rise, 0, .5))));
        strut.visible = rise > .02 && gone < 1;
        strut.position.set(0, .05, 1.05);
        strut.scale.y = Math.max(.02, (high - .5) * (1 - soft(gone)));
    }

    return {
        EYE,
        CUE,
        BUILD: [light, binding, pages, bay, corcovado, sugarloaf, sun, computer, hardware, palms, sailboat, needle, stadium, condos, downtown, shore, trees, steps, flap],
        start(lib) {
            s.lib = lib;
            s.T = lib.T();
        },
        scene() { return s.scene; },
        draw(t, clock, grip) {
            const { soft, ramp } = s.lib;
            const lid = turning(t, CUE.lid, 'lid', grip);
            const leaf = turning(t, CUE.leaf, 'leaf', grip);
            const bow = Math.sin(leaf) * .17;
            const pose = {
                1: { low: leaf, high: lid, wide: lid - leaf, bow: { R: bow, L: 0 }, since: t - CUE.lid[1], act: soft(ramp(t, ...CUE.one)) },
                2: { low: 0, high: leaf, wide: leaf, bow: { R: 0, L: bow }, since: t - CUE.leaf[1], act: soft(ramp(t, ...CUE.two)) }
            };
            pose.show = { 1: t >= CUE.lid[0] && t < CUE.leaf[1], 2: t >= CUE.leaf[0] };
            const cover = trace('L', lid, 0, 0);
            hinge(s.lid, cover, 0, Math.PI / 2, 1);
            s.spine.rotation.z = lid / 2;
            s.spine.scale.z = s.lib.mix(1, .93, Math.min(1, lid));
            bend(s.leaf.left.geometry, lid, 0, .01);
            bend(s.leaf.front.geometry, leaf, bow, .03);
            bend(s.leaf.back.geometry, leaf, bow, .03);
            s.leaf.left.visible = lid > .02;
            s.leaf.front.visible = lid > .02 && leaf < Math.PI - .02;
            s.leaf.back.visible = leaf > .02;
            s.halo.scale.set(s.lib.mix(13, 25, lid / Math.PI), 1, 13.5);
            s.halo.position.x = SPINE + s.lib.mix(8, 0, lid / Math.PI);
            poseFolds(pose);
            poseItems(t, pose);
            poseScenes(t, pose, clock);
        }
    };
})();
