const Palm = (() => {
    const TURN = Math.PI * (3 - Math.sqrt(5));
    const PLAN = { height: 3, lean: .5, fronds: 18, pairs: 12, rings: 15, seed: 1 };

    const mix = (a, b, t) => a + (b - a) * t;
    const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const unit = a => {
        const size = Math.hypot(...a) || 1;
        return a.map(v => v / size);
    };
    const noise = n => {
        const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
        return v - Math.floor(v);
    };

    function solid(T, faces) {
        const pos = [];
        const nor = [];
        faces.forEach(([a, b, c]) => {
            const n = unit(cross(add(b, a, -1), add(c, a, -1)));
            pos.push(...a, ...b, ...c);
            nor.push(...n, ...n, ...n);
        });
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
        g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3));
        return g;
    }

    function loft(rings, tip) {
        const faces = [];
        const n = rings[0].length;
        rings.slice(1).forEach((ring, i) => {
            for (let k = 0; k < n; k++) {
                const j = (k + 1) % n;
                faces.push([rings[i][k], ring[k], ring[j]], [rings[i][k], ring[j], rings[i][j]]);
            }
        });
        const last = rings[rings.length - 1];
        for (let k = 0; k < n; k++) faces.push([last[k], tip, last[(k + 1) % n]]);
        return faces;
    }

    function blade(base, way, across, length, wide) {
        const side = unit(cross(way, across));
        const face = unit(cross(side, way));
        const middle = add(base, way, length * .36);
        const tip = add(base, way, length);
        const rim = [add(middle, side, wide / 2), add(middle, face, wide * .14), add(middle, side, -wide / 2), add(middle, face, -wide * .14)];
        return rim.flatMap((point, k) => {
            const next = rim[(k + 1) % 4];
            return [[base, next, point], [tip, point, next]];
        });
    }

    function stem({ height, lean }) {
        const at = t => [lean * (1 - (1 - t) * (1 - t)), height * t, 0];
        const girth = t => height * .0135 * (1 - .22 * t) * (1 + 1.05 * Math.exp(-t * 15));
        return { at, girth };
    }

    function ring(center, r, sides, spin = 0) {
        return Array.from({ length: sides }, (unused, k) => {
            const a = spin - k / sides * Math.PI * 2;
            return add(center, [Math.cos(a) * r, 0, Math.sin(a) * r]);
        });
    }

    function trunk(plan) {
        const { at, girth } = stem(plan);
        const hoops = [];
        for (let i = 0; i < plan.rings; i++) {
            const low = i / plan.rings;
            const high = (i + .94) / plan.rings;
            hoops.push(ring(at(low), girth(low) * .95, 8), ring(at(high), girth(high) * 1.1, 8));
        }
        return loft(hoops, at(1));
    }

    function heart(plan) {
        const { at, girth } = stem(plan);
        const top = at(1);
        const r = girth(1);
        const h = plan.height;
        return loft([[-.012, 1.15], [.012, 1.75], [.035, 1.5], [.06, .8]].map(([y, k]) => ring(add(top, [0, h * y, 0]), r * k, 7)), add(top, [0, h * .1, 0]));
    }

    function spine(plan, i) {
        const { height, fronds, seed } = plan;
        const k = i / (fronds - 1);
        const turn = i * TURN + seed;
        const out = [Math.cos(turn), 0, Math.sin(turn)];
        const long = height * .36 * mix(.8, 1.02, Math.min(1, k * 2.4)) * mix(.94, 1.06, noise(i + seed * 9));
        const start = mix(1.36, -.42, Math.pow(k, .82)) + (noise(i * 3 + seed) - .5) * .16;
        const sag = mix(1.15, .92, k) + (noise(i * 7 + seed) - .5) * .2;
        const steps = 9;
        let point = add(stem(plan).at(1), [out[0] * height * .008, height * mix(.05, -.004, k), out[2] * height * .008]);
        const nodes = [];
        for (let n = 0; n <= steps; n++) {
            const t = n / steps;
            const rise = start - sag * Math.pow(t, 1.25) * 1.25;
            const way = [out[0] * Math.cos(rise), Math.sin(rise), out[2] * Math.cos(rise)];
            nodes.push({ point, way });
            point = add(point, way, long / steps);
        }
        const side = [-out[2], 0, out[0]];
        const find = t => {
            const v = Math.min(t * steps, steps - .001);
            const n = Math.floor(v);
            return {
                point: add(nodes[n].point, add(nodes[n + 1].point, nodes[n].point, -1), v - n),
                way: unit(add(nodes[n].way, add(nodes[n + 1].way, nodes[n].way, -1), v - n))
            };
        };
        return { long, side, find };
    }

    function leaflets(plan, i) {
        const { long, side, find } = spine(plan, i);
        const list = [];
        for (let n = 0; n < plan.pairs; n++) {
            const t = mix(.17, .97, n / (plan.pairs - 1));
            const { point, way } = find(t);
            const open = mix(1.25, .5, t);
            const size = long * .27 * Math.pow(Math.sin(Math.PI * mix(.2, .9, t)), .75);
            [1, -1].forEach(hand => {
                const reach = unit(add(add(way, side, Math.tan(open) * hand), [0, -1, 0], .42 + .3 * t));
                list.push({ point, reach, size });
            });
        }
        const { point, way } = find(1);
        list.push({ point, reach: way, size: long * .11 });
        return list;
    }

    function frond(plan, i) {
        const { long, side, find } = spine(plan, i);
        const rib = [0, .2, .4, .6, .8, .95].map(t => {
            const { point, way } = find(t);
            const up = cross(side, way);
            const r = long * .016 * (1 - t * .8);
            return [0, 1, 2].map(k => {
                const a = -k * Math.PI * 2 / 3;
                return add(add(point, side, Math.cos(a) * r), up, Math.sin(a) * r);
            });
        });
        return loft(rib, find(1).point).concat(leaflets(plan, i).flatMap(({ point, reach, size }) => blade(point, reach, [0, 1, 0], size, long * .056)));
    }

    function nuts(T, plan) {
        const { at, girth } = stem(plan);
        const top = at(1);
        const r = plan.height * .0165;
        return Array.from({ length: 7 }, (unused, i) => {
            const a = i * TURN + plan.seed;
            const far = girth(1) * 1.2 + r * .9;
            return new T.SphereGeometry(r, 8, 6).scale(1, 1.2, 1).translate(top[0] + Math.cos(a) * far, top[1] - r * (.7 + noise(i + plan.seed) * 1.7), Math.sin(a) * far);
        });
    }

    return {
        grow(T, options) {
            const plan = { ...PLAN, ...options };
            const leaves = [0, 1].map(tone => solid(T, Array.from({ length: plan.fronds }, (unused, i) => i).filter(i => i % 2 === tone).flatMap(i => frond(plan, i))));
            return { trunk: solid(T, trunk(plan)), heart: solid(T, heart(plan)), nuts: nuts(T, plan), leaves };
        },
        sketch(options) {
            const plan = { ...PLAN, ...options };
            const { at, girth } = stem(plan);
            return {
                trunk: Array.from({ length: 13 }, (unused, i) => ({ point: at(i / 12), r: girth(i / 12) })),
                fronds: Array.from({ length: plan.fronds }, (unused, i) => ({ rib: Array.from({ length: 7 }, (none, n) => spine(plan, i).find(n / 6).point), leaflets: leaflets(plan, i) }))
            };
        }
    };
})();
