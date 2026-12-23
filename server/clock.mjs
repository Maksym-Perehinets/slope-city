const hour = 60 * 60 * 1000;
const dawn = 6 * hour;
const dusk = 18 * hour;
const halfDay = 12 * hour;

export function loadClock(saved) {
  if (typeof saved === 'boolean') {
    return { time: 17 * hour, mode: saved, paused: false, fast: false, history: [] };
  }
  if (
    !Number.isSafeInteger(saved?.time) ||
    saved.time < 0 ||
    ![true, false, 'auto'].includes(saved.mode) ||
    typeof saved.paused !== 'boolean' ||
    typeof saved.fast !== 'boolean' ||
    !Array.isArray(saved.history) ||
    saved.history.length > 8 ||
    !saved.history.every(
      (event) => Number.isSafeInteger(event?.time) && typeof event.text === 'string',
    )
  )
    throw new Error('Invalid lamp save');
  return saved;
}

export function lampOn({ mode, time }) {
  const local = time % (24 * hour);
  return mode === 'auto' ? local < dawn || local >= dusk : mode;
}

function record(clock, time, text) {
  clock.history = [{ time, text }, ...clock.history.slice(0, 7)];
}

export const commands = [true, false, 'auto', 'pause', 'resume', 'fast', 'normal'];

export function advance(current, elapsed, command) {
  const clock = { ...current };
  if (!clock.paused) clock.time += elapsed * (clock.fast ? 600 : 60);

  // A delayed tick can cross both boundaries. Apply owner edits after those events.
  if (clock.mode === 'auto') {
    const next = dawn + (Math.floor((current.time - dawn) / halfDay) + 1) * halfDay;
    for (let time = next; time <= clock.time; time += halfDay) {
      record(clock, time, time % (24 * hour) === dusk ? 'Dusk · Lamp on' : 'Dawn · Lamp off');
    }
  }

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
    const mode = command === 'auto' ? 'Automatic' : 'Manual';
    record(clock, clock.time, 'Owner · ' + mode + ' · Lamp ' + (lampOn(clock) ? 'on' : 'off'));
  }
  return clock;
}
