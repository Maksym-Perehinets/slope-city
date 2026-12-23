/* What the clock asks for. Times are clock milliseconds since midnight of day 1. */
import type { ResidentRecord } from './residents';

export const MINUTE = 60 * 1000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** Free time ends this long before the shift. The barman needs 39 minutes from bed to the bar. */
export const GET_READY = 45 * MINUTE;
/** Time to finish the last jobs after the shift. */
export const CLOSING = HOUR;

/** The last clock time up to `time` with this time of day. */
export const lastAt = (timeOfDay: number, time: number) =>
  timeOfDay + Math.floor((time - timeOfDay) / DAY) * DAY;
export const nextAt = (timeOfDay: number, time: number) => lastAt(timeOfDay, time) + DAY;
/** Whether `time` lies between two whole hours of the day. The end may be after midnight. */
const isBetween = (from: number, to: number, time: number) =>
  time - lastAt(from * HOUR, time) < lastAt((to - from) * HOUR, DAY - 1);

/** Free time, getting ready or the shift. */
export function duty({ shift }: ResidentRecord, time: number): 'off' | 'early' | 'shift' {
  if (isBetween(shift.start, shift.end, time)) return 'shift';
  return nextAt(shift.start * HOUR, time) - time <= GET_READY ? 'early' : 'off';
}

/** The first hour after the shift. */
export const isClosing = ({ shift }: ResidentRecord, time: number) =>
  time - lastAt(shift.end * HOUR, time) < CLOSING;

/** Whether an automatic lamp should burn. */
export const isLit = ({ shift }: ResidentRecord, dusk: number, time: number) =>
  isBetween(dusk, shift.end, time);

/** Times of day when the schedule changes. */
export function changesOf({ shift, errands }: ResidentRecord): number[] {
  const start = shift.start * HOUR;
  const end = shift.end * HOUR;
  const dusks = errands.flatMap((errand) => (errand.kind === 'lamp' ? [errand.dusk * HOUR] : []));
  return [start - GET_READY, start, end, end + CLOSING, ...dusks];
}
