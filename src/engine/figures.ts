import * as T from 'three';
import { add as ad, bx, cyl as cy, grp, mesh as ms } from './geometry';
import { material } from './materials';
import { model } from './model';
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
  saddle?: boolean;
  /** Doze with the head low and one hind leg resting. */
  low?: boolean;
  /** White stripe down the face. */
  blaze?: boolean;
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

/** Hair of 32 x 32 px over 2 m. It has its own noise, so the seeded textures stay the same. */
let hair: T.DataTexture | undefined;
const hairMap = () => {
  if (hair) return hair;
  const size = 32,
    data = new Uint8Array(size * size * 4);
  const noise = (x: number, y: number) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      // Short strokes down the coat with a few darker flecks.
      const stroke = noise(x, (y + (x % 2)) >> 1);
      const shade = stroke < 0.12 ? 170 : 205 + 50 * stroke;
      data.set([shade, shade, shade, 255], (y * size + x) * 4);
    }
  hair = new T.DataTexture(data, size, size, T.RGBAFormat);
  hair.wrapS = hair.wrapT = T.RepeatWrapping;
  return hair;
};
const coats: Record<string, T.Material> = {};
/** The hair texture averages 0.9, so lift the tint to keep the given colour. */
const hide = (c: string) =>
  (coats[c] ??= new T.MeshPhongMaterial({
    color: new T.Color(c).multiplyScalar(1.1),
    map: hairMap(),
    flatShading: true,
    specular: 0,
    shininess: 0,
  }));

/* Colours in the Blender source that change with the horse. */
const COAT = 'flat:#8a5a36',
  MARK = 'flat:#d8d0c4',
  POINTS = 'flat:#1e1610';

/** A bridled horse from `horse.glb`. Draws one random number when `c` is not set. */
export const horse = (
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  ry: number,
  o: HorseOpts = {},
) => {
  const c =
    o.c || ['#5a3a24', '#3a2a1e', '#8a6a4a', '#2a2420', '#c8b8a0', '#6a4a34'][Math.floor(R() * 6)];
  const g = model('horse');
  g.name = 'horse';
  const unused = o.low
    ? ['Head_up', 'Bridle_up', 'Bit_up', 'Hind_leg_left']
    : ['Head_low', 'Bridle_low', 'Bit_low', 'Hind_leg_left_resting'];
  if (!o.saddle) unused.push('Saddle');
  for (const name of unused) g.remove(g.getObjectByName(name)!);
  const skins = new Map([
    [material(COAT), hide(c)],
    [material(MARK), o.blaze ? material(MARK) : hide(c)],
    [material(POINTS), hide(POINTS.slice(5))],
  ]);
  g.traverse((part) => {
    if (part instanceof T.Mesh) part.material = skins.get(part.material) ?? part.material;
  });
  return ad(p, g, x, y, z, 0, ry, 0);
};
