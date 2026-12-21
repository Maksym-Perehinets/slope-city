import porch from '../towns/hollow-pine/porch.json';
import { $ } from './dom';
import { town } from './state';

export function connectPorch(): void {
  const token = new URLSearchParams(location.hash.slice(1)).get('owner');
  if (token) history.replaceState(null, '', location.pathname + location.search);
  const lamp = town.ctx.lamps.find((entry) => entry.l.name === porch.id)!;
  const glass = lamp.glass!;
  const amber = glass.color.clone();
  const brightness = lamp.b;
  const label = $('porchState');
  const status = $('porchStatus');
  const button = $<HTMLButtonElement>('porchSwitch');
  $('porch').hidden = false;

  let on: boolean;
  let timer: number;
  let latest = 0;
  let notice = '';
  async function sync(save = false): Promise<void> {
    clearTimeout(timer);
    const request = ++latest;
    if (save) {
      button.disabled = true;
      status.textContent = 'Saving…';
    }
    try {
      const response = await fetch('/api/lamps/' + porch.id, {
        method: save ? 'PUT' : 'GET',
        headers: token ? { Authorization: 'Bearer ' + token } : {},
        body: save ? JSON.stringify(!on) : undefined,
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) throw new Error();
      const data: { on: boolean; owner: boolean } = await response.json();
      // A slow poll may finish after the owner has pressed the switch.
      if (request !== latest) return;
      if (data.on !== on) {
        on = data.on;
        lamp.b = on ? brightness : 0;
        lamp.l.intensity = lamp.b * (town.pl ?? 1);
        if (on) glass.color.copy(amber);
        else glass.color.set(0x392c22);
        label.textContent = 'Pine Knot porch lamp · ' + (on ? 'On' : 'Off');
        button.textContent = on ? 'Turn off' : 'Turn on';
      }
      button.hidden = !data.owner;
      button.disabled = false;
      if (save) notice = 'Saved.';
      const role = data.owner ? 'Owner.' : token ? 'Observer. Owner link expired.' : 'Observer.';
      const message = (role + ' ' + notice).trim();
      if (status.textContent !== message) status.textContent = message;
    } catch {
      if (request !== latest) return;
      if (save) notice = 'Save failed. Try again.';
      button.disabled = false;
      status.textContent = save ? notice : 'Offline. ' + notice;
    }
    timer = window.setTimeout(sync, 1000);
  }
  button.onclick = () => void sync(true);
  void sync();
}
