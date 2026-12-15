import {dailyHole} from './tuning.js';
import {restoreLie} from './progress.js';

const key='greenle:daily:v1', dayMs=86400000;

// Use local calendar fields, then count whole dates without 23/25-hour DST days.
export function localDay(date=new Date()) {
  return Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/dayMs;
}
export function dayLabel(day,short=false) {
  return new Date(day*dayMs).toLocaleDateString('en-US',{
    timeZone:'UTC',month:short?'short':'long',day:'numeric',weekday:short?undefined:'long'
  });
}

export function newDay(day) {
  return {day,hole:dailyHole(day),best:null,lie:null};
}

export function dailyResult({ball,strokes},target) {
  if(ball.rolling || !strokes)return null;
  if(ball.holed && strokes<=target)return strokes===1?'ace':'made';
  return strokes>=target?'missed':null;
}

export function recordDaily(state,lie) {
  state.lie=lie;
  const result=dailyResult(lie,state.hole.par);
  if(result==='ace')state.unlocked=true;
  if(result==='ace'||result==='made')state.best=Math.min(state.best??Infinity,lie.strokes);
  return result;
}

function read(storage) {
  try{return JSON.parse(storage.getItem(key))??{};}
  catch{return {};}
}

export function loadDaily(day=localDay(),storage) {
  let data={};
  try{data=read(storage??globalThis.localStorage);}catch{/* Private browsing. */}
  const unlocked=data.unlocked===true, launched=unlocked && data.launched===true;
  const state={...newDay(day),welcomed:data.welcomed===true,unlocked,launched,
    resumeCourses:launched && data.resumeCourses===true};
  if(data.day===day) {
    if(Number.isInteger(data.best) && data.best>0 && data.best<=state.hole.par)state.best=data.best;
    const lie=restoreLie(data.lie);
    if(lie && lie.strokes<=state.hole.par)recordDaily(state,lie);
  }
  return state;
}

export function saveDaily(state,storage) {
  try {
    storage??=globalThis.localStorage;
    // An older open tab must not undo a milestone or a better score.
    const prior=read(storage);
    state.unlocked ||= prior.unlocked===true;
    state.launched ||= state.unlocked && prior.launched===true;
    state.welcomed ||= prior.welcomed===true;
    if(prior.day===state.day && Number.isInteger(prior.best) && prior.best>0 &&
       prior.best<=state.hole.par)state.best=Math.min(prior.best,state.best??Infinity);
    const {day,best,lie,welcomed,unlocked,launched,resumeCourses}=state;
    storage.setItem(key,JSON.stringify({day,best,lie,welcomed,unlocked,launched,resumeCourses}));
    return true;
  } catch {return false;}
}
