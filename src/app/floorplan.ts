import type { Box, FloorSpec, RoomSpec } from '../engine';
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
  if (!Array.isArray(fixtures) || !fixtures.length)
    throw new Error('Missing floor plan fixtures for ' + p.n);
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
  const stair: Box | null = p.g?.userData.stair;
  if (stair) o.push(fR(stair.x0, stair.z0, stair.x1 - stair.x0, stair.z1 - stair.z0, '#1e1610'));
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
