import type { FloorSpec, RoomSpec } from '../engine';
import type { Fixture } from '../towns/hollow-pine/buildings';
import type { Place } from '../towns';
import { esc } from './dom';

/* 2D floor plans of a building, with furniture symbols, beds and stairs. */
export type RoomType = 'pub' | 'work' | 'sleep' | 'store';
export const RC: Record<RoomType, [colour: string, label: string]> = {
  pub: ['#5c3f2a', 'Public room'],
  work: ['#4a4430', 'Work room'],
  sleep: ['#2e3d50', 'Sleeping'],
  store: ['#3a322a', 'Storage'],
};
export const rtype = (r: RoomSpec): RoomType =>
  (r[3] ?? 0) > 0
    ? 'sleep'
    : /bar|shop|nave|dining|lobby|waiting|sala|office|post|common|stove room|main room|class|living|ticket|treatment|one room/i.test(
          r[0],
        )
      ? 'pub'
      : /kitchen|smoke|forge|work|saw|clean|bath|tack|filing|loft/i.test(r[0])
        ? 'work'
        : 'store';
export const FW = '#a88a62',
  FD = '#15100c';
export const fR = (x: number, y: number, w: number, h: number, c = FW): string =>
    `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" fill="${c}" stroke="${FD}" stroke-width=".05"/>`,
  fc = (x: number, y: number, r: number, c = FW): string =>
    `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" fill="${c}" stroke="${FD}" stroke-width=".05"/>`;
export function furn(r: RoomSpec, x: number, y0: number, rw: number, rh: number): string {
  const n = r[0].toLowerCase(),
    t = r[2].toLowerCase(),
    o: string[] = [],
    cx = x + rw / 2,
    y1 = y0 + rh,
    stove = (sx: number, sy: number) =>
      o.push(fR(sx, sy, 0.8, 0.8, '#2a2420'), fc(sx + 0.4, sy + 0.4, 0.18, '#e07a30'));
  const tables = (k: number, yA: number, yB: number) => {
    const cols = Math.max(1, Math.floor((rw - 1.6) / 2.2)),
      rows = Math.max(1, Math.floor((yB - yA) / 2.2));
    let c = 0;
    for (let j = 0; j < rows && c < k; j++)
      for (let i = 0; i < cols && c < k; i++, c++) {
        const tx = x + 1.3 + i * 2.2,
          ty = yA + 1.1 + j * 2.2;
        o.push(fc(tx, ty, 0.45));
        [
          [0, -0.7],
          [0, 0.7],
          [-0.7, 0],
          [0.7, 0],
        ].forEach(([a, b]) => o.push(fc(tx + a, ty + b, 0.16, '#7a6448')));
      }
  };
  if ((r[3] ?? 0) > 0) {
    if (/stove|warm/.test(t)) stove(x + rw - 1, y1 - 1.2);
    if (rw > 3 && !/bunk/.test(t)) o.push(fR(x + rw - 1.2, y0 + 0.25, 0.9, 0.5, '#7a5a3a'));
    return o.join('');
  }
  if (/bar room|bar and dining/.test(n)) {
    o.push(fR(x + rw - 1.1, y0 + 0.6, 0.7, rh - 1.8, '#8a5a32'));
    tables(5, y0 + 0.2, y1 - 0.8);
  } else if (
    /back bar|storeroom|store|lumber|coal|linen|box room|freight|tar|seal|sacristy|filing|tool/.test(
      n,
    )
  ) {
    for (let i = 0; i < Math.min(6, Math.floor((rw * rh) / 3)); i++) {
      const bx = x + 0.3 + (i % 2) * (rw > 1.6 ? rw - 1.2 : 0),
        by = y0 + 0.4 + Math.floor(i / 2) * 1.1;
      if (by + 0.8 < y1 - 0.3)
        o.push(
          i % 3 === 1 ? fc(bx + 0.4, by + 0.4, 0.35, '#6a4a2e') : fR(bx, by, 0.8, 0.8, '#7a6040'),
        );
    }
  } else if (/kitchen|stove end/.test(n)) {
    stove(x + 0.3, y0 + 0.3);
    o.push(fR(x + 0.3, y0 + 1.3, 0.5, Math.min(2.2, rh - 1.6), '#6a5038'));
    if (rw > 2.6) o.push(fR(cx - 0.4, y0 + rh / 2 - 0.5, 1.4, 0.9));
  } else if (/nave/.test(n)) {
    o.push(fR(cx - 1.2, y0 + 0.3, 2.4, 0.7, '#c8b48a'));
    for (let yy = y0 + 1.6; yy < y1 - 1.2; yy += 1.1) {
      o.push(fR(x + 0.5, yy, rw / 2 - 1.1, 0.4), fR(cx + 0.6, yy, rw / 2 - 1.1, 0.4));
    }
  } else if (/dining/.test(n)) {
    o.push(fR(x + 0.8, y0 + rh / 2 - 0.5, rw - 1.6, 1));
    for (let xx = x + 1.1; xx < x + rw - 1; xx += 0.9) {
      o.push(
        fc(xx, y0 + rh / 2 - 0.75, 0.16, '#7a6448'),
        fc(xx, y0 + rh / 2 + 0.75, 0.16, '#7a6448'),
      );
    }
  } else if (/barber/.test(n)) {
    o.push(fc(cx, y0 + rh / 2, 0.36, '#7a2a22'), fR(cx - 0.36, y0 + 0.2, 0.72, 0.47));
  } else if (/surgery/.test(n)) {
    o.push(fR(x + 0.8, y0 + 0.2, 0.8, 1.9, '#c8c0b0'), fR(x + rw - 0.6, y0 + 1, 0.4, 1.2));
  } else if (/shop/.test(n)) {
    o.push(
      fR(x + 0.5, y0 + 1.2, rw - 1.8, 0.6, '#8a5a32'),
      fR(x + 0.15, y0 + 0.15, rw - 0.3, 0.4, '#5a4430'),
      fR(x + 0.15, y0 + 0.6, 0.4, rh - 1.4, '#5a4430'),
    );
    for (let i = 0; i < 3; i++) o.push(fc(x + 1.2 + i * 1, y1 - 1.2, 0.35, '#6a4a2e'));
  } else if (/office|ticket|post office|front desk|lobby/.test(n)) {
    o.push(
      fR(x + 0.4, y0 + 0.5, Math.min(1.8, rw - 0.8), 0.8, '#7a5a3a'),
      fc(x + 1.2, y0 + 1.7, 0.22, '#7a6448'),
    );
    if (/lobby|desk/.test(n)) o.push(fR(x + rw - 1.2, y0 + 0.4, 0.8, 1.6));
  } else if (/cell|lockup/.test(n)) {
    for (let xx = x + 0.3; xx < x + rw - 0.2; xx += 0.3)
      o.push(
        `<line x1="${xx.toFixed(2)}" x2="${xx.toFixed(2)}" y1="${(y1 - 0.15).toFixed(2)}" y2="${(y1 - 0.55).toFixed(2)}" stroke="#9a9a9a" stroke-width=".06"/>`,
      );
    o.push(fR(x + 0.3, y0 + 0.3, 0.8, 1.9, '#6a6060'));
  } else if (/forge/.test(n)) {
    o.push(
      fR(x + 0.3, y0 + 0.3, 1.4, 1.4, '#3a2a22'),
      fc(x + 1, y0 + 1, 0.35, '#ff7a30'),
      fR(x + 2.2, y0 + 1.2, 0.8, 0.4, '#5a5a60'),
      fR(x + 0.3, y0 + 2, 0.6, 1.2, '#3a5a6a'),
    );
  } else if (/saw floor/.test(n)) {
    o.push(
      fR(x + 0.6, y0 + rh / 2 - 0.4, rw - 1.2, 0.8, '#8a6a48'),
      fc(cx, y0 + rh / 2, 0.7, '#9a9aa0'),
    );
  } else if (/workshop|tack|smoke|cleaning/.test(n)) {
    o.push(fR(x + 0.2, y0 + 0.2, rw - 0.4, 0.6, '#7a5a3a'));
    if (/workshop/.test(n))
      o.push(
        `<ellipse cx="${cx}" cy="${y0 + rh / 2 + 0.3}" rx="${Math.min(3, rw / 2 - 0.6)}" ry=".55" fill="#9a7a52" stroke="${FD}" stroke-width=".05"/>`,
      );
    if (/smoke/.test(n)) o.push(fc(cx, y0 + rh / 2, 0.6, '#ff7a30'));
  } else if (/classroom/.test(n)) {
    for (let yy = y0 + 1.2; yy < y1 - 0.6; yy += 1) o.push(fR(x + 0.5, yy, rw - 1, 0.35));
  } else if (/waiting/.test(n)) {
    stove(x + rw - 1.1, y0 + 0.3);
    for (let yy = y0 + 1.4; yy < y1 - 0.6; yy += 1.2) o.push(fR(x + 0.4, yy, rw - 2, 0.4));
  } else {
    if (/stove|hearth|fireplace/.test(t)) stove(x + 0.3, y0 + 0.3);
    if (/table/.test(t) || /main|sala|living|common|room/.test(n)) tables(1, y0 + 0.6, y1 - 0.4);
    if (/loom/.test(t)) o.push(fR(x + rw - 1.4, y1 - 1.5, 1, 1, '#6a5a7a'));
  }
  return o.join('');
}
/** Numbered room of a plan: [number, room, type]. */
export type PlanRoom = [no: number, room: RoomSpec, type: RoomType];

export function floorSVG(
  p: Place,
  f: FloorSpec,
  fi: number,
  n0: number,
): { svg: string; rooms: PlanRoom[]; n: number } {
  const w = p.o.w,
    d = p.o.d,
    pd = fi === 0 ? (p.o.porch ? p.o.porch.d || 2.4 : 0) : 0,
    P = 0.7,
    H2 = d + pd;
  const o: string[] = [];
  let y = d / 2,
    n = n0;
  const labels: string[] = [];
  const fixtures: Fixture[] | undefined = p.g?.userData.fixtures;
  const out: PlanRoom[] = [];
  f.rows.forEach((row) => {
    const rh = row.h * d,
      y0 = y - rh;
    let x = -w / 2;
    row.r.forEach((r) => {
      const rw = r[1] * w,
        t = rtype(r);
      o.push(
        `<rect x="${x}" y="${y0}" width="${rw}" height="${rh}" fill="${RC[t][0]}" stroke="#d8c8a8" stroke-width=".1"/>`,
      );
      if (!fixtures) {
        o.push(furn(r, x, y0, rw, rh));
        const beds = r[3] || 0;
        if (beds) {
          const cols = Math.max(1, Math.floor((rw - 0.3) / 1.12));
          for (let i = 0; i < beds; i++) {
            const c = i % cols,
              rr = Math.floor(i / cols),
              bx = x + 0.25 + c * 1.12,
              by = y0 + 0.25 + rr * 2.15;
            if (by + 1.9 > y0 + rh) continue;
            o.push(
              `<rect x="${bx}" y="${by}" width=".9" height="1.9" fill="#c9b48a" stroke="#15100c" stroke-width=".05"/><rect x="${bx + 0.1}" y="${by + 0.1}" width=".7" height=".4" fill="#efe4cf"/>`,
            );
          }
        }
        if (/stair|ladder/i.test(r[2]))
          o.push(
            `<g><rect x="${x + rw - 1.25}" y="${y0 + 0.15}" width="1.1" height="2.4" fill="#1e1610" stroke="#d8c8a8" stroke-width=".06"/>${[0, 1, 2, 3, 4, 5].map((k) => `<line x1="${x + rw - 1.25}" x2="${x + rw - 0.15}" y1="${y0 + 0.45 + k * 0.38}" y2="${y0 + 0.45 + k * 0.38}" stroke="#d8c8a8" stroke-width=".05"/>`).join('')}</g>`,
          );
      }
      n++;
      labels.push(
        `<circle cx="${x + 0.55}" cy="${y - 0.55}" r=".42" fill="#efe4cf"/><text x="${x + 0.55}" y="${y - 0.53}" font-size=".5" font-weight="800" fill="#15100c" text-anchor="middle" dominant-baseline="central">${n}</text>`,
      );
      {
        const mx = Math.floor((rw - 1.25) / 0.26);
        if (mx >= 4)
          labels.push(
            `<text x="${x + 1.1}" y="${y - 0.53}" font-size=".46" fill="#efe4cf" dominant-baseline="central">${esc(r[0].length > mx ? r[0].slice(0, mx - 1) + '…' : r[0])}</text>`,
          );
      }
      out.push([n, r, t]);
      x += rw;
    });
    y = y0;
  });
  o.push(
    `<rect x="${-w / 2}" y="${-d / 2}" width="${w}" height="${d}" fill="none" stroke="#efe4cf" stroke-width=".28"/>`,
  );
  if (fixtures) {
    for (const item of fixtures) {
      if (item.fi !== fi) continue;
      const { x0, x1, z0, z1, kind } = item;
      const color = item.sleeps
        ? '#c9b48a'
        : kind === 'stove'
          ? '#313135'
          : kind === 'chair'
            ? '#7a6448'
            : FW;
      o.push(
        `<g data-fixture="${esc(item.id)}">`,
        kind === 'cardTable' || (kind === 'table' && Math.abs(x1 - x0 - (z1 - z0)) < 0.01)
          ? fc((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, color)
          : fR(x0, z0, x1 - x0, z1 - z0, color),
        '</g>',
      );
    }
    const stair = p.g?.userData.stair;
    if (stair) o.push(fR(stair.x0, stair.z0, stair.x1 - stair.x0, stair.z1 - stair.z0, '#1e1610'));
  }
  o.push(...labels);
  if (fi === 0) {
    const dx = p.o.door || 0,
      dw = p.o.dw || 1.3;
    o.push(
      `<line x1="${dx - dw / 2}" x2="${dx + dw / 2}" y1="${d / 2}" y2="${d / 2}" stroke="#120d09" stroke-width=".4"/><path d="M${dx - dw / 2} ${d / 2} A${dw} ${dw} 0 0 1 ${dx + dw / 2} ${d / 2 - dw}" fill="none" stroke="#d8c8a8" stroke-width=".06"/>`,
    );
    if (pd)
      o.push(
        `<rect x="${-w / 2}" y="${d / 2 + 0.15}" width="${w}" height="${pd - 0.15}" fill="none" stroke="#b9a88d" stroke-width=".08" stroke-dasharray=".3 .2"/><text x="0" y="${d / 2 + pd / 2 + 0.1}" font-size=".5" fill="#b9a88d" text-anchor="middle" dominant-baseline="central">Porch</text>`,
      );
  }
  return {
    svg: `<svg viewBox="${-w / 2 - P} ${-d / 2 - P} ${w + 2 * P} ${H2 + 2 * P}" style="max-width:${Math.round((w + 2 * P) * 30)}px" role="img" aria-label="${esc(f.n)} plan">${o.join('')}</svg>`,
    rooms: out,
    n,
  };
}
