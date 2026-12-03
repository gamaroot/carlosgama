const Env = (() => {
    const STEP = 9;
    const FOV = 55;
    const SOURCE = 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.min.js';
    const PAPER = [252 / 255, 251 / 255, 248 / 255];
    const FLOOR = -6.2;
    const TONES = {
        peach: ['#fdf8ee', '#faeeda', '#f5e1c4', '#e9cda4'],
        amber: ['#fdefd2', '#fbe2b4', '#f7d192', '#ebb565'],
        stone: ['#fbf3e4', '#f5e6cd', '#ecd5b0', '#dcb682'],
        gold: ['#fde9c0', '#f9d594', '#f2bf68', '#e0a03c']
    };
    const PLACES = [
        ['skyline', 12.5, -21, 1, 9, 6, 1],
        ['islands', -10.5, -16, 1, 6, 7, 0],
        ['harbour', 0, -19, 1, 0, 0, 0],
        ['corcovado', 13, -109, -1, 6, 6, 1],
        ['sugarloaf', -12.5, -104, -1, 7, 5, 1],
        ['beach', 9.5, -97, -1, 5, 6, 0],
        ['bay', 0, -101, 1, 0, 0, 0],
        ['skyline', -12.5, -163, -1, 9, 6, 1],
        ['islands', 10.5, -157, -1, 6, 7, 0],
        ['harbour', 0, -160, -1, 0, 0, 0]
    ];

    const VERT = `
uniform float uGrow;
uniform float uNear;
uniform float uFar;
attribute vec3 onormal;
varying vec3 vN;
varying vec3 vO;
varying vec3 vP;
varying float vFog;
void main() {
    vec4 mv = modelViewMatrix * vec4(position + onormal * uGrow, 1.0);
    vN = normalMatrix * normal;
    vO = normal;
    vP = position;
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
varying vec3 vO;
varying vec3 vP;
varying float vFog;
float box(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float dotAt(vec2 p, vec2 c, float r) {
    return 1.0 - smoothstep(r - 0.014, r + 0.014, length(p - c));
}
float pip(vec2 p, vec2 c, vec2 r) {
    vec2 q = abs(p - c) / r;
    return 1.0 - smoothstep(0.92, 1.0, q.x + q.y);
}
void main() {
    float d = dot(normalize(vN), normalize(vec3(-0.5, 0.75, 0.45)));
    vec3 c = mix(uC, uB, smoothstep(-0.12, -0.06, d));
    c = mix(c, uA, smoothstep(0.42, 0.48, d));
    float m = 0.0;
    if (abs(vO.z) > 0.9) {
        vec2 p = vP.xy;
        if (uKind > 0.5 && uKind < 1.5) {
            m = 1.0 - smoothstep(0.012, 0.03, abs(box(p, vec2(0.43, 0.86), 0.09)));
            m = max(m, 1.0 - smoothstep(0.0, 0.014, box(p + vec2(0.0, 0.95), vec2(0.13, 0.02), 0.02)));
        } else if (uKind > 1.5 && uKind < 2.5) {
            m = pip(p, vec2(0.0), vec2(0.27, 0.4));
            m = max(m, pip(p, vec2(-0.45, 0.72), vec2(0.085, 0.12)));
            m = max(m, pip(p, vec2(0.45, -0.72), vec2(0.085, 0.12)));
        } else if (uKind > 2.5 && uKind < 3.5) {
            m = 1.0 - smoothstep(0.0, 0.014, box(p, vec2(0.36, 0.022), 0.02));
            m = max(m, dotAt(p, vec2(-0.2, 0.72), 0.085));
            m = max(m, dotAt(p, vec2(0.0, 0.5), 0.085));
            m = max(m, dotAt(p, vec2(0.2, 0.28), 0.085));
            m = max(m, dotAt(p, vec2(-0.2, -0.3), 0.085));
            m = max(m, dotAt(p, vec2(0.2, -0.7), 0.085));
        }
    }
    if (uKind > 3.5 && abs(vO.y) < 0.5) {
        vec2 g = (abs(vO.x) > 0.5 ? vP.zy : vP.xy) * vec2(2.7, 1.9);
        vec2 f = abs(fract(g) - 0.5);
        m = (1.0 - smoothstep(0.2, 0.27, f.x)) * (1.0 - smoothstep(0.26, 0.33, f.y)) * 0.6;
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
        items: [],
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
        total: 18
    };

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

    function rng(seed) {
        return () => {
            seed = seed + 0x6D2B79F5 | 0;
            let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }

    function station(i) {
        return {
            x: Math.sin(i * 1.7) * 2.4 * s.ax,
            y: Math.sin(i * 1.1 + 1) * 1.1,
            z: -i * STEP,
            yaw: Math.sin(i * 2.3) * .14,
            pitch: -.05 + Math.sin(i * 1.9) * .03,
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

    function extrude(T, shapes, depth, curve) {
        const g = new T.ExtrudeGeometry(shapes, { depth, bevelEnabled: false, curveSegments: curve || 10 });
        g.translate(0, 0, -depth / 2);
        return hull(T, g);
    }

    function slab(T, w, h, r, depth) {
        const sh = new T.Shape();
        const x = -w / 2;
        const y = -h / 2;
        sh.moveTo(x + r, y);
        sh.lineTo(x + w - r, y);
        sh.quadraticCurveTo(x + w, y, x + w, y + r);
        sh.lineTo(x + w, y + h - r);
        sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        sh.lineTo(x + r, y + h);
        sh.quadraticCurveTo(x, y + h, x, y + h - r);
        sh.lineTo(x, y + r);
        sh.quadraticCurveTo(x, y, x + r, y);
        return extrude(T, sh, depth, 6);
    }

    function gear(T, teeth) {
        const sh = new T.Shape();
        const pitch = Math.PI * 2 / teeth;
        const profile = [[.78, -.25], [1, -.13], [1, .13], [.78, .25], [.78, .5]];
        for (let i = 0; i < teeth; i++) {
            profile.forEach(([r, o], j) => {
                const a = (i + o) * pitch;
                const x = Math.cos(a) * r;
                const y = Math.sin(a) * r;
                if (i + j === 0) sh.moveTo(x, y);
                else sh.lineTo(x, y);
            });
        }
        sh.closePath();
        const hole = new T.Path();
        hole.absarc(0, 0, .34, 0, Math.PI * 2, true);
        sh.holes.push(hole);
        return extrude(T, sh, .36, 16);
    }

    function bar(T, x1, y1, x2, y2, w) {
        const a = Math.atan2(y2 - y1, x2 - x1);
        const pts = [];
        for (let i = 0; i <= 8; i++) {
            const b = a - Math.PI / 2 + Math.PI * i / 8;
            pts.push(new T.Vector2(x2 + Math.cos(b) * w, y2 + Math.sin(b) * w));
        }
        for (let i = 0; i <= 8; i++) {
            const b = a + Math.PI / 2 + Math.PI * i / 8;
            pts.push(new T.Vector2(x1 + Math.cos(b) * w, y1 + Math.sin(b) * w));
        }
        return new T.Shape(pts);
    }

    function polygon(T, count, outer, inner, turn) {
        const pts = [];
        for (let i = 0; i < count; i++) {
            const r = inner && i % 2 ? inner : outer;
            const a = turn + i * Math.PI * 2 / count;
            pts.push(new T.Vector2(Math.cos(a) * r, Math.sin(a) * r));
        }
        return new T.Shape(pts);
    }

    function library(T) {
        const nut = polygon(T, 6, 1, 0, 0);
        const bore = new T.Path();
        bore.absarc(0, 0, .5, 0, Math.PI * 2, true);
        nut.holes.push(bore);
        return [
            { geo: gear(T, 10), kind: 0, weight: 3, spin: .5 },
            { geo: gear(T, 7), kind: 0, weight: 1.5, spin: -.8 },
            { geo: hull(T, new T.BoxGeometry(1.4, 1.4, 1.4)), kind: 0, weight: 2.4, spin: 0 },
            { geo: slab(T, 1.12, 2.12, .2, .16), kind: 1, weight: 2, spin: 0 },
            { geo: slab(T, 1.36, 1.96, .14, .07), kind: 2, weight: 2.2, spin: 0 },
            { geo: slab(T, 1, 2, .14, .26), kind: 3, weight: 2, spin: 0 },
            { geo: extrude(T, [bar(T, -.95, 0, -.42, .62, .09), bar(T, -.95, 0, -.42, -.62, .09), bar(T, -.16, -.78, .16, .78, .09), bar(T, .95, 0, .42, .62, .09), bar(T, .95, 0, .42, -.62, .09)], .18), kind: 0, weight: 2, spin: 0 },
            { geo: extrude(T, polygon(T, 8, 1, .36, Math.PI / 2), .24), kind: 0, weight: 1.4, spin: .3 },
            { geo: extrude(T, nut, .5, 14), kind: 0, weight: 1, spin: .25 },
            { geo: hull(T, new T.TorusGeometry(.78, .27, 12, 36)), kind: 0, weight: 1, spin: 0 },
            { geo: extrude(T, [bar(T, -.62, 0, .62, 0, .2), bar(T, 0, -.62, 0, .62, .2)], .3), kind: 0, weight: 1.5, spin: .2 }
        ];
    }

    function fuse(T, parts) {
        const chunks = parts.map(part => (part.index ? part.toNonIndexed() : part));
        const count = chunks.reduce((sum, g) => sum + g.attributes.position.count, 0);
        const pos = new Float32Array(count * 3);
        const nor = new Float32Array(count * 3);
        let at = 0;
        chunks.forEach(g => {
            pos.set(g.attributes.position.array, at);
            nor.set(g.attributes.normal.array, at);
            at += g.attributes.position.count * 3;
        });
        const out = new T.BufferGeometry();
        out.setAttribute('position', new T.BufferAttribute(pos, 3));
        out.setAttribute('normal', new T.BufferAttribute(nor, 3));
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

    function tree(T, x, z, size) {
        return [put(pole(T, .08, .06, .6, 0, 0, 0, 5), x, 0, z, 0, size), put(new T.ConeGeometry(.46, 1.3, 7).translate(0, 1.2, 0), x, 0, z, 0, size)];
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

    function scenery(T) {
        const tower = rock(T, [[1, 0], [.62, .9], [.44, 2.4], [.34, 8.6], [.34, 8.9], [1.05, 9.15], [1.18, 9.45], [1.12, 9.85], [.72, 10.2], [.42, 10.35], [.32, 11.9], [.5, 12], [.5, 12.35], [.26, 12.5], [.12, 12.8], [.05, 15], [0, 15.05]], 12, 0, 0);
        const blocks = [[-3.2, -1, 1.7, 1.7, 7.6], [-5.2, .6, 1.5, 1.5, 5.4], [-1.7, 1.3, 1.3, 1.3, 4.2], [2.6, -.6, 1.8, 1.6, 8.2], [4.6, .8, 1.4, 1.4, 6], [6.4, -.8, 1.6, 1.6, 4.6], [-7, -.6, 1.6, 1.4, 6.6], [3.5, 2, 1.2, 1.2, 3.2], [-4.4, 2.2, 1.2, 1.1, 2.8], [1.2, -2.4, 1.5, 1.5, 6.8]];
        const towers = [];
        blocks.forEach(([x, z, w, d, h], i) => {
            towers.push(box(T, w, h, d, x, 0, z));
            if (i % 2 === 0) towers.push(box(T, w * .62, .8, d * .62, x, h, z));
            if (i % 3 === 0) towers.push(pole(T, .05, .03, 1.5, x, h + (i % 2 === 0 ? .8 : 0), z, 4));
        });
        const dome = [pole(T, 2, 2, .5, .4, 0, 3.4, 18), new T.SphereGeometry(1.94, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .55, 1).translate(.4, .5, 3.4)];

        const isle = (x, z, rx, rz) => pole(T, 1.06, 1, .3, 0, 0, 0, 16).scale(rx, 1, rz).translate(x, 0, z);
        const land = [isle(0, 0, 3.4, 2.2), isle(-2.6, 3.4, 2.2, 1.5), isle(2.2, -3.6, 2.6, 1.6)];
        const green = [[-1.6, .4, 1.1], [-.4, -.8, .9], [.9, .5, 1.2], [1.9, -.5, .8], [-3.2, 3.2, 1], [-2, 3.9, .8], [1.4, -3.4, 1], [2.9, -3.9, 1.15], [3.4, -3, .8]].flatMap(([x, z, size]) => tree(T, x, z, size));
        const light = [pole(T, .26, .17, 1.7, -.2, .3, 1.1, 8), pole(T, .26, .26, .1, -.2, 2, 1.1, 8), new T.ConeGeometry(.2, .36, 8).translate(-.2, 2.28, 1.1)];

        const peak = rock(T, [[4.6, 0], [4, 1.6], [3.1, 3.6], [2.1, 5.8], [1.2, 7.6], [.55, 8.8], [.3, 9.3], [0, 9.35]], 9, .22, 3);
        const half = [[.11, 0], [.085, .7], [.47, .745], [.48, .8], [.1, .855], [.045, .875]];
        const robe = new T.Shape(half.concat(half.slice().reverse().map(([x, y]) => [-x, y])).map(([x, y]) => new T.Vector2(x, y)));
        const head = new T.Shape();
        head.absarc(0, .935, .07, 0, Math.PI * 2, false);
        const figure = new T.ExtrudeGeometry([robe, head], { depth: .12, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -.06);
        const christ = [put(figure, 0, 9.8, 0, .5, 2.7), box(T, .5, .5, .5, 0, 9.3, 0)];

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
            skyline: [{ geo: fuse(T, [tower]), tone: 'gold' }, { geo: fuse(T, towers), tone: 'stone', kind: 4 }, { geo: fuse(T, dome), tone: 'stone' }],
            islands: [{ geo: fuse(T, land.concat(light)), tone: 'stone' }, { geo: fuse(T, green), tone: 'amber' }],
            harbour: [{ geo: fuse(T, water([[-3, 3, 3, .2], [2.4, -1, 3.4, -.1], [-1.4, -5, 2.8, .3], [3.6, 5, 2.6, 0], [-4.4, -9, 3, -.2]]).concat(boat(T, -3.4, -2, 1, .5), boat(T, 3.2, -7, .8, -.4), box(T, 1.9, .34, .7, 1.6, 0, 3.4), box(T, 1.2, .3, .5, 1.5, .34, 3.4))), tone: 'stone' }],
            corcovado: [{ geo: fuse(T, [peak]), tone: 'stone' }, { geo: fuse(T, christ), tone: 'gold' }],
            sugarloaf: [{ geo: fuse(T, [loaf, urca]), tone: 'stone' }, { geo: fuse(T, cable), tone: 'gold' }],
            beach: [{ geo: fuse(T, shore), tone: 'amber' }, { geo: fuse(T, palms.concat(shade)), tone: 'gold' }],
            bay: [{ geo: fuse(T, water([[-2.6, 4, 3.2, .1], [2.8, 1, 3, -.2], [-1, -3, 3.4, .25], [3.4, -6, 2.6, 0], [-3.8, -8, 2.8, -.15]]).concat(boat(T, 2.6, 4.4, .9, -.5), boat(T, -3, -5.6, 1, .6))), tone: 'stone' }]
        };
    }

    function material(T, cache, tone, kind, line, wide) {
        const key = `${tone}${kind}${line}${wide}`;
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
                uGrow: { value: line ? (wide ? .06 : .04) : 0 },
                uPaper: s.shared.uPaper,
                uView: s.shared.uView,
                uNear: wide ? s.shared.uWideNear : s.shared.uNear,
                uFar: wide ? s.shared.uWideFar : s.shared.uFar
            }
        });
        return cache[key];
    }

    function populate(T) {
        const rand = rng(57);
        const lib = library(T);
        const total = lib.reduce((sum, item) => sum + item.weight, 0);
        const cache = {};
        const length = s.total * STEP + 70;
        const count = Math.round(length / 2.4);
        for (let i = 0; i < count; i++) {
            let pick = rand() * total;
            const def = lib.find(item => (pick -= item.weight) < 0) || lib[0];
            const angle = rand() * Math.PI * 2;
            const radius = 6.6 + Math.pow(rand(), 1.3) * 11;
            const tone = radius > 11 && rand() < .3 ? 'amber' : 'peach';
            const mesh = new T.Mesh(def.geo, material(T, cache, tone, def.kind, 0));
            mesh.add(new T.Mesh(def.geo, material(T, cache, tone, def.kind, 1)));
            const size = .5 + rand() * .7 + (radius > 12 && rand() < .3 ? .8 : 0);
            mesh.scale.setScalar(size);
            mesh.rotation.set(rand() * 6.28, rand() * 6.28, rand() * 6.28);
            const bx = Math.cos(angle) * radius;
            const by = Math.max(-4.4, Math.sin(angle) * radius * .62);
            const bz = 14 - (i + rand()) * (length / count);
            const spin = [rand(), rand(), rand(), rand(), rand()];
            if (PLACES.some(place => place[4] && Math.abs(bx - place[1]) < place[4] && Math.abs(bz - place[2]) < place[5] + 2 && (place[6] || by < -1))) continue;
            s.items.push({
                mesh,
                bx,
                by,
                bz,
                wx: (spin[0] - .5) * .22,
                wy: (spin[1] - .5) * .22,
                wz: def.spin ? def.spin * (.6 + spin[2] * .8) : (spin[2] - .5) * .16,
                phase: spin[3] * 6.28,
                drift: .16 + spin[4] * .22
            });
            s.scene.add(mesh);
        }

        const kit = scenery(T);
        PLACES.forEach(([name, bx, bz, flip]) => {
            const group = new T.Group();
            kit[name].forEach(piece => {
                const mesh = new T.Mesh(piece.geo, material(T, cache, piece.tone, piece.kind || 0, 0, 1));
                mesh.add(new T.Mesh(piece.geo, material(T, cache, piece.tone, piece.kind || 0, 1, 1)));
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
        s.items.forEach(item => { item.mesh.position.x = item.bx * s.ax; });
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

        const near = c.z + .5;
        const far = c.z - 60;
        s.items.forEach(item => {
            const mesh = item.mesh;
            mesh.visible = item.bz < near && item.bz > far;
            if (!mesh.visible) return;
            mesh.rotation.x += item.wx * dt * live;
            mesh.rotation.y += item.wy * dt * live;
            mesh.rotation.z += item.wz * dt * live;
            mesh.position.y = item.by + Math.sin(t * item.drift * 2 + item.phase) * .28;
        });
        s.sets.forEach(set => { set.group.visible = set.bz - 10 < near + 6 && set.bz + 10 > c.z - 86; });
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
        s.items.forEach(item => { item.mesh.position.set(item.bx, item.by, item.bz); });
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
                return true;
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
