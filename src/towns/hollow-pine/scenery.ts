/* Street dressing, yards, people, horses, trees and the distant ranges. */
import { Vector3, type Group } from 'three';
import * as E from '../../engine';
import { R, rr } from '../../engine';
import type { BuildingPlace, BuildingPlan, TownCtx } from '../types';
import { addFence, addLantern, around, solidBox, solidLine, solidPost, toWorld } from './kit';
import { riverCenterX, street, streetCenterX } from './ground';
import { antlerCircle, bridgeZ, snowHeight } from './terrain';

const PI = Math.PI;
const darkTimber = 'plank:#3a2a1e';
const reins = 'flat:#8a5630';
/** Lower things can be stepped over. */
const LOW = 0.5;

/** Lamp posts and snowbanks along both sides of the street. */
export function addStreetProps(ctx: TownCtx) {
  for (let z = -60; z <= 26; z += 13)
    [-1, 1].forEach((side) => {
      if (Math.abs(z - bridgeZ) < 3) return;
      const x = streetCenterX(z) + side * 6.2,
        y = ctx.H(x, z);
      E.add(ctx.root, E.bx(0.18, 3.65, 0.18, darkTimber), x, y + 1.575, z);
      // At the edge of the post, or the one at the school would close the way to the door.
      solidPost(ctx, { x, z, ry: 0 }, 0, 0.09);
      E.add(ctx.root, E.bx(0.7, 0.1, 0.1, darkTimber), x - side * 0.3, y + 3.3, z);
      addLantern(ctx.root, x - side * 0.53, y + 3.25 - 0.17, z, (-side * PI) / 2);
    });
  const snowbanks: E.TreeSpot[] = [];
  for (let z = -64; z <= 28; z += 2.2)
    [-1, 1].forEach((side) => {
      if (R() < 0.55)
        snowbanks.push({
          x: streetCenterX(z) + side * rr(5.4, 6.4),
          z: z + rr(-0.6, 0.6),
          s: rr(0.5, 0.9),
          sy: 0.35,
        });
    });
  E.trees(ctx.root, 'shrub', snowbanks, (x, z) => snowHeight(ctx.H, x, z), {
    c: { leaf: '#eef2fa' },
    sink: 0.1,
  });
}

/** A woodpile at each smaller home and an outhouse at every second one. */
export function addYards(ctx: TownCtx, buildings: BuildingPlan[]) {
  buildings
    .filter((building) => building.beds && building.o.d < 13)
    .forEach((building, i) => {
      const { w, d } = building.o;
      const [x, z] = toWorld(building, -w / 2 - 1.3, -d / 4);
      const [dx, dz] = E.rot2(0.65, 0, building.ry);
      // Follow the slope along the logs and seat the bottom row in the snow.
      const tilt = Math.atan2(ctx.H(x + dx, z + dz) - ctx.H(x - dx, z - dz), 1.3);
      E.add(
        ctx.root,
        E.model('pine-knot-woodpile'),
        x,
        ctx.H(x, z) - 0.05,
        z,
        0,
        building.ry,
        tilt,
      );
      solidBox(ctx, { x, z, ry: building.ry }, around(1.3, 1.6));
      if (i % 2 !== 0) return;
      // Keep the footprint on the level pad, inside the steep rear falloff.
      const uphill = building.n === 'Cabin of Swede Pete';
      const [outhouseX, outhouseZ] = toWorld(building, w / 2 - 1, -d / 2 - (uphill ? 1 : 1.15));
      const yaw = building.ry + (uphill ? PI / 2 : PI);
      solidBox(ctx, { x: outhouseX, z: outhouseZ, ry: yaw }, around(1.2, 1.3));
      E.add(
        ctx.root,
        E.model('outhouse'),
        outhouseX,
        snowHeight(ctx.H, outhouseX, outhouseZ) - 0.06,
        outhouseZ,
        0,
        yaw,
      );
    });
}

/** Corral, water trough and sleigh. */
export function addLiveryYard(ctx: TownCtx, livery: BuildingPlan) {
  const ground: E.HeightFn = (x, z) => snowHeight(ctx.H, x, z);
  const [gateX, gateZ] = toWorld(livery, 0, -livery.o.d / 2 - 1),
    [leftX, leftZ] = E.rot2(-6, 0, livery.ry),
    [rightX, rightZ] = E.rot2(6, 0, livery.ry),
    [backX, backZ] = E.rot2(0, -14, livery.ry);
  const left: E.Vec2 = [gateX + leftX, gateZ + leftZ],
    right: E.Vec2 = [gateX + rightX, gateZ + rightZ];
  addFence(
    ctx,
    ground,
    [left, [left[0] + backX, left[1] + backZ], [right[0] + backX, right[1] + backZ], right],
    { h: 1.4, m: 'bark:#5a4a3a' },
  );

  // Keep the water level. The sleepers take up the slope.
  const [troughX, troughZ] = toWorld(livery, 4.15, livery.o.d / 2 + 3);
  const troughY = ground(troughX, troughZ) - 0.04;
  E.add(ctx.root, E.model('livery-trough'), troughX, troughY, troughZ, 0, livery.ry);
  solidBox(ctx, { x: troughX, z: troughZ, ry: livery.ry }, around(2.3, 0.76));

  // The shafts point away from the door and rest where the yard starts to fall.
  const [sleighX, sleighZ] = toWorld(livery, -6.8, livery.o.d / 2 + 1.8);
  const yaw = livery.ry - PI / 2;
  const under = (x: number, z: number) => {
    const [dx, dz] = E.rot2(x, z, yaw);
    return ground(sleighX + dx, sleighZ + dz);
  };
  const nose = under(0, 1),
    tail = under(0, -1),
    near = under(-0.53, 0),
    far = under(0.53, 0);
  const sleighY = (nose + tail + near + far) / 4 - 0.045;
  const sleigh = E.add(ctx.root, E.model('livery-sleigh'), sleighX, sleighY, sleighZ);
  // The shafts lie low enough to step over.
  solidBox(ctx, { x: sleighX, z: sleighZ, ry: yaw }, { x0: -0.7, x1: 0.7, z0: -1.5, z1: 1.6 });
  sleigh.rotation.set(Math.atan2(tail - nose, 2), yaw, Math.atan2(far - near, 1.06), 'YXZ');
}

/** Stand people outside randomly chosen buildings. */
export function addPeople(ctx: TownCtx, buildings: BuildingPlace[], count: number) {
  const standing: E.Vec2[] = [];
  for (let i = 0; i < count; i++) {
    const building = buildings[Math.floor(R() * buildings.length)];
    const { w, d, ff, porch } = building.o;
    const side = rr(-1, 1) * w * 0.45;
    let x: number, z: number, y: number;
    if (building.piles) {
      [x, z] = toWorld(building, side, d / 2 + (ff ? 0.4 : 0) + rr(0.5, 1.6));
      y = building.y;
    } else {
      const setback = rr(2, 6);
      // Keep the cabin visitor on the shelf above the drop.
      const distance =
        d / 2 + (porch?.d ?? 0) + (building.n === 'Cabin of Swede Pete' ? 1.15 : setback);
      [x, z] = toWorld(building, side, distance);
      if (standing.some(([otherX, otherZ]) => Math.hypot(otherX - x, otherZ - z) < 0.85)) {
        x += Math.sin(building.ry);
        z += Math.cos(building.ry);
      }
      standing.push([x, z]);
      y = snowHeight(ctx.H, x, z) - 0.025;
    }
    const yaw = building.ry + PI + rr(-1.2, 1.2);
    solidLine(ctx, { x, z, ry: yaw }, [-0.2, 0], [0.2, 0]);
    E.person(ctx.root, x, y, z, yaw, R() < 0.3 ? { dress: true, nohat: R() < 0.6 } : {});
  }
}

/** Reins from both ends of the bit, hanging slack to a turn around the rail. */
function tieReins(ctx: TownCtx, horse: Group, rail: Group) {
  horse.updateWorldMatrix(true, true);
  rail.updateWorldMatrix(true, false);
  const bit = horse.children.find((part) => part.name.startsWith('Bit'))!;
  const start = rail.worldToLocal(bit.getWorldPosition(new Vector3()));
  // Tie beside the head so the reins stay in view.
  const knot = new Vector3(start.x + 0.3, 1.05, 0);
  E.add(rail, E.bx(0.07, 0.15, 0.15, reins), knot.x, knot.y, knot.z);
  knot.add(new Vector3(0, 0.07, -0.07));
  rail.localToWorld(knot);
  for (const side of [-0.1, 0.1]) {
    const from = horse.localToWorld(bit.position.clone().setX(side));
    const curve = [0, 0.3, 0.65, 1].map((t) => {
      const point = from.clone().lerp(knot, t);
      point.y -= 0.5 * t * (1 - t);
      return point;
    });
    for (let i = 1; i < curve.length; i++) {
      const length = curve[i].distanceTo(curve[i - 1]);
      const strap = E.add(ctx.root, E.bx(0.03, 0.03, length + 0.01, reins));
      strap.position.lerpVectors(curve[i - 1], curve[i], 0.5);
      strap.lookAt(curve[i]);
    }
  }
}

/** Two horses tied to a hitching rail in front of a building. */
export function addHorses(ctx: TownCtx, building: BuildingPlan) {
  const ground: E.HeightFn = (x, z) => snowHeight(ctx.H, x, z);
  const { w, d, porch } = building.o;
  // The saloon's street edge drops sharply toward the porch.
  const row = d / 2 + (porch?.d ?? 1.5) + (building.n === 'Pine Knot saloon' ? 1.9 : 3.6);
  const horses: Group[] = [];
  for (let i = 0; i < 2; i++) {
    const [x, z] = toWorld(building, -w * 0.3 + i * 1.6, row);
    const yaw = building.ry + PI + rr(-0.25, 0.25);
    const [dx, dz] = E.rot2(0, 0.62, yaw);
    const front = ground(x + dx, z + dz),
      back = ground(x - dx, z - dz);
    const y = (front + back) / 2 - 0.02;
    ctx.obst.push([x, y, z]);
    const saddle = R() < 0.6;
    // An unused draw from the old pose. The forest after the horses depends on it.
    R();
    const horse = E.horse(ctx.root, x, y, z, yaw, { saddle, low: i === 1, blaze: i === 0 });
    horse.rotation.set(Math.atan2(back - front, 1.24), yaw, 0, 'YXZ');
    horses.push(horse);
  }
  const [railX, railZ] = toWorld(building, -w * 0.3 + 0.8, row - 1.2);
  const rail = E.grp(ctx.root, railX, ground(railX, railZ), railZ, building.ry);
  [-1.6, 1.6].forEach((x) => E.add(rail, E.bx(0.16, 1.3, 0.16, darkTimber), x, 0.45, 0));
  E.add(rail, E.bx(3.5, 0.12, 0.12, darkTimber), 0, 1.05, 0);
  solidLine(ctx, { x: railX, z: railZ, ry: building.ry }, [-1.75, 0], [1.75, 0], 1.1);
  for (const horse of horses) tieReins(ctx, horse, rail);
}

/** Pines, stumps and rocks clear of the places, street, river and bridge. */
export function addVegetation(ctx: TownCtx) {
  const isClear = (x: number, z: number, radius: number) =>
    !ctx.places.some(
      (place) =>
        Math.hypot(place.x - x, place.z - z) <
        radius + (place.kind === 'building' ? Math.max(place.o.w, place.o.d) * 0.8 : 6),
    ) &&
    E.near(street, x, z).d >= 8 &&
    Math.abs(x - riverCenterX(z)) >= 10;
  const nearBridge = (x: number, z: number) =>
    Math.abs(z - bridgeZ) < 6 && Math.abs(x - riverCenterX(bridgeZ)) < 40;
  const inWestRow = (x: number, z: number) =>
    z > -64 && z < 30 && x > streetCenterX(z) - 22 && x < streetCenterX(z) + 2;
  const pines = E.scatter(
    380,
    -210,
    210,
    -210,
    210,
    (x, z) =>
      isClear(x, z, 3) &&
      !nearBridge(x, z) &&
      Math.hypot(x - antlerCircle.x, z - antlerCircle.z) > 9 &&
      !inWestRow(x, z),
    0.8,
    1.6,
    12,
  );
  ctx.trees.push(...pines.map(({ x, z, s = 1 }) => ({ x, z, s })));
  E.trees(ctx.root, 'pine', pines, ctx.H);

  // Move obstacles after scattering so later scenery keeps the same random sequence.
  const clearBridgeRoad = (spots: E.TreeSpot[]) => {
    for (const spot of spots) {
      if (
        spot.x > streetCenterX(bridgeZ) &&
        spot.x < riverCenterX(bridgeZ) &&
        Math.abs(spot.z - bridgeZ) < 3.5
      )
        spot.z = spot.z < bridgeZ ? 8.5 : 17.5;
    }
    return spots;
  };
  const isOpen = (x: number, z: number) => isClear(x, z, 2);
  const stumps = clearBridgeRoad(E.scatter(30, -90, 0, -70, 40, isOpen, 0.8, 1.2));
  E.trees(ctx.root, 'stump', stumps, ctx.H, { sink: 0.1 });
  for (const { x, z, s = 1 } of stumps) {
    const height = 0.7 * s - 0.1;
    if (height > LOW) solidLine(ctx, { x, z, ry: 0 }, [-0.1, 0], [0.1, 0], height);
  }
  const rocks = clearBridgeRoad(E.scatter(50, -120, 120, -120, 120, isOpen, 0.5, 2));
  const sink = 0.6;
  E.trees(ctx.root, 'rock', rocks, ctx.H, { c: { leaf: '#7a7a80' }, sink });
  for (const { x, z, s = 1 } of rocks) {
    if (0.93 * s - sink < LOW) continue;
    // Six sides around the part of the ball above the snow.
    const radius = 0.9 * Math.sqrt(s * s - sink * sink);
    const corner = (i: number) => E.rot2(radius, 0, (i * PI) / 3);
    for (let i = 0; i < 6; i++) solidLine(ctx, { x, z, ry: 0 }, corner(i), corner(i + 1));
  }
}

/** Two mountain ranges and the clouds. */
export function addBackdrop(ctx: TownCtx) {
  ctx.rn = E.range(ctx.root, { c: '#7a8ca8', n: 18, r: 250, rv: 40, h0: 60, h1: 110 });
  ctx.rf = E.range(ctx.root, { c: '#aebdd4', n: 16, r: 340, rv: 50, h0: 90, h1: 150, a0: 0.2 });
  ctx.cl = E.clouds(ctx.root, 8, { y0: 150, y1: 210 });
}
