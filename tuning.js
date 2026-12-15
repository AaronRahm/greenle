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
  launchDuration: 5.6,
  swoopDistance: 68,
  planetDistance: 17,
  planetArrivalDistance: 6.9
});

// Design in course coordinates. From the opening view, +x is right and
// -z runs toward the flag. Distances and vertical relief are in metres.
const bump=(x,z,amplitude,wx,wz)=>({x,z,amplitude,wx,wz});
// A channel follows a sinusoidal centre line. Positive relief forms a bank.
const channel=(x,relief,width,bend,frequency,phase=0)=>({x,relief,width,bend,frequency,phase});
// A shelf rises toward -z. Skew shifts the crossing along z as x changes.
const shelf=(z,rise,width,skew=0)=>({z,rise,width,skew});

// Pinehaven keeps the original round of increasingly long woodland reads.
const pinehaven = Object.freeze([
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

// Coral Current alternates quick drifters and long crossings. One meandering
// bank can change the direction of the break more than once on a single line.
const coralCurrent = Object.freeze([
  {
    name:'Lagoon drift', read:'A short downhill putt along the edge of a channel.',
    start:{x:-.5,z:2.1}, cup:{x:-.12,z:-2.35}, grainAngle:.64,
    slope:-.011, slopeZ:.009, channel:channel(1.55,-.052,1.5,.49,.68)
  },
  {
    name:'Fan garden', read:'Cross the sandbar toward a pin on the far side.',
    start:{x:1.65,z:2.5}, cup:{x:-1.3,z:-2.6}, grainAngle:-1.88,
    slope:.017, slopeZ:-.012, channel:channel(1.92,.102,1.69,.54,.76,-.7)
  },
  {
    name:'Anemone bowl', read:'The ball dips into a hollow before the last climb.',
    start:{x:-2.35,z:2.26}, cup:{x:.92,z:-1.84}, grainAngle:2.89,
    slope:-.017, slopeZ:-.018, bumps:[bump(.27,.54,-.128,1.86,1.35)]
  },
  {
    name:'Turtle crossing', read:'A long diagonal with a curling bank near the cup.',
    start:{x:2.35,z:3.15}, cup:{x:-2.05,z:-3.14}, grainAngle:-.34,
    slope:.008, slopeZ:.002, channel:channel(-1.32,-.146,1.68,1.11,.71,.35),
    bumps:[bump(1.3,1.95,.09,2.35,1.65)]
  },
  {
    name:'The narrows', read:'Two coral heads leave a narrow trough between them.',
    start:{x:-1.72,z:3.26}, cup:{x:-.65,z:-2.54}, grainAngle:1.51,
    slope:.012, slopeZ:.004, saddle:-.002,
    bumps:[bump(-2.6,1.22,.21,1.38,1.66),bump(1.45,-1.12,.157,1.4,1.53)]
  },
  {
    name:'Ebb tide', read:'Follow the bend uphill, then ease over the lip.',
    start:{x:.78,z:3.65}, cup:{x:1.79,z:-3.36}, grainAngle:2.42,
    slope:-.01, slopeZ:-.012, channel:channel(.55,-.18,1.55,1.35,.86,.75),
    bumps:[bump(.96,-1.12,.126,2.43,1.16)]
  },
  {
    name:'Manta pass', read:'A sweeping cross-green putt over an off-centre crest.',
    start:{x:-3.9,z:2.56}, cup:{x:3.12,z:-2.22}, grainAngle:.18,
    slope:.019, slopeZ:.025, channel:channel(-.17,.205,1.65,1.24,.74,-.82),
    bumps:[bump(1.4,-2.64,-.11,1.74,1.63)]
  },
  {
    name:'Riptide', read:'The slope turns sharply as the channel winds back.',
    start:{x:2.48,z:3.85}, cup:{x:1.84,z:-3.65}, grainAngle:-2.24,
    slope:-.012, slopeZ:.012, saddle:.003, channel:channel(1.77,-.193,1.43,1.22,.79,-.1),
    bumps:[bump(3.25,.52,.14,1.73,1.43)]
  },
  {
    name:'Beyond the arch', read:'Ride the winding bank past a hollow and onto the far rise.',
    start:{x:2.65,z:4.19}, cup:{x:-1.68,z:-4.14}, grainAngle:-1.04,
    slope:.013, slopeZ:-.009, channel:channel(.07,.223,1.54,1.72,.87,1.95),
    bumps:[bump(1.55,2.38,-.15,1.67,1.6),bump(-1.9,-3.58,.134,1.75,1.71)]
  }
]);

// Aurora Reach is about pace across shelves. Some are tilted across the
// intended line, so a different angle also changes where the climb begins.
const auroraReach = Object.freeze([
  {
    name:'First ascent', read:'Climb one broad step on a gentle side slope.',
    start:{x:.46,z:3.1}, cup:{x:-.35,z:-3.1}, grainAngle:-2.72,
    slope:.023, slopeZ:-.006, shelves:[shelf(.36,.204,1.46,-.1)]
  },
  {
    name:'Snowmelt', read:'A short descent with a quick finish below the ledge.',
    start:{x:-.93,z:1.75}, cup:{x:.59,z:-1.98}, grainAngle:.48,
    slope:-.021, slopeZ:.01, shelves:[shelf(.1,-.156,1.22,.19)]
  },
  {
    name:'Blue traverse', read:'Cut across an angled shelf to the high corner.',
    start:{x:2.4,z:2.75}, cup:{x:-2.08,z:-2.58}, grainAngle:-1,
    slope:-.005, slopeZ:-.009, shelves:[shelf(-.21,.236,1.16,-.15)]
  },
  {
    name:'Glacier run', read:'Two long drops lead to a level landing.',
    start:{x:-1.36,z:4.32}, cup:{x:-.78,z:-3.73}, grainAngle:2.51,
    slope:.012, slopeZ:.003, shelves:[shelf(2.22,-.19,1.35,-.54),shelf(-1.1,-.161,1.04,-.3)]
  },
  {
    name:'False summit', read:'The crest hides a short dip before the flag.',
    start:{x:1.34,z:2.48}, cup:{x:2.38,z:-2.13}, grainAngle:-1.79,
    slope:-.029, slopeZ:-.013, shelves:[shelf(.84,.235,.96,.14),shelf(-.92,-.19,.9,-.09)],
    bumps:[bump(2.94,-1.21,-.075,1.6,1.32)]
  },
  {
    name:'Wind gap', read:'Drop into a pass and climb the opposite wall.',
    start:{x:-3.1,z:2.35}, cup:{x:2.2,z:-2.68}, grainAngle:2.28,
    slope:.021, slopeZ:-.005, shelves:[shelf(1.35,-.208,1.07,.43),shelf(-1.27,.256,1.21,.23)],
    bumps:[bump(-1.7,-1.05,.118,1.52,2.1)]
  },
  {
    name:'Split ice', read:'A diagonal step feeds a hollow beside the pin.',
    start:{x:3.43,z:2.54}, cup:{x:-2.28,z:-3.13}, grainAngle:-2.32,
    slope:.012, slopeZ:.009, saddle:-.004, shelves:[shelf(.82,-.261,1.19,-.91)],
    bumps:[bump(-.7,-2.48,-.181,1.68,1.53),bump(-2.94,.46,.18,1.9,1.54)]
  },
  {
    name:'Stairway north', read:'Two tilted climbs turn the ball in opposite directions.',
    start:{x:-1.58,z:4.65}, cup:{x:-.07,z:-4.53}, grainAngle:.38,
    slope:-.013, slopeZ:-.004, shelves:[shelf(2.32,.224,1.16,.84),shelf(-1.98,.212,1.05,-.87)],
    bumps:[bump(.4,-.14,.121,1.77,1.96)]
  },
  {
    name:'Polar night', read:'Three terraces and a final shoulder guard the last cup.',
    start:{x:-2.22,z:4.28}, cup:{x:2.34,z:-4.42}, grainAngle:1.8,
    slope:-.008, slopeZ:.006, saddle:.003,
    shelves:[shelf(2.51,.25,1.17,.68),shelf(.11,-.24,.95,-.57),shelf(-2.65,.177,1.08,.52)],
    bumps:[bump(-.75,1.1,-.11,1.56,1.51),bump(3.17,-3.35,.147,1.6,1.42)]
  }
]);

export const COURSES = Object.freeze([
  { id:'pines', name:'Pinehaven', theme:'forest', holes:pinehaven, layoutVersion:1,
    subtitle:'A golden-hour woodland', description:'Read rolling hills, broad ridges and double breaks among the pines.',
    color:'#e8bd78', flagColor:'#ff5b32', lat:18, lon:-32, rotation:0 },
  { id:'reef', name:'Coral Current', theme:'underwater', holes:coralCurrent, layoutVersion:2,
    subtitle:'Beneath the blue', description:'Trace winding channels and cross the banks between coral gardens.',
    color:'#70e6d2', flagColor:'#ff6044', lat:-22, lon:34, rotation:.35 },
  { id:'arctic', name:'Aurora Reach', theme:'arctic', holes:auroraReach, layoutVersion:2,
    subtitle:'At the edge of the world', description:'Judge the pace over glacial terraces, steep climbs and quick descents.',
    color:'#b5c5ff', flagColor:'#ffbb48', lat:62, lon:8, rotation:-.3 }
]);

export function courseHole(courseId,index) {
  const course=COURSES.find(c=>c.id===courseId);
  if(!course || !Number.isInteger(index) || index<0 || index>=course.holes.length) throw new RangeError('Unknown course or hole');
  const hole=course.holes[index],r=course.rotation,c=Math.cos(r),s=Math.sin(r);
  const rotate=p=>({x:p.x*c-p.z*s,z:p.x*s+p.z*c});
  return {...hole,start:rotate(hole.start),cup:rotate(hole.cup),rotation:r,grainAngle:hole.grainAngle+r,shoulderRise:0,courseId,index,difficulty:index+1,par:index<6?2:3};
}

// Daily Pinehaven has its own terrain, independent of all three nine-hole cards.
// Short banks give two strokes, longer crossings three, and compound ridges four.
const dailyGreens = [
  {name:'Foxglove bank', read:'A raised bank runs into a shallow pocket by the flag.',
    par:2, length:5.2, slope:.022, slopeZ:-.009, wave:.008, grainAngle:-2.4,
    bumps:[bump(1.55,.7,.113,2,1.7),bump(-1.8,-2,-.055,2,1.4)]},
  {name:'Lookout pass', read:'Cross the saddle before the slope turns near the cup.',
    par:3, length:7.3, slope:-.014, slopeZ:-.016, saddle:.003, wave:.017, grainAngle:2.2,
    bumps:[bump(-1.8,.4,.16,2.1,2.2),bump(1.8,-2.5,.115,2.2,1.6)]},
  {name:'Timberline', read:'Find the gap between two shoulders, then ride the falling ridge.',
    par:4, length:8.95, slope:.011, slopeZ:.005, saddle:.004, wave:.023, grainAngle:-2.8,
    bumps:[bump(1.25,2.4,.185,2,2),bump(-1.75,-.5,.21,2.2,1.7),bump(1.3,-3,.13,2,1.5)]},
  {name:'Fern hollow', read:'A soft basin catches the ball just before the climb.',
    par:3, length:6.8, slope:.02, slopeZ:-.012, wave:-.012, grainAngle:-1.1,
    bumps:[bump(-1,1.4,-.14,2.3,1.65),bump(1.65,-2,.13,2.25,2)]},
  {name:'Juniper bend', read:'Watch the short descent curl away from the high ground.',
    par:2, length:5.7, slope:-.022, slopeZ:.013, saddle:.003, grainAngle:1.6,
    bumps:[bump(-1.45,-.85,.095,1.8,1.9),bump(.9,2.25,-.07,2.25,2)]},
  {name:'Eagle crest', read:'Carry the first rise, cross the hollow and climb to the pin.',
    par:4, length:8.45, slope:-.015, slopeZ:-.015, wave:-.026, grainAngle:2.55,
    bumps:[bump(-1.1,2,.21,2,1.65),bump(1.35,-.6,-.146,2.5,1.8),bump(.6,-3.4,.16,1.8,1.85)]},
  {name:'Sunset trail', read:'A long cross slope eases as the green rolls over the crest.',
    par:3, length:7.6, slope:.019, slopeZ:.006, wave:.013, grainAngle:.8,
    bumps:[bump(1.45,.85,.164,2.3,2),bump(-1.2,-2.3,.115,2.4,1.65)]},
  {name:'Quail run', read:'Read the shoulder beyond the dip, especially at low speed.',
    par:2, length:5.95, slope:.018, slopeZ:-.013, wave:-.011, grainAngle:2.8,
    bumps:[bump(.8,1.7,-.08,1.85,1.45),bump(1.65,-1.7,.11,1.85,1.7)]},
  {name:'Cinder falls', read:'The slope reverses on the descent to a banked finish.',
    par:4, length:9.15, slope:-.01, slopeZ:.013, saddle:-.0035, wave:.019, grainAngle:1.9,
    bumps:[bump(1.8,2,.17,2,2.25),bump(-.8,0,-.13,2.2,2),bump(-1.8,-3,.167,2.3,1.75)]}
];

export function dailyHole(day) {
  // Local calendar ordinal as a seed. Vary the landform itself, the lie, the
  // grain and the pin without depending on the browser's random sequence.
  let seed=Math.imul(day,0x9e3779b1)>>>0;
  const offset=range=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return range*(seed/2147483648-1);
  };
  const index=((day%dailyGreens.length)+dailyGreens.length)%dailyGreens.length;
  const {length,bumps,...base}=dailyGreens[index];
  const side=offset(1)<0?-1:1, half=(length+offset(.38))/2, line=offset(.74), centre=offset(.42);
  return {...base, courseId:'daily', shoulderRise:0, rotation:0,
    start:{x:centre+line,z:half+.2}, cup:{x:centre-line,z:.2-half},
    slope:side*(base.slope+offset(.004)), slopeZ:base.slopeZ+offset(.004),
    saddle:side*(base.saddle??0), wave:side*(base.wave??0), grainAngle:side*(base.grainAngle+offset(.42)),
    bumps:bumps.map(b=>bump(side*(b.x+offset(.31)),b.z+offset(.28),b.amplitude*(1+offset(.17)),b.wx,b.wz))};
}
