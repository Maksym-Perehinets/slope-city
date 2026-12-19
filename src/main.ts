import './styles/main.css';
import { initControls } from './app/controls';
import { $ } from './app/dom';
import { startLoop } from './app/loop';
import { initViewer } from './app/state';
import { openTown } from './app/town-view';
import { initWalkInput } from './app/walk-input';

history.scrollRestoration = 'manual';
if (!initViewer($<HTMLCanvasElement>('cv'))) {
  $('msg').textContent = 'This browser cannot show WebGL.';
} else {
  openTown();
  initControls();
  initWalkInput();
  startLoop();
}
