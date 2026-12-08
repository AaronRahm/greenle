import assert from 'node:assert/strict';
import { COURSES, courseHole, TUNING as T, EXPERIENCE } from '../tuning.js';
import { H, setHole, height, gradient, simulate, newBall, strike, step } from '../physics.js';
import { newRound, recordHole, nextHole, roundTotal, roundComplete } from '../round.js';

assert.equal(COURSES.length,3);assert.ok(EXPERIENCE.celebrationDelay>=1);
const solutions=[];
for(const course of COURSES){
  const round=newRound(course.id);assert.equal(nextHole(round),false);
  for(let i=0;i<9;i++){
    const hole=courseHole(course.id,i);setHole(hole);
    assert.deepEqual(newBall().x,hole.start.x);assert.deepEqual(newBall().z,hole.start.z);
    for(const [x,z] of [[0,0],[1.7,-2.1],[-3,4],[5.6,8.2]]){
      const g=gradient(x,z),e=1e-5;
      assert.ok(Math.abs(g.x-(height(x+e,z)-height(x-e,z))/(2*e))<1e-6);
      assert.ok(Math.abs(g.z-(height(x,z+e)-height(x,z-e))/(2*e))<1e-6);
    }
    const direct=Math.atan2(H.cup.x-H.start.x,H.start.z-H.cup.z);
    const distance=Math.hypot(H.cup.x-H.start.x,H.cup.z-H.start.z);
    const estimate=(Math.sqrt(2*.85*distance)-T.minSpeed)/(T.maxSpeed-T.minSpeed);
    const powers=Array.from({length:56},(_,n)=>.32+n*.01).sort((a,b)=>Math.abs(a-estimate)-Math.abs(b-estimate));
    const offsets=Array.from({length:81},(_,n)=>(n-40)*.015).sort((a,b)=>Math.abs(a)-Math.abs(b));
    let winner;
    for(const power of powers){for(const offset of offsets){const ball=simulate(direct+offset,power);if(ball.holed){winner={course:course.id,hole:i+1,angle:direct+offset,power,seconds:ball.rollTime};break;}}if(winner)break;}
    assert.ok(winner,`No playable solution: ${course.id} ${i+1}`);
    assert.deepEqual(simulate(winner.angle,winner.power),simulate(winner.angle,winner.power));
    solutions.push(winner);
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
assert.equal(solutions.length,27);
console.log('PASS: all 27 holes can be holed; nine authored landforms; nine-hole scoring; no tenth hole; independent rounds; original straight line breaks downhill.');
