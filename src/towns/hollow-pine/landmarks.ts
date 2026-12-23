/* Landmarks: water wheel, covered bridge, mine, antler circle and graveyard. */
import * as E from '../../engine';
import type { Place, TownCtx } from '../types';
import { addLamp, addLantern, toWorld } from './kit';
import {
  antlerCircle,
  bridgeReach,
  bridgeZ,
  mine,
  riverCenterX,
  valleyHeight,
  waterHeight,
} from './terrain';

const PI = Math.PI;

/** Mark a spot on the plan that is not a building. */
function markPlace(ctx: TownCtx, name: string, x: number, z: number, note: string, radius: number) {
  ctx.places.push({ n: name, x, z, note, r: radius, beds: null, mark: true } as Place);
}

/** Wheel, shaft and flume beside the sawmill. */
export function addWaterWheel(ctx: TownCtx) {
  const timber = 'plank:#4a3828',
    z = 1,
    x = riverCenterX(z) - 5,
    y = waterHeight(z);
  E.wheel(ctx.root, x, y + 2.4, z, PI / 2, 3, ctx.anim);
  E.add(ctx.root, E.bx(7, 0.4, 0.4, timber), x - 3.6, y + 2.4, z);
  E.add(ctx.root, E.bx(1, 0.7, 10, timber), x, y + 5.8, z - 6.5, -0.08, 0, 0);
  [-10, -6].forEach((postZ) =>
    E.add(ctx.root, E.bx(0.3, 6, 0.3, timber), x - 0.6, waterHeight(postZ) + 2.8, postZ),
  );
}

export function addCoveredBridge(ctx: TownCtx) {
  const siding = 'bat:#7a2a22',
    westX = riverCenterX(bridgeZ) - bridgeReach,
    eastX = riverCenterX(bridgeZ) + bridgeReach,
    x = (westX + eastX) / 2,
    y = valleyHeight(bridgeZ) + 0.55,
    length = eastX - westX,
    yaw = PI / 2,
    bridge = E.grp(ctx.root, x, y, bridgeZ, yaw);
  E.add(bridge, E.bx(4.6, 0.3, length + 1, 'plank:#5a4430'), 0, 0, 0);
  [-1, 1].forEach((side) => {
    E.add(bridge, E.bx(0.25, 3.2, length - 1, siding), side * 2.2, 1.75, 0);
    for (let z = -length / 2 + 1; z < length / 2 - 1; z += 3)
      E.add(bridge, E.pl(1, 0.6, 'black'), side * 2.34, 2.2, z + 1.5, 0, (side * PI) / 2, 0);
  });
  const roofPitch = Math.atan(1.6 / 2.4);
  [-1, 1].forEach((side) =>
    E.add(
      bridge,
      E.bx(3.2, 0.2, length + 0.6, 'snowroof:#5a4a40', true),
      side * 1.2,
      3.95,
      0,
      0,
      0,
      -side * roofPitch,
    ),
  );
  const gable = [
    [-2.35, 0],
    [2.35, 0],
    [0, 1.6],
  ];
  const portalZ = length / 2 - 0.6;
  [portalZ, -portalZ].forEach((z) => E.add(bridge, E.prism(gable, 0.3, siding), 0, 3.35, z));
  addLantern(bridge, 0, 3.35 - 0.17, portalZ);

  (ctx.wsurf ||= []).push({
    x,
    z: bridgeZ,
    c: Math.cos(yaw),
    s: Math.sin(yaw),
    w: 4.6,
    d: length + 1,
    y: y + 0.15,
  });
  for (const railX of [-2.05, 2.05]) {
    const site = { x, z: bridgeZ, ry: yaw };
    (ctx.wcol ||= []).push([
      ...toWorld(site, railX, -portalZ),
      ...toWorld(site, railX, portalZ),
      y - 1,
      y + 4,
    ]);
  }
  [westX, eastX].forEach((bankX) => {
    const bottom = ctx.H(bankX, bridgeZ) - 1.4,
      top = y - 0.15;
    E.add(ctx.root, E.bx(3, top - bottom, 6, 'rubble:#7a7268'), bankX, (top + bottom) / 2, bridgeZ);
  });
}

export function addMine(ctx: TownCtx) {
  const timber = 'plank:#4a3828',
    adit = E.grp(ctx.root, mine.x, mine.y, mine.z, mine.yaw);
  E.add(adit, E.bx(14, 10, 8, 'rubble:#6a6a70'), 0, 3, -5);
  [-1.6, 1.6].forEach((x) => E.add(adit, E.bx(0.5, 3.6, 0.5, timber), x, 1.8, -0.8));
  E.add(adit, E.bx(4.4, 0.6, 0.6, timber), 0, 3.7, -0.8);
  E.add(adit, E.pl(2.8, 3.2, 'hole:#3a2010'), 0, 1.6, -0.98);
  const track = E.grp(adit);
  track.rotation.x = Math.atan(mine.grade);
  const slopeLength = Math.hypot(1, mine.grade);
  [-0.5, 0.5].forEach((x) =>
    E.add(track, E.bx(0.1, 0.1, 12 * slopeLength, 'col:#3a3a3e'), x, 0.05, 5 * slopeLength),
  );
  E.add(track, E.bx(1, 0.7, 1.4, 'plank:#6a4a30'), 0, 0.45, 3 * slopeLength);
  addLantern(adit, 1.6, 2.6, -0.55 + 0.12);
  markPlace(ctx, 'Mine', mine.x, mine.z, 'The silver diggings above town.', 6);
}

export function addAntlerCircle(ctx: TownCtx) {
  const antler = 'flat:#e8e0d0',
    bone = 'flat:#d8d4c8',
    { x, z } = antlerCircle,
    y = ctx.H(x, z);
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * PI * 2,
      stakeX = x + Math.cos(angle) * 6,
      stakeZ = z + Math.sin(angle) * 6,
      stake = E.grp(ctx.root, stakeX, ctx.H(stakeX, stakeZ), stakeZ, -angle);
    E.add(stake, E.cyl(0.1, 0.14, 2.6, 5, 'bark:#5a5048'), 0, 1.3, 0);
    [-1, 1].forEach((side) => {
      E.add(stake, E.cyl(0.04, 0.06, 1.1, 4, antler), side * 0.35, 2.9, 0, 0, 0, -side * 0.6);
      E.add(stake, E.cyl(0.03, 0.05, 0.6, 4, antler), side * 0.55, 3.2, 0, 0, 0, side * 0.4);
    });
  }
  addLamp(ctx, x, y + 3, z + 1, 0xbfd8ff, 1.1, 16, 'p');
  const figure = E.grp(ctx.root, x, y, z, 0.6);
  E.add(figure, E.bx(0.5, 4.2, 0.3, bone), 0, 2.1, 0);
  E.add(figure, E.bx(1.8, 0.3, 0.25, bone), 0, 3.6, 0);
  [-1, 1].forEach((side) =>
    E.add(figure, E.bx(0.18, 2.4, 0.18, bone), side * 0.9, 2.5, 0, 0, 0, side * 0.1),
  );
  E.add(figure, E.bx(0.7, 0.8, 0.6, 'flat:#e8e4d8'), 0, 4.6, 0);
  [-1, 1].forEach((side) => {
    E.add(figure, E.cyl(0.05, 0.08, 2, 4, antler), side * 0.6, 5.6, 0, 0, 0, -side * 0.7);
    E.add(figure, E.cyl(0.04, 0.06, 1, 4, antler), side * 1.2, 6, 0, 0, 0, side * 0.3);
  });
  E.add(figure, E.bx(0.08, 1.4, 0.02, 'col:#a01a10'), 0.15, 3.2, 0.17);
  markPlace(ctx, 'Antler circle', x, z, 'The weird part. A bone figure in a ring of antlers.', 8);
}

export function addGraveyard(ctx: TownCtx, chapel: Place) {
  const backWall = -chapel.o.d / 2;
  for (let i = 0; i < 10; i++) {
    const row = Math.floor(i / 5);
    const [x, z] = toWorld(chapel, -6 + (i % 5) * 2.6, backWall - 3 - row * 3);
    E.grave(ctx.root, ctx.H, x, z, { ry: chapel.ry, stone: i % 3 === 0 });
  }
  E.fence(
    ctx.root,
    ctx.H,
    [
      toWorld(chapel, -8, backWall - 1),
      toWorld(chapel, -8, backWall - 10),
      toWorld(chapel, 6, backWall - 10),
      toWorld(chapel, 6, backWall - 1),
    ],
    { h: 1, picket: true, m: 'plank:#d8d0c0' },
  );
}
