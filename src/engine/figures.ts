import * as T from 'three';
import { add as ad, grp } from './geometry';
import { material } from './materials';
import { model } from './model';
import { R, rr } from './random';

/** Looks of a person. Colours are '#rrggbb'; `s` is the scale. */
export interface PersonOpts {
  coat?: string;
  skin?: string;
  hat?: string | false;
  pants?: string;
  hair?: string;
  s?: number;
  /** A woman in a long dress. */
  dress?: boolean;
  /** A greatcoat, or a shawl over the dress. Scenery leaves it to chance. */
  long?: boolean;
  nohat?: boolean;
  /** Indoor clothes: an apron of this colour over a shirt with rolled sleeves. */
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
const furs: Record<string, T.Material> = {};
/** Hair and wool. The texture averages 0.9, so lift the tint to keep the given colour. */
const fuzzy = (c: string) =>
  (furs[c] ??= new T.MeshPhongMaterial({
    color: new T.Color(c).multiplyScalar(1.1),
    map: hairMap(),
    flatShading: true,
    specular: 0,
    shininess: 0,
  }));

/* ---------- people from `townsfolk.glb` ---------- */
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
const HAIRS = ['#2a1e14', '#5a3a20', '#8a8478', '#6a3018'],
  SCARVES = ['#8a2e22', '#b08a3c', '#4a6a5a', '#b8ac94'];

/**
 * Parts for one person. `trait` gives fixed numbers in [0, 1) that follow from the arm angle.
 * Its arguments were picked so that the townspeople differ.
 */
function outfit(o: PersonOpts, long: boolean, trait: (n: number) => number): string[] {
  if (o.apron) return ['Shirt', 'Apron', 'Head_man', 'Hair_short', 'Moustache'];
  const scarf = trait(15) < 0.5;
  if (o.dress)
    return [
      'Dress',
      'Head_woman',
      'Hair_long',
      o.nohat ? 'Bun' : 'Bonnet',
      long || !scarf ? 'Shawl' : 'Scarf',
    ];
  const parts = [long ? 'Coat_long' : 'Coat_short', 'Head_man', 'Hair_short'];
  if (!o.nohat)
    parts.push(['Hat_wide', 'Hat_wide', 'Hat_bowler', 'Hat_fur'][Math.floor(trait(30) * 4)]);
  const beard = Math.floor(trait(38) * 3);
  if (beard) parts.push(['Beard', 'Moustache'][beard - 1]);
  if (scarf) parts.push('Scarf');
  else if (beard !== 1) parts.push('Fur_collar');
  return parts;
}

/** Draws no random numbers when `coat`, `skin`, `hat`, `pants`, `s`, `arms` and `long: false` are set. */
export const figure = (
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  ry: number,
  o: PersonOpts = {},
): Figure => {
  // The forest depends on the number and order of these draws.
  const pk = (a: string[]) => a[Math.floor(R() * a.length)],
    coat = o.coat || pk(COATS),
    skin = o.skin || pk(SKIN),
    hat = o.hat || pk(HATS),
    pants = o.pants || pk(['#3a3430', '#4a4038', '#2a2a30', '#5a4a3a']),
    s = o.s || rr(0.92, 1.05),
    long = o.long !== false && R() < 0.5,
    swing = [0, 1].map(() => o.arms ?? rr(-0.25, 0.25));
  const trait = (n: number) => {
    const v = Math.sin(swing[0] * 911 + n * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  const pick = (a: string[], n: number) => a[Math.floor(trait(n) * a.length)];

  const kit = model('townsfolk');
  const cloth = new Map<T.Material, T.Material>([
    [material('flat:#4a3a2c'), fuzzy(coat)],
    [material('flat:#3a3430'), fuzzy(pants)],
    [material('flat:#c89a7a'), material('flat:' + skin)],
    [material('flat:#3a2416'), fuzzy(o.hair || pick(HAIRS, 19))],
    [material('flat:#5a4a36'), fuzzy(hat)],
    [material('flat:#7a2a20'), fuzzy(pick(SCARVES, 37))],
    [material('flat:#d8ceb8'), material('flat:' + (o.apron || '#d8ceb8'))],
  ]);
  const part = (name: string) => {
    const found = kit.getObjectByName(name)!;
    found.traverse((m) => {
      if (m instanceof T.Mesh) m.material = cloth.get(m.material) ?? m.material;
    });
    return found;
  };
  const g = grp(p, x, y, z, ry);
  g.name = 'person';
  g.scale.setScalar(s);
  for (const name of outfit(o, long, trait)) g.add(part(name));
  const limb = (name: string) => {
    const mesh = part(name),
      joint = grp(g, mesh.position.x, mesh.position.y, mesh.position.z);
    joint.add(mesh);
    mesh.position.set(0, 0, 0);
    return joint;
  };
  // The skirt hides the legs.
  const legs = ['Leg_right', 'Leg_left'].map((name) => (o.dress ? grp(g) : limb(name)));
  const arms = ['right', 'left'].map((side, i) => {
    const arm = limb((o.apron ? 'Arm_shirt_' : 'Arm_coat_') + side);
    arm.rotation.x = swing[i];
    arm.rotation.z = i ? 0.08 : -0.08;
    if (o.dress) {
      arm.position.x *= 0.88;
      arm.scale.set(0.88, 1, 0.88);
    }
    return arm;
  });
  if (o.apron) {
    const skirt = part('Apron_skirt');
    g.add(skirt);
    // The cloth lies on the leading thigh. It turns here because callers only move the limbs.
    skirt.traverse((mesh) => {
      mesh.onBeforeRender = () => {
        skirt.rotation.x = 0.75 * Math.min(0, legs[0].rotation.x, legs[1].rotation.x);
        skirt.updateMatrixWorld();
      };
    });
  }
  return { group: g, legs, arms };
};
export const person = (...args: Parameters<typeof figure>): T.Group => figure(...args).group;

/* ---------- horses from `horse.glb` ---------- */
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
    [material(COAT), fuzzy(c)],
    [material(MARK), o.blaze ? material(MARK) : fuzzy(c)],
    [material(POINTS), fuzzy(POINTS.slice(5))],
  ]);
  g.traverse((part) => {
    if (part instanceof T.Mesh) part.material = skins.get(part.material) ?? part.material;
  });
  return ad(p, g, x, y, z, 0, ry, 0);
};
