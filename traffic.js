const Traffic = (() => {
    const AVENUE = [[-30, 9], [-19, 4.4], [-11.8, 0], [-5, -4.6], [-.1, -10.6], [1.3, -18.4], [2.2, -27], [4.2, -35], [4.4, -43], [.4, -51], [-3.8, -59], [-3.4, -67], [1, -74], [4.6, -81], [3.2, -88], [-1.6, -94], [-4.4, -100], [-3.8, -106], [-1.8, -112], [-2, -118], [-4.8, -124], [-6, -130], [-3, -136], [1.8, -142], [3.6, -148], [1.4, -154], [-3, -160], [-4.8, -166], [-3, -172], [-1.2, -178], [-.4, -185], [.4, -195], [3.4, -207], [4.4, -220], [2, -235], [-4, -252]];
    const EXPRESS = [[34, 4], [24, -2], [15.6, -6.4], [9.2, -11], [5.4, -17], [3.4, -24], [.4, -31], [-3.2, -38], [-4.6, -46], [-2, -54], [2.4, -61], [4.4, -68], [2.2, -76], [-1, -83], [-.6, -90], [1.6, -97], [2.4, -104], [3.2, -111], [5, -118], [7, -125], [7, -132], [4.2, -139], [1.4, -146], [1.6, -153], [4.4, -160], [4.8, -167], [1.6, -173], [-1.8, -179], [-3, -187], [-3.2, -197], [-3.8, -208], [-4, -221], [-1, -235], [5, -252]];
    const LIFT = 1.9;
    const ROADS = [
        { points: AVENUE, half: 1.52, lift: 0, lanes: [[.42, 1, 3.1, 'fast'], [1.1, 1, 2.2, 'slow'], [-.42, -1, 3.1, 'fast'], [-1.1, -1, 2.2, 'slow']] },
        { points: EXPRESS, half: 1.08, lift: LIFT, lanes: [[.5, 1, 3.8, 'fast'], [-.5, -1, 3.8, 'fast']] }
    ];
    const MIX = {
        fast: ['sedan', 'mini', 'sedan', 'taxi', 'mini', 'van', 'sedan'],
        slow: ['bus', 'sedan', 'truck', 'mini', 'taxi', 'van', 'mini', 'truck']
    };
    const PAINT = ['#fffdf8', '#f8a51c', '#f6d79f', '#e98a45', '#fffdf8', '#5d554c', '#fbe3bd', '#c9b79a'];
    const METRE = .266;
    const LONG = { sedan: 1.25, taxi: 1.25, mini: 1.04, van: 1.33, bus: 3.24, truck: 2.05 };
    const AIR = [
        { depth: 34, low: 6.4, rise: 4.6, bow: 7, way: 1, period: 31, from: .42, size: 1.05 }
    ];
    const SCENIC = [[12.5, -21, 6.6, 3.4], [13, -118, 5.8, 3.9], [-12.5, -190, 6.6, 3.4]];
    const TRAIL = 14;
    const WALK = .72;
    const KERB = 1.96;
    const SAND = 5.4;
    const SOFT = 5;
    const SIGHT = 46;
    const CHUNK = 17;
    const PLOT = [-60, -270, 120, 290];
    const SPIN = 19;
    const GLASS = '#6d6358';
    const TYRE = '#4b453f';
    const HEAD = '#ffe9b4';
    const TAIL = '#ff3a22';
    const STREET = '#ffc46b';
    const BEAMS = {
        sedan: [2.32, -2.39, .6, .74], taxi: [2.32, -2.39, .6, .74], mini: [1.92, -1.96, .62, .7],
        van: [2.48, -2.52, .74, .86], bus: [6.09, -6.1, .95, 1.07], truck: [3.88, -3.9, .78, .88]
    };
    const WINGS = [
        { spot: [-.56, .1, -1.86], size: .3, colour: '#ff3d2e' },
        { spot: [-.56, .1, 1.86], size: .3, colour: '#4dff9a' },
        { spot: [-1.76, .06, 0], size: .2, colour: '#ffffff' },
        { spot: [-.62, .1, -1.9], size: .5, colour: '#ffffff', mode: 3 },
        { spot: [-.62, .1, 1.9], size: .5, colour: '#ffffff', mode: 3 },
        { spot: [0, .27, 0], size: .34, colour: '#ff3d2e', mode: 2 },
        { spot: [.1, -.27, 0], size: .34, colour: '#ff3d2e', mode: 2, phase: 1.2 },
        { spot: [.62, -.1, -.3], size: .34, colour: '#fff3d0', facing: 1 },
        { spot: [.62, -.1, .3], size: .34, colour: '#fff3d0', facing: 1 }
    ];

    const s = {
        T: null,
        lib: null,
        group: null,
        roads: [],
        kinds: {},
        jets: null,
        then: 0,
        props: null,
        screws: null,
        whirl: null,
        trails: [],
        blocks: [],
        posts: [],
        ax: 0,
        fit: 1,
        lean: false,
        lit: []
    };

    const VEIL = `${Sky.AIR}
varying float vFar;
float veil() {
    vec2 at = gl_FragCoord.xy / uView;
    float fog = max(mist(vFar), 1.0 - smoothstep(3.2, 5.0, vFar));
    float mid = (1.0 - smoothstep(0.12, 0.46, length((at - 0.5) * vec2(1.0, 0.85)))) * 0.5;
    return max(max(fog, clear(at)), max(mid, hush(at) * 0.86));
}`;

    const ROAD_VERT = `
attribute vec3 road;
varying vec3 vSpot;
varying vec3 vRoad;
varying vec3 vN;
varying float vFar;
void main() {
    vSpot = (modelMatrix * vec4(position, 1.0)).xyz;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vRoad = road;
    vN = normal;
    vFar = -mv.z;
    gl_Position = projectionMatrix * mv;
}`;

    const ROAD_FRAG = `${VEIL}
uniform float uHalf;
uniform float uWide;
varying vec3 vSpot;
varying vec3 vRoad;
varying vec3 vN;
float stroke(float d, float w) {
    float soft = fwidth(d) * 1.2 + 0.002;
    return 1.0 - smoothstep(w, w + soft, abs(d));
}
vec2 jitter(vec2 p) {
    return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}

float stones(vec2 q) {
    vec2 cell = floor(q);
    vec2 at = q - cell;
    float first = 9.0;
    float second = 9.0;
    for (int i = -1; i <= 1; i++) {
        for (int j = -1; j <= 1; j++) {
            vec2 near = vec2(float(i), float(j));
            float d = length(near + 0.2 + jitter(cell + near) * 0.6 - at);
            if (d < first) {
                second = first;
                first = d;
            } else {
                second = min(second, d);
            }
        }
    }
    return second - first;
}

vec3 calcada(vec2 q) {
    float x = mod(q.x + 1.0, 4.0) - 1.0;
    float way = x < 1.0 ? 1.0 : -1.0;
    if (way < 0.0) x -= 2.0;
    float y = q.y * way;
    float band = floor(y - sqrt(max(0.0, 1.0 - x * x)));
    vec2 low = vec2(x, y - band);
    vec2 high = vec2(x, y - band - 1.0);
    if (high.y < 0.0) high.x -= x < 0.0 ? -2.0 : 2.0;
    float a = abs(length(low) - 1.0);
    float b = abs(length(high) - 1.0);
    vec2 face = normalize(a < b ? low : high) * vec2(1.0, way);
    float blur = abs(dot(face, dFdx(q))) + abs(dot(face, dFdy(q))) + 0.0001;
    float odd = mod(band + (way < 0.0 ? 1.0 : 0.0), 2.0) < 0.5 ? 1.0 : -1.0;
    float wide = max(length(dFdx(q)), length(dFdy(q)));
    float dark = clamp(0.5 + odd * min(a, b) / blur, 0.0, 1.0);
    dark = mix(0.5, dark, 1.0 - smoothstep(0.55, 1.5, wide));
    float seam = 0.0;
    if (wide < 0.12) seam = (1.0 - smoothstep(0.05, 0.05 + wide * 6.0, stones(q * 4.4))) * (1.0 - smoothstep(0.05, 0.12, wide));
    vec3 white = mix(vec3(0.995, 0.985, 0.962), vec3(0.78, 0.735, 0.665), seam * 0.6);
    vec3 black = mix(vec3(0.39, 0.352, 0.308), vec3(0.72, 0.675, 0.605), seam * 0.6);
    return mix(white, black, dark);
}

float dash(float v, float gap) {
    float f = abs(fract(v / gap) - 0.5) * gap;
    float soft = fwidth(v) * 1.2 + 0.002;
    return 1.0 - smoothstep(gap * 0.24, gap * 0.24 + soft, f);
}
void main() {
    float u = vRoad.x;
    float v = vRoad.y;
    float kind = vRoad.z;
    vec3 c = vec3(0.949, 0.886, 0.784);
    if (kind < 0.5) {
        float marks = stroke(abs(u) - (uHalf - 0.12), 0.022);
        if (uWide > 0.5) {
            marks = max(marks, stroke(abs(u) - 0.05, 0.018));
            marks = max(marks, stroke(abs(u) - 0.76, 0.022) * dash(v, 1.5));
        } else {
            marks = max(marks, stroke(u, 0.026) * dash(v, 1.5));
        }
        c = mix(c, vec3(1.0, 0.992, 0.965), marks);
    } else if (kind < 1.5) {
        c = mix(vec3(0.925, 0.823, 0.67), vec3(0.965, 0.898, 0.79), smoothstep(-0.2, 0.7, vN.x * -0.6 + vN.z * 0.7));
    } else if (kind < 2.5) {
        c = vec3(1.0, 0.984, 0.945);
    } else if (kind < 3.5) {
        c = vec3(0.847, 0.682, 0.467);
    } else {
        float soft = fwidth(v) + 0.0001;
        float joint = (1.0 - smoothstep(0.007, 0.007 + soft * 1.3, abs(fract(v / 0.36) - 0.5) * 0.36)) * clamp(0.03 / soft, 0.0, 1.0);
        float rio = kind - 4.0;
        c = mix(vec3(0.984, 0.968, 0.936), vec3(0.87, 0.822, 0.745), joint * 0.8 * (1.0 - smoothstep(0.0, 0.6, rio)));
        if (rio > 0.0) c = mix(c, calcada(vec2(v, abs(u) - uHalf - 0.22) / 0.276), smoothstep(0.15, 1.0, rio));
    }
    gl_FragColor = vec4(mix(shaded(c, vSpot) * uTint, air(), veil()), 1.0);
}`;

    const SHADE_FRAG = `${VEIL}
varying vec3 vRoad;
varying vec3 vN;
void main() {
    float a = (1.0 - smoothstep(0.45, 1.0, abs(vRoad.x))) * 0.2 * (1.0 - veil());
    gl_FragColor = vec4(vec3(0.62, 0.45, 0.22) * uTint * uTint, a);
}`;

    const BODY_VERT = `
uniform float uGrow;
attribute vec3 onormal;
attribute vec3 tint;
attribute float own;
attribute vec3 paint;
varying vec3 vN;
varying vec3 vC;
varying vec2 vGlow;
varying vec3 vSpot;
varying float vFar;
void main() {
    mat4 m = modelViewMatrix * instanceMatrix;
    vSpot = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
    vec4 mv = m * vec4(position + onormal * uGrow, 1.0);
    vN = mat3(m) * normal;
    vC = own > 0.5 && own < 1.5 ? paint : tint;
    vGlow = vec2(own, position.x);
    vFar = -mv.z;
    gl_Position = projectionMatrix * mv;
}`;

    const BODY_FRAG = `${VEIL}
uniform vec3 uInk;
uniform float uLine;
varying vec3 vN;
varying vec3 vC;
varying vec2 vGlow;
varying vec3 vSpot;
void main() {
    float d = dot(normalize(vN), normalize(vec3(-0.5, 0.75, 0.45)));
    vec3 c = vC * mix(vec3(0.83, 0.79, 0.74), vec3(0.95, 0.93, 0.9), smoothstep(-0.12, -0.06, d));
    c = mix(c, vC, smoothstep(0.42, 0.48, d));
    c = shaded(mix(c, uInk, uLine), vSpot);
    float hide = veil();
    if (vGlow.x > 5.5) c *= 1.0 - 0.5 * uLamp;
    c = mix(c * (uTint + 0.075 * uLamp), air(), hide);
    if (vGlow.x > 1.5 && vGlow.x < 5.5 && uLine < 0.5) {
        vec3 bulb = vGlow.x < 2.5 ? vec3(1.0, 0.95, 0.8) : vGlow.x < 3.5 ? vec3(1.0, 0.24, 0.13) : vec3(1.0, 0.85, 0.55);
        float lit = vGlow.x < 4.5 ? 1.0 : smoothstep(0.3, 0.42, abs(fract(vGlow.y * 9.0) - 0.5) * 2.0);
        c = mix(c, bulb, lit * uLamp * (1.0 - max(hide * 0.9, clear(gl_FragCoord.xy / uView))));
    }
    gl_FragColor = vec4(c, 1.0);
}`;

    const TRAIL_VERT = `
attribute vec2 trail;
varying vec2 vTrail;
varying float vFar;
void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vTrail = trail;
    vFar = -mv.z;
    gl_Position = projectionMatrix * mv;
}`;

    const TRAIL_FRAG = `${VEIL}
varying vec2 vTrail;
void main() {
    float a = pow(1.0 - vTrail.x, 1.8) * smoothstep(0.0, 0.12, vTrail.x);
    a *= 1.0 - smoothstep(0.1, 1.0, abs(vTrail.y));
    gl_FragColor = vec4(mix(vec3(0.965, 0.86, 0.68), uTint, uLamp * 0.7), a * 0.6 * (1.0 - uLamp * 0.45) * (1.0 - veil()));
}`;

    const LAND_VERT = `
varying vec2 vAt;
varying float vFar;
void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vAt = position.xz;
    vFar = -mv.z;
    gl_Position = projectionMatrix * mv;
}`;

    const LAND_FRAG = `${VEIL}
uniform vec4 uWater[2];
uniform sampler2D uGreen;
uniform vec4 uPlot;
uniform float uAcross;
varying vec2 vAt;
float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float park(vec2 at) {
    return (texture2D(uGreen, (vec2(at.x / uAcross, at.y) - uPlot.xy) / uPlot.zw).r - 0.5) * 2.0;
}
float cut(float v, float at) {
    float soft = fwidth(v) + 0.002;
    return smoothstep(at - soft, at + soft, v);
}
void main() {
    float broad = noise(vAt * 0.13) * 0.62 + noise(vAt * 0.31 + 7.0) * 0.38;
    float edge = vAt.y + (noise(vAt * 0.22 + 3.0) - 0.5) * 9.0;
    float rio = smoothstep(54.0, 72.0, -edge) * (1.0 - smoothstep(152.0, 170.0, -edge));

    float grain = (noise(vAt * 9.0) - 0.5) * (1.0 - smoothstep(0.05, 0.3, fwidth(vAt.y)));
    vec3 paved = mix(vec3(0.957, 0.94, 0.908), vec3(0.93, 0.908, 0.868), smoothstep(0.3, 0.75, broad));
    paved = mix(paved, mix(vec3(0.972, 0.945, 0.893), vec3(0.95, 0.915, 0.85), smoothstep(0.3, 0.75, broad)), rio);
    paved -= grain * mix(0.018, 0.024, rio);

    float field = park(vAt);
    vec2 slope = vec2(park(vAt + vec2(0.6, 0.0)) - field, park(vAt + vec2(0.0, 0.6)) - field) / 0.6;
    float inside = field / max(length(slope), 0.03);
    vec3 grass = mix(vec3(0.835, 0.89, 0.71), vec3(0.768, 0.843, 0.616), smoothstep(0.3, 0.72, broad));
    grass = mix(grass, vec3(0.71, 0.8, 0.545), smoothstep(0.52, 0.8, noise(vAt * 0.7 + 31.0)) * 0.5);
    grass -= grain * 0.07;
    float tuft = (noise(vAt * 1.9 + 5.0) - 0.5) * 0.9 + grain * 0.7;
    paved = mix(paved, grass, smoothstep(-0.85, 0.85, inside + tuft));

    vec3 beach = mix(vec3(0.988, 0.936, 0.815), vec3(0.972, 0.901, 0.748), smoothstep(0.38, 0.66, broad));
    beach = mix(beach, vec3(0.957, 0.873, 0.698), smoothstep(0.56, 0.8, broad) * 0.8);
    float ripple = vAt.y * 2.1 + noise(vAt * 0.42) * 7.0 + vAt.x * 0.5;
    float crease = (1.0 - smoothstep(0.0, 0.22, abs(fract(ripple * 0.5) - 0.5))) * (1.0 - smoothstep(0.2, 0.6, fwidth(ripple)));
    beach = mix(beach, vec3(0.945, 0.852, 0.665), crease * 0.34 * smoothstep(0.42, 0.62, noise(vAt * 0.19 + 11.0)));

    float shore = 9.0;
    float sea = 99.0;
    for (int i = 0; i < 2; i++) {
        vec2 p = vAt - uWater[i].xy;
        float q = length(p / uWater[i].zw) + (noise(vAt * 0.5 + float(i) * 5.0) - 0.5) * 0.09;
        shore = min(shore, q);
        sea = min(sea, length(p) * (1.0 - 1.0 / max(q, 0.01)));
    }
    float reach = sea + (noise(vAt * 0.16 + 5.0) - 0.5) * 2.4;
    vec2 rest = (vAt - uWater[0].xy + uWater[0].zw * vec2(0.75, 1.4)) / (uWater[0].zw * vec2(0.45, 1.2));
    reach -= 5.5 * (1.0 - smoothstep(0.55, 1.35, length(rest)));
    float drift = (noise(vAt * 0.55 + 17.0) - 0.5) * 1.5 + grain * 1.6;
    float sand = rio * (1.0 - smoothstep(2.6, 8.2, reach + drift));
    vec3 c = mix(paved, beach, sand);
    c = mix(c, vec3(0.93, 0.838, 0.655), 1.0 - cut(shore, 1.035));
    vec3 water = mix(vec3(0.79, 0.886, 0.906), vec3(0.865, 0.93, 0.936), cut(shore, 0.9));
    c = mix(c, water, 1.0 - cut(shore, 1.0));
    c = shaded(c, vec3(vAt.x, uCast.w, vAt.y));
    float far = mist(vFar);
    gl_FragColor = vec4(mix(c * uTint, air(), max(far, veil())), 1.0);
}`;

    const BLOT_VERT = `
varying vec2 vSpot;
varying float vFar;
void main() {
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vSpot = uv - 0.5;
    vFar = -mv.z;
    gl_Position = projectionMatrix * mv;
}`;

    const BLOT_FRAG = `${VEIL}
varying vec2 vSpot;
void main() {
    float a = (1.0 - smoothstep(0.3, 0.5, length(vSpot))) * 0.24 * (1.0 - veil());
    gl_FragColor = vec4(vec3(0.46, 0.39, 0.22) * uTint * uTint, a);
}`;

    const BLUR_VERT = `
varying vec2 vDisc;
varying float vFar;
void main() {
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vDisc = position.yz;
    vFar = -mv.z;
    gl_Position = projectionMatrix * mv;
}`;

    const BLUR_FRAG = `${VEIL}
varying vec2 vDisc;
void main() {
    float r = length(vDisc);
    float behind = mod(-atan(vDisc.y, vDisc.x), 2.0943951);
    float sweep = exp(-behind * 1.7) * 0.5 + 0.07;
    float disc = smoothstep(0.07, 0.16, r) * (1.0 - smoothstep(0.45, 0.48, r));
    float tip = smoothstep(0.385, 0.4, r) * (1.0 - smoothstep(0.455, 0.475, r));
    vec3 c = mix(vec3(0.46, 0.4, 0.34), vec3(0.973, 0.647, 0.11), tip);
    gl_FragColor = vec4(c * uTint, disc * min(1.0, sweep * (1.0 + tip * 0.7)) * (1.0 - veil()));
}`;

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const mod = (v, n) => ((v % n) + n) % n;
    const noise = n => {
        const v = Math.sin(n * 12.9898 + 4.1) * 43758.5453;
        return v - Math.floor(v);
    };

    function trace(points) {
        const { T } = s;
        const curve = new T.Curve();
        const at = i => points[clamp(i, 0, points.length - 1)];
        curve.getPoint = (u, out = new T.Vector3()) => {
            const f = u * (points.length - 1);
            const i = Math.min(points.length - 2, Math.floor(f));
            const t = f - i;
            const w = [(1 - t) ** 3, 3 * t ** 3 - 6 * t * t + 4, -3 * t ** 3 + 3 * t * t + 3 * t + 1, t ** 3];
            const mix = axis => w.reduce((sum, v, k) => sum + v * at(i + k - 1)[axis], 0) / 6;
            return out.set(mix(0), 0, mix(1));
        };
        curve.arcLengthDivisions = 2400;
        const length = curve.getLength();
        const count = Math.ceil(length / .4);
        const spots = curve.getSpacedPoints(count);
        return { length, count, step: length / count, x: spots.map(p => p.x), z: spots.map(p => p.z) };
    }

    function locate(path, d, out) {
        const f = clamp(d / path.step, 0, path.count - .001);
        const i = Math.floor(f);
        const k = f - i;
        const m = Math.max(0, i - 1);
        const j = i + 1;
        const b = Math.min(path.count, i + 2);
        const { ax } = s;
        out.x = (path.x[i] + (path.x[j] - path.x[i]) * k) * ax;
        out.z = path.z[i] + (path.z[j] - path.z[i]) * k;
        const ux = (path.x[j] - path.x[m]) * (1 - k) + (path.x[b] - path.x[i]) * k;
        const uz = (path.z[j] - path.z[m]) * (1 - k) + (path.z[b] - path.z[i]) * k;
        const len = Math.hypot(ux * ax, uz) || 1;
        out.tx = ux * ax / len;
        out.tz = uz / len;
        return out;
    }

    function near(x, z, path, ax = 1) {
        let best = 1e9;
        for (let i = 0; i <= path.count; i += 2) best = Math.min(best, Math.hypot(path.x[i] * ax - x, path.z[i] - z));
        return best;
    }

    function uniforms(extra) {
        const { shared } = s.lib;
        return { uView: shared.uView, uQuiet: shared.uQuiet, ...Sky.uniforms, ...extra };
    }

    function promenade(path, half) {
        const rows = path.count + 1;
        const spot = {};
        const reach = Math.round(SOFT / path.step);
        return [-1, 1].map(way => {
            const raw = Array.from({ length: rows }, (unused, i) => {
                locate(path, i * path.step, spot);
                const o = way * (half + 1.9) * s.fit;
                const x = spot.x - spot.tz * o;
                const z = spot.z + spot.tx * o;
                return s.lib.shared.uWater.value.some(sea => {
                    const dx = x - sea.x;
                    const dz = z - sea.y;
                    const q = Math.hypot(dx / sea.z, dz / sea.w);
                    return Math.hypot(dx, dz) * (1 - 1 / Math.max(q, .01)) < SAND;
                }) ? 1 : 0;
            });
            const first = raw.indexOf(1);
            const last = raw.lastIndexOf(1);
            const more = Math.round((last - first + 1) / 2);
            if (first >= 0) raw.fill(1, Math.max(0, first - more), last + more + 1);
            return raw.map((unused, i) => {
                let sum = 0;
                let all = 0;
                for (let k = -reach; k <= reach; k++) {
                    const w = 1 + Math.cos(k / (reach + 1) * Math.PI);
                    sum += w * (raw[i + k] || 0);
                    all += w;
                }
                return sum / all;
            });
        });
    }

    function strips(half, lift) {
        if (!lift) {
            const kerb = half + .22;
            const walk = kerb + WALK;
            return [
                [-walk - .035, .014, -walk, .014, 3], [-walk, .03, -kerb, .03, 4], [kerb, .03, walk, .03, 4], [walk, .014, walk + .035, .014, 3],
                [-half - .22, .012, -half - .15, .012, 3], [-half - .15, .02, -half, .02, 2],
                [-half, .024, half, .024, 0],
                [half, .02, half + .15, .02, 2], [half + .15, .012, half + .22, .012, 3]
            ];
        }
        const rim = half + .13;
        const top = lift + .17;
        const low = lift - .3;
        return [
            [-rim - .01, low, -rim - .01, low + .035, 3], [-rim, low, -rim, top, 1], [-rim - .01, top - .035, -rim - .01, top, 3], [-rim, top, -half, top, 2], [-half, top, -half, lift, 1],
            [-half, lift, half, lift, 0],
            [half, lift, half, top, 1], [half, top, rim, top, 2], [rim + .01, top, rim + .01, top - .035, 3], [rim, top, rim, low, 1], [rim + .01, low + .035, rim + .01, low, 3]
        ];
    }

    function ribbon(path, list) {
        const { T } = s;
        const rows = path.count + 1;
        const index = [];
        list.forEach((unused, k) => {
            const base = k * rows * 2;
            for (let i = 0; i < rows - 1; i++) {
                const a = base + i * 2;
                index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
            }
        });
        const g = new T.BufferGeometry();
        const size = list.length * rows * 2;
        ['position', 'normal', 'road'].forEach(name => g.setAttribute(name, new T.BufferAttribute(new Float32Array(size * 3), 3)));
        g.setIndex(index);
        return g;
    }

    function lay(road) {
        const { path, list, geo, shade, half, lift } = road;
        const { fit } = s;
        const { FLOOR } = s.lib;
        const spot = {};
        const rows = path.count + 1;
        const walk = lift ? null : promenade(path, half);
        const fill = (g, strip, k, push) => {
            const [o0, h0, o1, h1, kind] = strip;
            const pos = g.attributes.position;
            const nor = g.attributes.normal;
            const mark = g.attributes.road;
            const lx = h1 - h0;
            for (let i = 0; i < rows; i++) {
                locate(path, i * path.step, spot);
                const rx = -spot.tz;
                const rz = spot.tx;
                const kerb = half + .22;
                const rio = walk ? walk[o0 + o1 > 0 ? 1 : 0][i] : 0;
                const room = 1 + rio * 1.3;
                [[o0, h0], [o1, h1]].forEach(([wide, h], j) => {
                    const o = Math.abs(wide) > kerb && !lift ? Math.sign(wide) * (kerb + (Math.abs(wide) - kerb) * room) : wide;
                    const at = (k * rows + i) * 2 + j;
                    pos.setXYZ(at, spot.x + (rx * o + push) * fit, FLOOR + h * fit, spot.z + (rz * o + push * .4) * fit);
                    nor.setXYZ(at, -rx * Math.sign(lx), lx ? 0 : 1, -rz * Math.sign(lx));
                    mark.setXYZ(at, kind === 9 ? j * 2 - 1 : o, i * path.step / (kind === 4 ? fit : 1), kind === 4 ? 4 + rio : kind);
                });
            }
            [pos, nor, mark].forEach(attribute => { attribute.needsUpdate = true; });
        };
        list.forEach((strip, k) => fill(geo, strip, k, 0));
        if (shade) fill(shade, [-half - .5, .04, half + .5, .04, 9], 0, .75);
        road.lift = lift;
    }

    const swell = (x, z) => {
        const i = Math.floor(x);
        const j = Math.floor(z);
        const ease = v => v * v * (3 - 2 * v);
        const u = ease(x - i);
        const v = ease(z - j);
        const at = (a, b) => noise(a * 17.13 + b * 131.7);
        return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
    };

    function green(x, z) {
        let v = swell(x * .105 + 40, z * .105 + 60) * .68 + swell(x * .24 + 11, z * .24 + 83) * .32 - .45;
        s.lib.towns.forEach(([cx, cz, w, d]) => {
            const q = clamp((1.25 - Math.hypot((x - cx) / w, (z - cz) / d)) / .45, 0, 1);
            v -= q * .5;
        });
        return v;
    }

    function parks() {
        const { T } = s;
        const [x0, z0, wide, deep] = PLOT;
        const [cols, rows] = [256, 448];
        const data = new Uint8Array(cols * rows);
        for (let j = 0; j < rows; j++) {
            for (let i = 0; i < cols; i++) data[j * cols + i] = Math.round(clamp(green(x0 + (i + .5) / cols * wide, z0 + (j + .5) / rows * deep) * .5 + .5, 0, 1) * 255);
        }
        const map = new T.DataTexture(data, cols, rows, T.RedFormat);
        map.minFilter = map.magFilter = T.LinearFilter;
        map.unpackAlignment = 1;
        map.needsUpdate = true;
        return map;
    }

    function ground() {
        const { T } = s;
        const { FLOOR, shared } = s.lib;
        s.across = { value: 1 };
        const land = new T.Mesh(new T.PlaneGeometry(190, 330).rotateX(-Math.PI / 2).translate(0, FLOOR - .012, -130), new T.ShaderMaterial({ vertexShader: LAND_VERT, fragmentShader: LAND_FRAG, uniforms: uniforms({ uWater: shared.uWater, uGreen: { value: parks() }, uPlot: { value: PLOT }, uAcross: s.across }) }));
        land.frustumCulled = false;
        land.renderOrder = -10;
        land.material.depthTest = land.material.depthWrite = false;
        s.group.add(land);
    }

    function pave() {
        const { T } = s;
        s.roads = ROADS.map(({ points, half, lift, lanes }, i) => {
            const path = trace(points);
            const list = strips(half, lift);
            const geo = ribbon(path, list);
            const road = { path, list, geo, half, lift, lanes, shade: null };
            const mesh = new T.Mesh(geo, new T.ShaderMaterial({ vertexShader: ROAD_VERT, fragmentShader: ROAD_FRAG, side: T.DoubleSide, uniforms: uniforms({ uHalf: { value: half }, uWide: { value: i ? 0 : 1 } }) }));
            mesh.frustumCulled = false;
            s.group.add(mesh);
            if (lift) {
                road.shade = ribbon(path, [0]);
                const cast = new T.Mesh(road.shade, new T.ShaderMaterial({ vertexShader: ROAD_VERT, fragmentShader: SHADE_FRAG, side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: uniforms({}) }));
                cast.frustumCulled = false;
                cast.renderOrder = 2;
                s.group.add(cast);
            }
            return road;
        });
    }

    function model(parts) {
        const { T } = s;
        const { fuse } = s.lib;
        const geo = fuse(T, parts.map(part => part.g));
        const total = geo.attributes.position.count;
        const tint = new Float32Array(total * 3);
        const own = new Float32Array(total);
        const edge = geo.attributes.onormal;
        let at = 0;
        parts.forEach(({ g, tone, mine, bare, glow }) => {
            const count = g.index ? g.index.count : g.attributes.position.count;
            const c = [1, 3, 5].map(i => parseInt(tone.slice(i, i + 2), 16) / 255);
            for (let i = at; i < at + count; i++) {
                tint.set(c, i * 3);
                own[i] = mine ? 1 : glow || 0;
                if (bare) edge.setXYZ(i, 0, 0, 0);
            }
            at += count;
        });
        geo.setAttribute('tint', new T.BufferAttribute(tint, 3));
        geo.setAttribute('own', new T.BufferAttribute(own, 1));
        return geo;
    }

    const block = (w, h, d, x, y, z) => new s.T.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
    const paintable = g => ({ g, tone: '#ffffff', mine: true });
    const toned = (g, tone, bare, glow) => ({ g, tone, bare, glow });

    function side(points, wide, bevel = .03) {
        const { T } = s;
        const depth = wide - bevel * 2;
        return new T.ExtrudeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 1 }).translate(0, 0, -depth / 2);
    }

    function wheels(spots, r, half, steel) {
        const { T } = s;
        const wide = r * .66;
        const face = half + .03;
        const disc = (radius, deep, z, tone, sides = 22) => toned(new T.CylinderGeometry(radius, radius, deep, sides).rotateX(Math.PI / 2).translate(0, 0, z), tone, true);
        return spots.flatMap(x => [1, -1].flatMap(way => {
            const tyre = new T.LatheGeometry([[r * .6, -wide / 2], [r * .93, -wide / 2], [r, -wide * .3], [r, wide * .3], [r * .93, wide / 2], [r * .6, wide / 2]].map(([a, b]) => new T.Vector2(a, b)), 22).rotateX(Math.PI / 2).translate(0, 0, way * (face - wide / 2));
            const parts = [toned(tyre, TYRE), disc(r * .67, .03, way * (face - .012), '#f1ebdf'), disc(r * .575, .03, way * (face - .004), steel ? '#cfc5b4' : '#857b6e')];
            if (steel) {
                parts.push(disc(r * .3, .05, way * face, '#8d8274', 14), disc(r * .17, .08, way * face, '#f1ebdf', 12));
            } else {
                for (let i = 0; i < 5; i++) parts.push(toned(new T.BoxGeometry(r * .15, r * .56, .03).translate(0, r * .3, 0).rotateZ(i / 5 * Math.PI * 2).translate(0, 0, way * (face + .006)), '#f1ebdf', true));
                parts.push(disc(r * .15, .04, way * (face + .008), '#cfc5b4', 12));
            }
            parts.push(toned(new T.CylinderGeometry(r * 1.17, r * 1.17, .03, 22, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0, 0, way * (half - .01)), '#3b3630', true));
            parts.forEach(({ g }) => g.translate(x, r, 0));
            return parts;
        }));
    }

    const pane = (x0, y0, x1, y1, wide) => {
        const turn = Math.atan2(y1 - y0, x1 - x0);
        return toned(new s.T.BoxGeometry(Math.hypot(x1 - x0, y1 - y0), .1, wide).rotateZ(turn).translate((x0 + x1) / 2, (y0 + y1) / 2, 0), GLASS, true);
    };
    const lamps = (front, back, y, z, high = .16) => [z, -z].flatMap(at => [toned(block(.1, high, .36, front, y, at), '#fff0b8', false, 2), toned(block(.1, high, .34, back, y, at), '#e0602a', false, 3)]);
    const shadow = (w, d) => toned(block(w, .012, d, 0, .012, 0), '#d8c4a2', true, 6);

    const glare = ([front, back, z, y]) => [1, -1].flatMap(way => [
        { spot: [front * METRE, y * METRE, z * way * METRE], size: .2, colour: HEAD, facing: 1 },
        { spot: [back * METRE, y * METRE, z * way * METRE], size: .13, colour: TAIL, facing: -1 },
        { spot: [front * METRE, y * METRE, z * way * METRE], colour: HEAD, beam: [2.6, .05, .3, .03] }
    ]);

    function garage() {
        const real = parts => {
            parts.forEach(({ g }) => g.scale(METRE, METRE, METRE));
            return parts;
        };
        const saloon = () => [
            paintable(side([[-2.28, .22], [-2.35, .5], [-2.36, .8], [-2.26, .98], [-1.6, 1.03], [1.02, .97], [1.9, .84], [2.24, .7], [2.35, .5], [2.3, .22]], 1.83, .07)),
            toned(side([[-1.78, .98], [-1.02, 1.4], [.3, 1.4], [1.16, .94]], 1.52, .06), GLASS),
            paintable(block(1.34, .07, 1.44, -.36, 1.39, 0)), paintable(block(.09, .44, 1.55, -.32, .98, 0)),
            toned(block(.05, .13, .8, 2.33, .4, 0), '#4b453f'), toned(block(.05, .12, .42, -2.36, .52, 0), '#fffaf0'),
            ...wheels([-1.4, 1.4], .33, .915), ...lamps(2.26, -2.33, .6, .66), shadow(4.9, 2.05)
        ];
        return {
            sedan: real(saloon()),
            taxi: real(saloon().concat(toned(block(.24, .17, .72, -.36, 1.45, 0), '#fffdf8', false, 2), toned(block(2.1, .13, 1.86, 0, .56, 0), '#5d554c'))),
            mini: real([
                paintable(side([[-1.86, .22], [-1.94, .55], [-1.92, .86], [-1.82, 1.02], [.8, .99], [1.55, .87], [1.86, .72], [1.95, .5], [1.9, .22]], 1.72, .07)),
                toned(side([[-1.8, .98], [-1.42, 1.45], [.12, 1.45], [.98, .96]], 1.44, .06), GLASS),
                paintable(block(1.6, .07, 1.36, -.62, 1.44, 0)), paintable(block(.09, .48, 1.47, -.42, .98, 0)),
                toned(block(.05, .13, .74, 1.93, .4, 0), '#4b453f'), toned(block(.05, .12, .42, -1.94, .5, 0), '#fffaf0'),
                ...wheels([-1.24, 1.26], .31, .86), ...lamps(1.86, -1.9, .62, .62), shadow(4.1, 1.95)
            ]),
            van: real([
                paintable(side([[-2.46, .26], [-2.5, .6], [-2.48, 1.86], [-2.36, 1.99], [1.02, 1.99], [1.78, 1.2], [2.38, 1.03], [2.5, .62], [2.46, .26]], 1.98, .08)),
                toned(side([[.62, 1.2], [.62, 1.76], [1.06, 1.76], [1.56, 1.2]], 2.01, .01), GLASS),
                toned(block(1.75, .54, 2, -.45, 1.22, 0), GLASS), paintable(block(.08, .6, 2.01, -.46, 1.2, 0)),
                pane(1.13, 1.88, 1.68, 1.31, 1.62), pane(-2.5, 1.26, -2.5, 1.8, 1.5),
                toned(block(.05, .16, .9, 2.47, .5, 0), '#4b453f'), toned(block(.05, .12, .42, -2.5, .62, 0), '#fffaf0'),
                ...wheels([-1.5, 1.52], .34, .99), ...lamps(2.42, -2.46, .74, .76, .2), shadow(5.2, 2.2)
            ]),
            bus: real([
                paintable(side([[-6.02, .34], [-6.05, .7], [-6.03, 2.95], [-5.86, 3.1], [5.8, 3.1], [6.02, 2.86], [6.08, .7], [6.02, .34]], 2.55, .1)),
                toned(block(10.5, 1.02, 2.58, -.3, 1.52, 0), GLASS, false, 4), toned(block(.12, 1.5, 2.2, 6.03, 1.2, 0), GLASS), toned(block(.12, .9, 1.9, -6.03, 1.7, 0), GLASS, false, 4),
                ...[-4.1, -2.6, -1.1, .4, 1.9, 3.4].map(x => paintable(block(.1, 1.04, 2.6, x, 1.51, 0))),
                toned(block(11.7, .3, 2.59, 0, .98, 0), '#f8a51c'), toned(block(.1, .28, 1.7, 6.05, 2.74, 0), '#5d554c'),
                toned(block(2.6, .26, 1.7, -2.6, 3.08, 0), '#f1e4cd'),
                ...wheels([-3.05, 3.55], .48, 1.275, true), ...lamps(6.03, -6.04, .62, .95, .24), shadow(12.5, 2.9)
            ]),
            truck: real([
                toned(block(5.1, 2.3, 2.4, -1.28, .92, 0), '#fffaf0'), toned(block(5.12, .34, 2.42, -1.28, 1.66, 0), '#f3b24a'), toned(block(7, .22, .9, -.2, .66, 0), '#5d554c'),
                paintable(side([[1.42, .42], [1.42, 2.36], [2.86, 2.4], [3.42, 1.42], [3.8, 1.24], [3.86, .42]], 2.1, .08)),
                toned(side([[2.1, 1.42], [2.1, 2.14], [2.74, 2.14], [3.12, 1.42]], 2.13, .01), GLASS),
                pane(2.95, 2.27, 3.38, 1.53, 1.74),
                toned(block(.06, .3, 1.1, 3.84, .66, 0), '#4b453f'),
                ...wheels([-2.1, 2.72], .44, 1.05, true), ...lamps(3.82, -3.84, .72, .78, .2), shadow(7.9, 2.6)
            ])
        };
    }

    function hangar() {
        const { T } = s;
        const turned = (points, sides) => new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), sides).rotateZ(-Math.PI / 2);
        const sheet = (points, y, thick, tilt) => [1, -1].map(way => {
            const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, z * way)));
            return new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).rotateX(Math.PI / 2).rotateX(-tilt * way).translate(0, y, 0);
        });
        const fin = (points, thick) => new T.ExtrudeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))), { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2);
        const white = '#fffdf8';
        return {
            jet: [
                toned(turned([[0, -1.75], [.07, -1.7], [.16, -1.25], [.225, -.75], [.24, .85], [.21, 1.25], [.13, 1.55], [0, 1.72]], 14), white),
                toned(block(2, .055, .474, .1, .03, 0), GLASS, false, 5), toned(block(.2, .08, .3, 1.36, .07, 0), GLASS),
                ...sheet([[.5, .12], [-.42, 1.85], [-.66, 1.85], [-.3, .12]], -.06, .05, .09).map(g => toned(g, '#fbead0')),
                ...sheet([[-1.16, .05], [-1.52, .66], [-1.7, .66], [-1.58, .05]], .08, .04, .05).map(g => toned(g, '#fbead0')),
                paintable(fin([[-1.02, .16], [-1.52, .82], [-1.76, .82], [-1.64, .1]], .06)),
                ...[1, -1].map(way => toned(new T.CylinderGeometry(.11, .085, .46, 10).rotateZ(-Math.PI / 2).translate(.2, -.2, way * .66), '#f3b24a'))
            ],
            prop: [
                toned(turned([[0, -.95], [.05, -.9], [.13, -.2], [.17, .3], [.15, .62], [.07, .74], [0, .76]], 10), white),
                toned(block(.34, .13, .27, .22, .1, 0), GLASS),
                ...sheet([[.34, 0], [.3, 1.2], [.02, 1.2], [-.02, 0]], .27, .045, .05).map(g => paintable(g)),
                ...sheet([[-.66, 0], [-.72, .44], [-.9, .44], [-.9, 0]], .04, .035, 0).map(g => paintable(g)),
                paintable(fin([[-.6, .04], [-.8, .4], [-.96, .4], [-.92, .02]], .045)),
                toned(block(.42, .05, .345, -.2, -.03, 0), '#f3b24a'),
                ...[1, -1].flatMap(way => [
                    toned(block(.045, .2, .035, .34, -.32, way * .2), GLASS),
                    toned(new T.CylinderGeometry(.075, .075, .06, 12).rotateX(Math.PI / 2).translate(.34, -.33, way * .23), TYRE)
                ])
            ],
            screw: [0, 1, 2].flatMap(k => {
                const blade = points => new T.ExtrudeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))), { depth: .016, bevelEnabled: false }).translate(0, 0, -.008).rotateY(Math.PI / 2 - .5).rotateX(k * Math.PI * 2 / 3);
                return [
                    toned(blade([[-.022, .03], [.022, .03], [.034, .12], [.052, .24], [.054, .34], [.048, .4], [-.044, .4], [-.05, .32], [-.046, .22], [-.03, .12]]), '#5d554c'),
                    toned(blade([[.048, .4], [.036, .445], [.014, .465], [-.014, .465], [-.034, .445], [-.044, .4]]), '#f8a51c')
                ];
            }).concat(toned(turned([[0, -.07], [.088, -.07], [.09, -.03], [.078, .05], [.05, .12], [.02, .16], [0, .165]], 16), '#f8a51c'))
        };
    }

    function fleet(parts, count, grow, list) {
        const { T } = s;
        const geo = model(parts);
        const paint = new T.InstancedBufferAttribute(new Float32Array(count * 3), 3);
        geo.setAttribute('paint', paint);
        const make = line => {
            const mesh = new T.InstancedMesh(geo, new T.ShaderMaterial({ vertexShader: BODY_VERT, fragmentShader: BODY_FRAG, side: line ? T.BackSide : T.FrontSide, uniforms: uniforms({ uGrow: { value: line ? grow : 0 }, uLine: { value: line }, uInk: { value: new T.Vector3(.6, .44, .24) } }) }), count);
            mesh.frustumCulled = false;
            s.group.add(mesh);
            return mesh;
        };
        const body = make(0);
        const line = make(1);
        line.instanceMatrix = body.instanceMatrix;
        const lit = list ? Sky.lamps(T, { veil: VEIL, shared: s.lib.shared, list, many: count }) : null;
        if (lit) {
            lit.instanceMatrix = body.instanceMatrix;
            s.group.add(lit);
            s.lit.push(lit);
        }
        return { body, line, lit, paint, count, used: 0 };
    }

    function park() {
        const { T } = s;
        const sizes = {};
        s.roads.forEach((road, r) => {
            road.cars = [];
            road.lanes.forEach(([offset, way, speed, mix], l) => {
                let d = 0;
                for (let i = 0; d < road.path.length - 7; i++) {
                    const seed = r * 1000 + l * 100 + i;
                    const kind = MIX[mix][Math.floor(noise(seed) * MIX[mix].length)];
                    d += LONG[kind] / 2;
                    const paint = kind === 'taxi' ? '#f8a51c' : kind === 'bus' ? '#fffdf8' : PAINT[Math.floor(noise(seed + .5) * PAINT.length)];
                    road.cars.push({ kind, offset, way, speed, d, paint: [1, 3, 5].map(k => parseInt(paint.slice(k, k + 2), 16) / 255) });
                    sizes[kind] = (sizes[kind] || 0) + 1;
                    d += LONG[kind] / 2 + 6 + Math.pow(noise(seed + .25), 1.3) * 20;
                }
            });
        });
        const models = garage();
        Object.keys(models).forEach(kind => { s.kinds[kind] = fleet(models[kind], Math.max(1, sizes[kind] || 1), .022, glare(BEAMS[kind])); });
        const air = hangar();
        s.jets = fleet(air.jet, AIR.length, .03, WINGS);
        s.props = fleet(air.prop, SCENIC.length, .026);
        s.screws = fleet(air.screw, SCENIC.length, .01);
        s.whirl = new T.InstancedMesh(new T.CircleGeometry(.48, 40).rotateY(Math.PI / 2), new T.ShaderMaterial({ vertexShader: BLUR_VERT, fragmentShader: BLUR_FRAG, side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: uniforms({}) }), SCENIC.length);
        s.whirl.instanceMatrix = s.screws.body.instanceMatrix;
        s.whirl.frustumCulled = false;
        s.whirl.renderOrder = 4;
        s.group.add(s.whirl);
        s.turn = new T.Matrix4();
        AIR.forEach((unused, i) => s.jets.paint.setXYZ(i, ...[.973, .647, .11]));
        SCENIC.forEach((unused, i) => s.props.paint.setXYZ(i, .973, .647, .11));
        s.m = new T.Matrix4();
        s.q = new T.Quaternion();
        s.v = new T.Vector3();
        s.k = new T.Vector3();
        s.up = new T.Vector3(0, 1, 0);
        s.v3 = Array.from({ length: 7 }, () => new T.Vector3());
    }

    function smoke() {
        const { T } = s;
        const g = new T.BufferGeometry();
        const index = [];
        for (let i = 0; i < TRAIL - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(TRAIL * 6), 3));
        g.setAttribute('trail', new T.BufferAttribute(new Float32Array(TRAIL * 4), 2));
        g.setIndex(index);
        const mesh = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: TRAIL_VERT, fragmentShader: TRAIL_FRAG, side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: uniforms({}) }));
        mesh.frustumCulled = false;
        mesh.renderOrder = 3;
        s.group.add(mesh);
        return mesh;
    }

    function plant() {
        const { T } = s;
        const { fuse, leafy, box, pole, material, taken } = s.lib;
        const [avenue, express] = s.roads.map(road => road.path);
        const posts = [];
        for (let d = 3; d < avenue.length - 3; d += 5.2) {
            const spot = locate(avenue, d, {});
            const way = posts.length % 2 ? 1 : -1;
            const post = { d, way, x: spot.x / s.ax - spot.tz * way * KERB, z: spot.z + spot.tx * way * KERB, size: 1 };
            post.post = post;
            posts.push(post);
        }
        s.posts = posts;
        const trees = [];
        for (let i = 0; i < 900 && trees.length < 170; i++) {
            const x = (noise(i * 3.1) - .5) * 40;
            const z = 2 - noise(i * 7.7 + 2) * 226;
            const size = .7 + noise(i * 1.3) * .65;
            if (taken(x, z) || near(x, z, avenue) < 2.7 || near(x, z, express) < 2.3) continue;
            if (posts.some(post => Math.hypot(post.x - x, post.z - z) < .95 * size + .3)) continue;
            if (trees.some(tree => Math.hypot((tree.x - x) * .62, tree.z - z) < 1.15 * (tree.size + size) + .35)) continue;
            trees.push({ x, z, size, turn: i });
        }
        const piers = [];
        for (let d = 2; d < express.length - 2; d += 4.4) {
            const spot = locate(express, d, {});
            const x = spot.x / s.ax;
            if (near(x, spot.z, avenue) > 2.2) piers.push({ x, z: spot.z, size: 1, turn: Math.atan2(-spot.tz, spot.tx) });
        }
        const groves = [{ seed: 2.2, lean: .55 }, { seed: 5.4, lean: .3 }].map(plan => s.lib.coconut({ ...plan, fronds: 15, pairs: 9, rings: 11 }));
        const beach = trees.filter(({ x, z }) => z < -66 && z > -160 && (Math.abs(x) > 6.5 || (z + 300) % 9 < 3)).filter((tree, i) => i % 4 < 3);
        const city = trees.filter(({ z }) => z >= -58 || z <= -166);
        const kinds = [
            [city, fuse(T, leafy(T, 0, 0, 1, 0).slice(0, 1)), 'stone', .03],
            [city, fuse(T, leafy(T, 0, 0, 1, 0).slice(1)), 'leaf', .04],
            [city.filter(({ x, z }) => green(x, z) < -.04), fuse(T, [box(T, .62, .035, .05, 0, 0, .285), box(T, .62, .035, .05, 0, 0, -.285), box(T, .05, .035, .52, .285, 0, 0), box(T, .05, .035, .52, -.285, 0, 0)]), 'shell', .014],
            ...groves.flatMap((pieces, n) => pieces.map(({ geo, tone, edge }) => [beach.filter((tree, i) => i % 2 === n), geo, tone, edge])),
            [piers, fuse(T, [pole(T, .15, .15, LIFT - .5, 0, 0, 0, 8), box(T, .34, .2, 1.9, 0, LIFT - .5, 0)]), 'stone', .03],
            [posts, fuse(T, [pole(T, .055, .05, .12, 0, 0, 0, 8), pole(T, .032, .024, 1.38, 0, .12, 0, 8), box(T, .034, .034, .43, 0, 1.5, -.191), box(T, .12, .05, .27, 0, 1.484, -.543)]), 'gold', .014],
            [posts, fuse(T, [box(T, .08, .02, .19, 0, 1.462, -.55)]), 'shell', .004, [1, .9, .66, 1]]
        ];
        [[city, .33], [beach, 0]].forEach(([list, root]) => {
            const spread = kinds.filter(([own]) => list.includes(own[0])).map(([, geo]) => {
                geo.computeBoundingBox();
                const { min, max } = geo.boundingBox;
                return Math.max(-min.x, max.x, -min.z, max.z);
            });
            list.forEach(tree => Object.assign(tree, { root, spread: Math.max(...spread) }));
        });
        const dark = Sky.caster(T, true);
        const chunk = (list, build) => {
            for (let from = 12; from > -260; from -= CHUNK) {
                const part = list.filter(item => item.z <= from && item.z > from - CHUNK);
                if (part.length) build(part, from);
            }
        };
        kinds.forEach(([list, geo, tone, edge, shine]) => chunk(list, (part, from) => {
            const meshes = [0, 1].map(line => {
                const mesh = new T.InstancedMesh(geo, material(tone, line, edge, shine), part.length);
                mesh.frustumCulled = false;
                s.group.add(mesh);
                return mesh;
            });
            if (['leaf', 'frond', 'blade'].includes(tone) || (tone === 'stone' && part[0].spread !== undefined)) {
                const mesh = new T.InstancedMesh(geo, dark, part.length);
                mesh.frustumCulled = false;
                mesh.layers.set(Sky.LAYER);
                mesh.keep = true;
                s.group.add(mesh);
                meshes.push(mesh);
            }
            meshes.slice(1).forEach(mesh => { mesh.instanceMatrix = meshes[0].instanceMatrix; });
            s.blocks.push({ part, meshes, from });
        }));
        chunk(posts, (part, from) => {
            const mesh = Sky.lamps(T, { veil: VEIL, shared: s.lib.shared, many: part.length, list: [{ spot: [0, 1.45, -.55], size: .48, colour: STREET }, { spot: [0, .07, -.75], size: 1.9, colour: STREET, pool: true }] });
            s.group.add(mesh);
            s.blocks.push({ part, meshes: [mesh], from, night: true });
        });
        const flat = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(.16, 0, -.1);
        const stain = new T.ShaderMaterial({ vertexShader: BLOT_VERT, fragmentShader: BLOT_FRAG, transparent: true, depthWrite: false, uniforms: uniforms({}) });
        const shades = [[posts, .55], [piers, .9]].flatMap(([list, wide]) => list.map(tree => ({ ...tree, size: tree.size * wide, tall: tree.size, turn: 0, lift: .004 })));
        chunk(shades, (part, from) => {
            const mesh = new T.InstancedMesh(flat, stain, part.length);
            mesh.frustumCulled = false;
            mesh.renderOrder = 1;
            s.group.add(mesh);
            s.blocks.push({ part, meshes: [mesh], from });
        });
    }

    function blocked({ x, z, size, tall = size, root, spread }) {
        if (spread === undefined) return false;
        const [avenue, express] = s.roads;
        const gap = path => near(x * s.ax, z, path, s.ax) / s.fit;
        if (s.posts.some(post => !post.gone && Math.hypot(post.wx - x * s.ax, post.wz - z) < (.95 * tall * (root ? 1 : .25) + .1) * s.fit)) return true;
        return gap(avenue.path) < avenue.half + .26 + (root ? WALK : 0) + root * tall || gap(express.path) < express.half + .2 + spread * tall;
    }

    function settle() {
        const { FLOOR, wet } = s.lib;
        const [avenue, express] = s.roads;
        const spot = {};
        s.posts.forEach(post => {
            locate(avenue.path, post.d, spot);
            const off = KERB * s.fit * post.way;
            post.wx = spot.x - spot.tz * off;
            post.wz = spot.z + spot.tx * off;
            post.yaw = Math.atan2(-spot.tz, spot.tx) + (post.way > 0 ? 0 : Math.PI);
            post.gone = wet(post.wx, post.wz) || near(post.wx, post.wz, express.path, s.ax) < (express.half + .85) * s.fit;
        });
        s.blocks.forEach(({ part, meshes }) => {
            part.forEach((item, i) => {
                const { post } = item;
                const x = post ? post.wx : item.x * s.ax;
                const z = post ? post.wz : item.z;
                const hidden = post ? post.gone : wet(x, z) || blocked(item);
                s.q.setFromAxisAngle(s.up, post === item ? post.yaw : item.turn);
                s.m.compose(s.v.set(x, FLOOR + (item.lift || 0), z), s.q, s.k.setScalar(hidden ? 0 : item.size * s.fit));
                meshes[0].setMatrixAt(i, s.m);
            });
            meshes[0].instanceMatrix.needsUpdate = true;
        });
    }

    function drive(t, eye) {
        const { FLOOR } = s.lib;
        const spot = {};
        Object.values(s.kinds).forEach(kind => { kind.used = 0; });
        s.roads.forEach(({ path, cars, lift }) => {
            const y = FLOOR + (lift + .026) * s.fit;
            cars.forEach((car, i) => {
                if (s.lean && i % 2) return;
                locate(path, mod(car.d + car.way * car.speed * t, path.length), spot);
                if (spot.z > eye - 4 || spot.z < eye - Sky.FOG) return;
                const kind = s.kinds[car.kind];
                const o = car.offset * s.fit;
                s.q.setFromAxisAngle(s.up, Math.atan2(-spot.tz * car.way, spot.tx * car.way));
                s.m.compose(s.v.set(spot.x - spot.tz * o, y, spot.z + spot.tx * o), s.q, s.k.setScalar(s.fit * .92));
                kind.body.setMatrixAt(kind.used, s.m);
                kind.paint.setXYZ(kind.used, ...car.paint);
                kind.used++;
            });
        });
        Object.values(s.kinds).forEach(kind => {
            kind.body.count = kind.used;
            kind.line.count = kind.used;
            kind.lit.count = kind.used;
            kind.body.instanceMatrix.needsUpdate = true;
            kind.paint.needsUpdate = true;
        });
    }

    function aim(fleet, i, path, u, step, size) {
        const [here, ahead, after, f, r, up, wing] = s.v3;
        path(u, here);
        path(u + step, ahead);
        path(u + step * 4, after);
        f.subVectors(ahead, here).normalize();
        after.sub(ahead).normalize();
        const bank = clamp((f.x * after.z - f.z * after.x) * 7, -.75, .75);
        r.crossVectors(f, s.up).normalize();
        up.crossVectors(r, f).multiplyScalar(Math.cos(bank)).addScaledVector(r, Math.sin(bank));
        wing.crossVectors(f, up);
        s.m.makeBasis(f, up, wing).scale(s.k.setScalar(size)).setPosition(here);
        fleet.body.setMatrixAt(i, s.m);
    }

    function streak(mesh, path, from, stretch, wide, eye) {
        const [here, next, sight, across] = s.v3;
        const { position, trail } = mesh.geometry.attributes;
        const step = stretch / (TRAIL - 1);
        for (let i = 0; i < TRAIL; i++) {
            const u = from - i * step;
            const far = i / (TRAIL - 1);
            path(u, here);
            path(u - step, next);
            sight.subVectors(eye, here);
            across.crossVectors(next.sub(here), sight).normalize().multiplyScalar(wide * (.6 + far * .7));
            position.setXYZ(i * 2, here.x + across.x, here.y + across.y, here.z + across.z);
            position.setXYZ(i * 2 + 1, here.x - across.x, here.y - across.y, here.z - across.z);
            trail.setXY(i * 2, far, 1);
            trail.setXY(i * 2 + 1, far, -1);
        }
        position.needsUpdate = true;
        trail.needsUpdate = true;
    }

    function fly(t, camera) {
        const { FLOOR } = s.lib;
        const eye = camera.position;
        const day = 1 - clamp((Sky.light().lamp - .3) / .5, 0, 1);
        const busy = day > .02 && SCENIC.some(([, z]) => z < eye.z - 14 && z > eye.z - SIGHT);
        const step = t > s.then ? Math.min(.1, t - s.then) * 2.5 : 1;
        s.then = t;
        s.air.forEach((jet, i) => {
            const { depth, low, rise, bow, way, period, size } = AIR[i];
            jet.show = Math.min(1, Math.max(0, jet.show + (busy ? -step : step)));
            if (!jet.show) jet.idle = true;
            let u = (t - jet.born) / period;
            if (u > 1.34 || (jet.idle && !busy) || jet.anchor - depth > eye.z - 11 || jet.anchor < eye.z - 30) {
                jet.idle = busy;
                jet.born = t + noise(t + i) * 5;
                jet.anchor = eye.z;
                u = (t - jet.born) / period;
            }
            const reach = depth * .625 * Math.max(camera.aspect, .9) + 3;
            const path = (v, out) => out.set((v * 2 - 1) * reach * way, low + rise * v + Math.sin(v * Math.PI) * 1.2, jet.anchor - depth + Math.sin(v * Math.PI) * bow);
            aim(s.jets, i, path, u, .012, jet.idle ? 0 : size * jet.show);
            s.trails[i].visible = !jet.idle && jet.show > .6;
            streak(s.trails[i], path, u - .8 * size / reach, 3 / reach, .2, eye);
        });
        SCENIC.forEach(([x, z, r, y], i) => {
            const mesh = s.trails[AIR.length + i];
            mesh.visible = day > .02 && z < eye.z - 14 && z > eye.z - SIGHT;
            const path = (v, out) => out.set(x * s.ax + Math.cos(v) * r * s.fit, FLOOR + (y + 6.2 + Math.sin(v * 2 + 1) * .7) * s.fit, z + Math.sin(v) * r * .86 * s.fit);
            const a = t * .34 + i * 2 + 2.4;
            aim(s.props, i, path, a, .04, mesh.visible ? 1.15 * day * s.fit * Math.min(1, (SIGHT - eye.z + z) / 5) : 0);
            s.screws.body.setMatrixAt(i, s.m.multiply(s.turn.makeRotationX(t * SPIN + i).setPosition(.83, 0, 0)));
            if (mesh.visible) streak(mesh, path, a - .9 / r, 2.6 / r, .11, eye);
        });
        s.jets.body.instanceMatrix.needsUpdate = true;
        s.props.body.instanceMatrix.needsUpdate = true;
        s.screws.body.instanceMatrix.needsUpdate = true;
    }

    return {
        VEIL,
        build(lib) {
            s.T = lib.T;
            s.lib = lib;
            s.group = new lib.T.Group();
            s.ax = 1;
            ground();
            s.group.add(Harbour.build({ ...lib, veil: VEIL, uniforms }));
            pave();
            park();
            plant();
            s.trails = AIR.concat(SCENIC).map(() => smoke());
            s.air = AIR.map(plan => ({ born: -plan.from * plan.period, anchor: 6, idle: true, show: 0 }));
            s.ax = 0;
            return s.group;
        },
        resize(ax, fit) {
            if (!s.group || (ax === s.ax && fit === s.fit)) return;
            s.ax = ax;
            s.fit = fit;
            s.across.value = ax;
            s.roads.forEach(lay);
            Harbour.resize(ax, fit, s.lib.harbours);
            settle();
        },
        thin() {
            s.lean = true;
            Object.values(s.kinds).forEach(kind => { kind.line.visible = false; });
        },
        draw(t, camera) {
            if (!s.group) return;
            const { z } = camera.position;
            const dark = Sky.light().lamp > .001;
            s.blocks.forEach(({ meshes, from, night }) => {
                const seen = from - CHUNK < z - 3 && from > z - Sky.FOG && (dark || !night);
                meshes.forEach((mesh, i) => { mesh.visible = seen && !(s.lean && i && !mesh.keep); });
            });
            Harbour.draw(z);
            s.lit.forEach(mesh => { mesh.visible = dark; });
            drive(t, z);
            const told = Sky.told();
            [s.jets, s.props, s.screws].forEach(({ body, line, lit }) => {
                body.visible = line.visible = !told;
                if (lit) lit.visible = !told && dark;
            });
            s.whirl.visible = !told;
            if (told) s.trails.forEach(mesh => { mesh.visible = false; });
            else fly(t, camera);
        }
    };
})();
