const Env = (() => {
    const STEP = 9;
    const HOLDS = [8, 15, 16];
    const FOV = 55;
    const SOURCE = 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.min.js';
    const FLOOR = -6.2;
    const TONES = {
        peach: ['#fdf8ee', '#faeeda', '#f5e1c4', '#e9cda4'],
        amber: ['#fdefd2', '#fbe2b4', '#f7d192', '#ebb565'],
        stone: ['#fbf3e4', '#f5e6cd', '#ecd5b0', '#dcb682'],
        gold: ['#fde9c0', '#f9d594', '#f2bf68', '#e0a03c'],
        glass: ['#f4bd62', '#eaa53c', '#d98d22', '#bd7410'],
        shell: ['#fffdf8', '#fcf4e4', '#f2e0c0', '#d9b27c'],
        leaf: ['#d9e6bd', '#bdd399', '#9dbb78', '#76965a'],
        lawn: ['#e3ebca', '#d2dfb2', '#b8cb93', '#93a973'],
        forest: ['#c3d7a2', '#a2bf80', '#80a263', '#62834b'],
        frond: ['#c8dba0', '#a4c277', '#82a659', '#5f8140'],
        blade: ['#b7cf8d', '#93b567', '#73994c', '#557637'],
        pane: ['#dfbd89', '#d6b079', '#cba269', '#bd9156']
    };
    const PLACES = [
        ['skyline', 12.5, -21, 1],
        ['islands', -4.3, -8.5, 1],
        ['corcovado', 13, -118, -1],
        ['sugarloaf', -10.5, -143, 1],
        ['beach', 9.5, -106, -1],
        ['skyline', -12.5, -190, -1],
        ['islands', 5.9, -203, -1]
    ];
    const METRE = .266;
    const SHADE = { tall: 2.15, joint: 1.3, half: .98, rise: .36, bend: .86, hem: .13, fold: .045, cloth: .012, rod: .018 };
    const ROOM = { skyline: [10, 6.5], corcovado: [5.6, 5.6], sugarloaf: [12, 9, -6, -2], beach: [7, 7, .7, 2] };
    const WATER = [[9.5, -106, 12, 5, 16, 4.6], [-10.5, -143, -16.5, 8.5, 18, 5.2]];
    const MAST = '#ff4a35';
    const LAMPS = {
        skyline: [
            { spot: [0, 15.05, 0], size: .62, colour: MAST, mode: 2 },
            { spot: [-3.2, 9.9, -1], size: .3, colour: MAST, mode: 2, phase: 1.3 },
            { spot: [2.5, 9.7, -1.2], size: .3, colour: MAST, mode: 2, phase: .7 },
            { spot: [-4.3, 8.9, -2.75], size: .28, colour: MAST, mode: 2, phase: 1.9 },
            { spot: [.8, 8.3, -2.45], size: .28, colour: MAST, mode: 2, phase: .3 }
        ]
    };
    const TOUR = { x: 1.7, z: 5.6, east: 1.16, north: -1.02, speed: .1 };

    const VERT = `
uniform float uGrow;
uniform float uFar;
uniform vec2 uSkip;
attribute vec3 onormal;
attribute vec4 face;
varying vec3 vN;
varying vec4 vF;
varying float vFog;
varying vec3 vAt;
varying vec3 vSpot;
varying float vDeep;
varying vec3 vLean;
void main() {
    vAt = position;
    vLean = normal;
    vec4 spot = vec4(position + onormal * uGrow, 1.0);
    vec3 lean = normal;
#ifdef MANY
    spot = instanceMatrix * spot;
    lean = mat3(instanceMatrix) * lean;
#endif
    vSpot = (modelMatrix * spot).xyz;
    vec4 mv = modelViewMatrix * spot;
    vN = normalMatrix * lean;
    vDeep = -mv.z;
    vF = face;
    vFog = max(smoothstep(16.0, uFar, -mv.z), 1.0 - smoothstep(uSkip.x, uSkip.y, -mv.z));
    gl_Position = projectionMatrix * mv;
}`;

    const FRAG = `${Sky.AIR}
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
uniform vec3 uInk;
uniform vec4 uShine;
uniform float uKeep;
uniform float uKind;
uniform float uLine;
uniform float uMelt;
varying vec3 vN;
varying vec4 vF;
varying float vFog;
varying vec3 vAt;
varying vec3 vSpot;
varying float vDeep;
varying vec3 vLean;
uniform float uTake;
uniform sampler2D uCrown;
float chance(vec2 p) {
    return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453);
}
float canopy(vec3 p) {
    vec3 w = pow(abs(vLean) + 0.001, vec3(5.0));
    w /= w.x + w.y + w.z;
    return texture2D(uCrown, p.zy).r * w.x + texture2D(uCrown, p.xz).r * w.y + texture2D(uCrown, p.xy).r * w.z;
}
vec3 forest(float leafy, float d) {
    vec3 c = mix(vec3(0.502, 0.635, 0.388), vec3(0.635, 0.749, 0.502), smoothstep(-0.12, -0.02, d));
    c = mix(c, vec3(0.765, 0.843, 0.635), smoothstep(0.36, 0.5, d));
    return mix(c, mix(vec3(0.384, 0.514, 0.294), vec3(0.765, 0.843, 0.635), smoothstep(0.16, 0.8, leafy)), 0.22 + 0.4 * (1.0 - smoothstep(10.0, 34.0, vDeep)));
}
void main() {
    float d = dot(normalize(vN), normalize(vec3(-0.5, 0.75, 0.45)));
    vec3 c = mix(uC, uB, smoothstep(-0.12, -0.06, d));
    c = mix(c, uA, smoothstep(0.42, 0.48, d));
    float cover = 1.0;
    if (uKind > 4.5) {
        float leafy = canopy(vAt * 0.325) * 0.62 + canopy(vAt * 0.69 + 0.37) * 0.38;
        float clump = canopy(vAt * 0.071 + 0.21) * 0.6 + canopy(vAt * 0.16 + 0.53) * 0.4;
        float grown = uKind > 5.5 ? vF.x : 1.0 - smoothstep(3.2, 7.0, vAt.y + (clump - 0.5) * 3.4);
        float rim = grown * (1.0 - grown) * 4.0;
        float seen = smoothstep(0.08, 0.92, grown + ((leafy - 0.5) * 0.5 + (clump - 0.5) * 0.3) * rim);
        vec3 wood = mix(vec3(0.835, 0.85, 0.66), forest(leafy, d), smoothstep(0.25, 0.95, seen));
        c = uKind > 5.5 ? wood : mix(c, wood, seen);
        cover = uKind > 5.5 ? seen : 1.0;
    }
    float m = 0.0;
    float lit = 0.0;
    vec3 bulb = uShine.rgb;
    if (uKind > 3.5 && uKind < 4.5 && vF.w > 0.0) {
        vec2 room = vF.zw - vec2(0.36, 0.74);
        vec2 n = floor(room / vec2(0.36, 0.5) + 0.001);
        vec2 g = (vF.xy - vec2(0.18, 0.5)) / max(room, vec2(0.001));
        if (min(n.x, n.y) > 0.5 && min(g.x, g.y) > 0.0 && max(g.x, g.y) < 1.0) {
            vec2 f = abs(fract(g * n) - 0.5);
            m = (1.0 - smoothstep(0.24, 0.3, f.x)) * (1.0 - smoothstep(0.27, 0.33, f.y));
            vec2 pick = floor(g * n) + floor(vF.zw * 20.0 + 0.5) * vec2(1.7, 3.1);
            float luck = chance(pick);
            lit = m * smoothstep(luck, luck + 0.12, uLamp * 0.62);
            bulb = mix(vec3(1.0, 0.78, 0.42), vec3(1.0, 0.93, 0.74), chance(pick + 7.7)) * (0.72 + 0.28 * chance(pick + 3.1));
            m *= 0.6;
        }
    }
    c = mix(c, uInk, max(m, uLine));
    c = mix(c, shaded(c, vSpot), uTake);
    bulb *= mix(vec3(1.0), c, uKeep);
    lit = max(lit, uShine.a * uLamp * (1.0 - uLine));
    vec2 q = (gl_FragCoord.xy / uView - 0.5) * vec2(1.0, 0.85);
    float mid = 1.0 - smoothstep(0.16, 0.5, length(q));
    float calm = hush(gl_FragCoord.xy / uView) * 0.86;
    float away = max(vFog, clear(gl_FragCoord.xy / uView));
    vec3 dim = mix(c * uTint, air(), max(away, max(mid * 0.62, calm)));
    gl_FragColor = vec4(mix(dim, bulb, lit * (1.0 - max(max(vFog * 0.8, clear(gl_FragCoord.xy / uView)), max(mid * 0.5, calm)))), cover * (uMelt > 0.0 ? smoothstep(0.03, uMelt, vAt.y + (sin(vAt.x * 2.3 + vAt.z * 1.7) + sin(vAt.x * 5.1 - vAt.z * 4.3) * 0.5) * uMelt * 0.14) : 1.0));
    if (gl_FragColor.a < 0.004) discard;
}`;

    const s = {
        ok: false,
        T: null,
        renderer: null,
        scene: null,
        camera: null,
        sets: [],
        movers: [],
        quiet: [.5, .5, 0, 0],
        shared: null,
        index: 0,
        cam: null,
        hour: 0,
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
        lean: false,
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
            pole(T, .085, .06, 1, 0, 0, 0, 5),
            new T.SphereGeometry(.52, 8, 5).scale(1, .84, 1).translate(0, 1.22, 0),
            new T.SphereGeometry(.36, 7, 5).translate(.38, 1, .1),
            new T.SphereGeometry(.32, 7, 5).translate(-.34, 1.06, -.14)
        ].map(part => put(part, x, 0, z, turn, size));
    }

    function gore(T, index) {
        const { half, rise, bend, hem, fold, cloth } = SHADE;
        const wide = Math.PI / 8;
        const middle = index * wide * 2;
        const rows = 9;
        const cols = 6;
        const spot = (row, col, inner) => {
            const t = Math.min(1, row / (rows - 1));
            const u = col / cols * 2 - 1;
            const a = u * wide;
            const slack = 1 - u * u;
            const chord = Math.cos(wide) / Math.cos(a);
            const r = half * Math.sin(bend * t) / Math.sin(bend) * (chord - slack * .045 * t * t) - inner * cloth;
            const y = -rise * (1 - Math.cos(bend * t)) / (1 - Math.cos(bend)) - (row >= rows ? hem - slack * fold : 0) - inner * cloth * (row >= rows ? 0 : 1);
            return [Math.sin(middle + a) * Math.max(0, r), y, Math.cos(middle + a) * Math.max(0, r)];
        };
        const points = [];
        const faces = [];
        [0, 1].forEach(inner => {
            const base = points.length / 3;
            for (let row = 0; row <= rows; row++) {
                for (let col = 0; col <= cols; col++) points.push(...spot(row, col, inner));
            }
            for (let row = 0; row < rows; row++) {
                for (let col = 0; col < cols; col++) {
                    const a = base + row * (cols + 1) + col;
                    const b = a + cols + 1;
                    faces.push(...(inner ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, a + 1, b, b + 1]));
                }
            }
        });
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
        g.setIndex(faces);
        g.computeVertexNormals();
        return g;
    }

    function parasol(T, x, z, turn, tip) {
        const { tall, joint, half, rise, bend, rod } = SHADE;
        const crown = tall - joint;
        const ribs = Array.from({ length: 8 }, (unused, i) => {
            const a = (i + .5) * Math.PI / 4;
            const at = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
            const t = .56;
            const r = half * Math.sin(bend * t) / Math.sin(bend);
            return beam(T, at(rod, crown - rise - .34), at(r, crown - rise * (1 - Math.cos(bend * t)) / (1 - Math.cos(bend)) - .02), .008);
        });
        const lean = part => part.rotateX(tip).translate(0, joint, 0);
        const stand = part => put(part, x, 0, z, turn, METRE);
        const gores = Array.from({ length: 8 }, (unused, i) => gore(T, i).translate(0, crown, 0));
        return {
            bright: gores.filter((unused, i) => i % 2).map(lean).map(stand),
            pale: gores.filter((unused, i) => !(i % 2)).map(lean).map(stand),
            frame: [
                pole(T, rod * 1.25, rod * 1.25, joint + .24, 0, -.2, 0, 10),
                pole(T, rod * 1.7, rod * 1.7, .09, 0, joint - .05, 0, 10),
                ...[pole(T, rod, rod, crown, 0, 0, 0, 10), pole(T, rod * 1.6, rod * .7, .09, 0, crown - .005, 0, 10), ...ribs].map(lean)
            ].map(stand)
        };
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

    const RIO = .019;
    const LOAF = { turn: .5, wide: 1.1, deep: .8, flute: .05, lean: [98, 61], spur: [158, 17, 236, 122], rise: [[214, 0], [208, 28], [200, 70], [189, 120], [172, 175], [152, 230], [128, 280], [100, 322], [72, 355], [44, 380], [21, 392], [0, 396]] };
    const URCA = { turn: .7, wide: 1.2, deep: .88, flute: .06, rise: [[262, 0], [250, 30], [232, 70], [204, 110], [168, 148], [118, 180], [82, 203], [52, 215], [26, 219], [0, 220]] };
    const SADDLE = { turn: .554, wide: 1.9, deep: 1.05, flute: .05, rise: [[190, 0], [180, 30], [158, 70], [122, 112], [76, 142], [34, 156], [0, 160]] };
    const FOOT = [[0, 150], [30, 70], [50, 26], [72, 6], [94, 4], [106, 40], [130, 64], [146, 88], [158, 96], [172, 90], [190, 76], [215, 104], [240, 152], [270, 196], [300, 200], [335, 186], [360, 150]];
    const CAP = [[0, 372], [90, 346], [125, 330], [155, 306], [178, 312], [215, 342], [270, 362], [360, 372]];
    const WALL = [[0, 0], [172, 0], [186, 74], [204, 124], [226, 152], [250, 166], [276, 152], [292, 92], [318, 58], [334, 0], [360, 0]];
    const SILL = [[0, 0], [172, 40], [186, 26], [204, 20], [276, 17], [292, 30], [318, 26], [334, 40], [360, 0]];
    const SUMMIT = [-1.1, 0];
    const HILL = [-12.9, -7.3];
    const SHORE = [-10.7, 2.6];
    const PASS = [-7.6, -4.1];

    function bulge({ turn, wide, deep, flute, rise }, a, y) {
        const u = Math.cos(a - turn) / wide;
        const v = Math.sin(a - turn) / deep;
        const high = clamp(y / rise[rise.length - 1][1], 0, 1);
        const wave = Math.sin(a * 5 + 1.3) * .5 + Math.sin(a * 11 + 2.1) * .32 + Math.sin(a * 17 + .4) * .22;
        return (1 + wave * flute * Math.sqrt(1 - high)) / Math.hypot(u, v);
    }

    function around(table, a) {
        const b = ((a * 180 / Math.PI + 58) % 360 + 360) % 360;
        const i = table.findIndex(([at], k) => k && at >= b);
        const [b0, v0] = table[i - 1];
        const [b1, v1] = table[i];
        const k = (b - b0) / (b1 - b0);
        return v0 + (v1 - v0) * k * k * (3 - 2 * k);
    }

    function ragged(a, y) {
        return Math.sin(a * 7 + 1.1 + y * .02) * 9 + Math.sin(a * 17 + 2.4 - y * .04) * 6 + Math.sin(a * 31 + y * .09) * 3;
    }

    function streaks(a, y) {
        return (Math.sin(a * 31 + Math.sin(y * .031) * 1.7) * .6 + Math.sin(a * 13 + 2) * .34 + Math.sin(y * .047 + a * 6) * .5 - .42) * 22;
    }

    function shoulder({ spur }, a, y) {
        if (!spur) return 0;
        const [at, wide, long, high] = spur;
        const off = (((a * 180 / Math.PI + 58) % 360 + 360) % 360 - at) / wide;
        return long * Math.exp(-off * off) * Math.pow(clamp(1 - y / high, 0, 1), 1.25);
    }

    function wooded(a, y) {
        const skirt = around(FOOT, a) + ragged(a, y) - y;
        const cap = y - around(CAP, a) - ragged(a, y) * .8;
        const ridge = 34 - Math.abs(((a * 180 / Math.PI + 58) % 360 + 360) % 360 - 158);
        return Math.max(skirt, cap, Math.min(streaks(a, y), ridge, y - 178));
    }

    function hedged(a, y) {
        const wall = around(WALL, a);
        const sill = around(SILL, a);
        const bare = Math.min(wall - y, y - sill) + ragged(a, y) * .7;
        return Math.max(wall > sill ? -bare : 40, Math.min(streaks(a, y) - 6, y - 60));
    }

    function slope(T, spec, [x, z], sides, steps, lift) {
        const rows = new T.SplineCurve(spec.rise.map(([r, y]) => new T.Vector2(r, y))).getPoints(steps);
        const [east, south] = spec.lean || [0, 0];
        const top = spec.rise[spec.rise.length - 1][1];
        const pos = [];
        const kept = [];
        const index = [];
        rows.forEach(({ x: r, y }, i) => {
            const next = rows[Math.min(i + 1, steps)];
            const last = rows[Math.max(i - 1, 0)];
            const run = Math.hypot(next.x - last.x, next.y - last.y) || 1;
            const out = i === steps ? 0 : (next.y - last.y) / run;
            const up = i === steps ? 1 : (last.x - next.x) / run;
            const slide = Math.pow(clamp(1 - y / top, 0, 1), 1.5);
            for (let k = 0; k < sides; k++) {
                const a = k / sides * Math.PI * 2;
                const [tall, cover] = lift ? lift(a, y) : [0, 1];
                const reach = Math.max(0, Math.max(0, r) * bulge(spec, a, y) + shoulder(spec, a, y) + tall * out);
                pos.push(x + (Math.cos(a) * reach + east * slide) * RIO, (y + tall * up) * RIO, z + (Math.sin(a) * reach + south * slide) * RIO);
                kept.push(cover, 0, 0, 0);
            }
        });
        for (let i = 0; i < steps; i++) {
            for (let k = 0; k < sides; k++) {
                const p = i * sides + k;
                const q = i * sides + (k + 1) % sides;
                if (kept[p * 4] || kept[q * 4] || kept[(p + sides) * 4] || kept[(q + sides) * 4]) index.push(p, p + sides, q + sides, p, q + sides, q);
            }
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
        if (lift) g.setAttribute('face', new T.BufferAttribute(new Float32Array(kept), 4));
        g.setIndex(index);
        g.computeVertexNormals();
        return g;
    }

    function woods(T, spec, at, sides, steps, mask) {
        const cells = Math.round(sides * .42);
        const n = (i, j, v) => {
            const h = Math.sin(((i + cells) % cells) * 12.9898 + j * 78.233 + v * 37.719) * 43758.5453;
            return h - Math.floor(h);
        };
        const crown = (a, y) => {
            const u = a / Math.PI / 2 * cells;
            const v = y / 22;
            let best = 0;
            for (let i = Math.floor(u) - 1; i < u + 1; i++) {
                for (let j = Math.floor(v) - 1; j < v + 1; j++) {
                    const d = Math.hypot(i + .25 + n(i, j, 1) * .5 - u, j + .25 + n(i, j, 2) * .5 - v) / (.62 + n(i, j, 3) * .2);
                    if (d < 1) best = Math.max(best, Math.sqrt(1 - d * d));
                }
            }
            return best;
        };
        return slope(T, spec, at, sides, steps, (a, y) => {
            const cover = clamp(mask(a, y) / 46 + .5, 0, 1);
            return [3 + cover * cover * (5 + crown(a, y) * 7), cover];
        });
    }

    function cableway() {
        const join = (from, to, off0, off1, y0, y1) => {
            const dx = to[0] - from[0];
            const dz = to[1] - from[1];
            const len = Math.hypot(dx, dz);
            const a = [from[0] + dx / len * off0 * RIO, y0 * RIO, from[1] + dz / len * off0 * RIO];
            const b = [to[0] - dx / len * off1 * RIO, y1 * RIO, to[1] - dz / len * off1 * RIO];
            return { a, b, side: [-dz / len, dx / len], turn: Math.atan2(-dz, dx), sag: .018 * len };
        };
        return [join(SHORE, HILL, 14, 74, 40, 262), join(HILL, SUMMIT, 74, 54, 262, 420)];
    }

    function along({ a, b, side, sag }, k, hand) {
        return [
            a[0] + (b[0] - a[0]) * k + side[0] * hand * .17,
            a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k),
            a[2] + (b[2] - a[2]) * k + side[1] * hand * .17
        ];
    }

    function sugarloaf(T) {
        const lines = cableway();
        const ropes = lines.flatMap(line => [1, -1].flatMap(hand => Array.from({ length: 10 }, (unused, i) => beam(T, along(line, i / 10, hand), along(line, (i + 1) / 10, hand), .014))));
        const at = (g, [x, z], turn) => g.rotateY(turn).translate(x, 0, z);
        const spot = ([x, , z]) => [x, z];
        const [first, second] = lines;
        const m = (w, h, d, x, y, z) => box(T, w * RIO, h * RIO, d * RIO, x * RIO, y * RIO, z * RIO);
        const dock = (end, turn, foot, roof) => [
            at(m(34, roof - foot - 12, 40, 0, foot, 0), spot(end), turn),
            ...[-1, 1].map(side => at(m(5, roof - foot + 14, 5, 0, foot, side * 21), spot(end), turn))
        ];
        const lids = (end, turn, roof) => [at(m(48, 6, 54, 0, roof - 12, 0), spot(end), turn), at(m(9, 6, 50, 0, roof + 8, 0), spot(end), turn)];
        const houses = [
            ...dock(first.a, first.turn, 0, 30), ...dock(first.b, first.turn, 196, 250), ...dock(second.a, second.turn, 196, 250), ...dock(second.b, second.turn, 356, 408),
            at(m(92, 24, 40, 0, 212, 0), HILL, .5), at(m(46, 20, 34, 0, 386, 0), SUMMIT, .3), at(m(70, 22, 34, -40, 0, 14), SHORE, first.turn)
        ];
        const roofs = [
            ...lids(first.a, first.turn, 30), ...lids(first.b, first.turn, 250), ...lids(second.a, second.turn, 250), ...lids(second.b, second.turn, 408),
            at(m(102, 6, 48, 0, 236, 0), HILL, .5), at(m(54, 6, 42, 0, 406, 0), SUMMIT, .3), at(m(80, 6, 42, -40, 22, 14), SHORE, first.turn),
            pole(T, .02, .01, .62, SUMMIT[0] + .12, 412 * RIO, 0, 4)
        ];
        const hold = [
            new T.SphereGeometry(1, 16, 10).scale(.21, .13, .135).translate(0, -.4, 0),
            new T.CylinderGeometry(.15, .15, .03, 14).scale(1.12, 1, .76).translate(0, -.27, 0)
        ];
        const trim = [
            new T.CylinderGeometry(1, 1, .1, 18, 1).scale(.213, 1, .138).translate(0, -.375, 0),
            box(T, .022, .25, .022, 0, -.27, 0), box(T, .17, .035, .05, 0, -.03, 0)
        ];
        const cabins = lines.flatMap((line, n) => [1, -1].map(hand => (mesh, t) => {
            const lap = (t / 34 + n * .31) % 1;
            const go = lap < .5 ? lap * 2 : 2 - lap * 2;
            const k = ease(clamp(go * 1.16 - .08, 0, 1));
            const [x, y, z] = along(line, .015 + (hand > 0 ? k : 1 - k) * .97, hand);
            mesh.position.set(x, y, z);
            mesh.rotation.y = line.turn;
            mesh.rotation.z = Math.sin(t * 1.7 + n * 2 + hand) * .035;
        }));
        const body = fuse(T, hold);
        const glass = fuse(T, trim);
        return [
            { geo: fuse(T, [slope(T, LOAF, SUMMIT, 72, 30), slope(T, URCA, HILL, 48, 26)]), tone: 'stone', edge: .04, melt: .6 },
            { geo: fuse(T, [
                woods(T, LOAF, SUMMIT, 132, 64, wooded),
                woods(T, URCA, HILL, 120, 44, hedged),
                woods(T, SADDLE, PASS, 96, 24, () => 40)
            ]), tone: 'forest', kind: 6, edge: 0, melt: .6, over: .3 },
            { geo: fuse(T, houses), tone: 'shell', edge: .022, shine: [1, .86, .58, .8], keep: .6 },
            { geo: fuse(T, roofs.concat(ropes)), tone: 'gold', edge: .012 },
            ...cabins.flatMap(move => [{ geo: body, tone: 'shell', edge: .02, move, shine: [1, .9, .66, .8], keep: .7 }, { geo: glass, tone: 'glass', edge: .012, move }])
        ];
    }

    function coconut(T, options) {
        const { trunk, heart, nuts, leaves } = Palm.grow(T, options);
        return [
            { geo: fuse(T, [trunk, heart]), tone: 'stone', edge: .016 },
            { geo: fuse(T, nuts), tone: 'glass', edge: .01 },
            { geo: fuse(T, [leaves[0]]), tone: 'frond', edge: .008 },
            { geo: fuse(T, [leaves[1]]), tone: 'blade', edge: .008 }
        ];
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
        const blocks = [[-3.2, -1, 1.7, 1.7, 7.6], [-4.2, .8, 1.4, 1.4, 5.4], [-1.7, 1.3, 1.3, 1.3, 4.2], [2.5, -1.2, 1.8, 1.6, 8.2], [4.6, -1.4, 1.4, 1.4, 6], [6.4, -.8, 1.6, 1.6, 4.6], [-4.3, -2.75, 1.6, 1.4, 6.6], [8, .2, 1.2, 1.2, 3.6], [-3.9, 2.4, 1.2, 1.1, 2.8], [.8, -2.45, 1.5, 1.5, 6.8]];
        const towers = [];
        blocks.forEach(([x, z, w, d, h], i) => {
            towers.push(office(T, w, h, d, x, z));
            if (i % 2 === 0) towers.push(box(T, w * .62, .8, d * .62, x, h, z));
            if (i % 3 === 0) towers.push(pole(T, .05, .03, 1.5, x, h + (i % 2 === 0 ? .8 : 0), z, 4));
        });
        const arena = stadium(T);
        Object.values(arena).flat().forEach(part => put(part, 3.15, 0, 2.7, -.3, m));

        const liner = cruiser(T);
        Object.values(liner).flat().forEach(part => put(part.translate(-19, 0, 0), 0, 0, 0, 0, .056));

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

        const sail = (mesh, t) => {
            const a = 1.1 - t * TOUR.speed;
            mesh.position.set((TOUR.north + .42) * Harbour.KM + Math.cos(a) * TOUR.x, Math.sin(t * 1.3) * .012, (TOUR.east - 2.83) * Harbour.KM + Math.sin(a) * TOUR.z);
            mesh.rotation.y = Math.atan2(Math.cos(a) * TOUR.z, Math.sin(a) * TOUR.x);
            mesh.rotation.x = Math.sin(t * 1.1) * .025;
        };

        const groves = [
            [{ seed: 1.3, lean: .62 }, [[-3.6, -3, 1, .4], [1.2, -4.6, 1.02, 2.6], [-4.7, -1, .88, 3.4]]],
            [{ seed: 4.1, lean: .36 }, [[-1.3, -4.4, 1.16, 1.4], [3.5, -3.3, 1.08, .2], [4.7, -1.2, .92, 5]]]
        ].flatMap(([plan, spots]) => coconut(T, plan).map(piece => ({ ...piece, spots, cast: piece.tone === 'glass' ? 0 : .04 })));
        const shades = [[-2.1, -1, .5, .2], [-.2, -2.3, 2.1, .13], [2.2, -1.7, 3.6, .22], [.9, -.3, 5.2, .16]].map(spot => parasol(T, ...spot));
        const shade = key => fuse(T, shades.flatMap(parts => parts[key]));

        return {
            skyline: [{ geo: fuse(T, legs.concat(shaft)), tone: 'gold', edge: .03, shine: [1, .8, .62, .34], keep: 1 }, { geo: fuse(T, glazing), tone: 'glass', edge: .02, shine: [1, .74, .36, .95] }, { geo: fuse(T, towers), tone: 'stone', kind: 4 }, { geo: fuse(T, arena.shell), tone: 'shell', edge: .042, shine: [.82, .86, 1, .3], keep: 1 }, { geo: fuse(T, arena.shade), tone: 'stone', edge: .001 }, { geo: fuse(T, arena.wall), tone: 'stone', edge: .042 }, { geo: fuse(T, arena.pane), tone: 'pane', edge: .001, shine: [1, .85, .54, .85] }, { geo: fuse(T, arena.sign), tone: 'glass', edge: .001, shine: [1, .7, .3, 1] }],
            islands: [...Harbour.islands(T, { fuse, plate, box, pole, leafy, put }), { geo: fuse(T, liner.hull), tone: 'shell', edge: .02, move: sail, shine: [1, .9, .74, .3], keep: 1 }, { geo: fuse(T, liner.dark), tone: 'pane', edge: .001, move: sail, shine: [1, .84, .5, .95] }, { geo: fuse(T, liner.gear), tone: 'gold', edge: .014, move: sail }],
            corcovado: [{ geo: fuse(T, [peak]), tone: 'stone', kind: 5, melt: 1.1 }, { geo: fuse(T, christ), tone: 'gold', edge: .02, shine: [1, .95, .84, .85], keep: 1 }, { geo: fuse(T, plinth), tone: 'amber', edge: .03, shine: [1, .9, .7, .5], keep: 1 }],
            sugarloaf: sugarloaf(T),
            beach: [{ geo: shade('bright'), tone: 'glass', edge: .006, cast: .04 }, { geo: shade('pale'), tone: 'shell', edge: .006, cast: .04 }, { geo: shade('frame'), tone: 'shell', edge: .005, cast: .04 }, ...groves]
        };
    }

    function crowns(T) {
        if (s.crowns) return s.crowns;
        const size = 256;
        const cells = 16;
        const seed = (i, j, v) => {
            const h = Math.sin(((i + cells) % cells) * 12.9898 + ((j + cells) % cells) * 78.233 + v * 37.719) * 43758.5453;
            return h - Math.floor(h);
        };
        const data = new Uint8Array(size * size * 4);
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const u = x / size * cells;
                const v = y / size * cells;
                let near = 1;
                for (let i = Math.floor(u) - 1; i <= Math.floor(u) + 1; i++) {
                    for (let j = Math.floor(v) - 1; j <= Math.floor(v) + 1; j++) {
                        near = Math.min(near, Math.hypot(i + seed(i, j, 1) - u, j + seed(i, j, 2) - v));
                    }
                }
                data.fill(Math.round((1 - near) * 255), (y * size + x) * 4, (y * size + x) * 4 + 4);
            }
        }
        s.crowns = new T.DataTexture(data, size, size, T.RGBAFormat);
        s.crowns.wrapS = T.RepeatWrapping;
        s.crowns.wrapT = T.RepeatWrapping;
        s.crowns.magFilter = T.LinearFilter;
        s.crowns.minFilter = T.LinearMipmapLinearFilter;
        s.crowns.generateMipmaps = true;
        s.crowns.needsUpdate = true;
        return s.crowns;
    }

    function material(T, cache, tone, kind, line, edge, many, shine = [0, 0, 0, 0], keep = 0, melt = 0, take = 0) {
        const key = `${tone}${kind}${line}${edge}${many}${shine}${keep}|${melt}${take}`;
        if (cache[key]) return cache[key];
        const c = TONES[tone].map(hex => new T.Vector3(...rgb(hex)));
        cache[key] = new T.ShaderMaterial({
            vertexShader: VERT,
            fragmentShader: FRAG,
            side: line ? T.BackSide : T.FrontSide,
            transparent: melt > 0,
            defines: many ? { MANY: 1 } : {},
            uniforms: {
                uA: { value: c[0] },
                uB: { value: c[1] },
                uC: { value: c[2] },
                uInk: { value: c[3] },
                uKind: { value: kind },
                uLine: { value: line },
                uGrow: { value: line ? edge || .06 : 0 },
                ...Sky.uniforms,
                uShine: { value: shine },
                uKeep: { value: keep },
                uMelt: { value: melt },
                uCrown: { value: crowns(T) },
                uTake: { value: take },
                uView: s.shared.uView,
                uQuiet: s.shared.uQuiet,
                uFar: s.shared.uFar,
                uSkip: { value: many ? new T.Vector2(3.2, 5) : new T.Vector2(5.5, 9.5) }
            }
        });
        return cache[key];
    }

    function populate(T) {
        const cache = {};
        const dark = Sky.caster(T);
        Sky.ground(T, FLOOR);
        s.scene.add(Sky.dome(T, s.shared));
        const kit = scenery(T);
        PLACES.forEach(([name, bx, bz, flip]) => {
            const group = new T.Group();
            kit[name].forEach(piece => {
                (piece.spots || [[0, 0, 1, 0]]).forEach(([x, z, size, turn]) => {
                    const mesh = new T.Mesh(piece.geo, material(T, cache, piece.tone, piece.kind || 0, 0, 0, 0, piece.shine, piece.keep, piece.melt, piece.cast ? 0 : 1));
                    const rim = new T.Mesh(piece.geo, material(T, cache, piece.tone, piece.kind || 0, 1, piece.edge, 0, undefined, 0, piece.melt));
                    if (piece.edge !== 0) mesh.add(rim);
                    if (piece.melt) [mesh, rim].forEach((part, i) => { part.renderOrder = (piece.over || 0) + i * .1 + .1; });
                    if (piece.cast) {
                        const shadow = new T.Mesh(piece.geo, dark);
                        shadow.frustumCulled = false;
                        shadow.layers.set(Sky.LAYER);
                        mesh.add(shadow);
                    }
                    mesh.position.set(x, 0, z);
                    mesh.rotation.y = turn;
                    mesh.scale.setScalar(size);
                    group.add(mesh);
                    if (piece.move) s.movers.push({ group, mesh, move: piece.move });
                });
            });
            if (LAMPS[name]) group.add(Sky.lamps(T, { veil: Traffic.VEIL, shared: s.shared, list: LAMPS[name] }));
            const long = name === 'islands';
            s.sets.push({ group, bx, bz, flip, long, back: long ? 32 : 10, front: long ? 32 : 10 });
            s.scene.add(group);
        });

        s.scene.add(Traffic.build({
            T,
            FLOOR,
            shared: s.shared,
            fuse,
            leafy,
            box,
            pole,
            material: (tone, line, edge, shine) => material(T, cache, tone, 0, line, edge, 1, line ? undefined : shine),
            coconut: options => coconut(T, options),
            towns: PLACES.filter(([name]) => name === 'skyline').map(([, x, z]) => [x, z, ...ROOM.skyline]),
            harbours: PLACES.filter(([name]) => name === 'islands').map(([, x, z, flip]) => [x, z, flip]),
            taken: (x, z) => Harbour.wet(x, z) || PLACES.some(([name, bx, bz]) => {
                const [w, d, ox = 0, oz = 0] = ROOM[name] || [0, 0];
                return Math.abs(x - bx - ox) < w && Math.abs(z - bz - oz) < d;
            }),
            wet: (x, z) => Harbour.wet(x, z) || s.shared.uWater.value.some(({ x: cx, y: cz, z: rx, w: rz }) => Math.hypot((x - cx) / rx, (z - cz) / rz) < 1.16)
        }));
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
        Sky.resize(w / h, ratio);
        s.sets.forEach(set => {
            set.group.position.set(set.bx * s.ax, FLOOR, set.bz);
            set.group.scale.set(set.flip * fit, fit, set.long ? set.flip * fit : fit);
        });
        WATER.forEach(([bx, bz, ox, oz, rx, rz], i) => s.shared.uWater.value[i].set(bx * s.ax + ox * fit, bz + oz * fit, rx * fit, rz * fit));
        Traffic.resize(s.ax, fit);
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
            } else if (slow && !s.lean) {
                s.lean = true;
                Traffic.thin();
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
            s.hour = w.dawn + (w.dusk - w.dawn) * e;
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

        s.sets.forEach(set => { set.group.visible = set.bz - set.back < c.z + 6.5 && set.bz + set.front > c.z + 6 - Sky.FOG; });
        s.movers.forEach(({ group, mesh, move }) => { if (group.visible) move(mesh, t); });
        const glide = s.calm ? 1 : Math.min(1, dt * 4.5);
        s.quiet.forEach((v, i) => {
            const now = s.shared.uQuiet.value.getComponent(i);
            s.shared.uQuiet.value.setComponent(i, now + (v - now) * glide);
        });
        Sky.draw(s.hour, t, s.camera, s.calm ? 1 : Math.min(1, dt * 4));
        Traffic.draw(t, s.camera);
        Sky.cast(s.renderer, s.scene, s.camera);
        s.renderer.render(s.scene, s.camera);
    }

    function build(T, canvas) {
        s.T = T;
        s.renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
        s.renderer.setClearColor(0x000000, 0);
        s.renderer.outputColorSpace = T.LinearSRGBColorSpace;
        s.scene = new T.Scene();
        s.camera = new T.PerspectiveCamera(FOV, 1, .5, Sky.FOG + 1);
        s.camera.rotation.order = 'YXZ';
        s.shared = {
            uView: { value: new T.Vector2(1, 1) },
            uQuiet: { value: new T.Vector4(...s.quiet) },
            uWater: { value: WATER.map(() => new T.Vector4()) },
            uFar: { value: Sky.FOG }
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
        go(index, instant, hour = s.hour) {
            s.index = index;
            if (!s.ok) {
                s.hour = hour;
                return;
            }
            const to = station(index);
            if (instant || s.calm) {
                s.tween = null;
                s.cam = to;
                s.hour = hour;
                return;
            }
            const from = { ...s.cam };
            const span = Math.abs(to.z - from.z);
            s.tween = {
                from,
                to,
                dawn: s.hour,
                dusk: hour,
                t: 0,
                dur: clamp(1.05 + span * .012, 1.1, 2.4),
                roll: clamp((to.x - from.x) * -.02 + (to.yaw - from.yaw) * .35, -.08, .08),
                punch: Math.min(8, span * .4)
            };
        },
        shelter(x, y, w, h) {
            s.quiet = [(x + w / 2) / window.innerWidth, 1 - (y + h / 2) / window.innerHeight, w / 2 / window.innerWidth, h / 2 / window.innerHeight];
        },
        point(x, y) {
            s.mx = x;
            s.my = y;
        },
        calm(on) { s.calm = on; }
    };
})();
