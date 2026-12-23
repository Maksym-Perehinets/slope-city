import type { HeightFn, ColorFn } from '../towns';
import { clamp, lerp } from './random';

/* ---------- plan relief ---------- */
export const relief = (
  H: HeightFn,
  C: ColorFn,
  o: {
    res: number;
    size: number;
    x0: number;
    z0: number;
    ci?: number;
    wl?: number;
    W: HeightFn;
    wc: number[];
  },
) => {
  const N = o.res,
    c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d')!,
    img = g.createImageData(N, N),
    st = o.size / N,
    ci = o.ci || 2,
    L = [-0.55, 0.7, -0.45],
    ll = Math.hypot(...L);
  const hs = new Float32Array((N + 2) * (N + 2));
  for (let j = -1; j <= N; j++)
    for (let i = -1; i <= N; i++)
      hs[(j + 1) * (N + 2) + i + 1] = H(o.x0 + (i + 0.5) * st, o.z0 + (j + 0.5) * st);
  const at = (i: number, j: number) => hs[(j + 1) * (N + 2) + i + 1];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const h = at(i, j),
        x = o.x0 + (i + 0.5) * st,
        z = o.z0 + (j + 0.5) * st,
        dx = (at(i + 1, j) - at(i - 1, j)) / (2 * st),
        dz = (at(i, j + 1) - at(i, j - 1)) / (2 * st),
        n = [-dx, 1, -dz],
        nl = Math.hypot(...n);
      const sh2 = 0.42 + 0.75 * Math.max(0, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / (nl * ll));
      const col = C(x, h, z, 1 / nl);
      let r = col[0] * sh2,
        gg = col[1] * sh2,
        b = col[2] * sh2;
      if (o.wl !== undefined && o.W(x, z) > h) {
        const k = clamp((o.W(x, z) - h) / 1.5, 0.35, 0.85);
        r = lerp(r, o.wc[0], k);
        gg = lerp(gg, o.wc[1], k);
        b = lerp(b, o.wc[2], k);
      }
      if (
        Math.floor(h / ci) !== Math.floor(at(i + 1, j) / ci) ||
        Math.floor(h / ci) !== Math.floor(at(i, j + 1) / ci)
      ) {
        r *= 0.62;
        gg *= 0.62;
        b *= 0.62;
      }
      const k = (j * N + i) * 4;
      img.data[k] = clamp(r * 255, 0, 255);
      img.data[k + 1] = clamp(gg * 255, 0, 255);
      img.data[k + 2] = clamp(b * 255, 0, 255);
      img.data[k + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  return c.toDataURL();
};
