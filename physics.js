import { TUNING as T } from './tuning.js';

export let H=Object.freeze({...T,slopeZ:0,rotation:0,wave:0,saddle:0,bumps:[]});
export function setHole(hole) { H=Object.freeze({...T,slopeZ:0,rotation:0,wave:0,saddle:0,bumps:[],...hole}); }
function landform(x,z) {
  const c=Math.cos(H.rotation),s=Math.sin(H.rotation),lx=c*x+s*z,lz=-s*x+c*z;
  let y=H.slope*lx+H.slopeZ*lz+H.saddle*lx*lz+H.wave*lx*Math.sin(lz*.8);
  let gx=H.slope+H.saddle*lz+H.wave*Math.sin(lz*.8);
  let gz=H.slopeZ+H.saddle*lx+H.wave*lx*.8*Math.cos(lz*.8);
  for(const b of H.bumps){const dx=lx-b.x,dz=lz-b.z,v=b.amplitude*Math.exp(-.5*((dx/b.wx)**2+(dz/b.wz)**2));y+=v;gx-=v*dx/(b.wx*b.wx);gz-=v*dz/(b.wz*b.wz);}
  // Use the same profile and its exact derivatives for the mesh, contours
  // and roll. A channel bends along z, so its centre also affects the grade.
  if(H.channel) {
    const {x:centre,relief,width,bend,frequency,phase}=H.channel;
    const a=frequency*lz+phase, offset=lx-centre-bend*Math.sin(a);
    const lift=relief*Math.exp(-.5*(offset/width)**2);
    const across=-lift*offset/(width*width);
    y+=lift;
    gx+=across;
    gz-=across*bend*frequency*Math.cos(a);
  }
  if(H.shelves) for(const {z:edge,rise,width,skew} of H.shelves) {
    // A smooth step has level landings and a continuous slope at both ends.
    const t=Math.tanh((edge+skew*lx-lz)/width);
    const grade=.5*rise*(1-t*t)/width;
    y+=.5*rise*t;
    gx+=grade*skew;
    gz-=grade;
  }
  return {y,x:c*gx-s*gz,z:s*gx+c*gz};
}
export function height(x,z) {
  return landform(x,z).y+H.shoulderRise*Math.max(0,x-H.shoulderStart)**2+T.edgeRise*Math.max(0,Math.abs(x)-5)**2+T.edgeRise*Math.max(0,Math.abs(z)-8)**2;
}
export function gradient(x,z) {
  const g=landform(x,z);
  return {x:g.x+2*H.shoulderRise*Math.max(0,x-H.shoulderStart)+2*T.edgeRise*Math.max(0,Math.abs(x)-5)*Math.sign(x),z:g.z+2*T.edgeRise*Math.max(0,Math.abs(z)-8)*Math.sign(z)};
}
export function grainDirection(){return {x:Math.sin(H.grainAngle),z:-Math.cos(H.grainAngle)};}
function smoothstep(a, b, value) {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
export function turfResistance(x, z, vx, vz) {
  const speed = Math.hypot(vx, vz), grain = grainDirection();
  const alignment = speed > 0 ? (vx * grain.x + vz * grain.z) / speed : 0;
  // Use the same elliptical fringe boundary as the terrain's colour bands.
  const edge = Math.hypot(x / 7.9, z / 10.8);
  const fringe = smoothstep(0.89, 1.04, edge);
  const base = T.rollingResistance + (T.fringeResistance - T.rollingResistance) * fringe;
  return base * (1 - T.grainStrength * alignment);
}
export function newBall() {
  return { ...H.start, vx: 0, vz: 0, rolling: false, holed: false, travel: 0, rollTime: 0, cupEntry: null };
}
export function strike(ball, angle, power) {
  if (ball.rolling || ball.holed) return false;
  const speed = T.minSpeed + Math.max(0, Math.min(1, power)) * (T.maxSpeed - T.minSpeed);
  ball.vx = Math.sin(angle) * speed;
  ball.vz = -Math.cos(angle) * speed;
  ball.travel = 0; ball.rollTime = 0; ball.cupEntry = null; ball.rolling = true;
  return true;
}
// Sweep the whole travelled segment through the opening: the ball need not
// stop over the cup, hit its exact centre, or land inside it on a sampled frame.
export function cupEntryForSegment(startX, startZ, endX, endZ, speed) {
  const mx=startX-H.cup.x, mz=startZ-H.cup.z;
  const dx=endX-startX, dz=endZ-startZ, length2=dx*dx+dz*dz;
  const radius2=T.cupRadius*T.cupRadius;
  const dot=mx*dx+mz*dz;
  const closest=length2>1e-12 ? Math.max(0,Math.min(1,-dot/length2)) : 0;
  const nearest2=(mx+dx*closest)**2+(mz+dz*closest)**2;
  if(nearest2>radius2+1e-12) return null;
  const miss2=length2>1e-12 ? Math.max(0,mx*mx+mz*mz-dot*dot/length2) : nearest2;
  const chordFraction=Math.sqrt(Math.max(0,1-miss2/radius2));
  const allowedSpeed=T.lipCaptureSpeed+(T.captureSpeed-T.lipCaptureSpeed)*chordFraction;
  if(speed>allowedSpeed) return null;
  let entry=0;
  if(length2>1e-12 && mx*mx+mz*mz>radius2) {
    const discriminant=Math.max(0,dot*dot-length2*(mx*mx+mz*mz-radius2));
    entry=Math.max(0,Math.min(1,(-dot-Math.sqrt(discriminant))/length2));
  }
  return {x:startX+dx*entry,z:startZ+dz*entry,speed};
}
function capture(ball, oldX, oldZ) {
  const entry=cupEntryForSegment(oldX,oldZ,ball.x,ball.z,Math.hypot(ball.vx,ball.vz));
  if(!entry) return;
  ball.cupEntry=entry;
  ball.x=H.cup.x;ball.z=H.cup.z;
  ball.vx=ball.vz=0;ball.rolling=false;ball.holed=true;
}
export function step(ball, dt = T.fixedStep) {
  if (!ball.rolling) return;
  ball.rollTime += dt;
  const slope = gradient(ball.x, ball.z);
  const ax = -T.gravity * slope.x, az = -T.gravity * slope.z;
  const speed = Math.hypot(ball.vx, ball.vz);
  const staticResistance = turfResistance(ball.x, ball.z, ax, az) * T.staticFrictionRatio;
  if (speed < T.settleSpeed && Math.hypot(ax, az) < staticResistance) {
    ball.vx = ball.vz = 0; ball.rolling = false;
    capture(ball, ball.x, ball.z);
    return;
  }
  ball.vx += ax * dt; ball.vz += az * dt;
  const acceleratedSpeed = Math.hypot(ball.vx, ball.vz);
  if (acceleratedSpeed > 0) {
    const resistance = turfResistance(ball.x, ball.z, ball.vx, ball.vz);
    const nextSpeed = Math.max(0, acceleratedSpeed - (resistance + T.speedDrag * acceleratedSpeed) * dt);
    ball.vx *= nextSpeed / acceleratedSpeed; ball.vz *= nextSpeed / acceleratedSpeed;
  }
  const oldX = ball.x, oldZ = ball.z;
  ball.x += ball.vx * dt; ball.z += ball.vz * dt;
  ball.travel += Math.hypot(ball.x - oldX, ball.z - oldZ);
  capture(ball, oldX, oldZ);
  for (const [axis, velocity, limit] of [['x','vx',T.halfWidth - 0.15], ['z','vz',T.halfLength - 0.15]]) {
    if (Math.abs(ball[axis]) > limit) {
      ball[axis] = Math.sign(ball[axis]) * limit;
      ball[velocity] *= -0.25;
    }
  }
}
// Sub-millimetre-to-3 mm turf chatter is visual only: it never randomly changes
// the line or removes ground friction. Distance-driven motion remains repeatable.
export function turfLift(ball) {
  if (!ball.rolling || ball.holed) return 0;
  const fade = smoothstep(T.turfHopFadeSpeed, 2.6, Math.hypot(ball.vx, ball.vz));
  const ripple = 0.65 * Math.sin(ball.travel * 23) ** 2 + 0.35 * Math.sin(ball.travel * 47) ** 2;
  return T.turfHopHeight * fade * ripple;
}
export function simulate(angle, power) {
  const ball = newBall(); strike(ball, angle, power);
  for (let i = 0; i < 240 * 60 && ball.rolling; i++) step(ball);
  return ball;
}
