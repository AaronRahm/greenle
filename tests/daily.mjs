import assert from 'node:assert/strict';
import {TUNING as T,dailyHole} from '../tuning.js';
import {localDay,dayLabel,newDay,loadDaily,saveDaily,dailyResult,recordDaily} from '../daily.js';
import {setHole,height,newBall,strike,step,turfResistance} from '../physics.js';
import {loadProgress,saveProgress} from '../progress.js';
import {newRound} from '../round.js';

const first=localDay(new Date(2026,11,14,0,0));
assert.equal(localDay(new Date(2026,11,14,23,59,59)),first);
assert.equal(localDay(new Date(2026,11,15)),first+1);
assert.equal(localDay(new Date(2026,2,9))-localDay(new Date(2026,2,8)),1);
assert.equal(localDay(new Date(2026,10,2))-localDay(new Date(2026,10,1)),1);
assert.equal(dayLabel(first),'Monday, December 14');

// Estimate pace from the height gain. Bisect the aim using the side on which
// the ball passes the pin. No solutions, assists or hints ship in game code.
function findAce({start:a,cup:b}) {
  const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),direct=Math.atan2(dx,-dz);
  const drag=turfResistance(a.x,a.z,dx,dz)+.12;
  const rise=height(b.x,b.z)-height(a.x,a.z);
  const speed=Math.sqrt(1.1+2*drag*d+2*T.gravity*rise);
  const estimate=Math.round(100*(speed-T.minSpeed)/(T.maxSpeed-T.minSpeed));
  for(const adjust of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,7,-7,8,-8]){
    const power=(estimate+adjust)/100;
    if(power<0||power>1)continue;
    let lo=-75,hi=75;
    while(lo<=hi){
      const tap=Math.round((lo+hi)/2),angle=direct+tap*T.aimTap;
      const ball=newBall();
      strike(ball,angle,power);
      while(ball.rolling && ball.rollTime<15 && (ball.x-b.x)*dx+(ball.z-b.z)*dz<0)step(ball);
      const error=((ball.x-b.x)*(-dz)+(ball.z-b.z)*dx)/d;
      if(Math.abs(error)<T.cupRadius)while(ball.rolling&&ball.rollTime<15)step(ball);
      if(ball.holed)return {ball,angle,strokes:1};
      if(error<0)lo=tap+1;else hi=tap-1;
    }
  }
}

const targets=new Set(),profiles=new Set();
let ace;
for(let day=first;day<first+365;day++){
  const hole=dailyHole(day);
  assert.deepEqual(hole,dailyHole(day));
  const {start,cup,par}=hole;
  assert.ok([2,3,4].includes(par));
  const length=Math.hypot(start.x-cup.x,start.z-cup.z);
  assert.ok(length>=[0,0,4.8,6.4,8][par] && length<=[0,0,6.6,8.2,9.8][par]);
  targets.add(par);setHole(hole);
  const profile=[height(1,2),height(-2,-1),height(0,0)].map(v=>v.toFixed(5)).join('/');
  assert.ok(!profiles.has(profile));profiles.add(profile);
  const win=findAce(hole);
  assert.ok(win,`No reachable ace for ${dayLabel(day)} · ${hole.name}`);
  ace??=win;
}
assert.deepEqual([...targets].sort(),[2,3,4]);
console.log('PASS: 365 distinct daily surfaces, appropriate targets and reachable aces at whole-percent power and aim taps.');

const entries=new Map(),storage={getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v)};
setHole(dailyHole(first));
const course={ball:newBall(),strokes:2,angle:.4,round:newRound('pines')};
saveProgress(course,storage);
const fresh=loadDaily(first,storage),limit=fresh.hole.par;
assert.equal(fresh.welcomed,false);
assert.equal(fresh.unlocked,false);
assert.equal(fresh.resumeCourses,false);
fresh.welcomed=true;
const miss={ball:newBall(),strokes:limit,angle:0};
assert.equal(dailyResult({...miss,strokes:limit-1},limit),null);
strike(miss.ball,.1,.2);step(miss.ball);
assert.equal(recordDaily(fresh,miss),null,'Wait for the last stroke to stop');
assert.ok(saveDaily(fresh,storage));
assert.deepEqual(loadDaily(first,storage).lie.ball,miss.ball);
for(let i=0;miss.ball.rolling&&i<5000;i++)step(miss.ball);
assert.equal(recordDaily(fresh,miss),'missed');
saveDaily(fresh,storage);
assert.equal(dailyResult(loadDaily(first,storage).lie,limit),'missed');
assert.equal(fresh.best,null);
assert.equal(recordDaily(fresh,{...ace,strokes:limit}),'made');
assert.equal(recordDaily(fresh,{...ace,strokes:2}),'made');
assert.equal(fresh.unlocked,false);
assert.equal(fresh.best,2);
assert.equal(recordDaily(fresh,{...miss,strokes:0}),null);
assert.equal(fresh.best,2);
saveDaily(fresh,storage);
const otherTab=loadDaily(first,storage);
assert.equal(recordDaily(fresh,ace),'ace');
saveDaily(fresh,storage);
const winner=loadDaily(first,storage);
assert.equal(winner.lie.phase,'holed');
assert.equal(winner.unlocked,true);
assert.equal(winner.launched,false);
winner.launched=true;winner.resumeCourses=true;saveDaily(winner,storage);
const tomorrow=loadDaily(first+1,storage);
assert.equal(tomorrow.welcomed,true);
assert.equal(tomorrow.unlocked,true);
assert.equal(tomorrow.resumeCourses,true);
assert.deepEqual(tomorrow.hole,newDay(first+1).hole);
assert.equal(tomorrow.best,null);
assert.equal(tomorrow.lie,null);
saveDaily(otherTab,storage);
assert.equal(loadDaily(first,storage).best,1);
assert.equal(loadDaily(first,storage).unlocked,true);
assert.equal(loadDaily(first,storage).launched,true);
assert.deepEqual(loadProgress(storage).sessions.get('pines').round,course.round);
assert.equal(loadProgress(storage).sessions.get('pines').strokes,2);
const blocked={getItem(){throw Error();},setItem(){throw Error();}};
assert.equal(saveDaily(fresh,blocked),false);
assert.equal(loadDaily(first,blocked).unlocked,false);
assert.equal(loadDaily(first,{getItem:()=>'{'}).lie,null);
assert.equal(loadDaily(first,{getItem:()=>'{"launched":true,"resumeCourses":true}'}).resumeCourses,false);
console.log('PASS: local midnight, retries, last-stroke result, best score, permanent ace unlock, independent course saves and storage recovery.');
