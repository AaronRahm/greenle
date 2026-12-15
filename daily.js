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

export function newDay(day,history={}) {
  return {day,hole:dailyHole(day),history,best:history[day]?.strokes??null,lie:null};
}

// Only store completed days. Keep the target with the score so a future
// change to a green won't change the stamp a player earned on it.
function keepBest(history,day,strokes,target) {
  if(!Number.isSafeInteger(day)||Math.abs(day)>1e8 ||
     !Number.isInteger(target)||target<2||target>4 ||
     !Number.isInteger(strokes)||strokes<1||strokes>target)return;
  if(!history[day] || strokes<history[day].strokes)history[day]={strokes,target};
}

function mergeHistory(history,data) {
  if(data.history && typeof data.history==='object'){
    for(const [date,entry] of Object.entries(data.history)){
      if(date===String(Number(date)))keepBest(history,Number(date),entry?.strokes,entry?.target);
    }
  }
  // The first daily version only kept a single dated best. Import it even
  // if the player first opens this version on a different day.
  if(Number.isSafeInteger(data.day) && data.best && !data.history?.[data.day]){
    keepBest(history,data.day,data.best,dailyHole(data.day).par);
  }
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
  if(result==='ace'||result==='made'){
    keepBest(state.history,state.day,lie.strokes,state.hole.par);
    state.best=state.history[state.day].strokes;
  }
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
  const history={};
  mergeHistory(history,data);
  const state={...newDay(day,history),welcomed:data.welcomed===true,unlocked,launched,
    resumeCourses:launched && data.resumeCourses===true};
  if(data.day===day) {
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
    mergeHistory(state.history,prior);
    state.best=state.history[state.day]?.strokes??null;
    const {day,best,history,lie,welcomed,unlocked,launched,resumeCourses}=state;
    storage.setItem(key,JSON.stringify({day,best,history,lie,welcomed,unlocked,launched,resumeCourses}));
    return true;
  } catch {return false;}
}
