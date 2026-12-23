/* Walls, floors, stairs and obstacles of a town in world metres. Plain data for the browser and Node. */
import type { Box, Room } from '../engine';
import type { ColSeg, Surf } from '../interior/collision';
import type { BuildingData, BuildingPlace, Stair, WorldData, WorldSurf } from '../towns';

/** The parts of a building that movement needs. */
export type WalkPlace = Pick<BuildingPlace, 'x' | 'y' | 'z' | 'ry'> & {
  o: Pick<BuildingPlace['o'], 'w' | 'd' | 'door'>;
  data: Pick<BuildingData, 'col' | 'surf' | 'stair'>;
};

/** The parts of the land that movement needs. */
export type WalkWorld = Pick<WorldData, 'trees' | 'obst' | 'wcol' | 'wsurf'>;

/** Position and turn of something in the world. `c` and `s` are the cos and sin of the turn. */
export interface Frame {
  x: number;
  z: number;
  c: number;
  s: number;
}

export interface WalkBuilding extends Frame {
  /** Floor height. */
  y: number;
  /** Surfaces further than this from the centre are out of reach. */
  reach: number;
  surfaces: Surf[];
  stair: Stair | null;
}

/** A tree or a horse. */
export interface RoundObstacle {
  x: number;
  z: number;
  radius: number;
}

export interface WalkMap {
  /** Wall segments in world metres. */
  walls: ColSeg[];
  buildings: WalkBuilding[];
  obstacles: RoundObstacle[];
  /** Walkable tops outside buildings, such as the bridge deck. */
  platforms: WorldSurf[];
}

/** Where a walker starts and which way they face. */
export interface StartPoint {
  position: { x: number; y: number; z: number };
  yaw: number;
}

/** Covers the porch and steps outside the walls. */
const PORCH_REACH = 5;
/** Trunk radius of a pine at scale 1. */
const TRUNK_RADIUS = 0.4;
const HORSE_RADIUS = 0.7;
/** Distance of the start point behind the front wall. */
const DOOR_INSET = 1.2;
/** Start slightly above the floor so the first step finds it. */
const START_LIFT = 0.05;

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export const contains = (box: Box, x: number, z: number) =>
  x >= box.x0 && x <= box.x1 && z >= box.z0 && z <= box.z1;

export const frameOf = ({ x, z, ry }: Pick<WalkPlace, 'x' | 'z' | 'ry'>): Frame => ({
  x,
  z,
  c: Math.cos(ry),
  s: Math.sin(ry),
});

export const toLocal = ({ x, z, c, s }: Frame, px: number, pz: number): [x: number, z: number] => {
  const dx = px - x,
    dz = pz - z;
  return [dx * c - dz * s, dx * s + dz * c];
};

export const toWorld = ({ x, z, c, s }: Frame, lx: number, lz: number): [x: number, z: number] => [
  x + lx * c + lz * s,
  z - lx * s + lz * c,
];

/** Stairs are a ramp that climbs towards z0. The height is above the building floor. */
export const climb = (stair: Stair, localZ: number) =>
  stair.h * clamp01((stair.z1 - localZ) / (stair.z1 - stair.z0));

/** World height of the stairs at (x, z), or null where there are none. */
export function stairHeight(map: WalkMap, x: number, z: number): number | null {
  for (const building of map.buildings) {
    const { y, stair, reach } = building;
    if (!stair || Math.hypot(x - building.x, z - building.z) > reach) continue;
    const [lx, lz] = toLocal(building, x, z);
    if (contains(stair, lx, lz)) return y + climb(stair, lz);
  }
  return null;
}

export function buildWalkMap(places: WalkPlace[], world: WalkWorld): WalkMap {
  const walls: ColSeg[] = [];
  const buildings = places.map((place): WalkBuilding => {
    const { y, o, data } = place;
    const frame = frameOf(place);
    for (const [ax, az, bx, bz, y0, y1] of data.col)
      walls.push([...toWorld(frame, ax, az), ...toWorld(frame, bx, bz), y + y0, y + y1]);
    return {
      ...frame,
      y,
      reach: Math.hypot(o.w, o.d) / 2 + PORCH_REACH,
      surfaces: data.surf,
      stair: data.stair,
    };
  });
  walls.push(...(world.wcol ?? []));
  const obstacles = [
    ...world.trees.map(({ x, z, s }) => ({ x, z, radius: TRUNK_RADIUS * s })),
    ...world.obst.map(([x, , z]) => ({ x, z, radius: HORSE_RADIUS })),
  ];
  return { walls, buildings, obstacles, platforms: world.wsurf ?? [] };
}

/** An inside door reserves this much floor along its wall and across it. */
const DOOR_ALONG = 1.3;
const DOOR_ACROSS = 1.8;
/** Height of a door leaf. */
const LEAF = 2.02;

/**
 * Open leaves of the inside doors as world walls. The player may brush through them, residents may not.
 * Every leaf hangs at the low end of its opening and stands almost square to the wall.
 */
export function doorLeaves(place: WalkPlace & { data: { rooms: Pick<Room, 'keep' | 'y'>[] } }) {
  const frame = frameOf(place);
  return place.data.rooms.flatMap(({ keep = [], y }) =>
    keep.flatMap(({ x0, x1, z0, z1 }): ColSeg[] => {
      const is = (width: number, depth: number) =>
        Math.abs(x1 - x0 - width) < 0.01 && Math.abs(z1 - z0 - depth) < 0.01;
      const x = (x0 + x1) / 2,
        z = (z0 + z1) / 2,
        floor = place.y + y;
      const leaf = (ax: number, az: number, bx: number, bz: number): ColSeg[] => [
        [...toWorld(frame, ax, az), ...toWorld(frame, bx, bz), floor, floor + LEAF],
      ];
      if (is(DOOR_ALONG, DOOR_ACROSS)) return leaf(x - 0.5, z + 0.08, x - 0.66, z + 1.03);
      if (is(DOOR_ACROSS, DOOR_ALONG)) return leaf(x + 0.08, z - 0.5, x + 1.03, z - 0.66);
      return [];
    }),
  );
}

/** Start point just inside the front door of a building. */
export function startInside(place: WalkPlace): StartPoint {
  const { y, ry, o } = place;
  const [x, z] = toWorld(frameOf(place), o.door || 0, o.d / 2 - DOOR_INSET);
  return { position: { x, y: y + START_LIFT, z }, yaw: ry };
}
