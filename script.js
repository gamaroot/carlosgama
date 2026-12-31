const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const state = {
    lang: 'en',
    mode: root.classList.contains('flow') ? 'flow' : 'stage',
    beats: [],
    places: 0,
    index: 0,
    stamp: 0,
    rush: 0,
    typing: 0,
    intro: false,
    unhook: null,
    token: 0,
    tilt: null,
    arts: new Map(),
    watch: [],
    width: 0,
    tow: null,
    raising: false,
    raise: null,
    fuse: 0,
    due: null
};

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const text = key => TRANSLATIONS[state.lang][key];

function plain(html) {
    const el = document.createElement('textarea');
    el.innerHTML = html;
    return el.value;
}

function botSize() {
    return parseFloat(getComputedStyle(root).getPropertyValue('--bot')) || 128;
}

function layoutPoint(el) {
    let x = 0;
    let y = 0;
    for (let node = el; node; node = node.offsetParent) {
        x += node.offsetLeft;
        y += node.offsetTop;
        if (node !== el) {
            x += node.clientLeft;
            y += node.clientTop;
        }
    }
    return { x, y };
}

function initBeats() {
    $$('.scene').forEach(scene => {
        const steps = +scene.dataset.steps || 1;
        for (let step = 0; step < steps; step++) {
            if (!scene.hidden) state.beats.push({ scene, step, chapter: scene.dataset.chapter, place: state.places });
            state.places++;
        }
    });
}

function initName() {
    const el = $('#heroName');
    const words = el.textContent.trim().split(' ');
    let count = 0;
    el.textContent = '';
    words.forEach((word, index) => {
        if (index) el.append(' ');
        [...word].forEach(letter => {
            const span = document.createElement('span');
            span.className = 'ch';
            span.setAttribute('aria-hidden', 'true');
            span.style.setProperty('--c', count++);
            span.textContent = letter;
            el.append(span);
        });
    });
}

function setTranslations(lang) {
    const dict = TRANSLATIONS[lang];
    state.lang = lang;
    root.lang = lang;
    document.title = dict['page.title'];
    $$('[data-i18n]').forEach(el => {
        const value = dict[el.dataset.i18n];
        if (value !== undefined) el.innerHTML = value;
    });
    fillYears();
    $$('[data-i18n-attr]').forEach(el => {
        el.dataset.i18nAttr.split(';').forEach(pair => {
            const [attr, key] = pair.split(':');
            if (dict[key] !== undefined) el.setAttribute(attr, plain(dict[key]));
        });
    });
    $$('.lang-btn').forEach(button => {
        const on = button.dataset.lang === lang;
        button.classList.toggle('active', on);
        button.setAttribute('aria-pressed', on);
    });
    try {
        localStorage.setItem('lang', lang);
    } catch (error) {}
    fitPills();
}

function fitPills() {
    $$('.sat').forEach(sat => {
        if (sat.closest('[hidden]')) return;
        const rect = $('rect', sat);
        const label = $('text', sat);
        const length = label.getComputedTextLength();
        if (!length) return;
        const end = sat.dataset.pin === 'end';
        if (!sat.dataset.edge) sat.dataset.edge = +rect.getAttribute('x') + (end ? +rect.getAttribute('width') : 0);
        const width = Math.round(length + 62);
        const x = end ? sat.dataset.edge - width : +sat.dataset.edge;
        rect.setAttribute('x', x);
        rect.setAttribute('width', width);
        $('use', sat).setAttribute('x', x + 14);
        label.setAttribute('x', x + 42);
    });
}

function applyLanguage(lang) {
    if (!TRANSLATIONS[lang] || lang === state.lang) return;
    document.body.classList.add('lang-switching');
    Guide.spin();
    setTimeout(() => {
        setTranslations(lang);
        document.body.classList.remove('lang-switching');
        if (state.mode !== 'stage' || state.intro) return;
        const token = ++state.token;
        say('say.lang', state.beats[state.index].scene);
        setTimeout(() => {
            if (token === state.token) moveGuide();
        }, 1500);
    }, 180);
}

function initI18n() {
    let saved = null;
    try {
        saved = localStorage.getItem('lang');
    } catch (error) {
        saved = null;
    }
    const browser = (navigator.language || 'en').toLowerCase().startsWith('fr') ? 'fr' : 'en';
    setTranslations(TRANSLATIONS[saved] ? saved : browser);
    $$('.lang-btn').forEach(button => {
        button.addEventListener('click', () => applyLanguage(button.dataset.lang));
    });
}

function drawRoom(art, p) {
    const bots = [
        p < 7 ? 'idle' : p < 15 ? 'run' : p < 17 ? 'low' : 'out',
        p < 7 ? 'idle' : p === 12 || p === 13 ? 'answer' : p < 20 ? 'run' : p < 26 ? 'done' : 'cheer',
        p < 7 ? 'idle' : p > 10 && p < 14 ? 'ask' : p < 22 ? 'run' : p < 26 ? 'done' : 'cheer',
        p < 18 ? 'idle' : p < 25 ? 'run' : p < 26 ? 'done' : 'cheer'
    ];
    const start = p < 6 ? 'hide' : p < 7 ? 'fan' : 'bot';
    const parts = [p < 17 ? start : p < 25 ? 'qa' : 'tray', p < 20 ? start : 'tray', p < 22 ? start : 'tray'];
    $$('.rbt', art).forEach((bot, index) => {
        bot.dataset.s = bots[index];
        bot.classList.toggle('is-busy', ['run', 'ask', 'answer', 'low'].includes(bots[index]));
    });
    $$('.rm-chip', art).forEach((chip, index) => { chip.dataset.s = parts[index]; });
    $$('.rm-card', art).forEach((card, index) => { card.dataset.s = parts[index]; });
}

const HEART = [0b010010, 0b111111, 0b011110, 0b001100];
const CHECK = [0b000001, 0b100010, 0b010100, 0b001000];

const STAR = [0b001100, 0b111111, 0b011110, 0b110011];
const BOOK = { x: 276, y: 240, reach: 162 };
const DIPLOMA = `<path class="ed-dip__p" d="M-29-9H27a4 9 0 0 1 0 18H-29z"/><path class="ed-dip__h" d="M-26 3.200H29.600C29.100 6 28.200 8 27 8H-27z"/><ellipse class="ed-dip__p" cx="-29" rx="4" ry="9"/><path class="ed-dip__l" d="M-29.300-5.200c1.900.2 2.600 2.900 2.400 5.400-.2 2.700-1.300 4.500-2.400 4.300-1.200-.2-1.700-2.300-1.500-4.200.2-1.400.8-2 1.400-1.700M-22-4.200H-9M8-4.200H28.500"/><path class="ed-dip__r" d="M-7.500-9.800H0a4 9.800 0 0 1 0 19.600H-7.500a4 9.800 0 0 0 0-19.600z"/><path class="ed-dip__r" d="M-1.500 1L-8.500 16l5-.6L-1 20 2 4zM1.500 1L8.500 15l-4.600-.2L1.600 19-2 4z"/><path class="ed-dip__b" d="M0 0C-3-7.500-12.500-9-12.500-2.500S-4 4.500 0 0zM0 0C3-7.500 12.500-9 12.500-2.500S4 4.500 0 0z"/><rect class="ed-dip__r" x="-3.200" y="-3.200" width="6.400" height="6.400" rx="2.200"/>`;

const TALES = {
    help: {
        first: 'wait',
        draw: drawHelp,
        tow: towRoof,
        icon: { place: HEART, rest: HEART },
        pose: { wait: 'think', load: 'lift', lift: 'lift', over: 'lift', set: 'lift', place: 'cheer', rest: 'cheer' },
        trip: { wait: [1100, 30], load: [1000, 0], lift: [800, 0], over: [1800, 22], set: [850, 0], place: null, rest: [1000, 30] }
    },
    advise: {
        first: 'watch',
        size: .6,
        draw: drawAdvise,
        tow: towBlock,
        icon: { top: CHECK, rest: CHECK },
        pose: { watch: 'gaze', catch: 'strain', strain: 'strain', lift: 'hoist', slip: 'gaze', top: 'cheer', rest: 'cheer' },
        trip: { watch: [900, 14], catch: [480, -6], strain: null, lift: [1500, 0], slip: [520, -4], top: [760, 26], rest: null }
    },
    study: {
        first: 'wait',
        draw: drawStudy,
        tow: towLeaf,
        hold: { fetched: DIPLOMA, award: DIPLOMA, rest: DIPLOMA },
        icon: { rest: STAR },
        cap: { rest: true },
        aim: { watch1: [250, 196], watch2: [290, 186] },
        pose: { wait: 'think', grab1: 'turn', turn1: 'turn', watch1: 'point', grab2: 'turn', turn2: 'turn', watch2: 'point', flap: 'turn', open: 'turn', await: 'gaze', fetch: 'lift', fetched: 'bring', award: 'bring', rest: 'grad' },
        trip: { wait: [900, 20], grab1: [950, 0, 40], turn1: [1400, 0, 132, true], watch1: [750, 10], grab2: [1000, 0, 96], turn2: [1400, 0, 132, true], watch2: [750, 10], flap: [850, 14], open: [620, 0], await: [520, 0], fetch: [750, 6], fetched: null, award: [1000, 10], rest: null }
    }
};

function mark(el, key, value) {
    if (el.dataset[key] === value) return false;
    el.dataset[key] = value;
    return true;
}

function readyTale(scene) {
    const art = $('.art--tale', scene);
    if (!art) return;
    const tale = TALES[art.dataset.view];
    delete art.dataset.w;
    art.dataset.g = reduced.matches ? 'rest' : tale.first;
    scene.dataset.pose = tale.pose[art.dataset.g];
    if (tale.hold && tale.hold[art.dataset.g]) Guide.hold(tale.hold[art.dataset.g]);
}

function artScale(art) {
    const unit = art.offsetWidth / 480;
    return { unit, size: botSize() / 128 / unit, origin: layoutPoint(art) };
}

function makeSwing() {
    const s = { a: 0, v: 0, x: null, at: 0 };
    return (x, unit, held) => {
        const now = performance.now();
        const dt = clamp((now - s.at) / 1000, .001, .034);
        const pull = clamp((x - (s.x === null ? x : s.x)) / unit / dt * .045, -15, 15);
        s.at = now;
        s.x = x;
        s.v = held ? s.v + ((pull - s.a) * 38 - s.v * 4.2) * dt : 0;
        s.a = held ? s.a + s.v * dt : 0;
        return s.a;
    };
}

function towRoof(art) {
    const roof = $('.hp-roof', art);
    const ropes = $$('.hp-ropes path', art);
    const swing = makeSwing();
    return Guide.onFrame((x, y, lift, hands) => {
        const { unit, size, origin } = artScale(art);
        const held = art.dataset.r === 'air' && state.mode === 'stage';
        const angle = swing(x, unit, held);
        const solid = art.classList.contains('is-solid');
        const ends = hands.ends.map(end => ({ x: (x + end.x - origin.x) / unit, y: (y + end.y - origin.y) / unit }));
        const hang = { x: (x - origin.x) / unit, y: (y + lift - origin.y) / unit + 42 * size };
        if (solid) Diorama.tow({ ...hang, size, angle, held, ends });
        if (!held || solid) {
            if (roof.style.transform) roof.style.transform = '';
            return;
        }
        const rope = 34 + 58 * size;
        ropes.forEach((path, index) => {
            const dx = ends[index].x - hang.x;
            const dy = ends[index].y - hang.y;
            const turn = angle * Math.PI / 180;
            path.setAttribute('d', `M${(dx * Math.cos(turn) + dy * Math.sin(turn)).toFixed(2)} ${(dy * Math.cos(turn) - dx * Math.sin(turn) - rope).toFixed(2)}L${index ? 28 : -28} -11`);
        });
        roof.style.transform = `translate(${hang.x.toFixed(2)}px, ${hang.y.toFixed(2)}px) rotate(${angle.toFixed(2)}deg) translate(0, ${rope.toFixed(2)}px)`;
    });
}

function bendLeaf(art, x, y) {
    const lid = art.dataset.b === 'lid';
    const cos = clamp((x - BOOK.x) / BOOK.reach, -1, 1);
    const sin = Math.sqrt(1 - cos * cos);
    const grow = lid ? 1.055 : 1;
    const half = lid ? 33 : 30;
    const point = (s, v) => {
        const side = (v - .5) * 2;
        const gy = BOOK.y + side * half;
        const ex = BOOK.x + (x - BOOK.x) * grow + side * 12 * cos;
        const ey = BOOK.y + (y - BOOK.y) * grow + side * half;
        const cx = (BOOK.x + ex) / 2 + (lid ? 0 : 18 * sin);
        const cy = (gy + ey) / 2 - (lid ? 0 : 9 + 10 * sin);
        const m = 1 - s;
        return `${(m * m * BOOK.x + 2 * m * s * cx + s * s * ex).toFixed(1)} ${(m * m * gy + 2 * m * s * cy + s * s * ey).toFixed(1)}`;
    };
    const line = (v, from, to) => Array.from({ length: 9 }, (_, i) => point(from + (to - from) * i / 8, v));
    $('.ed-leaf__p', art).setAttribute('d', `M${line(0, 0, 1).join('L')}L${line(1, 1, 0).join('L')}z`);
    $('.ed-leaf .ed-rows', art).setAttribute('d', lid ? '' : [.16, .32, .48, .64, .8].map((v, i) => `M${line(v, .1, .86 - i % 3 * .07).join('L')}`).join(''));
    mark($('.ed-leaf', art), 'f', lid && cos > 0 ? 'out' : 'in');
    $('.ed-leaf__e', art).setAttribute('transform', `matrix(${((x - BOOK.x) / BOOK.reach).toFixed(3)} ${((y - BOOK.y) / BOOK.reach).toFixed(3)} 0 1 ${BOOK.x} ${BOOK.y})`);
}

function towLeaf(art) {
    return Guide.onFrame((x, y, lift) => {
        if (state.mode !== 'stage') return;
        const { b } = art.dataset;
        const turning = ['lid', 'leaf'].includes(b);
        const { unit, size, origin } = artScale(art);
        const hand = { x: (x - origin.x) / unit, y: (y + lift - origin.y) / unit + 42 * size, size };
        if (turning && !art.classList.contains('is-solid')) bendLeaf(art, hand.x, hand.y);
    });
}

function turnAlone(art) {
    const buddy = $('.ed-buddy', art);
    const turn = art.dataset.b;
    const start = performance.now();
    const frame = now => {
        const u = clamp((now - start) / 1400, 0, 1);
        if (u === 1 || art.dataset.b !== turn || state.mode !== 'flow') {
            buddy.style.transform = '';
            return;
        }
        const e = u < .5 ? 4 * u * u * u : 1 - Math.pow(2 - 2 * u, 3) / 2;
        const x = BOOK.x + BOOK.reach * (1 - 2 * e);
        const y = BOOK.y - Math.sin(Math.PI * e) * 104;
        bendLeaf(art, x, y);
        buddy.style.transform = `translate(${x.toFixed(1)}px, ${(y + 17).toFixed(1)}px)`;
        requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
}

function towBlock(art) {
    const block = $('.ad-ai', art);
    const s = { r: '', at: 0, y: 112, a: 0, from: { y: 112, a: 0 } };
    const mix = (from, to, u) => from + (to - from) * u;
    return Guide.onFrame((x, y, lift, hands) => {
        const { r } = art.dataset;
        const { unit, origin, size } = artScale(art);
        const spot = { x: (x - origin.x) / unit, foot: (y + lift - origin.y) / unit + 63 * Math.min(size, TALES.advise.size) };
        if (state.mode !== 'stage' || r === 'on') {
            if (block.style.transform) block.style.transform = '';
            s.r = r;
            Diorama.tow(state.mode === 'stage' ? spot : null);
            return;
        }
        const now = performance.now();
        if (s.r !== r) {
            s.r = r;
            s.at = now;
            s.from = { y: s.y, a: s.a };
        }
        const t = (now - s.at) / 1000;
        const hx = (x + hands.x - origin.x) / unit;
        const hy = (y + hands.y - origin.y) / unit;
        const lean = clamp((240 - hx) / 80, 0, 1) * 17;
        const held = { a: lean, y: hy + Math.tan(lean * Math.PI / 180) * (240 - hx) };
        if (r === 'hang') {
            s.a = Math.sin(t * 5) * Math.min(8, t * 3.6);
            s.y = mix(70, 122, 1 - Math.pow(1 - clamp(t / .6, 0, 1), 3)) + Math.sin(t * 3) * 1.5;
        } else if (r === 'fall') {
            const u = clamp(t / .34, 0, 1);
            s.a = mix(s.from.a, held.a, u * u);
            s.y = mix(s.from.y, held.y, u * u);
        } else if (r === 'held') {
            Object.assign(s, held);
        } else if (r === 'float') {
            s.a = s.from.a * Math.exp(-t * 6) + Math.sin(t * 7) * 1.1;
            s.y = s.from.y + Math.sin(t * 4) * 1.3;
        } else {
            const u = clamp(t / .28, 0, 1);
            s.a = mix(s.from.a, 0, u);
            s.y = mix(s.from.y, 178, u * u);
        }
        if (Math.abs(spot.x - 240) < 124) Guide.roof({ x: origin.x + 240 * unit, y: origin.y + s.y * unit, slope: Math.tan(s.a * Math.PI / 180) });
        Diorama.tow({ ...spot, y: s.y, a: s.a });
        block.style.transform = `translate(240px, ${s.y.toFixed(2)}px) rotate(${s.a.toFixed(2)}deg) translate(0, -50px)`;
    });
}

function steerTale(art, step) {
    const scene = art.closest('.scene');
    const tale = TALES[art.dataset.view];
    const fresh = mark(art, 'g', step);
    scene.dataset.pose = tale.pose[step];
    if (state.mode !== 'stage' || state.beats[state.index].scene !== scene) return;
    if (!state.tow && tale.tow) state.tow = tale.tow(art);
    Guide.show(tale.icon[step] || null);
    Guide.cap(!!(tale.cap && tale.cap[step]));
    Guide.zoom(tale.size ? Math.min(1, tale.size / artScale(art).size) : 1);
    if (!fresh) return;
    if (tale.hold && tale.hold[step]) Guide.hold(tale.hold[step]);
    const { unit, origin } = artScale(art);
    const aim = tale.aim && tale.aim[step];
    Guide.pose(tale.pose[step], aim ? { x: origin.x + aim[0] * unit, y: origin.y + aim[1] * unit } : null);
    if (!tale.trip[step]) {
        if (['cheer', 'grad'].includes(tale.pose[step])) Guide.hop();
        return;
    }
    const [dur, lift, arc = 0, round = false] = tale.trip[step];
    const spot = guideSpot(state.beats[state.index]);
    Guide.flyTo(spot.x, spot.y, { dur, lift: lift + arc * unit, round });
}

function pop(el, frames, options) {
    if (!reduced.matches) el.animate(frames, options);
}

function drawHelp(art, p) {
    const odd = p % 2;
    const crew = [
        p < 11 ? 'away' : p < 14 ? 'idle' : p < 20 ? (odd ? 'give' : 'hold') : p < 23 ? 'idle' : 'cheer',
        p < 12 ? 'away' : p < 14 ? 'idle' : p === 14 ? 'take' : p < 21 ? (odd ? 'hold' : 'give') : p < 23 ? 'idle' : 'cheer',
        p < 9 ? 'away' : p < 12 ? 'idle' : p < 21 ? 'fix' : p < 23 ? 'idle' : 'cheer'
    ];
    $$('.hp-bot', art).filter(bot => !bot.closest('.hp-sub')).forEach(bot => mark(bot, 's', crew[+bot.style.getPropertyValue('--i')]));
    $$('.hp-crate', art).forEach((crate, index) => {
        const at = p - 14 - index * 2;
        const moved = mark(crate, 'c', at < 0 ? 'truck' : ['a', 'b'][at] || 'stack');
        if (!moved || at < 0 || at > 2) return;
        pop(crate.firstElementChild, [
            { transform: 'translateY(0)' },
            { transform: 'translateY(-17px)', easing: 'cubic-bezier(.5, 0, .8, .6)' },
            { transform: 'translateY(0)' }
        ], { duration: 430, easing: 'cubic-bezier(.2, .5, .5, 1)' });
    });
    mark(art, 't', p < 7 ? 'off' : 'in');
    if (mark(art, 'r', p < 12 ? 'truck' : p < 20 ? 'air' : 'on') && p === 20) {
        pop($('.hp-roof__in', art), [
            { transform: 'scale(1)' },
            { transform: 'scale(1.07, .8)', offset: .3 },
            { transform: 'scale(.97, 1.1)', offset: .6 },
            { transform: 'scale(1)' }
        ], { duration: 520, delay: 160, easing: 'ease-out' });
    }
    steerTale(art, p < 10 ? 'wait' : p < 13 ? 'load' : p < 14 ? 'lift' : p < 18 ? 'over' : p < 20 ? 'set' : p < 22 ? 'place' : 'rest');
    void art.offsetWidth;
    mark(art, 'w', p < 7 ? 'storm' : p < 21 ? 'calm' : 'sun');
}

function drawAdvise(art, p) {
    if (mark(art, 'r', p < 5 ? 'hang' : p < 6 ? 'fall' : p < 18 ? 'held' : p < 20 ? 'float' : p < 21 ? 'drop' : 'on') && p === 20) {
        pop($('.ad-ai__in', art), [
            { transform: 'scale(1)' },
            { transform: 'scale(1.035, .82)', offset: .3 },
            { transform: 'scale(.99, 1.05)', offset: .62 },
            { transform: 'scale(1)' }
        ], { duration: 460, delay: 270, easing: 'ease-out' });
        pop($('.ad-pile', art), [
            { transform: 'scale(1)' },
            { transform: 'scale(1.012, .93)', offset: .28 },
            { transform: 'scale(1, 1.015)', offset: .62 },
            { transform: 'scale(1)' }
        ], { duration: 480, delay: 270, easing: 'ease-out' });
    }
    steerTale(art, p < 4 ? 'watch' : p < 7 ? 'catch' : p < 10 ? 'strain' : p < 18 ? 'lift' : p < 22 ? 'slip' : p < 24 ? 'top' : 'rest');
    void art.offsetWidth;
    mark(art, 'w', 'on');
}

function drawStudy(art, p) {
    const paper = step => (art.classList.contains('is-solid') ? step : 'watch2');
    const first = p < 2 ? 'wait' : p < 4 ? 'grab1' : p < 7 ? 'turn1' : 'watch1';
    const second = p < 18 ? 'grab2' : p < 21 ? 'turn2' : p < 22 ? 'watch2' : p < 24 ? paper('flap') : p < 26 ? paper('open') : paper('await');
    steerTale(art, p < 16 ? first : p < 28 ? second : p < 30 ? 'fetch' : p < 31 ? 'fetched' : p < 33 ? 'award' : 'rest');
    if (mark(art, 'b', p < 4 ? 'shut' : p < 7 ? 'lid' : p >= 18 && p < 21 ? 'leaf' : 'open') && (p === 4 || p === 18)) {
        bendLeaf(art, BOOK.x + BOOK.reach, BOOK.y);
        if (state.mode === 'flow') turnAlone(art);
    }
    mark(art, 'a', p < 7 ? '0' : p < 17 ? '1' : p < 21 ? '0' : '2');
    const hero = $('.ed-hero', art);
    const spot = clamp(p - 23, 0, 4);
    if (mark(hero, 'h', String(spot)) && spot) {
        pop(hero.firstElementChild, [
            { transform: 'translateY(0)' },
            { transform: 'translateY(-24px)', easing: 'cubic-bezier(.5, 0, .8, .6)' },
            { transform: 'translateY(0)' }
        ], { duration: 440, easing: 'cubic-bezier(.2, .5, .5, 1)' });
    }
    mark($('.hp-bot', hero), 's', p < 28 ? 'done' : 'cheer');
    mark($('.ed-dip', art), 'd', p < 25 ? 'in' : p < 30 ? 'up' : 'held');
    void art.offsetWidth;
    mark(art, 'w', p < 5 ? 'dim' : p < 33 ? 'lit' : 'gold');
}

function playTale(art, p) {
    if (!p) {
        const pause = art.dataset.w ? 340 : 0;
        art.dataset.w = 'off';
        if (state.mode === 'stage' && !art.classList.contains('is-solid')) Diorama.show(art);
        return pause;
    }
    TALES[art.dataset.view].draw(art, p);
    Diorama.phase(art, p);
    return null;
}

const ART_VIEWS = { collab: drawRoom, help: playTale, advise: playTale, study: playTale };

function runArt(scene) {
    const art = $('.art[data-phases]', scene);
    if (!art || state.arts.has(scene)) return;
    if (holdBack(art)) {
        state.due = scene;
        return;
    }
    const total = +art.dataset.phases;
    const view = ART_VIEWS[art.dataset.view];
    const items = $$('[data-at], [data-until], [data-on]', art).map(el => ({
        el,
        at: el.dataset.at,
        until: el.dataset.until,
        on: el.dataset.on ? el.dataset.on.split(' ').map(Number) : []
    }));
    const beat = +art.dataset.ms || 900;
    let phase = reduced.matches ? total - 1 : 0;
    if (state.mode === 'stage') Diorama.show(art);
    const apply = () => {
        art.style.setProperty('--p', phase);
        items.forEach(item => {
            const ranged = item.at !== undefined || item.until !== undefined;
            const on = ranged ? (item.at === undefined || phase >= +item.at) && (item.until === undefined || phase < +item.until) : item.on.includes(phase);
            item.el.classList.toggle('on', on);
        });
        const rest = view ? view(art, phase) : null;
        state.arts.set(scene, reduced.matches ? 0 : setTimeout(next, rest ?? beat));
    };
    const next = () => {
        phase = (phase + 1) % total;
        apply();
    };
    apply();
}

const SOLIDS = ['game', 'help', 'advise', 'study'];

function holdBack(art) {
    const { view } = art.dataset;
    if (state.mode !== 'stage' || !state.raising || !SOLIDS.includes(view) || Diorama.ready(view)) return false;
    if (state.raise) state.raise();
    if (!state.fuse) state.fuse = setTimeout(land, 8000);
    const tale = TALES[view];
    if (tale && tale.size) Guide.zoom(Math.min(1, tale.size / artScale(art).size));
    return true;
}

function land() {
    clearTimeout(state.fuse);
    state.fuse = 0;
    if (!state.raising) return;
    state.raising = false;
    root.classList.remove('is-raising');
    const { scene } = state.beats[state.index];
    if (state.mode === 'stage' && state.due === scene) runArt(scene);
    state.due = null;
}

function stopArt(scene) {
    if (!state.arts.has(scene)) return;
    clearTimeout(state.arts.get(scene));
    state.arts.delete(scene);
    if (state.tow) state.tow();
    state.tow = null;
    Diorama.hide();
    Guide.show(null);
    Guide.cap(false);
    Guide.zoom(1);
}

function fillYears() {
    const now = new Date();
    $$('[data-years]').forEach(el => {
        const [year, month] = el.dataset.years.split('-').map(Number);
        el.textContent = Math.floor(((now.getFullYear() - year) * 12 + now.getMonth() + 1 - month) / 12);
    });
}

function initTokens() {
    const lines = $$('.readout span');
    const show = name => lines.forEach(line => line.classList.toggle('is-on', line.dataset.read === name));
    $$('.token').forEach(token => {
        ['pointerenter', 'focus'].forEach(type => token.addEventListener(type, () => show(token.dataset.read)));
        ['pointerleave', 'blur'].forEach(type => token.addEventListener(type, () => show('mail')));
    });
}

function playGame(on) {
    const art = $('.art--game');
    const video = $('video', art);
    if (!on) {
        video.pause();
        Diorama.hide();
        return;
    }
    video.muted = true;
    if (!reduced.matches) video.play().catch(() => {});
    if (holdBack(art)) return;
    if (state.mode === 'stage' && Diorama.show(art)) Diorama.phase(art, 1);
}

function enterScene(scene) {
    readyTale(scene);
    if (scene.id === 'project') playGame(true);
    if (scene.id === 'toolbox') $('.handset video').preload = 'auto';
    if (scene.id === 'toolbox') Globe.run(state.mode === 'stage');
    state.tilt = $('.art, .tokens', scene);
    setTimeout(() => {
        if (scene.classList.contains('is-active')) runArt(scene);
    }, 480);
}

function leaveScene(scene) {
    if (scene.id === 'project') playGame(false);
    if (scene.id === 'toolbox') Globe.run(false);
    clearTimeout(state.fuse);
    state.fuse = 0;
    if (state.due === scene) {
        state.due = null;
        Guide.zoom(1);
    }
    stopArt(scene);
}

function setPose(scene, dir, flat) {
    scene.style.setProperty('--tx', flat ? `${dir * 10}vw` : '0px');
    scene.style.setProperty('--ty', flat ? '0px' : `${dir * 12}vh`);
    scene.style.setProperty('--ry', flat ? `${dir * -16}deg` : '0deg');
    scene.style.setProperty('--rx', flat ? '0deg' : `${dir * 9}deg`);
}

function shelter() {
    const { scene } = state.beats[state.index];
    const parts = $$('.scene__text, .hero > :is(p:not(.hint), ul, button), .langs__i > *', scene).filter(el => el.offsetWidth);
    if (!parts.length) return;
    const spots = parts.map(el => ({ ...layoutPoint(el), w: el.offsetWidth, h: el.offsetHeight }));
    const x = Math.min(...spots.map(spot => spot.x));
    const y = Math.min(...spots.map(spot => spot.y));
    Env.shelter(x, y, Math.max(...spots.map(spot => spot.x + spot.w)) - x, Math.max(...spots.map(spot => spot.y + spot.h)) - y);
}

function swapScene(from, to, dir) {
    const flat = from.dataset.chapter === to.dataset.chapter;
    to.style.transition = 'none';
    setPose(to, dir, flat);
    void to.offsetWidth;
    to.style.transition = '';
    setPose(from, -dir, flat);
    from.classList.remove('is-active');
    to.classList.add('is-active');
    leaveScene(from);
    enterScene(to);
}

function showStep(scene, step, dir) {
    const steps = $$('.step', scene);
    const holder = $('.steps', scene);
    const next = steps[step];
    const prev = steps.find(el => el.classList.contains('is-on'));
    $$('.stn', scene).forEach(el => el.classList.toggle('is-on', +el.dataset.station === step));
    if (prev === next) return;
    steps.forEach(el => {
        el.style.transition = 'none';
        el.classList.remove('is-out');
    });
    holder.style.setProperty('--sd', dir);
    void holder.offsetWidth;
    steps.forEach(el => {
        el.style.transition = '';
    });
    if (prev) {
        prev.classList.remove('is-on');
        prev.classList.add('is-out');
    }
    next.classList.add('is-on');
}

function markChapter() {
    document.body.dataset.chapter = state.beats[state.index].chapter;
    $('#turnBack').disabled = state.index === 0;
    $('#turnForth').disabled = state.index === state.beats.length - 1;
}

function readHash() {
    const match = /^#([a-z]+)(?:-(\d))?$/.exec(location.hash);
    if (!match) return 0;
    return Math.max(0, state.beats.findIndex(beat => beat.scene.id === match[1] && beat.step === +(match[2] || 0)));
}

function writeHash() {
    const beat = state.beats[state.index];
    const hash = state.index ? `#${beat.scene.id}${beat.step ? `-${beat.step}` : ''}` : '';
    try {
        history.replaceState(null, '', hash || location.pathname + location.search);
    } catch (error) {}
}

function guideSpot(beat) {
    const bot = botSize();
    let spot;
    if (beat.scene.dataset.steps) {
        const art = $('.art', beat.scene);
        const station = $(`[data-station="${beat.step}"]`, beat.scene);
        const origin = layoutPoint(art);
        spot = {
            x: origin.x + station.dataset.x / 480 * art.offsetWidth,
            y: origin.y + station.dataset.y / 300 * art.offsetHeight - bot * .72
        };
    } else {
        spot = layoutPoint($('.perch', beat.scene));
    }
    return {
        x: clamp(spot.x, bot * .42, window.innerWidth - bot * .42),
        y: clamp(spot.y, bot * .62, window.innerHeight - bot * .62)
    };
}

function aimSpot(beat) {
    const bot = botSize();
    if (beat.scene.dataset.steps) {
        const spot = guideSpot(beat);
        return { x: spot.x - bot * .1, y: spot.y + bot * .8 };
    }
    const target = $('.art, .panel', beat.scene);
    const origin = layoutPoint(target);
    return { x: origin.x + target.offsetWidth * .5, y: origin.y + target.offsetHeight * .55 };
}

function textSpot(beat) {
    const title = $('.title', beat.scene);
    const lede = $('.lede', beat.scene);
    const from = layoutPoint(title);
    const to = layoutPoint(lede);
    return { x: from.x, y: from.y, w: Math.max(title.offsetWidth, lede.offsetWidth), h: to.y + lede.offsetHeight - from.y };
}

function hush() {
    clearInterval(state.typing);
    $('#guideBubble').classList.remove('is-on');
}

function say(key, scene) {
    const bubble = $('#guideBubble');
    const guide = $('#guide');
    const pos = Guide.pos();
    const gap = botSize() * .54;
    const width = window.innerWidth;
    const home = $('.scene__art', scene);
    const origin = home ? layoutPoint(home) : { x: 0 };
    const min = home ? Math.max(12, origin.x - 12) : 12;
    const max = home ? Math.min(width - 12, origin.x + home.offsetWidth + 12) : width - 12;
    const typed = reduced.matches;
    clearInterval(state.typing);
    bubble.textContent = '';
    const letters = [...plain(text(key))].map(char => {
        const letter = document.createElement('span');
        letter.textContent = char;
        if (typed) letter.className = 'on';
        bubble.append(letter);
        return letter;
    });
    bubble.style.maxWidth = '';
    guide.dataset.side = 'left';
    const size = bubble.offsetWidth;
    const left = pos.x - gap - min;
    const right = max - pos.x - gap;
    const room = Math.max(left, right);
    let side = 'left';
    if (size > left) {
        if (scene.dataset.bubble === 'top') side = 'top';
        else if (size <= right) side = 'right';
        else if (room >= 112) {
            side = left >= right ? 'left' : 'right';
            bubble.style.maxWidth = `${Math.floor(room)}px`;
        } else side = 'top';
    }
    if (side === 'top') {
        guide.style.setProperty('--bx', `${clamp(pos.x - size / 2, 12, width - 12 - size) - pos.x}px`);
    }
    guide.dataset.side = side;
    bubble.classList.add('is-on');
    if (typed) {
        Guide.talk(.8);
        return;
    }
    let at = -5;
    state.typing = setInterval(() => {
        const last = letters[at];
        at++;
        if (at < 0) return;
        if (last) last.classList.remove('at');
        if (at < letters.length) letters[at].classList.add('on', 'at');
        else clearInterval(state.typing);
    }, 28);
    Guide.talk(letters.length * .028 + .3);
}

function celebrate() {
    if (reduced.matches) return;
    const guide = $('#guide');
    const colors = ['#f8a51c', '#2a8f4f', '#333333', '#fbe3bd', '#f8a51c', '#ffffff'];
    Guide.hop();
    for (let i = 0; i < 20; i++) {
        const bit = document.createElement('i');
        const angle = i / 20 * Math.PI * 2 + Math.random() * .4;
        const reach = 70 + Math.random() * 90;
        const spin = Math.random() * 540 - 270;
        bit.className = 'confetti';
        bit.style.background = colors[i % colors.length];
        guide.append(bit);
        bit.animate([
            { transform: 'translate(0, 0) rotate(0deg) scale(.3)', opacity: 1 },
            { transform: `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach - 34}px) rotate(${spin}deg) scale(1)`, opacity: 1, offset: .55 },
            { transform: `translate(${Math.cos(angle) * reach * 1.12}px, ${Math.sin(angle) * reach + 70}px) rotate(${spin * 1.6}deg) scale(1)`, opacity: 0 }
        ], { duration: 1300 + Math.random() * 500, easing: 'cubic-bezier(.2, .8, .3, 1)' }).onfinish = () => bit.remove();
    }
}

function moveGuide(instant) {
    const beat = state.beats[state.index];
    const holder = beat.scene.dataset.steps ? $$('.step', beat.scene)[beat.step] : beat.scene;
    const spot = guideSpot(beat);
    const token = ++state.token;
    hush();
    shelter();
    Guide.pose('idle');
    $('#guide').classList.add('is-ready');
    let flight = Promise.resolve();
    if (instant) Guide.snap(spot.x, spot.y);
    else flight = Guide.flyTo(spot.x, spot.y);
    flight.then(() => {
        if (token !== state.token) return;
        const pose = holder.dataset.pose || 'idle';
        Guide.pose(pose, pose === 'point' ? aimSpot(beat) : pose === 'note' ? textSpot(beat) : null);
        if (beat.scene.id === 'contact' && !instant) celebrate();
    });
}

function go(target) {
    if (state.mode !== 'stage') return;
    const index = clamp(target, 0, state.beats.length - 1);
    if (state.intro) endIntro();
    if (index === state.index) return;
    const now = performance.now();
    root.classList.toggle('rush', now - state.stamp < 600);
    state.stamp = now;
    clearTimeout(state.rush);
    state.rush = setTimeout(() => root.classList.remove('rush'), 600);
    const from = state.beats[state.index];
    const to = state.beats[index];
    const dir = index > state.index ? 1 : -1;
    const swap = from.scene !== to.scene;
    state.index = index;
    if (swap) {
        if (to.scene.dataset.steps) showStep(to.scene, to.step, dir);
        swapScene(from.scene, to.scene, dir);
    } else {
        showStep(to.scene, to.step, dir);
    }
    markChapter();
    writeHash();
    moveGuide();
    travel();
}

function travel(instant) {
    const hour = state.index / Math.max(1, state.beats.length - 1);
    Sky.dress(hour);
    Sky.tale(state.beats[state.index].scene.querySelector('.art--tale'));
    Env.go(state.beats[state.index].place, instant, hour);
}

function paint() {
    const beat = state.beats[state.index];
    $$('.scene').forEach(scene => {
        const on = scene === beat.scene;
        if (!on) leaveScene(scene);
        scene.classList.toggle('is-active', on);
    });
    if (beat.scene.dataset.steps) showStep(beat.scene, beat.step, 1);
    enterScene(beat.scene);
    markChapter();
    travel(true);
}

function runIntro() {
    const hello = state.beats[0].scene;
    const portrait = $('#portrait');
    const guide = $('#guide');
    const bot = botSize();
    state.intro = true;
    root.classList.add('intro');
    hello.classList.add('is-hold');
    portrait.style.setProperty('--cs', '0');
    Guide.pose('lift');
    Guide.snap(window.innerWidth + bot, window.innerHeight * .12);
    const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([fonts, wait(1200)]).then(() => wait(200)).then(() => {
        if (!state.intro) return null;
        const slot = layoutPoint(portrait);
        const radius = portrait.offsetWidth / 2;
        const cx = slot.x + radius;
        const cy = slot.y + radius;
        const hang = bot * .37 + radius * .86;
        Guide.snap(window.innerWidth + bot, cy - hang - window.innerHeight * .2);
        state.unhook = Guide.onFrame((x, y, lift) => {
            portrait.style.setProperty('--cx', `${x - cx}px`);
            portrait.style.setProperty('--cy', `${y + lift + hang - cy}px`);
        });
        portrait.style.setProperty('--cs', '.84');
        guide.classList.add('is-ready');
        return Guide.flyTo(cx, cy - hang, { dur: 1500, lift: 46 });
    }).then(() => (state.intro ? wait(280) : null)).then(endIntro);
}

function endIntro() {
    if (!state.intro) return;
    const portrait = $('#portrait');
    state.intro = false;
    if (state.unhook) state.unhook();
    state.unhook = null;
    portrait.classList.add('is-dropping');
    ['--cx', '--cy', '--cs'].forEach(name => portrait.style.removeProperty(name));
    setTimeout(() => portrait.classList.remove('is-dropping'), 900);
    state.beats[0].scene.classList.remove('is-hold');
    root.classList.remove('intro');
    $('#guide').classList.add('is-ready');
    Guide.hop();
    setTimeout(() => {
        if (state.index === 0 && state.mode === 'stage') moveGuide();
    }, 440);
}

function initFlow() {
    const flow = callback => entries => {
        if (state.mode === 'flow') entries.forEach(callback);
    };
    const seen = new IntersectionObserver(flow(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        target.classList.add('is-active');
        runArt(target);
        seen.unobserve(target);
    }), { threshold: .18 });
    const middle = new IntersectionObserver(flow(({ isIntersecting, target }) => {
        if (!isIntersecting || window.innerWidth !== state.width || state.beats[state.index].scene === target) return;
        state.index = state.beats.findIndex(beat => beat.scene === target);
    }), { rootMargin: '-50% 0px -49% 0px' });
    const game = new IntersectionObserver(flow(({ isIntersecting }) => playGame(isIntersecting)), { threshold: .3 });
    state.width = window.innerWidth;
    $$('.scene').forEach(scene => {
        seen.observe(scene);
        middle.observe(scene);
    });
    game.observe($('.handset'));
    state.watch = [seen, middle, game];
}

function setMode(mode) {
    state.mode = mode;
    root.classList.remove('stage', 'flow');
    root.classList.add(mode);
    if (mode === 'flow') {
        Sky.undress();
        endIntro();
        hush();
        Diorama.release();
        Globe.run(false);
        initFlow();
        state.beats[state.index].scene.scrollIntoView();
        return;
    }
    state.watch.forEach(observer => observer.disconnect());
    [...state.arts.keys()].forEach(stopArt);
    window.scrollTo(0, 0);
    paint();
}

function initNav() {
    $('#guideHit').addEventListener('click', () => go(state.index === state.beats.length - 1 ? 0 : state.index + 1));
    $('#turnBack').addEventListener('click', () => go(state.index - 1));
    $('#turnForth').addEventListener('click', () => go(state.index + 1));
    $('#restart').addEventListener('click', () => go(0));
    $('#brand').addEventListener('click', () => {
        if (state.mode === 'stage') go(0);
        else window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    window.addEventListener('hashchange', () => go(readHash()));
}

function initInput() {
    const wheel = { sum: 0, last: 0, prev: 0, until: 0, armed: true };
    let touch = null;

    window.addEventListener('wheel', event => {
        if (state.mode !== 'stage' || event.ctrlKey) return;
        const now = performance.now();
        const delta = (Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX) * (event.deltaMode === 1 ? 32 : 1);
        const size = Math.abs(delta);
        if (now - wheel.last > 160) {
            wheel.armed = true;
            wheel.sum = 0;
        } else if (!wheel.armed && now > wheel.until && (size > wheel.prev * 1.6 + 8 || (size >= 24 && now > wheel.until + 400))) {
            wheel.armed = true;
            wheel.sum = 0;
        }
        wheel.last = now;
        wheel.prev = size;
        if (!wheel.armed) return;
        wheel.sum += delta;
        if (Math.abs(wheel.sum) < 36) return;
        wheel.armed = false;
        wheel.until = now + 520;
        go(state.index + (wheel.sum > 0 ? 1 : -1));
    }, { passive: true });

    window.addEventListener('keydown', event => {
        if (state.mode !== 'stage' || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.repeat && performance.now() - state.stamp < 170) return;
        const busy = event.target.closest && event.target.closest('a, button, [role="button"]');
        if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(event.key) || (event.key === ' ' && !busy)) {
            event.preventDefault();
            go(state.index + 1);
        } else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(event.key)) {
            event.preventDefault();
            go(state.index - 1);
        } else if (event.key === 'Home') {
            go(0);
        } else if (event.key === 'End') {
            go(state.beats.length - 1);
        }
    });

    window.addEventListener('touchstart', event => {
        touch = event.touches.length === 1 ? { ball: !!event.target.closest('.globe'), x: event.touches[0].clientX, y: event.touches[0].clientY, at: performance.now() } : null;
    }, { passive: true });

    window.addEventListener('touchend', event => {
        if (!touch || state.mode !== 'stage') return;
        const point = event.changedTouches[0];
        const dx = point.clientX - touch.x;
        const dy = point.clientY - touch.y;
        const quick = performance.now() - touch.at < 900;
        const { ball } = touch;
        touch = null;
        if (!quick || (ball && Math.abs(dx) > Math.abs(dy) * .8) || Math.max(Math.abs(dx), Math.abs(dy)) < 46) return;
        const forward = Math.abs(dy) > Math.abs(dx) ? dy < 0 : dx < 0;
        go(state.index + (forward ? 1 : -1));
    }, { passive: true });

    window.addEventListener('pointerdown', () => {
        if (state.intro) endIntro();
    }, { passive: true });
}

function initPointer() {
    let frame = 0;
    let mx = 0;
    let my = 0;
    window.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse') return;
        mx = event.clientX / window.innerWidth * 2 - 1;
        my = event.clientY / window.innerHeight * 2 - 1;
        if (frame) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            if (state.tilt) {
                state.tilt.style.setProperty('--mx', mx.toFixed(3));
                state.tilt.style.setProperty('--my', my.toFixed(3));
            }
            Env.point(mx, my);
            Diorama.point(mx, my);
        });
    }, { passive: true });
}

function initGuide() {
    Guide.init($('#guide'), $('#guideBody'));
    Guide.size(botSize());
    Guide.calm(reduced.matches);
}

function raiseTale(three) {
    const near = view => state.beats[state.index].scene.querySelector(`.art--${view}`);
    const wanted = () => state.mode === 'stage' && SOLIDS.some(view => near(view) && !Diorama.ready(view));
    const idle = cb => (wanted() || !window.requestIdleCallback ? setTimeout(cb, 0) : requestIdleCallback(cb, { timeout: 150 }));
    const far = view => Math.abs(state.beats.findIndex(({ scene }) => scene.querySelector(`.art--${view}`)) - state.index);
    const pick = left => left.reduce((best, view) => (far(view) < far(best) ? view : best));
    let begun = false;
    const start = () => idle(() => {
        if (begun) return;
        if (state.intro) {
            setTimeout(start, 600);
            return;
        }
        begun = true;
        Diorama.hands(Guide.touch);
        Diorama.init(three, idle, pick, view => {
            if (near(view)) {
                clearTimeout(state.fuse);
                state.fuse = 0;
            }
            if (state.mode !== 'stage' || !near(view)) return;
            if (view === 'game') {
                playGame(true);
                return;
            }
            const { scene } = state.beats[state.index];
            if (state.due === scene) {
                state.due = null;
                runArt(scene);
                return;
            }
            if (!state.arts.has(scene) || !reduced.matches) return;
            stopArt(scene);
            readyTale(scene);
            runArt(scene);
        }).then(land);
    });
    state.raise = start;
    setTimeout(start, wanted() ? 0 : 1500);
}

function initEnv() {
    Env.calm(reduced.matches);
    Diorama.calm(reduced.matches);
    state.raising = true;
    root.classList.add('is-raising');
    Env.init($('#env'), state.places).then(three => {
        if (!three) {
            land();
            return;
        }
        if (state.mode === 'stage') travel(true);
        root.classList.add('has-env');
        raiseTale(three);
    });
}

function initResize() {
    let timer = 0;
    window.addEventListener('resize', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            const mode = window.innerHeight < 540 || window.innerWidth < 300 || (window.innerWidth <= 860 && window.innerHeight < 600) ? 'flow' : 'stage';
            if (mode !== state.mode) setMode(mode);
            state.width = window.innerWidth;
            Guide.size(botSize());
            if (state.mode === 'stage' && !state.intro) moveGuide(true);
        }, 140);
    });
}

function start() {
    state.index = readHash();
    if (state.mode === 'flow') {
        initFlow();
        if (state.index) state.beats[state.index].scene.scrollIntoView();
        return;
    }
    paint();
    if (state.index === 0 && !reduced.matches) runIntro();
    else requestAnimationFrame(() => moveGuide(true));
}

document.addEventListener('DOMContentLoaded', () => {
    window.__ready = true;
    root.classList.add('js');
    initBeats();
    initName();
    initI18n();
    Globe.calm(reduced.matches);
    Globe.init($('.globe'));
    initTokens();
    initNav();
    initInput();
    initPointer();
    initGuide();
    initEnv();
    initResize();
    start();
    if (document.fonts) document.fonts.ready.then(fitPills);
});
