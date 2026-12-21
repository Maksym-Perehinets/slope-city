/* Hollow Pine: town layout, terrain, props, shots. */
import * as T from 'three';
import * as E from '../../engine';
import { R, clamp, lerp, rr, sm } from '../../engine';
import type { Lamp, Place, TownCtx, TownDef } from '../types';
import { authoredBuilding } from './buildings';
import { interiors } from './interiors';
import porch from './porch.json';

export const assets = import.meta.glob<string>('./assets/*.glb', {
  eager: true,
  query: '?url',
  import: 'default',
});

const PI = Math.PI;
const nz = (x, z) =>
  Math.sin(x * 0.07 + 1.3) * Math.cos(z * 0.06 - 0.7) +
  0.5 * Math.sin(x * 0.17 - z * 0.13 + 2) +
  0.25 * Math.sin(x * 0.41 + z * 0.37);
const hc = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t, 0, 1));
const K = (c, k) => c.map((v) => v * k);

function fixedLantern(parent: T.Object3D, x: number, y: number, z: number, yaw = 0) {
  E.add(parent, E.model('pine-knot-lamp'), x, y, z, 0, yaw);
}

// Sample the same two triangles per cell as the snow mesh, including steep pad edges.
const groundStep = 2;
function snowHeight(H: E.HeightFn, x: number, z: number) {
  const d = groundStep,
    a = Math.floor(x / d) * d,
    b = Math.floor(z / d) * d,
    u = (x - a) / d,
    v = (z - b) / d;
  return u + v <= 1
    ? H(a, b) * (1 - u - v) + H(a + d, b) * u + H(a, b + d) * v
    : H(a + d, b + d) * (u + v - 1) + H(a + d, b) * (1 - v) + H(a, b + d) * (1 - u);
}

/* shared builder helpers bound to one town */
function kit(ctx: TownCtx) {
  const ground = (x: number, z: number) => snowHeight(ctx.H, x, z);
  const k = {
    ground,
    spec: [] as Place[],
    S: (
      n: string,
      beds: number | null,
      who: string,
      x: number,
      z: number,
      ry: number,
      o: Place['o'],
      opt: Partial<Place> = {},
    ): Place => {
      const s: Place = Object.assign({ n, beds, who, x, z, ry, o }, opt);
      k.spec.push(s);
      return s;
    },
    pads: (extra = 0) =>
      k.spec
        .filter((s) => s.gy !== undefined && s.pad !== false)
        .map((s) => {
          const pd = s.o.porch ? s.o.porch.d || 2.4 : 0;
          const [ox, oz] = E.rot2(0, pd / 2, s.ry);
          return {
            x: s.x + ox,
            z: s.z + oz,
            w: s.o.w + 3 + extra,
            d: s.o.d + pd + 3 + extra,
            ry: s.ry,
            y: s.gy,
            f: s.f ?? 4,
          };
        }),
    lamp: (
      x: number,
      y: number,
      z: number,
      c: number,
      i: number,
      d: number,
      fl: number | string = 1,
    ) => {
      const l = new T.PointLight(c, i, d, 1.3);
      l.position.set(x, y, z);
      ctx.root.add(l);
      const lamp: Lamp = { l, b: i, fl };
      ctx.lamps.push(lamp);
      return lamp;
    },
    build: () => {
      k.spec.forEach((s) => {
        const H = ctx.H;
        const fl = s.floor !== undefined ? s.floor : (s.gy ?? 0) + (s.o.gh ?? E.HOUSE_DEFAULTS.gh);
        const o = Object.assign({}, s.o);
        if (s.floor !== undefined && o.gh === undefined) o.gh = s.piles ? 0 : fl - H(s.x, s.z);
        const g = (o.inside && authoredBuilding(o.inside)) ?? E.house(o);
        E.put(ctx.root, g, s.x, s.z, s.ry, fl, H, s.piles);
        g.updateMatrixWorld(true);
        g.userData.smoke.forEach((p) => ctx.smoke.push(g.localToWorld(new T.Vector3(...p))));
        s.y = fl;
        s.top = g.userData.top;
        s.g = g;
        if (s.lamp) {
          const [ox, oz] = E.rot2(
            s.lamp[0] || 0,
            s.o.d / 2 + (s.o.ff ? 0.4 : 0) + (s.lamp[1] ?? 1.6),
            s.ry,
          );
          const lamp = k.lamp(
            s.x + ox,
            fl + (s.lamp[2] ?? 2.7),
            s.z + oz,
            s.lamp[3] || 0xffa040,
            s.lamp[4] || 1.4,
            s.lamp[5] || 10,
          );
          if (s.lampId) lamp.l.name = s.lampId;
          if (s.lampModel) {
            // Keep Pine Knot's original west-facing lamp. Other doors follow their porch.
            const yaw = o.assetId === 'pine-knot' ? -PI / 2 : s.ry;
            const model = E.model(s.lampModel);
            // Give the switchable glass its own batch. Other lanterns share the palette.
            if (s.lampId === porch.id) {
              model.traverse((part) => {
                if (part instanceof T.Mesh && part.material instanceof T.MeshBasicMaterial) {
                  lamp.glass ??= part.material.clone();
                  part.material = lamp.glass;
                }
              });
            }
            E.add(lamp.l, model, 0, 0, 0, 0, yaw);
          }
        }
        if (s.beds !== null) ctx.places.push(s);
      });
    },
    folk: (n: number, o: { porch?: boolean; look?: E.PersonOpts } = {}) => {
      const standing: E.Vec2[] = [];
      const L = ctx.places.filter((s) => s.o && s.beds !== null);
      for (let i = 0; i < n; i++) {
        const s = L[Math.floor(R() * L.length)];
        const side = rr(-1, 1) * s.o.w * 0.45;
        let x, z, y;
        if (s.piles || o.porch) {
          const [ox, oz] = E.rot2(side, s.o.d / 2 + (s.o.ff ? 0.4 : 0) + rr(0.5, 1.6), s.ry);
          x = s.x + ox;
          z = s.z + oz;
          y = s.y;
        } else {
          const setback = rr(2, 6);
          // Keep the cabin visitor on the shelf above the drop.
          const distance =
            s.o.d / 2 +
            (s.o.porch ? s.o.porch.d || 2.4 : 0) +
            (s.n === 'Cabin of Swede Pete' ? 1.15 : setback);
          const [ox, oz] = E.rot2(side, distance, s.ry);
          x = s.x + ox;
          z = s.z + oz;
          if (standing.some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.85)) {
            x += Math.sin(s.ry);
            z += Math.cos(s.ry);
          }
          standing.push([x, z]);
          y = ground(x, z) - 0.025;
        }
        E.person(
          ctx.root,
          x,
          y,
          z,
          s.ry + PI + rr(-1.2, 1.2),
          Object.assign({}, o.look || {}, R() < 0.3 ? { dress: true, nohat: R() < 0.6 } : {}),
        );
      }
    },
    horses: (names, n = 2) => {
      ctx.places
        .filter((s) => s.o && names.some((q) => s.n.includes(q)))
        .forEach((s) => {
          // The saloon's street edge drops sharply toward the porch.
          const row =
            s.o.d / 2 +
            (s.o.porch ? s.o.porch.d || 2.4 : 1.5) +
            (s.n === 'Pine Knot saloon' ? 1.9 : 3.6);
          for (let i = 0; i < n; i++) {
            const [ox, oz] = E.rot2(-s.o.w * 0.3 + i * 1.6, row, s.ry);
            const x = s.x + ox,
              z = s.z + oz;
            const yaw = s.ry + PI + rr(-0.25, 0.25);
            const [dx, dz] = E.rot2(0, 0.62, yaw);
            const front = ground(x + dx, z + dz),
              back = ground(x - dx, z - dz);
            const horse = E.horse(ctx.root, x, (front + back) / 2 - 0.02, z, yaw, {
              saddle: R() < 0.6,
              graze: R() < 0.3,
            });
            horse.rotation.set(Math.atan2(back - front, 1.24), yaw, 0, 'YXZ');
          }
          const [hx, hz] = E.rot2(-s.o.w * 0.3 + 0.8, row - 1.2, s.ry);
          const g = E.grp(ctx.root, s.x + hx, ground(s.x + hx, s.z + hz), s.z + hz, s.ry);
          [-1.6, 1.6].forEach((v) => E.add(g, E.bx(0.16, 1.3, 0.16, 'plank:#3a2a1e'), v, 0.45, 0));
          E.add(g, E.bx(3.5, 0.12, 0.12, 'plank:#3a2a1e'), 0, 1.05, 0);
        });
    },
    /** A marked spot on the plan (not a building). */
    mark: (n: string, x: number, z: number, note: string, r = 6) =>
      ctx.places.push({ n, x, z, note, r, beds: null, mark: true } as Place),
    front: (s, dist) => {
      const [ox, oz] = E.rot2(0, s.o.d / 2 + dist, s.ry);
      return [s.x + ox, s.z + oz];
    },
  };
  return k;
}

/* Hollow Pine */
const hollow: TownDef = {
  name: 'Hollow Pine',
  seed: 33,
  look: 'Square logs with crossed corners, painted clapboard on the bigger houses, snow on every roof, smoke from every chimney, warm lamps behind frosted glass, dark pines and a cold green river.',
  weird:
    'Up in the trees across the river stands a ring of stakes with antlers. In the middle is a tall pale figure made of bones. Nobody admits to building it. The snow around it is never marked.',
  elev: 'The river falls gently from north to south in a cut channel. The main street runs along a flat bench above the west bank, with a building row on each side and 12 m of clear street between the porches. Every building stands on its own levelled pad. Cabins higher up the slope have stone bases on the downhill side. The covered bridge is level from bank to bank.',
  ext: { x0: -95, z0: -82, size: 172 },
  sun: 120,
  mapWater: '#2a4e60',
  interiors,
  moods: {
    a: {
      n: 'Frost morning',
      top: '#5a86c0',
      hor: '#f4d6c4',
      low: '#8a90a0',
      fog: '#d4dceb',
      fn: 40,
      ff: 300,
      sun: '#ffd8b0',
      si: 1.05,
      sd: [0.85, 0.32, -0.3],
      hs: '#a8c0e8',
      hg: '#7a7a88',
      hi: 0.62,
      pl: 0.4,
      win: '#b8b8b8',
      disk: '#fff4d8',
      stars: 0,
      rn: '#7a8ca8',
      rf: '#aebdd4',
      cl: '#ffffff',
      lift: [0, 0.01, 0.03],
      sat: 0.92,
      lv: 8,
      dz: 0.5,
      water: '#2a4a52',
    },
    b: {
      n: 'Snowy evening',
      top: '#0e1430',
      hor: '#5a4468',
      low: '#2a2a3a',
      fog: '#34304a',
      fn: 18,
      ff: 205,
      sun: '#ffb890',
      si: 0.32,
      sd: [-0.85, 0.16, 0.3],
      hs: '#5a5a8a',
      hg: '#3a3848',
      hi: 0.6,
      pl: 1.3,
      win: '#ffffff',
      disk: '#ffc8a0',
      stars: 1,
      rn: '#141a2e',
      rf: '#262a44',
      cl: '#4a3a58',
      lift: [0.01, 0, 0.02],
      sat: 1,
      lv: 8,
      dz: 0.55,
      water: '#101a2a',
    },
  },
  build(ctx) {
    const k = kit(ctx),
      WI = interiors.buildings;
    const rx = (z) => 12 * Math.sin(z * 0.025) + 8,
      fl0 = (z) => 2 - z * 0.035,
      ws = (z) => fl0(z) - 1.3,
      sx = (z) => rx(z) - 32,
      tg = (z) => 0.3 * Math.cos(z * 0.025);
    const H0 = (x, z) => {
      const d = x - rx(z),
        f = fl0(z);
      let h;
      const ad = Math.abs(d);
      if (ad < 5) h = ws(z) - 1.2 + (ad / 5) ** 2 * 0.6;
      else if (ad < 9) h = lerp(ws(z) - 0.6, f, sm((ad - 5) / 4));
      else if (d < 0) {
        const e = -d - 9;
        h = f + e * 0.07 + Math.max(0, e - 52) * 0.75 + nz(x, z) * 0.5 * sm(clamp(e / 20, 0, 1));
      } else {
        const e = d - 9;
        h = f + e * 0.22 + Math.max(0, e - 30) * 0.55 + nz(x, z) * 0.8;
      }
      return h;
    };
    const lot = (side, z, d) => {
      const t = tg(z),
        nl = Math.hypot(1, t),
        nx = 1 / nl,
        nzz = -t / nl,
        off = 8.5 + d / 2;
      const x = sx(z) + side * off * nx,
        zz = z + side * off * nzz;
      return {
        x,
        z: zz,
        ry: side < 0 ? Math.atan2(nx, nzz) : Math.atan2(-nx, -nzz),
        fx: sx(z) + side * 8.5 * nx,
        fz: z + side * 8.5 * nzz,
      };
    };
    const SNOW = {
      snow: true,
      base: 'rubble:#7a7268',
      gh: 0.5,
      trim: 'plank:#3a2a1e',
      roofM: 'shingle:#4a3a30',
      curt: 'flat:#8a3a30',
      back: true,
    };
    const B = (n, beds, who, side, z, o, extra = {}) => {
      const L = lot(side, z, o.d);
      const gy = Math.round(H0(L.fx, L.fz) * 2) / 2;
      return k.S(
        n,
        beds,
        who,
        L.x,
        L.z,
        L.ry,
        Object.assign({}, SNOW, o, { inside: WI[n] }),
        Object.assign({ gy, f: side > 0 ? 2 : 4 }, extra),
      );
    };
    const LOG = { wall: 'log:#6b4a2e', logs: true, inner: 'log:#8a6a48' };
    /* west row: uphill side, faces east */
    B(
      'Hollow Pine lodge',
      6,
      'Keeper Ma Lindqvist and five beds for miners and travellers.',
      -1,
      -50,
      {
        w: 12,
        d: 13,
        h: 3.2,
        fl: 2,
        wall: 'clap:#7a5a42',
        inner: 'clap:#c8b490',
        pitch: 0.8,
        porch: { d: 2.6, two: true },
        chim: 'L',
        sign: 'HOLLOW PINE LODGE',
        lit: 0.8,
        shut: 'plank:#5a3a2a',
      },
      { lamp: [0, 1.6, 2.93, 0xffb050, 1.5, 11], lampModel: 'pine-knot-lamp' },
    );
    B(
      'Store and post office',
      3,
      'The Haugens and the grandmother live upstairs.',
      -1,
      -34.5,
      {
        w: 9,
        d: 11,
        h: 3.2,
        fl: 2,
        wall: 'bat:#6a5040',
        inner: 'clap:#c8b898',
        ff: 1.6,
        sign: 'STORE & MAIL',
        porch: { d: 2.4, rail: true },
        chim: 'R',
        lit: 0.7,
        shut: 'plank:#3a5a48',
      },
      { lamp: [1.05, 0.1, 2.6, 0xffb050, 1.1, 9], lampModel: 'pine-knot-lamp' },
    );
    B(
      'Sheriff and jail',
      2,
      'Sheriff Bergman and his deputy. Two cells at the back.',
      -1,
      -21,
      {
        w: 8,
        d: 10,
        h: 3.2,
        wall: 'rubble:#8a8478',
        inner: 'plank:#9a8a6a',
        pitch: 0.6,
        sign: 'SHERIFF',
        porch: { d: 2.2, rail: true },
        chim: 'B',
        lit: 0.7,
        shut: 'plank:#4a3a2a',
      },
      { lamp: [-1.05, 0.12, 2.6, 0xffa848, 1.1, 8], lampModel: 'pine-knot-lamp' },
    );
    B(
      'Doctor and barber',
      2,
      'Doc Ames and his wife. The barber chair is in the front room.',
      -1,
      -9.5,
      {
        w: 7,
        d: 9,
        h: 3,
        wall: 'clap:#7a8a98',
        inner: 'clap:#d8ccb0',
        trim: 'plank:#e0d8c8',
        sign: 'DOCTOR & BARBER',
        door: -1.4,
        porch: { d: 2, rail: true },
        chim: 'B',
        lit: 0.6,
      },
    );
    const sch = B('Schoolhouse', 1, 'Miss Holm, the teacher, lives in the back room.', -1, 3, {
      w: 8,
      d: 12,
      h: 3.6,
      wall: 'clap:#9a3a2a',
      inner: 'clap:#d8ccb0',
      trim: 'plank:#e8e0d0',
      pitch: 0.9,
      porch: { d: 1.8 },
      chim: 'B',
      lit: 0.7,
      sw: 3,
      ww: 0.9,
      wh: 1.8,
    });
    B('Livery stable', 1, 'Old Lars, the hostler, sleeps in the back.', -1, 18, {
      w: 12,
      d: 14,
      h: 4.2,
      wall: 'bat:#6a4a34',
      inner: 'plank:#8a6a48',
      pitch: 0.75,
      door: 0,
      dw: 3.6,
      dh: 3.4,
      doorM: 'black',
      wf: 2,
      lit: 0.3,
      sign: 'LIVERY',
      chim: 'B',
    });
    /* east row: river side, faces west */
    B(
      'Pine Knot saloon',
      3,
      'Big Nils the owner, his barman and the cook live upstairs.',
      1,
      -50.5,
      {
        assetId: 'pine-knot',
        w: 11,
        d: 12,
        h: 3.4,
        fl: 2,
        wall: 'clap:#5a3a2e',
        inner: 'bat:#6a2a24',
        ff: 2.2,
        sign: 'PINE KNOT SALOON',
        porch: { d: 2.6, two: true },
        chim: 'R',
        lit: 0.9,
        shut: null,
      },
      {
        lamp: [0, 1.6, 3.13, 0xffa040, 1.8, 13],
        lampId: porch.id,
        lampModel: 'pine-knot-lamp',
      },
    );
    B(
      'Assay and mine office',
      1,
      'Mr. Dahl, the assayer, sleeps behind the office.',
      1,
      -36.5,
      Object.assign(
        {
          w: 7,
          d: 8,
          h: 3,
          sign: 'ASSAY OFFICE',
          porch: { d: 1.8, rail: true },
          chim: 'B',
          lit: 0.6,
        },
        LOG,
      ),
    );
    B(
      'Smithy',
      2,
      'The smith and his son sleep in the loft above the forge.',
      1,
      -24,
      Object.assign(
        {
          w: 8,
          d: 10,
          h: 3,
          fl: 2,
          door: 0,
          dw: 2.6,
          dh: 2.6,
          doorM: 'black',
          chim: 'R',
          lit: 0.4,
          wf: 1,
          sign: 'SMITH',
        },
        LOG,
      ),
      { lamp: [0, -0.8, 1.4, 0xff6a20, 2, 8] },
    );
    B(
      'Bunkhouse',
      5,
      'Five sawmill hands in bunks.',
      1,
      -11.5,
      Object.assign(
        { w: 7, d: 12, h: 2.9, porch: { d: 2, rail: true }, chim: 'B', lit: 0.7, sign: 'BUNKS' },
        LOG,
      ),
    );
    B(
      'Sawmill',
      0,
      'Water-powered saw. The wheel turns in the river.',
      1,
      1,
      {
        w: 8,
        d: 12,
        h: 4,
        wall: 'bat:#7a6048',
        inner: 'plank:#8a6a48',
        pitch: 0.55,
        door: 0,
        dw: 3.4,
        dh: 3.4,
        doorM: 'black',
        lit: 0,
        wf: 0,
        sign: 'SAWMILL',
        back: false,
      },
      { f: 1.5 },
    );
    B(
      'Widow Carr\u2019s cabin',
      3,
      'Widow Carr, her grown son and his new wife.',
      1,
      22,
      Object.assign(
        {
          w: 6,
          d: 7,
          h: 2.9,
          porch: { d: 1.8, rail: true },
          chim: 'B',
          lit: 0.7,
          shut: 'plank:#5a3a2a',
          pitch: 0.8,
        },
        LOG,
        { wall: 'log:#7a5838' },
      ),
    );
    /* slope cabins and the chapel */
    const cab = (n, b, w, x, z, ry, o) =>
      k.S(
        n,
        b,
        w,
        x,
        z,
        ry,
        Object.assign(
          {},
          SNOW,
          LOG,
          {
            w: 7,
            d: 8,
            h: 2.9,
            pitch: 0.8,
            chim: 'B',
            porch: { d: 1.8, rail: true },
            lit: 0.7,
            bh: 0.6,
            gh: 0.6,
            shut: 'plank:#5a3a2a',
            inside: WI[n],
          },
          o,
        ),
        { gy: Math.round(H0(x, z) * 2) / 2 },
      );
    cab(
      'Cabin of the Olsens',
      4,
      'Olsen, his wife and two daughters.',
      sx(-22) - 34,
      -22,
      PI / 2 + 0.08,
      {},
    );
    cab(
      'Cabin of Swede Pete',
      2,
      'Pete and his brother, both miners.',
      sx(-48) - 44,
      -48,
      PI / 2 + 0.15,
      { w: 5.5, d: 6.5 },
    );
    const ch = { x: rx(13) + 30, z: 21 };
    k.S(
      'Chapel',
      2,
      'Pastor Nygaard and the old sexton live in the back rooms.',
      ch.x,
      ch.z,
      -PI / 2 - 0.25,
      Object.assign({}, SNOW, {
        w: 7,
        d: 12,
        h: 3.8,
        wall: 'clap:#c8c0b0',
        inner: 'clap:#e0d8c8',
        roofM: 'shingle:#4a4a50',
        pitch: 1.1,
        lit: 0.8,
        wf: 1,
        ww: 0.8,
        wh: 2,
        gh: 0.6,
        inside: WI['Chapel'],
      }),
      {
        gy: Math.round(H0(ch.x, ch.z) * 2) / 2,
        lamp: [0, 0.12, 2.73, 0xffc070, 0.9, 7],
        lampModel: 'pine-knot-lamp',
      },
    );
    ctx.pads = k.pads(1);
    // Grade the snow and track together, extending past the rails for the 2 m terrain grid.
    const mx = sx(-56) - 52,
      mz = -58,
      mineYaw = PI / 2 + 0.3;
    const [dx, dz] = E.rot2(0, 1, mineYaw);
    const my = H0(mx, mz);
    const grade = (my - H0(mx + dx * 11, mz + dz * 11)) / 11;
    ctx.pads.push({
      x: mx + dx * 5,
      z: mz + dz * 5,
      ry: mineYaw,
      w: 6,
      d: 18,
      y0: my + 4 * grade,
      y1: my - 14 * grade,
    });
    const SP = E.path([
      [sx(-68), -68],
      [sx(-50), -50],
      [sx(-30), -30],
      [sx(-10), -10],
      [sx(10), 10],
      [sx(30), 30],
    ]);
    E.line(ctx.root, SP.pts, 7, '#b8aca0');
    E.line(
      ctx.root,
      [
        [sx(13), 13],
        [rx(13) - 11, 13],
      ],
      4,
      '#b8aca0',
    );
    E.line(
      ctx.root,
      [
        [rx(13) - 11, 13],
        [rx(13) + 11, 13],
      ],
      4.6,
      '#9a3a2a',
    );
    E.line(
      ctx.root,
      [
        [rx(13) + 11, 13],
        [ch.x - 6, ch.z - 1],
      ],
      3,
      '#b8aca0',
    );
    E.line(
      ctx.root,
      [
        [sx(-48) - 6, -48],
        [sx(-48) - 40, -48],
      ],
      2.5,
      '#b8aca0',
    );
    ctx.H = (x, z) => {
      let h = H0(x, z);
      const s = E.near(SP, x, z);
      if (s.d < 8) {
        const t = sm(clamp((s.d - 5) / 3, 0, 1));
        h = lerp(H0(s.x, s.z), h, t);
      }
      return E.pads(x, z, h, ctx.pads ?? []);
    };
    ctx.W = (x, z) => ws(z);
    const H = ctx.H;
    E.terrain(ctx.root, {
      size: 440,
      seg: 440 / groundStep,
      H,
      cast: true,
      C: (x, y, z, ny) => {
        let c =
          ny < 0.7
            ? mix(hc('#6a6a70'), hc('#8a8a92'), 0.5 + nz(x * 2, z * 2) * 0.4)
            : ny < 0.86
              ? mix(hc('#b8c2d0'), hc('#7a7a80'), (0.86 - ny) / 0.16)
              : mix(hc('#eef2fa'), hc('#d8e2f0'), 0.5 + nz(x * 3, z * 3) * 0.5);
        const s = E.near(SP, x, z);
        if (s.d < 4.5 && ny > 0.9) c = mix(hc('#a89c90'), c, sm(s.d / 4.5));
        const d = Math.abs(x - rx(z));
        if (d < 6) c = mix(hc('#5a5a60'), c, sm(clamp((d - 4) / 2, 0, 1)));
        return K(c, 1.05);
      },
    });
    {
      const pos: number[] = [],
        uv: number[] = [];
      for (let z = -220; z < 220; z += 4) {
        const a = [
          [rx(z) - 5.5, ws(z), z],
          [rx(z) + 5.5, ws(z), z],
          [rx(z + 4) + 5.5, ws(z + 4), z + 4],
          [rx(z + 4) - 5.5, ws(z + 4), z + 4],
        ];
        [0, 2, 1, 0, 3, 2].forEach((i) => {
          pos.push(...a[i]);
          uv.push((a[i][0] - rx(z)) / 4, a[i][2] / 4);
        });
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      const wt = E.tex('water', '#ffffff').clone();
      wt.needsUpdate = true;
      const wm = new T.MeshPhongMaterial({
        map: wt,
        color: '#2a4a52',
        transparent: true,
        opacity: 0.88,
        specular: 0x8aa0b0,
        shininess: 40,
        side: T.DoubleSide,
      });
      const m = new T.Mesh(g, wm);
      m.userData.keep = 1;
      ctx.root.add(m);
      ctx.water = wm;
      ctx.anim.push((t) => wt.offset.set(0, -t * 0.12));
    }
    k.build();
    /* The imported school already includes its cupola. */
    if (!sch.g!.userData.fixtures) {
      const s = sch,
        G = s.g!.userData.L.roof,
        top = (s.o.h ?? E.HOUSE_DEFAULTS.h) + (s.o.w / 2) * (s.o.pitch ?? E.HOUSE_DEFAULTS.pitch);
      const c = E.grp(G, 0, top - 0.2, s.o.d / 2 - 1.4);
      E.add(c, E.bx(1.4, 1.2, 1.4, 'clap:#e8e0d0'), 0, 0.6, 0);
      E.add(c, E.pl(0.8, 0.7, 'black'), 0, 0.7, 0.71);
      E.add(c, E.cyl(0.2, 0.35, 0.4, 8, 'col:#8a6a2a'), 0, 0.75, 0);
      const r = E.mesh(new T.ConeGeometry(1.25, 1.1, 4), 'snowroof:#5a4a40');
      r.rotation.y = PI / 4;
      E.add(c, r, 0, 1.75, 0, 0, PI / 4, 0);
    }
    /* water wheel, shaft and flume */
    {
      const z = 1,
        wx = rx(z) - 5;
      E.wheel(ctx.root, wx, ws(z) + 2.4, z, PI / 2, 3, ctx.anim);
      E.add(ctx.root, E.bx(7, 0.4, 0.4, 'plank:#4a3828'), wx - 3.6, ws(z) + 2.4, z);
      E.add(ctx.root, E.bx(1, 0.7, 10, 'plank:#4a3828'), wx, ws(z) + 5.8, z - 6.5, -0.08, 0, 0);
      [-10, -6].forEach((zz) =>
        E.add(ctx.root, E.bx(0.3, 6, 0.3, 'plank:#4a3828'), wx - 0.6, ws(zz) + 2.8, zz),
      );
    }
    /* covered bridge */
    {
      const bz = 13,
        y = fl0(bz) + 0.55,
        x0 = rx(bz) - 11,
        x1 = rx(bz) + 11,
        L = x1 - x0,
        g = E.grp(ctx.root, (x0 + x1) / 2, y, bz, PI / 2);
      E.add(g, E.bx(4.6, 0.3, L + 1, 'plank:#5a4430'), 0, 0, 0);
      [-1, 1].forEach((v) => {
        E.add(g, E.bx(0.25, 3.2, L - 1, 'bat:#7a2a22'), v * 2.2, 1.75, 0);
        for (let z = -L / 2 + 1; z < L / 2 - 1; z += 3)
          E.add(g, E.pl(1, 0.6, 'black'), v * 2.34, 2.2, z + 1.5, 0, (v * PI) / 2, 0);
      });
      const rs = Math.atan(1.6 / 2.4);
      [-1, 1].forEach((v) => {
        E.add(
          g,
          E.bx(3.2, 0.2, L + 0.6, 'snowroof:#5a4a40', true),
          v * 1.2,
          3.95,
          0,
          0,
          0,
          -v * rs,
        );
      });
      E.add(
        g,
        E.prism(
          [
            [-2.35, 0],
            [2.35, 0],
            [0, 1.6],
          ],
          0.3,
          'bat:#7a2a22',
        ),
        0,
        3.35,
        L / 2 - 0.6,
      );
      E.add(
        g,
        E.prism(
          [
            [-2.35, 0],
            [2.35, 0],
            [0, 1.6],
          ],
          0.3,
          'bat:#7a2a22',
        ),
        0,
        3.35,
        -L / 2 + 0.6,
      );
      fixedLantern(g, 0, 3.35 - 0.17, L / 2 - 0.6);
      const bxm = (x0 + x1) / 2,
        c = Math.cos(PI / 2),
        sn = Math.sin(PI / 2);
      (ctx.wsurf || (ctx.wsurf = [])).push({
        x: bxm,
        z: bz,
        c,
        s: sn,
        w: 4.6,
        d: L + 1,
        y: y + 0.15,
      });
      [-2.05, 2.05].forEach((v) => {
        const [ax, az] = E.rot2(v, -L / 2 + 0.6, PI / 2),
          [ex, ez] = E.rot2(v, L / 2 - 0.6, PI / 2);
        (ctx.wcol || (ctx.wcol = [])).push([bxm + ax, bz + az, bxm + ex, bz + ez, y - 1, y + 4]);
      });
      [x0, x1].forEach((x) => {
        const bottom = H(x, bz) - 1.4,
          top = y - 0.15;
        E.add(ctx.root, E.bx(3, top - bottom, 6, 'rubble:#7a7268'), x, (top + bottom) / 2, bz);
      });
    }
    /* mine adit on the west slope */
    {
      const g = E.grp(ctx.root, mx, my, mz, mineYaw);
      E.add(g, E.bx(14, 10, 8, 'rubble:#6a6a70'), 0, 3, -5);
      [-1.6, 1.6].forEach((v) => E.add(g, E.bx(0.5, 3.6, 0.5, 'plank:#4a3828'), v, 1.8, -0.8));
      E.add(g, E.bx(4.4, 0.6, 0.6, 'plank:#4a3828'), 0, 3.7, -0.8);
      E.add(g, E.pl(2.8, 3.2, 'hole:#3a2010'), 0, 1.6, -0.98);
      const track = E.grp(g);
      track.rotation.x = Math.atan(grade);
      const run = Math.hypot(1, grade);
      [-0.5, 0.5].forEach((v) =>
        E.add(track, E.bx(0.1, 0.1, 12 * run, 'col:#3a3a3e'), v, 0.05, 5 * run),
      );
      E.add(track, E.bx(1, 0.7, 1.4, 'plank:#6a4a30'), 0, 0.45, 3 * run);
      fixedLantern(g, 1.6, 2.6, -0.55 + 0.12);
      k.mark('Mine', mx, mz, 'The silver diggings above town.', 6);
    }
    /* antler circle */
    {
      const cx = rx(-48) + 40,
        cz = -48,
        cy = H(cx, cz);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * PI * 2,
          x = cx + Math.cos(a) * 6,
          z = cz + Math.sin(a) * 6,
          y = H(x, z),
          g = E.grp(ctx.root, x, y, z, -a);
        E.add(g, E.cyl(0.1, 0.14, 2.6, 5, 'bark:#5a5048'), 0, 1.3, 0);
        [-1, 1].forEach((v) => {
          E.add(g, E.cyl(0.04, 0.06, 1.1, 4, 'flat:#e8e0d0'), v * 0.35, 2.9, 0, 0, 0, -v * 0.6);
          E.add(g, E.cyl(0.03, 0.05, 0.6, 4, 'flat:#e8e0d0'), v * 0.55, 3.2, 0, 0, 0, v * 0.4);
        });
      }
      k.lamp(cx, cy + 3, cz + 1, 0xbfd8ff, 1.1, 16, 'p');
      const f = E.grp(ctx.root, cx, cy, cz, 0.6);
      E.add(f, E.bx(0.5, 4.2, 0.3, 'flat:#d8d4c8'), 0, 2.1, 0);
      E.add(f, E.bx(1.8, 0.3, 0.25, 'flat:#d8d4c8'), 0, 3.6, 0);
      [-1, 1].forEach((v) => {
        E.add(f, E.bx(0.18, 2.4, 0.18, 'flat:#d8d4c8'), v * 0.9, 2.5, 0, 0, 0, v * 0.1);
      });
      E.add(f, E.bx(0.7, 0.8, 0.6, 'flat:#e8e4d8'), 0, 4.6, 0);
      [-1, 1].forEach((v) => {
        E.add(f, E.cyl(0.05, 0.08, 2, 4, 'flat:#e8e0d0'), v * 0.6, 5.6, 0, 0, 0, -v * 0.7);
        E.add(f, E.cyl(0.04, 0.06, 1, 4, 'flat:#e8e0d0'), v * 1.2, 6, 0, 0, 0, v * 0.3);
      });
      E.add(f, E.bx(0.08, 1.4, 0.02, 'col:#a01a10'), 0.15, 3.2, 0.17);
      k.mark('Antler circle', cx, cz, 'The weird part. A bone figure in a ring of antlers.', 8);
    }
    /* graveyard at the chapel */
    {
      const c = k.spec.find((s) => s.n === 'Chapel')!;
      for (let i = 0; i < 10; i++) {
        const [ox, oz] = E.rot2(-6 + (i % 5) * 2.6, -c.o.d / 2 - 3 - Math.floor(i / 5) * 3, c.ry);
        E.grave(ctx.root, H, c.x + ox, c.z + oz, { ry: c.ry, stone: i % 3 === 0 });
      }
      const [a1, a2] = E.rot2(-8, -c.o.d / 2 - 1, c.ry),
        [b1, b2] = E.rot2(6, -c.o.d / 2 - 1, c.ry),
        [c1, c2] = E.rot2(6, -c.o.d / 2 - 10, c.ry),
        [d1, d2] = E.rot2(-8, -c.o.d / 2 - 10, c.ry);
      E.fence(
        ctx.root,
        H,
        [
          [c.x + a1, c.z + a2],
          [c.x + d1, c.z + d2],
          [c.x + c1, c.z + c2],
          [c.x + b1, c.z + b2],
        ],
        { h: 1, picket: true, m: 'plank:#d8d0c0' },
      );
    }
    const ground = k.ground;
    /* street dressing: lamp posts, snowbanks, troughs, outhouses, woodpiles */
    for (let z = -60; z <= 26; z += 13)
      [-1, 1].forEach((v) => {
        const x = sx(z) + v * 6.2,
          y = H(x, z);
        if (Math.abs(z - 13) < 3) return;
        E.add(ctx.root, E.bx(0.18, 3.65, 0.18, 'plank:#3a2a1e'), x, y + 1.575, z);
        E.add(ctx.root, E.bx(0.7, 0.1, 0.1, 'plank:#3a2a1e'), x - v * 0.3, y + 3.3, z);
        fixedLantern(ctx.root, x - v * 0.53, y + 3.25 - 0.17, z, (-v * PI) / 2);
      });
    const SB: E.TreeSpot[] = [];
    for (let z = -64; z <= 28; z += 2.2)
      [-1, 1].forEach((v) => {
        if (R() < 0.55)
          SB.push({
            x: sx(z) + v * rr(5.4, 6.4),
            z: z + rr(-0.6, 0.6),
            s: rr(0.5, 0.9),
            sy: 0.35,
          });
      });
    E.trees(ctx.root, 'shrub', SB, ground, { c: { leaf: '#eef2fa' }, sink: 0.1 });
    k.spec
      .filter((s) => s.beds && s.o.d < 13)
      .forEach((s, i) => {
        const [ox, oz] = E.rot2(-s.o.w / 2 - 1.3, -s.o.d / 4, s.ry);
        const x = s.x + ox,
          z = s.z + oz,
          [dx, dz] = E.rot2(0.65, 0, s.ry);
        // Follow the slope along the logs and seat the bottom row in the snow.
        const tilt = Math.atan2(H(x + dx, z + dz) - H(x - dx, z - dz), 1.3);
        E.add(ctx.root, E.model('pine-knot-woodpile'), x, H(x, z) - 0.05, z, 0, s.ry, tilt);
        if (i % 2 === 0) {
          // Keep the footprint on the level pad, inside the steep rear falloff.
          const uphill = s.n === 'Cabin of Swede Pete';
          const [px, pz] = E.rot2(s.o.w / 2 - 1, -s.o.d / 2 - (uphill ? 1 : 1.15), s.ry);
          const cx = s.x + px,
            cz = s.z + pz;
          E.add(
            ctx.root,
            E.model('outhouse'),
            cx,
            ground(cx, cz) - 0.06,
            cz,
            0,
            s.ry + (uphill ? PI / 2 : PI),
          );
        }
      });
    {
      const lv = k.spec.find((s) => s.n === 'Livery stable')!;
      const [ox, oz] = E.rot2(0, -lv.o.d / 2 - 1, lv.ry),
        [ax, az] = E.rot2(-6, 0, lv.ry),
        [bx2, bz] = E.rot2(6, 0, lv.ry),
        [cx2, cz2] = E.rot2(0, -14, lv.ry);
      const p0 = [lv.x + ox + ax, lv.z + oz + az],
        p1 = [lv.x + ox + bx2, lv.z + oz + bz];
      E.fence(ctx.root, ground, [p0, [p0[0] + cx2, p0[1] + cz2], [p1[0] + cx2, p1[1] + cz2], p1], {
        h: 1.4,
        m: 'bark:#5a4a3a',
      });
      const [tx, tz] = E.rot2(4, lv.o.d / 2 + 3, lv.ry);
      const tg2 = E.grp(ctx.root, lv.x + tx, ground(lv.x + tx, lv.z + tz) - 0.08, lv.z + tz, lv.ry);
      E.add(tg2, E.bx(2.4, 0.6, 0.7, 'plank:#5a4430'), 0, 0.3, 0);
      E.add(tg2, E.bx(2.2, 0.04, 0.5, 'col:#d8e4ee'), 0, 0.59, 0);
      const [sx2, sz2] = E.rot2(-6.8, lv.o.d / 2 + 1.8, lv.ry),
        sl = E.grp(
          ctx.root,
          lv.x + sx2,
          ground(lv.x + sx2, lv.z + sz2) - 0.09,
          lv.z + sz2,
          lv.ry + PI / 2,
        );
      E.add(sl, E.bx(1.4, 0.5, 2.6, 'plank:#7a2a22'), 0, 0.7, 0);
      E.add(sl, E.bx(1.4, 0.6, 0.1, 'plank:#7a2a22'), 0, 1.1, -1.25);
      [-0.65, 0.65].forEach((v) => {
        E.add(sl, E.bx(0.08, 0.08, 3.2, 'col:#3a3a3e'), v, 0.1, 0.1);
        for (const end of [-1, 1])
          E.add(sl, E.bx(0.08, 0.5, 0.08, 'col:#3a3a3e'), v, 0.29, end * 1.32, -end * 0.6, 0, 0);
      });
    }
    k.folk(12, { look: {} });
    k.horses(['saloon', 'Livery'], 2);
    /* trees */
    const busy = (x, z, r) =>
      ctx.places.some(
        (s) => Math.hypot(s.x - x, s.z - z) < r + (s.o ? Math.max(s.o.w, s.o.d) * 0.8 : 6),
      ) ||
      E.near(SP, x, z).d < 8 ||
      Math.abs(x - rx(z)) < 10;
    const pines = E.scatter(
      380,
      -210,
      210,
      -210,
      210,
      (x, z) =>
        !busy(x, z, 3) &&
        !(Math.abs(z - 13) < 6 && Math.abs(x - rx(13)) < 40) &&
        Math.hypot(x - (rx(-48) + 40), z + 48) > 9 &&
        !(
          x < sx(z) + 2 &&
          x > sx(z) - 50 &&
          z > -64 &&
          z < 30 &&
          Math.abs(x - (sx(z) - 34)) > 12 &&
          x > sx(z) - 30
        ),
      0.8,
      1.6,
      12,
    );
    E.trees(ctx.root, 'pine', pines, H);
    // Move obstacles after scattering so later scenery keeps the same random sequence.
    const clearApproach = <T extends { x: number; z: number }>(spots: T[]) => {
      for (const spot of spots) {
        if (spot.x > sx(13) && spot.x < rx(13) && Math.abs(spot.z - 13) < 3.5)
          spot.z = spot.z < 13 ? 8.5 : 17.5;
      }
      return spots;
    };
    E.trees(
      ctx.root,
      'stump',
      clearApproach(E.scatter(30, -90, 0, -70, 40, (x, z) => !busy(x, z, 2), 0.8, 1.2)),
      H,
      { sink: 0.1 },
    );
    E.trees(
      ctx.root,
      'rock',
      clearApproach(E.scatter(50, -120, 120, -120, 120, (x, z) => !busy(x, z, 2), 0.5, 2)),
      H,
      { c: { leaf: '#7a7a80' }, sink: 0.6 },
    );
    ctx.rn = E.range(ctx.root, {
      c: '#7a8ca8',
      n: 18,
      r: 250,
      rv: 40,
      h0: 60,
      h1: 110,
    });
    ctx.rf = E.range(ctx.root, {
      c: '#aebdd4',
      n: 16,
      r: 340,
      rv: 50,
      h0: 90,
      h1: 150,
      a0: 0.2,
    });
    ctx.cl = E.clouds(ctx.root, 8, { y0: 150, y1: 210 });
    ctx.spawn = { x: sx(-64), z: -64, yaw: PI };
    ctx.shots = [
      {
        n: 'Main street, first light',
        t: 'Two rows of houses, 12 m of clear street between the porches, snow banks, lamp posts and smoke from every chimney.',
        p: [sx(27), 1.8, 27],
        g: [sx(-40), 4, -40],
        m: 'a',
      },
      {
        n: 'Saloon and sheriff at dusk',
        t: 'The Pine Knot faces the sheriff across the street. The lodge glows at the head of the street.',
        p: [sx(-14) + 1, 1.7, -14],
        g: [sx(-44), 3.5, -46],
        m: 'b',
      },
      {
        n: 'Inside the Pine Knot',
        t: 'Cutaway of the saloon: bar and bottles, round tables, the piano and the card table by the stove.',
        ins: { n: 'Pine Knot saloon', mode: 'cut', fl: 0 },
        m: 'b',
      },
      {
        n: 'The lodge dining hall',
        t: 'Eye level in the lodge: long table, antlers, the big stove and the stairs to the guest rooms.',
        ins: { n: 'Hollow Pine lodge', mode: 'eye', fl: 0 },
        m: 'b',
      },
      {
        n: 'Sheriff\u2019s office and cells',
        t: 'Cutaway of the jail: the desk and rifle rack in front, two barred cells and the quarters behind.',
        ins: { n: 'Sheriff and jail', mode: 'cut', fl: 0 },
        m: 'a',
      },
      {
        n: 'The covered bridge',
        t: 'A red covered bridge, level from bank to bank on stone abutments. The chapel waits on the far side.',
        p: [rx(27) - 6, 2, 27],
        g: [rx(13), 3, 13],
        m: 'a',
      },
      {
        n: 'Sawmill and wheel',
        t: 'The wheel turns in the river and drives the saw through a shaft. Ice on the flume.',
        p: [rx(10) - 2, 2.2, 10],
        g: [rx(1) - 8, 3, 1],
        m: 'a',
      },
      {
        n: 'The antler circle',
        t: 'A ring of antler stakes in the pines above the river. The bone figure stands in the middle.',
        p: [rx(-48) + 33, 1.7, -40],
        g: [rx(-48) + 40, 3.5, -48],
        m: 'b',
      },
      {
        n: 'Over the valley',
        t: 'River, bench, both rows of the street, the bridge and the cabins on their own pads up the slope.',
        p: [60, 48, 62],
        g: [-14, 4, -12],
        m: 'a',
      },
    ];
    if (import.meta.env.MODE === 'world') {
      const saloon = ctx.places.find((place) => place.lampId === porch.id)!.g!;
      ctx.shots.push({
        n: 'Pine Knot porch lamp',
        t: 'Looking up from the saloon steps.',
        p: saloon.localToWorld(new T.Vector3(-0.78, 1.72, 9.13)).toArray(),
        g: saloon.localToWorld(new T.Vector3(0, 2.61, 8)).toArray(),
        abs: true,
        m: 'b',
      });
    }
  },
};

export default hollow;
