import { COURSES } from './tuning.js';
export function newRound(courseId='pines') {
  const course=COURSES.find(c=>c.id===courseId);
  if(!course)throw new RangeError('Unknown course');
  return {courseId,holeIndex:0,scores:Array(course.holes.length).fill(null)};
}
export function recordHole(round,strokes) {
  if(!Number.isInteger(strokes)||strokes<1)throw new RangeError('A hole needs a stroke');
  round.scores[round.holeIndex]=strokes;
}
export function nextHole(round) {
  if(round.scores[round.holeIndex]===null||round.holeIndex===round.scores.length-1)return false;
  round.holeIndex++;return true;
}
export const roundTotal=round=>round.scores.reduce((total,score)=>total+(score??0),0);
export const roundComplete=round=>round.scores.every(score=>Number.isInteger(score)&&score>0);
