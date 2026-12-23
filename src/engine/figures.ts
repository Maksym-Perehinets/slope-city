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
  /** Turn around x. Knees bend with positive and elbows with negative angles. */
  knees: T.Group[];
  elbows: T.Group[];
  eyes: T.Object3D;
  /** Skirt or tails of a long coat below the waist. */
  skirt?: T.Object3D;
  /** Takes the place of the skirt on a chair. */
  lap?: T.Object3D;
}

/** Angles in radians. All 0 is an arm that hangs down. */
export interface ArmPose {
  /** Forward and up from the shoulder. */
  raise: number;
  /** At the elbow. */
  bend: number;
  /** Turn the bent forearm in front of the body. */
  across?: number;
}

/** What someone does with their body. Leave everything out to stand still. Heights are in metres. */
export interface FigurePose {
  /** Place in the stride in radians. A full turn is two steps. */
  phase?: number;
  /** How far the legs swing, from 0 when standing to 1 when walking. */
  stride?: number;
  /** Top of the seat they sit on, above the floor. */
  seat?: number;
  /** Top of the mattress they lie on, above the floor. The head points to -z. */
  bed?: number;
  asleep?: boolean;
  /** Right arm, then left. Without a value the arm hangs down or swings with the steps. */
  arms?: [ArmPose?, ArmPose?];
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
  if (o.apron) return ['Shirt', 'Apron', 'Head_man', 'Eyes', 'Hair_short', 'Moustache'];
  const scarf = trait(15) < 0.5;
  if (o.dress)
    return [
      'Dress',
      'Head_woman',
      'Eyes',
      'Hair_long',
      o.nohat ? 'Bun' : 'Bonnet',
      long || !scarf ? 'Shawl' : 'Scarf',
    ];
  const parts = [long ? 'Coat_long' : 'Coat_short', 'Head_man', 'Eyes', 'Hair_short'];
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
  const below = o.dress ? 'Skirt' : long && !o.apron ? 'Coat_tails' : undefined;
  const skirt = below && part(below);
  if (skirt) g.add(skirt);
  const lap = o.dress ? part('Skirt_seated') : undefined;
  if (lap) {
    lap.visible = false;
    g.add(lap);
  }
  /** Two parts that hang on a joint each. `width` makes them slimmer. */
  const limb = (upper: T.Object3D, lower: T.Object3D, width = 1) => {
    const { x, y, z } = upper.position,
      joint = grp(g, x * width, y, z),
      end = lower.position.clone().sub(upper.position),
      hinge = grp(joint, end.x * width, end.y, end.z * width);
    joint.add(upper);
    hinge.add(lower);
    for (const mesh of [upper, lower]) {
      mesh.position.set(0, 0, 0);
      mesh.scale.set(width, 1, width);
    }
    return { joint, hinge };
  };
  const legs = ['right', 'left'].map((side) => {
    const thigh = part('Leg_' + side),
      leg = limb(thigh, part((o.dress ? 'Boot_' : 'Shin_') + side));
    // The skirt hides it.
    if (o.dress) leg.joint.remove(thigh);
    return leg;
  });
  const arms = ['right', 'left'].map((side, i) => {
    const cut = (o.apron ? 'shirt_' : 'coat_') + side,
      arm = limb(part('Arm_' + cut), part('Forearm_' + cut), o.dress ? 0.88 : 1);
    arm.joint.rotation.x = swing[i];
    arm.joint.rotation.z = i ? 0.08 : -0.08;
    return arm;
  });
  if (o.apron) {
    const cloth = part('Apron_skirt');
    g.add(cloth);
    // The cloth lies on the leading thigh. It turns here because callers only move the limbs.
    cloth.traverse((mesh) => {
      mesh.onBeforeRender = () => {
        const thigh = Math.min(0, ...legs.map(({ joint }) => joint.rotation.x));
        // On a chair it lies in the lap as far as the knees.
        const flat = T.MathUtils.clamp((-thigh - 0.6) * 2, 0, 1);
        cloth.rotation.x = (0.75 + 0.15 * flat) * thigh;
        cloth.position.y = 1 - 0.12 * flat;
        cloth.scale.y = 1 - 0.25 * flat;
        cloth.updateMatrixWorld();
      };
    });
  }
  return {
    group: g,
    legs: legs.map(({ joint }) => joint),
    knees: legs.map(({ hinge }) => hinge),
    arms: arms.map(({ joint }) => joint),
    elbows: arms.map(({ hinge }) => hinge),
    eyes: g.getObjectByName('Eyes')!,
    skirt,
    lap,
  };
};
/** Someone who only stands there and can be baked. */
export const person = (...args: Parameters<typeof figure>): T.Group => {
  const { group, lap } = figure(...args);
  if (lap) group.remove(lap);
  return group;
};

/** From the middle of a body to its back, and from there to the soles of someone lying down. */
const BACK = 0.155,
  HALF_LENGTH = 0.92,
  /** From the hip joint down to the seat. */
  SEAT = 0.1;
const IN_LAP: ArmPose = { raise: 0.05, bend: 1, across: 0.5 };

/**
 * Put a figure into a pose. It moves `group` within its parent, so give every living person a
 * parent that stands on the floor and turns.
 */
export function poseFigure(figure: Figure, pose: FigurePose): void {
  const { group, legs, knees, arms, elbows, eyes, skirt, lap } = figure;
  const { phase = 0, stride = 0, seat, bed, asleep } = pose;
  const sitting = seat !== undefined,
    lying = bed !== undefined,
    size = group.scale.y,
    hip = legs[0].position.y,
    thigh = -knees[0].position.y;
  group.rotation.x = lying ? -Math.PI / 2 : 0;
  group.position.y = group.position.z = 0;
  const swing = stride * (lap ? 0.4 : 0.42);
  let sole = Infinity;
  legs.forEach((leg, i) => {
    const at = phase + i * Math.PI,
      knee = knees[i];
    leg.rotation.x = Math.sin(at) * swing;
    // The knee bends while the leg swings forward.
    knee.rotation.x = stride * (0.1 + 0.75 * Math.max(0, -Math.cos(at)));
    if (lap) {
      // Her feet stand in front of the hips, so short steps with level boots keep them near the
      // hem and out of the floor. In bed they lie flat.
      const lift = 0.1 * stride * Math.max(0, -Math.cos(at));
      leg.rotation.x = Math.min(leg.rotation.x, 0.4 * leg.rotation.x) - lift;
      knee.rotation.x = Math.max(0, -leg.rotation.x);
      if (lying) leg.rotation.x = 0.16;
    }
    const turn = leg.rotation.x + knee.rotation.x;
    for (const z of lap ? [0.06, 0.335] : [-0.1, 0.18])
      sole = Math.min(
        sole,
        hip -
          thigh * Math.cos(leg.rotation.x) -
          (hip - thigh) * Math.cos(turn) -
          z * Math.sin(turn),
      );
  });
  if (lying) {
    group.position.y = bed + BACK * size;
    group.position.z = HALF_LENGTH;
  } else if (sitting) {
    const height = seat / size + SEAT;
    // The shins stand upright on the floor. From a high stool the legs hang down.
    const angle = Math.acos(T.MathUtils.clamp((height - hip + thigh) / thigh, -0.5, 1));
    legs.forEach((leg) => (leg.rotation.x = -angle));
    knees.forEach((knee) => (knee.rotation.x = angle));
    group.position.y = (height - hip) * size;
  } else group.position.y = -sole * size;

  arms.forEach((arm, i) => {
    const {
      raise,
      bend,
      across = 0,
    } = pose.arms?.[i] ?? (sitting ? IN_LAP : { raise: legs[i].rotation.x, bend: 0.3 * stride });
    const inward = i ? -1 : 1;
    arm.rotation.set(-raise, inward * across, inward * -0.08);
    elbows[i].rotation.x = -bend;
  });
  eyes.scale.y = asleep ? 0.25 : 1;
  if (lap) lap.visible = sitting;
  if (!skirt) return;
  skirt.visible = !(sitting && lap);
  // It widens with the steps, lies flat in bed and folds up on a chair.
  skirt.scale.set(1, sitting ? 0.33 : 1, lying ? 0.55 : 1 + 0.15 * stride);
}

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
