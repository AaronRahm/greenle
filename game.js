import * as THREE from './vendor/three.module.js';
import { TUNING as T, EXPERIENCE, COURSES, courseHole } from './tuning.js';
import { H, setHole, height, turfLift, newBall, strike, step } from './physics.js';
import { createScenery } from './scenery.js';
import { createActors, placeOnTurf } from './actors.js';
import { createCelebration } from './celebration.js';
import { createPlanet } from './planet.js';
import { newRound, recordHole, nextHole, roundTotal, roundComplete } from './round.js';
import { loadProgress, saveProgress } from './progress.js';
import { loadPreferences, savePreference } from './preferences.js';
import { localDay, dayLabel, newDay, loadDaily, saveDaily, recordDaily, dailyResult } from './daily.js';
import { createGuide } from './guide.js';
import { stats } from './scorecard.js';
import { createFlight } from './flight.js';
import { cupDropPose } from './cup-animation.js';
const $=id=>document.getElementById(id),canvas=$('view');
const {sessions:courseSessions,bests:courseBests,lastCourseId,available}=loadProgress();
const challenge=loadDaily();
let round,currentCourse,daily,loading=true,flight=null,earnedFlag=false;
const guide=createGuide(challenge,{play:playDaily,retry:reset,launch:startFlight,explore:togglePlanet});
let world,renderer,scene,camera,green,ballMesh,shadow,aim,putter,strikeArea,contact,contours,grain,grainArrows,flag,celebration;
let mode='green',travel=null,celebrationTime=0,introTime=0,selectedCourse=lastCourseId;
const planet=createPlanet($('planetMarkers'),selectCourse);
const preferences = loadPreferences(matchMedia('(prefers-reduced-motion: reduce)').matches);
let {scheme, muted} = preferences;
let ball, angle, power = 0, phase = 'aim';
let strokes = 0, inspect = false, drag = null, audio;
const keys = new Set();
let az = 0, elev = T.cameraElevation, targetAz = 0, targetElev = T.cameraElevation;
let cameraDistance = T.cameraDistance, targetDistance = T.cameraDistance;
const initialFocus = () => new THREE.Vector3(ball.x * 0.55 + H.cup.x * 0.45, height(ball.x,ball.z), ball.z * 0.55 + H.cup.z * 0.45);
const focus = new THREE.Vector3();
const grainOrigin=new THREE.Vector3(),grainTip=new THREE.Vector3(),rollAxis=new THREE.Vector3();
let accumulator = 0, previous = 0, contactTime = 0, drop = null;
const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
for (const id of ['contours','grainOverlay','motion']) {
  $(id).checked = preferences[id];
  $(id).onchange = () => {
    if (id === 'contours') contours.visible = $(id).checked;
    if (id === 'grainOverlay') grainArrows.visible = $(id).checked;
    remember(id, $(id).checked);
  };
}
updateMuteButton();

function remember(name, value) {
  if (!savePreference(name, value)) $('settingsWarning').hidden = false;
}

function sound(cupSound = false) {
  if (muted) return;
  try {
    audio ??= new AudioContext(); audio.resume();
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(cupSound ? 850 : 260, audio.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(cupSound ? 440 : 100, audio.currentTime + 0.12);
    gain.gain.setValueAtTime(0.075, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.22);
    oscillator.connect(gain).connect(audio.destination); oscillator.start(); oscillator.stop(audio.currentTime + 0.23);
  } catch { /* Muted/blocked audio never prevents the stroke. */ }
}
function updateUI() {
  canvas.dataset.aim = angle.toFixed(5);
  $('game').dataset.mode = mode==='green'?'green':mode==='planet'?'planet':'travel';
  $('game').dataset.theme=currentCourse.theme;
  $('courseName').textContent=currentCourse.name;
  $('globe').disabled=!!travel||!!flight;
  $('weekToggle').disabled=!['aim','ready'].includes(phase);
  $('game').dataset.scheme = scheme;
  $('status').dataset.phase = inspect ? 'inspect' : phase;
  $('strokes').textContent = `${strokes} ${strokes === 1 ? 'stroke' : 'strokes'}`;
  $('distance').textContent = `${Math.hypot(ball.x - H.cup.x, ball.z - H.cup.z).toFixed(1)} m`;
  $('fill').style.width = `${power * 100}%`;
  $('powerLabel').textContent = `${Math.round(power * 100)}%`;
  $('slider').value = Math.round(power * 100);
  $('phase').textContent = inspect ? 'INSPECT THE GREEN' : ({ aim:'FIND YOUR LINE', back:'DRAWING BACK', ready:'PACE SET', rolling:'ON ITS WAY', dropping:'DROPPING IN', celebrating:'BEAUTIFULLY READ', holed:'HOLED OUT', missed:'OUT OF STROKES' })[phase];
  $('guide').textContent = inspect ? 'Drag or arrow keys to look · I to putt · H behind the ball' : scheme === 'keyboard'
    ? '← → Aim · Hold ↓ / release to putt · Drag to look · Scroll to zoom'
    : 'Pull back & release · Or tap a line, set pace & Putt · R Reset';
  $('tapControls').hidden = scheme !== 'mouse';
  $('lock').textContent = phase === 'ready' ? 'Unlock aim' : 'Lock aim';
  $('slider').disabled = phase !== 'ready' || inspect;
  $('putt').disabled = phase !== 'ready' || inspect;
  $('lock').disabled = !['aim','ready'].includes(phase) || inspect;
  $('keyboard').classList.toggle('selected', scheme === 'keyboard');
  $('mouse').classList.toggle('selected', scheme === 'mouse');
  $('keyboard').setAttribute('aria-pressed', scheme === 'keyboard');
  $('mouse').setAttribute('aria-pressed', scheme === 'mouse');
  $('inspect').setAttribute('aria-pressed', inspect);
  $('inspect').hidden = scheme === 'keyboard';
  $('zoomControls').hidden = scheme !== 'keyboard';
  $('zoomLabel').textContent = `${Math.round(T.cameraDistance / targetDistance * 100)}%`;
  $('zoomIn').disabled = targetDistance <= T.cameraMinDistance;
  $('zoomOut').disabled = targetDistance >= T.cameraMaxDistance;
  $('cameraHint').textContent = scheme === 'keyboard'
    ? 'Drag the green to look around. Two-finger scroll to zoom.'
    : 'Turn on Inspect to drag or use arrow keys to look around.';
  updateCursor();
}
const message = text => { $('message').textContent = text; };
function cancel() {
  if (!['back','ready'].includes(phase)) return;
  phase = 'aim'; power = 0; clearDrag(); keys.clear();
  message('A fresh look. Find your line.'); updateUI();
}
function shoot() {
  if (mode!=='green' || guide.open || inspect || drag?.kind==='camera' || !['back','ready'].includes(phase)) return;
  if(daily && (refreshDay() || strokes>=H.par))return;
  placeOnTurf(contact, ball.x, ball.z, 0.016);
  if (!strike(ball, angle, power)) return;
  setPanel(null);
  contactTime = 0.25;
  strokes++; phase = 'rolling'; clearDrag(); keys.clear(); sound();
  saveSession();
  message('Let it roll.'); updateUI();
}
function directAngle() {return Math.atan2(H.cup.x-ball.x,ball.z-H.cup.z);}
function reset() {
  if(mode!=='green')return;
  earnedFlag=false;
  if(daily && refreshDay())return;
  ball = newBall(); ballMesh.quaternion.identity(); setPanel(null); angle = directAngle(); power = 0; phase = 'aim'; strokes = 0;
  if(!daily)round.scores[round.holeIndex]=null;
  clearDrag(); keys.clear(); inspect = false; contactTime = 0; drop = null; celebrationTime=0;celebration.clear();
  targetAz = az = -angle; targetElev = elev = T.cameraElevation; cameraDistance = targetDistance = T.cameraDistance; focus.copy(initialFocus());
  saveSession();
  $('win').hidden = true; message('Read the slope. Trust the pace.');updateScorecard(); updateUI();
}
function setScheme(next) {
  cancel(); keys.clear(); clearDrag(); inspect = false; scheme = next;
  remember('scheme', scheme);
  message('Read the slope. Trust the pace.'); updateUI();
}
$('keyboard').onclick = () => setScheme('keyboard');
$('mouse').onclick = () => setScheme('mouse');
$('reset').onclick = reset; $('again').onclick = reset;
function setPanel(name) {
  $('cameraPanel').hidden = name !== 'camera';
  $('helpPanel').hidden = name !== 'help';
  $('scorePanel').hidden = name !== 'score';
  $('scoreToggle').setAttribute('aria-expanded',name==='score');
  $('viewMenu').setAttribute('aria-expanded', name === 'camera');
  $('helpToggle').setAttribute('aria-expanded', name === 'help');
}
function togglePanel(name) {
  if(phase === 'back') cancel();
  keys.clear();
  setPanel($(name === 'camera' ? 'cameraPanel' : name==='score'?'scorePanel':'helpPanel').hidden ? name : null);
}
function updateMuteButton() {
  $('mute').innerHTML = `${muted ? 'Sound off' : 'Sound on'} <kbd>M</kbd>`;
  $('mute').setAttribute('aria-pressed', muted);
}
function toggleMute() {
  muted = !muted;
  updateMuteButton();
  remember('muted', muted);
}
function toggleInspect() {
  if (scheme !== 'mouse' || mode !== 'green') return;
  if (phase === 'back') cancel();
  inspect = !inspect; clearDrag(); keys.clear(); setPanel(null);
  message(inspect ? 'Your line stays set. I to return to putting.' : 'Read the slope. Trust the pace.'); updateUI();
}
$('mute').onclick = toggleMute;
$('inspect').onclick = toggleInspect;
$('viewMenu').onclick = () => togglePanel('camera');
$('helpToggle').onclick = () => togglePanel('help');
$('closeCamera').onclick = () => { setPanel(null); $('viewMenu').focus(); };
$('closeHelp').onclick = () => { setPanel(null); $('helpToggle').focus(); };
$('orbitLeft').onclick = () => { targetAz -= 0.24; };
$('orbitRight').onclick = () => { targetAz += 0.24; };
$('tiltUp').onclick = () => { targetElev = Math.min(1.3, targetElev + 0.13); };
$('tiltDown').onclick = () => { targetElev = Math.max(0.16, targetElev - 0.13); };
$('home').onclick = () => {
  targetAz = -angle; targetElev = T.cameraElevation; targetDistance = T.cameraDistance; updateUI();
};
$('zoomIn').onclick = () => zoomCamera(-100);
$('zoomOut').onclick = () => zoomCamera(100);
$('lock').onclick = () => {
  if (phase === 'ready') return cancel();
  if (phase === 'aim') { phase = 'ready'; message('Line locked. Set your pace, then Putt.'); updateUI(); }
};
$('slider').oninput = e => { if (phase === 'ready') { power = Number(e.target.value) / 100; updateUI(); } };
$('putt').onclick = shoot;

function buildWorld() {
  world?.dispose();
  renderer?.renderLists.dispose();
  world=createScenery(canvas,renderer,currentCourse.theme);
  ({renderer,scene,camera,green}=world);
  ({ballMesh,shadow,aim,putter,strikeArea,contact,contours,grain,grainArrows,flag}=createActors(scene));
  flag.material.color.set(currentCourse.flagColor ?? currentCourse.color);
  if(currentCourse.flagColor) flag.material.emissive.copy(flag.material.color).multiplyScalar(.34);
  celebration=createCelebration(scene,currentCourse.color);
  contours.visible=$('contours').checked;grainArrows.visible=$('grainOverlay').checked;
  ballMesh.position.set(ball.x,height(ball.x,ball.z)+T.ballRadius,ball.z);
  ballMesh.visible=!ball.holed;shadow.visible=!ball.holed;
  placeOnTurf(shadow,ball.x,ball.z,.006);placeOnTurf(strikeArea,ball.x,ball.z,.009);
  putter.visible=false;strikeArea.visible=phase==='aim'&&!inspect;updateAimLine();
  focus.copy(initialFocus());positionCamera();resize();
}
function updateAimLine() {
  const linePositions = aim.geometry.attributes.position;
  for (let i = 0; i <= 30; i++) {
    const d = i / 30 * 1.5, x = ball.x + Math.sin(angle) * d, z = ball.z - Math.cos(angle) * d;
    linePositions.setXYZ(i, x, height(x,z) + 0.025, z);
  }
  linePositions.needsUpdate = true; aim.computeLineDistances();
  aim.visible = !ball.rolling && !ball.holed;
}
function positionCamera(away=0) {
  const distance=cameraDistance+away*EXPERIENCE.swoopDistance,tilt=THREE.MathUtils.lerp(elev,1.0,away),orbit=az+away*.3;
  camera.position.set(focus.x+Math.sin(orbit)*Math.cos(tilt)*distance,focus.y+Math.sin(tilt)*distance,focus.z+Math.cos(orbit)*Math.cos(tilt)*distance);
  camera.lookAt(focus);
}
function showHoleIntro() {
  introTime=4.5;
  $('holeMeta').textContent=daily?`TODAY’S GREEN · TARGET ${H.par}`:`${currentCourse.name.toUpperCase()} · HOLE ${round.holeIndex+1} · PAR ${H.par}`;
  $('holeTitle').textContent=H.name;$('holeRead').textContent=H.read;$('holeIntro').classList.add('show');
}
function scoreMarkup() {
  return round.scores.map((score,i)=>`<div class="${i===round.holeIndex?'current':''}"><small>${i+1}</small><strong>${score??'–'}</strong></div>`).join('');
}
function totalStrokesLabel(card,currentStrokes) {
  // The scorecard already includes this hole as soon as the ball drops.
  const total=roundTotal(card)+(card.scores[card.holeIndex]===null?currentStrokes:0);
  return `${total} ${total===1?'stroke':'strokes'}`;
}
function updateScorecard() {
  $('game').dataset.daily=daily;
  $('playMode').textContent=daily?`DAILY · ${dayLabel(challenge.day,true).toUpperCase()}`:'FREE PLAY';
  $('holeNumber').textContent=daily?`Target ${H.par}`:`${String(round.holeIndex+1).padStart(2,'0')} / 09`;
  $('globe').classList.toggle('locked',!challenge.unlocked);
  $('globe').title=challenge.unlocked?'Explore Free Play (E)':'Free Play locked · Make a hole in one (E)';
  $('globe').setAttribute('aria-label',$('globe').title);
  $('rules').textContent=daily?`Daily Greenle · Finish in ${H.par} strokes or fewer. ${challenge.unlocked?'Free Play is unlocked.':'A hole in one unlocks Free Play.'}`:'Free Play · Complete nine holes in as few strokes as possible.';
  $('nextHint').hidden=daily;
  $('weekHint').hidden=$('weekToggle').hidden=$('weekFromScore').hidden=!daily;
  $('exploreHint').textContent=challenge.unlocked?'Explore courses / return':'How to unlock Free Play';
  $('scoreHeading').textContent=daily?'DAILY GREENLE':'YOUR ROUND';
  $('replayNote').textContent=daily?'R starts a fresh attempt. Your best score stays on the weekly card.':'R replays the current hole. Earlier scores stay on your card.';
  if(daily) {
    const streak=stats(challenge).current;
    $('streakCount').textContent=streak;
    $('weekToggle').setAttribute('aria-label',`Weekly scorecard · ${streak}-day streak (W)`);
    $('scoreCourse').textContent=H.name;
    $('scoreHole').textContent=`${dayLabel(challenge.day)} · Pinehaven · Target ${H.par}`;
    $('scoreRead').textContent=H.read;
    $('scorecard').innerHTML=Array.from({length:H.par},(_,i)=>
      `<div class="${i<strokes?'used':''}"><small>Stroke</small><strong>${i+1}</strong></div>`).join('');
    $('scoreTotal').textContent=`${H.par-strokes} remaining · Best today ${challenge.best??'–'}`;
    return;
  }
  $('scoreCourse').textContent=currentCourse.name;$('scorecard').innerHTML=scoreMarkup();
  $('scoreHole').textContent=`Hole ${round.holeIndex+1} · ${H.name} · Par ${H.par}`;
  $('scoreRead').textContent=H.read;
  const completed=round.scores.filter(x=>x!==null).length;
  $('scoreTotal').textContent=`${totalStrokesLabel(round,strokes)} · ${completed} of 9 holes complete`;
}
function showResult() {
  if(daily){
    keys.clear();clearDrag();setPanel(null);
    guide.show(dailyResult({ball,strokes},H.par),earnedFlag);
    earnedFlag=false;return;
  }
  const complete=roundComplete(round);
  $('win').hidden=false;
  $('winEyebrow').textContent=complete?'NINE GREENS. ONE GOOD WALK.':'BEAUTIFULLY READ';
  $('winTitle').textContent=complete?'Course complete.':'You made it.';
  $('winText').textContent=complete?`${currentCourse.name} · ${roundTotal(round)} strokes · Par 21. Personal best ${courseBests.get(currentCourse.id)} strokes.`:`Hole ${round.holeIndex+1} in ${strokes} ${strokes===1?'stroke':'strokes'}. ${roundTotal(round)} for the round.`;
  $('resultCard').innerHTML=scoreMarkup();
  $('next').innerHTML=complete?'Play a new round <span>↺</span>':'Next hole <span>→</span>';
}
function advanceHole() {
  if(daily||mode!=='green'||phase!=='holed')return;
  if(roundComplete(round))round=newRound(currentCourse.id);
  else if(!nextHole(round))return;
  setHole(courseHole(currentCourse.id,round.holeIndex));
  ball=newBall();angle=directAngle();targetAz=az=-angle;targetElev=elev=T.cameraElevation;
  buildWorld();reset();showHoleIntro();
}
$('next').onclick=advanceHole;
$('scoreToggle').onclick=()=>{updateScorecard();togglePanel('score');};
$('closeScore').onclick=()=>{setPanel(null);$('scoreToggle').focus();};
function openWeek(){
  if(!daily||mode!=='green'||guide.open||!['aim','ready'].includes(phase)||drag)return;
  keys.clear();setPanel(null);
  guide.show('weekly');
}
$('weekToggle').onclick=$('weekFromScore').onclick=openWeek;
function populateCourses() {
  $('courseCards').innerHTML=COURSES.map((c,i)=>`
    <button class="course-card" data-course="${c.id}" style="--course-color:${c.color}" aria-pressed="false">
      <span class="course-symbol">${['♧','≈','✧'][i]}</span>
      <span class="eyebrow">${['WOODLAND','UNDERWATER','ARCTIC'][i]}</span>
      <strong>${c.name}</strong><small></small>
      <span class="course-best">
        <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path d="M5 3h10v4c0 7-10 7-10 0zM5 5H2q0 5 5 5m8-5h3q0 5-5 5m-3 2v5m-4 0h8"/>
        </svg>
        Personal best <b></b>
      </span>
    </button>`).join('');
  $('courseCards').querySelectorAll('button').forEach(b=>b.onclick=()=>selectCourse(b.dataset.course));
  updateCourseProgress();
  selectCourse(selectedCourse);
}
function updateCourseProgress() {
  for(const card of $('courseCards').querySelectorAll('button')) {
    const course=COURSES.find(c=>c.id===card.dataset.course);
    const saved=courseSessions.get(course.id);
    let detail=`9 holes · ${course.subtitle}`;
    if(saved && (saved.strokes || saved.round.holeIndex)) {
      const status=roundComplete(saved.round)?'Complete':`Hole ${saved.round.holeIndex+1} of 9`;
      detail=`${status} · ${totalStrokesLabel(saved.round,saved.strokes)}`;
    }
    card.querySelector('small').textContent=detail;
    const best=courseBests.get(course.id);
    card.querySelector('.course-best b').textContent=best?`${best} strokes`:'—';
  }
}
function selectCourse(id) {
  selectedCourse=id;
  const course=COURSES.find(c=>c.id===id);
  $('selectedSubtitle').textContent=course.subtitle;$('selectedDescription').textContent=course.description;
  const saved=courseSessions.has(id);
  $('playCourse').textContent=`${saved?'Resume':'Play'} ${course.name} →`;
  $('courseCards').querySelectorAll('button').forEach(b=>{b.classList.toggle('selected',b.dataset.course===id);b.setAttribute('aria-pressed',b.dataset.course===id);});
  planet.select(id);
}
function showSaveStatus(saved) {
  $('saveStatus').textContent=saved?'Progress saves automatically in this browser.':
    'Saving is unavailable. Keep this tab open to hold your progress.';
}
function saveSession() {
  if(daily) {
    recordDaily(challenge,{ball,angle,strokes});
    showSaveStatus(saveDaily(challenge));
    return;
  }
  const session={round,ball,angle,strokes,phase:ball.holed?'holed':phase,az,elev,targetAz,targetElev,cameraDistance,targetDistance,inspect};
  courseSessions.set(currentCourse.id,session);
  showSaveStatus(saveProgress(session,undefined,courseBests));
}
function playDaily() {
  challenge.welcomed=true;
  if(refreshDay())return;
  saveSession();showHoleIntro();
}
function refreshDay(){
  if(!daily||localDay()===challenge.day)return false;
  loadCourse('daily');saveSession();updateUI();
  return true;
}
function loadCourse(id) {
  daily=id==='daily';
  earnedFlag=false;
  if(daily && challenge.day!==localDay())Object.assign(challenge,newDay(localDay(),challenge.history));
  currentCourse=COURSES.find(c=>c.id===(daily?'pines':id));
  const saved=daily?challenge.lie:courseSessions.get(id);
  round=daily?null:saved?.round??newRound(id);
  setHole(daily?challenge.hole:courseHole(id,round.holeIndex));
  ball=saved?.ball??newBall();angle=saved?.angle??directAngle();strokes=saved?.strokes??0;
  phase=ball.holed?'holed':ball.rolling?'rolling':daily&&strokes>=H.par?'missed':'aim';
  az=saved?.az??-angle;elev=saved?.elev??T.cameraElevation;targetAz=saved?.targetAz??az;targetElev=saved?.targetElev??elev;inspect=scheme==='mouse'&&(saved?.inspect??false);
  cameraDistance=saved?.cameraDistance??T.cameraDistance;targetDistance=saved?.targetDistance??cameraDistance;
  power=0;accumulator=0;contactTime=0;drop=null;celebrationTime=0;clearDrag();keys.clear();
  setPanel(null);buildWorld();$('win').hidden=true;
  message(phase==='holed'?'A well-judged finish.':phase==='rolling'?'Let it roll.':'Read the slope. Trust the pace.');
  updateScorecard();
  if(!saved || (saved.layoutChanged && !strokes))showHoleIntro();
  else{introTime=0;$('holeIntro').classList.remove('show');}
}
function enterCourse(id) {
  if(!challenge.unlocked||mode!=='planet')return;
  if(id!==(daily?'daily':currentCourse.id) || (daily && localDay()!==challenge.day)){
    loadCourse(id);
    challenge.resumeCourses=!daily;
    if(!daily)saveDaily(challenge);
    saveSession();
  }
  beginTravel('green');
}
function preparePlanet() {
  cancel();keys.clear();clearDrag();setPanel(null);
  saveSession();updateCourseProgress();selectCourse(daily?selectedCourse:currentCourse.id);
  $('returnCourse').innerHTML=(daily?'← Daily Greenle':'← Return to your hole')+' <kbd>E</kbd>';
  $('playDaily').hidden=daily;
}
function returnFromPlanet(){enterCourse(daily?'daily':currentCourse.id);}
function togglePlanet() {
  if(travel||flight||guide.open)return;
  if(mode==='planet'){returnFromPlanet();return;}
  if(daily && ['rolling','dropping','celebrating'].includes(phase))return;
  if(!challenge.launched){
    cancel();keys.clear();clearDrag();setPanel(null);
    guide.show(challenge.unlocked?'invite':'locked');return;
  }
  preparePlanet();beginTravel('planet');
}
function startFlight(){
  if(!challenge.unlocked||mode!=='green')return;
  preparePlanet();
  if(!$('motion').checked){finishFlight();return;}
  flight=createFlight();mode='flight';
  $('skipFlight').hidden=false;$('skipFlight').focus();updateUI();
}
function finishFlight(){
  flight?.dispose();flight=null;
  challenge.launched=true;saveDaily(challenge);
  $('skipFlight').hidden=true;
  mode='planet';$('planetUI').hidden=false;updateUI();
}
function updateFlight(dt) {
  const t=flight.advance(dt);
  if(t<.26) {
    world.update(dt,true);positionCamera(.22*smooth(Math.min(1,t/.29)));renderer.render(scene,camera);
  } else if(t>.58) {
    const zoom=smooth(Math.max(0,(t-.55)/.45));
    planet.update(dt,{distance:EXPERIENCE.planetArrivalDistance+(EXPERIENCE.planetDistance-EXPERIENCE.planetArrivalDistance)*zoom});
    renderer.render(planet.scene,planet.camera);
  } else renderer.clear();
  flight.render(renderer,innerWidth/innerHeight);
  if(t===1)finishFlight();
}
$('skipFlight').onclick=finishFlight;
function beginTravel(destination) {
  travel={destination,elapsed:0};mode='travel';keys.clear();clearDrag();
  $('planetUI').hidden=true;updateUI();
}
const smooth=t=>t*t*(3-2*t);
function updateTravel(dt) {
  travel.elapsed+=dt;
  const motion=$('motion').checked,duration=motion?EXPERIENCE.travelDuration:.35;
  const t=Math.min(1,travel.elapsed/duration),progress=travel.destination==='planet'?t:1-t;
  $('travelVeil').style.opacity=String(Math.max(0,1-Math.abs(progress-.5)/.14));
  if(progress<.5){world.update(dt,motion);positionCamera(motion?smooth(progress*2):0);renderer.render(scene,camera);}
  else{planet.update(dt,{distance:motion?EXPERIENCE.planetArrivalDistance+(EXPERIENCE.planetDistance-EXPERIENCE.planetArrivalDistance)*smooth((progress-.5)*2):EXPERIENCE.planetDistance,motion});renderer.render(planet.scene,planet.camera);}
  if(t===1){
    mode=travel.destination;travel=null;$('travelVeil').style.opacity='0';$('planetUI').hidden=mode!=='planet';
    if(mode==='green'){positionCamera();if(phase==='holed'||phase==='missed')showResult();}updateUI();
  }
}
$('globe').onclick=togglePlanet;$('returnCourse').onclick=returnFromPlanet;
$('playDaily').onclick=()=>enterCourse('daily');
$('playCourse').onclick=()=>enterCourse(selectedCourse);
$('planetLeft').onclick=()=>planet.spin(-.3);$('planetRight').onclick=()=>planet.spin(.3);

const shortcutActions = {
  e: togglePlanet, n: advanceHole, r: reset, i: toggleInspect, h: () => $('home').click(),
  v: () => togglePanel('camera'), c: () => $('contours').click(), g: () => $('grainOverlay').click(), w: openWeek,
  m: toggleMute, '?': () => togglePanel('help')
};
window.addEventListener('keydown', e => {
  if(loading||guide.open||e.defaultPrevented||e.ctrlKey || e.metaKey || e.altKey) return;
  if(flight){if(e.key==='Escape'){e.preventDefault();finishFlight();}return;}
  if(mode==='planet'){
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();planet.spin(e.key==='ArrowLeft'?-.15:.15);}
    if(e.key==='Escape'||e.key.toLowerCase()==='e'){e.preventDefault();if(!e.repeat)togglePlanet();}
    return;
  }
  if(mode!=='green')return;
  if (e.key === 'Escape') {
    e.preventDefault();
    if(['back','ready'].includes(phase)) cancel();
    else if(inspect) toggleInspect();
    keys.clear();clearDrag();setPanel(null);updateUI();return;
  }
  if (e.target.matches('textarea, select, [contenteditable="true"], input:not([type=range]):not([type=checkbox]):not([type=radio])')) return;
  const shortcut=shortcutActions[e.key.toLowerCase()];
  if(shortcut) { e.preventDefault();if(!e.repeat) shortcut();return; }
  if(!$('helpPanel').hidden || e.target.matches('input')) return;
  if(inspect && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) {
    e.preventDefault();if(e.repeat)return;
    keys.add(e.key);
    if(e.key==='ArrowLeft')targetAz-=.035;
    if(e.key==='ArrowRight')targetAz+=.035;
    if(e.key==='ArrowUp')targetElev=Math.min(1.3,targetElev+.025);
    if(e.key==='ArrowDown')targetElev=Math.max(.16,targetElev-.025);
    return;
  }
  if (scheme !== 'keyboard' || inspect || drag?.kind==='camera' || ball.rolling || ball.holed) return;
  if (!['ArrowLeft','ArrowRight','ArrowDown'].includes(e.key)) return;
  e.preventDefault();
  if (e.repeat) return;
  keys.add(e.key);
  if (phase === 'aim' && ['ArrowLeft','ArrowRight'].includes(e.key)) angle += (e.key === 'ArrowLeft' ? -1 : 1) * T.aimTap;
  if (e.key === 'ArrowDown' && phase === 'aim') {
    phase = 'back'; power = 0; message('Release ↓ to putt. Esc to cancel.');
  }
  updateUI();
});
window.addEventListener('keyup', e => {
  const wasHeld = keys.has(e.key);
  keys.delete(e.key);
  // Only a release belonging to an active backswing can make a stroke.
  // Cancel, blur, inspection, reset and switching schemes all clear that latch.
  if (e.key === 'ArrowDown' && wasHeld && phase === 'back' && scheme === 'keyboard' && !inspect) {
    e.preventDefault(); shoot();
  }
});
function loseFocus() { keys.clear(); cancel(); clearDrag(); }
window.addEventListener('blur', loseFocus);
function saveRollingBall() { if (ball.rolling) saveSession(); }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { loseFocus(); saveRollingBall(); }
});
window.addEventListener('pagehide', saveRollingBall);

function hit(e) {
  const r = canvas.getBoundingClientRect();
  pointer.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(pointer, camera);
  return ray.intersectObject(green)[0]?.point;
}
function ballScreen() {
  const p = ballMesh.position.clone().project(camera), r = canvas.getBoundingClientRect();
  return { x:r.left + (p.x + 1) * r.width / 2, y:r.top + (1 - p.y) * r.height / 2 };
}
// Keys owns the putting stroke, so pointer gestures can always inspect the green.
// Pointer mode keeps its explicit Inspect toggle to separate camera and strokes.
function updateCursor() {
  canvas.classList.toggle('can-orbit', mode === 'planet' || (mode === 'green' && (scheme === 'keyboard' || inspect)));
  canvas.classList.toggle('grabbing', drag?.kind === 'camera' || drag?.kind === 'planet');
}
function clearDrag() {
  const pointerId = drag?.pointerId;
  drag = null;
  if (pointerId !== undefined && canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
  canvas.classList.remove('grabbing');
}
function zoomCamera(pixels) {
  if (mode !== 'green' || scheme !== 'keyboard' || !Number.isFinite(pixels) || pixels === 0) return;
  // Camera gestures cancel the held-key latch before its release could putt.
  if (phase === 'back') cancel();
  keys.clear();
  targetDistance = THREE.MathUtils.clamp(targetDistance * Math.exp(THREE.MathUtils.clamp(pixels, -200, 200) * T.cameraZoomSensitivity), T.cameraMinDistance, T.cameraMaxDistance);
  updateUI();
}
canvas.addEventListener('wheel', e => {
  if (mode !== 'green' || scheme !== 'keyboard' || e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault();
  // Trackpads emit pixels; normalize mouse-wheel line/page events as well.
  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1;
  zoomCamera(e.deltaY * unit);
}, { passive: false });
canvas.addEventListener('pointerdown', e => {
  if (e.button !== 0 || travel || drag) return;
  if (mode === 'planet') {
    canvas.setPointerCapture(e.pointerId);
    drag = { kind:'planet', pointerId:e.pointerId, x:e.clientX, y:e.clientY }; updateCursor(); return;
  }
  if (mode !== 'green') return;
  if (scheme === 'keyboard' || inspect) {
    if (phase === 'back') cancel();
    keys.clear();
    canvas.setPointerCapture(e.pointerId);
    drag = { kind:'camera', pointerId:e.pointerId, x:e.clientX, y:e.clientY };
    updateCursor(); return;
  }
  if (scheme !== 'mouse' || phase !== 'aim') return;
  const p = ballScreen();
  if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 40) {
    canvas.setPointerCapture(e.pointerId);
    phase = 'back'; power = 0;
    drag = { kind:'stroke', pointerId:e.pointerId, x:e.clientX, y:e.clientY };
    message('Pull down for pace. Release to putt.');
  } else {
    const point = hit(e);
    if (point) angle = Math.atan2(point.x - ball.x, ball.z - point.z);
    phase = 'ready'; message('Line locked. Set your pace, then Putt.');
  }
  updateUI();
});
canvas.addEventListener('pointermove', e => {
  if (drag && drag.pointerId !== e.pointerId) return;
  if (drag?.kind === 'planet') { planet.drag(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;return; }
  if (mode !== 'green') return;
  if (drag?.kind === 'camera') {
    targetAz -= (e.clientX - drag.x) * T.cameraOrbitSensitivity;
    targetElev = THREE.MathUtils.clamp(targetElev + (e.clientY - drag.y) * T.cameraTiltSensitivity, .16, 1.3);
    drag.x = e.clientX; drag.y = e.clientY; return;
  }
  if (drag?.kind === 'stroke') {
    power = Math.max(0, Math.min(1, (e.clientY - drag.y) / T.pullbackPixels)); updateUI(); return;
  }
  if (scheme === 'mouse' && phase === 'aim' && !inspect) {
    const p = hit(e);
    if (p && Math.hypot(p.x - ball.x, p.z - ball.z) > 0.3) angle = Math.atan2(p.x - ball.x, ball.z - p.z);
  }
});
canvas.addEventListener('pointerup', e => {
  if (drag && drag.pointerId !== e.pointerId) return;
  if (drag?.kind === 'stroke') shoot();
  clearDrag(); updateUI();
});
function cancelPointer(e) {
  if (drag?.pointerId !== e.pointerId) return;
  cancel(); clearDrag(); updateUI();
}
canvas.addEventListener('pointercancel', cancelPointer);
canvas.addEventListener('lostpointercapture', cancelPointer);

function resize() {
  if(!renderer)return;
  renderer.setSize(innerWidth,innerHeight);planet.resize(innerWidth,innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
let nextDateCheck=0;
function start() {
  loadCourse(challenge.resumeCourses?lastCourseId:'daily');
  populateCourses();showSaveStatus(available);updateUI();
  // Warm up the first rendered green behind the illustrated loading screen.
  world.update(0,$('motion').checked);renderer.render(scene,camera);
  setTimeout(()=>{
    loading=false;$('game').inert=false;
    $('loading').classList.add('done');$('loading').setAttribute('aria-hidden','true');
    if(!challenge.welcomed)guide.show('welcome');
    else if(phase==='holed'||phase==='missed')showResult();
    requestAnimationFrame(frame);
  },Math.max(0,1250-performance.now()));
}
function frame(now) {
  requestAnimationFrame(frame);
  const elapsed=previous?(now-previous)/1000:0,dt=Math.min(elapsed,.05);
  previous = now;
  if(flight){updateFlight(Math.min(.16,elapsed));return;}
  if(mode==='planet'){planet.update(dt,{interactive:true,dragging:drag?.kind==='planet',motion:$('motion').checked});renderer.render(planet.scene,planet.camera);return;}
  if(travel){updateTravel(dt);return;}
  if(daily && now>=nextDateCheck && !guide.open && phase==='aim' && !drag){
    nextDateCheck=now+1000;refreshDay();
  }
  canvas.dataset.aim=angle.toFixed(5);
  introTime=Math.max(0,introTime-dt);$('holeIntro').classList.toggle('show',introTime>0);
  const windTime = world.update(dt, $('motion').checked);
  celebration.update(dt,$('motion').checked);
  const flagPositions = flag.geometry.attributes.position;
  for (let i = 0; i < flagPositions.count; i++) {
    const x = flagPositions.getX(i);
    flagPositions.setZ(i, Math.sin(x * 16 - windTime * 3.2) * 0.045 * (x / 0.4));
  }
  flagPositions.needsUpdate = true; flag.geometry.computeVertexNormals();
  if(inspect) {
    targetAz+=((keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0))*dt*.85;
    targetElev=THREE.MathUtils.clamp(targetElev+((keys.has('ArrowUp')?1:0)-(keys.has('ArrowDown')?1:0))*dt*.55,.16,1.3);
  }
  if (phase === 'aim' && !inspect && drag?.kind !== 'camera' && scheme === 'keyboard') {
    angle += ((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)) * T.aimSensitivity * dt;
  }
  if (phase === 'back' && scheme === 'keyboard' && keys.has('ArrowDown')) {
    power = Math.min(1, power + dt * T.powerBuildRate); updateUI();
  }
  if (ball.rolling) {
    const oldX=ball.x,oldZ=ball.z;
    accumulator += dt;
    while (accumulator >= T.fixedStep) { step(ball); accumulator -= T.fixedStep; }
    const dx=ball.x-oldX,dz=ball.z-oldZ,rolled=Math.hypot(dx,dz);
    if(rolled>0){rollAxis.set(dz,0,-dx).normalize();ballMesh.rotateOnWorldAxis(rollAxis,rolled/T.ballRadius);}
    $('distance').textContent = `${Math.hypot(ball.x - H.cup.x, ball.z - H.cup.z).toFixed(1)} m`;
    if (!ball.rolling) {
      if (ball.holed) {
        phase = 'dropping';
        earnedFlag=daily && (!challenge.best || strokes<challenge.best);
        if(!daily)recordHole(round,strokes);
        drop = {entry:ball.cupEntry,elapsed:0,sounded:false};
        keys.clear();clearDrag();message('Found the cup.');
      } else {
        phase = daily && strokes>=H.par?'missed':'aim'; angle = directAngle(); power = 0;
        message('A new lie. Read it again.');
      }
      saveSession();updateScorecard();
      if(phase==='missed')showResult();
      updateUI();
    }
  } else accumulator = 0;
  if(phase==='dropping' && drop) {
    drop.elapsed+=dt;
    if(!drop.sounded && drop.elapsed>=T.cupDropDuration*.65){sound(true);drop.sounded=true;}
    if(drop.elapsed>=T.cupDropDuration) {
      phase='celebrating';drop=null;celebrationTime=0;
      celebration.burst(H.cup.x,height(H.cup.x,H.cup.z)+.02,H.cup.z);
      message('Beautifully read.');updateUI();
    }
  }
  if(phase==='celebrating'){celebrationTime+=dt;if(celebrationTime>=EXPERIENCE.celebrationDelay){phase='holed';showResult();updateUI();}}
  contactTime = Math.max(0, contactTime - dt);
  contact.visible = contactTime > 0;
  contact.scale.setScalar(1 + (0.25 - contactTime) * 4);
  contact.material.opacity = contactTime * 2;
  const backDistance = 0.13 + power * 0.65;
  putter.visible = ['back','ready'].includes(phase);
  putter.position.set(ball.x - Math.sin(angle) * backDistance, height(ball.x,ball.z) + 0.04, ball.z + Math.cos(angle) * backDistance);
  putter.rotation.y = -angle;
  const lift=turfLift(ball);
  ballMesh.position.set(ball.x, height(ball.x,ball.z) + T.ballRadius + lift, ball.z);
  shadow.material.opacity=.30-lift*14;shadow.scale.setScalar(1+lift*18);
  shadow.visible = !ball.holed;
  ballMesh.visible = !ball.holed;
  if(drop) {
    const pose=cupDropPose(drop.entry,drop.elapsed);
    ballMesh.position.set(pose.x,pose.y,pose.z);ballMesh.visible=pose.visible;
    ballMesh.rotateX(dt*2);
  }
  placeOnTurf(shadow, ball.x, ball.z, 0.006);
  placeOnTurf(strikeArea, ball.x, ball.z, 0.009);
  strikeArea.visible = phase === 'aim' && !inspect;
  updateAimLine();
  az += (targetAz - az) * (1 - Math.exp(-dt * 10));
  elev += (targetElev - elev) * (1 - Math.exp(-dt * 10));
  cameraDistance += (targetDistance - cameraDistance) * (1 - Math.exp(-dt * 10));
  focus.lerp(initialFocus(), 1 - Math.exp(-dt * 3));
  positionCamera();
  grainOrigin.set(ball.x,height(ball.x,ball.z),ball.z).project(camera);
  grainTip.set(ball.x+grain.x,height(ball.x+grain.x,ball.z+grain.z),ball.z+grain.z).project(camera);
  const gx=(grainTip.x-grainOrigin.x)*innerWidth,gy=-(grainTip.y-grainOrigin.y)*innerHeight;
  $('grainArrow').style.transform=`rotate(${Math.atan2(gx,-gy)}rad)`;
  const alignment=Math.sin(angle)*grain.x-Math.cos(angle)*grain.z;
  const grainLabel=alignment>.3?'With grain':alignment<-.3?'Against grain':'Across grain';
  if($('grainRead').textContent!==grainLabel)$('grainRead').textContent=grainLabel;
  renderer.render(scene,camera);
}
requestAnimationFrame(start);
