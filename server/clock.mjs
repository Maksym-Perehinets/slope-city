const hour = 60 * 60 * 1000;
const dawn = 6 * hour;
const dusk = 18 * hour;
const halfDay = 12 * hour;
/** About four days with two lamp changes and four resident events each. */
export const historyLimit = 24;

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
    saved.history.length > historyLimit ||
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

  // A delayed tick can cross both boundaries. Apply owner edits after those events.
  if (clock.mode === 'auto') {
    const next = dawn + (Math.floor((current.time - dawn) / halfDay) + 1) * halfDay;
    for (let time = next; time <= clock.time; time += halfDay) {
      events.push({
        time,
        text: time % (24 * hour) === dusk ? 'Dusk · Lamp on' : 'Dawn · Lamp off',
      });
    }
  }
  clock.residents = residents.advance(current.residents, current.time, clock.time, {
    event: (event) => events.push(event),
    pose: onPose,
  });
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
    const mode = command === 'auto' ? 'Automatic' : 'Manual';
    record(clock, clock.time, 'Owner · ' + mode + ' · Lamp ' + (lampOn(clock) ? 'on' : 'off'));
  }
  return clock;
}
