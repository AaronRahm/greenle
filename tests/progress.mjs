import assert from 'node:assert/strict';
import { courseHole } from '../tuning.js';
import { setHole, newBall, strike, step, simulate } from '../physics.js';
import { newRound, nextHole, recordHole, roundComplete, roundTotal } from '../round.js';
import { loadProgress, saveProgress } from '../progress.js';

const entries = new Map();
const storage = {
  getItem: key => entries.get(key) ?? null,
  setItem: (key, value) => entries.set(key, value)
};
const read = id => loadProgress(storage).sessions.get(id);
assert.equal(loadProgress(storage).sessions.size, 0);

// Interrupt a real moving putt. It must finish exactly as it would uninterrupted.
setHole(courseHole('pines', 0));
const shot = { round: newRound(), ball: newBall(), strokes: 1, angle: .09 };
strike(shot.ball, shot.angle, .53);
for (let i = 0; i < 180; i++) step(shot.ball);
saveProgress(shot, storage);
const resumed = read('pines');
assert.equal(resumed.phase, 'rolling');
for (let i = 0; i < 5000 && resumed.ball.rolling; i++) step(resumed.ball);
assert.deepEqual(resumed.ball, simulate(shot.angle, .53));
assert.ok(resumed.ball.holed);
recordHole(resumed.round, resumed.strokes);
saveProgress(resumed, storage);
const result = read('pines');
assert.equal(result.phase, 'holed');
assert.equal(roundTotal(result.round), 1);
assert.ok(nextHole(result.round));
setHole(courseHole('pines', 1));
saveProgress({ round: result.round, ball: newBall(), strokes: 0, angle: 0 }, storage);

// A miss in another world must not replace the first course's scores.
setHole(courseHole('reef', 0));
const reef = { round: newRound('reef'), ball: simulate(0, .3), strokes: 1, angle: .35 };
saveProgress(reef, storage);
assert.equal(loadProgress(storage).lastCourseId, 'reef');
assert.deepEqual(read('reef').ball, reef.ball);
assert.equal(read('reef').phase, 'aim');
assert.deepEqual(read('pines').round, result.round);

// Completed rounds stay complete until a new round replaces just that course.
const arctic = newRound('arctic');
do { recordHole(arctic, 2); } while (nextHole(arctic));
setHole(courseHole('arctic', 8));
const cup = courseHole('arctic', 8).cup;
saveProgress({ round: arctic, ball: { ...newBall(), ...cup, holed: true }, strokes: 2, angle: 0 }, storage);
assert.ok(roundComplete(read('arctic').round));
assert.equal(roundTotal(read('arctic').round), 18);
setHole(courseHole('arctic', 0));
saveProgress({ round: newRound('arctic'), ball: newBall(), strokes: 0, angle: 0 }, storage);
assert.equal(roundTotal(read('arctic').round), 0);
assert.deepEqual(read('reef').ball, reef.ball);

// Treat malformed or impossible saves as missing, without losing other rounds.
const reefKey = [...entries.keys()].find(key => key.endsWith(':reef'));
for (const bad of ['{', 'null', JSON.stringify({ ...reef, ball: { ...reef.ball, x: 800 } }),
  JSON.stringify({ ...reef, round: { ...reef.round, holeIndex: 7 } })]) {
  entries.set(reefKey, bad);
  assert.equal(read('reef'), undefined);
  assert.deepEqual(read('pines').round, result.round);
}
const denied = () => { throw Error('Storage unavailable'); };
assert.equal(loadProgress({ getItem: denied }).available, false);
assert.equal(saveProgress(reef, { setItem: denied }), false);
console.log('PASS: independent course saves, exact roll resumption, scores, round restart and invalid or blocked storage.');
