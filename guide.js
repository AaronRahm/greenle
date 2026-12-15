import {dayLabel,dailyResult} from './daily.js';
import {createScorecard} from './scorecard.js';

// Native modal focus keeps keyboard strokes and camera gestures off the green.
export function createGuide(state,{play,retry,launch,explore}) {
  const $=id=>document.getElementById(id), dialog=$('story');
  const card=createScorecard(state);
  let completed;
  function finish(action) {
    dialog.close();
    action();
  }
  function show(page,earned=false) {
    const weekly=page==='weekly';
    const withCard=weekly||['ace','made','missed'].includes(page);
    $('weekCard').hidden=!withCard;
    $('weekClose').hidden=!weekly;
    dialog.setAttribute('aria-labelledby',weekly?'weekTitle':'storyTitle');
    dialog.setAttribute('aria-describedby',weekly?'weekDates':'storyBody');
    if(withCard)card.show(earned);
    if(weekly){
      dialog.className='weekly';
      dialog.showModal();
      dialog.scrollTop=0;
      $('weekTitle').focus({preventScroll:true});
      return;
    }
    const {hole,day,unlocked,best,launched}=state;
    const space=['ace','invite','tour'].includes(page);
    const target=`<b>${hole.par} strokes</b>`;
    const dailyLabel=`Pinehaven · ${dayLabel(day,true)}`;
    const playAction=['I know how',()=>finish(play)];
    const tutorial=['How to play',()=>show('read')];
    const replay=['Replay daily',()=>finish(retry)];
    const fly=['Launch Free Play',()=>finish(launch)];
    const free=['Free Play',()=>launched?finish(explore):show('invite')];
    const bestText=best?`Your best today is <b>${best} ${best===1?'stroke':'strokes'}</b>.`:'';
    let label=dailyLabel, title, body, actions,extra;
    const result=state.lie && dailyResult(state.lie,hole.par);
    completed=Boolean(result);
    switch(page) {
      case 'welcome':
        title='<em>Welcome to</em>Greenle<span>.</span>';
        body=`One new green every day. Finish in ${target} or fewer. A <b>hole in one</b> unlocks Free Play.<p class="question">Know how to play?</p>`;
        actions=[tutorial,playAction];
        break;
      case 'read':
        label='Field guide · 1 of 2';
        title='Read the green<span>.</span>';
        body=`<p>The line shows where you aim. Gravity pulls the ball downhill, so aim a little uphill to allow for the curve.</p>
          <p>Drag to look around in <b>Keys</b> mode. Press <b>C</b> for contours and <b>G</b> to see the grass grain. The ball rolls farther with the grain.</p>
          Press <b>H</b> to return behind the ball.`;
        actions=[['How to putt',()=>show('putt')],['Back',()=>show('welcome')]];
        break;
      case 'putt':
        label='Field guide · 2 of 2';
        title='Pick your pace<span>.</span>';
        body=`<p><b>Keys</b> &nbsp; Aim with ← →. Hold ↓ to build power, then release to strike. Press Esc to cancel.</p>
          <p><b>Pointer</b> &nbsp; Tap a line on the green, set the slider and hit Putt. Or pull back from the ball and release.</p>
          You have ${target} today. Press <b>R</b> to retry or <b>W</b> for your weekly scorecard. Meet the target each day to build a streak.`;
        actions=[['Play today’s green',()=>finish(play)],['Back',()=>show('read')]];
        break;
      case 'locked':
        label='Daily Greenle';
        title='One perfect putt<span>.</span>';
        body=`<p>Sink the ball on your <b>first stroke</b> to unlock all three courses in Free Play.</p>
          Press <b>R</b> to retry today’s green. Your best score stays on the card.`;
        actions=[['Back to the green',()=>finish(play)],tutorial];
        break;
      case 'made':
        label=`Daily complete · ${dayLabel(day,true)}`;
        title='Beautifully read<span>.</span>';
        body=`<p>You finished ${hole.name} in <b>${state.lie.strokes} of ${hole.par} strokes</b>. ${bestText}</p>`+
          (unlocked?'Come back tomorrow for a new green.':'Try for a <b>hole in one</b> to unlock Free Play. You can retry until midnight.');
        actions=unlocked?[free,replay]:[['Try for a hole in one',replay[1]]];
        break;
      case 'missed':
        title='Another look<span>?</span>';
        body=`<p>That was the last of today’s ${target}. Start fresh on the same green. ${bestText}</p><b>${hole.name}</b> · ${hole.read}`;
        actions=[['Try again',replay[1]]];
        if(unlocked)actions.push(free);
        break;
      case 'ace':
      case 'invite':
        label=launched?'Daily complete':'Free Play unlocked';
        title=page==='ace'?'Hole in one<span>!</span>':'Ready for lift-off<span>?</span>';
        body=(page==='ace'?`<p>You aced <b>${hole.name}</b> on your first stroke. All three courses are yours to explore.</p>`:'Your hole in one unlocked three courses. Take a flight from Pinehaven to the globe.')+
          (launched?'Ready for another trip?':'<p class="question">Know how Free Play works?</p>');
        actions=launched?[fly,replay]:[fly,['Show me around',()=>show('tour')]];
        if(!launched)extra=completed?replay:['Stay on the green',()=>finish(play)];
        break;
      case 'tour':
        label='Free Play · Field guide';
        title='A world of greens<span>.</span>';
        body=`<p>Drag the globe or tap a course card to pick a destination. Press <b>Play</b> for nine greens with no stroke limit. Lower scores win.</p>
          <p>Press <b>N</b> after sinking a putt to advance. Each course remembers your spot in this browser.</p>
          Press <b>E</b> to switch courses or return to Daily Greenle from the globe.`;
        actions=[fly,['Back',()=>show(result==='ace'?'ace':'invite')]];
        break;
    }
    dialog.className=space?'space':page==='welcome'?'welcome':'';
    dialog.classList.toggle('with-card',withCard);
    $('storyLabel').textContent=label;
    $('storyTitle').innerHTML=title;
    $('storyBody').innerHTML=body;
    $('storyActions').replaceChildren(...actions.map(([label,action],i)=>{
      const button=document.createElement('button');
      if(!i)button.className='primary';
      button.textContent=label;button.onclick=action;
      return button;
    }));
    $('storyExtra').hidden=!extra;
    if(extra){$('storyExtra').textContent=extra[0];$('storyExtra').onclick=extra[1];}
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    $('storyTitle').focus({preventScroll:true});
  }
  $('weekClose').onclick=()=>dialog.close();
  dialog.oncancel=e=>{
    if(dialog.classList.contains('weekly'))return;
    e.preventDefault();
    if(!completed)finish(play);
  };
  dialog.onkeydown=e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
    if(dialog.classList.contains('weekly')){
      if(e.key.toLowerCase()==='w'){e.preventDefault();dialog.close();}
      return;
    }
    if(e.target.matches('textarea'))return;
    if(e.key.toLowerCase()==='r' && completed){e.preventDefault();finish(retry);}
    if(e.key.toLowerCase()==='e' && state.unlocked && completed){
      e.preventDefault();finish(state.launched?explore:launch);
    }
  };
  return {show,get open(){return dialog.open;}};
}
