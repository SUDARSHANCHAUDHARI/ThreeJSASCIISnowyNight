# ThreeJSASCIISnowyNight

**Live demo:** https://snowynight-three.sudarshantechlabs.com

![License: MIT](https://img.shields.io/badge/license-MIT-green) ![three.js r170](https://img.shields.io/badge/three.js-r170-black) ![WebGL](https://img.shields.io/badge/platform-WebGL-blue)

> A quiet city street on a snowy night, drawn in coloured ASCII letters and rendered live with three.js. Snow falls past lit windows and warm street lamps, a black cat waits under a lamp, and now and then the night bus pulls in at the stop.

ThreeJSASCIISnowyNight is a single-page WebGL piece. Apartment blocks stand behind a far street, their windows switching on and off. In front there is a glass bus shelter, three street lamps that flicker now and then, a bare tree with snow on its branches, a railing and a footpath through deep drifts. A black cat sits under the nearest lamp. Click the cat and it walks off down the path, leaving paw prints, then comes back. Click a lamp to switch it off or on. Switch the snow between light, steady and a blizzard, or call the night bus. Every pixel on screen is a letter from a 17-step ASCII ramp.

## Screenshots

![ThreeJSASCIISnowyNight screenshot 1](screenshots/screenshot-1.jpg)
![ThreeJSASCIISnowyNight screenshot 2](screenshots/screenshot-2.jpg)
![ThreeJSASCIISnowyNight screenshot 3](screenshots/screenshot-3.jpg)
![ThreeJSASCIISnowyNight screenshot 4](screenshots/screenshot-4.jpg)
![ThreeJSASCIISnowyNight screenshot 5](screenshots/screenshot-5.jpg)

## Overview

The sky, the buildings, the street and the snow on the ground are painted by one fragment shader into a small off-screen image with two by three and a half texels per character cell. The windows, the bus, the shelter, the lamps, the cat, the tree, the railing and the snowflakes are drawn over it as points in six layers. A full-screen shader then reads each cell's colour, picks a letter by its brightness and draws that letter in the cell's colour. Everything that moves comes from a seeded simulation in plain JavaScript, shared line for line with the terminal version, [PythonASCIISnowyNightTerminal](https://github.com/SUDARSHANCHAUDHARI/PythonASCIISnowyNightTerminal), so both show the same night. There is no model, no texture file, no npm install and no build step.

## Features

- **Snow** in three strengths: light, steady (the default) and a blizzard with gusting wind, slanted streaks, twice the flakes and a thick haze over the street and sky. Flakes fall at different depths, and the ones near a lamp catch its warm light.
- **Windows** that switch on and off over time, in warm and cool light; a few flicker like a television or a failing bulb.
- **Street lamps**: three lamps that get smaller toward the street, each with a halo and a warm pool on the snow. They flicker on their own now and then. Click a lamp to switch it off or on.
- **The cat**: a black cat sits under the nearest lamp, flicking its tail. Click it and it walks off down the path toward the street, leaving paw prints that fade, stays away for a while, then comes back and sits down again.
- **The night bus** comes every 45 to 60 seconds: it pulls in, waits about 6 seconds at the shelter and drives off, its headlights lighting the street. **Call the bus** (or `B`) brings it now.
- A glass bus shelter with a snowy roof, a bench, a warm strip light, an advert panel, a stop sign and a bin; a bare tree with snow on its branches; a snowy railing; and a footpath with old footprints through shaded drifts.
- A status line such as `snowy night · steady snow · lamps 3/3 on · windows 28/69 lit · cat sitting · next bus in 17 s`.
- A cell size slider from 4 to 10 pixels: small cells give fine detail, big cells give chunky letters.
- **Screenshot** saves a PNG; **Record** saves a video (MP4 where the browser supports it, otherwise WebM).
- A hamburger button opens the settings: **Snow**, **Call the bus**, **Cell size** and **Capture**.
- Keyboard shortcuts: `W` light / steady / blizzard, `B` call the bus, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart.
- URL option: `?snow=blizzard` (or `light`, `steady`).
- Reduced-motion support: with `prefers-reduced-motion`, the night starts paused. Clicks, keys and the panel still work.
- A plain message instead of a blank screen when WebGL is not available.

## Usage

Open the page through any static file server:

```sh
git clone https://github.com/SUDARSHANCHAUDHARI/ThreeJSASCIISnowyNight.git
cd ThreeJSASCIISnowyNight
python3 -m http.server -b 127.0.0.1 8080
# open http://127.0.0.1:8080
```

Requirements: a current browser with WebGL 2 and an internet connection. three.js and the fonts load from a CDN.

## How It Works

- **Two passes.** The street renders into an off-screen target with 2 texels per character cell across and 3.5 down, so a texel is square on screen and round snowflakes stay round. A full-screen shader samples each cell, takes its brightest colour channel as brightness and picks glyph `floor(clamp(lum^0.75 × 1.1, 0, 0.999) × 17)` from the ramp ` .,:-~=+*vxo%#&W@`. The letter comes from a glyph atlas drawn on a 2D canvas and is tinted with the cell's colour.
- **The street.** The view is 60 units tall and every part of the street stands at a fraction of its width. The shader paints the sky, the buildings with their floor slabs and snowy roofs, a line of snowy trees, the far street with tyre tracks, and the drifts in front: rounded mounds shaded from value noise, with lit tops and blue shadowed sides, and a lit footpath that winds from the bottom edge past the near lamp toward the far ones, with old footprints. Unlit snow and the sky are kept dark, so the lamp pools, windows and lanterns stand out. On the ground it adds the warm pools of the lamps (smaller and dimmer for the farther lamps) and the shelter, the bus's headlights, and the haze, thicker in the distance.
- **Six point layers.** Back to front: windows and the bus, the shelter and lamp posts, paw prints, lanterns and the cat, the railing and the tree, the snowflakes, and a soft additive glow. The shelter, posts, railing and tree never move, so they are uploaded once; the rest is rebuilt every frame.
- **The tree.** A bending trunk and seven long limbs that reach across the sky and branch twice, each child turned and shortened at random from the seed, with snow resting on top of the flatter limbs.
- **The cat.** It walks a fixed route from the lamp toward the street at 4 units a second, slower as it gets further away, and leaves a paw print every 0.9 units, left and right in turn. It stays away 10 to 18 seconds, then walks back. Prints fade over 40 seconds.
- **Lamps and windows.** Each window switches after 8 to 60 seconds and its light eases in and out. A lit lamp flickers on its own every 10 to 26 seconds; a click switches a lamp off or on with a short flicker.
- **The bus.** The first one comes after 18 to 28 seconds. It eases in for 7 seconds, stops at the shelter for 6 and pulls away for 6.
- **Shared maths.** The shader uses a GLSL port of the simulation's integer hash, value noise and footpath curve with unsigned 32-bit maths, so the street matches the terminal version.
- **Colour.** three.js colour management is off and the output is linear, so the colours in the code reach the screen unchanged.
- **Same night every time.** All placement and every random choice use a seeded generator (mulberry32), so the windows, the tree and the timings start the same on every load.

## Tech Stack

- [three.js](https://threejs.org/) r170, loaded as ES modules from jsDelivr through an import map
- WebGL 2 and GLSL ES 3.00
- `MediaRecorder` for video capture
- HTML and CSS, no framework and no build step
- Fonts: Chakra Petch and IBM Plex Mono from Google Fonts
- Node checks: three.js r170 (MIT), fetched into `checks/vendor/` and not committed

## Deployment

Served by the shared **threejs-sites** Cloudflare Worker at
**https://snowynight-three.sudarshantechlabs.com**. A push to `main` does not deploy: after a change, redeploy from the `stl-edge` repo.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | (empty, there is no build) |
| Build output directory | `/` |

`_headers` adds the security headers. There is no `_redirects`: it is one page with no routes.

**Visit counter.** `functions/api/visits.js` is a Cloudflare Pages Function at `/api/visits` (GET reads, POST adds one). The page counts one visit per browser per day and shows the total in the top-left corner; while a recording is running the `● REC` line shares that corner. The count is stored in the shared D1 database `sudarshantechlabs-visits`, bound to the Pages project as `DB`, in the row `snowynight`; the table creates itself. Without the binding, or on a local server, the counter simply stays hidden.

## License

MIT © 2026 Sudarshan Kishor Chaudhari (SudarshanTechLabs) — see [LICENSE](LICENSE).

---

## About

I'm Sudarshan Kishor Chaudhari, a Senior Quality Engineer, Test Automation specialist, and AI systems builder based in Bangkok, Thailand.

I have 13+ years of experience in software quality engineering, working across SaaS, fintech, gaming, web, mobile, cloud, and digital signage platforms. My background combines hands-on test automation with QA leadership, test strategy, CI/CD, release quality, production investigation, and cross-platform validation.

Alongside my professional QA career, I run [SudarshanTechLabs](https://sudarshantechlabs.com/), my independent engineering and product lab where I design, build, test, and ship software across Android, web, AI, cybersecurity, developer tooling, and cross-platform applications.

### What I work on

- ⚙️ **Quality Engineering & Test Automation** — Playwright, Selenium, Cypress, Appium, API testing, automation frameworks, end-to-end testing, CI/CD, release gates, GitHub Actions, risk-based testing, and production validation
- 🤖 **AI Systems & Automation** — AI agents, multi-agent orchestration, MCP servers, AI-assisted QA, prompt tooling, developer workflows, automation systems, and Claude Code plugins
- 📱 **Mobile & Cross-Platform Applications** — Android applications built with Kotlin and Jetpack Compose, Google Play releases, automated build and publishing pipelines, and cross-platform development spanning iOS, web, Windows, and macOS
- 🌐 **Web Applications & Platforms** — Full-stack applications using Next.js, TypeScript, Firebase, Cloudflare, REST APIs, and modern web infrastructure
- 🛠️ **Developer Tooling & CLI Engineering** — Rust, Python, TypeScript, CLI utilities, multi-repository tooling, build automation, release tooling, and engineering productivity systems
- 🛡️ **Cybersecurity & Observability** — Threat detection, log analysis, security auditing, vulnerability assessment, monitoring, and security-focused developer tools
- 📺 **Digital Signage & Device Platforms** — Content validation, playback testing, device compatibility, production investigation, monitoring, and QA across diverse hardware and operating-system environments

My work sits at the intersection of quality engineering, automation, AI, and software development. I approach products with a QA mindset from the beginning: understanding failure modes, designing for testability, automating repetitive work, and building release confidence into the engineering process.

Through SudarshanTechLabs, I also build products and tools from idea to production, covering architecture, development, testing, CI/CD, release automation, monitoring, and ongoing maintenance.

🌐 [sudarshantechlabs.com](https://sudarshantechlabs.com/) · 💼 [LinkedIn](https://linkedin.com/in/sudarshan-chaudhari) · 🐙 [GitHub](https://github.com/SUDARSHANCHAUDHARI) · ✉️ [sunny.sudarshan@gmail.com](mailto:sunny.sudarshan@gmail.com)
