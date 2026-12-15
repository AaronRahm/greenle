// Metres, seconds and radians. Keep gameplay and visual tuning together here.
export const TUNING = Object.freeze({
  slope: 0.04,
  rollingResistance: 0.65,
  speedDrag: 0.045,
  settleSpeed: 0.035,
  staticFrictionRatio: 1.08,
  // Grain points toward the ball and slightly left in the starting view.
  // Against the nap increases resistance; with it decreases resistance.
  grainAngle: -2.8,
  grainStrength: 0.18,
  fringeResistance: 1.7,
  grassBumpScale: 0.0025,
  turfHopHeight: 0.003,
  turfHopFadeSpeed: 0.2,
  gravity: 9.81 * 5 / 7,
  // The high-side shoulder starts outside the intended putting line.
  shoulderStart: 1.3,
  shoulderRise: 0.032,
  edgeRise: 0.085,
  aimSensitivity: 0.48,
  aimTap: 0.008,
  powerBuildRate: 0.40,
  minSpeed: 0.43,
  maxSpeed: 5.6,
  pullbackPixels: 220,
  cupRadius: 0.105 * 1.05,
  // Clean centre passes tolerate more pace than a glancing lip entry.
  captureSpeed: 1.8,
  lipCaptureSpeed: 0.85,
  cupDepth: 0.18,
  cupDropDuration: 0.5,
  flagHeight: 1.4 * 1.15,
  flagClothHeight: 0.23 * 1.15,
  flagClothCentre: 1.25 * 1.15,
  ballRadius: 0.043,
  start: { x: 0, z: 4 },
  cup: { x: 0, z: -3 },
  fixedStep: 1 / 240,
  halfWidth: 8,
  halfLength: 11,
  cameraElevation: 0.22,
  cameraDistance: 9.6,
  cameraMinDistance: 5.5,
  cameraMaxDistance: 24,
  cameraZoomSensitivity: 0.0015,
  cameraOrbitSensitivity: 0.007,
  cameraTiltSensitivity: 0.005,
  // Low light, a sculpted fringe, and subtle grass grain reveal the landform.
  sunIntensity: 2.7,
  skyIntensity: 1.65,
  exposure: 1.10,
  windStrength: 0.22,
  windSpeed: 0.8,
  leafCount: 48,
  // Coral Current: original detailed reef fish, with decorative swimming only.
  fishCount: 36,
  fishSize: 0.60,
  fishCruiseRate: 0.045,
  fishTailRate: 4.4,
  scenerySeed: 4071
});

// Presentation timing and the globe journey are independent of ball physics.
export const EXPERIENCE = Object.freeze({
  celebrationDelay: 1.2,
  confettiCount: 90,
  travelDuration: 1.6,
  swoopDistance: 68,
  planetDistance: 17,
  planetArrivalDistance: 6.9
});
export const COURSES = Object.freeze([
  { id:'pines', name:'Pinehaven', theme:'forest', subtitle:'A golden-hour woodland', description:'Wind through the pines. Long shadows. Nine quiet reads.', color:'#e8bd78', flagColor:'#ff5b32', lat:18, lon:-32, rotation:0 },
  { id:'reef', name:'Coral Current', theme:'underwater', subtitle:'Beneath the blue', description:'Read the seagrass beneath drifting fish and dancing light.', color:'#70e6d2', flagColor:'#ff6044', lat:-22, lon:34, rotation:.35 },
  { id:'arctic', name:'Aurora Reach', theme:'arctic', subtitle:'At the edge of the world', description:'Glacial greens, falling snow, and a sky that never stands still.', color:'#b5c5ff', flagColor:'#ffbb48', lat:62, lon:8, rotation:-.3 }
]);
const bump=(x,z,amplitude,wx,wz)=>({x,z,amplitude,wx,wz});
// Nine authored landforms, not merely nine pin positions. Later holes combine
// changes in elevation, ridges, saddles, and opposing breaks.
export const HOLES = Object.freeze([
  {name:'First light',read:'One gentle side slope.',start:{x:0,z:3},cup:{x:0,z:-2.5},slope:.025,slopeZ:0,bumps:[],wave:0,saddle:0,grainAngle:-2.8},
  {name:'The other side',read:'A reverse break around a soft shoulder.',start:{x:.6,z:3.3},cup:{x:-.6,z:-3},slope:-.033,slopeZ:0,bumps:[bump(-2,0,.13,2.4,3.2)],wave:0,saddle:0,grainAngle:2.7},
  {name:'A little climb',read:'Uphill pace meets a cross slope.',start:{x:-.4,z:3.5},cup:{x:.5,z:-3.2},slope:.027,slopeZ:-.025,bumps:[bump(2,-1,.17,2.4,2.5)],wave:.004,saddle:0,grainAngle:-2.5},
  {name:'Easy does it',read:'A falling green with a shoulder at the finish.',start:{x:.8,z:3.8},cup:{x:-.5,z:-3.4},slope:-.027,slopeZ:.028,bumps:[bump(-1.7,-1,.19,2,2.3)],wave:.008,saddle:.001,grainAngle:.4},
  {name:'The saddle',read:'The break changes as you cross the middle.',start:{x:-.7,z:4},cup:{x:.6,z:-3.5},slope:.018,slopeZ:-.012,bumps:[bump(2,1,.17,2,2)],wave:.013,saddle:.003,grainAngle:-2.9},
  {name:'Over the ridge',read:'Carry a broad crest, then let the ball settle.',start:{x:.4,z:4.1},cup:{x:-.7,z:-3.7},slope:-.017,slopeZ:-.005,bumps:[bump(0,.1,.23,4,1.65),bump(2,-2,.17,1.9,2)],wave:.017,saddle:.0035,grainAngle:2.3},
  {name:'Two stories',read:'Two shoulders ask for a second read.',start:{x:-.8,z:4.3},cup:{x:.8,z:-3.9},slope:.015,slopeZ:-.018,bumps:[bump(-1.4,.7,.25,1.8,2),bump(1.4,-2,-.16,2,1.8)],wave:.022,saddle:.004,grainAngle:-2.2},
  {name:'The long way',read:'An S-shaped read through opposing contours.',start:{x:.7,z:4.5},cup:{x:-.6,z:-4.1},slope:-.012,slopeZ:.008,bumps:[bump(1,1,.27,2,1.8),bump(-1.2,-1.7,-.18,2.1,1.8)],wave:.030,saddle:.0045,grainAngle:2.8},
  {name:'The final read',read:'A crest, a hollow, and a turning finish.',start:{x:-.6,z:4.7},cup:{x:.7,z:-4.3},slope:.012,slopeZ:-.012,bumps:[bump(-1.2,1.3,.28,1.9,1.7),bump(1,-.7,-.19,2,1.6),bump(-.8,-2.9,.14,1.8,1.7)],wave:.036,saddle:.005,grainAngle:-2.6}
]);
export function courseHole(courseId,index) {
  const course=COURSES.find(c=>c.id===courseId);
  if(!course || !Number.isInteger(index) || index<0 || index>=9) throw new RangeError('Unknown course or hole');
  const hole=HOLES[index],r=course.rotation,c=Math.cos(r),s=Math.sin(r);
  const rotate=p=>({x:p.x*c-p.z*s,z:p.x*s+p.z*c});
  return {...hole,start:rotate(hole.start),cup:rotate(hole.cup),rotation:r,grainAngle:hole.grainAngle+r,shoulderRise:0,courseId,index,difficulty:index+1,par:index<6?2:3};
}
