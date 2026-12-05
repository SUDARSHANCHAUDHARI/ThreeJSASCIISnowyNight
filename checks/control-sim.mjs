// Control for sim-check.mjs: the same check on the page with the lamp switch broken, so a click flickers the lamp but
// never switches it off or on. It must fail.
import { check, pageSim } from './sim-check.mjs';

const broken = pageSim().replace('l.on = !l.on;', 'l.on = l.on;');
if (broken === pageSim()) throw new Error('control could not find the lamp switch to break');
check(broken);
console.log('control passed: sim-check cannot tell a lamp that ignores clicks');
