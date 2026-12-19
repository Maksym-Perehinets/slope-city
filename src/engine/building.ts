import * as T from 'three';
import type { ColSeg, Surf } from '../interior/collision';
import type { HouseOpts, Style } from './types';
import { fitout } from '../interior/fitout';
import { add as ad, bx, cyl as cy, grp, mesh as ms, pl, prism, rot2 } from './geometry';
import { R, rr } from './random';

const PI = Math.PI;

/* ---------- building kit (local origin = floor centre, front faces +z) ---------- */
export const FACE = { F: [0, 1, 0], B: [0, -1, PI], R: [1, 0, PI / 2], L: [-1, 0, -PI / 2] };
export const face = (g, o, k, off = 0) => {
  const f = FACE[k],
    x = f[0] * (o.w / 2 + off),
    z = f[1] * (o.d / 2 + off);
  return grp(g, x, 0, z, f[2]);
};
/* window with casing, sill, head and optional shutters; drawn on a face group */
export const addWindow = (fg, x, y, o, lit, st) => {
  const w = st.ww || 1,
    h = st.wh || 1.4,
    T2 = st.trim;
  ad(fg, pl(w, h, lit ? 'winL' : 'winD'), x, y, 0.02);
  if (st.inT) {
    ad(fg, pl(w, h, lit ? 'winL' : 'winD'), x, y, -st.inT - 0.02, 0, PI, 0);
    [-1, 1].forEach((v) =>
      ad(fg, bx(0.1, h + 0.1, 0.06, st.trim), x + v * (w / 2 + 0.05), y, -st.inT - 0.03),
    );
    ad(fg, bx(w + 0.3, 0.06, 0.22, st.trim), x, y - h / 2 - 0.05, -st.inT - 0.1);
    ad(fg, bx(w + 0.3, 0.08, 0.06, st.trim), x, y + h / 2 + 0.06, -st.inT - 0.03);
    if (st.curt)
      [-1, 1].forEach((v) =>
        ad(fg, bx(0.28, h + 0.2, 0.04, st.curt), x + v * (w / 2 + 0.02), y, -st.inT - 0.08),
      );
  }
  if (st.adobe) {
    const A = st.wall;
    ad(fg, bx(0.22, h + 0.1, 0.3, A), x - w / 2 - 0.11, y, 0.13);
    ad(fg, bx(0.22, h + 0.1, 0.3, A), x + w / 2 + 0.11, y, 0.13);
    ad(fg, bx(w + 0.44, 0.16, 0.3, A), x, y - h / 2 - 0.08, 0.13);
    ad(fg, bx(w + 0.9, 0.24, 0.4, T2), x, y + h / 2 + 0.14, 0.16);
    ad(fg, bx(0.08, h, 0.06, T2), x, y, 0.04);
    ad(fg, bx(w, 0.08, 0.06, T2), x, y, 0.04);
    return;
  }
  ad(fg, bx(0.14, h + 0.14, 0.12, T2), x - w / 2 - 0.07, y, 0.06);
  ad(fg, bx(0.14, h + 0.14, 0.12, T2), x + w / 2 + 0.07, y, 0.06);
  ad(fg, bx(w + 0.5, 0.1, 0.28, T2), x, y - h / 2 - 0.1, 0.13);
  ad(fg, bx(w + 0.5, 0.2, 0.16, T2), x, y + h / 2 + 0.12, 0.08);
  ad(fg, bx(w + 0.62, 0.07, 0.22, T2), x, y + h / 2 + 0.25, 0.1);
  if (st.shut && R() < 0.8) {
    const S = st.shut;
    [-1, 1].forEach((v) => {
      const sg = grp(fg, x + v * (w / 2 + 0.12), y, 0.1);
      const aj = R() < 0.25 ? v * rr(0.4, 1.2) : 0;
      sg.rotation.y = aj;
      ad(sg, bx(w / 2 + 0.04, h + 0.02, 0.06, S), v * (w / 4 + 0.04), 0, 0);
      ad(sg, bx(w / 2 - 0.04, 0.07, 0.04, T2), v * (w / 4 + 0.04), h / 4, 0.04);
      ad(sg, bx(w / 2 - 0.04, 0.07, 0.04, T2), v * (w / 4 + 0.04), -h / 4, 0.04);
    });
  }
  if (st.box && R() < 0.35) {
    ad(fg, bx(w + 0.2, 0.3, 0.35, st.box), x, y - h / 2 - 0.32, 0.2);
    for (let i = 0; i < 4; i++)
      ad(
        fg,
        bx(0.18, 0.2, 0.18, 'flat:#7a4a6a'),
        x - w / 2 + 0.2 + (i * (w - 0.2)) / 3,
        y - h / 2 - 0.1,
        0.24,
      );
  }
};
export const addDoor = (fg, x, o, st) => {
  const w = st.dw || 1.3,
    h = st.dh || 2.3,
    T2 = st.trim;
  if (st.open) {
    if (st.doorM !== 'black') {
      const lf = grp(fg, x - w / 2 + 0.05, 0, -st.inT + 0.05, 1.75);
      ad(lf, bx(w - 0.08, h - 0.04, 0.07, st.doorM || 'door:#5a3a22'), (w - 0.08) / 2, h / 2, 0);
      ad(lf, bx(0.06, 0.06, 0.1, 'col:#c9a050'), w - 0.25, h / 2, 0.06);
    }
    ad(fg, bx(w, 0.06, st.inT + 0.1, 'plank:#5a4028'), x, 0.02, -st.inT / 2);
  } else ad(fg, pl(w, h, st.doorM || 'door:#5a3a22'), x, h / 2, 0.02);
  if (st.inT) {
    if (!st.open) ad(fg, pl(w, h, st.doorM || 'door:#5a3a22'), x, h / 2, -st.inT - 0.02, 0, PI, 0);
    [-1, 1].forEach((v) =>
      ad(fg, bx(0.12, h + 0.1, 0.06, st.trim), x + v * (w / 2 + 0.06), h / 2, -st.inT - 0.03),
    );
    ad(fg, bx(w + 0.36, 0.12, 0.06, st.trim), x, h + 0.06, -st.inT - 0.03);
  }
  if (st.adobe) {
    ad(fg, bx(w + 1, 0.28, 0.45, T2), x, h + 0.14, 0.2);
    ad(fg, bx(0.25, h, 0.32, st.wall), x - w / 2 - 0.12, h / 2, 0.14);
    ad(fg, bx(0.25, h, 0.32, st.wall), x + w / 2 + 0.12, h / 2, 0.14);
    return;
  }
  ad(fg, bx(0.16, h + 0.16, 0.12, T2), x - w / 2 - 0.08, h / 2, 0.06);
  ad(fg, bx(0.16, h + 0.16, 0.12, T2), x + w / 2 + 0.08, h / 2, 0.06);
  ad(fg, bx(w + 0.5, 0.24, 0.18, T2), x, h + 0.14, 0.09);
  if (st.transom) ad(fg, pl(w, 0.4, 'winL'), x, h + 0.5, 0.02);
};

/** Default building options. A spec overrides any of them. */
export const HOUSE_DEFAULTS = {
  w: 8,
  d: 10,
  h: 3.4,
  fl: 1,
  wall: 'clap:#8a6a48',
  trim: 'plank:#3a2a1e',
  roofM: 'shingle:#4a3a30',
  roof: 'gable',
  pitch: 0.6,
  ov: 0.55,
  base: 'rubble:#7a7268',
  bh: 0.45,
  lit: 0.5,
  shut: null,
  porch: null,
  ff: 0,
  chim: null,
  chimM: 'rubble:#6e6458',
  side: true,
  door: 0,
  sign: null,
  snow: false,
  logs: false,
  adobe: false,
  vigas: true,
  gh: 0.45,
} satisfies Partial<HouseOpts>;

export const house = (spec: Partial<HouseOpts>): T.Group => {
  const o = { ...HOUSE_DEFAULTS, ...spec } as HouseOpts;
  const g = new T.Group(),
    { w, d, h, fl } = o,
    H = h * fl,
    I = !!o.inside,
    TW = 0.25,
    st: Style = {
      trim: o.trim,
      shut: o.shut,
      box: o.box,
      adobe: o.adobe,
      wall: o.wall,
      doorM: o.doorM,
      transom: o.transom,
      ww: o.ww,
      wh: o.wh,
      curt: o.curt,
    };
  g.userData.smoke = [];
  g.userData.lights = [];
  const gr = I ? grp(g) : g,
    gu = I ? grp(g) : g;
  if (I) {
    gr.userData.layer = 'roof';
    gu.userData.layer = 'up';
    g.userData.L = { roof: gr, up: gu };
  }
  const FL = (f) => (f > 0 ? gu : g);
  const COL: ColSeg[] = (g.userData.col = []),
    SURF: Surf[] = (g.userData.surf = []);
  const cs = (ax, az, bx2, bz, y0, y1) => COL.push([ax, az, bx2, bz, y0, y1]);
  const DW = o.dw || 1.3,
    DH = o.dh || 2.3,
    DX = o.door || 0;
  /* body */
  if (o.base) ad(g, bx(w + 0.3, 2 + o.bh, d + 0.3, o.base), 0, (o.bh - 2) / 2 - o.bh + 0.02, 0);
  const ext = !o.base && o.gh > 0 ? 1.2 : 0;
  if (!I) {
    ad(g, bx(w, H + ext, d, o.wall), 0, (H - ext) / 2, 0);
    cs(-w / 2, -d / 2, w / 2, -d / 2, -1, H + 2);
    cs(w / 2, -d / 2, w / 2, d / 2, -1, H + 2);
    cs(w / 2, d / 2, -w / 2, d / 2, -1, H + 2);
    cs(-w / 2, d / 2, -w / 2, -d / 2, -1, H + 2);
  } else {
    const IM = o.inner || 'plank:#9a7a58';
    if (ext) ad(g, bx(w, ext, d, o.wall), 0, -ext / 2, 0);
    ad(g, bx(w - 2 * TW, 0.12, d - 2 * TW, o.floorM || 'plank:#6a4a30'), 0, -0.02, 0);
    for (let f = 0; f < fl; f++) {
      const c = FL(f),
        y = f * h + h / 2;
      if (f === 0) {
        const zf = d / 2 - TW / 2,
          l0 = -w / 2,
          l1 = DX - DW / 2,
          r0 = DX + DW / 2,
          r1 = w / 2;
        ad(c, bx(l1 - l0, h, TW, o.wall), (l0 + l1) / 2, y, zf);
        ad(c, bx(r1 - r0, h, TW, o.wall), (r0 + r1) / 2, y, zf);
        ad(c, bx(DW, h - DH, TW, o.wall), DX, DH + (h - DH) / 2, zf);
        cs(l0, zf, l1, zf, 0, h);
        cs(r0, zf, r1, zf, 0, h);
      } else {
        ad(c, bx(w, h, TW, o.wall), 0, y, d / 2 - TW / 2);
        cs(-w / 2, d / 2 - TW / 2, w / 2, d / 2 - TW / 2, f * h, f * h + h);
      }
      cs(-w / 2, -d / 2 + TW / 2, w / 2, -d / 2 + TW / 2, f * h, f * h + h);
      cs(-w / 2 + TW / 2, -d / 2, -w / 2 + TW / 2, d / 2, f * h, f * h + h);
      cs(w / 2 - TW / 2, -d / 2, w / 2 - TW / 2, d / 2, f * h, f * h + h);
      ad(c, bx(w, h, TW, o.wall), 0, y, -d / 2 + TW / 2);
      ad(c, bx(TW, h, d - 2 * TW, o.wall), -w / 2 + TW / 2, y, 0);
      ad(c, bx(TW, h, d - 2 * TW, o.wall), w / 2 - TW / 2, y, 0);
      if (f === 0) {
        const a0 = -w / 2 + TW,
          a1 = DX - DW / 2,
          b0 = DX + DW / 2,
          b1 = w / 2 - TW;
        ad(c, pl(a1 - a0, h, IM), (a0 + a1) / 2, y, d / 2 - TW - 0.01, 0, PI, 0);
        ad(c, pl(b1 - b0, h, IM), (b0 + b1) / 2, y, d / 2 - TW - 0.01, 0, PI, 0);
        ad(c, pl(DW, h - DH, IM), DX, DH + (h - DH) / 2, d / 2 - TW - 0.01, 0, PI, 0);
      } else ad(c, pl(w - 2 * TW, h, IM), 0, y, d / 2 - TW - 0.01, 0, PI, 0);
      ad(c, pl(w - 2 * TW, h, IM), 0, y, -d / 2 + TW + 0.01);
      ad(c, pl(d - 2 * TW, h, IM), -w / 2 + TW + 0.01, y, 0, 0, PI / 2, 0);
      ad(c, pl(d - 2 * TW, h, IM), w / 2 - TW - 0.01, y, 0, 0, -PI / 2, 0);
      ad(c, bx(w - 2 * TW, 0.14, 0.06, o.trim), 0, f * h + 0.07, d / 2 - TW - 0.04);
      ad(c, bx(w - 2 * TW, 0.14, 0.06, o.trim), 0, f * h + 0.07, -d / 2 + TW + 0.04);
      ad(c, bx(0.06, 0.14, d - 2 * TW, o.trim), -w / 2 + TW + 0.04, f * h + 0.07, 0);
      ad(c, bx(0.06, 0.14, d - 2 * TW, o.trim), w / 2 - TW - 0.04, f * h + 0.07, 0);
    }
    ad(gr, bx(w - 2 * TW, 0.08, d - 2 * TW, o.ceilM || o.inner || 'plank:#9a7a58'), 0, H - 0.04, 0);
    st.inT = TW;
    st.open = 1;
    SURF.push([-w / 2, w / 2, -d / 2, d / 2, 0.04, 0]);
  }
  const band = (c, y, hh, e) => {
    if (!I) {
      ad(c, bx(w + e, hh, d + e, o.trim), 0, y, 0);
      return;
    }
    ad(c, bx(w + e, hh, 0.1, o.trim), 0, y, d / 2 + e / 2 - 0.05);
    ad(c, bx(w + e, hh, 0.1, o.trim), 0, y, -d / 2 - e / 2 + 0.05);
    ad(c, bx(0.1, hh, d + e, o.trim), w / 2 + e / 2 - 0.05, y, 0);
    ad(c, bx(0.1, hh, d + e, o.trim), -w / 2 - e / 2 + 0.05, y, 0);
  };
  if (!o.adobe && !o.logs) {
    for (let f = 0; f < fl; f++)
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].forEach(([a, b]) =>
        ad(FL(f), bx(0.22, h, 0.22, o.trim), a * (w / 2 + 0.01), f * h + h / 2, b * (d / 2 + 0.01)),
      );
    band(g, 0.11, 0.22, 0.14);
    band(FL(fl - 1), H - 0.15, 0.3, 0.12);
    for (let f = 1; f < fl; f++) band(gu, f * h, 0.24, 0.16);
  }
  if (o.logs) {
    const L = o.wall;
    for (let y = 0.15, i = 0; y < H; y += 0.3, i++) {
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].forEach(([a, b]) => {
        const c = cy(0.15, 0.15, 0.75, 6, L);
        if (i % 2) {
          c.rotation.z = PI / 2;
          c.position.set(a * (w / 2 + 0.12), y, b * (d / 2 - 0.05));
        } else {
          c.rotation.x = PI / 2;
          c.position.set(a * (w / 2 - 0.05), y, b * (d / 2 + 0.12));
        }
        (y > h ? gu : g).add(c);
      });
    }
  }
  /* roof */
  const ov = o.ov;
  let rise = 0;
  if (o.roof === 'gable') {
    rise = (o.pitch * w) / 2;
    const th = Math.atan(rise / (w / 2)),
      a = w / 2 + ov,
      yE = H - (rise * ov) / (w / 2),
      L = a / Math.cos(th) + 0.05,
      ovf = o.ff ? -0.1 : ov,
      D = d + ov + ovf,
      zc = (ovf - ov) / 2,
      RM = o.snow ? 'snowroof:#5a4a40' : o.roofM;
    [-1, 1].forEach((v) => {
      const cx = (v * a) / 2,
        cyy = (H + rise + yE) / 2;
      ad(
        gr,
        bx(L, 0.2, D, RM, true),
        cx + v * Math.sin(th) * 0.1,
        cyy + Math.cos(th) * 0.1,
        zc,
        0,
        0,
        -v * th,
      );
      if (o.snow)
        ad(
          gr,
          bx(L * 0.96, 0.22, D - 0.1, 'col:#eef2fa'),
          cx + v * Math.sin(th) * 0.28,
          cyy + Math.cos(th) * 0.28,
          zc,
          0,
          0,
          -v * th,
        );
    });
    ad(gr, bx(0.32, 0.24, D, o.trim), 0, H + rise + 0.12, zc);
    ad(
      gr,
      prism(
        [
          [-w / 2, 0],
          [w / 2, 0],
          [0, rise],
        ],
        d,
        o.wall,
      ),
      0,
      H,
      0,
    );
    [-1, 1].forEach((z) => {
      if (z > 0 && o.ff) return;
      [-1, 1].forEach((v) =>
        ad(
          gr,
          bx(L, 0.28, 0.12, o.trim),
          (v * a) / 2,
          (H + rise + yE) / 2 - 0.05,
          zc + z * (D / 2 + 0.03),
          0,
          0,
          -v * th,
        ),
      );
    });
    if (!o.adobe)
      for (let z = -d / 2 + 0.4; z <= d / 2 - 0.3; z += 0.8)
        [-1, 1].forEach((v) =>
          ad(
            gr,
            bx(ov + 0.1, 0.14, 0.12, o.trim),
            v * (w / 2 + ov / 2),
            H - 0.08 - (ov * rise) / (w / 2) / 2,
            z,
            0,
            0,
            -v * th,
          ),
        );
  } else if (o.roof === 'shed') {
    rise = (o.pitch * d) / 2;
    const th = Math.atan(rise / d),
      D = d + 2 * ov,
      L = D / Math.cos(th);
    ad(
      gr,
      bx(w + 2 * ov * 0.6, 0.2, L, o.snow ? 'snowroof:#5a4a40' : o.roofM),
      0,
      H + rise / 2 + 0.1,
      0,
      -th,
      0,
      0,
    );
    [-1, 1].forEach((v) => {
      const s = new T.Shape();
      s.moveTo(-d / 2, 0);
      s.lineTo(d / 2, 0);
      s.lineTo(d / 2, rise);
      s.lineTo(-d / 2, 0);
      const eg = new T.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: false });
      const m = ms(eg, o.wall);
      ad(gr, m, (v * w) / 2, H, 0, 0, -PI / 2, 0);
    });
  } else if (o.roof === 'hip') {
    rise = (o.pitch * Math.min(w, d)) / 2;
    const c = ms(new T.ConeGeometry(0.7072, 1, 4, 1), o.snow ? 'snowroof:#5a4a40' : o.roofM);
    c.rotation.y = PI / 4;
    c.scale.set(w + 2 * ov, rise, d + 2 * ov);
    ad(gr, c, 0, H + rise / 2, 0, 0, 0, 0);
    c.rotation.y = PI / 4;
  } else if (o.roof === 'flat') {
    const P = o.wall;
    ad(gr, bx(w + 0.1, 0.6, 0.35, P), 0, H + 0.3, d / 2 - 0.17);
    ad(gr, bx(w + 0.1, 0.6, 0.35, P), 0, H + 0.3, -d / 2 + 0.17);
    ad(gr, bx(0.35, 0.6, d, P), -w / 2 + 0.17, H + 0.3, 0);
    ad(gr, bx(0.35, 0.6, d, P), w / 2 - 0.17, H + 0.3, 0);
    ad(gr, bx(w - 0.6, 0.12, d - 0.6, o.snow ? 'col:#eef2fa' : 'adobe:#7a6048'), 0, H + 0.06, 0);
    if (o.adobe && o.vigas)
      for (let x = -w / 2 + 0.6; x < w / 2 - 0.3; x += 1.1)
        [-1, 1].forEach((z) => {
          const v = cy(0.12, 0.12, 0.7, 6, 'bark:#6a4a30');
          ad(gr, v, x, H - 0.35, z * (d / 2 + 0.3), PI / 2, 0, 0);
        });
    if (o.adobe)
      [-1, 1].forEach((v) =>
        ad(gr, bx(0.26, 0.2, 1, 'plank:#6a4a30'), v * (w / 3), H + 0.1, -d / 2 - 0.45),
      );
    rise = 0.6;
  }
  /* false front */
  if (o.ff) {
    const top = H + rise + o.ff,
      fz = d / 2 + 0.2;
    if (I) {
      const DW2 = o.dw || 1.3,
        DX2 = o.door || 0,
        DH2 = o.dh || 2.3,
        l0 = -w / 2 - 0.15,
        l1 = DX2 - DW2 / 2,
        r0 = DX2 + DW2 / 2,
        r1 = w / 2 + 0.15;
      ad(g, bx(l1 - l0, H, 0.36, o.wall), (l0 + l1) / 2, H / 2, fz);
      ad(g, bx(r1 - r0, H, 0.36, o.wall), (r0 + r1) / 2, H / 2, fz);
      ad(g, bx(DW2, H - DH2, 0.36, o.wall), DX2, DH2 + (H - DH2) / 2, fz);
      ad(gr, bx(w + 0.3, top - H, 0.36, o.wall), 0, H + (top - H) / 2, fz);
    } else ad(gr, bx(w + 0.3, top, 0.36, o.wall), 0, top / 2, fz);
    [-1, 1].forEach((v) =>
      ad(gr, bx(0.4, top, 0.52, o.trim), v * (w / 2 + 0.05), top / 2, fz + 0.05),
    );
    ad(gr, bx(w + 1, 0.26, 0.68, o.trim), 0, top + 0.1, fz + 0.06);
    ad(gr, bx(w + 0.7, 0.2, 0.5, o.trim), 0, top - 0.14, fz + 0.04);
    for (let x = -w / 2 + 0.6; x < w / 2 - 0.4; x += 0.7)
      ad(gr, bx(0.14, 0.2, 0.12, o.trim), x, top - 0.36, fz + 0.22);
    if (o.sign) {
      const sw = Math.min(w * 0.78, 12),
        shh = sw / 6;
      ad(gr, pl(sw, shh, 'sign:' + o.sign), 0, top - 0.6 - shh / 2, fz + 0.19);
      ad(gr, bx(sw + 0.3, 0.12, 0.12, o.trim), 0, top - 0.6 + 0.06, fz + 0.22);
      ad(gr, bx(sw + 0.3, 0.12, 0.12, o.trim), 0, top - 0.6 - shh - 0.06, fz + 0.22);
    }
  }
  const fo = o.ff ? 0.38 : 0;
  /* faces: door and windows */
  const F = face(g, o, 'F', fo),
    ex: number[][] = [];
  const dx = o.door;
  const stF = Object.assign({}, st, { inT: st.inT ? st.inT + fo : 0 });
  addDoor(F, dx, o, stF);
  ex.push([dx - 1.3, dx + 1.3]);
  for (let f = 0; f < fl; f++) {
    const FF = f ? face(gu, o, 'F', fo) : F,
      y = f * h + (f ? h * 0.55 : 1.55),
      cnt = o.wf ?? Math.max(1, Math.floor((w - 1.4) / 2.4));
    for (let i = 0; i < cnt; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / cnt;
      if (!f && ex.some((e) => x > e[0] - 0.6 && x < e[1] + 0.6)) continue;
      addWindow(FF, x, y, o, R() < o.lit, stF);
    }
  }
  if (o.side)
    ['L', 'R'].forEach((k) => {
      const S0 = face(g, o, k),
        S1 = fl > 1 ? face(gu, o, k) : S0,
        n = o.sw ?? Math.floor((d - 1.4) / 3.2);
      for (let f = 0; f < fl; f++)
        for (let i = 0; i < n; i++) {
          const x = -d / 2 + ((i + 0.5) * d) / n,
            y = f * h + (f ? h * 0.55 : 1.55);
          addWindow(f ? S1 : S0, x, y, Object.assign({}, o, { w: d }), R() < o.lit * 0.6, st);
        }
    });
  if (I && o.back !== false) {
    const B0 = face(g, o, 'B'),
      n = Math.max(1, Math.floor((w - 1.4) / 3.4));
    for (let i = 0; i < n; i++)
      addWindow(B0, -w / 2 + ((i + 0.5) * w) / n, 1.55, o, R() < o.lit * 0.5, st);
  }
  if (!o.ff && o.sign && o.roof !== 'flat') {
    const sw = Math.min(w * 0.6, 8);
    ad(
      F,
      pl(sw, sw / 6, 'sign:' + o.sign),
      0,
      o.porch ? (o.porch.two ? o.h * 2 + 0.3 : (o.porch.h || 3.1) + 0.8) : 2.9,
      0.06,
    );
  }
  if (!o.ff && o.sign && o.roof === 'flat') {
    const sw = Math.min(w * 0.7, 9);
    ad(F, pl(sw, sw / 6, 'sign:' + o.sign), 0, H - 0.45 - sw / 12, 0.06);
  }
  /* porch or ramada */
  if (o.porch) {
    const P = o.porch,
      pd = P.d || 2.4,
      ph2 = P.h || 3.1,
      pw = P.w || w,
      z0 = d / 2 + fo,
      deckH = 0.18,
      two = P.two;
    ad(g, bx(pw, deckH, pd, 'plank:#5a4028'), 0, -deckH / 2, z0 + pd / 2);
    ad(g, bx(pw, 0.32, 0.08, o.trim), 0, -0.18, z0 + pd + 0.02);
    SURF.push([-pw / 2, pw / 2, z0, z0 + pd, 0, 0]);
    const top = two ? h * 2 - 0.1 : ph2,
      n = Math.max(2, Math.ceil(pw / 3) + 1);
    for (let i = 0; i < n; i++) {
      const x = -pw / 2 + 0.15 + (i * (pw - 0.3)) / (n - 1);
      ad(g, bx(0.22, top, 0.22, o.trim), x, top / 2, z0 + pd - 0.15);
      [-1, 1].forEach((v) => {
        if ((i === 0 && v < 0) || (i === n - 1 && v > 0)) return;
        ad(
          g,
          bx(0.55, 0.12, 0.1, o.trim),
          x + v * 0.25,
          (two ? h : ph2) - 0.3,
          z0 + pd - 0.15,
          0,
          0,
          v * 0.7,
        );
      });
    }
    if (two) {
      ad(g, bx(pw, 0.2, pd, 'plank:#5a4028'), 0, h, z0 + pd / 2);
      for (let x = -pw / 2 + 0.2; x <= pw / 2 - 0.2; x += 0.32)
        ad(g, bx(0.06, 0.75, 0.06, o.trim), x, h + 0.47, z0 + pd - 0.1);
      ad(g, bx(pw, 0.1, 0.12, o.trim), 0, h + 0.88, z0 + pd - 0.1);
    }
    if (P.rail && !two) {
      for (let x = -pw / 2 + 0.2; x <= pw / 2 - 0.2; x += 0.32) {
        if (Math.abs(x - dx) < 0.9) continue;
        ad(g, bx(0.06, 0.7, 0.06, o.trim), x, 0.38, z0 + pd - 0.1);
      }
      [-1, 1].forEach((v) => {
        const L = pw / 2 - Math.abs(dx) - 0.9;
        ad(g, bx(L, 0.1, 0.12, o.trim), v * (pw / 2 - L / 2) + dx * 0, 0.78, z0 + pd - 0.1);
      });
    }
    const rm = P.m || o.roofM;
    ad(
      gr,
      bx(pw + 0.4, 0.14, pd + 0.35, o.snow ? 'col:#eef2fa' : rm, true),
      0,
      top + 0.12,
      z0 + pd / 2 + 0.1,
      0.09,
      0,
      0,
    );
    if (o.snow)
      ad(
        gr,
        bx(pw + 0.3, 0.12, pd + 0.2, 'col:#eef2fa'),
        0,
        top + 0.25,
        z0 + pd / 2 + 0.1,
        0.09,
        0,
        0,
      );
    ad(gr, bx(pw + 0.4, 0.26, 0.08, o.trim), 0, top + 0.02, z0 + pd + 0.28);
    const steps = Math.round(o.gh / 0.2);
    for (let i = 0; i < steps; i++)
      ad(
        g,
        bx(1.7, 0.2, 0.32, 'plank:#4a3422'),
        dx,
        -(i + 1) * 0.2 + 0.1,
        z0 + pd + 0.16 + i * 0.32,
      );
  } else if (o.gh > 0.15) {
    const steps = Math.round(o.gh / 0.2);
    for (let i = 0; i < steps; i++)
      ad(
        g,
        bx(1.8, 0.2, 0.34, o.adobe ? o.wall : 'rubble:#6e6458'),
        dx,
        -(i + 1) * 0.2 + 0.1,
        d / 2 + fo + 0.17 + i * 0.34,
      );
  }
  if (o.ramada) {
    const rd = o.ramada,
      z0 = d / 2;
    for (let x = -w / 2 + 0.2; x <= w / 2; x += w / 3 - 0.1)
      ad(g, cy(0.12, 0.14, 2.7, 6, 'bark:#6a4a30'), x, 1.35, z0 + rd - 0.2);
    ad(g, cy(0.13, 0.13, w + 0.4, 6, 'bark:#6a4a30'), 0, 2.7, z0 + rd - 0.2, 0, 0, PI / 2);
    for (let x = -w / 2; x <= w / 2; x += 0.35)
      ad(g, cy(0.05, 0.05, rd + 0.4, 4, 'bark:#8a6a48'), x, 2.82, z0 + rd / 2 - 0.1, PI / 2, 0, 0);
  }
  /* chimney */
  if (o.chim) {
    const cx = o.chim === 'L' ? -(w / 2 + 0.45) : o.chim === 'R' ? w / 2 + 0.45 : 0,
      cz = o.chim === 'B' ? -(d / 2 + 0.45) : -d / 5,
      ch = H + rise + 1.1;
    ad(g, bx(1, ch + 0.6, 0.95, o.chimM), cx, ch / 2 - 0.3, cz);
    ad(g, bx(0.7, 0.6, 0.7, o.chimM), cx, ch + 0.2, cz);
    ad(
      g,
      bx(1.2, 0.18, 1.15, o.trim === 'plank:#3a2a1e' ? 'rubble:#5a5248' : o.chimM),
      cx,
      ch - 0.1,
      cz,
    );
    g.userData.smoke.push([cx, ch + 0.6, cz]);
  }
  /* lean-to */
  if (o.lean) {
    const L = o.lean,
      lw = L.w || 2.6,
      lh = h * 0.72,
      ld = L.d || d * 0.7,
      v = L.side === 'L' ? -1 : 1;
    ad(g, bx(lw, lh, ld, L.m || o.wall), v * (w / 2 + lw / 2), lh / 2, -d / 2 + ld / 2);
    ad(
      g,
      bx(lw + 0.5, 0.16, ld + 0.5, o.roofM, true),
      v * (w / 2 + lw / 2 + 0.1),
      lh + 0.25,
      -d / 2 + ld / 2,
      0,
      0,
      -v * 0.28,
    );
    const LF = grp(g, v * (w / 2 + lw / 2), 0, -d / 2 + ld, 0);
    ad(LF, pl(1, 1.9, 'door:#4a3020'), 0, 0.95, 0.02);
  }
  if (o.inside) fitout(g, gu, o, o.inside);
  g.userData.top = H + rise + (o.ff || 0);
  g.userData.o = o;
  return g;
};

/* place a building; piles=true builds stilts down to H */
export const put = (root, g, x, z, ry, y, H, piles) => {
  g.position.set(x, y, z);
  g.rotation.y = ry;
  root.add(g);
  const o = g.userData.o;
  if (piles && H) {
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
