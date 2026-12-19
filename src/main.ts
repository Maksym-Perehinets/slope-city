/* Entry point: the town picker, the viewer and the start sequence. */
import './styles/main.css';
import { initControls } from './app/controls';
import { debug } from './app/debug';
import { $, esc } from './app/dom';
import { startLoop } from './app/loop';
import { applyPost, build, setMood, snap } from './app/scene';
import { S, cam, initViewer, oc, state } from './app/state';
import { open } from './app/town-view';
import { initWalkInput } from './app/walk-input';
import { towns } from './towns';

$('pick').innerHTML = towns
  .map(
    (v, i) =>
      `<button data-i="${i}" style="--c:${v.acc}" aria-current="false"><canvas id="pk${i}" width="384" height="216"></canvas><span><strong>${esc(v.name)}</strong><em>${esc(v.tag)}</em></span></button>`,
  )
  .join('');

if (!initViewer($<HTMLCanvasElement>('cv'))) {
  $('msg').textContent = 'This browser cannot show WebGL.';
} else {
  initControls();
  initWalkInput();
  startLoop();
  start();
}

/** Open the town from the URL hash (or Hollow Pine), then draw the picker thumbnails. */
function start(): void {
  const hi = towns.findIndex((v) => v.id === location.hash.slice(1));
  const first =
    hi >= 0
      ? hi
      : Math.max(
          0,
          towns.findIndex((v) => v.id === 'hollow'),
        );
  setTimeout(() => {
    open(first);
    let j = debug.NOPICK ? towns.length : 0;
    const next = (): void => {
      const cur = S[state.cur];
      if (j >= towns.length) {
        setMood(cur, cur.mood!);
        applyPost(cur);
        return;
      }
      const i = j++;
      const st = build(i);
      st.C ??= st.scene.userData.C;
      const keep = { p: cam.position.clone(), t: oc.target.clone() };
      const back = cur.mood!;
      snap(st, st.v.shots![0], $<HTMLCanvasElement>('pk' + i));
      cam.position.copy(keep.p);
      oc.target.copy(keep.t);
      oc.update();
      setMood(cur, back);
      applyPost(cur);
      setTimeout(next, 40);
    };
    setTimeout(next, 60);
  }, 40);
}
