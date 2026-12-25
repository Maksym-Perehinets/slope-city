import porch from '../src/towns/hollow-pine/porch.json' with { type: 'json' };

const hour = 60 * 60 * 1000;
/** Four days with two lamp changes, three meals and four other resident events each, and some more. */
export const historyLimit = 40;

/** The saved world. Fills in what saves from before the residents, their errands or their needs do not have. */
export function loadClock(saved, residents) {
  if (typeof saved === 'boolean')
    saved = { time: 17 * hour, mode: saved, paused: false, fast: false, history: [] };
  const isTime = (value) => Number.isSafeInteger(value) && value >= 0;
  if (
    !isTime(saved?.time) ||
    ![true, false, 'auto'].includes(saved.mode) ||
    !['boolean', 'undefined'].includes(typeof saved.on) ||
    (saved.changedAt !== undefined && !isTime(saved.changedAt)) ||
    typeof saved.paused !== 'boolean' ||
    typeof saved.fast !== 'boolean' ||
    !Array.isArray(saved.history) ||
    saved.history.length > historyLimit ||
    !saved.history.every(
      (event) => Number.isSafeInteger(event?.time) && typeof event.text === 'string',
    )
  )
    throw new Error('Invalid lamp save');
  const { time, mode, changedAt = time } = saved;
  const on = mode === 'auto' ? (saved.on ?? residents.lit(porch.id, time)) : mode;
  return { ...saved, on, changedAt, residents: residents.load(saved.residents, time) };
}

function record(clock, time, text) {
  clock.history = [{ time, text }, ...clock.history.slice(0, historyLimit - 1)];
}

export const commands = [true, false, 'auto', 'pause', 'resume', 'fast', 'normal'];

/**
 * The world after `elapsed` real milliseconds and an optional owner command.
 * `onPose` hears where residents were on the way.
 */
export function advance(current, elapsed, command, residents, onPose) {
  const clock = { ...current };
  const events = [];
  if (!clock.paused) clock.time += elapsed * (clock.fast ? 600 : 60);

  // A delayed tick can hold several events. Apply owner edits after those.
  const lamp = { on: current.on, auto: current.mode === 'auto', changedAt: current.changedAt };
  clock.residents = residents.advance(
    current.residents,
    current.time,
    clock.time,
    { [porch.id]: lamp },
    { event: (event) => events.push(event), pose: onPose },
  );
  clock.on = lamp.on;
  clock.changedAt = lamp.changedAt;
  events.sort((a, b) => a.time - b.time).forEach(({ time, text }) => record(clock, time, text));

  if (command === undefined) return clock;
  if (command === 'pause' || command === 'resume') {
    clock.paused = command === 'pause';
    if (clock.paused !== current.paused)
      record(clock, clock.time, clock.paused ? 'Owner · Paused' : 'Owner · Resumed');
  } else if (command === 'fast' || command === 'normal') {
    clock.fast = command === 'fast';
    if (clock.fast !== current.fast)
      record(clock, clock.time, clock.fast ? 'Owner · Fast clock' : 'Owner · Normal clock');
  } else if (command !== current.mode) {
    clock.mode = command;
    if (command !== 'auto' && command !== clock.on) {
      clock.on = command;
      clock.changedAt = clock.time;
    }
    const mode = command === 'auto' ? 'Automatic' : 'Manual';
    record(clock, clock.time, 'Owner · ' + mode + ' · Lamp ' + (clock.on ? 'on' : 'off'));
  }
  return clock;
}
