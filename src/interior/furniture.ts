import * as T from 'three';
import { COATS, horse as horse_ } from '../engine/figures';
import { add as ad, bx, cyl as cy, mesh, pl, prism } from '../engine/geometry';
import type { MatKey } from '../engine/materials';
import { R, rr } from '../engine/random';

const PI = Math.PI;

export const TW = 0.25,
  PT = 0.12;
export const W1 = 'plank:#7a5636',
  W2 = 'plank:#4a3222',
  W3 = 'plank:#9a7448',
  IR = 'col:#2a2a2e',
  BR = 'col:#8a6a2a',
  GL = 'glow:#ffb347',
  FIRE = 'glow:#ff7a28';
export const Q = [
  'flat:#8a3a30',
  'flat:#3a5a7a',
  'flat:#6a7a3a',
  'flat:#a87a3a',
  'flat:#5a3a6a',
  'flat:#b8a888',
  'flat:#7a2a2a',
  'flat:#2e4a5a',
];
export const GOODS = [
  'flat:#a8603a',
  'flat:#c8b07a',
  'flat:#5a7a8a',
  'flat:#8a3a2a',
  'flat:#d8d0b8',
  'flat:#6a8a4a',
  'flat:#3a3a5a',
  'flat:#b88a3a',
];
export const BOT = ['flat:#2a5a3a', 'flat:#6a3a1a', 'flat:#3a2a1a', 'flat:#8a7a3a', 'flat:#c8c0a8'];
export const pick = (a) => a[Math.floor(R() * a.length)];
export const G = () => new T.Group();
export const legs = (g, w, d, h, m, t = 0.07) =>
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].forEach(([a, b]) => ad(g, bx(t, h, t, m), a * (w / 2 - t / 2), h / 2, b * (d / 2 - t / 2)));
export const F = {
  bed: (dbl) => {
    const g = G(),
      w = dbl ? 1.5 : 0.95,
      L = 2;
    ad(g, bx(w + 0.1, 1, 0.08, W2), 0, 0.5, 0.04);
    ad(g, bx(w + 0.1, 0.12, 0.06, W1), 0, 1.02, 0.05);
    legs(g, w, L, 0.32, W2, 0.09);
    ad(g, bx(w, 0.12, L - 0.1, W2), 0, 0.36, L / 2);
    ad(g, bx(w - 0.06, 0.16, L - 0.18, 'col:#e6ddc8'), 0, 0.5, L / 2);
    ad(g, bx(w + 0.02, 0.1, L * 0.64, pick(Q)), 0, 0.6, L - 0.32 * L - 0.08);
    ad(g, bx(w + 0.04, 0.34, 0.06, pick(Q)), 0, 0.42, L - 0.07);
    ad(g, bx(dbl ? 0.55 : 0.6, 0.12, 0.36, 'col:#f2ecdc'), dbl ? -0.36 : 0, 0.64, 0.3);
    if (dbl) ad(g, bx(0.55, 0.12, 0.36, 'col:#f2ecdc'), 0.36, 0.64, 0.3);
    ad(g, bx(w + 0.1, 0.62, 0.06, W2), 0, 0.31, L);
    g.userData.w = w + 0.1;
    g.userData.dep = L;
    g.userData.sleeps = dbl ? 2 : 1;
    return g;
  },
  bunk: () => {
    const g = G(),
      w = 0.95,
      L = 2;
    [
      [-1, 0],
      [1, 0],
      [-1, 1],
      [1, 1],
    ].forEach(([a, b]) =>
      ad(g, bx(0.09, 1.9, 0.09, W2), a * (w / 2), 0.95, b * L + (b ? -0.05 : 0.05)),
    );
    [0.35, 1.35].forEach((y) => {
      ad(g, bx(w, 0.1, L, W2), 0, y, L / 2);
      ad(g, bx(w - 0.06, 0.14, L - 0.14, 'col:#e0d6c0'), 0, y + 0.12, L / 2);
      ad(g, bx(w, 0.08, L * 0.6, pick(Q)), 0, y + 0.22, L * 0.66);
      ad(g, bx(0.55, 0.1, 0.32, 'col:#f2ecdc'), 0, y + 0.24, 0.3);
    });
    for (let y = 0.55; y < 1.5; y += 0.3) ad(g, bx(0.06, 0.05, 0.4, W1), w / 2 + 0.02, y, L - 0.3);
    g.userData.w = w + 0.1;
    g.userData.dep = L;
    g.userData.sleeps = 2;
    return g;
  },
  chest: () => {
    const g = G();
    ad(g, bx(0.9, 0.5, 0.5, W2), 0, 0.25, 0.25);
    ad(g, bx(0.92, 0.06, 0.52, W1), 0, 0.52, 0.25);
    ad(g, bx(0.12, 0.12, 0.03, BR), 0, 0.38, 0.51);
    [-0.3, 0.3].forEach((x) => ad(g, bx(0.05, 0.5, 0.52, IR), x, 0.25, 0.25));
    g.userData.w = 0.9;
    g.userData.dep = 0.5;
    return g;
  },
  wash: () => {
    const g = G();
    legs(g, 0.7, 0.45, 0.8, W1);
    ad(g, bx(0.72, 0.05, 0.47, W1), 0, 0.8, 0.23);
    ad(g, cy(0.2, 0.14, 0.12, 10, 'col:#e8e4dc'), 0, 0.88, 0.25);
    ad(g, cy(0.07, 0.09, 0.3, 8, 'col:#c8d0d8'), 0.22, 0.98, 0.15);
    ad(g, pl(0.5, 0.6, 'col:#8a9aa6'), 0, 1.45, 0.01);
    ad(g, bx(0.56, 0.66, 0.02, W2), 0, 1.45, 0);
    ad(g, bx(0.06, 0.06, 0.3, W1), 0.32, 1.1, 0.02);
    g.userData.w = 0.72;
    g.userData.dep = 0.47;
    return g;
  },
  stove: (ch = 2.6) => {
    const g = G();
    legs(g, 0.7, 0.6, 0.25, IR, 0.06);
    ad(g, bx(0.7, 0.55, 0.6, IR), 0, 0.52, 0.4);
    ad(g, bx(0.76, 0.05, 0.66, 'col:#1a1a1c'), 0, 0.82, 0.4);
    ad(g, pl(0.26, 0.18, FIRE), 0, 0.5, 0.71);
    ad(g, cy(0.08, 0.08, ch - 0.85, 8, IR), 0, 0.85 + (ch - 0.85) / 2, 0.25);
    ad(g, cy(0.12, 0.14, 0.18, 8, 'col:#5a5a60'), 0.18, 0.93, 0.48);
    ad(g, bx(0.9, 0.02, 0.8, 'col:#3a3a3e'), 0, 0.01, 0.5);
    g.userData.w = 0.8;
    g.userData.dep = 0.8;
    return g;
  },
  hearth: (ch = 2.6) => {
    const g = G();
    ad(g, bx(1.7, 1.3, 0.7, 'rubble:#7a7268'), 0, 0.65, 0.35);
    ad(g, pl(0.9, 0.7, 'black'), 0, 0.4, 0.705);
    ad(g, pl(0.6, 0.25, FIRE), 0, 0.18, 0.71);
    ad(g, mesh(new T.ConeGeometry(0.18, 0.35, 5), FIRE), 0, 0.25, 0.55);
    ad(g, bx(1.9, 0.1, 0.35, W2), 0, 1.35, 0.45);
    ad(g, bx(1.1, ch - 1.3, 0.55, 'rubble:#7a7268'), 0, 1.3 + (ch - 1.3) / 2, 0.28);
    ad(g, bx(1.7, 0.08, 0.5, 'rubble:#5a544c'), 0, 0.04, 0.8);
    ad(g, cy(0.15, 0.12, 0.22, 8, IR), 0.45, 0.35, 0.5);
    (
      [
        [-0.5, 'col:#c8b07a'],
        [0, 'col:#5a7a8a'],
        [0.5, 'col:#a8603a'],
      ] as [number, string][]
    ).forEach(([x, c]) => ad(g, cy(0.06, 0.06, 0.18, 6, c), x, 1.49, 0.45));
    ad(g, bx(0.2, 0.5, 0.2, 'flat:#5a4a3a'), -0.95, 0.25, 0.6);
    g.userData.w = 1.9;
    g.userData.dep = 0.9;
    return g;
  },
  shelf: (len = 1.6, h = 1.9, goods = 1) => {
    const g = G();
    [-1, 1].forEach((v) => ad(g, bx(0.05, h, 0.35, W2), (v * len) / 2, h / 2, 0.18));
    ad(g, bx(len, h, 0.03, W2), 0, h / 2, 0.015);
    for (let y = 0.1; y < h; y += h / 4.2) {
      ad(g, bx(len, 0.04, 0.35, W1), 0, y, 0.18);
      if (goods)
        for (let x = -len / 2 + 0.12; x < len / 2 - 0.1; x += 0.16 + R() * 0.12) {
          if (R() < 0.18) continue;
          const t = R();
          if (t < 0.45) ad(g, bx(0.12, 0.14 + R() * 0.16, 0.18, pick(GOODS)), x, y + 0.12, 0.18);
          else if (t < 0.8)
            ad(g, cy(0.05, 0.05, 0.18 + R() * 0.1, 6, pick(GOODS)), x, y + 0.12, 0.18);
          else ad(g, cy(0.07, 0.07, 0.12, 8, 'col:#d8d0b8'), x, y + 0.08, 0.18);
        }
    }
    g.userData.w = len;
    g.userData.dep = 0.35;
    return g;
  },
  bottles: (len = 2.4) => {
    const g = G();
    ad(g, bx(len, 2.2, 0.03, W2), 0, 1.1, 0.015);
    ad(g, pl(len * 0.6, 0.9, 'col:#7a8a96'), 0, 1.55, 0.04);
    ad(g, bx(len * 0.6 + 0.12, 1.02, 0.03, W1), 0, 1.55, 0.025);
    [0.9, 2.15].forEach((y) => {
      ad(g, bx(len, 0.05, 0.32, W1), 0, y, 0.16);
      for (let x = -len / 2 + 0.1; x < len / 2 - 0.05; x += 0.13)
        ad(g, cy(0.04, 0.045, 0.26, 6, pick(BOT)), x, y + 0.15, 0.16);
    });
    ad(g, bx(len, 0.9, 0.45, W2), 0, 0.45, 0.23);
    g.userData.w = len;
    g.userData.dep = 0.45;
    return g;
  },
  counter: (len = 2.6, bar?: boolean | number) => {
    const g = G();
    ad(g, bx(len, 1, 0.62, W2), 0, 0.5, 0.31);
    ad(g, bx(len + 0.1, 0.06, 0.72, bar ? 'plank:#5a2a1a' : W3), 0, 1.03, 0.33);
    for (let x = -len / 2 + 0.4; x < len / 2; x += 0.7)
      ad(g, bx(0.06, 0.8, 0.02, W1), x, 0.5, 0.63);
    if (bar) {
      ad(g, cy(0.03, 0.03, len, 6, BR), 0, 0.18, 0.75, 0, 0, PI / 2);
      for (let x = -len / 2 + 0.5; x < len / 2; x += 1.1) {
        ad(g, cy(0.05, 0.05, 0.14, 8, pick(BOT)), x, 1.13, 0.4);
      }
      ad(g, cy(0.14, 0.1, 0.2, 8, BR), len / 2 - 0.3, 0.1, 0.85);
    }
    g.userData.w = len;
    g.userData.dep = 0.72;
    return g;
  },
  desk: (lamp = 1) => {
    const g = G();
    ad(g, bx(1.4, 0.06, 0.7, W1), 0, 0.78, 0.38);
    [-1, 1].forEach((v) => ad(g, bx(0.4, 0.75, 0.66, W2), v * 0.48, 0.38, 0.38));
    ad(g, bx(0.6, 0.06, 0.04, W1), -0.48, 0.55, 0.71);
    ad(g, pl(0.3, 0.22, 'col:#e8e0c8'), -0.1, 0.815, 0.4, -PI / 2, 0, 0.2);
    ad(g, pl(0.22, 0.3, 'col:#d8ccb0'), 0.2, 0.816, 0.45, -PI / 2, 0, -0.1);
    if (lamp) {
      ad(g, cy(0.07, 0.1, 0.25, 8, BR), 0.5, 0.94, 0.25);
      ad(g, bx(0.12, 0.16, 0.12, GL), 0.5, 1.12, 0.25);
    }
    ad(g, cy(0.04, 0.04, 0.12, 6, 'col:#1a1a2a'), 0.3, 0.87, 0.2);
    const c = F.chair();
    c.position.set(0, 0, 1.25);
    c.rotation.y = PI;
    g.add(c);
    g.userData.w = 1.4;
    g.userData.dep = 1.4;
    return g;
  },
  chair: () => {
    const g = G();
    legs(g, 0.42, 0.42, 0.45, W2, 0.05);
    ad(g, bx(0.44, 0.05, 0.44, W1), 0, 0.47, 0);
    ad(g, bx(0.44, 0.5, 0.05, W1), 0, 0.75, -0.2);
    ad(g, bx(0.38, 0.06, 0.03, W2), 0, 0.9, -0.2);
    return g;
  },
  table: (w = 1.2, d = 0.8, chairs = 4, round?: boolean) => {
    const g = G();
    if (round) {
      ad(g, cy(w / 2, w / 2, 0.05, 12, W1), 0, 0.76, 0);
      ad(g, cy(0.08, 0.12, 0.74, 8, W2), 0, 0.37, 0);
      ad(g, cy(0.3, 0.3, 0.04, 8, W2), 0, 0.02, 0);
    } else {
      ad(g, bx(w, 0.06, d, W1), 0, 0.76, 0);
      legs(g, w - 0.06, d - 0.06, 0.73, W2, 0.07);
    }
    const r = round ? w / 2 + 0.38 : 0;
    for (let i = 0; i < chairs; i++) {
      const c = F.chair();
      if (round) {
        const a = (i / chairs) * PI * 2;
        c.position.set(Math.sin(a) * r, 0, Math.cos(a) * r);
        c.rotation.y = a + PI;
      } else {
        const side = i % 2 ? 1 : -1,
          k = Math.floor(i / 2),
          n = Math.ceil(chairs / 2);
        c.position.set(-w / 2 + ((k + 0.5) * w) / n, 0, side * (d / 2 + 0.32));
        c.rotation.y = side > 0 ? PI : 0;
      }
      g.add(c);
    }
    return g;
  },
  benchT: (L = 3) => {
    const g = G();
    ad(g, bx(L, 0.07, 0.9, W1), 0, 0.76, 0);
    [-L / 2 + 0.25, L / 2 - 0.25].forEach((x) => {
      ad(g, bx(0.08, 0.72, 0.7, W2), x, 0.37, 0);
    });
    [-0.72, 0.72].forEach((z) => {
      ad(g, bx(L - 0.2, 0.06, 0.3, W2), 0, 0.45, z);
      [-L / 2 + 0.35, L / 2 - 0.35].forEach((x) => ad(g, bx(0.06, 0.44, 0.24, W2), x, 0.22, z));
    });
    for (let x = -L / 2 + 0.4; x < L / 2; x += 0.8) {
      ad(g, cy(0.13, 0.11, 0.03, 10, 'col:#c8c0a8'), x, 0.8, -0.25);
      ad(g, cy(0.05, 0.04, 0.12, 6, 'col:#8a7a5a'), x + 0.2, 0.85, 0.25);
    }
    return g;
  },
  rug: (w: number, d: number, c?: MatKey) => {
    const g = G();
    ad(g, bx(w, 0.02, d, c || pick(Q)), 0, 0.01, 0);
    ad(g, bx(w - 0.3, 0.022, d - 0.3, pick(Q)), 0, 0.012, 0);
    ad(g, bx(w - 0.6, 0.024, d - 0.6, c || pick(Q)), 0, 0.013, 0);
    return g;
  },
  picture: (w = 0.6, h = 0.45) => {
    const g = G();
    ad(g, bx(w + 0.08, h + 0.08, 0.04, W2), 0, 0, 0.02);
    ad(
      g,
      pl(w, h, pick(['flat:#5a6a7a', 'flat:#7a6a4a', 'flat:#4a5a3a', 'flat:#8a7a6a'])),
      0,
      0,
      0.045,
    );
    ad(
      g,
      pl(w * 0.6, h * 0.4, pick(['flat:#c8b88a', 'flat:#3a4a2a', 'flat:#e8dcc0'])),
      0,
      -h * 0.1,
      0.047,
    );
    return g;
  },
  antlers: () => {
    const g = G();
    ad(g, bx(0.3, 0.4, 0.04, W2), 0, 0, 0.02);
    ad(g, bx(0.18, 0.22, 0.3, 'flat:#6a5440'), 0, -0.02, 0.18);
    [-1, 1].forEach((v) => {
      ad(g, cy(0.03, 0.04, 0.6, 4, 'flat:#e0d6c0'), v * 0.22, 0.25, 0.12, 0, 0, -v * 0.7);
      ad(g, cy(0.02, 0.03, 0.3, 4, 'flat:#e0d6c0'), v * 0.38, 0.45, 0.12, 0, 0, v * 0.3);
      ad(g, cy(0.02, 0.03, 0.28, 4, 'flat:#e0d6c0'), v * 0.15, 0.5, 0.12, 0, 0, -v * 0.2);
    });
    return g;
  },
  rifles: () => {
    const g = G();
    ad(g, bx(1.2, 0.12, 0.08, W2), 0, 1.2, 0.04);
    ad(g, bx(1.2, 0.12, 0.08, W2), 0, 0.45, 0.04);
    for (let i = 0; i < 3; i++) {
      ad(g, bx(0.06, 1.1, 0.05, 'col:#3a2a1e'), -0.4 + i * 0.4, 0.9, 0.1);
      ad(g, bx(0.04, 0.7, 0.04, 'col:#2a2a2e'), -0.4 + i * 0.4, 1.35, 0.1);
    }
    return g;
  },
  hooks: (n = 4) => {
    const g = G(),
      rail = n * 0.4 + 0.2;
    ad(g, bx(rail, 0.1, 0.04, W2), 0, 1.75, 0.02);
    for (let i = 0; i < n; i++) {
      const x = -n * 0.2 + 0.2 + i * 0.4;
      ad(g, bx(0.04, 0.04, 0.1, IR), x, 1.75, 0.07);
      if (R() < 0.75) {
        /* a coat: narrow shoulders, wider skirt, dark collar */
        const m = 'flat:' + pick(COATS);
        ad(g, bx(0.3, 0.32, 0.12, m), x, 1.5, 0.1);
        ad(g, bx(0.36, 0.6, 0.11, m), x, 1.04, 0.1);
        ad(g, bx(0.16, 0.08, 0.13, 'col:#2a1e14'), x, 1.67, 0.1);
      } else ad(g, cy(0.17, 0.17, 0.05, 10, 'col:#2a2420'), x, 1.68, 0.12, PI / 2, 0, 0);
    }
    ad(g, bx(0.3, 0.2, 0.4, 'col:#2a1e14'), -n * 0.2 + 0.4, 0.1, 0.25);
    ad(g, bx(0.3, 0.2, 0.4, 'col:#2a1e14'), -n * 0.2 + 0.75, 0.1, 0.25);
    g.userData.w = rail;
    g.userData.dep = 0.2;
    return g;
  },
  snowshoes: () => {
    const g = G();
    [-0.25, 0.25].forEach((x) => {
      const m = cy(0.22, 0.22, 0.03, 10, W3);
      m.scale.set(1, 1, 2.1);
      ad(g, m, x, 0, 0.04, PI / 2, 0, 0);
    });
    ad(g, bx(0.08, 1.8, 0.05, W3), 0.6, -0.1, 0.04, 0, 0, 0.08);
    ad(g, bx(0.08, 1.8, 0.05, W3), 0.72, -0.1, 0.04, 0, 0, 0.08);
    return g;
  },
  clock: () => {
    const g = G();
    ad(g, bx(0.4, 1.9, 0.28, W2), 0, 0.95, 0.14);
    ad(g, cy(0.15, 0.15, 0.02, 12, 'col:#efe8d8'), 0, 1.6, 0.29, PI / 2, 0, 0);
    ad(g, pl(0.2, 0.5, 'col:#a88a3a'), 0, 0.9, 0.285);
    return g;
  },
  piano: () => {
    const g = G();
    ad(g, bx(1.5, 1.25, 0.6, 'plank:#2a1a12'), 0, 0.62, 0.3);
    ad(g, bx(1.3, 0.05, 0.25, 'col:#efe8d8'), 0, 0.78, 0.72);
    ad(g, bx(1.3, 0.12, 0.3, 'plank:#2a1a12'), 0, 0.72, 0.7);
    for (let i = 0; i < 9; i++)
      ad(g, bx(0.04, 0.03, 0.12, 'col:#1a1a1a'), -0.6 + i * 0.15, 0.815, 0.68);
    ad(g, bx(0.6, 0.05, 0.32, W2), 0, 0.48, 1.2);
    [
      [-0.25, 1.08],
      [0.25, 1.08],
      [-0.25, 1.32],
      [0.25, 1.32],
    ].forEach(([x, z]) => ad(g, bx(0.05, 0.46, 0.05, W2), x, 0.23, z));
    ad(g, cy(0.05, 0.06, 0.22, 8, GL), 0.6, 1.36, 0.3);
    return g;
  },
  cardTable: () => {
    const g = F.table(1.1, 0, 5, true);
    ad(g, cy(0.5, 0.5, 0.01, 12, 'flat:#2a5a3a'), 0, 0.79, 0);
    for (let i = 0; i < 6; i++)
      ad(
        g,
        cy(
          0.03,
          0.03,
          0.02 + R() * 0.06,
          8,
          pick(['flat:#c83a2a', 'flat:#e8e0d0', 'flat:#2a4a8a']),
        ),
        rr(-0.3, 0.3),
        0.82,
        rr(-0.3, 0.3),
      );
    ad(g, bx(0.25, 0.01, 0.35, 'col:#e8e0d0'), 0.1, 0.8, 0.1);
    return g;
  },
  barrel: () => {
    const g = G();
    ad(g, cy(0.34, 0.34, 0.88, 10, 'plank:#6a4a30'), 0, 0.44, 0);
    [0.16, 0.72].forEach((y) => ad(g, cy(0.36, 0.36, 0.05, 10, IR), 0, y, 0));
    return g;
  },
  crate: (s = 0.7) => {
    const g = G();
    ad(g, bx(s, s, s, 'plank:#8a6a42'), 0, s / 2, 0);
    ad(g, bx(s + 0.03, 0.1, s + 0.03, W2), 0, s - 0.06, 0);
    return g;
  },
  sack: () => {
    const g = G();
    const m = mesh(new T.IcosahedronGeometry(0.3, 0), 'flat:#c8b48a');
    m.scale.set(1, 1.2, 0.8);
    ad(g, m, 0, 0.32, 0);
    return g;
  },
  pile: (g, x, z, n = 4) => {
    for (let i = 0; i < n; i++) {
      const t = R(),
        p = t < 0.4 ? F.crate(rr(0.5, 0.8)) : t < 0.7 ? F.barrel() : F.sack();
      p.position.set(x + rr(-0.5, 0.5), 0, z + rr(-0.5, 0.5));
      p.rotation.y = R() * 6;
      g.add(p);
    }
  },
  pew: (L = 2.4) => {
    const g = G();
    ad(g, bx(L, 0.06, 0.42, W1), 0, 0.45, 0.25);
    ad(g, bx(L, 0.55, 0.05, W1), 0, 0.75, 0.03);
    [-L / 2 + 0.05, L / 2 - 0.05].forEach((x) => ad(g, bx(0.06, 0.95, 0.5, W2), x, 0.47, 0.22));
    return g;
  },
  altar: () => {
    const g = G();
    ad(g, bx(0.6, 0.25, 2.4, W2), 0, 0.12, 0.6);
    ad(g, bx(1.8, 1, 0.7, W1), 0, 0.5, 0.35);
    ad(g, bx(1.9, 0.02, 0.74, 'col:#efe8d8'), 0, 1.01, 0.36);
    ad(g, bx(1.92, 0.5, 0.02, 'col:#efe8d8'), 0, 0.76, 0.73);
    ad(g, bx(0.5, 0.3, 0.02, 'flat:#8a2a2a'), 0, 0.7, 0.745);
    [-0.6, 0.6].forEach((x) => {
      ad(g, cy(0.05, 0.06, 0.3, 6, BR), x, 1.16, 0.3);
      ad(g, cy(0.03, 0.03, 0.14, 6, 'col:#f2ecdc'), x, 1.38, 0.3);
      ad(g, bx(0.04, 0.07, 0.04, GL), x, 1.48, 0.3);
    });
    ad(g, bx(0.08, 0.9, 0.06, BR), 0, 2, 0.04);
    ad(g, bx(0.5, 0.08, 0.06, BR), 0, 2.2, 0.04);
    return g;
  },
  organ: () => {
    const g = G();
    ad(g, bx(1.3, 1.1, 0.6, 'plank:#3a2418'), 0, 0.55, 0.3);
    ad(g, bx(1.1, 0.05, 0.25, 'col:#efe8d8'), 0, 0.92, 0.66);
    for (let i = 0; i < 9; i++) {
      const h = 0.6 + Math.sin((i / 8) * PI) * 0.6;
      ad(g, cy(0.04, 0.04, h, 6, BR), -0.5 + i * 0.125, 1.1 + h / 2, 0.15);
    }
    return g;
  },
  anvil: () => {
    const g = G();
    ad(g, cy(0.3, 0.35, 0.55, 8, 'bark:#5a4a3a'), 0, 0.27, 0);
    ad(g, bx(0.6, 0.18, 0.22, 'col:#3a3a40'), 0, 0.64, 0);
    ad(g, bx(0.3, 0.14, 0.16, 'col:#3a3a40'), 0, 0.5, 0);
    const h = mesh(new T.ConeGeometry(0.1, 0.3, 4), 'col:#3a3a40');
    ad(g, h, 0.42, 0.64, 0, 0, 0, -PI / 2);
    return g;
  },
  forge: (ch = 3) => {
    const g = G();
    ad(g, bx(1.6, 0.9, 1.1, 'rubble:#6a6258'), 0, 0.45, 0.55);
    ad(g, bx(0.9, 0.04, 0.6, FIRE), 0, 0.92, 0.6);
    for (let i = 0; i < 6; i++)
      ad(g, bx(0.12, 0.06, 0.12, 'glow:#ffb040'), rr(-0.35, 0.35), 0.95, 0.6 + rr(-0.2, 0.2));
    const hd = mesh(new T.ConeGeometry(1, 1, 4), 'col:#2a2a2e');
    hd.rotation.y = PI / 4;
    hd.scale.set(1.6, 0.8, 1.3);
    ad(g, hd, 0, 1.9, 0.55);
    ad(g, cy(0.15, 0.15, ch - 2.2, 8, IR), 0, 2.2 + (ch - 2.2) / 2, 0.5);
    const b = prism(
      [
        [0, 0],
        [0.8, 0.12],
        [0.8, 0.32],
        [0, 0.18],
      ],
      0.5,
      'flat:#5a3a24',
    );
    ad(g, b, 0.9, 0.95, 0.6, 0, 0, 0);
    ad(g, bx(1, 0.45, 0.45, 'plank:#5a4a3a'), -1.3, 0.22, 0.8);
    ad(g, bx(0.9, 0.02, 0.36, 'col:#2a3a44'), -1.3, 0.44, 0.8);
    ad(g, bx(1.4, 0.06, 0.05, W2), 0, 1.5, 0.02);
    for (let i = 0; i < 5; i++)
      ad(g, bx(0.04, 0.5, 0.03, 'col:#3a3a40'), -0.5 + i * 0.25, 1.2, 0.05);
    return g;
  },
  saw: (L = 8) => {
    const g = G();
    [-0.45, 0.45].forEach((x) => ad(g, bx(0.12, 0.12, L, IR), x, 0.06, 0));
    ad(g, bx(1.1, 0.2, 2.2, W2), 0, 0.25, -1);
    ad(g, cy(0.35, 0.35, 3.6, 8, 'bark:#6a5440'), 0, 0.7, -1, PI / 2, 0, 0);
    ad(g, cy(0.6, 0.6, 0.03, 16, 'col:#9a9aa0'), 0.75, 0.85, 1.2, 0, 0, PI / 2);
    ad(g, bx(0.4, 0.8, 0.8, IR), 0.95, 0.4, 1.2);
    ad(g, bx(0.06, 0.06, 4, 'flat:#3a2a1a'), 1.1, 1.6, 2.8, 0.35, 0, 0);
    [-1.3, 1.3].forEach((z) => ad(g, bx(0.2, 0.9, 0.2, W2), -0.9, 0.45, z));
    return g;
  },
  cell: (w, _d) => {
    const g = G();
    for (let x = -w / 2 + 0.1; x < w / 2; x += 0.16) ad(g, cy(0.02, 0.02, 2.2, 5, IR), x, 1.1, 0);
    ad(g, bx(w, 0.08, 0.08, IR), 0, 2.2, 0);
    ad(g, bx(w, 0.08, 0.08, IR), 0, 1.1, 0);
    return g;
  },
  cot: () => {
    const g = G();
    legs(g, 0.8, 1.9, 0.4, IR, 0.04);
    ad(g, bx(0.8, 0.05, 1.9, IR), 0, 0.42, 0.95);
    ad(g, bx(0.74, 0.08, 1.8, 'col:#8a8270'), 0, 0.48, 0.95);
    ad(g, bx(0.76, 0.06, 0.9, 'flat:#5a5a4a'), 0, 0.54, 1.3);
    g.userData.w = 0.8;
    g.userData.dep = 1.9;
    return g;
  },
  bucket: () => {
    const g = G();
    ad(g, cy(0.15, 0.12, 0.3, 8, 'col:#5a5a5a'), 0, 0.15, 0);
    return g;
  },
  pigeon: () => {
    const g = G();
    ad(g, bx(1.8, 1.4, 0.35, W2), 0, 1.2, 0.18);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        ad(g, pl(0.24, 0.26, 'col:#1e140c'), -0.75 + i * 0.3, 0.75 + j * 0.32, 0.36);
        if (R() < 0.6) ad(g, pl(0.18, 0.1, 'col:#e8e0c8'), -0.75 + i * 0.3, 0.68 + j * 0.32, 0.365);
      }
    return g;
  },
  scale: () => {
    const g = G();
    ad(g, bx(0.06, 0.5, 0.06, BR), 0, 0.25, 0);
    ad(g, bx(0.6, 0.03, 0.03, BR), 0, 0.5, 0);
    [-0.28, 0.28].forEach((x) => ad(g, cy(0.12, 0.12, 0.02, 10, BR), x, 0.32, 0));
    ad(g, bx(0.3, 0.04, 0.2, BR), 0, 0.02, 0);
    return g;
  },
  blackboard: (w = 2.6) => {
    const g = G();
    ad(g, bx(w + 0.12, 1.12, 0.04, W2), 0, 1.55, 0.02);
    ad(g, pl(w, 1, 'col:#1e2a22'), 0, 1.55, 0.045);
    for (let i = 0; i < 4; i++)
      ad(g, pl(rr(0.4, 1.2), 0.04, 'col:#d8d8d0'), rr(-0.7, 0.7), 1.75 - i * 0.18, 0.047);
    ad(g, bx(w, 0.05, 0.1, W2), 0, 0.98, 0.07);
    return g;
  },
  schoolDesk: () => {
    const g = G();
    ad(g, bx(1, 0.05, 0.45, W1), 0, 0.68, 0, -0.08, 0, 0);
    [-0.45, 0.45].forEach((x) => ad(g, bx(0.05, 0.66, 0.4, IR), x, 0.33, 0));
    ad(g, bx(1, 0.05, 0.3, W1), 0, 0.4, 0.45);
    ad(g, bx(1, 0.3, 0.04, W1), 0, 0.6, 0.62);
    ad(g, pl(0.2, 0.14, 'col:#2a2a2a'), -0.2, 0.71, 0, -PI / 2 - 0.08, 0, 0);
    return g;
  },
  barber: () => {
    const g = G();
    ad(g, cy(0.2, 0.28, 0.4, 8, IR), 0, 0.2, 0);
    ad(g, bx(0.6, 0.12, 0.6, 'flat:#7a2a22'), 0, 0.5, 0);
    ad(g, bx(0.6, 0.7, 0.12, 'flat:#7a2a22'), 0, 0.9, -0.28, -0.15, 0, 0);
    [-1, 1].forEach((v) => ad(g, bx(0.08, 0.08, 0.5, 'col:#c8c0a8'), v * 0.3, 0.7, 0));
    ad(g, bx(0.4, 0.06, 0.2, IR), 0, 0.25, 0.4, -0.4, 0, 0);
    return g;
  },
  cabinet: () => {
    const g = F.shelf(1.2, 1.9, 0);
    ad(g, pl(1.1, 1.7, 'col:#8aa0aa'), 0, 0.95, 0.36);
    for (let y = 0.3; y < 1.8; y += 0.42)
      for (let x = -0.45; x < 0.5; x += 0.15)
        ad(
          g,
          cy(
            0.04,
            0.04,
            0.16,
            6,
            pick(['flat:#e8e0d0', 'flat:#5a3a1a', 'flat:#3a6a5a', 'flat:#8a3a2a']),
          ),
          x,
          y + 0.1,
          0.18,
        );
    return g;
  },
  exam: () => {
    const g = G();
    legs(g, 0.8, 1.9, 0.75, W1);
    ad(g, bx(0.8, 0.1, 1.9, 'col:#c8c0b0'), 0, 0.8, 0);
    ad(g, bx(0.82, 0.08, 0.6, 'col:#e8e0d0'), 0, 0.87, -0.6);
    return g;
  },
  safe: () => {
    const g = G();
    ad(g, bx(0.8, 1.1, 0.7, 'col:#2a2a30'), 0, 0.55, 0.35);
    ad(g, cy(0.08, 0.08, 0.02, 10, BR), 0, 0.7, 0.71, PI / 2, 0, 0);
    ad(g, bx(0.6, 0.02, 0.02, BR), 0, 0.95, 0.71);
    return g;
  },
  furnace: () => {
    const g = G();
    ad(g, bx(0.9, 1, 0.8, 'brick:#8a4130'), 0, 0.5, 0.4);
    ad(g, pl(0.3, 0.22, FIRE), 0, 0.45, 0.81);
    ad(g, cy(0.1, 0.1, 1.6, 8, IR), 0, 1.8, 0.3);
    return g;
  },
  stall: (L = 3, horse: boolean | number = 1) => {
    const g = G();
    ad(g, bx(0.1, 1.5, L, W2), -0.9, 0.75, L / 2);
    ad(g, bx(0.1, 1.5, L, W2), 0.9, 0.75, L / 2);
    ad(g, bx(1.7, 0.4, 0.3, W2), 0, 0.6, 0.2);
    ad(g, bx(1.4, 0.25, 0.25, 'flat:#c8b060'), 0, 0.85, 0.2);
    const hay = mesh(new T.IcosahedronGeometry(0.35, 0), 'flat:#d8c070');
    hay.scale.set(1.6, 0.6, 1);
    ad(g, hay, 0, 0.15, L - 0.4);
    if (horse) {
      const h = horse_(g, 0, 0, 1.6, PI, { s: 0.85, saddle: false });
      h.rotation.y = PI;
    }
    return g;
  },
  hay: () => {
    const g = G();
    for (let i = 0; i < 3; i++)
      ad(g, bx(1, 0.45, 0.5, 'flat:#c8b060'), 0, 0.23 + i * 0.45, 0.25 + (i % 2) * 0.05);
    return g;
  },
  saddles: () => {
    const g = G();
    ad(g, bx(2, 0.1, 0.1, W2), 0, 1, 0.1);
    for (let i = 0; i < 3; i++) {
      const x = -0.7 + i * 0.7;
      ad(g, bx(0.5, 0.3, 0.35, 'flat:#6a3a1a'), x, 1.15, 0.2);
      ad(g, bx(0.3, 0.4, 0.05, 'flat:#4a2a14'), x, 0.8, 0.36);
    }
    ad(g, cy(0.25, 0.25, 0.05, 10, 'flat:#5a3a1a'), 0.95, 1.5, 0.05, PI / 2, 0, 0);
    return g;
  },
  cupboard: () => {
    const g = F.shelf(1.4, 1.9, 0);
    ad(g, bx(1.4, 0.9, 0.45, W2), 0, 0.45, 0.25);
    ad(g, bx(1.42, 0.04, 0.47, W3), 0, 0.91, 0.25);
    for (let y = 1.25; y < 1.9; y += 0.4)
      for (let x = -0.55; x < 0.6; x += 0.22)
        ad(g, cy(0.1, 0.1, 0.03, 10, 'col:#e8e4dc'), x, y + 0.12, 0.06, PI / 2, 0, 0);
    return g;
  },
  range: (ch = 2.8) => {
    const g = F.stove(ch);
    ad(g, bx(0.4, 0.4, 0.6, IR), 0.55, 0.47, 0.4);
    ad(g, cy(0.15, 0.17, 0.2, 8, 'col:#5a5a60'), -0.15, 0.95, 0.4);
    return g;
  },
  pots: () => {
    const g = G();
    ad(g, bx(1.4, 0.05, 0.05, IR), 0, 2.1, 0.25);
    for (let i = 0; i < 4; i++) {
      ad(g, cy(0.01, 0.01, 0.25, 4, IR), -0.5 + i * 0.33, 1.95, 0.25);
      ad(
        g,
        cy(0.13 - i * 0.015, 0.11, 0.16, 8, i % 2 ? BR : 'col:#3a3a40'),
        -0.5 + i * 0.33,
        1.78,
        0.25,
      );
    }
    return g;
  },
  rack: () => {
    const g = G();
    [-1, 1].forEach((v) => ad(g, bx(0.08, 1.8, 0.08, W2), v * 0.9, 0.9, 0.4));
    ad(g, bx(1.9, 0.08, 0.08, W2), 0, 1.75, 0.4);
    for (let i = 0; i < 5; i++) ad(g, bx(0.3, 0.85, 0.1, pick(Q)), -0.7 + i * 0.35, 1.3, 0.4);
    for (let i = 0; i < 4; i++)
      ad(g, bx(0.14, 0.3, 0.32, 'col:#2a1e14'), -0.6 + i * 0.4, 0.15, 0.6);
    return g;
  },
  lampT: () => {
    const g = G();
    legs(g, 0.5, 0.5, 0.7, W1);
    ad(g, bx(0.52, 0.04, 0.52, W1), 0, 0.7, 0);
    ad(g, cy(0.06, 0.09, 0.2, 8, BR), 0, 0.82, 0);
    ad(g, bx(0.12, 0.16, 0.12, GL), 0, 0.99, 0);
    return g;
  },
  rocker: () => {
    const g = F.chair();
    [-0.2, 0.2].forEach((x) => {
      const r = mesh(new T.TorusGeometry(0.55, 0.03, 3, 10, PI * 0.5), W2);
      ad(g, r, x, 0.55, 0, 0, PI / 2, PI * 0.75);
    });
    return g;
  },
  loom: () => {
    const g = G();
    [-1, 1].forEach((v) => ad(g, bx(0.08, 1.5, 0.08, W2), v * 0.6, 0.75, 0.3));
    ad(g, bx(1.3, 0.08, 0.08, W2), 0, 1.5, 0.3);
    ad(g, pl(1.1, 0.9, pick(Q)), 0, 1, 0.3);
    ad(g, bx(1.3, 0.06, 0.6, W1), 0, 0.7, 0.5);
    return g;
  },
  wood: () => {
    const g = G();
    ad(g, bx(0.9, 0.5, 0.5, W2), 0, 0.25, 0.25);
    for (let i = 0; i < 6; i++)
      ad(
        g,
        cy(0.07, 0.07, 0.5, 6, 'bark:#6a5440'),
        -0.3 + (i % 3) * 0.3,
        0.55 + Math.floor(i / 3) * 0.14,
        0.25,
        0,
        0,
        PI / 2,
      );
    return g;
  },
  notice: () => {
    const g = G();
    ad(g, bx(1, 0.8, 0.04, W1), 0, 1.5, 0.02);
    for (let i = 0; i < 4; i++)
      ad(
        g,
        pl(0.3, 0.36, pick(['col:#e8dcc0', 'col:#d8ccb0', 'col:#f2ecdc'])),
        -0.25 + (i % 2) * 0.5,
        1.65 - Math.floor(i / 2) * 0.4,
        0.045,
        0,
        0,
        rr(-0.1, 0.1),
      );
    return g;
  },
  globe: () => {
    const g = G();
    ad(g, cy(0.04, 0.12, 0.3, 6, W2), 0, 0.15, 0);
    ad(g, mesh(new T.SphereGeometry(0.2, 8, 6), 'flat:#4a7a8a'), 0, 0.5, 0);
    return g;
  },
  cradle: () => {
    const g = G();
    ad(g, bx(0.6, 0.35, 1, W1), 0, 0.4, 0.5);
    ad(g, bx(0.5, 0.06, 0.9, pick(Q)), 0, 0.58, 0.5);
    [-1, 1].forEach((z) => {
      const r = mesh(new T.TorusGeometry(0.35, 0.03, 3, 8, PI * 0.6), W2);
      ad(r.parent || g, r, 0, 0.25, 0.5 + z * 0.4, 0, PI / 2, PI * 0.7);
    });
    return g;
  },
  ladder: (h) => {
    const g = G();
    [-0.25, 0.25].forEach((x) => ad(g, bx(0.06, h + 0.6, 0.06, W1), x, (h + 0.6) / 2, 0));
    for (let y = 0.3; y < h + 0.4; y += 0.3) ad(g, bx(0.5, 0.04, 0.05, W1), 0, y, 0);
    return g;
  },
};
