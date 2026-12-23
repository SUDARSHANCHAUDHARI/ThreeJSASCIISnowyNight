# ThreeJSASCIISnowyNight Repository Instructions

## Scope

ThreeJSASCIISnowyNight is a single static page, `index.html`, with no build step and no asset files. Node checks live in `checks/`, and the shared `threejs-sites` Worker answers `/api/visits` and holds the `DB` binding; `functions/api/visits.js` is the older Cloudflare Pages version of the visit counter, kept but not deployed. Its runtime is three.js r170 (ES modules from jsDelivr through an import map, pinned to an exact version) and Google Fonts. Do not add a framework, bundler, backend or analytics unless the project owner explicitly asks.

## Behavior contracts

- The simulation lives between `// SIM-START` and `// SIM-END`. It is plain JavaScript with no THREE or DOM use, so `checks/sim-check.mjs` can cut it out and run it. The Python terminal version (`PythonASCIISnowyNightTerminal/snowy_night.py`) is a line-for-line port with the same constants, `rng`, `hash2`, `vnoise`, emitters, step order and order of random draws; keep the two in step.
- The view is `WORLD_H` = 60 units tall with y up from the bottom edge; x runs across. Everything in `layout(W)` stands at a fraction of the view's width W, so a resize that changes the aspect starts the night again.
- The street, back to front: a teal night sky, four apartment blocks with snow on the roofs, a line of snowy trees, the far street (`ROAD_Y0` 21.8 to `ROAD_Y1` 27) with tyre tracks, and deep snow drifts in front (rounded mounds with lit tops and blue shadowed sides) with a lit footpath that winds from the bottom edge past the near lamp toward the far ones, with old footprints. Unlit snow and the sky stay dark so lit things stand out. In front stand the glass bus shelter (bench, strip light, advert panel, stop sign, bin), three street lamps that get shorter toward the street (24, 13 and 7.5 units), a bare tree front left whose limbs reach across the sky, and a railing front right with a drift along its top rail.
- Windows (`windows`) are lit or dark at random and switch after 8-60 s each; their light eases in and out. Some are warm, some cooler, some flicker like a television, and a few have a failing bulb.
- Lamps: a click on a lamp switches it off or on, with a short flicker (`toggleLamp`). Now and then a lit lamp flickers on its own (`nextFlick`, every 10-26 s). Each lamp lights a warm pool on the snow, smaller and dimmer the farther the lamp is, and lights the snowflakes near it (`lampLight`).
- The cat sits under the nearest lamp with its back to us and flicks its tail. It is `CAT_SIZE` = 2.8 times its base size so it reads as a silhouette in the lamp's pool. A click within `CAT_HIT` = 4.5 units of its middle sends it along `route` toward the street (`CAT_SPEED` = 4, slower with distance), leaving a paw print every `PRINT_EVERY` × depth units, left and right in turn. It stays away 10-18 s, comes back the same way and sits down again. Prints fade over `PRINT_LIFE` = 40 s; at most `MAX_PRINTS` = 160.
- The night bus: the first comes after 18-28 s (`BUS_FIRST`), then every 45-60 s (`BUS_GAP`). It eases in from the left for `BUS_IN` = 7 s, stops with its front at `stopX` for `BUS_WAIT` = 6 s, then pulls away to the right for `BUS_OUT` = 6 s. `callBus` (B, or the panel button) brings it now unless it is already there. Its headlights light the street ahead of it.
- Snow: `light`, `steady` (default) or `blizzard` (`SNOW` = flakes, wind, haze: 260 / 0.5 / 0.15, 600 / 1.6 / 0.4, 1200 / 10 / 1). Wind and haze ease toward the new mode; a blizzard adds gusts, streaks behind the near flakes and a denser haze over the far street and sky. Flakes have a depth `z` that sets their size, speed and brightness.
- Rendering is two passes, like the ASCII koi pond. Pass 1 draws into a render target with 2 texels per cell across and 3.5 down: the street shader (sky, buildings, tree line, street, drifts, path, footprints, glints, warm pools, bus headlights, haze), then six point layers: 0 windows and bus, 1 shelter and lamp posts, 2 paw prints, lanterns and cat, 3 railing and tree, 4 snowflakes (round), 5 additive glow. Layers 1 and 3 never move and are uploaded once per layout (`emitStatic`); the others every frame (`emitDynamic`). Every layer must fit its `LAYER_MAX` buffer; `sim-check` checks this. The shader uses a GLSL port of `hash2`, `vnoise`, `pathX` and `pathW` with unsigned 32-bit maths. Pass 2 is the ASCII shader: glyph index `floor(clamp(pow(lum, 0.75) * 1.1, 0.0, 0.999) * uCount)` over ` .,:-~=+*vxo%#&W@`.
- The shaders are GLSL ES 3.00 (three.js r170 prepends `#version 300 es` to a `ShaderMaterial`). Do not name a variable `half` or another reserved word.
- Colour management is off before the first `THREE.Color`, and the output is linear, so shader colours are screen colours.
- Keys: `W` light / steady / blizzard, `B` call the bus, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart. Keys and the panel (Snow, Call the bus, Cell size, Capture) change the same state and `syncPanel` copies it back. A focused panel button or slider keeps Space, Enter and the arrows for itself.
- URL option `snow` (`light`, `steady`, `blizzard`) picks the starting snow.
- The hamburger button opens and closes the settings with correct `aria-expanded`. Keep `[hidden] { display: none !important; }`, because `.panel` and `.nogl` set `display: grid`.
- `prefers-reduced-motion` starts paused. Clicks, keys and the panel still work.
- When WebGL is unavailable, the page shows the `#nogl` message instead of a blank screen.
- Keep the `window.__snow` test hook (`state`, `sim`, `setSnow`, `poke`, `callBus`, `grid`, `drawAt`). `drawAt(t)` restarts the night, runs it to t seconds in 1/30 s steps, pauses and draws that frame, because background tabs throttle `requestAnimationFrame`.
- The visit counter posts at most once per browser per day to `/api/visits` (site name `snowynight`, localStorage key `snowynight-visit-day`) and stays hidden when it cannot be reached or while recording.
- Change the look only when the project owner asks, one part at a time.

## Verification

Syntax-check the module script before committing:

```sh
awk '/<script type="module">/{f=1;next}/<\/script>/{f=0}f' index.html > /tmp/asciisnowynight-check.mjs && node --check /tmp/asciisnowynight-check.mjs
```

The Node checks live in `checks/`. Run everything below from `checks/`. First fetch the vendor file into `checks/vendor/` (ignored by Git):

```sh
curl --create-dirs -fsSLo vendor/three.module.js https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js
```

Then run each check and its control:

```sh
node sim-check.mjs      # exit 0: determinism, windows, lamp switch and flicker, cat walk with paw prints on the route, bus cycle, snow modes, drawing fits LAYER_MAX, status
node control-sim.mjs    # exit 1: same check with the lamp switch broken so a click never changes a lamp
node api-check.mjs      # exit 0: import map pins three@0.170.0, vendor is r170, every THREE.* name the page uses exists in r170
node control-api.mjs    # exit 1: same check with a removed API (THREE.sRGBEncoding) added to the page
```

A shader or WebGL error does not show up in these checks. It only appears in the browser console, so serve the folder (`python3 -m http.server -b 127.0.0.1`) and ask the owner to confirm the render. The bind address is not optional: without it `http.server` listens on every interface and serves the whole folder. Do not use browser automation, screenshots, recordings or traces unless the project owner explicitly authorizes that exact action in the current request.

## Repository safety

- Use `SUDARSHANCHAUDHARI <sunny.sudarshan@gmail.com>` for Git operations.
- Stage files explicitly; do not use `git add .`.
- Never commit `.env*`, credentials, private keys, host-local state, or generated caches.
- This repository is **public**: the project owner approved public visibility on 2026-12-05. Everything committed here is world-readable, so never add anything that should not be.
- Do not add GitHub Actions workflows.
