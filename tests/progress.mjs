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
assert.equal(loadProgress(storage).bests.size, 0);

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
assert.equal(loadProgress(storage).bests.get('arctic'),18);
setHole(courseHole('arctic', 0));
saveProgress({ round: newRound('arctic'), ball: newBall(), strokes: 0, angle: 0 }, storage);
assert.equal(roundTotal(read('arctic').round), 0);
assert.equal(loadProgress(storage).bests.get('arctic'),18);
assert.deepEqual(read('reef').ball, reef.ball);

// Earlier releases used Pinehaven's nine layouts for every environment.
// Keep the card and the live lie when those saves meet a redesigned hole.
for (const id of ['reef','arctic']) {
  const card = newRound(id);
  recordHole(card, 2);
  nextHole(card);
  const hole = courseHole(id, card.holeIndex);
  const original = courseHole('pines', card.holeIndex);
  const c=Math.cos(hole.rotation), s=Math.sin(hole.rotation);
  const rotate=({x,z})=>({x:x*c-z*s,z:x*s+z*c});
  setHole({...original, start:rotate(original.start), cup:rotate(original.cup), rotation:hole.rotation});
  const old = { round:card, ball:newBall(), angle:hole.rotation, strokes:0 };
  const legacy = { getItem:key=>key.endsWith(':'+id) ? JSON.stringify(old) : null };
  const restore = ()=>loadProgress(legacy).sessions.get(id);
  const fresh = restore();
  assert.deepEqual(fresh.round,card);
  assert.equal(fresh.ball.x,hole.start.x);
  assert.equal(fresh.ball.z,hole.start.z);
  assert.equal(fresh.angle,Math.atan2(hole.cup.x-hole.start.x,hole.start.z-hole.cup.z));
  old.strokes=1;
  old.ball.x=.45;
  old.ball.z=1.6;
  const active=restore();
  assert.equal(active.strokes,1);
  assert.deepEqual(active.ball,old.ball);
  assert.equal(active.angle,Math.atan2(hole.cup.x-old.ball.x,old.ball.z-hole.cup.z));
  const inMotion = { ...old.ball, rolling:true, vx:.25, vz:-1 };
  old.ball=inMotion;
  assert.deepEqual(restore().ball,inMotion);
  recordHole(card,1);
  old.ball={ ...newBall(), ...rotate(original.cup), holed:true };
  const finished=restore();
  assert.equal(finished.phase,'holed');
  assert.deepEqual(finished.round,card);
  assert.equal(finished.ball.x,hole.cup.x);
  assert.equal(finished.ball.z,hole.cup.z);
  // A current save keeps the player's actual selected angle on reload.
  const current={...active,angle:.73};
  saveProgress(current,storage);
  assert.equal(read(id).angle,current.angle);
  assert.deepEqual(read(id).ball,current.ball);
}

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
console.log('PASS: legacy layout migration, independent saves, exact roll resumption, scores, restart and invalid or blocked storage.');

// Records belong to a finished course even after its live session is replaced.
function finish(id,strokes) {
  const round=newRound(id);
  do { recordHole(round,strokes); } while(nextHole(round));
  const hole=courseHole(id,8);
  return {round,ball:{...newBall(),...hole.cup,holed:true},strokes,angle:0};
}
const ninth=finish('pines',2);
ninth.round.scores[8]=null;
ninth.ball.holed=false;
saveProgress(ninth,storage);
assert.equal(loadProgress(storage).bests.has('pines'),false);
const records=loadProgress(storage).bests;
saveProgress(finish('pines',2),storage,records);
assert.equal(records.get('pines'),18);
saveProgress(finish('pines',3),storage);
assert.equal(loadProgress(storage).bests.get('pines'),18);
saveProgress(finish('pines',1),storage);
saveProgress(finish('pines',2),storage,records);
assert.equal(records.get('pines'),9,'An older tab must respect a lower record');
saveProgress(finish('reef',3),storage);
assert.deepEqual(Object.fromEntries(loadProgress(storage).bests),{pines:9,reef:27,arctic:18});
entries.delete('greenle:course-play:v1:reef:best');
assert.equal(loadProgress(storage).bests.get('reef'),27,'Recover a pre-record completed round');
entries.set('greenle:course-play:v1:reef','invalid');
assert.equal(loadProgress(storage).bests.get('reef'),27,'The record survives a damaged active save');
entries.set('greenle:course-play:v1:reef:best','8');
assert.equal(loadProgress(storage).bests.has('reef'),false,'Reject impossible totals');
const memory=new Map();
assert.equal(saveProgress(finish('reef',2),{getItem:denied},memory),false);
assert.equal(memory.get('reef'),18);
console.log('PASS: independent nine-hole bests, improved and higher totals, old saves, new rounds and blocked storage.');
