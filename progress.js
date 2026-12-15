import { COURSES, HOLES, TUNING as T } from './tuning.js';

// Separate keys let a course be saved without rewriting the other two rounds.
const prefix = 'greenle:course-play:v1:';
const lastCourseKey = prefix + 'last-course';
const positive = n => Number.isSafeInteger(n) && n > 0;

function restoreSession(id, data) {
  const { round, ball, strokes, angle } = data ?? {};
  if (round?.courseId !== id || !ball || !Number.isFinite(angle) ||
      !Number.isSafeInteger(strokes) || strokes < 0) return null;

  const { holeIndex, scores } = round;
  if (!Number.isInteger(holeIndex) || holeIndex < 0 || holeIndex >= HOLES.length ||
      !Array.isArray(scores) || scores.length !== HOLES.length) return null;
  if (!scores.every((score, i) => {
    if (i < holeIndex) return positive(score);
    if (i === holeIndex && ball.holed) return positive(score) && score === strokes;
    return score === null;
  })) return null;

  const { x, z, vx, vz, rolling, holed, travel, rollTime } = ball;
  if (![x, z, vx, vz, travel, rollTime].every(Number.isFinite) ||
      Math.abs(x) > T.halfWidth || Math.abs(z) > T.halfLength ||
      travel < 0 || rollTime < 0 || typeof rolling !== 'boolean' ||
      typeof holed !== 'boolean' || (rolling && (holed || !strokes)) ||
      (!rolling && (vx !== 0 || vz !== 0))) return null;

  // Only a struck ball can resume moving. Never re-arm a backswing or replay
  // the cup animation for an already recorded score.
  return {
    round: { courseId: id, holeIndex, scores }, strokes, angle,
    ball: { x, z, vx, vz, rolling, holed, travel, rollTime, cupEntry: null },
    phase: holed ? 'holed' : rolling ? 'rolling' : 'aim'
  };
}

export function loadProgress(storage) {
  const sessions = new Map();
  let lastCourseId = COURSES[0].id;
  try {
    storage ??= globalThis.localStorage;
    for (const { id } of COURSES) {
      const raw = storage.getItem(prefix + id);
      if (!raw) continue;
      try {
        const session = restoreSession(id, JSON.parse(raw));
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
    storage.setItem(prefix + round.courseId, JSON.stringify({ round, ball, strokes, angle }));
    storage.setItem(lastCourseKey, round.courseId);
    return true;
  } catch {
    // Storage may be blocked or full. The in-memory sessions still work.
    return false;
  }
}
