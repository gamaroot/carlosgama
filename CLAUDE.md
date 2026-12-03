# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Personal portfolio site for Carlos Gama, built as a guided tour: one idea per screen, a 2D robot guide that flies between screens, and a 3D world behind the content. Static, no build step, no package manager, no tests. English and French.

## Commands

No toolchain. Serve the folder (three.js is loaded with a dynamic `import()`, which `file://` blocks):

```bash
python -m http.server 8000   # then http://localhost:8000
```

Google Fonts (Oswald, Montserrat) and three.js r160 (jsDelivr) load from the network. Without three.js the page falls back to the SVG doodle backdrop; without fonts it falls back to system fonts.

## Files

- `index.html`: all markup, the inline SVG icon sprite (`#i-*`), every scene and its art
- `styles.css`: `:root` tokens, base, top bar, route pill, scene content, art, guide, then `.stage` rules, `.flow` rules, `@media (max-width: 860px)`, the tight-height phone tiers, reduced motion, print
- `translations.js`: the `TRANSLATIONS` object, `en` and `fr` maps
- `env.js`: `Env`, the three.js world behind the page
- `robot.js`: `Guide`, the SVG robot rig and its animation
- `script.js`: page behaviour; each feature is an `initX()` function wired up in the `DOMContentLoaded` handler at the bottom
- `assets/`: `profile.jpg`; the `*-banner.jpg` files and `buraco-video.mp4` are unused

Script order matters: `translations.js`, `env.js`, `robot.js`, `script.js` (plain scripts sharing globals).

## Architecture

### Modes

The class on `<html>` picks the layout, set by an inline script in `<head>` and kept in sync by `initResize()`:

- `stage`: fixed viewport, one beat visible at a time. The default.
- `flow`: every scene stacked in a normal scrolling page. Used when the viewport is shorter than 540 px, narrower than 300 px, or a phone-width viewport (≤ 860 px) shorter than 600 px. Also the fallback when `window.__ready` is not set 4 s after load.
- neither class: no-JS and print styles.

The two thresholds live in both `index.html` and `initResize()`; change them together.

### Scenes and beats

Each `<section class="scene">` has `id`, `data-chapter`, `data-pose` and, when the robot should speak, `data-say` (`contact` has none, so no bubble there). `initBeats()` flattens them into `state.beats`; a scene with `data-steps="N"` (only `journey`) contributes one beat per `.step`. Today: 15 scenes, 17 beats, 8 chapters (hello, snapshot, work ×7, journey ×3, toolbox, project, education ×2, contact).

`go(index)` is the only navigation entry point (keys, wheel, swipe, route pill, hash) and is never locked: every call swaps at once, so a visitor can move as fast as they press. A second call within 600 ms adds `rush` to `<html>`, which shortens the scene transitions and staggers; a held key repeats at most every 170 ms. It swaps scenes with `swapScene()` (CSS vars `--tx/--ty/--tz/--rx/--ry` under a perspective: chapter change moves vertically, same chapter swings horizontally), updates the route pill, writes the hash (`#sceneId` or `#journey-2`), moves the robot and the 3D camera. `[data-in]` children stagger in with `--i`.

Adding a scene: add the `<section>` in order, its `data-say` key in both languages (optional), a `.perch` element where the robot should hover, and a chapter button in the route pill if it starts a new chapter.

### Art phases

`.art[data-phases][data-ms]` runs a declarative timeline: `runArt()` advances `--p` and toggles `.on` on children with `data-at="n"` (p ≥ n), `data-until="n"` (p < n), both together (a range) or `data-on="a b"` (p in list). All art is inline SVG in a `0 0 480 300` viewBox plus a few CSS 3D cubes. An art with `data-view="name"` is also updated on every phase by `ART_VIEWS[name](art, phase)`: the Collab art is the room from Progress Review #41 (four robots on a bench, a task split into three chips, a handoff when one robot runs out of quota, a delivery tray, a Jira board and a log). `drawRoom()` only writes `data-s` on the robots (`.rbt`), chips (`.rm-chip`) and board cards (`.rm-card`); every position, pose and status label is CSS keyed on that state, and all labels are `data-i18n` (`art.cl.*`). The markup ships in the final state (classes `on`, `data-s`) so no-JS and reduced motion show the finished room. The journey map carries line drawings of Rio (Corcovado with Christ the Redeemer as a solid silhouette on its pedestal, Sugarloaf, palm) and Montréal (the façade of Notre-Dame Basilica, traced from a photo: twin towers with pinnacles and battlements, three portal arches, three statue niches, cross) in `.lm`; the basilica sits in `.nd`, which uses finer strokes than the rest; keep them out of the zones above each station, where the robot hovers. SVG label pills with class `.sat` are resized to their text by `fitPills()` after every language change; `data-pin="end"` keeps the right edge fixed.

### Toolbox

One drawer at a time: `.tabs` is an icon-only dock (labels live in `aria-label` / `title`), the active drawer shows its name (`.tabpanel__h`) and its chips. The dark thumb behind the active icon is `.tabs::before`, placed by `placeTab()` through `--tx` / `--tw` (re-run on resize). Auto-advance has no timer: the progress line under the drawer name is the `drawer` CSS animation and its `animationend` selects the next drawer. It pauses on hover, stops for good once the visitor picks a drawer (`.toolbox.is-manual`) and never runs under reduced motion. All panels share one grid cell, so the card keeps the height of the tallest drawer.

### Contact

Three floating icons (`.tokens`, email, LinkedIn, Toronto) instead of buttons: no tile, just the icon, orange fill with an ink outline. Float, wobble, shadow and the entrance spin are CSS keyframes, hover or keyboard focus lifts the icon and spins it once, and the pointer tilt reuses `--mx` / `--my` from `state.tilt`. The `.readout` line under them shows the value of the hovered or focused token (the email by default). `--tk` is the token size and is capped by viewport height, like the contact title, so the scene clears the route pill on short windows.

### Robot guide (`robot.js`)

SVG rig built by `Guide.init()`, positioned with `translate3d` on the fixed `.guide` element. Arms are two-bone IK toward spring-driven hand targets; `POSES` holds the named poses (idle, wave, cheer, point, carry, lift, type, think). `REACH` is the full arm length (`ARM * 2`): idle, wave, cheer and point place the hand at or past it so the arm is drawn straight, while the other poses bend the elbow on purpose. The belly is a 6x4 dot-matrix display (`.rig__screen`, `.rig__bit`) driven every frame by `display()`: a boot sweep after landing, a binary counter waterfall at rest, an equalizer while the bubble is open, a scanner column in flight and the fixed `STILL` pattern under reduced motion. `moveGuide()` flies it to the scene's `.perch` (or the active journey station), applies `data-pose`, then `say()` shows the bubble. The line is typed: `say()` writes one `<span>` per character (so the bubble has its final size from the start) and reveals them every 28 ms with an orange caret; the same line is not retyped on resize and reduced motion shows it whole. `say()` prefers the left side, then right, then a narrowed bubble on the roomier side, then above; it stays inside the art column so it never covers the text column.

### 3D world (`env.js`)

Transparent full-viewport canvas behind the content. Toon-shaded extruded props with inverted-hull outlines and a dotted floor; the camera travels `STEP` units per beat. Landmarks stand on the floor beside the path: `scenery()` builds each set as a few merged geometries and `PLACES` lists where they go (Toronto at the start and again at the end: CN Tower, skyline, dome, islands, harbour; Rio around the journey beats: Corcovado with the statue, Sugarloaf with its cable car, beach, bay). The CN Tower is modelled in metres from its real heights and scaled by `m` (553.3 m to 15 units): three tapering legs around a hexagonal core, the main pod with its radome ring and window bands, the SkyPod and the stepped antenna, with glazing and antenna bands as separate pieces in the `glass` tone. Christ the Redeemer is modelled the same way (30 m figure on its 8 m pedestal, 28 m between fingertips: pleated tunic, mantle, sleeve drapery, hanging panel, sash, head and hands) and scaled by .09; the Corcovado set is mirrored by `PLACES`, so the hanging panel is built on the side that ends up on the viewer's right. The Toronto Islands are flat: sand rims, leafy trees, the island airport runways, a footbridge and a pier, and deliberately no tower and no conifers. Sets use a longer fog range than the props so they read as a horizon first, props are not spawned inside a set, and building windows are drawn by the shader (`uKind` 4) from the `face` attribute that `office()` writes (position on the wall and wall size), so whole windows always fit inside a wall with a margin. A piece can set `edge` to thin its outline. On narrow viewports sets move in and shrink with `s.ax`. A centre mask and near fade keep props from sitting behind text. Frame time is watched: quality drops in steps and the world switches itself off (back to the SVG backdrop) on devices that cannot keep up. `html.has-env` marks it active.

### i18n

Markup carries English inline (visible before JS and on JS failure). `data-i18n="key"` nodes get `innerHTML` from `setTranslations(lang)`; `data-i18n-attr="attr:key"` sets attributes. Consequences:

- Inline English and the `en` value must be kept in sync by hand.
- `en` and `fr` must have identical key sets; a missing key silently keeps the previous language's text.
- Keys are slug based (`work.sdk.title`, `say.hello`); only `journey.N.*`, `edu.N.*` and `vol.N.*` are positional.
- French strings use a non-breaking space before `! ? : ; %`.
- SVG labels have fixed room: check both languages after changing one (French runs ~25% longer).

Language resolution: `localStorage.lang` → `navigator.language` starting with `fr` → `en`.

### Styling

Paper theme only: cream `--paper`, ink `--ink`, orange `--orange` as the single accent, green for success states. The Collab room adds a blue for the question bubble and a red for the robot that is out of quota, as in the deck it comes from. Display font Oswald (`--font-d`), text font Montserrat (`--font-t`). `--bot` is the robot size and drives the robot band above each art panel, the perch offsets and the bubble offsets, so scale it rather than individual offsets.

Desktop has its own short-height tiers (`min-width: 861px`): ≤ 800 px tightens the contact scene, ≤ 700 px shrinks the robot, ≤ 600 px hides the contact restart button.

Phone layout is tiered by viewport height inside `max-width: 860px`: chips cap at two rows; ≤ 724 px hides journey bullets and the toolbox lede; ≤ 660 px shrinks the robot and compacts the education cards and the toolbox; ≤ 640 px hides chips and the hint; < 600 px switches to `flow`.

## Content order

Hello → Snapshot → Work (release automation, self-testing games, playtest, surveys, Cockpit, Collab, SDK & stability) → Journey (2022, 2015, early years) → Toolbox → Side project (Zorvaken) → Education → Languages → Contact. The site targets Senior/Staff Android and platform roles. One idea per screen: a title, one or two sentences, up to three chips. Keep ledes under ~35 words and bullets to 12-20 words.

## Content rules

- Gazeus metrics are published as relative claims only (for example "~40% from its peak"); no absolute ANR rates, user counts or team commit shares.
- No colleague names, internal ticket codes or internal service names; internal names are translated into generic terms ("unified Kotlin SDK"). "Cockpit" and "Collab" are kept as the public names of those two tools.
- No code comments anywhere in the repo.

## Verifying changes

There are no tests. Check every beat at a desktop size (1440×900, 1280×720) and a phone size (390×664, 360×600) in both languages, plus a short viewport for `flow` and `prefers-reduced-motion`. Deep links (`#sdk`, `#journey-2`) jump straight to a beat.

## Known dangling pieces

- No resume PDF link.
- No favicon: the icon link is a transparent 1x1 GIF data URI. It must stay a valid image: with an empty `data:,` or no link at all, Chromium keeps showing the icon it cached for the page. The top bar brand is text only.
- `assets/*-banner.jpg` and `assets/buraco-video.mp4` are unused.
