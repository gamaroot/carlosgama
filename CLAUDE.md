# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Personal portfolio site for Carlos Gama, built as a guided tour: one idea per screen, a 2D robot guide that flies between screens, and a 3D world behind the content. Static, no build step, no package manager, no tests. English and French.

## Commands

No toolchain. Open `index.html` from disk (`file://` works, the 3D world and the gameplay video included) or serve the folder:

```bash
python -m http.server 8000   # then http://localhost:8000
```

Google Fonts (Oswald, Montserrat) and three.js r160 (jsDelivr) load from the network. Without three.js the page has no picture behind the content and the stories use their SVG versions; without fonts it falls back to system fonts.

## Files

- `index.html`: all markup, the inline SVG icon sprite (`#i-*`), every scene and its art
- `styles.css`: `:root` tokens, base, top bar, scene content, art, guide, then `.stage` rules, `.flow` rules, `@media (max-width: 860px)`, the tight-height phone tiers, reduced motion, print
- `translations.js`: the `TRANSLATIONS` object, `en` and `fr` maps
- `sky.js`: `Sky`, the time of day: sky, sun, moon, stars, tint of the world, every light source, and the page colours that go with them
- `env.js`: `Env`, the three.js world behind the page: camera, landmarks, light, quality steps
- `traffic.js`: `Traffic`, the moving part of that world: ground, roads, sidewalks, vehicles, planes, street trees
- `harbour.js`: `Harbour`, Lake Ontario and the Toronto Islands
- `palm.js`: `Palm`, the coconut palm shared by the world and the pop-up book
- `popup.js`: `Popup`, the 3D pop-up book of the Education story
- `pyramid.js`: `Pyramid`, the 3D blocks of the Centennial College story
- `phone.js`: `Phone`, the 3D phone that plays the Zorvaken gameplay
- `diorama.js`: `Diorama`, the canvas and clock of the stories in 3D, and the Carandaí set
- `globe.js`: `Globe`, the keyword sphere of the Skills screen
- `robot.js`: `Guide`, the SVG robot rig and its animation
- `script.js`: page behaviour; each feature is an `initX()` function wired up in the `DOMContentLoaded` handler at the bottom
- `assets/`: `profile.jpg`; `og.jpg` (1200x630 link preview, a screenshot of the first screen, referenced by the Open Graph tags with the absolute GitHub Pages URL); `zorvaken.mp4` and its poster `zorvaken.jpg` (gameplay reel of the side project); the `*-banner.jpg` files and `buraco-video.mp4` are unused

Script order matters: `translations.js`, `sky.js`, `palm.js`, `harbour.js`, `traffic.js`, `env.js`, `popup.js`, `pyramid.js`, `phone.js`, `diorama.js`, `globe.js`, `robot.js`, `script.js` (plain scripts sharing globals).

`index.html` loads the stylesheet and the thirteen scripts with a `?v=N` suffix (63 today). Raise N on all fourteen together whenever any of them changes. Browsers revalidate the page but reuse cached scripts and styles for a day or more, so without a new N a returning visitor runs old scripts against new markup and gets a blank stage (this happened when the bottom navigation bar was removed).

## Architecture

### Modes

The class on `<html>` picks the layout, set by an inline script in `<head>` and kept in sync by `initResize()`:

- `stage`: fixed viewport, one beat visible at a time. The default.
- `flow`: every scene stacked in a normal scrolling page. Used when the viewport is shorter than 540 px, narrower than 300 px, or a phone-width viewport (≤ 860 px) shorter than 600 px. Also the fallback when `window.__ready` is not set 4 s after load. Turning a phone switches between the two through `setMode()`. The observers of `initFlow()` live only while `flow` is on: `setMode('stage')` disconnects them, or they mark every scene active and all pages show on top of each other. While scrolling, `state.index` follows the scene in the middle of the window, so turning the phone back opens the page being read.
- neither class: no-JS and print styles.

The two thresholds live in both `index.html` and `initResize()`; change them together.

### Scenes and beats

Each `<section class="scene">` has `id`, `data-chapter` and `data-pose`. The robot does not speak on any screen, by request: the bubbles with a line per scene were removed and must not come back. `initBeats()` flattens them into `state.beats`; a scene with `data-steps="N"` (only `journey`) contributes one beat per `.step`. Today: 18 scenes, 8 of them hidden, 12 beats, 7 chapters (hello, snapshot, journey ×3, toolbox (Skills), project, education ×4 for education, volunteer, advisor and languages, contact).

The eight work scenes (`sdk`, `releases`, `autotest`, `cockpit`, `collab`, `roadmap`, `playtest`, `survey`) carry the attribute `hidden`, by request: `initBeats()` skips them and CSS removes them in every mode. They keep their markup, art and translations; removing the attribute brings a scene back. Each beat has a `place`, its number with the hidden scenes counted, and `Env.go()` gets that number, so the 3D world and `PLACES` stay as they are and the camera flies over the skipped stretch.

`go(index)` is the only navigation entry point (keys, wheel, swipe, a tap on the robot, the two phone buttons, hash) and is never locked: every call swaps at once, so a visitor can move as fast as they press. A second call within 600 ms adds `rush` to `<html>`, which shortens the scene transitions and staggers; a held key repeats at most every 170 ms. It swaps scenes with `swapScene()` (CSS vars `--tx/--ty/--tz/--rx/--ry` under a perspective: chapter change moves vertically, same chapter swings horizontally), marks the chapter on `<body>` (`markChapter()`), writes the hash (`#sceneId` or `#journey-2`), moves the robot and the 3D camera. `[data-in]` children stagger in with `--i`.

Adding a scene: add the `<section>` in order and a `.perch` element where the robot should hover. There is no navigation bar: the bottom route pill was removed on purpose and must not come back; visitors move with the keys, the wheel, a swipe or a tap on the robot. On phones (≤ 860 px, `stage` only) two round buttons sit in the bottom corners, by request (`.turn`, `#turnBack` and `#turnForth`): the left one is hidden on the first page, the right one on the last. `--bottom` keeps that strip free of content. On desktop the first page names only the left and right arrow keys, by request; the wheel works too. On phones the hint says "Swipe or press", never "Scroll", and sits in the centre of the line of the buttons, by request; `flow` has no hint.

### Art phases

`.art[data-phases][data-ms]` runs a declarative timeline: `runArt()` advances `--p` and toggles `.on` on children with `data-at="n"` (p ≥ n), `data-until="n"` (p < n), both together (a range) or `data-on="a b"` (p in list). All art is inline SVG in a `0 0 480 300` viewBox plus a few CSS 3D cubes. An art with `data-view="name"` is also updated on every phase by `ART_VIEWS[name](art, phase)`: the Collab art is the room from Progress Review #41 (four robots on a bench, a task split into three chips, a handoff when one robot runs out of quota, a delivery tray, a Jira board and a log). `drawRoom()` only writes `data-s` on the robots (`.rbt`), chips (`.rm-chip`) and board cards (`.rm-card`); every position, pose and status label is CSS keyed on that state, and all labels are `data-i18n` (`art.cl.*`). The roadmap art scores three rows (bars, then a rank) and re-sorts them: each `.rk` row moves by its own `--to` at phase 5. The Collab markup ships in the final state (classes `on`, `data-s`) so no-JS and reduced motion show the finished room. The journey map carries line drawings of Rio (Corcovado with Christ the Redeemer as a solid silhouette on its pedestal, Sugarloaf, palm) and Montréal (the façade of Notre-Dame Basilica, traced from a photo: twin towers with pinnacles and battlements, three portal arches, three statue niches, cross) in `.lm`; the basilica sits in `.nd`, which uses finer strokes than the rest; keep them out of the zones above each station, where the robot hovers. SVG label pills with class `.sat` are resized to their text by `fitPills()` after every language change; `data-pin="end"` keeps the right edge fixed.

### Borderless art

No illustration sits in a card, by request: no panel, edge, corner or shadow around a drawing; it has to dissolve into the page. `.art::before` and `.globe::before` are a warm radial glow that also hides the 3D landmarks behind the drawing. The three stories have no `.art::before`, and Centennial College has no warm light at all, by request; every backdrop in them (sky, hills, ground, pool of light) is filled with a gradient that reaches zero opacity before its own edge, so never give one a flat fill. The ground is the shared `#floor` group in the sprite (`floorFill`, `floorLine`). Nothing clips these drawings, so whatever enters or leaves (truck, clouds) must fade as it moves.

`.mood` is a fixed layer over the 3D canvas that gives the whole page the light of the active story through `:has()`: `mood__sun` warms the page. The landmarks behind a story are faded in the shaders (`clear()` in `AIR`, switched by `Sky.tale()`), not by a layer, so sun, moon and stars stay visible. The page never darkens, by request: a grey storm light, a dim room and dark patches behind the drawings were removed and must not come back. `--at` is the centre of the light (the art column, lower on phones). `flow` has no mood layer.

### Hello

Under the name and role, location, LinkedIn and email sit on one plain text line (`.reach`): a small icon and the text, hairline dividers between items on desktop, stacked without dividers on phones, an orange underline on hover or focus. No pills, borders or backgrounds there, by request.

### About me (`snapshot`)

Text only, by request: label, a large title with the total years and one light paragraph that sells scope (mobile apps since 2011, tools and CI/CD, leading a team). Stat cards, number rows, year tracks and a branch-graph panel were all tried and removed; do not bring a panel back. The modifier `.scene--solo` widens the text column, enlarges title and lede and parks the robot over the 3D skyline, where it reads the text and takes notes (pose `note`); the skyline is the only picture on this screen. The year count is never typed by hand: every `data-years="YYYY-MM"` element is filled by `fillYears()`, which runs after each language change because the title carries one inside its translation. The title ("16 years in software" / "16 ans dans le logiciel", career since `2010-10`) must fit on one line from 320 to 2560 px wide in both languages, by request; measure both languages after changing it.

### Experience (`journey`)

On desktop the job titles stay on one line in both languages, by request. They may run past the text column into the empty top left of the map, so the text sits above the art (`z-index`) and French uses a smaller size; the longest one ("Développeur d'Applications Mobiles") must end before the robot at the 2015 station. Phones still wrap.

### Skills (`toolbox`)

By request, a 3D sphere of keywords instead of the seven drawers, with only the main technologies. The 26 words are `<li>` items ordered by importance; `data-size` (1 to 3) is the weight, `data-lat` / `data-lon` the place on the sphere in degrees. `Globe` projects them with a perspective and marks the word closest to the front (`.is-front`, orange). The words alone draw the sphere: its dotted body and the robot line "Drag the sphere to turn it." were removed by request. It turns by itself, slows under the mouse, spins with a drag (with inertia) and brings a clicked word to the front. On touch a sideways drag turns the sphere and a vertical swipe still changes the screen. The robot stands on top of it. `flow`, print and no-JS show the same list as a plain word cloud; reduced motion keeps the sphere still until it is dragged.

Every word must be a fact the site or the owner already states; do not add a technology the owner has not confirmed. `place()` keeps every word inside the screen, which matters on phones. Keep the neighbours on one latitude far enough apart for the long words, and check both languages.

### Side project (`project`)

By request, real gameplay on a 3D phone, like a store video, with no chips, no labels on the art and no robot bubble. `assets/zorvaken.mp4` (540x960, 15 s, silent, 2.3 MB) is cut from the raw emulator captures of the game's own ad trailer (`scripts/video-fx/public/beats/portrait` in the game repository: hook, boss, stats, swarm, loop, legend), without the captions; clips that show menus, ad buttons or no XP and HP bars were left out (the last by request). `Phone` maps the same `<video>` element of the markup on the screen of the phone and adds the enemies of the game as solids: each one flies out of the screen, floats beside the phone, is hit by a bolt from the core and bursts, on a loop of `LIFE` seconds. They must not cover the screen for long. `playGame()` starts and stops the video; it loads when the visitor reaches Skills or this screen. `FILM` is the size of the video in the layout; do not measure the element, it is wrong while the scene is still hidden. The fallback (`flow`, no three.js) is `.handset`, a CSS phone with the same video, and reduced motion shows the poster.

### Education

The art is a real 3D pop-up book (`popup.js`, see "Stories in 3D"); the SVG drawing described here is its fallback and follows the same steps.

Label, one sentence and three `.study` entries (degree, school and years, grade or status; EPCAR has no years or status because the owner has not given them, do not guess) in the text column; every country name in Experience, Volunteering and Education carries its flag on the right (`.flag`, slightly faded, by request); the art is a story, `TALES.study`, built like the two volunteering ones (see "Volunteering" for the engine). The guide opens a large book with one hand and light comes out of it, the Brazil spread pops up (a page printed as a circuit board with a chip and memory modules, a computer, and Rio behind it: bay, Corcovado, Sugarloaf with its cable car, palms), the guide turns the page, the Canada spread pops up (a lawn with maple trees, a small brick level that a mini robot climbs, and the Toronto skyline behind the lake), then a diploma rises from the book, the guide takes it and a graduation cap drops on its head. The bachelor's degree is incomplete, so nothing on the Brazil spread may suggest a graduation.

- `data-b` is the state of the book (`shut`, `lid`, `leaf`, `open`), `data-a` the spread that stands up (0, 1, 2), `data-w` the light (`dim`, `lit`, `gold`). The orange bar of the matching `.study` entry follows `data-a` through `:has()`.
- The SVG drawing is a paper pop-up built in layers from back to front, every piece folding up from its own line on the page (`transform-origin` on `.ed-pop`). Depth comes from a second, darker side on each solid and a soft shadow (`.ed-cast`); there are no loose props around the book and no floating symbols. By request there is no confetti, no country ribbon on the book, no gamepad sign on the wall, and the tree crowns are plain (one tone and one shadow, no circles, no leaf shapes, no falling leaves); do not bring them back.
- Christ the Redeemer and Toronto are drawn to scale, by request, from photos and published sizes. In the SVG the statue is 1.5 units per metre (30 m figure, 28 m between fingertips, 8 m granite pedestal). All of Toronto shares .36 units per metre: CN Tower 553 m with its pod at 333 to 366 m and the SkyPod at 447 m, Rogers Centre left of it as seen from the lake, then Royal Bank Plaza, TD Centre, First Canadian Place, Scotia Plaza, Brookfield Place, Commerce Court, the L Tower and the Royal York; the towers left of the CN Tower are generic condos. The 3D book uses the same metres with its own scales (`STATUE`, `CITY`). Keep the scale when moving a building.
- `.ed-form` is the dark silhouette behind a group of flat shapes (`.ed-soft`), which gives one clean outer line at small sizes; `.ed-fine` and `.ed-line` are the thin details on top.
- `bendLeaf()` draws the turning cover or page of the SVG as a curved sheet from the spine to one point, which `towLeaf()` takes from the hands of the guide on every frame. In `flow`, `turnAlone()` runs the same turn on a clock and `.ed-buddy` does the work.
- The third number of a `trip` is an arc in art units, so the page keeps its height at any size.
- `Guide.cap()` drops or removes the cap, pose `grad` holds the diploma up in one hand (`grip`), `Guide.hold()` sets what the hands hold.

### Volunteering

Two scenes, one experience at a time, by request: `volunteer` (Carandaí disaster relief, 2008) first, then `advisor` (Centennial College committee). Volunteer work never goes on the Education screen. The Air Force article the old site linked for Carandaí no longer opens, so that text links a newspaper report on the storm and says so. No robot bubble here, by request.

Both arts are stories the guide acts in (`.art--tale`, 500 ms per phase). `TALES[view]` in `script.js` holds, per step of the guide, its pose, flight, belly icon, aim and what it holds; `drawHelp()`, `drawAdvise()` and `drawStudy()` only write state (`data-g` the step of the guide, `data-w`, `data-r`, `data-s`, `data-c` and so on) and all positions are CSS. Every `data-g` moves `.perch` and `steerTale()` flies the guide there. Phase 0 is a curtain that resets the story unseen: `playTale()` returns how long it stays shut and `runArt()` waits that long, so every phase is sent once. Sending phase 1 twice restarts the clock of the 3D version and its entrance plays twice. These arts have no pointer tilt and no float: a tilted card would pull the props away from the guide. The markup ships in the final state, as in Collab, and in `flow`, where the guide is hidden, a small robot (`.hp-sub`) carries the props instead.

- `help`: hail breaks two roofs, a truck arrives, two small robots pass crates down a line, a third one patches a roof with a hammer that it holds upright when it cheers, all three in camouflage uniforms (by request), the guide lifts a new roof off the truck (`towRoof()` hangs it from the hands on every frame, with a light swing) and sets it on the house, then the sun rises behind the hills, and the family comes out through the open doors. In 3D the door swings into the house, so nobody walks through it. Arms of every jumping robot follow the height of the jump, without a sudden change of angle. Both by request. A rainbow, a small church on the hill, the flag and the heart on the truck and hearts floating up were removed by request. In 3D the roof ends are closed in the roof colour (no white triangle) and the mouths of the small robots have no outline or shadow, by request. The sun is a plain disc without spikes and the people are toy-brick figures of the same height as before, both by request, in 3D and in the SVG.
- `advise`: by request, the animation of the owner's "Fundamentals first" slide for the committee. The "AI tools" block hangs in the air, wobbles and falls crooked; the guide catches its raised end, strains, lifts it overhead and the block levels; the seven fundamentals rise under it (four, then three); the guide slips out, the block drops on them with dust on both sides and a squash of the stack, a few sparks fly once and the guide lands on top. The result is a centred pyramid. `data-r` is `hang`, `fall`, `held`, `float`, `drop` or `on`; `towBlock()` places the block from the hands of the guide while it is held and from the clock otherwise. `size` in `TALES.advise` is the size of the guide in art units: `Guide.zoom()` shrinks it for this scene so that it fits between the block and the stack. The industry line of an earlier mix, the ropes, the committee desk and the students are gone. In 3D (`pyramid.js`) it is the default; the SVG is the fallback.

### Stories in 3D

By request, the Carandaí story (`diorama.js`), the Education book (`popup.js`), the Centennial College story (`pyramid.js`) and the phone of the side project (`phone.js`) are real 3D while the main robot stays the 2D guide. The SVG drawings stay in the markup as the fallback and keep being driven by `drawHelp()`, `drawAdvise()` and `drawStudy()`, so the two versions are always at the same step.

The SVG version must never flash before the 3D one, by request: while the 3D loads the root has `is-raising`, the art is invisible and `holdBack()` keeps the story from starting; `raiseTale()` builds the set nearest to the current page first and without idle pauses, then the story fades in and starts in 3D. `land()` ends the wait when everything is built, when the 3D cannot load, or after 8 s on one page; only then does the SVG version show. A story that began in SVG changes to 3D only when it starts over. The three.js address stands in `env.js` (`SOURCE`) and in the `modulepreload` of `index.html`; keep them equal.

- `Diorama` owns one transparent canvas that it appends to the active `.art`, which gets the class `is-solid`; the CSS then hides every SVG part except the sky and the light beams of the sun, which `shine()` keeps behind the 3D sun.
- The camera never rotates. It uses an off-axis projection, so the plane `z = 0` always matches the 480 x 300 art units (`wx()`, `wy()`) while the eye moves with the pointer. This is what lets the 2D guide hold the 3D roof: `towRoof()` passes the position of its hands to `Diorama.tow()`, and the ropes of the roof start exactly at the centre of each hand on every frame (`ends`), by request. The ropes never pop in or out, by request: `ROPE` holds the story times at which `poseRopes()` unrolls them from the hands, hooks them on, lets go and winds them back up; the SVG version does the same with a dash offset.
- Every pose is a function of the story time `t` in phases (`phase` plus the time since it started), never of the previous frame. `Diorama.still(t)` draws one moment and is the way to check a step.
- Rigid props are merged with `solid(parts)` into one body and one inverted-hull outline; `shade()` computes smooth normals and the outline directions. The hills are the function `land(x, z)`, used by the ground, the trees and the truck.
- Setup is cut into the steps of `BUILD`, run in idle time after the intro, the story of the current screen first. Each view has its own `ready` flag, and when a set becomes ready during its story, `playTale()` swaps the 3D version in at the next phase and the story goes on; it never restarts.
- The first house of Carandaí has a real opening in its wall (`GATE`) with a dark room behind it, and `poseKin()` walks the people from inside the room through it. The opening is taller than the people: keep it so, their heads were clipped before.
- `SETS` in `diorama.js` lists the sets that live in their own file. Each one has `BUILD`, `start(tools)`, `scene()` and `draw(t, clock, grip)`, borrows the tools of `Diorama` (`TOOLS`) and draws on its canvas; `SHOWN` gives the eye height (`eye(t)`) and the sideways position (`side(t)`) of the camera.
- `Pyramid`: `towBlock()` passes the height and the angle of the block from the hands of the guide through `Diorama.tow()`, and `alone(t)` replaces them when there is no guide (stills, reduced motion). The camera goes down during the lift, so the underside of the block shows, and rises at the end over the finished pyramid. `letter()` writes the labels on canvas textures from the `data-i18n` texts of the SVG and runs again when the language changes. The block has no orange rim or halo, by request, and `bare()` removes the bottom outline of the block and of the upper bricks, which showed as short dark dashes between the rows.
- `Popup` is the set of the Education book. `CUE` lists the story times: cover, movement of the Brazil spread (cable car, sun, boat), page, movement of the Canada spread (mini robot and flag), flap, rise of the diploma and the moment the guide takes it. `script.js` holds the matching steps in `TALES.study`; change them together.
- The book works like paper engineering, by request. `turning()` gives the angle of the cover and of the page from the clock, and the guide follows the paper, not the other way round (see the next point). `trace()` returns the position and slope of a point on a bent page, `hinge()` folds a piece flat into its page, `rising()` ties its angle to the opening between the two pages (with a limit that keeps it from piercing the other page) and adds a short shake, and `panorama()` / `poseFolds()` are V-folds across the gutter. The flap releases the diploma. It has the plain green of the lawn on both sides and no outline while it is shut, by request, so it cannot be seen before the guide lifts it. The orange pull-tabs with an arrow, the cap on the flap and the warm oval on the ground around the book were removed by request; do not bring them back.
- The CN Tower unfolds in two stages because it is taller than the page (`needle()`, `poseHead()`).
- The sea of the Brazil spread ends hidden behind the middle of Corcovado, by request, and nothing blue shows on its other side. The diploma (in the hand, on the page and in the SVG) is a paper roll with a red ribbon and bow and no seal; the guide grips it near one end so that the hand does not cover the bow.
- By request, the guide opens the cover, turns the page and opens the flap with one hand, that hand stays exactly on the edge and the arm never stretches. `Popup.grasp(t)` returns the point on the edge and a weight that eases the grip in and out, `Diorama` projects it to the screen, and `Guide.touch()` keeps the arm in its natural bend (`HOLD`) and moves the whole body so that the hand lands on the point. The flap opens while the mini robot is still climbing, by request. After opening it the guide stays beside the flap (`await`) while the diploma rises, takes it (`fetch`, `fetched`) and only then flies back to the left, also by request.
- By request, the diploma is always drawn in front of the guide: it is on layer 1, which `lift()` in `diorama.js` renders and copies to a second canvas (`.front`) above the 2D robot. The flap closes once the diploma is taken.
- Fallback to the SVG: no three.js, lost WebGL context, a device that stays slow after the quality steps in `pace()`, and `flow` mode.

### Languages

No visible label or sentence, by request; the section carries its name in `aria-label`. The 3D skyline and the robot are the picture on top (`.langs__sky` reserves that height) and the three languages stand on the floor below it: a flag beside the name (Canada for English, France for French, Brazil for Portuguese, by request, inline SVG because Windows has no flag emoji), level and the French certificate, in three columns on desktop and two rows on phones, where Portuguese is left out by request (`.langs__i--home`). Greeting cards with level bars and giant greetings filled up to the level were both tried and rejected; do not bring back bars, meters or greetings.

### Contact

Three floating icons (`.tokens`, email, LinkedIn, Toronto) instead of buttons: no tile, just the icon, orange fill with an ink outline. Float, wobble, shadow and the entrance spin are CSS keyframes, hover or keyboard focus lifts the icon and spins it once, and the pointer tilt reuses `--mx` / `--my` from `state.tilt`. The `.readout` line under them shows the value of the hovered or focused token (the email by default). `--tk` is the token size and is capped by viewport height, like the contact title, so the scene fits short windows.

### Robot guide (`robot.js`)

SVG rig built by `Guide.init()`, positioned with `translate3d` on the fixed `.guide` element. Arms are two-bone IK toward spring-driven hand targets, drawn as one stroke with a rounded elbow and no visible joints, by request; `POSES` holds the named poses (idle, wave, cheer, grad, point, carry, bring, lift, gaze, hoist, strain, type, think, note, turn; `reach` in a pose lengthens the arms, which `hoist` and `strain` need to hold a load over the head). `note` (About me) holds a pad and a pencil and loops every `PAGE.beat` seconds: the gaze sweeps two lines of the real title and paragraph (`textSpot()` in `script.js` passes their box), then drops to the pad while one line is written. The robot faces the visitor, so the pad shows its back cover and the writing is never visible: pencil and writing hand are drawn behind the pad, only their tops showing over the coil, and strokes run right to left on screen. `notes()` is the clock and reduced motion freezes it while reading. `REACH` is the full arm length (`ARM * 2`): idle, wave, cheer and point place the hand at or past it so the arm is drawn straight, while the other poses bend the elbow on purpose. The belly is a 6x4 dot-matrix display (`.rig__screen`, `.rig__bit`) driven every frame by `display()`: a boot sweep after landing, a binary counter waterfall at rest, an equalizer while the bubble is open, a scanner column in flight and the fixed `STILL` pattern under reduced motion. `moveGuide()` flies it to the scene's `.perch` (or the active journey station), and applies `data-pose`. In French the guide wears a dark wool beret instead of its antenna and a mustache, both by request. The beret must read as felt: matte shading, short fibres (`WOOL`), folds, a ribbed band (`RIBS`), no glossy highlight (it looked like rubber). A monocle was tried and removed by request. The beret drops on when the language changes, is pressed flat under a load held over the head and gives way to the graduation cap. The only bubble left is the short greeting after a language change (`say.lang`): `say()` types it, one `<span>` per character every 28 ms with an orange caret, and reduced motion shows it whole. `say()` prefers the left side, then right, then a narrowed bubble on the roomier side, then above; it stays inside the art column so it never covers the text column. The beret is pressed only by real contact, by request: `towBlock()` gives the underside of the "AI tools" block to `Guide.roof()` on every frame, `crush()` measures the room left above the head, and the wool springs back in about 0.1 s after the release. The length of the arms has no part in it.

### 3D world (`env.js`)

Full-viewport canvas behind the content. Toon-shaded landmarks with inverted-hull outlines on a real ground; the camera travels `STEP` units per beat. `station()` repeats the framing of each beat in `HOLDS` once, so the eighth work scene and the two volunteer scenes did not change the framing of the beats after them; adding or removing a beat means shifting the later rows of `PLACES` by `STEP` (Rio and second Toronto before the journey, second Toronto alone after it) and checking `HOLDS`. There are no floating props: the drifting gears, cards, phones and dominoes were removed on purpose and must not come back. Landmarks stand on the floor beside the path: `scenery()` builds each set as a few merged geometries and `PLACES` lists where they go (Toronto at the start and again at the end: CN Tower, skyline, dome, islands; Rio around the journey beats: Corcovado with the statue, Sugarloaf with its cable car, beach). The CN Tower is modelled in metres from its real heights and scaled by `m` (553.3 m to 15 units): three tapering legs around a hexagonal core, the main pod with its radome ring and window bands, the SkyPod and the stepped antenna, with glazing and antenna bands as separate pieces in the `glass` tone. Christ the Redeemer is modelled the same way (30 m figure on its 8 m pedestal, 28 m between fingertips: pleated tunic, mantle, sleeve drapery, hanging panel, sash, head and hands) and scaled by .09; the Corcovado set is mirrored by `PLACES`, so the hanging panel is built on the side that ends up on the viewer's right. The stadium beside the tower is the Rogers Centre with its roof closed, `stadium()`, in the same metres: a spherical roof cap (100 m base radius, 85 m apex, seams along the slope), two arched panels over it with a stepped lip, a 103 m drum with window bays, louvres, sign bars and a skirt, and straight rail walls on both sides. Its hotel side is not modelled because no camera sees it. The boat in the harbour is the cruise ship Northern Spirit I, `cruiser()`, in metres (38.7 m long, 9.2 m beam, three decks, bridge, funnel, windows and life rafts from its side drawing and photos; its mast and stern pole were removed by request) and scaled by .056, larger than the city scale so it can be read; it circles the inner harbour. Sets fade with a long fog range so they read as a horizon first, and building windows are drawn by the shader (`uKind` 4) from the `face` attribute that `office()` writes (position on the wall and wall size), so whole windows always fit inside a wall with a margin. A piece can set `edge` to thin its outline. On narrow viewports sets move in and shrink with `s.ax`. A centre mask and near fade keep the sets from sitting behind text. Frame time is watched: quality drops in steps and the world switches itself off on devices that cannot keep up. `html.has-env` marks it active.

The beach umbrellas are built in metres too (`SHADE`: 2.15 m tall, 1.96 m wide, the same `METRE` as the cars): eight curved panels with a scalloped valance, ribs and a tilted upper pole, by request.

Sugarloaf and Urca are one height function in metres (`LOAF`, `URCA`, `RIO` is the scale) with the two cable car lines hung between the real stations; the cabins are about three times too large so they can be seen, and they must clear the rock. The forest is in the proportions of the real one, by request, measured on photos from the open sea (the side the camera sees) and from Botafogo: `FOOT` is the height of the forest skirt of Sugarloaf per compass bearing (60 to 70 m on the sea side, bare rock to the east, up to 200 m towards Urca), `CAP` the lower edge of its green summit, `wooded()` adds the streaks on the south ridge; Urca is all forest except the bare wall between `SILL` and `WALL` on its south-west side; `SADDLE` is the forested ridge between the two and `spur` the green shoulder at the foot of Sugarloaf, part of the same surface so it has no edge of its own. `slope()` builds every one of these surfaces. The forest has no outline and dissolves into the rock over about 45 m, leaf by leaf, by request: `woods()` writes how grown it is into `face`, and the shader (`uKind` 6, and `uKind` 5 for the slope of Corcovado) breaks that edge up with the tree crowns of `crowns()`, one small tiling texture. `melt` on a piece fades its foot into the ground.

Nothing beyond the fog is drawn or computed, by request: `Sky.FOG` is the one limit for the camera, the fog, the sets, the stretches of road furniture (`CHUNK`) and the vehicles. Planes also stop while a 3D story is on (`Sky.told()`).

Removed by request, do not bring back: floor dots, wave outlines, sailboats, backdrop symbols, light trails on the roads, long or dashed trails behind planes, the antennas of First Canadian Place, large floor tiles.

### Day to night (`sky.js`)

By request the first page is morning and the last page is night, and every page in between moves the clock. The hour is the position of the beat in the tour, 0 to 1 (`travel()` in `script.js`), and `Env` moves it together with the camera, so a jump from Contact to the start runs the whole day backwards.

- `HOURS` has one row per beat: colour at the horizon (`low`), at the top, the glow above the horizon (`belt`, `glow`), `tint` (multiplies every colour of the world), `lamp` (0 to 1, the lights), `star`. With another number of beats the rows are spread over the tour.
- Sun and moon follow one arc each across the screen, left to right, by request smooth and in step with the tour: `SUN` and `MOON` hold the beat they rise at, the length of the arc in beats and its flatness, `orbit()` places them, and the sun grows and turns orange on its way down. The glow above the horizon follows the sun (`uSide`).
- `AIR` is the shader text shared by `env.js`, `traffic.js` and `harbour.js`. `air()` is the sky colour behind a pixel; everything that fades (distance, text area) fades to `air()` and never to a fixed colour. `hush()` is the text area.
- Lights: building windows switch on one by one, `shine` on a piece of `scenery()` lights it (`keep` 1 keeps its shading, for floodlit things such as Christ the Redeemer and the CN Tower), the `glow` value of a vehicle part lights head and tail lamps, bus and jet windows, and `Sky.lamps()` adds the halos, headlight beams, pools of light under street lamps, aircraft lights and mast lights. Every vehicle has one beam per headlight, starting at the lamp and sloping to the road, by request. `Sky.shade()` darkens the shadows under the 3D stories at night. Propeller planes fly by day only, by request; at night only the jet flies.
- Street lamps are tied to the avenue by distance (`post.d`), so they stay on the sidewalk at every screen width, and trees and the raised road keep clear of them. The halo is drawn in front of the lamp housing on purpose: behind it, the housing cut the light in two.
- Page colours: `Sky.dress()` sets `data-sky` on `<html>` (`day`, `dusk`, `night`). Text that sits on the sky uses `--text`, `--text-2`, `--text-3`, `--accent`, `--accent-2`, `--hair`; the robot's arms use `--limb` and `--stalk`. Anything on its own white surface keeps `--ink`. Text contrast is at least 4.5 to 1 on every page (3 to 1 for large text); measure again after changing a row of `HOURS`.
- Flow mode (small landscape windows) and print have no sky and keep the paper theme.

### Ground, roads and traffic (`traffic.js`)

- `ground()` is one plane whose shader picks the surface from the position: plain concrete in Toronto, limestone paving in Rio with sand only around the two seas (`WATER` in `env.js`; the sand thins out over the paving with no kerb line, by request), and a soft blend between the two cities. Both cities have lawns and parks, by request: `green(x, z)` decides where, `parks()` bakes it into a texture for the shader, and trees on grass get no paving square. Trees, palms, the islands and the foot of the mountains are green (`leaf`, `lawn`, `forest`, `frond`, `blade` in `env.js`). The edge of a lawn is soft, by request. Posts, piers and vehicles have a contact shadow (`shade`), so nothing looks afloat. Trees and palms cast real shadows, by request: `Sky.cast()` renders them from the light into one depth texture per frame (`Sky.caster()` is the material, layer `Sky.LAYER`, `cast` on a piece of `scenery()`), and `shaded()` in `AIR` darkens the ground, the roads, the vehicles and the mountains under them, so a shadow follows the surface it falls on. `uCast` holds direction and strength: the sun by day, the moon at night.
- `AVENUE` (on the ground, two lanes each way) and `EXPRESS` (on piers) are lists of points smoothed by a cubic B-spline (`trace()`). Keep the bends wide: tight ones distort the lanes. No building may reach into a road: the `blocks` of the skyline keep clear of both roads from phone to desktop width, and `blocked()` hides a tree whose trunk or crown would touch one.
- `strips()` lists the bands of a road. The sidewalk has expansion joints everywhere. Only where it runs beside the sand, and only on the beach side, it gets 2.3 times wider and `calcada()` in the shader draws the Copacabana mosaic, by request (along the whole road it made the scene too busy): every edge is a chain of half circles of radius R, one wave is 4R long, black and white bands are both R thick, and small irregular stones show up close. `promenade()` finds that stretch from the distance to the two seas, doubles its length (by request) and fades it in and out.
- `garage()` builds the vehicles in metres (`METRE` is the scale) from the usual size of each class: sedan, taxi, small car, van, bus, truck. `wheels()` gives each one a tyre, a rim with spokes (steel for bus and truck), a hub and a wheel arch. Traffic is thin on purpose.
- `fly()` shows one plane at a time, by request: a jet far away, or a propeller plane with a turning propeller near a skyline or a mountain. Trails are short and soft.

### Lake Ontario and the Toronto Islands (`harbour.js`)

Outlines in kilometres from the CN Tower, scaled by `KM`: the main island from Hanlan's Point to Ward's Island, five smaller islands in the lagoons, the city shore with its slips, woods, cottages at Ward's Island, the lighthouse and the island airport with one plain strip. The scale is smaller than the scale of the towers. `wet(x, z)` tells `traffic.js` where not to plant. No pier and no crossed runways: both were removed by request (they read as a plank and an X).

### i18n

Markup carries English inline (visible before JS and on JS failure). `data-i18n="key"` nodes get `innerHTML` from `setTranslations(lang)`; `data-i18n-attr="attr:key"` sets attributes. Consequences:

- Inline English and the `en` value must be kept in sync by hand.
- `en` and `fr` must have identical key sets; a missing key silently keeps the previous language's text.
- Keys are slug based (`work.sdk.title`, `say.hello`); only `journey.N.*`, `edu.N.*` and `vol.N.*` are positional.
- French strings use a non-breaking space before `! ? : ; %`.
- SVG labels have fixed room: check both languages after changing one (French runs ~25% longer).

Language resolution: `localStorage.lang` → `navigator.language` starting with `fr` → `en`.

### Styling

The site has one look and ignores the dark mode of the browser, by request: `color-scheme: light only` on `:root` and in the `<meta>` tag. Plain `light` is not enough, Safari's Adaptive Dark Mode would still recolour the page and turn the robot black.

Paper theme for cards and flow mode: cream `--paper`, ink `--ink`, orange `--orange` as the single accent, green for success states. The Collab room adds a blue for the question bubble and a red for the robot that is out of quota, as in the deck it comes from. Display font Oswald (`--font-d`), text font Montserrat (`--font-t`). `--bot` is the robot size and drives the robot band above each art panel, the perch offsets and the bubble offsets, so scale it rather than individual offsets.

Desktop has its own short-height tiers (`min-width: 861px`): ≤ 800 px tightens the contact scene, ≤ 700 px shrinks the robot, ≤ 600 px caps the art panel so the robot clears the EN/FR switch and hides the contact restart button.

Phone layout is tiered by viewport height inside `max-width: 860px`: ≤ 724 px hides the journey bullets of the first two steps (the early years keep their descriptions on every phone, by request) and the sentences of Skills and Education, and tightens the Education entries; ≤ 660 px shrinks the robot and tightens the early years list; < 600 px switches to `flow`.

## Content order

Hello → Snapshot → Work (hidden: SDK & stability, release automation, self-testing apps, Cockpit, Collab, roadmap & mentoring, playtest, surveys) → Journey (2022, 2015, early years) → Toolbox → Side project (Zorvaken) → Education → Volunteering (Carandaí, Centennial College) → Languages → Contact. The scene ids keep their working names, but the labels visitors read are plain ones: `snapshot` is labelled "About me", `journey` "Experience", `toolbox` "Skills". One idea per screen: a label, a title and one or two sentences. The owner removed the chip rows from the work screens and the side project, the titles from Skills and Education (label and one sentence, plus the two degree entries on Education) and every label and sentence from Languages; do not add them back. Keep ledes under ~35 words and bullets to 12-20 words.

## Content rules

- Gazeus metrics are published as relative claims only (for example "~40% from its peak"); no absolute ANR rates, user counts or team commit shares.
- No colleague names, internal ticket codes or internal service names; internal names are translated into generic terms ("unified Kotlin SDK"). "Cockpit" and "Collab" are kept as the public names of those two tools.
- Every text a visitor reads states a fact or gives an instruction. No teasers, metaphors or self-referential lines: "Fifteen years, four numbers", "Pick a drawer" and "Where it all started" were removed for that reason. This covers kickers, titles and ledes.
- Only state facts already on the site or given by the owner; do not invent claims to fill a line.
- Say "app" / "apps" (French "appli" / "applis") and "users" / "utilisateurs", not "game" or "player". Exceptions: official names (Gazeus Games, Oktagon Games, Play Games Services, the Game Programming diploma), "game engine", "gameplay", "card game" for Buraco and, by request, the two Oktagon Games titles.
- Location is "Toronto, ON" only. No postal code in the text or in the map links.
- No code comments anywhere in the repo.

## Verifying changes

There are no tests. `handoff/` holds the harness; it is kept on the owner's computer, outside git: `node handoff/keys.mjs .` checks the translation key sets and the inline English, `node handoff/shoot.mjs` takes screenshots and reports console errors (usage in `handoff/HANDOFF.md`). Check every beat at a desktop size (1440×900, 1280×720) and a phone size (390×664, 360×600) in both languages, plus a short viewport for `flow` and `prefers-reduced-motion`. Deep links (`#sdk`, `#journey-2`) jump straight to a beat.

## Known dangling pieces

- No resume PDF link.
- No favicon: the icon link is a transparent 1x1 GIF data URI. It must stay a valid image: with an empty `data:,` or no link at all, Chromium keeps showing the icon it cached for the page. The top bar brand is text only.
- `assets/*-banner.jpg` and `assets/buraco-video.mp4` are unused.
- Work in progress and open questions for the owner live in `handoff/HANDOFF.md` (local, outside git); read it at the start of a session when it exists.
