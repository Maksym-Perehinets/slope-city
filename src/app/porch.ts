import porch from '../towns/hollow-pine/porch.json';
import { $, pressed } from './dom';
import { state, town } from './state';

type Mode = boolean | 'auto';
type Command = Mode | 'pause' | 'resume' | 'normal' | 'fast';
interface Snapshot {
  owner: boolean;
  on: boolean;
  mode: Mode;
  time: number;
  /** Clock time of the last change. */
  changedAt: number;
  fast: boolean;
  paused: boolean;
  history: { time: number; text: string }[];
}

function stamp(time: number): string {
  const day = Math.floor(time / 86400000) + 1;
  return 'Day ' + day + ' · ' + new Date(time).toISOString().slice(11, 16);
}

export function connectPorch(): void {
  const token = new URLSearchParams(location.hash.slice(1)).get('owner');
  if (token) history.replaceState(null, '', location.pathname + location.search);
  const lamp = town.ctx.lamps.find((entry) => entry.l.name === porch.id)!;
  const glass = lamp.glass!;
  const amber = glass.color.clone();
  const brightness = lamp.b;
  const status = $('porchStatus');
  const log = $('porchHistory');
  const pause = $<HTMLButtonElement>('porchPause');
  const fast = $<HTMLButtonElement>('porchFast');
  const buttons = document.querySelectorAll<HTMLButtonElement>('#porch button');
  $('porch').hidden = false;

  let current: Snapshot | undefined;
  let lit: boolean | undefined;
  /** The barman is drawn a little late. Wait with his changes until he is seen at the lamp. */
  function show(): void {
    if (!current || current.on === lit) return;
    if (lit !== undefined && current.mode === 'auto' && state.shownTime < current.changedAt) return;
    lit = current.on;
    lamp.b = lit ? brightness : 0;
    lamp.l.intensity = lamp.b * (town.pl ?? 1);
    if (lit) glass.color.copy(amber);
    else glass.color.set(0x392c22);
  }
  let timer: number;
  let latest = 0;
  let notice = '';
  async function sync(command?: Command): Promise<void> {
    clearTimeout(timer);
    const request = ++latest;
    const save = command !== undefined;
    if (save) {
      buttons.forEach((button) => (button.disabled = true));
      status.textContent = 'Saving…';
    }
    try {
      const response = await fetch('/api/lamps/' + porch.id, {
        method: save ? 'PUT' : 'GET',
        headers: token ? { Authorization: 'Bearer ' + token } : {},
        body: JSON.stringify(command),
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) throw new Error();
      const data: Snapshot = await response.json();
      // A slow poll may finish after the owner has pressed the switch.
      if (request !== latest) return;
      current = data;
      show();
      const mode = data.mode === 'auto' ? ' · Automatic' : ' · Manual';
      $('porchState').textContent =
        'Pine Knot porch lamp · ' + (data.on ? 'On' : 'Off') + (data.owner ? '' : mode);
      $('porchTime').textContent =
        stamp(data.time) + (data.paused ? ' · Paused' : data.fast && !data.owner ? ' · Fast' : '');
      $('porchMode').hidden = $('porchClock').hidden = !data.owner;
      pressed('porchMode', String(data.mode));
      pause.textContent = data.paused ? 'Resume' : 'Pause';
      pause.onclick = () => void sync(data.paused ? 'resume' : 'pause');
      fast.setAttribute('aria-pressed', String(data.fast));
      fast.onclick = () => void sync(data.fast ? 'normal' : 'fast');
      const entries =
        data.history.map((event) => stamp(event.time) + ' · ' + event.text).join('\n') ||
        'No changes yet.';
      if (log.textContent !== entries) log.textContent = entries;
      if (save) notice = 'Saved.';
      const role = data.owner ? 'Owner.' : token ? 'Observer. Owner link expired.' : 'Observer.';
      const message = (role + ' ' + notice).trim();
      if (status.textContent !== message) status.textContent = message;
    } catch {
      if (request !== latest) return;
      if (save) notice = 'Save failed. Try again.';
      status.textContent = save ? notice : 'Offline. ' + notice;
    }
    buttons.forEach((button) => (button.disabled = false));
    timer = window.setTimeout(sync, 1000);
  }
  document.querySelectorAll<HTMLButtonElement>('#porchMode button').forEach((button) => {
    const value = button.dataset.v;
    button.onclick = () => void sync(value === 'auto' ? 'auto' : value === 'true');
  });
  town.ctx.anim.push(show);
  void sync();
}
