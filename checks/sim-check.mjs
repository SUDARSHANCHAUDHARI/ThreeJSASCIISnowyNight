// Known-answer check for the snowy night simulation in ../index.html. It cuts the block between `// SIM-START` and
// `// SIM-END` out of the page itself, so it tests the code the page runs. Hand-worked answers:
// 1. rng(1) is deterministic and stays in 0..1; two nights built from the same seed are identical after 20 s.
// 2. Windows: a window whose timer runs out flips (dark to lit), its light eases up to full within 3 s, and over two
//    minutes some windows change on their own.
// 3. Lamps: a click on a lamp head switches it off (lamps 2/3 on, its light below 0.05 after 2 s) and a second click
//    switches it back on (above 0.95). A lamp's own flicker dips its light below 0.5 and then it settles back to full.
// 4. The cat: a click on it sends it off along its route, leaving paw prints, every one within 1 unit of the route.
//    It goes away, comes back and sits at the lamp again within two minutes. A click on the walking cat does nothing.
//    Prints fade: PRINT_LIFE seconds after the last one, none are left.
// 5. The bus: the first one is due in 18-28 s. Called, it arrives at once, stops with its front at stopX after BUS_IN s,
//    waits BUS_WAIT s, leaves, is gone after BUS_OUT s and the next is due in 45-60 s. Calling it while it is there
//    changes nothing, and it never moves backwards.
// 6. Snow: blizzard brings the wind above 7 and the haze above 0.9; light snow brings them below 1 and 0.2; flakes
//    stay inside the view; an unknown mode is ignored. Blizzard draws streaks, so more flake points than flakes.
// 7. Drawing: static and moving points are finite, have a size, and every layer fits the page's LAYER_MAX buffers;
//    the status line reads like "snowy night · steady snow · lamps 3/3 on · windows N/93 lit · cat sitting · next bus in N s".
// Usage: node sim-check.mjs           (checks the page)
//        control: node control-sim.mjs (same check with the lamp switch broken so a click never changes it; must fail)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const page = () => readFileSync(here('../index.html'), 'utf8');
export const pageSim = () => {
  const m = page().match(/\/\/ SIM-START[\s\S]*?\/\/ SIM-END/);
  assert.ok(m, 'SIM-START ... SIM-END block not found in index.html');
  return m[0];
};
const layerMax = () => {
  const m = page().match(/const LAYER_MAX = \[([\d,\s]+)\]/);
  assert.ok(m, 'LAYER_MAX not found in index.html');
  return m[1].split(',').map(Number);
};

const NAMES = ['rng', 'makeSim', 'stepSim', 'poke', 'callBus', 'setSnow', 'emitStatic', 'emitDynamic', 'statusText',
               'lampsOn', 'windowsLit', 'SNOW', 'PRINT_LIFE', 'BUS_IN', 'BUS_WAIT', 'BUS_OUT', 'WORLD_H'];
const load = (code) => new Function(`${code}\nreturn { ${NAMES.join(', ')} };`)();
const run = (S, sim, seconds, each) => {
  for (let i = 0; i < Math.round(seconds * 30); i++) { S.stepSim(sim, 1 / 30); if (each) each(sim); }
};
const ASPECT = 16 / 9;
// Distance from (x, y) to the polyline pts.
const toRoute = (pts, x, y) => {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return best;
};

export function check(code) {
  const S = load(code);

  // 1. determinism
  const r1 = S.rng(1), r2 = S.rng(1);
  for (let i = 0; i < 1000; i++) { const v = r1(); assert.ok(v >= 0 && v < 1, `rng value ${v} outside 0..1`); assert.equal(v, r2()); }
  const d1 = S.makeSim(ASPECT, 3), d2 = S.makeSim(ASPECT, 3);
  S.poke(d1, d1.cat.x, d1.cat.y + 1); S.poke(d2, d2.cat.x, d2.cat.y + 1);
  run(S, d1, 20); run(S, d2, 20);
  const snap = (d) => [d.cat, d.bus, d.lamps, d.windows.map((w) => [w.lit, w.level]), d.flakes.slice(0, 50), d.prints, d.wind, d.haze];
  assert.deepEqual(snap(d1), snap(d2), 'same seed gave different nights');

  // 2. windows
  const w = S.makeSim(ASPECT, 1);
  assert.ok(w.windows.length > 40, `only ${w.windows.length} windows`);
  Object.assign(w.windows[0], { lit: false, level: 0, timer: 0.01 });
  run(S, w, 3);
  assert.equal(w.windows[0].lit, true, 'a window whose timer ran out did not switch on');
  assert.ok(w.windows[0].level > 0.99, `a switched-on window reached only ${w.windows[0].level.toFixed(3)} after 3 s`);
  const before = w.windows.map((x) => x.lit);
  run(S, w, 120);
  const flipped = w.windows.filter((x, i) => x.lit !== before[i]).length;
  assert.ok(flipped > 5, `only ${flipped} windows changed in two minutes`);
  for (const x of w.windows) assert.ok(x.level >= 0 && x.level <= 1, `window light ${x.level} outside 0..1`);

  // 3. lamps: click switch and own flicker
  const l = S.makeSim(ASPECT, 1);
  l.nextFlick = 1e9;
  const lamp = l.lamps[1];
  assert.equal(S.poke(l, lamp.x, lamp.y + lamp.h), 'lamp 2 switched off');
  assert.equal(S.lampsOn(l), 2);
  run(S, l, 2);
  assert.ok(lamp.level < 0.05, `a switched-off lamp still glows at ${lamp.level.toFixed(3)}`);
  assert.equal(S.poke(l, lamp.x, lamp.y + lamp.h), 'lamp 2 switched on');
  run(S, l, 2);
  assert.ok(lamp.level > 0.95, `a switched-on lamp reached only ${lamp.level.toFixed(3)}`);
  assert.equal(S.lampsOn(l), 3);
  l.nextFlick = 0.001;
  let dip = 1;
  run(S, l, 0.1);
  const fk = l.lamps.findIndex((x) => x.flick > 0);
  assert.ok(fk >= 0, 'no lamp started to flicker when its time came');
  run(S, l, 2.5, (s) => { dip = Math.min(dip, s.lamps[fk].level); });
  assert.ok(dip < 0.5, `the flickering lamp never dipped below 0.5 (lowest ${dip.toFixed(3)})`);
  l.nextFlick = 1e9;
  run(S, l, 1);
  for (const x of l.lamps) assert.ok(x.level > 0.95, `a lamp did not settle after flickering (${x.level.toFixed(3)})`);

  // 4. the cat
  const c = S.makeSim(ASPECT, 1);
  c.bus.timer = 1e9;
  const home = c.L.route[0];
  assert.equal(c.cat.state, 'sit');
  assert.equal(S.poke(c, c.cat.x, c.cat.y + 1), 'the cat walks off');
  assert.equal(c.cat.state, 'out');
  let away = -1, back = -1, maxPrints = 0;
  for (let i = 0; i < 120 * 30; i++) {
    S.stepSim(c, 1 / 30);
    maxPrints = Math.max(maxPrints, c.prints.length);
    for (const p of c.prints) assert.ok(toRoute(c.L.route, p.x, p.y) < 1, `a paw print at ${p.x.toFixed(2)}, ${p.y.toFixed(2)} is off the route`);
    if (away < 0 && c.cat.state === 'away') away = i / 30;
    if (away >= 0 && back < 0 && c.cat.state === 'sit') { back = i / 30; break; }
    if (c.cat.state === 'out' && i === 30) assert.equal(S.poke(c, c.cat.x, c.cat.y + 1), 'click a lamp', 'a click restarted the walking cat');
  }
  assert.ok(away > 0, 'the cat never went away');
  assert.ok(back > away, 'the cat never came back to sit');
  assert.ok(maxPrints >= 8, `only ${maxPrints} paw prints on the walk`);
  assert.deepEqual([c.cat.x, c.cat.y], home, 'the cat did not sit back down at the lamp');
  run(S, c, S.PRINT_LIFE + 1);
  assert.equal(c.prints.length, 0, 'paw prints did not fade');

  // 5. the bus
  const b = S.makeSim(ASPECT, 1);
  assert.equal(b.bus.state, 'gone');
  assert.ok(b.bus.timer >= 18 && b.bus.timer <= 28, `first bus due in ${b.bus.timer} s`);
  assert.equal(S.callBus(b), 'bus called');
  let lastX = -Infinity, waitAt = -1, leaveAt = -1, goneAt = -1;
  for (let i = 1; i <= 30 * 30; i++) {
    S.stepSim(b, 1 / 30);
    const st = b.bus.state;
    if (i === 1) assert.equal(st, 'arrive', 'a called bus did not set off');
    if (st !== 'gone') { assert.ok(b.bus.x >= lastX - 1e-9, 'the bus moved backwards'); lastX = b.bus.x; }
    if (st === 'wait' && waitAt < 0) { waitAt = i / 30; assert.equal(b.bus.x, b.L.stopX); assert.equal(S.callBus(b), 'the bus is already here'); }
    if (st === 'leave' && leaveAt < 0) leaveAt = i / 30;
    if (st === 'gone' && leaveAt > 0) { goneAt = i / 30; break; }
  }
  assert.ok(Math.abs(waitAt - S.BUS_IN) < 0.1, `the bus stopped after ${waitAt} s, not ${S.BUS_IN}`);
  assert.ok(Math.abs(leaveAt - waitAt - S.BUS_WAIT) < 0.1, `the bus waited ${leaveAt - waitAt} s`);
  assert.ok(Math.abs(goneAt - leaveAt - S.BUS_OUT) < 0.1, `the bus took ${goneAt - leaveAt} s to leave`);
  assert.ok(b.bus.timer >= 44.9 && b.bus.timer <= 60, `next bus due in ${b.bus.timer} s`);

  // 6. snow modes
  const s6 = S.makeSim(ASPECT, 1);
  S.setSnow(s6, 'blizzard');
  run(S, s6, 10);
  assert.ok(s6.wind > 7, `blizzard wind only ${s6.wind.toFixed(2)}`);
  assert.ok(s6.haze > 0.9, `blizzard haze only ${s6.haze.toFixed(2)}`);
  for (const f of s6.flakes) assert.ok(f.x >= -3 && f.x <= s6.Wu + 3 && f.y >= -1 && f.y <= S.WORLD_H + 2, `a flake left the view at ${f.x}, ${f.y}`);
  let flakePts = 0;
  S.emitDynamic(s6, (x, y, r, g, bl, size, layer) => { if (layer === 4) flakePts++; });
  assert.ok(flakePts > S.SNOW.blizzard[0], `blizzard drew ${flakePts} flake points for ${S.SNOW.blizzard[0]} flakes (no streaks)`);
  S.setSnow(s6, 'light');
  run(S, s6, 20);
  assert.ok(s6.wind < 1, `light snow wind still ${s6.wind.toFixed(2)}`);
  assert.ok(s6.haze < 0.2, `light snow haze still ${s6.haze.toFixed(2)}`);
  S.setSnow(s6, 'hail');
  assert.equal(s6.snow, 'light', 'an unknown snow mode was accepted');

  // 7. drawing and status
  const max = layerMax();
  const s7 = S.makeSim(ASPECT, 1, 'blizzard');
  S.callBus(s7);
  S.poke(s7, s7.cat.x, s7.cat.y + 1);
  run(S, s7, 9);
  const stat = [0, 0, 0, 0, 0, 0], dyn = [0, 0, 0, 0, 0, 0];
  const ok = (x, y, r, g, bl, size) => assert.ok(size > 0 && Number.isFinite(x + y + r + g + bl + size), 'a point is not finite');
  S.emitStatic(s7, (x, y, r, g, bl, size, layer) => { stat[layer]++; ok(x, y, r, g, bl, size); });
  S.emitDynamic(s7, (x, y, r, g, bl, size, layer) => { dyn[layer]++; ok(x, y, r, g, bl, size); });
  assert.ok(stat[1] > 500 && stat[3] > 1000, `static layers drew too little: ${stat}`);
  assert.ok(dyn[0] > 500 && dyn[2] > 100 && dyn[4] > 1000, `moving layers drew too little: ${dyn}`);
  for (let i = 0; i < 6; i++) {
    assert.ok(stat[i] + dyn[i] <= max[i], `layer ${i} needs ${stat[i] + dyn[i]} points but LAYER_MAX holds ${max[i]}`);
  }
  const s8 = S.makeSim(ASPECT, 1);
  assert.match(S.statusText(s8), /^snowy night · steady snow · lamps 3\/3 on · windows \d+\/\d+ lit · cat sitting · next bus in \d+ s$/);
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  check(pageSim());
  console.log('sim-check passed: determinism, windows, lamp switch and flicker, cat walk with paw prints, bus cycle, snow modes, drawing and status');
}
