import * as T from 'three';
import { TR, clamp } from './random';

/* ---------- pixel textures: 32 px = 2 m, no filtering ---------- */
type Ctx = CanvasRenderingContext2D;

/** '#rrggbb' -> [r, g, b] in 0..255. */
export const hx = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Colour `h` scaled by brightness `k`, as a CSS rgb() string. */
export const sh = (h: string, k: number): string =>
  `rgb(${hx(h).map((v) => clamp(Math.round(v * k), 0, 255))})`;
/** Canvas texture of w x h pixels, painted by `fn`. Nearest filter, no mipmaps, repeat. */
const mk = (w: number, h: number, fn: (g: Ctx, w: number, h: number) => void): T.CanvasTexture => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  fn(g, w, h);
  const t = new T.CanvasTexture(c);
  t.magFilter = t.minFilter = T.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
};
const px = (g: Ctx, x: number, y: number, c: string, w = 1, h = 1): void => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
const TX: Record<string, T.CanvasTexture> = {};
const tx = (k: string, f: () => T.CanvasTexture): T.CanvasTexture => TX[k] || (TX[k] = f());

type Arg = string | number;
const G = {
  plank: (b: string) =>
    mk(32, 32, (g) => {
      for (let i = 0; i < 8; i++) {
        const k = 0.78 + TR() * 0.4;
        for (let x = 0; x < 4; x++)
          for (let y = 0; y < 32; y++) {
            let q = k * (0.9 + TR() * 0.18);
            if (x === 3) q *= 0.5;
            if (x === 0) q *= 1.08;
            px(g, i * 4 + x, y, sh(b, q));
          }
        px(g, i * 4, (TR() * 32) | 0, sh(b, 0.42), 3, 1);
        if (TR() < 0.5) px(g, i * 4 + 1, (TR() * 30) | 0, sh(b, 0.55), 1, 2);
      }
    }),
  clap: (b: string) =>
    mk(32, 32, (g) => {
      for (let r = 0; r < 8; r++) {
        const k = 0.82 + TR() * 0.3,
          j = (TR() * 32) | 0;
        [1.16, 1.05, 0.95, 0.5].forEach((v, i) => {
          for (let x = 0; x < 32; x++) px(g, x, r * 4 + i, sh(b, k * v * (0.93 + TR() * 0.12)));
        });
        px(g, j, r * 4, sh(b, 0.45), 1, 3);
      }
    }),
  bat: (b: string) =>
    mk(32, 32, (g) => {
      for (let x = 0; x < 32; x++) {
        const m = x % 8;
        const v = m === 0 ? 1.25 : m === 1 ? 0.95 : m === 2 ? 0.55 : 0.88;
        for (let y = 0; y < 32; y++) px(g, x, y, sh(b, v * (0.9 + TR() * 0.16)));
      }
      for (let i = 0; i < 6; i++) px(g, (TR() * 32) | 0, (TR() * 32) | 0, sh(b, 0.5), 1, 2);
    }),
  log: (b: string) =>
    mk(32, 32, (g) => {
      for (let r = 0; r < 8; r++) {
        const k = 0.8 + TR() * 0.35;
        [1.2, 1.02, 0.84, 0.42].forEach((v, j) => {
          for (let x = 0; x < 32; x++) px(g, x, r * 4 + j, sh(b, k * v * (0.92 + TR() * 0.16)));
        });
        if (TR() < 0.6) px(g, (TR() * 30) | 0, r * 4 + 1, sh(b, 0.5), 2, 1);
      }
    }),
  adobe: (b: string) =>
    mk(32, 32, (g) => {
      for (let y = 0; y < 32; y++)
        for (let x = 0; x < 32; x++) px(g, x, y, sh(b, (0.9 + TR() * 0.14) * (y > 27 ? 0.86 : 1)));
      for (let i = 0; i < 5; i++) {
        const x = (TR() * 28) | 0,
          y = (TR() * 26) | 0;
        px(g, x, y, sh(b, 1.08), 4, 3);
      }
      for (let i = 0; i < 3; i++) {
        let x = (TR() * 32) | 0,
          y = (TR() * 24) | 0;
        for (let j = 0; j < 6; j++) {
          px(g, x, y, sh(b, 0.62));
          x += TR() < 0.5 ? 1 : 0;
          y++;
        }
      }
    }),
  rubble: (b: string) =>
    mk(32, 32, (g) => {
      px(g, 0, 0, sh(b, 0.38), 32, 32);
      let y = 0;
      while (y < 32) {
        const rh = 3 + ((TR() * 3) | 0);
        let x = -((TR() * 4) | 0);
        while (x < 32) {
          const w = 4 + ((TR() * 5) | 0),
            k = 0.75 + TR() * 0.45;
          px(g, x + 1, y + 1, sh(b, k), w - 1, rh - 1);
          px(g, x + 1, y + 1, sh(b, k * 1.2), w - 1, 1);
          px(g, x + 1, y + rh - 1, sh(b, k * 0.72), w - 1, 1);
          x += w;
        }
        y += rh;
      }
    }),
  brick: (b: string) =>
    mk(32, 32, (g) => {
      px(g, 0, 0, '#3a2a22', 32, 32);
      for (let r = 0; r < 16; r++)
        for (let c = -1; c < 6; c++) {
          px(g, c * 6 + (r % 2 ? 3 : 0), r * 2, sh(b, 0.75 + TR() * 0.45), 5, 1);
        }
    }),
  shingle: (b: string) =>
    mk(32, 32, (g) => {
      for (let r = 0; r < 8; r++)
        for (let c = -1; c < 5; c++) {
          const x = c * 8 + (r % 2 ? 4 : 0);
          px(g, x, r * 4, sh(b, 0.72 + TR() * 0.5), 8, 4);
          px(g, x, r * 4 + 3, sh(b, 0.38), 8, 1);
          px(g, x + 7, r * 4, sh(b, 0.42), 1, 4);
        }
    }),
  snowroof: (b: string) =>
    mk(32, 32, (g) => {
      for (let y = 0; y < 32; y++)
        for (let x = 0; x < 32; x++) px(g, x, y, sh('#eef3fb', 0.9 + TR() * 0.1));
      for (let r = 0; r < 8; r++)
        if (TR() < 0.5) px(g, (TR() * 28) | 0, r * 4 + 3, sh(b, 0.9), 3 + ((TR() * 4) | 0), 1);
    }),
  tin: (b: string) =>
    mk(32, 32, (g) => {
      for (let x = 0; x < 32; x++) {
        const v = [1.22, 1.02, 0.84, 0.66][x % 4];
        for (let y = 0; y < 32; y++) px(g, x, y, sh(b, v * (0.92 + TR() * 0.12)));
      }
      for (let i = 0; i < 7; i++) {
        const cx = (TR() * 32) | 0,
          cy = (TR() * 32) | 0;
        for (let j = 0; j < 10; j++)
          px(
            g,
            (cx + ((TR() * 6) | 0)) % 32,
            (cy + ((TR() * 5) | 0)) % 32,
            sh('#8a4a24', 0.8 + TR() * 0.5),
          );
      }
    }),
  tar: (b: string) =>
    mk(32, 32, (g) => {
      for (let y = 0; y < 32; y++)
        for (let x = 0; x < 32; x++) px(g, x, y, sh(b, 0.85 + TR() * 0.3));
      for (let y = 0; y < 32; y += 8) px(g, 0, y, sh(b, 1.5), 32, 1);
    }),
  canvas: (b: string) =>
    mk(32, 32, (g) => {
      for (let y = 0; y < 32; y++)
        for (let x = 0; x < 32; x++) px(g, x, y, sh(b, 0.88 + TR() * 0.16));
      px(g, 0, 15, sh(b, 0.8), 32, 1);
      px(g, 15, 0, sh(b, 0.86), 1, 32);
      px(g, 20, 4, sh(b, 0.92), 8, 7);
    }),
  thatch: (b: string) =>
    mk(32, 32, (g) => {
      for (let x = 0; x < 32; x++) {
        let k = 0.75 + TR() * 0.4;
        for (let y = 0; y < 32; y++) {
          if (TR() < 0.15) k = 0.75 + TR() * 0.4;
          px(g, x, y, sh(b, k * (y % 8 === 7 ? 0.55 : 1)));
        }
      }
    }),
  sod: (b: string) =>
    mk(32, 32, (g) => {
      for (let y = 0; y < 32; y++)
        for (let x = 0; x < 32; x++) px(g, x, y, sh(b, 0.8 + TR() * 0.35));
      for (let i = 0; i < 90; i++)
        px(
          g,
          (TR() * 32) | 0,
          (TR() * 32) | 0,
          TR() < 0.5 ? '#56602c' : '#6e7034',
          1,
          TR() < 0.5 ? 2 : 1,
        );
    }),
  ground: () =>
    mk(64, 64, (g) => {
      for (let y = 0; y < 64; y++)
        for (let x = 0; x < 64; x++) {
          const v = (190 + TR() * 55) | 0;
          px(g, x, y, `rgb(${v},${v},${v})`);
        }
      for (let i = 0; i < 260; i++) {
        const v = TR() < 0.5 ? 140 : 255;
        px(g, (TR() * 63) | 0, (TR() * 63) | 0, `rgb(${v},${v},${v})`, TR() < 0.3 ? 2 : 1, 1);
      }
    }),
  bark: (b: string) =>
    mk(16, 32, (g) => {
      for (let x = 0; x < 16; x++) {
        const k = 0.7 + TR() * 0.5;
        for (let y = 0; y < 32; y++) px(g, x, y, sh(b, k * (0.9 + TR() * 0.2)));
      }
    }),
  leaf: (b: string) =>
    mk(32, 32, (g) => {
      for (let y = 0; y < 32; y++)
        for (let x = 0; x < 32; x++) px(g, x, y, sh(b, 0.8 + TR() * 0.3));
      for (let i = 0; i < 40; i++)
        px(g, (TR() * 31) | 0, (TR() * 31) | 0, sh(b, TR() < 0.6 ? 0.55 : 1.35), 2, 2);
    }),
  moss: (b: string) =>
    mk(16, 32, (g) => {
      for (let x = 0; x < 16; x++) {
        if (TR() < 0.45) continue;
        const L = (8 + TR() * 24) | 0;
        for (let y = 0; y < L; y++) px(g, x, y, sh(b, 0.75 + TR() * 0.4));
      }
    }),
  reed: (b: string) =>
    mk(16, 32, (g) => {
      for (let x = 0; x < 16; x += 2) {
        const L = (10 + TR() * 22) | 0;
        for (let y = 32 - L; y < 32; y++)
          px(g, x + (y < 12 && TR() < 0.3 ? 1 : 0), y, sh(b, 0.7 + TR() * 0.5));
      }
    }),
  cloud: (b: string) =>
    mk(64, 24, (g) => {
      for (let i = 0; i < 9; i++) {
        const cx = 10 + TR() * 44,
          cy = 12 + TR() * 5,
          r = 5 + TR() * 7;
        for (let y = 0; y < 24; y++)
          for (let x = 0; x < 64; x++) {
            const d = Math.hypot(x - cx, (y - cy) * 1.4);
            if (d < r) px(g, x, y, sh(b, y < cy - 2 ? 1.08 : y > cy + 3 ? 0.84 : 1));
          }
      }
    }),
  water: (b: string) =>
    mk(64, 64, (g) => {
      for (let y = 0; y < 64; y++)
        for (let x = 0; x < 64; x++) px(g, x, y, sh(b, 0.92 + TR() * 0.1));
      for (let i = 0; i < 50; i++)
        px(g, (TR() * 60) | 0, (TR() * 63) | 0, sh(b, 1.45), 2 + ((TR() * 4) | 0), 1);
    }),
  win: (lit: number) =>
    mk(8, 12, (g) => {
      px(g, 0, 0, '#2a1a10', 8, 12);
      px(g, 1, 1, lit ? '#ffb347' : '#18202c', 6, 10);
      px(g, 1, 1, lit ? '#ffd98a' : '#2c3a52', 2, 3);
      px(g, 1, 1, lit ? '#c96a20' : '#0c1018', 6, 1);
      px(g, 4, 1, '#3a2618', 1, 10);
      px(g, 1, 6, '#3a2618', 6, 1);
      if (lit) {
        px(g, 1, 1, '#a3301a', 1, 10);
        px(g, 6, 1, '#a3301a', 1, 10);
      }
    }),
  door: (b: string) =>
    mk(12, 20, (g) => {
      px(g, 0, 0, '#1c1209', 12, 20);
      for (let x = 1; x < 11; x++)
        for (let y = 1; y < 20; y++) px(g, x, y, sh(b, (x % 3 === 0 ? 0.6 : 0.85) + TR() * 0.25));
      px(g, 1, 6, sh(b, 0.5), 10, 1);
      px(g, 1, 13, sh(b, 0.5), 10, 1);
      px(g, 8, 10, '#c9a050');
    }),
  sign: (s: string) =>
    mk(96, 16, (g) => {
      px(g, 0, 0, '#24160d', 96, 16);
      px(g, 1, 1, '#3e281a', 94, 14);
      g.fillStyle = '#ecdfc2';
      let f = 11;
      g.font = `bold ${f}px Georgia,serif`;
      while (g.measureText(s).width > 88 && f > 6) {
        f--;
        g.font = `bold ${f}px Georgia,serif`;
      }
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(s, 48, 8.5);
    }),
  puff: () =>
    mk(16, 16, (g) => {
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) {
          const d = Math.hypot(x - 7.5, y - 7.5) + Math.sin(x * 1.7 + y) * 0.9;
          if (d < 7.2) px(g, x, y, d < 4 ? '#ffffff' : d < 6 ? '#e4e4e4' : '#c8c8c8');
        }
    }),
  hole: (b: string) =>
    mk(16, 16, (g) => {
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) {
          const d = Math.hypot(x - 7.5, (y - 10) * 0.8) / 9;
          px(g, x, y, d < 0.35 ? sh(b, 1) : d < 0.6 ? sh(b, 0.55) : d < 0.85 ? sh(b, 0.2) : '#000');
        }
    }),
  glyph: (b: string) =>
    mk(32, 32, (g) => {
      px(g, 0, 0, 'rgba(0,0,0,0)', 32, 32);
      g.strokeStyle = b;
      g.lineWidth = 2;
      g.beginPath();
      for (let a = 0; a < 12; a += 0.3) {
        const r = a * 1.1;
        g.lineTo(16 + Math.cos(a) * r, 16 + Math.sin(a) * r);
      }
      g.stroke();
    }),
} satisfies Record<string, (arg: never) => T.CanvasTexture>;
/** Cached pixel texture of a kind (plank, log, win, sign, ...) for a colour or text argument. */
export const tex = (kind: string, arg: Arg = ''): T.CanvasTexture =>
  tx(kind + arg, () => (G as Record<string, (a: Arg) => T.CanvasTexture>)[kind](arg));
