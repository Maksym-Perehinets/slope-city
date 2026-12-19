import * as T from 'three';
import { clearInside, showB } from './buildings';
import { $, cap, reduce } from './dom';
import { fly } from './scene';
import { S, oc, state } from './state';
import { WK, walkStop } from './walk';
import type { Place } from '../towns';
import type { TownState } from './types';

/* Fly the camera to a building and find a clear view of it. */
export function blocked(st: TownState, me: Place, a: T.Vector3, b: T.Vector3): number {
  let n = 0;
  const trees = st.scene.userData.trees || [];
  for (let i = 1; i <= 24; i++) {
    const t = i / 25,
      x = a.x + (b.x - a.x) * t,
      y = a.y + (b.y - a.y) * t,
      z = a.z + (b.z - a.z) * t;
    for (const q of st.list ?? []) {
      if (q === me) continue;
      const c = Math.cos(q.ry),
        s = Math.sin(q.ry),
        dx = x - q.x,
        dz = z - q.z,
        lx = dx * c - dz * s,
        lz = dx * s + dz * c,
        pd = q.o.porch ? (q.o.porch.d || 2.4) + 0.5 : q.o.ramada || 0;
      if (
        Math.abs(lx) < q.o.w / 2 + 0.8 &&
        lz > -q.o.d / 2 - 0.8 &&
        lz < q.o.d / 2 + pd + 0.8 &&
        y < (q.y || 0) + (q.top || 6) + 0.5
      ) {
        n += 3;
        break;
      }
    }
    for (const [ox, oy, oz] of st.scene.userData.obst || [])
      if (Math.hypot(ox - x, oz - z) < 1.8 && y < oy + 2.6) {
        n += 2;
        break;
      }
    if (t < 0.7)
      for (const [kd, tx, tz, ts] of trees) {
        if (Math.abs(tx - x) > 4 || Math.abs(tz - z) > 4) continue;
        if (
          Math.hypot(tx - x, tz - z) < (kd === 'pine' ? 3 : 2.4) * ts &&
          y < st.ctx.H(tx, tz) + 11 * ts
        ) {
          n++;
          break;
        }
      }
    const g = Math.max(st.ctx.H(x, z), st.ctx.W ? st.ctx.W(x, z) : -1e9);
    if (y < g + 0.3) n += 2;
  }
  return n;
}
export function onPlace(n: number): void {
  if (WK.on) walkStop();
  const st = S[state.cur],
    p = st.list?.find((q) => q.no === n);
  if (!p) return;
  clearInside(st);
  oc.minDistance = 2;
  showB(n);
  const tg = new T.Vector3(p.x, (p.y || 0) + Math.min(4, (p.top || 6) * 0.5), p.z);
  let best: T.Vector3 | null = null,
    bs = 1e9;
  for (const D of [13, 17, 22, 10, 28])
    for (const a of [0.35, -0.35, 0.7, -0.7, 0, 1.05, -1.05])
      for (const hh of [2.2, 4.5, 8]) {
        const ang = p.ry + a,
          f = [Math.sin(ang), Math.cos(ang)],
          fx = p.x + f[0] * (p.o.d / 2 + D),
          fz = p.z + f[1] * (p.o.d / 2 + D);
        const g = Math.max(st.ctx.H(fx, fz), st.ctx.W ? st.ctx.W(fx, fz) : -1e9),
          P = new T.Vector3(fx, g + hh, fz);
        const sc = blocked(st, p, P, tg) * 10 + Math.abs(a) * 2 + hh * 0.4 + Math.abs(D - 15) * 0.1;
        if (sc < bs) {
          bs = sc;
          best = P;
        }
        if (bs < 3) break;
      }
  if (best) fly(best, tg);
  cap(p.n, p.beds ? `${p.beds} ${p.beds > 1 ? 'beds' : 'bed'}. ${p.who}` : p.who);
  document
    .querySelectorAll<SVGElement>('#map .pl[data-n]')
    .forEach((g) => g.classList.toggle('on', Number(g.dataset.n) === n));
  document
    .querySelectorAll('#shots button')
    .forEach((b) => b.setAttribute('aria-pressed', 'false'));
  const r = $('stage').getBoundingClientRect();
  if (r.top < 0 || r.bottom > innerHeight)
    $('stage').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
}
