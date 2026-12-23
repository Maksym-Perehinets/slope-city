/* Walls, floors, stairs and obstacles of a town in world metres. Plain data for the browser and Node. */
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

const frameOf = ({ x, z, ry }: WalkPlace): Frame => ({ x, z, c: Math.cos(ry), s: Math.sin(ry) });

const toWorld = ({ x, z, c, s }: Frame, lx: number, lz: number): [x: number, z: number] => [
  x + lx * c + lz * s,
  z - lx * s + lz * c,
];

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

/** Start point just inside the front door of a building. */
export function startInside(place: WalkPlace): StartPoint {
  const { y, ry, o } = place;
  const [x, z] = toWorld(frameOf(place), o.door || 0, o.d / 2 - DOOR_INSET);
  return { position: { x, y: y + START_LIFT, z }, yaw: ry };
}
