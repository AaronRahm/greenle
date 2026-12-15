import assert from 'node:assert/strict';
import {localDay,newDay,loadDaily,saveDaily,recordDaily} from '../daily.js';
import {flag,monday,stats,week,shareText} from '../scorecard.js';
import {newBall} from '../physics.js';

const first=localDay(new Date(2026,11,14));
const local='http://127.0.0.1:4173/', hosted='https://example.org/greenle/';
const entries=new Map();
const storage={getItem:key=>entries.get(key),setItem:(key,value)=>entries.set(key,value)};
const win=(state,strokes)=>recordDaily(state,{ball:{...newBall(),holed:true},angle:0,strokes});
const empty={current:0,longest:0,wins:0,aces:0};
const game=loadDaily(first,storage);
assert.deepEqual(stats(game),empty);
assert.equal(shareText(game,local),'');
assert.equal(game.hole.par,4);
assert.equal(monday(first),first);
assert.equal(monday(first+6),first);
assert.equal(monday(first+7),first+7);
assert.equal(week(game).length,7);
assert.deepEqual(week(game).map(slot=>slot.label),['Mon','Tue','Wed','Thu','Fri','Sat','Sun']);

recordDaily(game,{ball:newBall(),angle:0,strokes:4});
assert.deepEqual(stats(game),empty);
assert.match(shareText(game,local),/X\/4 strokes\n⬜⬜⬜⬜⬜⬜⬜/);
win(game,4);
assert.equal(flag(game.history[first]),'green');
assert.deepEqual(stats(game),{current:1,longest:1,wins:1,aces:0});
assert.ok(saveDaily(game,storage));
const stale=loadDaily(first,storage);
win(game,3);
assert.equal(flag(game.history[first]),'blue');
win(game,2);
win(game,4);
assert.equal(game.best,2);
assert.deepEqual(stats(game),{current:1,longest:1,wins:1,aces:0});
assert.equal(shareText(game,hosted+'index.html?debug=true#private'),
  'Greenle #1 🌲 · Dec 14\nPinehaven · Timberline\n⛳ 2/4 strokes · 🔥 1-day streak\n🟦⬜⬜⬜⬜⬜⬜\n'+hosted);
assert.match(shareText(game,local),/https:\/\/github.com\/AaronRahm\/greenle$/);
win(game,1);
win(game,1);
recordDaily(game,{ball:newBall(),angle:0,strokes:0});
assert.equal(flag(game.history[first]),'gold');
assert.deepEqual(stats(game),{current:1,longest:1,wins:1,aces:1});
assert.match(shareText(game,local),/1\/4 strokes · 🔥 1-day streak\n🟨⬜⬜⬜⬜⬜⬜/);
saveDaily(game,storage);
saveDaily(stale,storage);
assert.equal(loadDaily(first,storage).best,1);
assert.equal(loadDaily(first,storage).unlocked,true);
console.log('PASS: one daily flag, green/blue/gold upgrades, failed attempts, retry protection, sharing and stale saves.');

const next=loadDaily(first+1,storage);
assert.equal(stats(next).current,1);
assert.equal(next.best,null);
assert.equal(shareText(next,local),'');
assert.equal(stats(loadDaily(first+2,storage)).current,0);
win(next,3);
Object.assign(next,newDay(first+2,next.history));
win(next,1);
assert.equal(stats(next).current,3);
assert.equal(week(next)[1].color,'green');
assert.match(shareText(next,hosted),/Greenle #3 .*\n.*\n.*3-day streak\n🟨🟩🟨⬜⬜⬜⬜/);

for(let i=3;i<=7;i++){
  Object.assign(next,newDay(first+i,next.history));
  win(next,next.hole.par);
}
assert.deepEqual(stats(next),{current:8,longest:8,wins:8,aces:2});
assert.deepEqual(week(next).map(d=>d.color),['green',...Array(6).fill('blank')]);
assert.equal(week(next,first).filter(d=>d.score).length,7);
saveDaily(next,storage);
const afterSkip=loadDaily(first+9,storage);
assert.deepEqual(stats(afterSkip),{current:0,longest:8,wins:8,aces:2});
win(afterSkip,1);
assert.deepEqual(stats(afterSkip),{current:1,longest:8,wins:9,aces:3});
assert.equal(stats(loadDaily(first+2,storage)).wins,3,'Never count or share future scores');
assert.ok(week(loadDaily(first+2,storage)).slice(3).every(slot=>!slot.score));
for(const [year,month,date] of [[2026,11,31],[2027,2,14],[2027,10,7],[2028,1,29]]){
  const end=localDay(new Date(year,month,date));
  const start=localDay(new Date(year,month,date+1));
  const day=newDay(end);win(day,1);
  Object.assign(day,newDay(start,day.history));win(day,1);
  assert.equal(stats(day).current,2);
}
console.log('PASS: calendar streaks, full weeks, skipped days, year, DST and leap day boundaries.');

// Upgrade a daily v1 record even when the last played date is in a past week.
const v1={day:first,best:2,welcomed:true,unlocked:true,launched:true,resumeCourses:true};
const imported=loadDaily(first+8,{getItem:()=>JSON.stringify(v1)});
assert.deepEqual(imported.history[first],{strokes:2,target:4});
assert.equal(imported.resumeCourses,true);
assert.equal(imported.best,null);
assert.equal(stats(imported).longest,1);
const corrupt={history:{nonsense:{strokes:1,target:4},[first]:{strokes:0,target:2},[first+1]:{strokes:7,target:4},[first+2]:null}};
assert.deepEqual(stats(loadDaily(first+3,{getItem:()=>JSON.stringify(corrupt)})),empty);
assert.equal(saveDaily(imported,{setItem(){throw Error();}}),false);
assert.equal(stats(imported).wins,1);
console.log('PASS: prior daily best migration, separate Free Play state and invalid or blocked storage.');
