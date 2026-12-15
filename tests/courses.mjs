import assert from 'node:assert/strict';
import { COURSES, courseHole, TUNING as T, EXPERIENCE } from '../tuning.js';
import { H, setHole, height, gradient, simulate, newBall, strike, step, turfResistance } from '../physics.js';
import { newRound, recordHole, nextHole, roundTotal, roundComplete } from '../round.js';

assert.equal(COURSES.length,3);assert.ok(EXPERIENCE.celebrationDelay>=1);
// Compare actual relief in course coordinates. Changing decorations, names,
// pins, or the orientation of the entire course cannot pass this check.
function terrainProfile(rotation) {
  const c=Math.cos(rotation),s=Math.sin(rotation), samples=[];
  for(const x of [-2,0,2]) for(const z of [-4,-2,0,2,4]) {
    samples.push(Math.round(1000*(height(c*x-s*z,s*x+c*z)-height(0,0))));
  }
  return samples.join(',');
}

// Start the search near the energy needed to reach the cup. Snap to whole
// percent power and aim taps so the solutions are reachable with the controls.
function findPutt(direct,distance) {
  const drag=turfResistance(H.start.x,H.start.z,Math.sin(direct),-Math.cos(direct));
  const rise=height(H.cup.x,H.cup.z)-height(H.start.x,H.start.z);
  const speed=Math.sqrt(Math.max(0,1+2*distance*(drag+.12)+2*T.gravity*rise));
  const estimate=(speed-T.minSpeed)/(T.maxSpeed-T.minSpeed);
  const powers=Array.from({length:101},(_,n)=>n/100).sort((a,b)=>Math.abs(a-estimate)-Math.abs(b-estimate));
  const taps=Array.from({length:151},(_,n)=>n-75).sort((a,b)=>Math.abs(a)-Math.abs(b));
  for(const power of powers) for(const count of taps){
    const angle=direct+count*T.aimTap;
    if(simulate(angle,power).holed) return {angle,power};
  }
}

const profiles=new Set(),names=new Set();
const distances=Array.from({length:9},()=>new Set());
for(const course of COURSES){
  assert.equal(course.holes.length,9);
  const round=newRound(course.id);assert.equal(nextHole(round),false);
  for(let i=0;i<9;i++){
    const hole=courseHole(course.id,i);setHole(hole);
    const profile=terrainProfile(hole.rotation);
    assert.ok(!profiles.has(profile),`Repeated terrain at ${course.id} ${i+1}`);
    profiles.add(profile);
    assert.ok(hole.name && hole.read && !names.has(hole.name));
    names.add(hole.name);
    for(const p of [hole.start,hole.cup]){
      assert.ok(Math.hypot(p.x/7.9,p.z/10.8)<.89,'Start and pin must be inside the fringe');
    }
    assert.deepEqual(newBall().x,hole.start.x);assert.deepEqual(newBall().z,hole.start.z);
    for(const [x,z] of [[0,0],[1.7,-2.1],[-3,4],[5.6,8.2]]){
      const g=gradient(x,z),e=1e-5;
      assert.ok(Math.abs(g.x-(height(x+e,z)-height(x-e,z))/(2*e))<1e-6);
      assert.ok(Math.abs(g.z-(height(x,z+e)-height(x,z-e))/(2*e))<1e-6);
    }
    const direct=Math.atan2(H.cup.x-H.start.x,H.start.z-H.cup.z);
    const distance=Math.hypot(H.cup.x-H.start.x,H.cup.z-H.start.z);
    distances[i].add(distance.toFixed(1));
    const winner=findPutt(direct,distance);
    assert.ok(winner,`No playable solution: ${course.id} ${i+1}`);
    assert.deepEqual(simulate(winner.angle,winner.power),simulate(winner.angle,winner.power));
    const miss=simulate(direct,.5);assert.ok(!miss.rolling,'Putt must settle');
    assert.ok(Math.abs(miss.x)<=T.halfWidth && Math.abs(miss.z)<=T.halfLength);
    if(!miss.holed){assert.equal(strike(miss,Math.atan2(H.cup.x-miss.x,miss.z-H.cup.z),.1),true);for(let n=0;n<14400&&miss.rolling;n++)step(miss);assert.ok(!miss.rolling);}
    recordHole(round,i%3+1);recordHole(round,i%3+1);assert.equal(roundTotal(round),Array.from({length:i+1},(_,n)=>n%3+1).reduce((a,b)=>a+b));
    assert.equal(nextHole(round),i<8);
    console.log(`PASS ${course.name} ${i+1}: playable, deterministic, gradient correct, recoverable, score advances once.`);
  }
  assert.ok(roundComplete(round));assert.equal(roundTotal(round),18);assert.equal(round.holeIndex,8);
}
setHole(courseHole('pines',0));const straight=simulate(0,.52);assert.equal(straight.holed,false);assert.ok(straight.x<-.15,'Straight putt must break downhill');
assert.throws(()=>courseHole('pines',9),RangeError);assert.throws(()=>newRound('missing'),RangeError);
const isolated=newRound('reef');assert.equal(roundTotal(isolated),0);
assert.equal(profiles.size,27);
for(const starts of distances)assert.equal(starts.size,3,'Same-number holes should offer different distances');
console.log('PASS: 27 distinct, playable greens, nine-hole scoring, independent rounds and downhill opening break.');
