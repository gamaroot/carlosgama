const Phone = (() => {
    const EYE = 11;
    const MID = 10.8;
    const FLOOR = -7;
    const TURN = -.36;
    const SCREEN = { w: 14.4, h: 25.6, r: .9 };
    const BODY = { w: 15.8, h: 28.2, d: 1.5, r: 2 };
    const LIFE = 7.8;
    const INK = '#333333';
    const PAPER = '#fffdf6';
    const FOES = [
        { kind: 'cube', tone: '#8a6656', dark: '#5d4338', at: [-18, 18.6, 2.4], size: 1.06, chip: '#a57b69' },
        { kind: 'ball', tone: '#4a8df0', dark: '#2f63b8', at: [17.4, 4.6, 4], size: .94, chip: '#8fbcff' },
        { kind: 'star', tone: '#ec4a43', dark: '#a92b2b', at: [-20.8, 7, -1], size: 1.12, chip: '#ff938b' },
        { kind: 'tri', tone: '#a456e8', dark: '#6b32a3', at: [19.4, 14.2, -2], size: 1.02, chip: '#d3a2ff' },
        { kind: 'cube', tone: '#8cc3e6', dark: '#5a93ba', at: [-15.8, -2.6, 5], size: .8, chip: '#cdebfb' },
        { kind: 'tri', tone: '#f4c531', dark: '#b98a12', at: [15.6, -3.8, 5.4], size: .8, chip: '#ffe58a' }
    ];

    const s = {
        T: null,
        lib: null,
        scene: null,
        rig: null,
        shadow: null,
        face: null,
        video: null,
        film: null,
        foes: [],
        chips: [],
        tested: false
    };

    const noise = n => {
        const v = Math.sin(n * 12.9898) * 43758.5453;
        return v - Math.floor(v);
    };

    function rounded(w, h, r) {
        const T = s.T;
        const x = w / 2;
        const y = h / 2;
        const shape = new T.Shape();
        shape.moveTo(r - x, -y);
        shape.lineTo(x - r, -y);
        shape.absarc(x - r, r - y, r, -Math.PI / 2, 0);
        shape.lineTo(x, y - r);
        shape.absarc(x - r, y - r, r, 0, Math.PI / 2);
        shape.lineTo(r - x, y);
        shape.absarc(r - x, y - r, r, Math.PI / 2, Math.PI);
        shape.lineTo(-x, r - y);
        shape.absarc(r - x, r - y, r, Math.PI, Math.PI * 1.5);
        const g = new T.ShapeGeometry(shape, 8);
        const { position, uv } = g.attributes;
        for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / w + .5, position.getY(i) / h + .5);
        return g;
    }

    function light() {
        const T = s.T;
        const { LIGHT } = s.lib;
        s.scene = new T.Scene();
        const fill = new T.AmbientLight('#fffaf0', .68 * Math.PI);
        const key = new T.DirectionalLight('#fff3dc', .38 * Math.PI);
        key.position.set(LIGHT[0] * 60, LIGHT[1] * 60, LIGHT[2] * 60);
        key.castShadow = true;
        key.shadow.mapSize.setScalar(1024);
        Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -26, near: 5, far: 130 });
        key.shadow.bias = -.0006;
        key.shadow.normalBias = .06;
        const floor = new T.Mesh(new T.PlaneGeometry(90, 34).rotateX(-Math.PI / 2), new T.ShadowMaterial({ color: '#6b430f', opacity: .15 }));
        floor.position.y = FLOOR;
        floor.receiveShadow = true;
        s.scene.add(fill, key, floor);
    }

    function cut() {
        const T = s.T;
        s.hole = true;
        s.face.material = new T.MeshBasicMaterial({ color: '#000000', opacity: 0, blending: T.NoBlending });
    }

    function lay() {
        const { w, h } = SCREEN;
        const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => s.lib.spot(new s.T.Vector3(x * w * .518, y * h * .512, 0).applyMatrix4(s.face.matrixWorld)));
        const ax = x1 - x2;
        const ay = y1 - y2;
        const bx = x3 - x2;
        const by = y3 - y2;
        const cx = x0 - x1 + x2 - x3;
        const cy = y0 - y1 + y2 - y3;
        const det = ax * by - bx * ay;
        const g = (cx * by - bx * cy) / det;
        const k = (ax * cy - cx * ay) / det;
        const wide = s.video.offsetWidth;
        const tall = s.video.offsetHeight;
        s.video.style.setProperty('--quad', `matrix3d(${[
            (x1 - x0 + g * x1) / wide, (y1 - y0 + g * y1) / wide, 0, g / wide,
            (x3 - x0 + k * x3) / tall, (y3 - y0 + k * y3) / tall, 0, k / tall,
            0, 0, 1, 0,
            x0, y0, 0, 1
        ].map(v => v.toFixed(8)).join(',')})`);
        s.video.closest('.art').classList.add('is-cut');
    }

    function handset() {
        const T = s.T;
        const { part, brick, cube, rod, solid } = s.lib;
        const { w, h, d, r } = BODY;
        const z = d / 2;
        const group = solid([
            part(brick(w, h, d, r, .26), '#4b4a50', .15),
            part(brick(w + .12, h + .12, d * .34, r, .05), '#8d8b92', .15),
            part(brick(w - .46, h - .46, .06, r - .2, 0).translate(0, 0, z + .01), '#1b1a22', 0),
            part(cube(.3, 3, .5).translate(w / 2 + .14, 4.6, 0), '#6a6870', .09),
            part(cube(.3, 1.7, .5).translate(w / 2 + .14, 8.4, 0), '#6a6870', .09),
            part(cube(2.1, .16, .04).translate(0, h / 2 - .74, z + .05), '#4b4a50', 0),
            part(rod(.17, .17, .05, 16).rotateX(Math.PI / 2).translate(1.8, h / 2 - .74, z + .05), '#39405e', 0)
        ]);
        s.face = new T.Mesh(rounded(SCREEN.w, SCREEN.h, SCREEN.r));
        if (location.protocol === 'file:') {
            cut();
        } else {
            const still = new T.TextureLoader().load(s.video.poster);
            still.colorSpace = T.SRGBColorSpace;
            s.film = new T.VideoTexture(s.video);
            s.film.colorSpace = T.SRGBColorSpace;
            s.face.material = new T.MeshBasicMaterial({ map: still });
        }
        s.face.position.z = z + .06;
        const gloss = new T.Mesh(new T.ShapeGeometry(new T.Shape([[-6.9, 12.6], [-1.2, 12.6], [-7.1, 1.4]].map(([x, y]) => new T.Vector2(x, y)))), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .07, depthWrite: false }));
        gloss.position.z = z + .1;
        group.add(s.face, gloss);
        s.rig = new T.Group();
        s.rig.add(group);
        s.rig.scale.setScalar(1.17);
        s.scene.add(s.rig);
    }

    function star(points, long, short) {
        return Array.from({ length: points * 2 }, (unused, i) => {
            const a = Math.PI / 2 + i * Math.PI / points;
            const r = i % 2 ? short : long;
            return [Math.cos(a) * r, Math.sin(a) * r];
        });
    }

    function foe({ kind, tone, dark }) {
        const { part, place, brick, ball, cube, outline, solid } = s.lib;
        const eye = (z, y = 0, k = 1) => [
            part(place(ball(1.02 * k, 18).scale(1, 1, .5), 0, y, z), PAPER, .06),
            part(place(ball(.5 * k, 14).scale(1, 1, .5), 0, y - .06, z + .4 * k), INK, 0),
            part(place(ball(.15 * k, 8), -.17 * k, y + .14, z + .64 * k), PAPER, 0)
        ];
        if (kind === 'cube') {
            return solid([
                part(brick(4.4, 4.4, 4, .36, .2), dark, .1),
                part(brick(3.6, 3.6, .1, .2, 0).translate(0, 0, 2), tone, 0),
                part(cube(.1, 3.4, 3.2).translate(2.2, 0, 0), tone, 0),
                part(cube(.1, 3.4, 3.2).translate(-2.2, 0, 0), tone, 0),
                part(cube(3.4, .1, 3.2).translate(0, 2.2, 0), tone, 0),
                ...eye(2.1)
            ]);
        }
        if (kind === 'ball') {
            const spikes = Array.from({ length: 12 }, (unused, i) => {
                const a = i / 12 * Math.PI * 2;
                return part(place(s.lib.rod(.34, .02, 1.1, 7).translate(0, 2.3, 0), 0, 0, 0, 0, 0, a), dark, .07);
            });
            return solid([part(ball(2.1, 24), tone, .1), ...spikes, ...eye(1.85)]);
        }
        const points = kind === 'star' ? star(5, 3.2, 1.7) : [[0, 3], [-2.8, -1.9], [2.8, -1.9]];
        const inner = points.map(([x, y]) => [x * .74, y * .74]);
        return solid([part(outline(points, 1.7, .24), dark, .1), part(outline(inner, .1).translate(0, 0, .86), tone, 0), ...eye(.98, kind === 'star' ? 0 : -.3, .92)]);
    }

    function crowd() {
        const T = s.T;
        const { part, cube, ball, join, solid, swarm, kit } = s.lib;
        s.foes = FOES.map(spec => {
            const group = foe(spec);
            const bolt = solid([part(ball(.5, 14).scale(1, 1, 2.6), '#9ff3ff', .1), part(ball(.3, 12).scale(1, 1, 3.6), '#ffffff', 0)], false, kit().pale);
            const ring = new T.Mesh(new T.RingGeometry(.86, 1, 44), new T.MeshBasicMaterial({ color: spec.chip, transparent: true, side: T.DoubleSide, depthWrite: false }));
            s.scene.add(group, bolt, ring);
            return { ...spec, group, bolt, ring, chips: swarm(join([part(cube(.72, .72, .72), spec.chip, .07)]), 11, kit().ink, s.scene) };
        });
    }

    function screen() {
        const { video } = s;
        if (s.hole || video.paused || video.readyState < 2) return;
        if (!s.tested) {
            s.tested = true;
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 2;
            const c = canvas.getContext('2d');
            try {
                c.drawImage(video, 0, 0, 2, 2);
                c.getImageData(0, 0, 1, 1);
                s.face.material.map = s.film;
                s.face.material.needsUpdate = true;
            } catch (error) {
                cut();
            }
        }
    }

    function poseFoes(clock) {
        const T = s.T;
        const { mix, ramp, soft, back, out } = s.lib;
        const from = new T.Vector3();
        const spot = new T.Vector3();
        const aim = new T.Vector3();
        s.rig.updateMatrixWorld();
        s.foes.forEach(({ group, bolt, ring, chips, at, size }, i) => {
            const u = clock ? (clock + 4.6 + i * LIFE / FOES.length) % LIFE : 3;
            const birth = ramp(u, 0, 1.25);
            const side = Math.sign(at[0]);
            const bob = clock * 1.3 + i * 1.9;
            from.set(side * 3.6, at[1] - MID > 4 ? 6 : at[1] - MID < -6 ? -7 : 0, 1.2).applyMatrix4(s.rig.matrixWorld);
            const k = soft(birth);
            spot.set(
                mix(from.x, at[0], k) + Math.sin(bob * .7) * .5 * k,
                mix(from.y, at[1], k) + Math.sin(birth * Math.PI) * 2.6 + Math.sin(bob) * .6 * k,
                mix(from.z, at[2], k) + Math.sin(birth * Math.PI) * 5
            );
            const hit = u > 6.05;
            const jolt = soft(ramp(u, 5.98, 6.05));
            group.visible = birth > 0 && !hit;
            group.position.copy(spot);
            group.scale.setScalar(Math.max(.001, size * back(ramp(u, .02, 1)) * (1 + jolt * .22)));
            group.rotation.set(Math.sin(bob * .8) * .14 + (1 - k) * 1.6, -side * .42 + Math.sin(bob * .6) * .24 + (1 - k) * side * 4.4, Math.sin(bob * .9) * .16);
            const fly = ramp(u, 5.72, 6.03);
            bolt.visible = fly > 0 && fly < 1;
            if (bolt.visible) {
                aim.set(0, 0, 1.2).applyMatrix4(s.rig.matrixWorld);
                bolt.position.lerpVectors(aim, spot, fly);
                bolt.lookAt(spot);
            }
            const burst = ramp(u, 6.03, 7);
            const open = burst > 0 && burst < 1;
            if (open) {
                const go = out(burst);
                for (let n = 0; n < 11; n++) {
                    const a = n / 11 * Math.PI * 2 + i;
                    const far = (2.6 + noise(n + i * 13) * 3.4) * go;
                    chips.set(n, spot.x + Math.cos(a) * far, spot.y + Math.sin(a) * far - burst * burst * 1.8, spot.z + (noise(n + i * 7) - .3) * 5 * go, (1 - burst * burst) * (.55 + noise(n + 31) * .7) * size);
                }
                ring.position.copy(spot);
                ring.scale.setScalar(1 + go * 4.6);
                ring.material.opacity = (1 - burst) * .85;
            }
            ring.visible = open;
            chips.done(open);
        });
    }

    return {
        BUILD: [() => light(), () => handset(), () => crowd()],
        start(tools) {
            s.T = tools.T();
            s.lib = tools;
            s.video = document.querySelector('.handset video');
        },
        scene() { return s.scene; },
        eye: () => EYE,
        side: () => 0,
        draw(t, clock) {
            screen();
            s.rig.position.set(0, MID + Math.sin(clock * .9) * .3, 0);
            s.rig.rotation.set(Math.sin(clock * .5) * .035 - .02, TURN + Math.sin(clock * .42) * .13, Math.sin(clock * .6) * .012);
            poseFoes(clock);
            if (s.hole) lay();
        }
    };
})();
