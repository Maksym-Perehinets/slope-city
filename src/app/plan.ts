import * as E from '../engine';
import * as T from 'three';
import { $, esc } from './dom';
import { S, cam, oc, state } from './state';

/* The 2D town plan (SVG) and the camera marker on it. */
/* plan */
export function plan(st) {
  const v = st.v,
    e = v.ext,
    svg = $('map'),
    k = e.size / 100,
    H = st.ctx.H;
  if (!st.relief) {
    const m = v.moods.a;
    const W = st.ctx.W;
    st.relief = E.relief(H, (x, y, z, ny) => (st.C ? st.C(x, y, z, ny) : [0.7, 0.6, 0.45]), {
      x0: e.x0,
      z0: e.z0,
      size: e.size,
      res: 260,
      ci: 2,
      wl: 1,
      W: W || (() => -1e9),
      wc: new T.Color(v.mapWater || m.water).toArray(),
    });
  }
  svg.setAttribute('viewBox', `${e.x0} ${e.z0} ${e.size} ${e.size}`);
  const o = [
    `<image href="${st.relief}" x="${e.x0}" y="${e.z0}" width="${e.size}" height="${e.size}" preserveAspectRatio="none"/>`,
  ];
  (st.scene.userData.lines || []).forEach((L) =>
    o.push(
      `<polyline points="${L.pts.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')}" fill="none" stroke="${L.c}" stroke-width="${L.w}" stroke-linecap="round" stroke-linejoin="round" opacity=".9"${L.dash ? ` stroke-dasharray="${k * 0.6} ${k * 0.9}"` : ''}/>`,
    ),
  );
  const TC = {
      cypress: '#2e3a1e',
      pine: '#1e3024',
      cottonwood: '#5a6a26',
      dead: '#4a4038',
      saguaro: '#3e5a2e',
      joshua: '#5a5a34',
    },
    TR = { cypress: 3, pine: 2.6, cottonwood: 3.2, dead: 1.6, saguaro: 1.2, joshua: 1.8 };
  (st.scene.userData.trees || []).forEach(([kd, x, z, s]) => {
    if (x > e.x0 && x < e.x0 + e.size && z > e.z0 && z < e.z0 + e.size)
      o.push(
        `<circle cx="${x.toFixed(1)}" cy="${z.toFixed(1)}" r="${(TR[kd] * s).toFixed(1)}" fill="${TC[kd]}" stroke="#0c0906" stroke-width="${k * 0.2}" opacity=".9"/>`,
      );
  });
  st.list = st.ctx.places.filter((p) => !p.mark);
  st.list.forEach((p, i) => {
    p.no = i + 1;
  });
  st.list.forEach((p) => {
    const w = p.o.w,
      d = p.o.d,
      deg = (-p.ry * 180) / Math.PI;
    o.push(
      `<g class="pl" data-n="${p.no}" transform="translate(${p.x} ${p.z}) rotate(${deg})"><rect class="ft" x="${-w / 2}" y="${-d / 2}" width="${w}" height="${d}" fill="${p.beds ? '#d8c8a8' : '#a8957a'}" stroke-width="${k * 0.35}"/><line x1="${-w / 2}" x2="${w / 2}" y1="${d / 2}" y2="${d / 2}" stroke="#fff6e0" stroke-width="${k * 0.7}"/></g>`,
    );
  });
  st.ctx.places
    .filter((p) => p.mark)
    .forEach((p) =>
      o.push(
        `<g class="pl mk"><circle cx="${p.x}" cy="${p.z}" r="${p.r}" fill="none" stroke="#c0392b" stroke-width="${k * 0.6}" stroke-dasharray="${k} ${k * 0.7}"/><text class="lb" x="${p.x}" y="${p.z - p.r - k * 1.4}" text-anchor="middle" font-size="${k * 3}" stroke-width="${k * 0.6}">${esc(p.n)}</text></g>`,
      ),
    );
  st.list.forEach((p) =>
    o.push(
      `<g class="pl bg" data-n="${p.no}"><circle class="bd" cx="${p.x}" cy="${p.z}" r="${k * 2.3}" stroke-width="${k * 0.35}"/><text class="bt" x="${p.x}" y="${p.z + k * 0.15}" font-size="${k * 2.5}">${p.no}</text><title>${esc(p.n)}</title></g>`,
    ),
  );
  o.push(
    `<g><line id="cml" stroke="#5ae0ff" stroke-width="${k * 0.7}" stroke-linecap="round"/><circle id="cmc" r="${k * 1.5}" fill="#5ae0ff" stroke="#15100c" stroke-width="${k * 0.4}"/></g>`,
  );
  o.push(
    `<g><line x1="${e.x0 + k * 4}" x2="${e.x0 + k * 4 + 20}" y1="${e.z0 + e.size - k * 4}" y2="${e.z0 + e.size - k * 4}" stroke="#fff" stroke-width="${k * 0.6}"/><text class="lb" x="${e.x0 + k * 4 + 22}" y="${e.z0 + e.size - k * 3.2}" font-size="${k * 2.8}" stroke-width="${k * 0.5}">20 m</text><text class="lb" x="${e.x0 + e.size - k * 5}" y="${e.z0 + k * 6}" font-size="${k * 3.4}" text-anchor="middle" stroke-width="${k * 0.5}">N ↑</text></g>`,
  );
  svg.innerHTML = o.join('');
}
export function markCam() {
  const l = $('cml'),
    c = $('cmc');
  if (!l) return;
  const p = cam.position,
    t = oc.target,
    dx = t.x - p.x,
    dz = t.z - p.z,
    L = Math.hypot(dx, dz) || 1,
    k = (S[state.cur].v.ext.size / 100) * 7;
  c.setAttribute('cx', p.x.toFixed(1));
  c.setAttribute('cy', p.z.toFixed(1));
  l.setAttribute('x1', p.x.toFixed(1));
  l.setAttribute('y1', p.z.toFixed(1));
  l.setAttribute('x2', (p.x + (dx / L) * k).toFixed(1));
  l.setAttribute('y2', (p.z + (dz / L) * k).toFixed(1));
}
