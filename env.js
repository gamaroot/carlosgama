const Env = (() => {
    const STEP = 9;
    const HOLDS = [8, 15, 16];
    const FOV = 55;
    const SOURCE = 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.min.js';
    const PAPER = [252 / 255, 251 / 255, 248 / 255];
    const FLOOR = -6.2;
    const TONES = {
        peach: ['#fdf8ee', '#faeeda', '#f5e1c4', '#e9cda4'],
        amber: ['#fdefd2', '#fbe2b4', '#f7d192', '#ebb565'],
        stone: ['#fbf3e4', '#f5e6cd', '#ecd5b0', '#dcb682'],
        gold: ['#fde9c0', '#f9d594', '#f2bf68', '#e0a03c'],
        glass: ['#f4bd62', '#eaa53c', '#d98d22', '#bd7410'],
        shell: ['#fffdf8', '#fcf4e4', '#f2e0c0', '#d9b27c'],
        pane: ['#dfbd89', '#d6b079', '#cba269', '#bd9156']
    };
    const PLACES = [
        ['skyline', 12.5, -21, 1],
        ['islands', -10.5, -16, 1],
        ['harbour', 0, -19, 1],
        ['corcovado', 13, -118, -1],
        ['sugarloaf', -12.5, -113, -1],
        ['beach', 9.5, -106, -1],
        ['bay', 0, -110, 1],
        ['skyline', -12.5, -190, -1],
        ['islands', 10.5, -184, -1],
        ['harbour', 0, -187, -1]
    ];

    const VERT = `
uniform float uGrow;
uniform float uNear;
uniform float uFar;
attribute vec3 onormal;
attribute vec4 face;
varying vec3 vN;
varying vec4 vF;
varying float vFog;
void main() {
    vec4 mv = modelViewMatrix * vec4(position + onormal * uGrow, 1.0);
    vN = normalMatrix * normal;
    vF = face;
    vFog = max(smoothstep(uNear, uFar, -mv.z), 1.0 - smoothstep(5.5, 9.5, -mv.z));
    gl_Position = projectionMatrix * mv;
}`;

    const FRAG = `
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
uniform vec3 uInk;
uniform vec3 uPaper;
uniform vec2 uView;
uniform float uKind;
uniform float uLine;
varying vec3 vN;
varying vec4 vF;
varying float vFog;
void main() {
    float d = dot(normalize(vN), normalize(vec3(-0.5, 0.75, 0.45)));
    vec3 c = mix(uC, uB, smoothstep(-0.12, -0.06, d));
    c = mix(c, uA, smoothstep(0.42, 0.48, d));
    float m = 0.0;
    if (uKind > 3.5 && vF.w > 0.0) {
        vec2 room = vF.zw - vec2(0.36, 0.74);
        vec2 n = floor(room / vec2(0.36, 0.5) + 0.001);
        vec2 g = (vF.xy - vec2(0.18, 0.5)) / max(room, vec2(0.001));
        if (min(n.x, n.y) > 0.5 && min(g.x, g.y) > 0.0 && max(g.x, g.y) < 1.0) {
            vec2 f = abs(fract(g * n) - 0.5);
            m = (1.0 - smoothstep(0.24, 0.3, f.x)) * (1.0 - smoothstep(0.27, 0.33, f.y)) * 0.6;
        }
    }
    c = mix(c, uInk, max(m, uLine));
    vec2 q = (gl_FragCoord.xy / uView - 0.5) * vec2(1.0, 0.85);
    float mid = 1.0 - smoothstep(0.16, 0.5, length(q));
    gl_FragColor = vec4(mix(c, uPaper, max(vFog, mid * 0.62)), 1.0);
}`;

    const DOT_VERT = `
uniform float uSize;
uniform float uNear;
uniform float uFar;
varying float vFog;
void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vFog = smoothstep(uNear, uFar, -mv.z);
    gl_PointSize = uSize / max(0.5, -mv.z);
    gl_Position = projectionMatrix * mv;
}`;

    const DOT_FRAG = `
uniform vec3 uInk;
varying float vFog;
void main() {
    float a = 1.0 - smoothstep(0.34, 0.5, length(gl_PointCoord - 0.5));
    a *= 1.0 - vFog;
    if (a < 0.02) discard;
    gl_FragColor = vec4(uInk, a);
}`;

    const s = {
        ok: false,
        T: null,
        renderer: null,
        scene: null,
        camera: null,
        floor: null,
        sets: [],
        shared: null,
        index: 0,
        cam: null,
        tween: null,
        ax: 1,
        calm: false,
        mx: 0,
        my: 0,
        sx: 0,
        sy: 0,
        time: 0,
        last: 0,
        quality: 1,
        load: 0,
        ticks: 0,
        strikes: 0,
        off: false,
        total: 20
    };

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

    function station(i) {
        const k = HOLDS.reduce((v, h) => v - clamp(i - h, 0, 1), i);
        return {
            x: Math.sin(k * 1.7) * 2.4 * s.ax,
            y: Math.sin(k * 1.1 + 1) * 1.1,
            z: -i * STEP,
            yaw: Math.sin(k * 2.3) * .14,
            pitch: -.05 + Math.sin(k * 1.9) * .03,
            roll: 0,
            fov: FOV
        };
    }

    function hull(T, source) {
        const g = source.index ? source.toNonIndexed() : source;
        const pos = g.attributes.position;
        const nor = g.attributes.normal;
        const sums = new Map();
        const keys = [];
        for (let i = 0; i < pos.count; i++) {
            const key = `${Math.round(pos.getX(i) * 1e3)},${Math.round(pos.getY(i) * 1e3)},${Math.round(pos.getZ(i) * 1e3)}`;
            const nk = `${Math.round(nor.getX(i) * 20)},${Math.round(nor.getY(i) * 20)},${Math.round(nor.getZ(i) * 20)}`;
            let entry = sums.get(key);
            if (!entry) sums.set(key, entry = { seen: new Set(), v: [0, 0, 0] });
            if (!entry.seen.has(nk)) {
                entry.seen.add(nk);
                entry.v[0] += nor.getX(i);
                entry.v[1] += nor.getY(i);
                entry.v[2] += nor.getZ(i);
            }
            keys.push(key);
        }
        const out = new Float32Array(pos.count * 3);
        keys.forEach((key, i) => {
            const v = sums.get(key).v;
            const len = Math.hypot(v[0], v[1], v[2]) || 1;
            out[i * 3] = v[0] / len;
            out[i * 3 + 1] = v[1] / len;
            out[i * 3 + 2] = v[2] / len;
        });
        g.setAttribute('onormal', new T.BufferAttribute(out, 3));
        return g;
    }

    function fuse(T, parts) {
        const chunks = parts.map(part => (part.index ? part.toNonIndexed() : part));
        const count = chunks.reduce((sum, g) => sum + g.attributes.position.count, 0);
        const pos = new Float32Array(count * 3);
        const nor = new Float32Array(count * 3);
        const face = new Float32Array(count * 4);
        let at = 0;
        chunks.forEach(g => {
            pos.set(g.attributes.position.array, at * 3);
            nor.set(g.attributes.normal.array, at * 3);
            if (g.attributes.face) face.set(g.attributes.face.array, at * 4);
            at += g.attributes.position.count;
        });
        const out = new T.BufferGeometry();
        out.setAttribute('position', new T.BufferAttribute(pos, 3));
        out.setAttribute('normal', new T.BufferAttribute(nor, 3));
        out.setAttribute('face', new T.BufferAttribute(face, 4));
        return hull(T, out);
    }

    function rock(T, profile, sides, rough, seed) {
        const g = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides);
        const pos = g.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const z = pos.getZ(i);
            const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + seed) * 43758.5453;
            const k = 1 + (h - Math.floor(h) - .5) * rough;
            pos.setXYZ(i, x * k, y, z * k);
        }
        const flat = g.toNonIndexed();
        const p = flat.attributes.position.array;
        let volume = 0;
        for (let i = 0; i < p.length; i += 9) {
            volume += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
        }
        if (volume < 0) {
            for (let i = 0; i < p.length; i += 9) {
                for (let k = 3; k < 6; k++) {
                    const hold = p[i + k];
                    p[i + k] = p[i + k + 3];
                    p[i + k + 3] = hold;
                }
            }
        }
        flat.computeVertexNormals();
        return flat;
    }

    function skin(T, quads) {
        const pos = [];
        const nor = [];
        quads.forEach(([points, normals]) => {
            [[0, 1, 2], [0, 2, 3]].forEach(pick => {
                const [a, b, c] = pick.map(i => points[i]);
                const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
                const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
                const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
                if (Math.hypot(...cross) < 1e-9) return;
                const out = pick.reduce((sum, i) => sum + cross[0] * normals[i][0] + cross[1] * normals[i][1] + cross[2] * normals[i][2], 0);
                (out < 0 ? [pick[0], pick[2], pick[1]] : pick).forEach(i => {
                    pos.push(...points[i]);
                    nor.push(...normals[i]);
                });
            });
        });
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
        g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3));
        return g;
    }

    function spun(T, profile, sides, soft) {
        const at = (r, y, a) => [Math.cos(a) * r, y, Math.sin(a) * r];
        const lean = profile.slice(1).map(([r, y], i) => {
            const len = Math.hypot(r - profile[i][0], y - profile[i][1]) || 1;
            return [(y - profile[i][1]) / len, (profile[i][0] - r) / len];
        });
        const blend = (i, step) => {
            if (!soft) return lean[i];
            const j = clamp(i + step, 0, lean.length - 1);
            const len = Math.hypot(lean[i][0] + lean[j][0], lean[i][1] + lean[j][1]) || 1;
            return [(lean[i][0] + lean[j][0]) / len, (lean[i][1] + lean[j][1]) / len];
        };
        const quads = [];
        lean.forEach((unused, i) => {
            const [r0, y0] = profile[i];
            const [r1, y1] = profile[i + 1];
            const n0 = blend(i, -1);
            const n1 = blend(i, 1);
            for (let j = 0; j < sides; j++) {
                const a = j / sides * Math.PI * 2;
                const b = (j + 1) / sides * Math.PI * 2;
                quads.push([[at(r0, y0, a), at(r0, y0, b), at(r1, y1, b), at(r1, y1, a)], [at(n0[0], n0[1], a), at(n0[0], n0[1], b), at(n1[0], n1[1], b), at(n1[0], n1[1], a)]]);
            }
        });
        return skin(T, quads);
    }

    function tube(T, rings) {
        const quads = [];
        const mean = points => [0, 1, 2].map(i => points.reduce((sum, point) => sum + point[i], 0) / points.length);
        const side = (points, core) => {
            const u = points[1].map((v, i) => v - points[0][i]);
            const w = points[3].map((v, i) => v - points[0][i]);
            const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
            const middle = mean(points);
            const out = [0, 1, 2].reduce((sum, i) => sum + n[i] * (middle[i] - core[i]), 0);
            const len = Math.hypot(...n) * (out < 0 ? -1 : 1);
            const unit = n.map(v => v / len);
            quads.push([points, [unit, unit, unit, unit]]);
        };
        for (let i = 0; i < rings.length - 1; i++) {
            const core = mean(rings[i].concat(rings[i + 1]));
            rings[i].forEach((point, k) => {
                const next = (k + 1) % rings[i].length;
                side([point, rings[i][next], rings[i + 1][next], rings[i + 1][k]], core);
            });
        }
        const top = rings[rings.length - 1];
        const crown = mean(top);
        top.forEach((point, k) => side([crown, point, top[(k + 1) % top.length], top[(k + 1) % top.length]], mean(rings[0])));
        return skin(T, quads);
    }

    function fin(T, levels, turn) {
        return tube(T, levels.map(([y, inner, outer, half]) => [[inner, y, -half], [outer, y, -half], [outer, y, half], [inner, y, half]])).rotateY(turn);
    }

    const flat = g => {
        const out = g.toNonIndexed();
        out.computeVertexNormals();
        return out;
    };
    const box = (T, w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
    const pole = (T, low, high, h, x, y, z, sides) => new T.CylinderGeometry(high, low, h, sides || 8).translate(x, y + h / 2, z);
    const put = (g, x, y, z, turn, size) => g.scale(size || 1, size || 1, size || 1).rotateY(turn || 0).translate(x, y, z);

    function beam(T, a, b, r) {
        const from = new T.Vector3(...a);
        const dir = new T.Vector3(...b).sub(from);
        const g = new T.CylinderGeometry(r, r, dir.length(), 5);
        g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize()));
        return g.translate(from.x + dir.x / 2, from.y + dir.y / 2, from.z + dir.z / 2);
    }

    function plate(T, points, depth) {
        const g = new T.ExtrudeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))), { depth, bevelEnabled: false });
        return g.rotateX(-Math.PI / 2);
    }

    function wave(T, x, z, length, turn) {
        const top = [];
        const low = [];
        for (let i = 0; i <= 16; i++) {
            const u = i / 16 * length - length / 2;
            const v = Math.sin(i / 16 * Math.PI * 4) * .16;
            top.push([u, v + .07]);
            low.unshift([u, v - .07]);
        }
        return put(plate(T, top.concat(low), .08), x, 0, z, turn);
    }

    function office(T, w, h, d, x, z) {
        const g = new T.BoxGeometry(w, h, d).toNonIndexed();
        const nor = g.attributes.normal;
        const uv = g.attributes.uv;
        const face = new Float32Array(nor.count * 4);
        for (let i = 0; i < nor.count; i++) {
            const across = Math.abs(nor.getX(i)) > .5 ? d : w;
            const up = Math.abs(nor.getY(i)) > .5 ? 0 : h;
            face.set([uv.getX(i) * across, uv.getY(i) * up, across, up], i * 4);
        }
        g.setAttribute('face', new T.BufferAttribute(face, 4));
        return g.translate(x, h / 2, z);
    }

    function leafy(T, x, z, size, turn) {
        return [
            pole(T, .08, .06, .8, 0, .2, 0, 5),
            new T.SphereGeometry(.52, 8, 5).scale(1, .84, 1).translate(0, 1.22, 0),
            new T.SphereGeometry(.36, 7, 5).translate(.38, 1, .1),
            new T.SphereGeometry(.32, 7, 5).translate(-.34, 1.06, -.14)
        ].map(part => put(part, x, 0, z, turn, size));
    }

    function isle(T, x, z, rx, rz, seed, depth) {
        const points = [];
        for (let i = 0; i < 30; i++) {
            const a = i / 30 * Math.PI * 2;
            const r = 1 + Math.sin(a * 2 + seed) * .14 + Math.sin(a * 3 + seed * 2.1) * .09 + Math.sin(a * 5 + seed * .7) * .05;
            points.push([Math.cos(a) * rx * r, Math.sin(a) * rz * r]);
        }
        return plate(T, points, depth).translate(x, 0, z);
    }

    function arch(T, span, rise, width) {
        const top = [];
        const low = [];
        for (let i = 0; i <= 12; i++) {
            const x = (i / 12 - .5) * span;
            const y = Math.sin(i / 12 * Math.PI) * rise;
            top.push(new T.Vector2(x, y + .1));
            low.unshift(new T.Vector2(x, y));
        }
        return new T.ExtrudeGeometry(new T.Shape(top.concat(low)), { depth: width, bevelEnabled: false }).translate(0, 0, -width / 2);
    }

    function palm(T, x, z, size, turn) {
        const parts = [beam(T, [0, 0, 0], [.4, 2.3, 0], .08)];
        for (let i = 0; i < 6; i++) {
            parts.push(new T.SphereGeometry(.5, 6, 4).scale(1.2, .07, .3).translate(.6, 0, 0).rotateZ(-.5).rotateY(i * Math.PI / 3).translate(.4, 2.34, 0));
        }
        return parts.map(part => put(part, x, 0, z, turn, size));
    }

    function parasol(T, x, z) {
        return [pole(T, .03, .03, 1, x, 0, z, 4), new T.ConeGeometry(.56, .3, 8).translate(x, 1.1, z)];
    }

    function boat(T, x, z, size, turn) {
        const sail = new T.ExtrudeGeometry(new T.Shape([new T.Vector2(.06, .34), new T.Vector2(.8, .34), new T.Vector2(.06, 1.8)]), { depth: .04, bevelEnabled: false }).translate(0, 0, -.02);
        return [box(T, 1.3, .24, .44, 0, 0, 0), pole(T, .03, .03, 1.7, 0, .2, 0, 4), sail].map(part => put(part, x, 0, z, turn, size));
    }

    function cruiser(T) {
        const sheer = (x, y) => y + Math.pow(clamp((x - 14) / 24.7, 0, 1), 2) * y * .24;
        const ring = (y, wide, aft, stem, full) => {
            const side = [0, .3, .52, .64, .74, .83, .9, .96, 1].map(t => {
                const x = aft + (stem - aft) * t;
                const u = clamp((x - full) / (stem - full), 0, 1);
                return [x, sheer(x, y), wide * Math.pow(1 - Math.pow(u, 2.1), .85)];
            });
            return side.concat(side.slice(0, -1).reverse().map(([x, h, z]) => [x, h, -z]));
        };
        const block = (x0, x1, y0, y1, half) => new T.BoxGeometry(x1 - x0, y1 - y0, half * 2).translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
        const slab = (points, half) => new T.ExtrudeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))), { depth: half * 2, bevelEnabled: false }).translate(0, 0, -half);
        const beamAt = x => 4.6 * Math.pow(1 - Math.pow(clamp((x - 21) / 16.1, 0, 1), 2.1), .85);
        const panes = [];
        for (let i = 0; i < 22; i++) {
            const x = 2.2 + i * 1.5;
            const turn = Math.atan2(beamAt(x - .5) - beamAt(x + .5), 1);
            [1, -1].forEach(side => panes.push(new T.BoxGeometry(1.14, .95, .16).rotateY(side * turn).translate(x, sheer(x, 2.45), side * (beamAt(x) + .02))));
        }
        for (let i = 0; i < 18; i++) {
            [1, -1].forEach(side => panes.push(new T.BoxGeometry(1.14, .9, .16).translate(2 + i * 1.5, 4.72, side * 4.3)));
        }
        const hullParts = [
            tube(T, [ring(1.05, 4.5, 0, 35.2, 20), ring(2.4, 4.6, .15, 36.5, 21), ring(3.95, 4.6, .3, 38.7, 22)]),
            slab([[1, 3.9], [29.4, 3.9], [28.8, 5.5], [1, 5.5]], 4.3),
            block(.6, 29.2, 5.5, 5.74, 4.5),
            slab([[24, 5.74], [28.6, 5.74], [28.1, 7.5], [24, 7.5]], 2.5),
            block(23.6, 28.9, 7.5, 7.7, 2.8)
        ];
        const dark = [
            tube(T, [ring(-.4, 4.2, .1, 33.6, 18), ring(1.05, 4.52, -.02, 35.24, 20)]),
            slab([[25, 6.55], [28.42, 6.55], [28.22, 7.3], [25, 7.3]], 2.56)
        ].concat(panes);
        const rail = [4.3, -4.3].map(z => new T.BoxGeometry(11, .95, .14).translate(18.5, 6.22, z));
        const rafts = [0, 1, 2, 3, 4, 5, 6, 7].flatMap(i => [3.7, -3.7].map(z => new T.CylinderGeometry(.34, .34, .95, 8).rotateZ(Math.PI / 2).translate(2.2 + i * 1.12, 6.08, z)));
        const gear = [
            slab([[4.7, 5.74], [7.9, 5.74], [7.3, 7.9], [5.5, 7.5]], .9)
        ].concat(rail, rafts);
        return { hull: hullParts, dark, gear };
    }

    function grid(T, rows, cols, at) {
        const quads = [];
        for (let i = 0; i < rows; i++) {
            for (let j = 0; j < cols; j++) {
                const corners = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([v, u]) => at(v / rows, u / cols));
                quads.push([corners.map(corner => corner[0]), corners.map(corner => corner[1])]);
            }
        }
        return skin(T, quads);
    }

    function stadium(T) {
        const ball = 122.15;
        const cap = side => grid(T, 12, 22, (v, u) => {
            const a = Math.PI / 6 + v * Math.PI / 3;
            const x = Math.cos(a) * 100 * (u * 2 - 1);
            const z = Math.sin(a) * 100 * side;
            const y = Math.sqrt(ball * ball - x * x - z * z);
            return [[x, y - ball + 85, z], [x / ball, y / ball, z / ball]];
        });
        const arc = (half, foot, top) => {
            const r = (half * half + (top - foot) * (top - foot)) / (2 * (top - foot));
            const limit = Math.asin(half / r);
            return u => {
                const a = (u * 2 - 1) * limit;
                return [Math.sin(a) * r, top - r + Math.cos(a) * r, Math.sin(a), Math.cos(a)];
            };
        };
        const vault = (line, from, to) => grid(T, 1, 36, (v, u) => {
            const [x, y, nx, ny] = line(u);
            return [[x, y, from + (to - from) * v], [nx, ny, 0]];
        });
        const lip = (outer, inner, from, to) => grid(T, 1, 36, (v, u) => {
            const [x0, y0, nx, ny] = outer(u);
            const [x1, y1] = inner(u);
            const deep = Math.hypot(x1 - x0, y1 - y0) || .01;
            const len = Math.hypot(deep, to - from);
            const lean = (to - from) / len;
            return [[x0 + (x1 - x0) * v, y0 + (y1 - y0) * v, from + (to - from) * v], [nx * lean, ny * lean, deep / len]];
        });
        const shut = (outer, inner, z) => grid(T, 1, 36, (v, u) => {
            const [x0, y0] = outer(u);
            const [x1, y1] = inner(u);
            return [[x0 + (x1 - x0) * v, y0 + (y1 - y0) * v, z], [0, 0, -1]];
        });
        const ring = (r0, h0, r1, h1, from, to, steps) => grid(T, 1, steps || 2, (v, u) => {
            const a = (from + (to - from) * u) * Math.PI / 180;
            const len = Math.hypot(r1 - r0, h1 - h0);
            const r = r0 + (r1 - r0) * v;
            const out = (h1 - h0) / len;
            return [[Math.sin(a) * r, h0 + (h1 - h0) * v, Math.cos(a) * r], [Math.sin(a) * out, (r0 - r1) / len, Math.cos(a) * out]];
        });
        const rib = x => grid(T, 8, 1, (v, u) => {
            const px = x + (u - .5) * 1.1;
            const z = 52 + v * (Math.sqrt(10000 - px * px) - 52.5);
            const y = Math.sqrt(ball * ball - px * px - z * z);
            return [[px, y - ball + 85.35, z], [px / ball, y / ball, z / ball]];
        });
        const both = (from, to, draw) => [draw(from, to), draw(-to, -from)];
        const bay = (from, to, count, low, high) => Array.from({ length: count }, (unused, i) => {
            const step = (to - from) / count;
            return ring(103.5, low, 103.5, high, from + i * step + .35, from + (i + 1) * step - .35);
        });
        const slats = (from, to) => [4.5, 8.5, 12.5, 16.5].map(low => ring(103.5, low, 103.5, low + 1.7, from, to));

        const rear = arc(109, 38.5, 85.8);
        const front = arc(107, 38, 82.6);
        const under = arc(98, 37, 77.6);
        const flange = arc(88, 34, 75.5);
        const seat = arc(86.5, 33, 74.3);
        return {
            shell: [cap(1), cap(-1), vault(rear, 2, -50), vault(front, 50, 0), lip(under, flange, 48, 51.5), shut(rear, flange, -50), ring(111, 3, 103, 5.4, -62, 62, 30), ring(111, 1.2, 111, 3, -62, 62, 30), ring(103, 1.2, 111, 1.2, -62, 62, 30)],
            shade: [lip(front, under, 50, 48), lip(rear, front, 2, 1), ...[-66, -49.5, -33, -16.5, 0, 16.5, 33, 49.5, 66].map(rib)],
            wall: [
                ring(103, 0, 103, 32, -61, 61, 36), ring(103, 32, 98, 32, -61, 61, 36), ring(103, 0, 103, 32, 119, 241, 24), ring(103, 32, 98, 32, 119, 241, 24),
                ring(104.2, 21.6, 104.2, 23, -61, 61, 36), ring(104.2, 23, 103, 23, -61, 61, 36),
                ...[-1, 1].flatMap(side => [box(T, 11, 37.6, 104, side * 104.5, 0, 1), box(T, 17, 32, 104, side * 91, 0, 1)])
            ],
            pane: [
                lip(flange, seat, 50.4, 50.4), ring(100.8, 32, 100.8, 33.4, -60, 60, 36),
                ...bay(-11.5, 11.5, 3, 5.4, 18.4),
                ...both(28.5, 48.5, (from, to) => bay(from, to, 3, 4.6, 18.8)).flat(),
                ...both(21.5, 26.5, slats).flat(),
                ...both(54, 57, slats).flat(),
                ...[-1, 1].flatMap(side => [-34, -12, 10, 32].map(z => box(T, 1, 9, 13, side * 110, 9, z)))
            ],
            sign: [ring(111.4, 2.6, 111.4, 5.6, -11.5, 11.5, 4), ...both(29.5, 38, (from, to) => ring(103.8, 25.6, 103.8, 29.6, from, to)), ...both(39.5, 48, (from, to) => ring(103.8, 25.6, 103.8, 29.6, from, to))]
        };
    }

    function scenery(T) {
        const m = 15 / 553.3;
        const metres = points => points.map(point => point.map(v => v * m));
        const legs = [0, 1, 2].map(i => fin(T, metres([[0, 2, 31.5, 4.6], [8, 2, 28.6, 4.2], [20, 2, 26.2, 3.9], [40, 2, 24, 3.6], [70, 2, 22, 3.3], [110, 2, 20, 3], [160, 2, 17.8, 2.75], [220, 2, 15.3, 2.5], [280, 2, 12.7, 2.25], [333.5, 2, 10.6, 2.05]]), i * Math.PI * 2 / 3));
        const shaft = [
            flat(pole(T, 5.6 * m, 5.6 * m, 443 * m, 0, 0, 0, 6)),
            flat(pole(T, 19 * m, 17.5 * m, 6 * m, 0, 0, 0, 6)),
            flat(pole(T, 7.3 * m, 7.3 * m, 6 * m, 0, 366 * m, 0, 6)),
            spun(T, metres([[4, 333.6], [13, 333.2], [17.9, 333.2], [19.9, 333.7], [21.35, 335.15], [21.9, 337.1], [21.35, 339.05], [19.9, 340.5], [18.25, 341], [17, 341.1]]), 28, true),
            spun(T, metres([[17, 341.3], [21.6, 341.3], [22.6, 344.6], [23, 344.6], [23.5, 349.8], [23.5, 354.8], [23.2, 355.2], [23.2, 356], [17.2, 356], [17.2, 364.5], [16.6, 365.6], [8, 366.4], [4, 366.4]]), 28),
            spun(T, metres([[4, 441.5], [5.6, 442], [7.6, 444.4], [8.2, 445.6], [8.2, 447.4], [7.4, 448.2], [5.6, 450.6], [4.25, 451.8], [4.25, 487], [3.15, 489.6], [3.15, 503], [1.8, 505.4], [1.8, 522.5], [1.3, 524.4], [1.3, 539.5], [.95, 541], [0, 541]]), 16)
        ];
        const glazing = [
            spun(T, metres([[20.5, 341.6], [21.95, 341.6], [22.9, 344.3], [21, 344.3]]), 28),
            spun(T, metres([[22, 345.6], [23.5, 345.6], [23.75, 348.2], [22, 348.2]]), 28),
            spun(T, metres([[22, 350.4], [23.95, 350.4], [23.95, 353.6], [22, 353.6]]), 28),
            spun(T, metres([[7, 445.8], [8.55, 445.8], [8.55, 447.2], [7, 447.2]]), 16),
            spun(T, metres([[3, 487], [4.5, 487], [4.5, 489.6], [3, 489.6]]), 16),
            spun(T, metres([[2, 503], [3.35, 503], [3.35, 505.4], [2, 505.4]]), 16),
            spun(T, metres([[1, 522.5], [2, 522.5], [2, 524.4], [1, 524.4]]), 16),
            spun(T, metres([[0, 541], [1, 541], [.8, 552.4], [0, 553.3]]), 12)
        ].concat([0, 1, 2].map(i => box(T, .9 * m, 318 * m, 2.6 * m, 4.9 * m, 14 * m, 0).rotateY(Math.PI / 3 + i * Math.PI * 2 / 3)));
        legs.concat(shaft, glazing).forEach(part => part.rotateY(.5));
        const blocks = [[-3.2, -1, 1.7, 1.7, 7.6], [-5.2, .6, 1.5, 1.5, 5.4], [-1.7, 1.3, 1.3, 1.3, 4.2], [2.5, -1.2, 1.8, 1.6, 8.2], [4.6, -1.4, 1.4, 1.4, 6], [6.4, -.8, 1.6, 1.6, 4.6], [-7, -.6, 1.6, 1.4, 6.6], [8, .2, 1.2, 1.2, 3.6], [-4.4, 2.2, 1.2, 1.1, 2.8], [1.2, -2.4, 1.5, 1.5, 6.8]];
        const towers = [];
        blocks.forEach(([x, z, w, d, h], i) => {
            towers.push(office(T, w, h, d, x, z));
            if (i % 2 === 0) towers.push(box(T, w * .62, .8, d * .62, x, h, z));
            if (i % 3 === 0) towers.push(pole(T, .05, .03, 1.5, x, h + (i % 2 === 0 ? .8 : 0), z, 4));
        });
        const arena = stadium(T);
        Object.values(arena).flat().forEach(part => put(part, 3.15, 0, 2.7, -.3, m));

        const isles = [[.2, .4, 3.3, 1.9, 1, .3], [2.7, -3.5, 2.3, 1.3, 4, .27], [-2.3, 3.9, 2.5, 1.4, 7, .24], [-4, -2.3, 1.2, .8, 9, .33]];
        const land = isles.map(([x, z, rx, rz, seed, depth]) => isle(T, x, z, rx, rz, seed, depth));
        const rim = isles.map(([x, z, rx, rz, seed]) => isle(T, x, z, rx + .42, rz + .36, seed, .1));
        const green = [[-1.9, .5, 1.05], [-.7, -.5, .9], [.5, .9, 1.15], [1.6, -.2, 1], [2.5, .7, .85], [-.3, 1.3, .8], [2.1, -3.4, 1], [3.2, -3.8, .9], [3.6, -3.1, .75], [-4, -2.3, .85], [-4.1, 3.7, .7]].flatMap(([x, z, size], i) => leafy(T, x, z, size, i * 1.7));
        const dock = [put(arch(T, 1.7, .35, .28), 1.95, .26, -1.65, .905)].concat(boat(T, 2.3, 3.3, .6, .3));
        const liner = cruiser(T);
        Object.values(liner).flat().forEach(part => put(part.translate(-19, 0, 0), 1.3, 0, 3.3, .22, .085));

        const peak = rock(T, [[4.6, 0], [4, 1.6], [3.1, 3.6], [2.1, 5.8], [1.2, 7.6], [.75, 8.7], [.52, 9.2], [0, 9.3]], 9, .22, 3);
        const pleats = [8, 19.5].map(y => Array.from({ length: 24 }, (unused, i) => {
            const a = i / 24 * Math.PI * 2;
            const r = i % 2 ? 1 : .92;
            return [Math.cos(a) * 2.95 * r, y, Math.sin(a) * 2.2 * r];
        }));
        const cape = [[1.3, 34.1], [2.6, 33.6], [11, 32.5], [11, 31.3], [8.7, 28.4], [3.3, 27.8]];
        const wings = new T.ExtrudeGeometry(new T.Shape(cape.concat(cape.slice().reverse().map(([x, y]) => [-x, y])).map(([x, y]) => new T.Vector2(x, y))), { depth: 2.1, bevelEnabled: false }).translate(0, 0, -1.05);
        const stand = part => put(part, 0, 9.2, 0, .5, .09);
        const christ = [
            tube(T, pleats),
            spun(T, [[2.6, 17.4], [3.5, 17.4], [3.5, 18], [3.45, 27.5], [3.3, 31], [2.7, 33], [1.5, 33.9], [1.05, 34.3], [1.05, 35], [0, 35]], 20, true).scale(1, 1, .72),
            wings,
            box(T, 1.85, 18.6, 2.2, -2.83, 13.6, .9),
            beam(T, [2.9, 31.2, 1.45], [.35, 25.35, 2.6], .4),
            beam(T, [.35, 25.35, 2.6], [-2.2, 19.5, 2.05], .4),
            new T.SphereGeometry(1, 10, 8).scale(1.36, 1.95, 1.5).rotateX(.12).translate(0, 36.05, .4),
            new T.SphereGeometry(1, 10, 8).scale(1.58, 1.8, 1.35).translate(0, 35.45, -.35),
            new T.SphereGeometry(1, 8, 6).scale(1.65, .42, .8).translate(12.6, 31.95, 0),
            new T.SphereGeometry(1, 8, 6).scale(1.65, .42, .8).translate(-12.6, 31.95, 0)
        ].map(stand);
        const plinth = [flat(pole(T, 4.75, 4.5, 7.2, 0, 0, 0, 8)), flat(pole(T, 4.1, 4.1, .8, 0, 7.2, 0, 8))].map(part => stand(part.rotateY(Math.PI / 8)));

        const loaf = rock(T, [[2.5, 0], [2.45, 1.4], [2.25, 3.2], [1.9, 4.8], [1.35, 6.1], [.7, 6.9], [0, 7.15]], 10, .12, 7).scale(1.15, 1, .9);
        const urca = rock(T, [[2.6, 0], [2.4, 1], [1.9, 2.2], [1.1, 3], [0, 3.3]], 9, .14, 11).translate(-3.8, 0, .7);
        const cable = [beam(T, [-3.8, 3.3, .7], [-.5, 6.8, .1], .03), box(T, .34, .24, .22, -2.3, 4.72, .43)];

        const sand = [];
        const edge = [];
        for (let i = 0; i <= 14; i++) {
            const a = -1.1 + i / 14 * 2.2;
            sand.push([Math.sin(a) * 5.4, Math.cos(a) * 5.4 - 5]);
            edge.unshift([Math.sin(a) * 4, Math.cos(a) * 4 - 5]);
        }
        const shore = [plate(T, sand.concat(edge), .12)];
        const palms = [[-3.6, 2.6, 1, 0], [-1.4, 4, 1.2, 2], [1.2, 4.2, 1, 4], [3.4, 2.9, 1.15, 1], [-4.6, .6, .9, 3], [4.5, .8, .95, 5]].flatMap(([x, z, size, turn]) => palm(T, x, -z + 5 - 5.4, size, turn));
        const shade = [[-2.4, 2.2], [-.2, 3.2], [2.2, 2.6], [3.6, 1.2]].flatMap(([x, z]) => parasol(T, x, -z + 5 - 5.4 + 1.3));

        const water = spots => spots.map(([x, z, length, turn]) => wave(T, x, z, length, turn));
        return {
            skyline: [{ geo: fuse(T, legs.concat(shaft)), tone: 'gold', edge: .03 }, { geo: fuse(T, glazing), tone: 'glass', edge: .02 }, { geo: fuse(T, towers), tone: 'stone', kind: 4 }, { geo: fuse(T, arena.shell), tone: 'shell', edge: .042 }, { geo: fuse(T, arena.shade), tone: 'stone', edge: .001 }, { geo: fuse(T, arena.wall), tone: 'stone', edge: .042 }, { geo: fuse(T, arena.pane), tone: 'pane', edge: .001 }, { geo: fuse(T, arena.sign), tone: 'glass', edge: .001 }],
            islands: [{ geo: fuse(T, rim), tone: 'peach' }, { geo: fuse(T, land.concat(dock)), tone: 'stone' }, { geo: fuse(T, green), tone: 'amber' }],
            harbour: [{ geo: fuse(T, water([[-3, 3, 3, .2], [2.4, -1, 3.4, -.1], [-1.4, -5, 2.8, .3], [3.6, 5, 2.6, 0], [-4.4, -9, 3, -.2]]).concat(boat(T, -3.4, -2, 1, .5), boat(T, 3.2, -7, .8, -.4))), tone: 'stone' }, { geo: fuse(T, liner.hull), tone: 'shell', edge: .028 }, { geo: fuse(T, liner.dark), tone: 'pane', edge: .001 }, { geo: fuse(T, liner.gear), tone: 'gold', edge: .014 }],
            corcovado: [{ geo: fuse(T, [peak]), tone: 'stone' }, { geo: fuse(T, christ), tone: 'gold', edge: .02 }, { geo: fuse(T, plinth), tone: 'amber', edge: .03 }],
            sugarloaf: [{ geo: fuse(T, [loaf, urca]), tone: 'stone' }, { geo: fuse(T, cable), tone: 'gold' }],
            beach: [{ geo: fuse(T, shore), tone: 'amber' }, { geo: fuse(T, palms.concat(shade)), tone: 'gold' }],
            bay: [{ geo: fuse(T, water([[-2.6, 4, 3.2, .1], [2.8, 1, 3, -.2], [-1, -3, 3.4, .25], [3.4, -6, 2.6, 0], [-3.8, -8, 2.8, -.15]]).concat(boat(T, 2.6, 4.4, .9, -.5), boat(T, -3, -5.6, 1, .6))), tone: 'stone' }]
        };
    }

    function material(T, cache, tone, kind, line, edge) {
        const key = `${tone}${kind}${line}${edge}`;
        if (cache[key]) return cache[key];
        const c = TONES[tone].map(hex => new T.Vector3(...rgb(hex)));
        cache[key] = new T.ShaderMaterial({
            vertexShader: VERT,
            fragmentShader: FRAG,
            side: line ? T.BackSide : T.FrontSide,
            uniforms: {
                uA: { value: c[0] },
                uB: { value: c[1] },
                uC: { value: c[2] },
                uInk: { value: c[3] },
                uKind: { value: kind },
                uLine: { value: line },
                uGrow: { value: line ? edge || .06 : 0 },
                uPaper: s.shared.uPaper,
                uView: s.shared.uView,
                uNear: s.shared.uWideNear,
                uFar: s.shared.uWideFar
            }
        });
        return cache[key];
    }

    function populate(T) {
        const cache = {};
        const length = s.total * STEP + 70;
        const kit = scenery(T);
        PLACES.forEach(([name, bx, bz, flip]) => {
            const group = new T.Group();
            kit[name].forEach(piece => {
                const mesh = new T.Mesh(piece.geo, material(T, cache, piece.tone, piece.kind || 0, 0));
                mesh.add(new T.Mesh(piece.geo, material(T, cache, piece.tone, piece.kind || 0, 1, piece.edge)));
                group.add(mesh);
            });
            s.sets.push({ group, bx, bz, flip });
            s.scene.add(group);
        });

        const cols = 46;
        const gap = 1.5;
        const rows = Math.ceil((length + 20) / gap);
        const pts = new Float32Array(cols * rows * 3);
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const o = (r * cols + c) * 3;
                pts[o] = (c - cols / 2 + (r % 2 ? .5 : 0)) * gap;
                pts[o + 1] = FLOOR;
                pts[o + 2] = 20 - r * gap;
            }
        }
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(pts, 3));
        s.floor = new T.Points(geo, new T.ShaderMaterial({
            vertexShader: DOT_VERT,
            fragmentShader: DOT_FRAG,
            transparent: true,
            depthWrite: false,
            uniforms: {
                uInk: { value: new T.Vector3(...rgb('#e6cba3')) },
                uSize: { value: 60 },
                uNear: s.shared.uNear,
                uFar: s.shared.uFar
            }
        }));
        s.floor.frustumCulled = false;
        s.scene.add(s.floor);
    }

    function resize() {
        if (!s.ok) return;
        const w = window.innerWidth;
        const h = window.innerHeight;
        const ratio = Math.min(window.devicePixelRatio || 1, w < 860 ? 1.75 : 2) * s.quality;
        s.renderer.setPixelRatio(ratio);
        s.renderer.setSize(w, h, false);
        s.shared.uView.value.set(w * ratio, h * ratio);
        s.camera.aspect = w / h;
        s.camera.updateProjectionMatrix();
        s.ax = clamp(w / h / 1.6, .5, 1);
        const fit = .6 + (s.ax - .5) * .8;
        s.sets.forEach(set => {
            set.group.position.set(set.bx * s.ax, FLOOR, set.bz);
            set.group.scale.set(set.flip * fit, fit, fit);
        });
        s.floor.material.uniforms.uSize.value = .085 * h * ratio / (2 * Math.tan(FOV * Math.PI / 360));
        const to = station(s.index);
        if (s.tween) s.tween.to = to;
        else s.cam = to;
    }

    function frame(now) {
        if (s.off) return;
        requestAnimationFrame(frame);
        if (document.hidden) return;
        const real = clamp((now - s.last) / 1000 || .016, .001, 1);
        const dt = Math.min(real, .05);
        s.last = now;
        s.load += Math.min(real, .25);
        if (++s.ticks === 30) {
            const slow = s.load / 30 > .05;
            s.load = 0;
            s.ticks = 0;
            if (slow && s.quality > .5) {
                s.quality = Math.max(.5, s.quality * .72);
                resize();
            } else if (slow && ++s.strikes > 3) {
                s.off = true;
                document.documentElement.classList.remove('has-env');
                return;
            } else if (!slow) {
                s.strikes = 0;
            }
        }
        const live = s.calm ? 0 : 1;
        s.time += dt * live;
        const t = s.time;

        if (s.tween) {
            const w = s.tween;
            w.t = Math.min(1, w.t + real / w.dur);
            const e = ease(w.t);
            const arc = Math.sin(Math.PI * e);
            ['x', 'y', 'z', 'yaw', 'pitch'].forEach(key => { s.cam[key] = w.from[key] + (w.to[key] - w.from[key]) * e; });
            s.cam.roll = arc * w.roll;
            s.cam.fov = FOV + arc * w.punch;
            if (w.t === 1) s.tween = null;
        }

        s.sx += (s.mx - s.sx) * Math.min(1, dt * 3);
        s.sy += (s.my - s.sy) * Math.min(1, dt * 3);
        const c = s.cam;
        s.camera.position.set(c.x + s.sx * .7, c.y - s.sy * .45 + Math.sin(t * .4) * .12, c.z + 6);
        s.camera.rotation.set(c.pitch - s.sy * .02, c.yaw - s.sx * .035, c.roll);
        if (Math.abs(s.camera.fov - c.fov) > .01) {
            s.camera.fov = c.fov;
            s.camera.updateProjectionMatrix();
        }

        s.sets.forEach(set => { set.group.visible = set.bz - 10 < c.z + 6.5 && set.bz + 10 > c.z - 86; });
        s.renderer.render(s.scene, s.camera);
    }

    function build(T, canvas) {
        s.T = T;
        s.renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
        s.renderer.setClearColor(0x000000, 0);
        s.renderer.outputColorSpace = T.LinearSRGBColorSpace;
        s.scene = new T.Scene();
        s.camera = new T.PerspectiveCamera(FOV, 1, .5, 90);
        s.camera.rotation.order = 'YXZ';
        s.shared = {
            uPaper: { value: new T.Vector3(...PAPER) },
            uView: { value: new T.Vector2(1, 1) },
            uNear: { value: 5 },
            uFar: { value: 42 },
            uWideNear: { value: 10 },
            uWideFar: { value: 84 }
        };
        populate(T);
        s.ok = true;
        resize();
        s.cam = station(s.index);
        window.addEventListener('resize', resize);
        canvas.addEventListener('webglcontextlost', e => {
            e.preventDefault();
            document.documentElement.classList.remove('has-env');
        });
        canvas.addEventListener('webglcontextrestored', () => document.documentElement.classList.add('has-env'));
        requestAnimationFrame(frame);
    }

    return {
        init(canvas, total) {
            s.total = total || s.total;
            return import(SOURCE).then(T => {
                build(T, canvas);
                return T;
            }).catch(() => false);
        },
        go(index, instant) {
            s.index = index;
            if (!s.ok) return;
            const to = station(index);
            if (instant || s.calm) {
                s.tween = null;
                s.cam = to;
                return;
            }
            const from = { ...s.cam };
            const span = Math.abs(to.z - from.z);
            s.tween = {
                from,
                to,
                t: 0,
                dur: clamp(1.05 + span * .012, 1.1, 2.4),
                roll: clamp((to.x - from.x) * -.02 + (to.yaw - from.yaw) * .35, -.08, .08),
                punch: Math.min(8, span * .4)
            };
        },
        point(x, y) {
            s.mx = x;
            s.my = y;
        },
        calm(on) { s.calm = on; }
    };
})();
