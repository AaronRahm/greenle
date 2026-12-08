import assert from 'node:assert/strict';
import { newBall, simulate, strike, step, height, gradient, grainDirection, turfResistance, turfLift } from '../physics.js';
import { TUNING as T } from '../tuning.js';

const straight=simulate(0,.4);
assert(straight.x<-.5 && !straight.holed && !straight.rolling);
assert(straight.rollTime<4.5 && straight.travel<5, '40% putt should settle promptly, not coast across the green');
const winner=simulate(.155,.61);
assert(winner.holed,'The opening putt must remain holeable');
assert.deepEqual(winner,simulate(.155,.61));
const fast={...newBall(),x:0,z:-2.99,vx:0,vz:-2,rolling:true};step(fast);assert(!fast.holed);
const slow={...newBall(),x:0,z:-2.99,vx:0,vz:-.4,rolling:true};step(slow);assert(slow.holed);
const b=newBall();assert(strike(b,0,.4));assert(!strike(b,1,1));
let longest=0;
for(let a=-Math.PI;a<Math.PI;a+=.3){
  const miss=simulate(a,1);
  assert(Math.abs(miss.x)<T.halfWidth&&Math.abs(miss.z)<T.halfLength);
  assert(!miss.rolling&&Number.isFinite(miss.travel));
  longest=Math.max(longest,miss.rollTime);
}
assert(longest<15,'Even full-power misses must settle without a long crawl');
assert(strike(straight,0,.2));
assert.deepEqual(newBall(),{x:0,z:4,vx:0,vz:0,rolling:false,holed:false,travel:0,rollTime:0,cupEntry:null});
console.log('PASS: faster settling, downhill break, uphill hole, deterministic roll, cup speed, input guard, recoverable misses, re-putt and reset lie.');

for(const [x,z] of [[0,4],[2,-3],[6,9],[-6,-9]]) {
  const epsilon=1e-5,g=gradient(x,z);
  assert(Math.abs(g.x-(height(x+epsilon,z)-height(x-epsilon,z))/(2*epsilon))<1e-6);
  assert(Math.abs(g.z-(height(x,z+epsilon)-height(x,z-epsilon))/(2*epsilon))<1e-6);
}
assert(height(4,0)>height(0,0)&&height(0,0)>height(-4,0));
const grain=grainDirection();
const withGrain=turfResistance(0,0,grain.x,grain.z);
const across=turfResistance(0,0,-grain.z,grain.x);
const against=turfResistance(0,0,-grain.x,-grain.z);
assert(withGrain<across&&across<against);
assert(turfResistance(7.8,0,grain.x,grain.z)>withGrain);
function shortRoll(vz){
  const ball={...newBall(),x:0,z:0,vx:0,vz,rolling:true};
  for(let i=0;i<240*10&&ball.rolling;i++)step(ball);
  assert(!ball.rolling);return ball;
}
const downNap=shortRoll(1.8),upNap=shortRoll(-1.8);
assert(downNap.travel>upNap.travel*1.2,'Matching-speed rolls should travel farther with the grain');
const chatter=newBall();strike(chatter,.15,.6);let peak=0;
while(chatter.rolling){step(chatter);const lift=turfLift(chatter);assert(lift>=0&&lift<=T.turfHopHeight);assert.equal(lift,turfLift(chatter));peak=Math.max(peak,lift);}
assert(peak>0&&turfLift(chatter)===0);
assert.equal(turfLift({...newBall(),rolling:true,travel:1,vx:.03}),0);
console.log('PASS: terrain gradients, directional grain, fringe drag and bounded deterministic turf chatter that disappears at rest.');
console.log(JSON.stringify({straight40PercentSeconds:simulate(0,.4).rollTime,longestFullPowerSeconds:longest,withGrainTravel:downNap.travel,againstGrainTravel:upNap.travel},null,2));
