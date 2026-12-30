const Pyramid = (() => {
    const FLOOR = -.8;
    const TURN = -.18;
    const BRICK = { w: 10.1, h: 4.24, d: 6.4, r: .75, step: 10.6, rise: 4.3 };
    const BLOCK = { w: 21.8, h: 5, d: 6.4, r: 1.2 };
    const REST = 178;
    const CUE = { fall: 5, hit: 5.68, lift: [10, 13], drop: 20, land: 20.54, sparks: [20.9, 23.6] };
    const EYES = [[1, 13], [5, 12.5], [9, 11], [12, 9], [18, 9.5], [20.3, 14], [24, 19]];
    const SIDES = [[1, -5], [6, -2], [12, 4], [19, 3], [24, 2]];
    const BRICKS = [
        ['algorithms', 0, -1.5, 13],
        ['structures', 0, -.5, 13.5],
        ['systems', 0, .5, 14],
        ['networks', 0, 1.5, 14.5],
        ['databases', 1, -1, 15],
        ['testing', 1, 0, 15.5],
        ['security', 1, 1, 16]
    ];
    const INK = '#333333';
    const PAPER = '#fffdf6';
    const ORANGE = '#f8a51c';

    const s = {
        T: null,
        lib: null,
        scene: null,
        stack: null,
        bricks: [],
        block: null,
        dust: null,
        chips: null,
        blot: null,
        lang: ''
    };

    const noise = n => {
        const v = Math.sin(n * 12.9898) * 43758.5453;
        return v - Math.floor(v);
    };
    const swing = (x, z) => [x * Math.cos(TURN) + z * Math.sin(TURN), z * Math.cos(TURN) - x * Math.sin(TURN)];

    function track(keys, t) {
        const { mix, ramp, soft } = s.lib;
        const next = keys.findIndex(([at]) => at > t);
        if (next === 0) return keys[0][1];
        if (next < 0) return keys[keys.length - 1][1];
        const [from, a] = keys[next - 1];
        const [to, b] = keys[next];
        return mix(a, b, soft(ramp(t, from, to)));
    }

    function sign(w, h) {
        const T = s.T;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(w * 52);
        canvas.height = Math.round(h * 52);
        const map = new T.CanvasTexture(canvas);
        map.colorSpace = T.SRGBColorSpace;
        map.anisotropy = 8;
        const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
        mesh.renderOrder = 3;
        return mesh;
    }

    function write(mesh, lines, { size, weight, tone, room }) {
        const { map } = mesh.material;
        const { width, height } = map.image;
        const c = map.image.getContext('2d');
        const font = px => `${weight} ${px}px Montserrat, system-ui, sans-serif`;
        let px = size * 52;
        c.clearRect(0, 0, width, height);
        c.font = font(px);
        const widest = () => Math.max(...lines.map(line => c.measureText(line).width));
        const limit = room * 52;
        if (widest() > limit) {
            px *= limit / widest();
            c.font = font(px);
        }
        c.fillStyle = tone;
        c.textAlign = 'center';
        c.textBaseline = 'alphabetic';
        lines.forEach((line, i) => c.fillText(line, width / 2, height / 2 + px * .355 + (i - (lines.length - 1) / 2) * px * 1.12));
        map.needsUpdate = true;
        return widest() / 52;
    }

    function words(key) {
        const text = document.querySelector(`.art--advise [data-i18n="art.ad.${key}"]`);
        const spans = [...text.querySelectorAll('tspan')];
        return (spans.length ? spans : [text]).map(el => el.textContent.trim());
    }

    function letter() {
        s.lang = document.documentElement.lang;
        s.bricks.forEach(({ key, label }) => write(label, words(key), { size: 1.36, weight: 700, tone: INK, room: BRICK.w - 1.3 }));
        const wide = write(s.block.label, words('ai'), { size: 2.3, weight: 800, tone: PAPER, room: BLOCK.w - 7 });
        const full = wide + 3.7;
        s.block.label.position.x = full / 2 - wide / 2;
        s.block.star.position.x = 1.4 - full / 2;
    }

    function slab({ w, h, d, r }, tones) {
        const { part, brick, cube } = s.lib;
        return [
            part(brick(w, h, d, r, .2).translate(0, h / 2, 0), tones[0], .13),
            part(brick(w - .42, h - .42, .06, r - .16, 0).translate(0, h / 2, d / 2 + .01), tones[1], 0),
            part(cube(w - r * 2, .04, d - .5).translate(0, h, 0), tones[2], 0)
        ];
    }

    function bare(group) {
        const [body, line] = group.children.map(mesh => mesh.geometry.attributes.position);
        for (let i = 0; i < line.count; i++) {
            if (body.getY(i) > .5 || line.getY(i) >= body.getY(i)) continue;
            line.setY(i, body.getY(i));
            line.setZ(i, body.getZ(i));
        }
    }

    function bricks() {
        const { solid } = s.lib;
        const T = s.T;
        s.stack = new T.Group();
        s.stack.position.y = FLOOR;
        s.stack.rotation.y = TURN;
        s.bricks = BRICKS.map(([key, row, at, since], i) => {
            const group = solid(slab(BRICK, ['#e2d6bd', '#faf6ea', PAPER]));
            if (row) bare(group);
            const label = sign(BRICK.w, BRICK.h);
            label.position.set(0, BRICK.h / 2, BRICK.d / 2 + .07);
            group.add(label);
            group.position.x = at * BRICK.step;
            s.stack.add(group);
            return { key, group, label, row, since, way: i % 2 ? 1 : -1 };
        });
        s.scene.add(s.stack);
    }

    function spark(size, power) {
        return Array.from({ length: 48 }, (unused, i) => {
            const a = i / 48 * Math.PI * 2;
            const bend = v => Math.sign(v) * Math.pow(Math.abs(v), power);
            return [bend(Math.cos(a)) * size, bend(Math.sin(a)) * size];
        });
    }

    function block() {
        const T = s.T;
        const { part, cube, outline, solid } = s.lib;
        const rig = new T.Group();
        const body = new T.Group();
        const shape = solid(slab(BLOCK, ['#4d4842', INK, '#5a544d']));
        bare(shape);
        const label = sign(BLOCK.w, BLOCK.h);
        label.position.set(0, BLOCK.h / 2, BLOCK.d / 2 + .07);
        const star = solid([
            part(outline(spark(1.45, 2.5), .5, .08), ORANGE, 0),
            part(outline(spark(.72, 2.3), .06).translate(0, 0, .27), '#ffe3ad', 0),
            part(cube(.9, .26, .34).translate(1.28, -1.02, -.06), ORANGE, 0),
            part(cube(.26, .9, .34).translate(1.28, -1.02, -.06), ORANGE, 0)
        ]);
        star.children[1].visible = false;
        star.position.set(0, BLOCK.h / 2 + .1, BLOCK.d / 2 + .26);
        body.add(shape, label, star);
        rig.add(body);
        s.scene.add(rig);
        s.block = { rig, body, label, star };
    }

    function light() {
        const T = s.T;
        const { LIGHT, blot } = s.lib;
        s.scene = new T.Scene();
        const fill = new T.AmbientLight('#fffaf0', .68 * Math.PI);
        const key = new T.DirectionalLight('#fff3dc', .38 * Math.PI);
        key.position.set(LIGHT[0] * 60, LIGHT[1] * 60, LIGHT[2] * 60);
        key.castShadow = true;
        key.shadow.mapSize.setScalar(window.innerWidth < 860 ? 1024 : 2048);
        Object.assign(key.shadow.camera, { left: -28, right: 28, top: 26, bottom: -20, near: 5, far: 120 });
        key.shadow.bias = -.0006;
        key.shadow.normalBias = .05;
        const floor = new T.Mesh(new T.PlaneGeometry(90, 44).rotateX(-Math.PI / 2), new T.ShadowMaterial({ color: '#6b430f', opacity: .17 }));
        floor.position.y = FLOOR;
        floor.receiveShadow = true;
        s.blot = blot();
        s.scene.add(fill, key, floor, s.blot);
    }

    function bits() {
        const { part, ball, join, swarm, kit } = s.lib;
        const chip = new s.T.OctahedronGeometry(.42).scale(.8, 1.25, .8);
        s.dust = swarm(join([part(ball(.6, 12), '#f3e4c5', .05)]), 34, kit().haze, s.scene);
        s.chips = swarm(join([part(chip, ORANGE, .05)]), 16, kit().ink, s.scene);
    }

    function alone(t) {
        const { mix, ramp, soft, out } = s.lib;
        const time = (t - 1) * .5;
        if (t < CUE.fall) return { y: mix(70, 122, out(ramp(t, 1, 2.2))), a: Math.sin(time * 5) * Math.min(8, time * 3.6) };
        if (t < CUE.lift[0]) {
            const u = ramp(t, CUE.fall, CUE.hit);
            return { y: mix(122, 226, u * u), a: mix(6, 17, u * u) };
        }
        if (t < CUE.drop) {
            const u = soft(ramp(t, ...CUE.lift));
            return { y: mix(226, 126, u), a: mix(17, 0, u) };
        }
        const u = ramp(t, CUE.drop, CUE.land);
        return { y: mix(126, REST, u * u), a: 0 };
    }

    function poseStack(t) {
        const { ramp, soft, back } = s.lib;
        const since = Math.max(0, t - CUE.land) * .5;
        const press = 1 - .15 * Math.exp(-since * 6.5) * Math.sin(since * 20);
        s.stack.scale.set(1 + (1 - press) * .35, press, 1 + (1 - press) * .35);
        s.bricks.forEach(({ group, row, since: at, way }) => {
            const u = ramp(t, at, at + 1.15);
            group.visible = u > 0;
            group.scale.setScalar(Math.max(.001, back(u)));
            group.position.y = row * BRICK.rise + Math.sin(u * Math.PI) * 1.1;
            group.rotation.y = way * (1 - soft(u)) * 1.5;
        });
        return press;
    }

    function poseBlock(t, grip, press) {
        const { ramp, soft, out, wy } = s.lib;
        const { rig, body } = s.block;
        const { y, a } = grip && grip.y !== undefined && t < CUE.land ? grip : alone(t);
        const time = (t - 1) * .5;
        const loose = 1 - soft(ramp(t, CUE.fall, CUE.hit));
        rig.position.y = t < CUE.land ? wy(y) : FLOOR + BRICK.rise * 2 * press;
        rig.rotation.z = -a * Math.PI / 180;
        body.rotation.y = TURN - (1 - out(ramp(t, 1, 3))) * 1.2 + Math.sin(time * 2.7) * .13 * loose;
        body.rotation.x = Math.sin(time * 3.7) * Math.min(.17, time * .08) * loose;
        const flat = t < CUE.land ? 1 : 1 - (1 - press) * 1.1;
        body.scale.set(1 + (1 - flat) * .22, flat, 1 + (1 - flat) * .22);
    }

    function poseBits(t) {
        const { mix, ramp, out } = s.lib;
        const crash = ramp(t, CUE.hit, 7.9);
        const burst = ramp(t, CUE.land - .02, 23.4);
        const puff = u => Math.pow(Math.sin(Math.min(1, u * 1.08 + .04) * Math.PI), .7);
        const dusty = (crash > 0 && crash < 1) || (burst > 0 && burst < 1);
        for (let i = 0; dusty && i < 34; i++) {
            const n = noise(i + 1);
            const m = noise(i + 41);
            const v = noise(i + 81);
            if (burst > 0) {
                const way = i % 2 ? 1 : -1;
                const go = out(burst);
                const [px, pz] = swing(way * (BLOCK.w / 2 - .4 + go * (.8 + n * 6.8)), mix(-2.8, 3.6, m) + go * (m - .4) * 3.4);
                const y = FLOOR + BRICK.rise * 2 + .35 + go * v * v * 6;
                s.dust.set(i, px, y, pz, puff(burst) * (.7 + n * 1.1));
            } else {
                const go = out(crash);
                const [px, pz] = swing(BLOCK.w / 2 - 1 + go * (n - .32) * 5.4, mix(-3, 3.6, m) + go * (m - .3) * 2.4);
                s.dust.set(i, px, FLOOR + .3 + go * v * 1.9, pz, i < 14 ? puff(crash) * (.5 + n * .7) : 0);
            }
        }
        s.dust.done(dusty);
        const fly = ramp(t, ...CUE.sparks);
        const flying = fly > 0 && fly < 1;
        for (let i = 0; flying && i < 16; i++) {
            const way = i / 15 * 2 - 1;
            const go = out(fly);
            const [px, pz] = swing(way * (6 + go * 9), (noise(i + 7) - .3) * (2 + go * 5));
            const top = FLOOR + BRICK.rise * 2 + BLOCK.h;
            const y = top + go * (5.6 + noise(i + 23) * 4.6 - Math.abs(way) * 3.4) - fly * fly * 3.4;
            s.chips.set(i, px, y, pz, Math.min(1, fly * 9) * (1 - Math.pow(fly, 2.4)) * (.7 + noise(i + 61) * .7));
        }
        s.chips.done(flying);
    }

    function poseBlot(t, grip) {
        const { clamp, wx, wy } = s.lib;
        const me = grip || (t >= 23 ? { x: 240, foot: 128 } : null);
        s.blot.visible = !!me;
        if (!me) return;
        const x = wx(me.x);
        const across = Math.abs(x);
        const top = t >= CUE.land && across < BLOCK.w / 2 - .6 ? BRICK.rise * 2 + BLOCK.h : t >= 16.6 && across < BRICK.step * 1.5 ? BRICK.rise * 2 : t >= 15 && across < BRICK.step * 2 ? BRICK.rise : 0;
        const high = Math.max(0, wy(me.foot) - FLOOR - top);
        const size = clamp(2.5 - high * .08, 1.2, 2.5);
        s.blot.position.set(x, FLOOR + top + .08, 0);
        s.blot.scale.set(size, 1, size * .7);
        s.blot.material.opacity = clamp(1 - high * .09, .15, 1);
    }

    return {
        BUILD: [() => light(), () => bricks(), () => block(), () => {
            bits();
            letter();
            if (document.fonts) Promise.all(['700', '800'].map(weight => document.fonts.load(`${weight} 40px Montserrat`))).then(letter, () => {});
        }],
        start(tools) {
            s.T = tools.T();
            s.lib = tools;
        },
        scene() { return s.scene; },
        eye(t) { return s.lib ? track(EYES, t) : EYES[0][1]; },
        side(t) { return s.lib ? track(SIDES, t) : SIDES[0][1]; },
        draw(t, clock, grip) {
            if (s.lang !== document.documentElement.lang) letter();
            const press = poseStack(t);
            poseBlock(t, grip, press);
            poseBits(t);
            poseBlot(t, grip);
        }
    };
})();
