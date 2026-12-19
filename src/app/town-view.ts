import { clearInside, inside, setInside, showB } from './buildings';
import { $, cap, esc, pressed, reduce } from './dom';
import { plan } from './plan';
import { people } from './residents';
import { applyPost, build, fly, place, setMood, snap, vec } from './scene';
import { S, state } from './state';
import { WK, walkStop } from './walk';
import type { TownDef } from '../towns';
import type { TownState } from './types';

/* Open a town: facts, shots, plan, residents and the first view. */
export function facts(v: TownDef): void {
  $('facts').innerHTML = [
    ['The look', v.look],
    ['The weird part', v.weird],
    ['The land', v.elev],
  ]
    .map(([h, t]) => `<div><h3>${h}</h3><p>${esc(t)}</p></div>`)
    .join('');
}
export function shotsHTML(st: TownState): void {
  $('shots').innerHTML = (st.v.shots ?? [])
    .map(
      (s, i) =>
        `<button data-s="${i}" aria-pressed="false"><canvas id="sh${i}" width="384" height="216"></canvas><span class="tx"><strong>${esc(s.n)}</strong><em>${esc(st.v.moods[s.m].n)}. ${esc(s.t)}</em></span></button>`,
    )
    .join('');
}
export function shot(i: number, scroll = false): void {
  if (WK.on) walkStop();
  state.curShot = i;
  const st = S[state.cur],
    s = st.v.shots![i];
  setMood(st, s.m);
  applyPost(st);
  pressed('mood', s.m);
  clearInside(st);
  if (s.ins) {
    const ins = s.ins;
    const p = st.list?.find((q) => q.n === ins.n);
    if (p) {
      showB(p.no!);
      setInside(st, p, ins.mode, ins.fl);
    }
  } else fly(vec(st, s.p, s.abs), vec(st, s.g, s.abs));
  cap(s.n, s.t);
  document
    .querySelectorAll<HTMLElement>('#shots button')
    .forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.s) === i)));
  document.querySelectorAll('#map .pl').forEach((g) => g.classList.remove('on'));
  if (scroll) {
    const r = $('stage').getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight)
      $('stage').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  }
}

export function open(i: number): void {
  if (WK.on) walkStop();
  if (state.cur >= 0 && S[state.cur]) clearInside(S[state.cur]);
  const st = build(i);
  state.cur = i;
  const v = st.v;
  document.documentElement.style.setProperty('--acc', v.acc);
  document
    .querySelectorAll<HTMLElement>('#pick button')
    .forEach((b) => b.setAttribute('aria-current', String(Number(b.dataset.i) === i)));
  $('vname').textContent = v.name;
  $('vtag').textContent = v.tag;
  if (!st.C) st.C = st.scene.userData.C;
  facts(v);
  shotsHTML(st);
  plan(st);
  people(st);
  inside(st);
  const shots = v.shots ?? [];
  shots.forEach((s, j) => snap(st, s, $<HTMLCanvasElement>('sh' + j)));
  const s0 = shots[0];
  setMood(st, s0.m);
  applyPost(st);
  pressed('mood', s0.m);
  if (s0.ins) shot(0);
  else place(st, s0);
  cap(s0.n, s0.t);
  document.querySelector('#shots button')?.setAttribute('aria-pressed', 'true');
  if (location.hash.slice(1) !== v.id) history.replaceState(null, '', '#' + v.id);
  $('msg').hidden = true;
}
