import assert from 'node:assert/strict';
import { TUNING as T } from '../tuning.js';
import { cupEntryForSegment, height, newBall, step, strike } from '../physics.js';
import { cupDropPose } from '../cup-animation.js';

const {x:cx,z:cz}=T.cup;
function sweep(offset,speed){return cupEntryForSegment(cx+offset,cz+.4,cx+offset,cz-.4,speed);}
assert(sweep(0,1.4),'A moving centre pass must count, even if no sampled point lands inside the opening');
assert(sweep(T.cupRadius*.6,1.4),'A moderately off-centre pass must count at reasonable pace');
assert(sweep(T.cupRadius*.95,.6),'Slow lip entries must not require stopping exactly on the centre');
assert(!sweep(0,3),'A genuinely over-hit ball must still run past');
assert(!sweep(T.cupRadius*.95,1.4),'A fast glancing edge pass should not be magnetically captured');
assert(!sweep(T.cupRadius+.001,.2),'A ball outside the opening must remain a miss');
assert(cupEntryForSegment(cx+.04,cz+.03,cx+.04,cz+.03,0),'A stationary ball already over the opening drops');
assert(!cupEntryForSegment(cx,cz+.3,cx,cz+.2,.2),'A ball that has not reached the opening stays in play');

// This real rolling pass missed before the fix, despite getting within 8.2 mm
// of the cup centre. It now captures while moving, without needing to stop.
const moving={...newBall(),x:cx,z:cz+.3,vz:-1.35,rolling:true};
for(let i=0;i<240*5 && moving.rolling;i++)step(moving);
assert(moving.holed&&moving.cupEntry.speed>.95);
assert(Math.hypot(moving.cupEntry.x-cx,moving.cupEntry.z-cz)>.05);
assert(!strike(moving,0,.5),'Capture commits the result so another input cannot add a shot during the drop');
const entry=sweep(T.cupRadius*.5,1.3);
assert(Math.abs(Math.hypot(entry.x-cx,entry.z-cz)-T.cupRadius)<1e-9);

const first=cupDropPose(entry,0),middle=cupDropPose(entry,T.cupDropDuration*.5),last=cupDropPose(entry,T.cupDropDuration);
assert.equal(first.x,entry.x);assert.equal(first.z,entry.z);
assert.equal(first.y,height(entry.x,entry.z)+T.ballRadius);
assert(first.visible&&!first.complete);
assert(middle.visible&&middle.y<first.y);
assert(Math.hypot(middle.x-cx,middle.z-cz)<Math.hypot(first.x-cx,first.z-cz));
assert(last.complete&&!last.visible&&last.y<height(cx,cz));
assert.equal(last.x,cx);assert.equal(last.z,cz);
let previousY=first.y;
for(let t=0;t<=T.cupDropDuration;t+=.01){const pose=cupDropPose(entry,t);assert(pose.y<=previousY+1e-12);previousY=pose.y;}
assert.deepEqual(newBall().cupEntry,null,'Reset must discard any previous cup entry');
assert(Math.abs(T.cupRadius/.105-1.05)<1e-12);
assert(Math.abs(T.flagHeight/1.4-1.15)<1e-12);
assert(Math.abs(T.flagClothHeight/.23-1.15)<1e-12);
console.log('PASS: moving, swept and off-centre cup entries; sensible fast misses; original reported failure; committed capture; continuous drop pose; reset; exact 5% cup and 15% flag increases.');
