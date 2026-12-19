import { $, reduce } from './dom';
import { markCam } from './plan';
import { draw, tick } from './scene';
import { S, cam, oc, state } from './state';
import { WK, walkTick } from './walk';

/* The render loop and the export hook. */
export function startLoop(): void {
  let vis = true;
  const stageObs = new IntersectionObserver((es) => {
    vis = es[0].isIntersecting;
  });
  stageObs.observe($('stage'));
  let fr = 0,
    lastT = 0;
  function loop(now: number) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - (lastT || now)) / 1000);
    lastT = now;
    if (state.cur < 0 || !vis) return;
    const st = S[state.cur];
    if (WK.on) walkTick(dt);
    else if (state.tw) {
      const k = Math.min(1, (now - state.tw.s) / 1200),
        e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      cam.position.lerpVectors(state.tw.p0, state.tw.P, e);
      oc.target.lerpVectors(state.tw.t0, state.tw.G, e);
      oc.update();
      if (k === 1) state.tw = null;
    }
    if (!reduce) tick(st, now / 1000);
    draw(st);
    if (fr++ % 6 === 0) markCam();
  }
  requestAnimationFrame(loop);
  addEventListener('claude:export', (ev) => {
    if (state.cur < 0) return;
    const e = ev as CustomEvent<{ setRows(sel: string, rows: object[]): void }>;
    e.detail.setRows(
      '#ppl',
      (S[state.cur].list ?? []).map((p) => ({
        No: p.no,
        Building: p.n,
        People: p.who,
        Beds: p.beds || 0,
      })),
    );
  });
}
