const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const state = {
    lang: 'en',
    mode: root.classList.contains('flow') ? 'flow' : 'stage',
    beats: [],
    chapters: [],
    index: 0,
    stamp: 0,
    rush: 0,
    typing: 0,
    said: '',
    intro: false,
    unhook: null,
    token: 0,
    tilt: null,
    arts: new Map(),
    flowReady: false,
    selectTab: null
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
    state.chapters = $$('#stations [data-go]').map(button => button.dataset.go);
    $$('.scene').forEach(scene => {
        const steps = +scene.dataset.steps || 1;
        for (let step = 0; step < steps; step++) {
            state.beats.push({ scene, step, chapter: scene.dataset.chapter });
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
    if (state.beats.length) updateRoute();
    fitPills();
}

function fitPills() {
    $$('.sat').forEach(sat => {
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

const ART_VIEWS = { collab: drawRoom };

function runArt(scene) {
    const art = $('.art[data-phases]', scene);
    if (!art || state.arts.has(scene)) return;
    const total = +art.dataset.phases;
    const view = ART_VIEWS[art.dataset.view];
    const items = $$('[data-at], [data-until], [data-on]', art).map(el => ({
        el,
        at: el.dataset.at,
        until: el.dataset.until,
        on: el.dataset.on ? el.dataset.on.split(' ').map(Number) : []
    }));
    let phase = reduced.matches ? total - 1 : 0;
    const apply = () => {
        art.style.setProperty('--p', phase);
        items.forEach(item => {
            const ranged = item.at !== undefined || item.until !== undefined;
            const on = ranged ? (item.at === undefined || phase >= +item.at) && (item.until === undefined || phase < +item.until) : item.on.includes(phase);
            item.el.classList.toggle('on', on);
        });
        if (view) view(art, phase);
    };
    apply();
    const timer = reduced.matches ? 0 : setInterval(() => {
        phase = (phase + 1) % total;
        apply();
    }, +art.dataset.ms || 900);
    state.arts.set(scene, timer);
}

function stopArt(scene) {
    if (!state.arts.has(scene)) return;
    clearInterval(state.arts.get(scene));
    state.arts.delete(scene);
}

function runCounters(scene) {
    $$('[data-count]', scene).forEach(el => {
        const end = +el.dataset.count;
        if (reduced.matches) {
            el.textContent = end;
            return;
        }
        const start = performance.now() + 420;
        const run = el.dataset.run = (+el.dataset.run || 0) + 1;
        el.textContent = 0;
        const tick = now => {
            if (+el.dataset.run !== run) return;
            const k = clamp((now - start) / 1000, 0, 1);
            const alive = state.mode === 'flow' || scene.classList.contains('is-active');
            el.textContent = alive ? Math.round(end * (1 - Math.pow(1 - k, 3))) : end;
            if (k < 1 && alive) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    });
}

function placeTab() {
    const tab = $('.tab[aria-selected="true"]');
    const box = tab.parentElement;
    box.style.setProperty('--tx', tab.offsetLeft + 'px');
    box.style.setProperty('--tw', tab.offsetWidth + 'px');
}

function initTabs() {
    const tabs = $$('.tab');
    const panels = $$('.tabpanel');
    const box = $('.toolbox');
    state.selectTab = (name, user) => {
        tabs.forEach(tab => tab.setAttribute('aria-selected', tab.dataset.tab === name));
        panels.forEach(panel => panel.classList.toggle('is-on', panel.dataset.panel === name));
        placeTab();
        if (user) box.classList.add('is-manual');
    };
    $('.tabpanels').addEventListener('animationend', event => {
        if (event.animationName !== 'drawer' || reduced.matches) return;
        const current = tabs.findIndex(tab => tab.getAttribute('aria-selected') === 'true');
        state.selectTab(tabs[(current + 1) % tabs.length].dataset.tab);
    });
    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => state.selectTab(tab.dataset.tab, true));
        tab.addEventListener('keydown', event => {
            if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
            event.preventDefault();
            event.stopPropagation();
            const next = tabs[(index + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
            next.focus();
            state.selectTab(next.dataset.tab, true);
        });
    });
    placeTab();
}

function initTokens() {
    const lines = $$('.readout span');
    const show = name => lines.forEach(line => line.classList.toggle('is-on', line.dataset.read === name));
    $$('.token').forEach(token => {
        ['pointerenter', 'focus'].forEach(type => token.addEventListener(type, () => show(token.dataset.read)));
        ['pointerleave', 'blur'].forEach(type => token.addEventListener(type, () => show('mail')));
    });
}

function enterScene(scene) {
    state.tilt = $('.art, .tokens', scene);
    runCounters(scene);
    setTimeout(() => {
        if (scene.classList.contains('is-active')) runArt(scene);
    }, 480);
}

function leaveScene(scene) {
    stopArt(scene);
}

function setPose(scene, dir, flat) {
    scene.style.setProperty('--tx', flat ? `${dir * 10}vw` : '0px');
    scene.style.setProperty('--ty', flat ? '0px' : `${dir * 12}vh`);
    scene.style.setProperty('--ry', flat ? `${dir * -16}deg` : '0deg');
    scene.style.setProperty('--rx', flat ? '0deg' : `${dir * 9}deg`);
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

function updateRoute() {
    const beat = state.beats[state.index];
    const chapter = state.chapters.indexOf(beat.chapter);
    const siblings = state.beats.filter(item => item.chapter === beat.chapter);
    $$('#stations li').forEach((li, index) => {
        li.classList.toggle('is-active', index === chapter);
        li.classList.toggle('is-past', index < chapter);
        if (index === chapter) li.firstElementChild.setAttribute('aria-current', 'step');
        else li.firstElementChild.removeAttribute('aria-current');
    });
    $('#routeName').innerHTML = text(`chapter.${beat.chapter}`);
    $('#routeCount').textContent = siblings.length > 1 ? `${siblings.indexOf(beat) + 1}/${siblings.length}` : '';
    $('#prevBtn').disabled = state.index === 0;
    $('#nextBtn').disabled = state.index === state.beats.length - 1;
    document.body.dataset.chapter = beat.chapter;
    $('.backdrop').style.setProperty('--prog', state.index);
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
    const stamp = key + state.lang;
    const typed = state.said === stamp || reduced.matches;
    state.said = stamp;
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
    Guide.pose('idle');
    $('#guide').classList.add('is-ready');
    let flight = Promise.resolve();
    if (instant) Guide.snap(spot.x, spot.y);
    else flight = Guide.flyTo(spot.x, spot.y);
    flight.then(() => {
        if (token !== state.token) return;
        const pose = holder.dataset.pose || 'idle';
        Guide.pose(pose, pose === 'point' ? aimSpot(beat) : null);
        if (holder.dataset.say) say(holder.dataset.say, beat.scene);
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
    state.said = '';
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
    updateRoute();
    writeHash();
    moveGuide();
    Env.go(index);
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
    updateRoute();
    Env.go(state.index, true);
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
    if (state.flowReady) return;
    state.flowReady = true;
    const seen = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-active');
            runCounters(entry.target);
            runArt(entry.target);
            seen.unobserve(entry.target);
        });
    }, { threshold: .18 });
    $$('.scene').forEach(scene => seen.observe(scene));
}

function setMode(mode) {
    state.mode = mode;
    root.classList.remove('stage', 'flow');
    root.classList.add(mode);
    if (mode === 'flow') {
        endIntro();
        hush();
        initFlow();
        state.beats[state.index].scene.scrollIntoView();
        return;
    }
    [...state.arts.keys()].forEach(stopArt);
    window.scrollTo(0, 0);
    paint();
}

function initNav() {
    $('#prevBtn').addEventListener('click', () => go(state.index - 1));
    $('#nextBtn').addEventListener('click', () => go(state.index + 1));
    $('#guideHit').addEventListener('click', () => go(state.index === state.beats.length - 1 ? 0 : state.index + 1));
    $('#restart').addEventListener('click', () => go(0));
    $('#brand').addEventListener('click', () => {
        if (state.mode === 'stage') go(0);
        else window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    $$('#stations [data-go]').forEach(button => {
        button.addEventListener('click', () => go(state.beats.findIndex(beat => beat.chapter === button.dataset.go)));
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
        touch = event.touches.length === 1 && !event.target.closest('.tabs') ? { x: event.touches[0].clientX, y: event.touches[0].clientY, at: performance.now() } : null;
    }, { passive: true });

    window.addEventListener('touchend', event => {
        if (!touch || state.mode !== 'stage') return;
        const point = event.changedTouches[0];
        const dx = point.clientX - touch.x;
        const dy = point.clientY - touch.y;
        const quick = performance.now() - touch.at < 900;
        touch = null;
        if (!quick || Math.max(Math.abs(dx), Math.abs(dy)) < 46) return;
        const forward = Math.abs(dy) > Math.abs(dx) ? dy < 0 : dx < 0;
        go(state.index + (forward ? 1 : -1));
    }, { passive: true });

    window.addEventListener('pointerdown', () => {
        if (state.intro) endIntro();
    }, { passive: true });
}

function initPointer() {
    const backdrop = $('.backdrop');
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
            backdrop.style.setProperty('--mx', mx.toFixed(3));
            backdrop.style.setProperty('--my', my.toFixed(3));
            if (state.tilt) {
                state.tilt.style.setProperty('--mx', mx.toFixed(3));
                state.tilt.style.setProperty('--my', my.toFixed(3));
            }
            Env.point(mx, my);
        });
    }, { passive: true });
}

function initGuide() {
    Guide.init($('#guide'), $('#guideBody'));
    Guide.size(botSize());
    Guide.calm(reduced.matches);
}

function initEnv() {
    Env.calm(reduced.matches);
    Env.init($('#env'), state.beats.length).then(ok => {
        if (!ok) return;
        Env.go(state.index, true);
        root.classList.add('has-env');
    });
}

function initResize() {
    let timer = 0;
    window.addEventListener('resize', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            const mode = window.innerHeight < 540 || window.innerWidth < 300 || (window.innerWidth <= 860 && window.innerHeight < 600) ? 'flow' : 'stage';
            if (mode !== state.mode) setMode(mode);
            Guide.size(botSize());
            placeTab();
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
    initTabs();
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
