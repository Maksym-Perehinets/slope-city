import { clearInside, inside, setInside, showB } from './buildings';
import { $, cap, esc, pressed, reduce } from './dom';
import { plan } from './plan';
import { people } from './residents';
import { build, fly, place, setMood, vec } from './scene';
import { town, setTown, state } from './state';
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
  $('shots').innerHTML = st.ctx.shots
    .map(
      (s, i) =>
        `<button data-s="${i}" aria-pressed="false"><span class="tx"><strong>${esc(s.n)}</strong><em>${esc(st.v.moods[s.m].n)}. ${esc(s.t)}</em></span></button>`,
    )
    .join('');
}
export function shot(i: number, scroll = false): void {
  if (WK.on) walkStop();
  state.curShot = i;
  const st = town,
    s = st.ctx.shots[i];
  setMood(st, s.m);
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

export function openTown(): void {
  const st = build();
  setTown(st);
  const v = st.v;
  facts(v);
  shotsHTML(st);
  plan(st);
  people(st);
  inside(st);
  const s0 = st.ctx.shots[0];
  setMood(st, s0.m);
  pressed('mood', s0.m);
  if (s0.ins) shot(0);
  else place(st, s0);
  cap(s0.n, s0.t);
  document.querySelector('#shots button')?.setAttribute('aria-pressed', 'true');
  $('msg').hidden = true;
}
