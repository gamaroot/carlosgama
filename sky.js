const Sky = (() => {
    const HOURS = [
        { low: '#fdeedb', top: '#c3dcf0', belt: '#ffd3a0', glow: .7, tint: [1, .972, .935], lamp: 0, star: 0, sun: [-.6, .1, 1], moon: [.6, -.5, 0] },
        { low: '#fbf6ec', top: '#bddcf1', belt: '#ffe7c4', glow: .4, tint: [1, .99, .97], lamp: 0, star: 0, sun: [-.42, .66, 1], moon: [.6, -.5, 0] },
        { low: '#f8faf8', top: '#b4d8f0', belt: '#fbf4e6', glow: .2, tint: [1, 1, 1], lamp: 0, star: 0, sun: [0, 1.2, 0], moon: [.6, -.5, 0] },
        { low: '#f9f9f4', top: '#b7d9ee', belt: '#fcf3e0', glow: .2, tint: [1, .998, .985], lamp: 0, star: 0, sun: [0, 1.2, 0], moon: [.6, -.5, 0] },
        { low: '#fbf5e6', top: '#bfdaea', belt: '#fdeacb', glow: .3, tint: [1, .985, .95], lamp: 0, star: 0, sun: [0, 1.2, 0], moon: [.6, -.5, 0] },
        { low: '#fcf0d6', top: '#c6d8e2', belt: '#ffdfa8', glow: .45, tint: [1, .965, .9], lamp: 0, star: 0, sun: [0, 1.2, 0], moon: [.6, -.5, 0] },
        { low: '#fde4bd', top: '#cfd3dc', belt: '#ffcb85', glow: .6, tint: [1, .93, .82], lamp: 0, star: 0, sun: [0, 1.2, 0], moon: [.6, -.5, 0] },
        { low: '#fbcfa3', top: '#cfc0d2', belt: '#ffb066', glow: .7, tint: [.99, .87, .75], lamp: .3, star: 0, sun: [0, 1.2, 0], moon: [.6, -.5, 0] },
        { low: '#f4b48f', top: '#b196c2', belt: '#ff935a', glow: .75, tint: [.9, .73, .7], lamp: .85, star: 0, sun: [0, 1.2, 0], moon: [.6, -.3, 0] },
        { low: '#4f3f6c', top: '#191f46', belt: '#d2735f', glow: .72, tint: [.345, .3, .465], lamp: 1, star: .4, sun: [0, 1.2, 0], moon: [.58, .02, 0] },
        { low: '#242b55', top: '#0b112e', belt: '#584a7c', glow: .5, tint: [.165, .185, .345], lamp: 1, star: .85, sun: [0, 1.2, 0], moon: [.56, .2, 1] },
        { low: '#182146', top: '#060a1f', belt: '#2f3a6b', glow: .45, tint: [.115, .145, .285], lamp: 1, star: 1, sun: [0, 1.2, 0], moon: [.54, .3, 1] }
    ];
    const DUSK = 8.5;
    const WARM = 6.5;
    const LENS = Math.tan(55 * Math.PI / 360);

    const AIR = `
uniform vec2 uView;
uniform vec4 uQuiet;
uniform vec3 uLow;
uniform vec3 uTop;
uniform vec4 uBelt;
uniform vec3 uTint;
uniform float uLamp;
float hush(vec2 at) {
    vec2 gap = max(abs(at - uQuiet.xy) - uQuiet.zw, 0.0);
    return 1.0 - smoothstep(0.0, 0.11, length(gap));
}
vec3 air() {
    vec2 at = gl_FragCoord.xy / uView;
    vec3 c = mix(uLow, uTop, smoothstep(0.5, 1.02, at.y));
    float belt = (at.y - 0.54) / 0.09;
    c = mix(c, uBelt.rgb, exp(-belt * belt) * uBelt.w * (1.0 - hush(at)));
    return c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
}`;

    const DOME_VERT = `
varying vec2 vAt;
void main() {
    vAt = position.xy;
    gl_Position = vec4(position.xy, 1.0, 1.0);
}`;

    const DOME_FRAG = `${AIR}
uniform mat3 uTurn;
uniform vec2 uLens;
uniform float uTime;
uniform float uFine;
uniform float uStar;
uniform vec4 uSun;
uniform vec4 uMoon;
varying vec2 vAt;
float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
vec3 stars(vec2 at, float many, float seed, float size) {
    vec2 cell = floor(at);
    float keep = hash(cell + seed);
    float bright = hash(cell + seed + 73.1);
    vec2 spot = 0.12 + 0.76 * vec2(hash(cell + seed + 17.3), hash(cell + seed + 41.7));
    float px = uView.y / (2.0 * uLens.y);
    float d = length(at - cell - spot) * px / many / uFine;
    float r = size * (0.7 + 0.75 * bright * bright);
    float beat = 0.74 + 0.26 * sin(uTime * (0.7 + bright * 2.1) + bright * 43.0);
    vec3 hue = mix(vec3(0.78, 0.86, 1.0), vec3(1.0, 0.94, 0.82), hash(cell + seed + 5.9));
    return hue * step(keep, 0.56) * (1.0 - smoothstep(r * 0.3, r, d)) * beat * (0.4 + 0.6 * bright);
}
vec3 offset(vec3 to) {
    vec3 seen = to * uTurn;
    return vec3(vAt * uLens - seen.xy / max(0.001, -seen.z), step(0.05, -seen.z));
}
void main() {
    vec2 at = gl_FragCoord.xy / uView;
    vec3 way = normalize(uTurn * vec3(vAt * uLens, -1.0));
    vec3 c = air();
    float quiet = hush(at);
    float px = 2.0 * uLens.y / uView.y;
    if (uSun.w > 0.001) {
        vec3 q = offset(uSun.xyz);
        float a = length(q.xy);
        float show = uSun.w * q.z * (1.0 - quiet * 0.9);
        c = mix(c, vec3(1.0, 0.92, 0.72), exp(-a * 8.0) * 0.55 * show);
        c = mix(c, vec3(1.0, 0.98, 0.9), (1.0 - smoothstep(0.036 - px, 0.036 + px, a)) * show);
    }
    if (uStar > 0.001) {
        vec2 grid = vec2(atan(way.x, -way.z), asin(way.y));
        float rise = smoothstep(0.015, 0.16, grid.y) * (1.0 - quiet * 0.72);
        c += (stars(grid * 23.0, 23.0, 0.0, 1.25) + stars(grid * 41.0 + 9.0, 41.0, 19.0, 0.85) * 0.75) * uStar * rise;
    }
    if (uMoon.w > 0.001) {
        vec3 spot = offset(uMoon.xyz);
        vec2 q = spot.xy / 0.032;
        float soft = px / 0.032;
        float disc = 1.0 - smoothstep(1.0 - soft, 1.0 + soft, length(q));
        float shade = smoothstep(0.94 - soft, 0.94 + soft, length(q - vec2(-0.5, 0.26)));
        float show = uMoon.w * spot.z * (1.0 - quiet * 0.8);
        c += vec3(0.5, 0.56, 0.75) * exp(-length(q) * 0.85) * 0.22 * show;
        c = mix(c, vec3(0.985, 0.955, 0.86), disc * shade * show);
    }
    gl_FragColor = vec4(c, 1.0);
}`;

    const LAMP_VERT = `
attribute vec2 corner;
attribute vec3 hue;
attribute vec4 beat;
uniform vec2 uView;
uniform float uTime;
uniform float uLamp;
varying vec2 vAt;
varying vec3 vHue;
varying float vOn;
varying float vFlat;
varying float vFar;
void main() {
#ifdef MANY
    mat4 m = modelViewMatrix * instanceMatrix;
#else
    mat4 m = modelViewMatrix;
#endif
    vec4 mv = m * vec4(position, 1.0);
    float size = length(m[0].xyz);
    float on = uLamp * step(0.001, size);
    float clock = uTime + beat.z;
    if (beat.y > 2.5) on *= step(0.92, fract(clock * 0.75)) + step(0.92, fract(clock * 0.75 + 0.16));
    else if (beat.y > 1.5) on *= smoothstep(-0.1, 0.9, sin(clock * 2.6));
    if (abs(beat.w) > 0.5) on *= smoothstep(0.02, 0.4, dot(normalize(m[0].xyz) * sign(beat.w), normalize(-mv.xyz)));
    vFlat = step(beat.y, 0.5) + step(beat.y, -0.5);
    if (vFlat < 0.5) {
        float least = 2.6 * -mv.z / (projectionMatrix[1][1] * uView.y) * 2.0;
        mv.xyz += normalize(-mv.xyz) * 0.6 * beat.x * size;
        mv.xy += corner * max(beat.x * size, least) * step(0.001, on);
    }
    vAt = corner;
    vHue = hue;
    vOn = min(on, 1.0);
    vFar = -mv.z;
    gl_Position = projectionMatrix * mv;
}`;

    const lampFrag = veil => `${veil}
varying vec2 vAt;
varying vec3 vHue;
varying float vOn;
varying float vFlat;
void main() {
    float a;
    vec3 c = vHue;
    if (vFlat > 1.5) {
        a = pow(max(0.0, 1.0 - vAt.x), 1.4) * smoothstep(0.0, 0.07, vAt.x);
        float across = 1.0 - min(1.0, vAt.y * vAt.y);
        a *= across * across * 0.5;
    } else if (vFlat > 0.5) {
        a = max(0.0, 1.0 - length(vAt));
        a *= a * 0.62;
    } else {
        float r = length(vAt);
        float core = 1.0 - smoothstep(0.1, 0.24, r);
        a = core + pow(max(0.0, 1.0 - r), 3.0) * 0.6;
        c = mix(c, vec3(1.0), core * 0.55);
    }
    gl_FragColor = vec4(c, a * vOn * (1.0 - veil() * 0.94));
}`;

    const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const lerp = (a, b, k) => a + (b - a) * k;
    const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
    const PLAN = HOURS.map(({ low, top, belt, glow, ...rest }) => ({ ...rest, low: rgb(low), top: rgb(top), belt: [...rgb(belt), glow] }));

    const uniforms = {
        uLow: { value: [...PLAN[0].low] },
        uTop: { value: [...PLAN[0].top] },
        uBelt: { value: [...PLAN[0].belt] },
        uTint: { value: [...PLAN[0].tint] },
        uLamp: { value: 0 },
        uTime: { value: 0 }
    };

    const s = { dome: null, ax: 1, now: null, veil: null, veiled: '' };

    function at(hour) {
        const h = Math.max(0, Math.min(1, hour)) * (PLAN.length - 1);
        const i = Math.min(PLAN.length - 2, Math.floor(h));
        const k = h - i;
        const [a, b] = [PLAN[i], PLAN[i + 1]];
        return {
            low: mix(a.low, b.low, k),
            top: mix(a.top, b.top, k),
            belt: mix(a.belt, b.belt, k),
            tint: mix(a.tint, b.tint, k),
            sun: mix(a.sun, b.sun, k),
            moon: mix(a.moon, b.moon, k),
            lamp: lerp(a.lamp, b.lamp, k),
            star: lerp(a.star, b.star, k)
        };
    }

    function gradient({ low, top }) {
        const css = c => `rgb(${c.map(v => Math.round(v * 255)).join(' ')})`;
        const stops = [0, 8, 16, 24, 32, 40, 50].map(y => {
            const u = Math.max(0, Math.min(1, (.5 - y / 100) / .52));
            return `${css(mix(low, top, u * u * (3 - 2 * u)))} ${y}%`;
        });
        return `linear-gradient(${stops.join(',')})`;
    }

    function aim(value, [turn, rise, show], ax) {
        const a = turn * ax;
        value[0] = Math.sin(a) * Math.cos(rise);
        value[1] = Math.sin(rise);
        value[2] = -Math.cos(a) * Math.cos(rise);
        value[3] = show;
    }

    return {
        AIR,
        uniforms,
        at,
        dome(T, shared) {
            const own = {
                uTurn: { value: new T.Matrix3() },
                uLens: { value: [LENS, LENS] },
                uFine: { value: 1 },
                uStar: { value: 0 },
                uSun: { value: [0, 1, 0, 0] },
                uMoon: { value: [0, 1, 0, 0] }
            };
            const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, depthTest: false, depthWrite: false, uniforms: { ...uniforms, uView: shared.uView, uQuiet: shared.uQuiet, ...own } }));
            mesh.frustumCulled = false;
            mesh.renderOrder = -30;
            s.dome = own;
            s.veil = document.querySelector('.mood__veil');
            return mesh;
        },
        lamps(T, { veil, shared, list, many }) {
            const place = [];
            const corner = [];
            const hue = [];
            const beat = [];
            const index = [];
            const add = (points, corners, colour, tempo) => {
                const from = place.length / 3;
                points.forEach((point, i) => {
                    place.push(...point);
                    corner.push(...corners[i]);
                    hue.push(...colour);
                    beat.push(...tempo);
                });
                index.push(from, from + 1, from + 2, from, from + 2, from + 3);
            };
            const square = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
            list.forEach(({ spot, size, colour, mode = 1, phase = 0, facing = 0, pool, beam }) => {
                const c = rgb(colour);
                const [x, y, z] = spot;
                if (beam) add([[x, y, z - beam[1]], [x + beam[0], y, z - beam[2]], [x + beam[0], y, z + beam[2]], [x, y, z + beam[1]]], [[0, -1], [1, -1], [1, 1], [0, 1]], c, [1, -1, 0, 0]);
                else if (pool) add(square.map(([u, v]) => [x + u * size, y, z + v * size]), square, c, [1, 0, 0, 0]);
                else add([spot, spot, spot, spot], square, c, [size, mode, phase, facing]);
            });
            const geo = new T.BufferGeometry();
            geo.setAttribute('position', new T.BufferAttribute(new Float32Array(place), 3));
            geo.setAttribute('corner', new T.BufferAttribute(new Float32Array(corner), 2));
            geo.setAttribute('hue', new T.BufferAttribute(new Float32Array(hue), 3));
            geo.setAttribute('beat', new T.BufferAttribute(new Float32Array(beat), 4));
            geo.setIndex(index);
            const skin = new T.ShaderMaterial({
                vertexShader: LAMP_VERT,
                fragmentShader: lampFrag(veil),
                side: T.DoubleSide,
                transparent: true,
                depthWrite: false,
                blending: T.AdditiveBlending,
                defines: many ? { MANY: 1 } : {},
                uniforms: { ...uniforms, uView: shared.uView, uQuiet: shared.uQuiet }
            });
            const mesh = many ? new T.InstancedMesh(geo, skin, many) : new T.Mesh(geo, skin);
            mesh.frustumCulled = false;
            mesh.renderOrder = 5;
            return mesh;
        },
        resize(aspect, ratio, ax) {
            if (!s.dome) return;
            s.ax = ax;
            s.dome.uLens.value[0] = LENS * aspect;
            s.dome.uFine.value = ratio;
        },
        draw(hour, t, camera) {
            const now = s.now = at(hour);
            uniforms.uLow.value = now.low;
            uniforms.uTop.value = now.top;
            uniforms.uBelt.value = now.belt;
            uniforms.uTint.value = now.tint;
            uniforms.uLamp.value = now.lamp;
            uniforms.uTime.value = t;
            camera.updateMatrixWorld();
            s.dome.uTurn.value.setFromMatrix4(camera.matrixWorld);
            s.dome.uLens.value[1] = Math.tan(camera.fov * Math.PI / 360);
            s.dome.uLens.value[0] = s.dome.uLens.value[1] * camera.aspect;
            s.dome.uStar.value = now.star;
            aim(s.dome.uSun.value, now.sun, s.ax);
            aim(s.dome.uMoon.value, now.moon, s.ax);
            const veil = gradient(now);
            if (s.veil && veil !== s.veiled) s.veil.style.backgroundImage = s.veiled = veil;
        },
        light: () => (s.now ? s.now : PLAN[0]),
        dress(hour) {
            const now = at(hour);
            const step = hour * (PLAN.length - 1);
            document.documentElement.dataset.sky = step > DUSK ? 'night' : step > WARM ? 'dusk' : 'day';
            document.body.style.setProperty('--sky', gradient(now));
            const meta = document.querySelector('meta[name="theme-color"]');
            if (meta) meta.content = `#${now.top.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;
        },
        undress() {
            delete document.documentElement.dataset.sky;
            document.body.style.removeProperty('--sky');
            const meta = document.querySelector('meta[name="theme-color"]');
            if (meta) meta.content = '#fcfbf8';
        }
    };
})();
