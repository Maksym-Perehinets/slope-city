import './styles/main.css';
import { initControls } from './app/controls';
import { $ } from './app/dom';
import { connectPorch } from './app/porch';
import { connectResidents } from './app/live-residents';
import { startLoop } from './app/loop';
import { initViewer } from './app/state';
import { openTown } from './app/town-view';
import { initWalkInput } from './app/walk-input';
import { loadModels } from './engine';
import { assets } from './towns/hollow-pine/town';

async function start(): Promise<void> {
  const msg = $<HTMLElement>('msg');
  msg.textContent = 'Loading Hollow Pine…';
  try {
    await loadModels(assets);
    openTown();
  } catch (error) {
    console.error(error);
    msg.textContent = error instanceof Error ? error.message : 'Could not open Hollow Pine.';
    const retry = document.createElement('button');
    retry.textContent = 'Retry';
    retry.onclick = start;
    msg.append(retry);
    return;
  }
  initControls();
  initWalkInput();
  startLoop();
  if (import.meta.env.MODE === 'world') {
    connectPorch();
    connectResidents();
  }
}

history.scrollRestoration = 'manual';
if (!initViewer($<HTMLCanvasElement>('cv'))) {
  $('msg').textContent = 'This browser cannot show WebGL.';
} else {
  void start();
}
