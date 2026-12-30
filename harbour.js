const Harbour = (() => {
    const KM = 7;
    const HOME = { east: 2.83, north: -.42 };
    const MAIN = [
        [-1.36, -1.64], [-1.17, -1.36], [-.76, -1.13], [-.36, -1.13], [-.07, -1.37], [.02, -1.62], [.02, -1.9], [-.01, -2.14], [.08, -2.52], [.2, -2.71], [.42, -2.67], [.5, -2.38], [.53, -2.12], [.67, -2.01], [.86, -2.03], [.94, -2.22], [.93, -2.43], [1.2, -2.5],
        [1.55, -2.36], [1.9, -2.09], [2.11, -1.84], [2.2, -1.62], [2.25, -1.4], [2.42, -1.27], [2.66, -1.21], [2.84, -1.31], [2.86, -1.55], [2.72, -1.75], [2.4, -2.03], [2, -2.35], [1.6, -2.65], [1.2, -2.88], [.85, -3.03], [.5, -3.15], [.2, -3.31], [.02, -3.38], [-.12, -3.28],
        [-.2, -3], [-.3, -2.7], [-.44, -2.4], [-.6, -2.17], [-.84, -2.03], [-1.15, -1.89], [-1.35, -1.75]
    ];
    const SMALL = [
        [[.16, -2.02], [.3, -2], [.41, -2.2], [.36, -2.5], [.24, -2.54], [.14, -2.3]],
        [[1.03, -2.11], [1.2, -1.98], [1.42, -2], [1.43, -2.13], [1.24, -2.29], [1.05, -2.33]],
        [[1.37, -2.24], [1.54, -2.1], [1.66, -2.04], [1.64, -2.13], [1.47, -2.26]],
        [[1.6, -1.86], [1.76, -1.7], [1.92, -1.74], [1.88, -1.88], [1.7, -1.98]],
        [[1.72, -1.56], [1.86, -1.42], [2.06, -1.4], [2.1, -1.52], [1.98, -1.64], [1.8, -1.66]]
    ];
    const LIGHTHOUSE = [.17, -3.2];
    const COAST = [
        {
            near: [[-140, 8], [-60, 8], [-31, 5.6], [-20.4, 1.4], [-13.4, -2.6], [-7, -7.2], [-4.4, -10.2]],
            quays: [[-4.4, -12.4], [-3.1, -12.4], [-3.1, -13.3], [-4.4, -13.3], [-4.4, -15.1], [-2.9, -15.1], [-2.9, -16], [-4.3, -16], [-4.3, -17.9], [-2.7, -17.9], [-2.7, -18.7], [-4.1, -18.7], [-4.1, -20.6], [-2.6, -20.6], [-2.6, -21.5], [-3.9, -21.5], [-3.9, -23.4], [-3.1, -23.4]],
            far: [[-3.1, -24], [-3.5, -28], [-4.8, -34], [-6.4, -40], [-7.4, -47], [-7.8, -53], [-10, -57.4], [-16, -59.6], [-32, -61], [-140, -62]]
        },
        {
            near: [[140, -163], [44, -164.6], [22, -166.4], [12.4, -168.8], [8.4, -171.8], [6, -175]],
            quays: [[6, -178.2], [4.5, -178.2], [4.5, -179.2], [6, -179.2], [6, -181.2], [4.3, -181.2], [4.3, -182.2], [5.8, -182.2], [5.8, -184.4], [4.2, -184.4], [4.2, -185.4], [5.8, -185.4], [5.8, -187.6], [4.7, -187.6]],
            far: [[4.7, -188.4], [5, -193], [6.4, -200], [8.8, -208], [9.8, -220], [8.8, -235], [9.4, -250], [20, -260], [140, -262]]
        }
    ];

    const VERT = `
varying vec2 vAt;
varying float vFar;
void main() {
    vec4 at = modelMatrix * vec4(position, 1.0);
    vec4 mv = viewMatrix * at;
    vAt = at.xz;
    vFar = -mv.z;
    gl_Position = projectionMatrix * mv;
}`;

    const frag = veil => `${veil}
uniform float uTime;
uniform float uKind;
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
void main() {
    vec3 c;
    float glint = 0.0;
    if (uKind < 1.5) {
        float broad = noise(vAt * vec2(0.09, 0.16) + uTime * 0.01);
        c = mix(vec3(0.735, 0.858, 0.892), vec3(0.8, 0.899, 0.919), smoothstep(0.25, 0.8, broad));
        float near = 1.0 - smoothstep(0.05, 0.42, fwidth(vAt.y) * 5.0);
        float chop = noise(vAt * vec2(1.7, 4.6) + vec2(uTime * 0.22, uTime * 0.12)) + noise(vAt * vec2(2.9, 7.4) - vec2(uTime * 0.17, uTime * 0.2));
        c = mix(c, vec3(0.67, 0.815, 0.86), smoothstep(0.75, 0.35, chop) * 0.34 * near);
        c = mix(c, vec3(0.955, 0.985, 0.985), smoothstep(1.32, 1.56, chop) * 0.7 * near);
        c = mix(c, vec3(0.875, 0.937, 0.932), uKind * 0.7);
        glint = smoothstep(1.2, 1.56, chop) * near;
    } else {
        c = uKind < 2.5 ? vec3(0.976, 0.958, 0.922) : vec3(0.79, 0.71, 0.585);
    }
    float far = smoothstep(22.0, 68.0, vFar);
    if (uKind < 1.5) c *= mix(vec3(1.0), vec3(0.42, 0.78, 1.12), uLamp * 0.8);
    c = c * uTint + glint * vec3(0.2, 0.24, 0.32) * uLamp;
    gl_FragColor = vec4(mix(c, air(), max(far, veil())), 1.0);
}`;

    const s = { T: null, lib: null, coasts: [], shoals: [], ax: 1 };

    const local = ([east, north]) => [(north - HOME.north) * KM, (east - HOME.east) * KM];

    function round(points, closed, steps) {
        const { T } = s;
        const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)), closed, 'centripetal');
        const list = curve.getPoints(points.length * steps).map(({ x, z }) => [x, z]);
        return closed ? list.slice(0, -1) : list;
    }

    const inside = (points, x, z) => points.reduce((hit, [ax, az], i) => {
        const [bx, bz] = points[(i + 1) % points.length];
        return (az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax ? !hit : hit;
    }, false);

    const rimGap = (points, x, z) => points.reduce((best, [ax, az], i) => {
        const [bx, bz] = points[(i + 1) % points.length];
        const dx = bx - ax;
        const dz = bz - az;
        const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        return Math.min(best, Math.hypot(x - ax - dx * k, z - az - dz * k));
    }, 1e9);

    function shift(points, closed, by) {
        const last = points.length - 1;
        const area = points.reduce((sum, [x, z], i) => {
            const [bx, bz] = points[(i + 1) % points.length];
            return sum + x * bz - bx * z;
        }, 0);
        const way = closed ? Math.sign(area) : 1;
        return points.map(([x, z], i) => {
            const [px, pz] = points[closed ? (i + last) % points.length : Math.max(0, i - 1)];
            const [nx, nz] = points[closed ? (i + 1) % points.length : Math.min(last, i + 1)];
            const unit = (ax, az) => {
                const l = Math.hypot(ax, az) || 1;
                return [ax / l, az / l];
            };
            let [ax, az] = unit(x - px, z - pz);
            let [bx, bz] = unit(nx - x, nz - z);
            if (!closed && i === 0) [ax, az] = [bx, bz];
            if (!closed && i === last) [bx, bz] = [ax, az];
            const [mx, mz] = unit(az + bz, -ax - bx);
            const k = by * way / Math.max(.5, mx * az - mz * ax);
            return [x + mx * k, z + mz * k];
        });
    }

    function sheet(points) {
        const { T } = s;
        return new T.ShapeGeometry(new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)))).rotateX(-Math.PI / 2);
    }

    function band(points, from, to) {
        const { T } = s;
        const a = shift(points, false, from);
        const b = shift(points, false, to);
        const pos = a.flatMap(([x, z], i) => [x, 0, z, b[i][0], 0, b[i][1]]);
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
        g.setIndex(points.slice(1).flatMap((unused, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]));
        return g;
    }

    function islands(T, { fuse, plate, box, pole, leafy, put }) {
        s.T = T;
        const shapes = [MAIN].concat(SMALL).map(points => round(points.map(local), true, 4));
        const flip = points => points.map(([x, z]) => [x, -z]);
        const rnd = (i, v) => {
            const h = Math.sin(i * 12.9898 + v * 78.233) * 43758.5453;
            return h - Math.floor(h);
        };
        const beach = shapes.map(points => plate(T, flip(shift(points, true, .09)), .05));
        const land = shapes.map(points => plate(T, flip(points), .13));
        const town = [[2.34, 2.72, -1.68, -1.34], [1.78, 2.06, -1.6, -1.44]];
        const woods = [];
        const crowns = [];
        for (let i = 0; i < 2600 && crowns.length < 420; i++) {
            const east = -.45 + rnd(i, 1) * 3.3;
            const north = -3.4 + rnd(i, 2) * 2.2;
            const [x, z] = local([east, north]);
            const size = .13 + Math.pow(rnd(i, 3), 1.6) * .2;
            const home = shapes.find(points => inside(points, x, z));
            if (!home || rimGap(home, x, z) < size * .72 + .05) continue;
            if (east < .04 && north > -2.16) continue;
            if (town.some(([w, e, low, high]) => east > w && east < e && north > low && north < high) && rnd(i, 5) > .16) continue;
            if (Math.sin(x * 1.1 + 2) + Math.sin(z * .9 + x * .5) > 1.25) continue;
            if (Math.hypot(east - LIGHTHOUSE[0], north - LIGHTHOUSE[1]) < .06) continue;
            if (crowns.some(([cx, cz, r]) => Math.hypot(cx - x, cz - z) < (r + size) * .5)) continue;
            crowns.push([x, z, size]);
            woods.push(new T.IcosahedronGeometry(size, 1).rotateY(i).scale(1, .92 + rnd(i, 7) * .4, 1).translate(x, .13 + size * .6, z));
        }
        const walls = [];
        const roofs = [];
        const house = (x, z, w, d, h, turn) => {
            const roof = new T.ExtrudeGeometry(new T.Shape([[-w * .6, 0], [0, w * .5], [w * .6, 0]].map(([a, b]) => new T.Vector2(a, b))), { depth: d * 1.1, bevelEnabled: false }).translate(0, h, -d * .55);
            walls.push(put(box(T, w, h, d, 0, 0, 0), x, .13, z, turn, 1));
            roofs.push(put(roof, x, .13, z, turn, 1));
        };
        town.forEach(([w, e, low, high], n) => {
            for (let i = 0; i < (n ? 18 : 34); i++) {
                const spot = local([w + (e - w) * rnd(i, 11 + n), low + (high - low) * rnd(i, 21 + n)]);
                if (shapes.some(points => inside(points, ...spot) && rimGap(points, ...spot) > .1) && crowns.every(([cx, cz, r]) => Math.hypot(cx - spot[0], cz - spot[1]) > r + .05)) house(...spot, .1, .13, .075, .5 + (i % 2) * Math.PI / 2);
            }
        });
        const [ax, az] = local([-1.27, -1.73]);
        const [bx, bz] = local([-.1, -1.53]);
        const long = Math.hypot(bx - ax, bz - az);
        const along = (w, d, k, off) => put(box(T, w, .006, d, off, 0, 0), ax + (bx - ax) * k, .131, az + (bz - az) * k, Math.atan2(bx - ax, bz - az), 1);
        const strip = [along(.3, long, .5, 0)];
        const [lx, lz] = local(LIGHTHOUSE);
        const field = local([-.2, -1.3]);
        walls.push(
            pole(T, .085, .05, .5, lx, .13, lz, 6), pole(T, .035, .035, .07, lx, .65, lz, 6),
            box(T, .2, .1, .85, field[0], .13, field[1]), box(T, .3, .15, .5, field[0] - .02, .13, field[1] - 1.05), box(T, .3, .15, .5, field[0] - .04, .13, field[1] - 1.75), box(T, .3, .15, .5, field[0] - .06, .13, field[1] - 2.45),
            pole(T, .035, .03, .36, field[0] - .3, .13, field[1] - .5, 8)
        );
        roofs.push(
            pole(T, .065, .065, .025, lx, .63, lz, 6), pole(T, .055, .004, .06, lx, .72, lz, 6),
            pole(T, .055, .07, .07, field[0] - .3, .49, field[1] - .5, 8), box(T, .24, .02, .9, field[0], .23, field[1])
        );
        return [
            { geo: fuse(T, beach), tone: 'shell', edge: .016 },
            { geo: fuse(T, land), tone: 'stone', edge: .014 },
            { geo: fuse(T, strip), tone: 'shell', edge: .004 },
            { geo: fuse(T, woods), tone: 'amber', edge: .009 },
            { geo: fuse(T, walls), tone: 'shell', edge: .012 },
            { geo: fuse(T, roofs), tone: 'gold', edge: .01 }
        ];
    }

    return {
        KM,
        islands,
        build(lib) {
            const { T, FLOOR, veil, uniforms } = lib;
            s.T = T;
            s.lib = lib;
            const group = new T.Group();
            const skin = frag(veil);
            const paint = kind => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: skin, side: T.DoubleSide, depthTest: false, depthWrite: false, uniforms: uniforms({ uKind: { value: kind } }) });
            const inks = [0, 1, 2, 3].map(paint);
            const lay = (parent, g, kind, order) => {
                const mesh = new T.Mesh(g, inks[kind]);
                mesh.frustumCulled = false;
                mesh.renderOrder = order;
                parent.add(mesh);
            };
            s.coasts = COAST.map(({ near, quays, far }, n) => {
                const line = round(near, false, 6).concat(quays, round(far, false, 6));
                const coast = new T.Group();
                const side = n ? 1 : -1;
                coast.position.y = FLOOR - .01;
                lay(coast, sheet(line), 0, -9);
                lay(coast, band(line, 0, .2 * side), 2, -7);
                lay(coast, band(line, -.05 * side, .015 * side), 3, -6);
                lay(coast, band(line, .2 * side, .225 * side), 3, -6);
                group.add(coast);
                return { group: coast, line };
            });
            const shapes = [MAIN].concat(SMALL).map(points => round(points.map(local), true, 4));
            s.shoals = [1, -1].map(() => {
                const shoal = new T.Group();
                shapes.forEach(points => lay(shoal, sheet(shift(points, true, .34)), 1, -8));
                group.add(shoal);
                return shoal;
            });
            return group;
        },
        resize(ax, fit, places) {
            s.ax = ax;
            s.coasts.forEach(({ group }) => group.scale.set(ax, 1, 1));
            s.shoals.forEach((shoal, i) => {
                const [x, z, flip] = places[i];
                shoal.position.set(x * ax, s.lib.FLOOR - .01, z);
                shoal.scale.set(flip * fit, 1, flip * fit);
            });
        },
        wet: (x, z) => s.coasts.some(({ line }) => inside(line, x / s.ax, z) || rimGap(line, x / s.ax, z) < .7),
        draw(z) {
            s.coasts.forEach(({ group }, i) => { group.visible = s.shoals[i].visible = i ? z < -100 : z > -70; });
        }
    };
})();
