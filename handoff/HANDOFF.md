# Handoff: continue the portfolio redesign

You are picking up a redesign that was built in a local Claude Code session on the owner's Windows computer. That computer is now off. The owner is on a phone, talks to you there, and looks at the result through a private preview artifact. Nothing from the earlier conversation is available to you except this file and `CLAUDE.md`.

## Start here

1. Work on branch `redesign`. It holds the complete redesigned site. `master` is the old site and may be what is served publicly: never push or merge to `master` unless the owner asks.
2. Read `CLAUDE.md` in full. It is current and describes the architecture, the content rules and what to check after a change.
3. Then wait for the owner's request. There is no pending task: everything asked so far is built and checked.

The `handoff/` folder (this file and two scripts) is temporary. Delete it before the branch is merged.

## The owner's rules

These lived in settings on the old computer, so they are repeated here. They hold for every reply and every change.

- No comments in code, anywhere: no explanatory, doc or "why" comments.
- A commit message is one Conventional Commits subject line. No body, no trailers, no `Co-Authored-By`, no session link.
- Commit and push only when the owner asks. Work in a cloud session is lost if it is never pushed, so say that once at the start and ask whether you may push to `redesign` after each checked change.
- Always reply in English, even when the owner writes in another language.
- On build and design requests, do not run question rounds. Make the calls yourself, state each one in a line, and build. Still confirm commits, pushes and anything destructive.
- Keep replies terse: short sentences or fragments, no preamble, no filler. Code, commit messages and warnings are written normally.
- Report honestly. Say what you checked and what you could not check.
- The content rules in `CLAUDE.md` are strict: relative claims only for the employer's metrics, no colleague names, no internal ticket codes or service names. "Cockpit" and "Collab" are the only tool names kept.

## State of the work

The site is a guided tour: 15 scenes, 17 beats, 8 chapters, English and French, a 2D robot guide and a three.js world behind the content. All of it is on this branch and matches the preview artifact byte for byte at handoff time.

Changed in the last session, so the most likely to get feedback:

- Favicon: the icon link is a transparent 1x1 GIF. It has to stay a valid image, otherwise Chromium keeps the icon it cached.
- Robot bubble: the line is typed one character every 28 ms with an orange caret.
- Hello bubble text: "Hi! Tap me to fly on." / "Salut ! Touchez-moi pour avancer."
- Hero headline: "Mobile & Platform Engineering" / "Ingénierie Mobile & Plateforme".
- Contact: three icons only (email, LinkedIn, Toronto), orange fill with an ink outline, no tiles.
- Navigation: `go()` is never locked. Quick presses move at once and add `rush` to `<html>`; a held key repeats at most every 170 ms.
- Collab art: the room with four robots (Android, iOS, Unity, QA), a task split in three, a question and an answer, a handoff when one robot runs out of quota, a delivery tray, a Jira board and a log. It was ported from an internal slide deck that is not available to you; treat the room as finished source.
- Journey map: line drawings of Rio (Corcovado with Christ the Redeemer as a solid silhouette, Sugarloaf with its cable car, palm, waves) and Montréal (the façade of Notre-Dame Basilica, traced from a photo). The owner asked for the basilica to look exactly like the real one.
- 3D world: Toronto at the start and again at Contact (CN Tower, skyline with shader windows, dome, islands, harbour), Rio around the Journey beats (Corcovado, Sugarloaf, beach, bay). The owner wants the landmarks true to the real ones: the CN Tower and Christ the Redeemer are built to scale from their real dimensions, building windows must stay inside the walls, and the Toronto Islands have no tower and no pines.

Two offers were made to the owner and not answered yet:

- Headline alternative "Mobile Platform Engineering" (no "&"), because "Platform" alone can read as cloud infrastructure, and the current headline no longer contains "Android".
- Contact icons in brand colours instead of the single orange.

## Known and left alone

Do not "fix" these unless asked. Mention them if they become relevant.

- Mouse wheel and trackpad move one beat per gesture, on purpose, so scroll inertia does not skip beats.
- The 3D camera tween restarts on every rapid step.
- Montréal is on the journey map only, not in the 3D world.
- The Cockpit scene still has its older illustrated art.
- On phones the text inside the Collab room is very small.
- On desktop windows about 650 px tall or less, the hello scene overlaps the route pill.
- A `.dd--spark` doodle remains in the SVG backdrop.
- Never checked on real hardware: 3D frame rate on a real phone, fast navigation on a real trackpad or touch screen.
- No resume PDF link.

## Things that bit before

- French strings contain U+00A0 before `! ? : ; %`. A plain text replace on such a string fails to match; write the non-breaking space explicitly (` `).
- `en` and `fr` must keep identical key sets (166 each today), and the inline English in `index.html` must equal the `en` value.
- Class names `.sw`, `.ty` and `.st` are taken. The Collab room uses the `rm-` and `rbt` prefixes.
- SVG labels have fixed room and French runs about 25% longer: look at both languages after touching one.
- On the journey map, keep drawings out of the zones above each station, where the robot hovers.
- In the 3D world Corcovado sits on the right so the statue stays clear of the text column. Sets are placed by `PLACES` in `env.js`; props are not spawned inside a set.
- Contact must clear the route pill on short windows. Measured gaps at handoff: 1280×560 24 px, 1366×650 12 px, 1440×900 45 px, 360×600 30 px in English and 18 px in French. Measure again if the contact scene changes.

## Checking a change

There are no tests. The two scripts in this folder are the harness used so far; they need only Node 22 or newer and a Chromium-based browser.

Serve the folder, because three.js is loaded with a dynamic `import()`:

```bash
python3 -m http.server 8137 >/dev/null 2>&1 &
```

Translation keys and inline English:

```bash
node handoff/keys.mjs .
```

Expected: `en 166 fr 166`, empty `onlyEn`, `onlyFr` and `missing`, `inlineMismatch 0`. `page.title` is listed as unused and that is fine.

Screenshots and page checks:

```bash
BROWSER=/usr/bin/chromium BROWSER_FLAGS="--no-sandbox" \
node handoff/shoot.mjs /tmp/shots "http://localhost:8137/#collab" 1280x720 \
  w2500 "e:(document.querySelector('[data-lang=en]').click(), 1)" w900 s:collab-en \
  k:ArrowRight w900 s:sdk-en
```

- Arguments: output folder, URL, viewport, then steps.
- Viewport: `WxH`, optional `@dpr`, optional trailing `m` for phone emulation with touch (`390x664@2m`).
- Steps: `wN` waits N ms, `s:name` saves `name.png`, `k:Key` presses a key, `e:expression` evaluates in the page and prints `EVAL …`.
- `RM=1` in the environment emulates reduced motion.
- The last line is `NO_CONSOLE_ERRORS` or the errors and warnings seen. Lines saying `GL Driver Message … GPU stall due to ReadPixels` come from screenshotting the WebGL canvas and are noise.
- `BROWSER` is the browser binary; without it the script looks for Edge at its Windows path. `BROWSER_FLAGS` are extra flags, space separated.
- The page picks French when the browser language is French, so click `[data-lang=en]` or `[data-lang=fr]` before judging text.
- To look at the 3D world alone: `e:(document.querySelector('main').style.opacity=.08, 1)`.
- `html.has-env` tells whether the 3D world is running: `e:document.documentElement.classList.contains('has-env')`.

Sizes to cover are listed in `CLAUDE.md` under "Verifying changes". Also run `node --check` on `script.js`, `env.js`, `robot.js` and `translations.js`.

If this environment cannot reach jsDelivr or Google Fonts, the page falls back to the SVG backdrop and system fonts. In that case say plainly that the 3D world and the real fonts could not be checked; do not report them as checked.

## The preview artifact

The owner looks at the site on the phone through a private artifact:

- URL: https://claude.ai/artifact/6YZFzucDJULK1gLwxeZWLg
- Slug: `2ce5a157-084b-4eb6-89d3-73d742e9df39`
- Title: "Carlos Gama Portfolio", visible to the owner only. Keep it that way.
- Version at handoff: `1796326619-b99d`
- Files served: `index.html`, `styles.css`, `script.js`, `translations.js`, `env.js`, `robot.js`, `assets/profile.jpg`

If you have artifact tools, republish after every checked change: list the artifact's files first to get the live version, send only the files that changed, patch mode, with that version as the base. A warning that the server wrapped `index.html` in a base document is expected. Do not publish `CLAUDE.md` or this folder to the artifact.

If you have no artifact tools, tell the owner at once that the preview cannot be updated from this session and show screenshots instead. Do not create another preview somewhere public without asking.
