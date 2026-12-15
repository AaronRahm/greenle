import { COURSES, courseHole, TUNING as T } from './tuning.js';

// Separate keys let a course be saved without rewriting the other two rounds.
const prefix = 'greenle:course-play:v1:';
const lastCourseKey = prefix + 'last-course';
const positive = n => Number.isSafeInteger(n) && n > 0;

export function restoreLie(data) {
  const { ball, strokes, angle } = data ?? {};
  if (!ball || !Number.isFinite(angle) || !Number.isSafeInteger(strokes) ||
      strokes < 0 || (ball.holed && !strokes)) return null;
  const { x, z, vx, vz, rolling, holed, travel, rollTime } = ball;
  if (![x, z, vx, vz, travel, rollTime].every(Number.isFinite) ||
      Math.abs(x) > T.halfWidth || Math.abs(z) > T.halfLength ||
      travel < 0 || rollTime < 0 || typeof rolling !== 'boolean' ||
      typeof holed !== 'boolean' || (rolling && (holed || !strokes)) ||
      (!rolling && (vx !== 0 || vz !== 0))) return null;

  // Only a struck ball can resume moving. Never re-arm a backswing or replay
  // the cup animation for an already recorded score.
  return {
    strokes, angle,
    ball: { x, z, vx, vz, rolling, holed, travel, rollTime, cupEntry: null },
    phase: holed ? 'holed' : rolling ? 'rolling' : 'aim'
  };
}

function restoreSession(course, data) {
  const {id,holes,layoutVersion}=course;
  const session=restoreLie(data);
  if (!session || data.round?.courseId !== id) return null;
  const {strokes,ball:{holed}}=session;
  const { holeIndex, scores } = data.round;
  if (!Number.isInteger(holeIndex) || holeIndex < 0 || holeIndex >= holes.length ||
      !Array.isArray(scores) || scores.length !== holes.length) return null;
  if (!scores.every((score, i) => {
    if (i < holeIndex) return positive(score);
    if (i === holeIndex && holed) return positive(score) && score === strokes;
    return score === null;
  })) return null;
  session.round={ courseId:id, holeIndex, scores };
  // Saves made before course-specific layouts have no version. Keep scores
  // and struck balls, but place an unplayed ball or a sunk ball on its new mark.
  if ((data.layoutVersion ?? 1) !== layoutVersion) {
    const {start,cup}=courseHole(id,holeIndex);
    if(holed) Object.assign(session.ball,cup);
    else if(!strokes) Object.assign(session.ball,start);
    const from=holed ? start : session.ball;
    session.angle=Math.atan2(cup.x-from.x,from.z-cup.z);
    session.layoutChanged=true;
  }
  return session;
}

export function loadProgress(storage) {
  const sessions = new Map();
  let lastCourseId = COURSES[0].id;
  try {
    storage ??= globalThis.localStorage;
    for (const course of COURSES) {
      const {id}=course;
      const raw = storage.getItem(prefix + id);
      if (!raw) continue;
      try {
        const session = restoreSession(course, JSON.parse(raw));
        if (session) sessions.set(id, session);
      } catch {
        // A damaged record must not prevent loading other courses.
      }
    }
    const last = storage.getItem(lastCourseKey);
    if (sessions.has(last)) lastCourseId = last;
  } catch {
    return { sessions, lastCourseId, available: false };
  }
  return { sessions, lastCourseId, available: true };
}

export function saveProgress({ round, ball, strokes, angle }, storage) {
  try {
    storage ??= globalThis.localStorage;
    const {layoutVersion}=COURSES.find(c=>c.id===round.courseId);
    storage.setItem(prefix + round.courseId, JSON.stringify({ layoutVersion, round, ball, strokes, angle }));
    storage.setItem(lastCourseKey, round.courseId);
    return true;
  } catch {
    // Storage may be blocked or full. The in-memory sessions still work.
    return false;
  }
}
