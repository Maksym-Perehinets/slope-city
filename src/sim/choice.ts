/* What someone may do now and what they want to do. Doing it is up to residents.ts. */
import type { Errand, Lamps, ResidentRecord, ResidentState } from './residents';
import { isHungry, isTired } from './needs';
import { GET_READY, HOUR, duty, isClosing, isLit, lastAt, nextAt } from './schedule';

/** `work`, `bed` or the ID of an errand. */
export type Goal = string;

/** From most to least important. What they have started comes first, except work and quiet things. */
const PRIORITIES = ['lamp', 'wash', 'meal', 'door', 'work', 'bed', 'quiet'] as const;
type Kind = (typeof PRIORITIES)[number];

/** No meal starts this long before the next job. */
const BEFORE_A_JOB = HOUR;
/** Only someone who has just got up washes. */
const MORNING = HOUR;

const kindOf = ({ errands }: ResidentRecord, goal: Goal): Kind =>
  errands.find(({ id }) => id === goal)?.kind ?? (goal as 'work' | 'bed');

/** What someone is busy with, or null. */
export function goalOf({ activity, errand }: ResidentState): Goal | null {
  if (activity === 'idle') return null;
  if (activity === 'asleep' || activity === 'toBed') return 'bed';
  return errand ?? 'work';
}

/** Whether a lamp needs a hand and its keeper is around for it. */
export function isLampDue(
  record: ResidentRecord,
  { lamp, dusk }: Extract<Errand, { kind: 'lamp' }>,
  person: ResidentState,
  time: number,
  lamps: Lamps,
): boolean {
  const { auto, on } = lamps[lamp];
  return auto && on !== isLit(record, dusk, time) && (person.onShift || isClosing(record, time));
}

/** Whether getting ready, dusk or the end of the shift is close. */
function isJobNear({ shift, errands }: ResidentRecord, time: number, lamps: Lamps): boolean {
  const jobs = [shift.start * HOUR - GET_READY, shift.end * HOUR];
  for (const errand of errands)
    if (errand.kind === 'lamp' && lamps[errand.lamp].auto) jobs.push(errand.dusk * HOUR);
  return jobs.some((at) => nextAt(at, time) - time <= BEFORE_A_JOB);
}

/** Step 1. Everything the clock and the rules of the house allow, wanted or not. */
export function allowed(
  record: ResidentRecord,
  person: ResidentState,
  time: number,
  lamps: Lamps,
): Goal[] {
  const now = duty(record, time);
  const current = goalOf(person);
  const isAllowed = (errand: Errand): boolean => {
    const started = errand.id === current;
    if (started && person.activity === 'atErrand' && errand.kind !== 'quiet') return true;
    const isNew = !person.done.includes(errand.id);
    switch (errand.kind) {
      case 'lamp':
        return isLampDue(record, errand, person, time, lamps);
      case 'door':
        return now === 'early' && isNew;
      case 'wash':
        return started || (now === 'off' && isNew && time - person.restedAt < MORNING);
      case 'meal': {
        // A shift has one break.
        const isFree = now === 'off' || person.ateAt < lastAt(record.shift.start * HOUR, time);
        return started || (now !== 'early' && isFree && !isJobNear(record, time, lamps));
      }
      case 'quiet':
        return now === 'off' && isNew;
    }
  };
  const goals = record.errands.filter(isAllowed).map(({ id }) => id);
  if (now !== 'off') goals.push('work');
  // The lamp first, even while the way to it is blocked.
  else if (current === 'bed' || !goals.some((goal) => kindOf(record, goal) === 'lamp'))
    goals.push('bed');
  return goals.filter((goal) => (person.blocked[goal] ?? 0) <= time);
}

/** Step 2. The one of these that someone wants most, or null. */
export function choose(
  record: ResidentRecord,
  person: ResidentState,
  options: Goal[],
  time: number,
): Goal | null {
  const current = goalOf(person);
  const isCurrent = (goal: Goal) => goal === current;
  const kind = current && kindOf(record, current);
  if (kind !== 'work' && kind !== 'quiet' && options.some(isCurrent)) return current;
  for (const kind of PRIORITIES) {
    if (kind === 'meal' && !isHungry(person, time)) continue;
    if (kind === 'bed' && !isTired(person, time)) continue;
    const goals = options.filter((goal) => kindOf(record, goal) === kind);
    if (goals.length) return goals.find(isCurrent) ?? goals[0];
  }
  return null;
}
