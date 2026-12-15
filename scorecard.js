import {dailyResult,dayLabel} from './daily.js';

// Day 1 is the first daily challenge in Git history, December 14, 2026.
const dayOne=Date.UTC(2026,11,14)/86400000;
const repository='https://github.com/AaronRahm/greenle';
const weekdays=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const squares={green:'🟩',blue:'🟦',gold:'🟨',blank:'⬜'};
const descriptions={green:'On target',blue:'Under target',gold:'Hole in one',blank:'No flag'};

export function flag(score){
  if(!score)return 'blank';
  if(score.strokes===1)return 'gold';
  return score.strokes<score.target?'blue':'green';
}

// Calendar ordinals count from a Thursday. Weeks begin on Monday.
export function monday(day){
  return day-((day+3)%7+7)%7;
}

export function stats({day,history}){
  const wins=Object.keys(history).map(Number).filter(d=>d<=day).sort((a,b)=>a-b);
  let longest=0,run=0,previous,aces=0;
  for(const d of wins){
    run=d===previous+1?run+1:1;
    longest=Math.max(longest,run);
    if(history[d].strokes===1)aces++;
    previous=d;
  }
  // Give players the whole of today to extend yesterday's streak.
  return {current:previous>=day-1?run:0,longest,wins:wins.length,aces};
}

export function week({day,history},start=monday(day)){
  return weekdays.map((label,i)=>{
    const date=start+i, score=date<=day?history[date]:null;
    return {label,date,score,color:flag(score)};
  });
}

function shareLink(address){
  // A development address won't work for friends. Use the public project
  // until the game is hosted, and never include a query string or fragment.
  const url=new URL('.',address);
  const host=url.hostname;
  if(url.protocol!=='https:'||!host.includes('.')||host.endsWith('.local')||
      host.endsWith('.localhost')||/^\d+\.\d+\.\d+\.\d+$/.test(host))return repository;
  return url.origin+url.pathname;
}

function challengeLabel(day){
  return day>=dayOne?`Greenle #${day-dayOne+1}`:'Greenle';
}

export function shareText(state,address){
  const {day,history,hole,lie}=state, score=history[day];
  if(!score && (!lie || dailyResult(lie,hole.par)!=='missed'))return '';
  const {current}=stats(state);
  const streak=current?` · 🔥 ${current}-day streak`:'';
  const result=score?`${score.strokes}/${score.target} strokes`:`X/${hole.par} strokes`;
  return [
    `${challengeLabel(day)} 🌲 · ${dayLabel(day,true)}`,
    `Pinehaven · ${hole.name}`,
    `⛳ ${result}${streak}`,
    week(state).map(slot=>squares[slot.color]).join(''),
    shareLink(address)
  ].join('\n');
}

function weekLabel(start){
  const format=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  return format.formatRange(new Date(start*86400000),new Date((start+6)*86400000));
}

function daySlot({date,label,score,color},today,animate){
  const slot=document.createElement('li');
  const isToday=date===today;
  slot.className=color;
  if(isToday)slot.setAttribute('aria-current','date');
  if(isToday && animate && score)slot.classList.add('imprint');
  const tally=score?`${score.strokes}/${score.target}`:'–';
  const details=score?`${descriptions[color]}, ${score.strokes} of ${score.target} strokes`:
    date>today?'Coming up':isToday?'Play today to earn a flag':'No flag';
  slot.title=`${dayLabel(date)} · ${details}`;
  slot.setAttribute('aria-label',slot.title);
  slot.style.setProperty('--tilt',`${(date*17)%13-6}deg`);
  slot.innerHTML=`<span>${label} ${new Date(date*86400000).getUTCDate()}</span>
    <div class="seal" aria-hidden="true">${score?'<svg viewBox="0 0 60 60"><use href="#flagStamp"/></svg>':''}</div>
    <strong>${tally}</strong>`;
  return slot;
}

export function createScorecard(state){
  const $=id=>document.getElementById(id);
  let start,copyTimer;
  function preview(open){
    $('shareText').hidden=!open;
    $('previewResult').textContent=open?'Hide text':'Preview text';
    $('previewResult').setAttribute('aria-expanded',open);
    if(open){
      $('shareText').focus();
      $('shareText').select();
    }
  }
  function draw(animate=false){
    const thisWeek=monday(state.day);
    const days=week(state,start);
    const records=stats(state);
    $('weekDates').textContent=weekLabel(start);
    $('weekTally').textContent=`${days.filter(d=>d.score).length} / 7`;
    $('weekDays').replaceChildren(...days.map(d=>daySlot(d,state.day,animate)));
    $('earlierWeek').disabled=!Object.keys(state.history).some(d=>Number(d)<start);
    $('laterWeek').disabled=start>=thisWeek;
    $('weekNav').hidden=$('earlierWeek').disabled && $('laterWeek').disabled;
    $('currentRun').textContent=records.current;
    $('longestRun').textContent=records.longest;
    $('daysWon').textContent=records.wins;
    $('aces').textContent=records.aces;
    clearTimeout(copyTimer);
    preview(false);
    $('shareButtonText').textContent='Share result';
    $('shareStatus').textContent='';
    $('shareText').value=start===thisWeek?shareText(state,location.href):'';
    $('previewResult').hidden=$('shareResult').hidden=!$('shareText').value;
    $('shareLabel').textContent=start!==thisWeek?'Viewing a past week':
      state.best?`${challengeLabel(state.day)} · Best ${state.best}/${state.hole.par}`:
      $('shareResult').hidden?'Finish within today’s target to earn a flag.':`${challengeLabel(state.day)} · Try again for a flag`;
    $('thisWeek').hidden=start===thisWeek;
  }
  $('earlierWeek').onclick=()=>{start-=7;draw();};
  $('laterWeek').onclick=()=>{start+=7;draw();};
  $('thisWeek').onclick=()=>{start=monday(state.day);draw();};
  $('previewResult').onclick=()=>preview($('shareText').hidden);
  $('shareResult').onclick=async()=>{
    const text=$('shareText').value;
    if(!text)return;
    clearTimeout(copyTimer);
    try{
      await navigator.clipboard.writeText(text);
      $('shareButtonText').textContent='Copied!';
      $('shareStatus').textContent='Ready to paste';
      copyTimer=setTimeout(()=>{
        $('shareButtonText').textContent='Share result';
        $('shareStatus').textContent='';
      },3200);
    }catch{
      $('shareButtonText').textContent='Share result';
      $('shareStatus').textContent='Select and copy the text below.';
      preview(true);
    }
  };
  return {
    show(earned){
      start=monday(state.day);
      draw(earned && $('motion').checked);
    }
  };
}
