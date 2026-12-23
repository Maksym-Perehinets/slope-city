/* Hunger and tiredness, worked out from two saved clock times. Nothing is added up per tick. */
import type { ResidentState } from './residents';
import { HOUR } from './schedule';

type Needs = Pick<ResidentState, 'activity' | 'ateAt' | 'restedAt'>;

/** Hunger grows for eight hours after a meal. */
const STARVED = 8 * HOUR;
/** Tiredness grows for sixteen hours. Sleep takes it away twice as fast. */
const EXHAUSTED = 16 * HOUR;
const SLEEP = 2;
/** Someone looks for food or a bed once the need is this strong. */
const STRONG = 0.75;

/** From 0 to 1. */
export const hunger = ({ ateAt }: Needs, time: number) =>
  Math.min(1, Math.max(0, time - ateAt) / STARVED);

/** From 0 to 1. Awake `restedAt` is behind them, asleep it is ahead. */
export const tiredness = ({ activity, restedAt }: Needs, time: number) =>
  activity === 'asleep'
    ? Math.min(1, (Math.max(0, restedAt - time) * SLEEP) / EXHAUSTED)
    : Math.min(1, Math.max(0, time - restedAt) / EXHAUSTED);

export const isHungry = (person: Needs, time: number) => hunger(person, time) >= STRONG;
export const isTired = (person: Needs, time: number) => tiredness(person, time) >= STRONG;

/** `restedAt` for someone who falls asleep now. */
export const sleepUntil = ({ restedAt }: Needs, time: number) =>
  time + Math.floor(Math.min(EXHAUSTED, time - restedAt) / SLEEP);

/** `restedAt` for someone who gets up now. What is left of the tiredness stays. */
export const awakeSince = ({ restedAt }: Needs, time: number) =>
  time - Math.max(0, restedAt - time) * SLEEP;

/** Clock times when a need starts to matter or a sleep is over. */
export const needChanges = ({ activity, ateAt, restedAt }: Needs): number[] => [
  ateAt + STRONG * STARVED,
  activity === 'asleep' ? restedAt : restedAt + STRONG * EXHAUSTED,
];
