import { TUNING as T } from './tuning.js';
import { height, H } from './physics.js';

// Presentation-only. Capture has already counted; reset can cancel this pose
// immediately because there are no delayed timers or physics-side callbacks.
export function cupDropPose(entry, elapsed) {
  const t=Math.max(0,Math.min(1,elapsed/T.cupDropDuration));
  const roll=Math.min(1,t/.62);
  const ease=roll*roll*(3-2*roll);
  const fall=Math.max(0,(t-.15)/.85);
  const x=entry.x+(H.cup.x-entry.x)*ease;
  const z=entry.z+(H.cup.z-entry.z)*ease;
  const startY=height(entry.x,entry.z)+T.ballRadius;
  const bottomY=height(H.cup.x,H.cup.z)-T.cupDepth+T.ballRadius;
  return {x,z,y:startY+(bottomY-startY)*fall*fall,visible:t<1,complete:t>=1};
}
