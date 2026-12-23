import type { Group, Object3D } from 'three';
import { add as ad, bx, cyl as cy, rot2 } from './geometry';
import type { HeightFn } from './props';
import type { HouseOpts } from './types';

export const HOUSE_DEFAULTS = { h: 3.4, gh: 0.45 };

/** Place a building and optionally fit piles to the ground under its footprint. */
export const put = (
  root: Object3D,
  g: Group,
  x: number,
  z: number,
  ry: number,
  y: number,
  H: HeightFn,
  pileFootprint?: HouseOpts,
) => {
  g.position.set(x, y, z);
  g.rotation.y = ry;
  root.add(g);
  if (pileFootprint) {
    const o = pileFootprint;
    const pts: number[][] = [];
    const pd = o.porch ? (o.porch.d || 2.4) + (o.ff ? 0.38 : 0) : 0;
    for (
      let lx = -o.w / 2 + 0.2;
      lx <= o.w / 2;
      lx += Math.max(1.8, (o.w - 0.4) / Math.ceil((o.w - 0.4) / 2.4))
    )
      for (let lz = -o.d / 2 + 0.2; lz <= o.d / 2 + pd; lz += 2.4)
        if (Math.abs(lx) > o.w / 2 - 0.5 || Math.abs(lz) > o.d / 2 - 0.5 || lz > o.d / 2)
          pts.push([lx, lz]);
    pts.forEach(([lx, lz]) => {
      const [wx, wz] = rot2(lx, lz, ry),
        gy = H(x + wx, z + wz),
        L = y - gy + 0.6;
      if (L > 0.2) ad(g, cy(0.13, 0.16, L, 6, 'bark:#4a3a2a'), lx, -L / 2, lz);
    });
    for (let lz = -o.d / 2 + 0.2; lz < o.d / 2; lz += 4.8)
      [-1, 1].forEach((v) => {
        const [wx, wz] = rot2(v * (o.w / 2 - 0.2), lz, ry),
          gy = H(x + wx, z + wz),
          L = y - gy;
        if (L > 1)
          ad(
            g,
            bx(0.08, Math.hypot(L, 2.4) * 0.9, 0.14, 'plank:#3a2a1e'),
            v * (o.w / 2 - 0.15),
            -L / 2,
            lz + 1.2,
            Math.atan2(2.4, L) * 0.85,
            0,
            0,
          );
      });
  }
  return g;
};
