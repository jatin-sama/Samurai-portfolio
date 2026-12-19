# JAMTIN portfolio

Cinematic WebGL portfolio (Three.js + GSAP from CDN). Plain HTML/CSS/JS, no framework, no dependencies.

## Structure
    src/
      index.html        page template (markers like <!--@js js/05-scene-main.js--> mark where files are placed)
      css/              stylesheets, numbered in load order
      js/               scripts, numbered in load order (order matters: models and audio load before scenes)
      data/*.b64        embedded 3D models, textures (gzip/base64), read at runtime via their element ids
      public/           copied as-is to the site root (favicon, og-image, robots, sitemap, 404)
    scripts/
      build.mjs         assembles dist/ as one self-contained index.html (the original loading behaviour); --split is an opt-in experiment
      verify.mjs        proves the source still rebuilds the original single-file site byte for byte
      dev.mjs           build + local server on :3000
    tests/baseline.sha256   hash of the original v24 single file
    vercel.json         build, headers, caching

## Commands
    npm run dev           build and serve at http://localhost:3000 (visit /__rebuild after edits)
    npm run build         production build -> dist/ (lean: small index.html + src/data payloads as cached files in assets/data/, CDN libraries)
    npm run build:inline  the old single 26 MB index.html -> dist-single/ (what `verify` checks)
    npm run build:split   experimental build -> dist-split/ (external hashed files, self-hosted libraries)
    npm run verify        check the source still equals the baseline

`verify` will fail after you intentionally edit anything under src/. That is expected: run
`npm run verify` and copy the hash it prints for dist-verify/index.html into tests/baseline.sha256 (the analytics tag is not part of that hash).

## Deploy (Vercel)
Import the repo. Framework Preset: Other (vercel.json already sets the build command and the dist/ output). Add the jamtin.me domain.

## Split build (experimental, NOT used for production)
The production build keeps CSS, JS and model data inline, exactly like the original site, because the split version did not give a better loading experience.
`npm run build:split` is kept only for future experiments. Details of what it does:

### Model payloads
In the normal build each `src/data/*.b64` payload becomes `assets/data/<name>.<hash>.js`. The placeholder `<script type="text/plain" id="...">` stays where it was and a
parser-blocking script right after it fills in the identical text, so every consumer sees the same content at the same moment. index.html is ~0.4 MB instead of 23.5 MB.
Files download in parallel and are cached for a year. 

### Self-hosted libraries
The split build downloads Three.js and GSAP from cdnjs into dist/vendor/ and rewrites the script tags (cached for a year).
If a download fails, the build prints a WARN line and keeps the CDN link.

## Experience scenery: bridges attached to the spires
The Experience ("Ascent") walk is five rope bridges, each one anchored on the **summit of a rock spire** at both ends (no more round stone landings or floating stair flights):
- `tools/glb-to-bin/layout_attached.py` generates the layout (`python3 layout_attached.py` writes `world-attached.json` and prints the stations). It reads `tools/glb-to-bin/plateaus/` - the clear summit of each spire, measured from the `exp-pillar-*.bin.gz` models - finds a yaw for every spire so the shrines/trees sit outside the corner and the bridge ends and the camera line land on clear rock, then chains spire -> bridge -> spire. Paste the printed/exported object into `var W=` in `src/js/11-experience-ascent.js` (and keep `;CAMMAX=W.uEnd||CAMMAX;` after it).
- Stations alternate spire B / C (spire A's summit is too narrow for a bridgehead, so it only appears as a background spire). Spires are drawn at scale 46; each bridge climbs 7 m, so the Ascent reads 0 -> 35 m.
- Bridges are **sheared, not pitched**: `04d-model-scenery.js` takes `shear` in `mesh()` (a vertex-shader `y += z*uShear`), so the deck climbs but the end posts stay vertical like in the reference art.
- Each bridge end gets a procedural stone dock (slab, stone collars round the posts, rock facia down the cliff) and stone lanterns, drawn by `dock()` / `lantern()` in `11-experience-ascent.js`. Without the spire files (low memory / no DecompressionStream) the old round landings are drawn instead.
- Spires and bridges load in walk order (first spire, first bridge, second spire, ...), then the background spires, then the castle.
- Fix: `put()` in `addScenery` now adds to `S.scene`. It used `scene`, which only exists inside `init()`, so the spire/bridge/castle models were never added to the Experience scene before.

## Sound guide behaviour
First visit: full intro. Returning visitors (stored in localStorage `jamtin_kg_seen`): a shorter, different line, lighter dim, auto-hides after 11 s.
After 3 visits she no longer appears. Clear the key to test again.

## Polish layer
`src/css/08-polish.css` + `src/js/23-polish.js`: custom cursor (fine pointers only; states link, hold, drag, text; touch gets a tap ripple), magnetic buttons,
press and focus feedback, hover/click sounds through JSND (only while sound is on), and a slow-breathing ember/moon glow (`#kglow`). Vignette and grain already existed (`.vig`, `#fx`).
Remove the `08`/`23` markers in `src/index.html` (and the `#kglow`/`#kc` elements) to switch it all off.

## Analytics
Cookieless, no personal data, provider-agnostic (`src/js/00-analytics.js`). Default: **Vercel Web Analytics** (`analytics.config.json` -> `"provider": "vercel"`; turn it on once in the Vercel dashboard: Project > Analytics > Enable, then redeploy). Change it in `analytics.config.json` or with Vercel env vars
`ANALYTICS_PROVIDER` (`vercel` | `umami` | `goatcounter` | `plausible` | `ga4`), `ANALYTICS_ID`, optional `ANALYTICS_SRC` (self-hosted script URL). Env vars win over the file.
- vercel: no ID needed; loads `/_vercel/insights/script.js` (only exists on Vercel; page views are free, custom events need a plan that includes them).
- umami: ID = Website ID. goatcounter: ID = your code (the `xxx` in xxx.goatcounter.com). plausible: ID = domain. ga4: ID = `G-XXXXXXXXXX` (sets cookies, needs a consent banner).
- Check it: open the site with `?jtdebug` to log events to the console. Visit `?notrack=1` once to exclude your own browser (`?notrack=0` undoes it). Do Not Track is respected.
- Events: `session_start` (device, network, referrer), `loader_slow`, `loader_done` (time bucket, `failopen`=1 when the 16 s limit hit), `loader_exit` (progress when they left), `scene_ready`, `fallback_mode` (no 3D),
  `fox_shown/accept/decline`, `sound` on/off, `begin_hold_start`, `journey_begin`, `chapter` (about, projects, skills, experience, contact), `project_open`, `final_gate_open`,
  `contact_start/submit/sent/fail`, `link` (mailto, resume, external host), `email_copy`, `engaged` (30 s, 2 min), `session_end` (where they stopped), `js_error`, `webgl_lost`.

## Performance and reliability
- `src/js/00-performance.js`: on 100 Hz+ screens the animation loop is capped (about 72-82 fps instead of 165); if the frame rate stays under ~42 fps the 3D resolution steps down
  (1.5, 1.25, 1, 0.85, 0.7) and the glow layer is dropped. It never raises quality again in the same session. Open the site with `?jtdebug` to see its decisions in the console; `__perf.limited()` and `__perf.level()` show the state.
- Three.js and GSAP load from cdnjs, then jsdelivr, then `/vendor/*.min.js` (copied during the Vercel build when the download works). A visitor whose network blocks one CDN still gets the 3D scene.
- If a browser lacks WebGL or decompression support the site falls back gracefully (plain page / classic slash instead of the scythe cinematic).
- Build id: `document.querySelector('meta[name=jt-build]').content` in the console should print `inline-2026-11-13` on the live site. If it prints nothing or a different value, an older deploy is live.

## Diagnostics
Open the live site with `?diag` to get an on-screen report (GPU name and whether it is software rendering, refresh rate, live fps, reduced-motion, library/feature checks, recent console warnings) with a Copy button.
Test switches, combinable: `&pr=1` (force 3D resolution), `&noperf` (disable frame cap and auto quality), `&nolimit`, `&noglow`, `&nocursor`. Example: `jamtin.me/?diag&pr=1`.
Nothing runs for normal visitors.

## Editing guide
- Project cards, links and copy: src/js/06-content-projects.js
- Sound guide (fox): src/css/07-sound-guide.css and src/js/22-sound-guide.js, markup is in src/index.html (#kg)
- Hero scythe size: the `s=1.25*...` line in src/js/05-scene-main.js
- Keep script order in src/index.html; do not reorder markers.
- Replay the sound guide: clear localStorage key `jamtin_kg_seen`.

## Known follow-ups
Large base64 blobs still live inside src/js/07-audio-engine.js (sound samples) and src/js/06-content-projects.js (project images).
Moving them to real files would shrink the JS considerably but means changing how they are loaded, so it was left alone.

## Lean loading (v25.1)
The home page needs samurai, scythe, torii and lantern, so those four payloads are 'eager': they download in parallel from the first moment, the loader bar shows real download progress, and the scene scripts (marked `data-jt-run` in the build) only start once they have arrived. The oni gate and blood moon are lazy (background fetch after the home page is up, via `window.__jtData(id)`). Logic: `src/js/00-data.js`. The loader no longer gives up after 16 s while the download is still progressing (it waits up to 3 min, then falls back to the plain page).

## Weather timing
`src/js/05-scene-main.js` (`WX`): the first rain starts `FIRST_RAIN` (10) seconds after the intro zoom ends and shows a small `雨 · the rain begins` toast once. After that it loops 18 s sakura / 40 s storm. `?storm` previews the storm immediately.

## Storm details (v25.3)
- Rain on the glass: `src/js/24-storm-glass.js` + `src/css/09-storm-glass.css` (`#drops` canvas). Pre-rendered droplet sprites bead up, slide in stop-and-go bursts with trails and tiny beads, and catch the light on every lightning strike. Stops itself outside the storm.
- Only every 2nd-3rd strike (random) also lights the hero scythe: a cold rim light from behind, computed inside the scythe's own shader so it follows the metal and texture (`window.__bladeFlash` -> `uFl` in `buildHeroScythe`, `05-scene-main.js`). The moon-tap bolt always does.
- First storm: one short phone vibration (once per visit, via `HAP`).
- Hidden surprise: tap/click the moon on the home screen. It turns blood red for ~4 s (and calls a bolt during the storm). Tracked as `moon_egg`.
- `src/public/404.html`: rainy page with a tap-for-lightning moon; respects reduced motion.

## Castle at the end of Projects (v27)
- `src/data/castle.bin.gz` (4.7 MB): the supplied Tripo castle. Blank gray deck/platform areas repainted (stone slabs / timber planks from the model's own palette), 2048px texture, 16-bit positions, 8-bit normals, delta-coded indices, gzip. Same 297k vertices / 502k triangles as the original 16 MB file.
- `src/js/04b-model-castle.js`: `window.__castle({scale,sil,lights,...})` loads it lazily (prefetched ~9 s after the home page on good connections; skipped on very low-memory devices). `sil` = dark moonlit silhouette shader (red rim light, mist-faded base), `lights` = warm window/lantern lights.
- `src/js/04c-projects-backdrop.js`: `window.__projBackdrop(THREE,{glow})`: three mountain ridges (pines, moon-lit crest), mist bands, village lights and crows crossing the moon. Camera-relative, procedural.
- `src/js/15-projects-crossing.js`: the backdrop rides with the camera; the castle (scale 52, 135 units away, centred in front of the moon) fades up out of the mist as you reach the Oni gate (`rvv`), lightning flashes light its rim (`fl`). Ridges fade in over the whole page (`kk`).
- Build: the lean build copies the castle to `assets/data/castle.<hash>.bin` and exposes `window.__JT_BIN.castle`. The single-file `--inline` build has no castle (the backdrop still works).

## Experience scenery (v28)
The Ascent is a zig-zag climb like the reference art: five rope-bridge segments (`exp-bridge`, alternating left/right, each rising 4 m), a stone landing with lanterns on top of a rock spire after each one, and a stair flight (6 m up) before the next bridge, ending in front of the castle cliff (`exp-castle`). Spires (`exp-pillar-a/b/c`, with shrines, torii and trees) sit beside every landing and further out in the mist. The old gates are gone.
- Files: `src/data/exp-*.bin.gz` (about 12.7 MB, lazy, cached for a year; order: bridge, pillars, castle). Loader + shader: `src/js/04d-model-scenery.js`. World data `W` (path, bridge segments, landings, stairs, pillars, castle) is generated by `tools/glb-to-bin/layout.py` and sits at the top of `init()` in `src/js/11-experience-ascent.js`; landings, stairs and lanterns are built procedurally from it (`props` block).
- Without the files (2 GB devices, save-data, no DecompressionStream) the walk falls back to a plain plank deck plus the landings and stairs.
- Quality: every triangle a visitor can see is kept 1:1 with the full 1024px base and normal textures; only surfaces no point of the walk can see were vertex-clustered and their texture areas flattened.
- Performance: pieces further than 95 m are hidden; at most 5 pillars (3 when `__perf.limited()`) draw at once; bridge segments are always kept.
- Tuning: lighting constants are the `SH` uniforms and `mesh()` options in 04d.
- Re-converting: `tools/glb-to-bin` (numpy, scipy, Pillow, opencv). GLBs in `tools/glb-to-bin/glb/`, edit `layout.py`, run `python3 layout.py` then `python3 run.py`, copy `out/*.bin.gz` to `src/data/exp-*.bin.gz`, paste `world.json` into `W`.

## Fox spirit (Experience)
`src/data/spirit.b64` (WebP, read through `__jtData('spiritTex')`) is drawn by the spirit block in `src/js/11-experience-ascent.js` (search `fox spirit`). One spirit stands beside each stone tablet and materialises when that tablet's inscription lights.
Three depth-separated sheets (aura / figure / rim light), a vertex-shader sway and bend, a dissolve-in, orbiting spirit flames and embers, and one blue point light that follows the nearest spirit. Tune `SPH` (height), the `ox`/`oz` offsets in `placeSpirit`, and `sp.side` (+1 right of the stone, -1 left). Reduced-motion and low-power devices drop the rim-light layer or skip the 3D scene entirely.
`npm run verify` will report a new hash after this change: update `tests/baseline.sha256` as described above.

## Ronin guide (Projects bridge)
`src/js/25-ronin-guide.js` + `src/css/10-ronin-guide.css` + `src/data/ronin-portrait.b64` + `src/public/voice/ronin-{first,return,no,yes}.mp3`.
- The samurai already on the bridge speaks. `15-projects-crossing.js` turns the camera slightly toward him (`rk`), calls `window.__rg.tick(rk, dz, skipping)` each frame, and raycasts a hidden hit box on him so he can be clicked.
- **Once per page load** (not stored: a refresh resets it): the first time you walk up to him (`dz` <= 7.5 m), the camera freezes (`__rgFreeze` + scroll lock), the voice plays and the bubble types over the length of the clip, then Show me / Not now appear. Esc = Not now.
- Skip buttons/arrow keys past him, or walking back to him later, do not trigger him. Instead a floating "Tap the samurai" mark (a canvas sprite with a red 侍 seal, built in `15-projects-crossing.js`) hovers above his hat while you are near; clicking/tapping him or the mark plays the "return" line and freezes the camera again. Keyboard users get a hidden button that shows on focus.
- Voice (your four ElevenLabs clips in `public/voice/`) only plays while the site's sound toggle is on; the text and freeze happen either way. Clips are fetched when you are ~90 m away. To swap a clip, replace the mp3 (same name); per-clip volume is `g` in `CLIPS`.
- "Show me" opens the UI projects page (`#rgp`). Edit `SITES` at the top of the script. Previews: `src/public/shots/<name>.jpg`, else the site's own image, else a styled poster. A "UI projects" button is also at the end of the projects list (works without WebGL).

## Loading (models for Projects and Experience)
The big models (`castle`, `exp-pillar-a/b/c`, `exp-bridge`, `exp-castle`, about 30 MB) used to download only when a section started, so they popped in late.
- `js/00-bin.js`: one shared, progress-tracked fetch (`__binFetch`) for these files; `build.mjs` now also writes their sizes to `window.__JT_BINSZ` so progress is real bytes.
- `js/26-preload.js`: after the intro loader has gone, downloads them one or two at a time at low priority (the section you are in goes first; otherwise the Projects castle, then Experience in walk order: spire B, bridge, spire A, spire C, castle last) and keeps the compressed bytes in memory. On desktop-class devices it also decodes each model while idle. Skipped on data-saver, 2g and low-memory devices (the scenes then load on demand as before).
- If a visitor gets to Projects or Experience before their files are in, a small chip ("Preparing the path 63%") shows the real progress. Nothing was downsized or recompressed: the same files, the same quality.
- `04b` and `04d` read through `__binFetch`, so a file is never downloaded twice.

## Offline cache (service worker)
`src/public/sw.js` (registered by `js/27-sw.js` three seconds after load, HTTPS only, skipped on localhost, `?nosw` opts out).
- `/assets/*` (hashed models, data): cache-first. After one visit every repeat visit loads them from disk. `build.mjs` stamps the list of current assets into `sw.js`, so models from older deploys are pruned automatically.
- the page (`/`): network-first with a 5 s fallback to the cached copy, so a new deploy shows up immediately and the site still opens offline.
- Three.js, GSAP and Google Fonts: stale-while-revalidate. Analytics, forms and anything else are never cached.
- The preloader's background downloads pass through it, so they are cached as they arrive.
- To force every visitor to refetch everything, bump `STATIC` in `sw.js`.
- Decoding ahead: each downloaded model is decoded while idle (all of them on desktop and phones with 4 GB+, the first three on smaller phones), JPEG textures are decoded off the main thread (`img.decode()` in `04d`), and on capable devices `window.__expWarm()` (in `11-experience-ascent.js`) builds the Experience scene early and uploads shaders/textures one at a time, so the walk starts with everything already on the GPU.

## Changes in this round
- Custom cursor removed (`js/23-polish.js`; the `#kc` element is deleted at load). The normal system cursor is used everywhere.
- Experience scroll: one mouse-wheel notch used to move 11% of the whole walk; now ~3% (`js/10-gate-lanterns.js`, wheel / keys / touch), and the walk slows to ~40% speed near each stone tablet (`S.slow` in `js/11-experience-ascent.js`, tablet window +-0.085 of the walk) so the camera settles on it. To change the feel, edit the `3400` (wheel), `2300` (touch) and `.03` (keys) divisors, or the `.62` slow-down.
- Early Experience scene warm-up (`__expWarm`) and forced texture decode were removed (extra WebGL context and memory on PC). Downloading and idle decoding of models in the background remain.
- Voice: the first clip (`ronin-first.mp3`) reads "Traveler... you have walked a long road. The night is old, and the bridge remembers every step. Listen... and I will show you what waits beyond the gate."; the bubble text now matches it word for word. The question "Want to see more cool UI projects and templates?" follows as typed text, and is spoken too if `public/voice/ronin-offer.mp3` exists (optional).
