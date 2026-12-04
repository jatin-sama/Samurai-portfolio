Experience scene - layout, models and stones (how the current build was produced)

LAYOUT (world-clean.json -> `var W=` in src/js/11-experience-ascent.js)
  dec.py -> occ2.py -> occ3.py   decode the exp-*.bin.gz models and build per-spire summit maps
  pick.py                        picks each spire's yaw plus entry/exit gates and the walking line (sol3.pkl)
  build_world.py                 chains spires and bridges, writes world-clean.json:
                                 path, segs, pil (6 walking spires + far spires), mnt (side mountains), cut (fence gates / notches),
                                 gates, cp (lantern dwell points), tb/tbk (three stone tablets and their lantern index), ws (spirit lights)
  diag2.py / clr3.py             collision and clearance checks against the real model geometry

MODELS (src/data/exp-*.bin.gz)
  ../run_clean2.py               rebuilds the five .bin.gz from the original GLBs (put them in ./glb):
                                 every triangle kept, 1024px textures upscaled to 2048 (gentle deconvolution + soft unsharp), island padding
                                 python3 run_clean2.py bridge pillarA pillarB pillarC castle

EDITING THE STORY
  Tablet taglines and the mini-page highlights: the TAGS list in src/js/11-experience-ascent.js
  Mini page styling: the "hanging ink scroll" block in src/css/06-experience-overrides.css

After any change: node scripts/build.mjs --inline --no-analytics, update tests/baseline.sha256, node scripts/verify.mjs
