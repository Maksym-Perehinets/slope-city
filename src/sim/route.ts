/* Finds a way on foot through rooms, doors and stairs. Uses the same walking rules as the walker. */
import type { Box } from '../engine';
import type { ColSeg } from '../interior/collision';
import type { HeightFn } from '../towns';
import { BODY_RADIUS, STEP_HEIGHT, collide, groundAt, type Walker } from './movement';
import { contains, toLocal, toWorld, type WalkBuilding, type WalkMap } from './walk-map';

export type Position = Walker['position'];
/** A corner of the route. The height follows from walking there. */
export type Waypoint = [x: number, z: number];

/** Distance between two search points. The middle of a 1 m doorway is 0.14 m wide with elbow room. */
const GRID = 0.1;
/** Longest gap between two checks on a straight line. */
const CHECK = 0.1;
/** Size of the squares that the map is cut into. */
const CELL = 2;
/** Walls and trunks this far outside a square can still touch a body in it. */
const BORDER = 1;
/** Extra distance from walls and furniture where there is space for it. */
export const ELBOW_ROOM = 0.05;
/** The search stays this close to both ends and the buildings around them. */
const MARGIN = 2;
/** Give up after this many points. Bounds a search over open land. */
const LIMIT = 40000;
/** A push out of a wall smaller than this still counts as free. */
const TOUCH = 0.01;
/** Points at the same spot with less height between them are the same floor. */
const SAME_FLOOR = 1;

const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

/** The stairs have no walls of their own. Close their sides and the space below, so routes use the ends. */
function stairWalls({ stair, y, ...frame }: WalkBuilding): ColSeg[] {
  if (!stair) return [];
  const { x0, x1, z0, z1, h } = stair;
  const wall = (ax: number, az: number, bx: number, bz: number, top: number): ColSeg => [
    ...toWorld(frame, ax, az),
    ...toWorld(frame, bx, bz),
    y,
    y + top,
  ];
  return [wall(x0, z0, x0, z1, h), wall(x1, z0, x1, z1, h), wall(x0, z0, x1, z0, h / 2)];
}

/** The part of a map that matters around a point. */
export type MapAt = (x: number, z: number) => WalkMap;

/** Cut a map into squares, so nobody checks every wall of the town at every point. */
export function cut(map: WalkMap): MapAt {
  const cells = new Map<string, WalkMap>();
  const { walls } = map;
  return (x, z) => {
    const cx = Math.floor(x / CELL),
      cz = Math.floor(z / CELL),
      key = cx + ',' + cz;
    let cell = cells.get(key);
    if (cell) return cell;
    const x0 = cx * CELL - BORDER,
      x1 = (cx + 1) * CELL + BORDER,
      z0 = cz * CELL - BORDER,
      z1 = (cz + 1) * CELL + BORDER;
    const touches = (item: { x: number; z: number }, reach: number) =>
      item.x >= x0 - reach && item.x <= x1 + reach && item.z >= z0 - reach && item.z <= z1 + reach;
    cell = {
      walls: walls.filter(
        ([ax, az, bx, bz]) =>
          Math.max(ax, bx) >= x0 &&
          Math.min(ax, bx) <= x1 &&
          Math.max(az, bz) >= z0 &&
          Math.min(az, bz) <= z1,
      ),
      buildings: map.buildings.filter((item) => touches(item, item.reach)),
      obstacles: map.obstacles.filter((item) => touches(item, item.radius)),
      platforms: map.platforms,
    };
    cells.set(key, cell);
    return cell;
  };
}

/** Where to search: around both ends and every building they are in. */
function areaOf(map: WalkMap, ends: Position[]): Box {
  const points = ends.map(({ x, z }) => [x, z]);
  for (const building of map.buildings) {
    const { surfaces } = building;
    const isIn = ({ x, z }: Position) => {
      const [lx, lz] = toLocal(building, x, z);
      return surfaces.some(([x0, x1, z0, z1]) => contains({ x0, x1, z0, z1 }, lx, lz));
    };
    if (!ends.some(isIn)) continue;
    for (const [x0, x1, z0, z1] of surfaces)
      for (const x of [x0, x1]) for (const z of [z0, z1]) points.push(toWorld(building, x, z));
  }
  const xs = points.map(([x]) => x),
    zs = points.map(([, z]) => z);
  return {
    x0: Math.min(...xs) - MARGIN,
    x1: Math.max(...xs) + MARGIN,
    z0: Math.min(...zs) - MARGIN,
    z1: Math.max(...zs) + MARGIN,
  };
}

/** Height of the feet after a short move to (x, z), or null when a body does not fit there. */
export function footing(
  map: WalkMap,
  terrain: HeightFn,
  x: number,
  z: number,
  feet: number,
  room = 0,
): number | null {
  const y = groundAt(map, terrain, x, z, feet);
  if (feet - y > STEP_HEIGHT) return null;
  const body = { x, y, z };
  collide(map, body, BODY_RADIUS + room);
  return Math.hypot(body.x - x, body.z - z) > TOUCH ? null : y;
}

/** Height reached by walking straight from `from` to (x, z), or null when something is in the way. */
function straight(
  mapAt: MapAt,
  terrain: HeightFn,
  from: Position,
  x: number,
  z: number,
  room: number,
): number | null {
  const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, z - from.z) / CHECK));
  let y: number | null = from.y;
  for (let i = 1; i <= steps && y !== null; i++) {
    const px = from.x + ((x - from.x) * i) / steps,
      pz = from.z + ((z - from.z) * i) / steps;
    y = footing(mapAt(px, pz), terrain, px, pz, y, room);
  }
  return y;
}

/** Corners of a short way from `from` to `to`, ending at `to`. Null when there is none. */
export function findRoute(
  map: WalkMap,
  terrain: HeightFn,
  from: Position,
  to: Position,
): Waypoint[] | null {
  const mapAt = cut({ ...map, walls: [...map.walls, ...map.buildings.flatMap(stairWalls)] });
  const area = areaOf(map, [from, to]);
  return (
    search(mapAt, area, terrain, from, to, ELBOW_ROOM) ?? search(mapAt, area, terrain, from, to, 0)
  );
}

function search(
  mapAt: MapAt,
  area: Box,
  terrain: HeightFn,
  from: Position,
  to: Position,
  room: number,
): Waypoint[] | null {
  const reaches = (at: Position) => {
    const y = straight(mapAt, terrain, at, to.x, to.z, room);
    return y !== null && Math.abs(y - to.y) < SAME_FLOOR;
  };
  interface Node extends Position {
    ix: number;
    iz: number;
    previous?: Node;
  }
  const queue: Node[] = [{ ...from, ix: 0, iz: 0 }];
  const seen = new Set(['0,0,' + Math.round(from.y / SAME_FLOOR)]);
  let last: Node | undefined;
  for (const node of queue) {
    if (queue.length > LIMIT) return null;
    if (
      Math.hypot(node.x - to.x, node.z - to.z) < GRID &&
      Math.abs(node.y - to.y) < SAME_FLOOR &&
      reaches(node)
    ) {
      last = node;
      break;
    }
    for (const [dx, dz] of NEIGHBOURS) {
      const ix = node.ix + dx,
        iz = node.iz + dz,
        x = from.x + ix * GRID,
        z = from.z + iz * GRID;
      const spot = (feet: number) => [ix, iz, Math.round(feet / SAME_FLOOR)].join();
      if (!contains(area, x, z) || seen.has(spot(node.y))) continue;
      const y = footing(mapAt(x, z), terrain, x, z, node.y, room);
      if (y === null || seen.has(spot(y))) continue;
      seen.add(spot(y));
      queue.push({ x, y, z, ix, iz, previous: node });
    }
  }
  if (!last) return null;

  const trail: Position[] = [to];
  for (let node: Node | undefined = last; node; node = node.previous) trail.unshift(node);
  // Cut the grid zigzag: walk straight on until something is in the way.
  const route: Waypoint[] = [];
  let corner = trail[0];
  for (let i = 2; i < trail.length; i++) {
    const y = straight(mapAt, terrain, corner, trail[i].x, trail[i].z, room);
    if (y !== null && Math.abs(y - trail[i].y) < SAME_FLOOR) continue;
    corner = trail[i - 1];
    route.push([corner.x, corner.z]);
  }
  return [...route, [to.x, to.z]];
}
