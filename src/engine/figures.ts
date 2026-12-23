import * as T from 'three';
import { add as ad, bx, cyl as cy, grp, mesh as ms } from './geometry';
import { lantern } from './props';
import { R, rr } from './random';

/** Looks of a person. Colours are '#rrggbb'; `s` is the scale. */
export interface PersonOpts {
  coat?: string;
  skin?: string;
  hat?: string | false;
  pants?: string;
  hair?: string;
  s?: number;
  dress?: boolean;
  long?: boolean;
  wave?: boolean;
  nohat?: boolean;
  rifle?: boolean;
  lamp?: boolean;
  apron?: string;
  /** Fixed arm angle. Scenery leaves it to chance. */
  arms?: number;
}

/** A person with limbs that turn around the hips and shoulders. The one at -x comes first. */
export interface Figure {
  group: T.Group;
  legs: T.Group[];
  arms: T.Group[];
}

export interface HorseOpts {
  c?: string;
  s?: number;
  graze?: boolean;
  saddle?: boolean;
}

/* ---------- people and animals (low-poly, flat colours) ---------- */
export const COATS = [
    '#4a3a2c',
    '#2e3440',
    '#5a2a24',
    '#3a4a36',
    '#6a5a44',
    '#2a2a2a',
    '#7a6a52',
    '#3e4a5a',
  ],
  SKIN = ['#c89a7a', '#a8785a', '#8a5a40', '#d8b090', '#6a4630'],
  HATS = ['#2a2420', '#5a4a36', '#1e1e22', '#7a6448', '#3a3028'];
/** Draws no random numbers when `coat`, `skin`, `hat`, `pants`, `s`, `arms` and `long: false` are set. */
export const figure = (
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  ry: number,
  o: PersonOpts = {},
): Figure => {
  const g = grp(p, x, y, z, ry),
    pk = (a: string[]) => a[Math.floor(R() * a.length)],
    coat = o.coat || pk(COATS),
    skin = o.skin || pk(SKIN),
    hat = o.hat || pk(HATS),
    pants = o.pants || pk(['#3a3430', '#4a4038', '#2a2a30', '#5a4a3a']),
    s = o.s || rr(0.92, 1.05);
  g.scale.setScalar(s);
  const legs = [-1, 1].map((v) => {
    const l = grp(g, v * 0.12, 0.86, 0);
    ad(l, bx(0.19, 0.86, 0.22, 'col:' + pants), 0, -0.43, 0);
    ad(l, bx(0.21, 0.12, 0.3, 'col:#1e1810'), 0, -0.8, 0.04);
    return l;
  });
  if (o.dress) {
    ad(g, ms(new T.CylinderGeometry(0.22, 0.42, 0.95, 6), 'flat:' + coat), 0, 0.6, 0);
  }
  ad(g, bx(0.5, 0.62, 0.3, 'col:' + coat), 0, 1.16, 0);
  if (o.long !== false && R() < 0.5) ad(g, bx(0.52, 0.4, 0.32, 'col:' + coat), 0, 0.8, 0);
  const arms = [-1, 1].map((v) => {
    const a = grp(g, v * 0.31, 1.42, 0);
    a.rotation.x = o.wave && v > 0 ? -2.4 : (o.arms ?? rr(-0.25, 0.25));
    a.rotation.z = v * 0.08;
    ad(a, bx(0.14, 0.6, 0.16, 'col:' + coat), 0, -0.28, 0);
    ad(a, bx(0.12, 0.12, 0.12, 'col:' + skin), 0, -0.62, 0);
    return a;
  });
  if (o.apron) ad(g, bx(0.4, 0.86, 0.02, 'col:' + o.apron), 0, 0.92, 0.17);
  ad(g, bx(0.12, 0.1, 0.12, 'col:' + skin), 0, 1.5, 0);
  ad(g, bx(0.26, 0.28, 0.26, 'col:' + skin), 0, 1.68, 0);
  ad(g, bx(0.27, 0.06, 0.06, 'col:#1e1810'), 0, 1.7, 0.13);
  if (!o.nohat) {
    ad(g, cy(0.3, 0.3, 0.04, 8, 'col:' + hat), 0, 1.83, 0);
    ad(g, bx(0.22, 0.17, 0.22, 'col:' + hat), 0, 1.92, 0);
  } else ad(g, bx(0.29, 0.12, 0.29, 'col:' + (o.hair || '#2a1e14')), 0, 1.84, -0.02);
  if (o.rifle) ad(g, bx(0.05, 0.05, 1.1, 'col:#3a2a1e'), 0.3, 1.1, 0.1, 1.1, 0, 0);
  if (o.lamp) lantern(g, 0.34, 0.85, 0.12);
  return { group: g, legs, arms };
};
export const person = (...args: Parameters<typeof figure>): T.Group => figure(...args).group;
export const horse = (
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  ry: number,
  o: HorseOpts = {},
) => {
  const g = grp(p, x, y, z, ry),
    c =
      o.c ||
      ['#5a3a24', '#3a2a1e', '#8a6a4a', '#2a2420', '#c8b8a0', '#6a4a34'][Math.floor(R() * 6)],
    m = 'flat:' + c,
    dk = 'flat:#1e1610',
    s = o.s || 1;
  g.scale.setScalar(s);
  ad(g, bx(0.62, 0.72, 1.6, m), 0, 1.32, 0);
  ad(g, bx(0.58, 0.6, 0.5, m), 0, 1.28, 0.7);
  [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ].forEach(([a, b]) => {
    ad(g, bx(0.16, 0.95, 0.18, m), a * 0.21, 0.5, b * 0.62);
    ad(g, bx(0.17, 0.12, 0.2, dk), a * 0.21, 0.06, b * 0.62);
  });
  const n = grp(g, 0, 1.55, 0.85);
  n.rotation.x = o.graze ? 1.6 : 0.65;
  ad(n, bx(0.3, 0.85, 0.36, m), 0, 0.38, 0);
  ad(n, bx(0.08, 0.7, 0.1, dk), 0, 0.4, -0.18);
  const h = grp(n, 0, 0.85, 0.06);
  h.rotation.x = o.graze ? 0.1 : -1.1;
  ad(h, bx(0.26, 0.3, 0.62, m), 0, 0, 0.22);
  ad(h, bx(0.06, 0.14, 0.06, m), -0.08, 0.2, -0.02);
  ad(h, bx(0.06, 0.14, 0.06, m), 0.08, 0.2, -0.02);
  ad(g, bx(0.12, 0.75, 0.12, dk), 0, 1.25, -0.85, -0.35, 0, 0);
  if (o.saddle) {
    ad(g, bx(0.66, 0.14, 0.6, 'col:#4a2a1a'), 0, 1.72, 0.1);
    ad(g, bx(0.7, 0.3, 0.08, 'col:#6a2a20'), 0, 1.5, 0.1);
  }
  return g;
};
