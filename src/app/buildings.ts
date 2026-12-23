import * as T from 'three';
import * as E from '../engine';
import { debug } from './debug';
import { $, esc } from './dom';
import { RC, floorSVG } from './floorplan';
import { fly } from './scene';
import { oc, town, view } from './state';
import { WK, walkStop } from './walk';
import type { BuildingPlace } from '../towns';
import type { TownState } from './types';

/* The building panel, cutaway and stand-inside views. */
export function showB(n: number): void {
  const st = town,
    p = st.list.find((q) => q.no === n);
  if (!p) return;
  st.selB = n;
  const D = st.v.interiors.buildings[p.n];
  document
    .querySelectorAll<HTMLElement>('#bchips button')
    .forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.b) === n)));
  if (!D) {
    $('bdet').innerHTML = `<div class="info"><h3>${esc(p.n)}</h3><p>${esc(p.who)}</p></div>`;
    return;
  }
  let k = 0;
  const F = D.fl.map((f, i) => {
    const r = floorSVG(p, f, i, k);
    k = r.n;
    return Object.assign(r, { f });
  });
  const rooms = F.flatMap((r) =>
    r.rooms.map(
      ([no, rm]) =>
        `<li><i>${no}</i><div><strong>${esc(rm[0])}${rm[3] ? `<em>${rm[3]} ${rm[3] > 1 ? 'beds' : 'bed'}</em>` : ''}</strong><span>${esc(rm[2])}</span></div></li>`,
    ),
  ).join('');
  $('bdet').innerHTML =
    `<div><div class="plans">${F.map((r) => `<figure><figcaption>${esc(r.f.n)} · ${p.o.w} × ${p.o.d} m</figcaption>${r.svg}</figure>`).join('')}</div><div class="key">${Object.values(
      RC,
    )
      .map((c) => `<span style="--k:${c[0]}">${c[1]}</span>`)
      .join('')}<span style="--k:#c9b48a">Bed</span></div></div>
 <div class="info"><h3>${esc(p.n)}</h3><p class="meta"><span>No. <b>${p.no}</b></span><span>${esc(D.role)}</span><span><b>${p.beds}</b> ${p.beds === 1 ? 'bed' : 'beds'}</span><span>${D.fl.length} ${D.fl.length > 1 ? 'floors' : 'floor'}</span></p><p class="why"><strong>Why it stands here</strong>${esc(D.why)}</p><p class="meta">${esc(p.who)}</p><ol class="rooms">${rooms}</ol><div id="insbar" class="insbar"><button data-act="cut" aria-pressed="false">Cutaway</button><button data-act="eye" aria-pressed="false">Stand inside</button><button data-act="walk" aria-pressed="false">Walk inside</button>${(p.o.fl ?? 1) > 1 ? `<button data-fl="0" aria-pressed="false">${esc(D.fl[0].n)}</button><button data-fl="1" aria-pressed="false">${esc(D.fl[1].n)}</button>` : ''}<button data-act="out" aria-pressed="false">Outside</button><button class="go3d" data-n="${p.no}">Fly to it</button></div></div>`;
}
export function inside(st: TownState): void {
  const list = st.list;
  $('bchips').innerHTML = list
    .map((p) => `<button data-b="${p.no}" aria-pressed="false"><b>${p.no}</b>${esc(p.n)}</button>`)
    .join('');
  const W = st.v.interiors;
  $('vis').innerHTML = (W.visitors || [])
    .map(
      (v) =>
        `<div><b>${esc(v[1])}</b><strong>${esc(v[0])}</strong><small>${esc(v[2])}</small><p>${esc(v[3])}</p></div>`,
    )
    .join('');
  showB(st.selB || list.find((p) => p.beds > 2)?.no || 1);
}
/** Show or hide the baked meshes of a cutaway layer. */
function setLayer(layer: T.Group, visible: boolean): void {
  const baked: T.Mesh[] = layer.userData.baked ?? [];
  baked.forEach((mesh) => (mesh.visible = visible));
}
export function clearInside(st: TownState | undefined): void {
  if (!st || !st.ins) return;
  const { roof, up } = st.ins.p.model;
  setLayer(roof, true);
  setLayer(up, true);
  st.pool.forEach((l) => (l.intensity = 0));
  st.ins = null;
  oc.minDistance = 2;
  view.r.shadowMap.needsUpdate = true;
  const ib = $<HTMLElement>('insbar');
  if (ib) ib.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', 'false'));
}
export function lightRooms(st: TownState, p: BuildingPlace | undefined, fl: number): E.Room[] {
  const g = p?.model.group,
    h = p?.o.h ?? E.HOUSE_DEFAULTS.h;
  const rooms = (p?.data.rooms ?? [])
    .filter((r) => r.fi === fl)
    .sort((a, b) => (b.x1 - b.x0) * (b.z1 - b.z0) - (a.x1 - a.x0) * (a.z1 - a.z0));
  st.pool.forEach((l, i) => {
    const r = rooms[i];
    if (!g || !r) {
      l.intensity = 0;
      return;
    }
    l.position.copy(
      g.localToWorld(new T.Vector3((r.x0 + r.x1) / 2, r.y + h - 0.8, (r.z0 + r.z1) / 2)),
    );
    // Limit overlap through partitions while keeping the centre of large halls lit.
    l.distance = Math.min(9, 3.5 + Math.hypot(r.x1 - r.x0, r.z1 - r.z0) * 0.45);
    l.intensity = 0.95;
  });
  return rooms;
}
/** Look into a floor. The camera stays where it is. */
function openInside(st: TownState, p: BuildingPlace, mode: string, fl: number): E.Room[] {
  clearInside(st);
  if (mode === 'cut') {
    setLayer(p.model.roof, false);
    if (fl === 0) setLayer(p.model.up, false);
  }
  st.ins = { p, mode, fl };
  view.r.shadowMap.needsUpdate = true;
  const ib = $<HTMLElement>('insbar');
  if (ib && st.selB === p.no)
    ib.querySelectorAll('button').forEach((b) =>
      b.setAttribute(
        'aria-pressed',
        String(
          (b.dataset.act === mode && !b.dataset.fl) ||
            (b.dataset.fl !== undefined && +b.dataset.fl === fl),
        ),
      ),
    );
  return lightRooms(st, p, fl);
}
export function openCutaway(st: TownState, p: BuildingPlace, fl: number): void {
  openInside(st, p, 'cut', fl);
}
export function setInside(st: TownState, p: BuildingPlace, mode: string, fl?: number): void {
  if (WK.on) walkStop();
  fl = Math.min(fl || 0, (p.o.fl || 1) - 1);
  const cut = mode === 'cut';
  const rooms = openInside(st, p, mode, fl);
  const g = p.model.group,
    o = p.o,
    h = o.h ?? E.HOUSE_DEFAULTS.h;
  let P, G;
  if (cut) {
    const c = g.localToWorld(new T.Vector3(0, fl * h, 0)),
      f = [Math.sin(p.ry), Math.cos(p.ry)],
      D = Math.max(o.w, o.d);
    P = new T.Vector3(
      c.x + f[0] * (o.d * 0.55 + D * 0.35) + f[1] * D * 0.25,
      c.y + h + D * 0.95,
      c.z + f[1] * (o.d * 0.55 + D * 0.35) - f[0] * D * 0.25,
    );
    G = new T.Vector3(c.x - f[0] * 0.6, c.y + 0.6, c.z - f[1] * 0.6);
    oc.minDistance = 2;
  } else {
    const r = rooms[0];
    const cx = (r.x0 + r.x1) / 2;
    P = g.localToWorld(new T.Vector3(cx + (r.x1 - r.x0) * 0.18, r.y + 1.62, r.z1 - 0.55));
    G = g.localToWorld(new T.Vector3(cx - (r.x1 - r.x0) * 0.1, r.y + 1.35, r.z0 + 0.6));
    oc.minDistance = 0.05;
  }
  if (debug.DBG) console.log('INS', p.n, mode, fl, JSON.stringify(P), JSON.stringify(G));
  fly(P, G);
}
