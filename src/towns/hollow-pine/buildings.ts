import { Box3, Group, Mesh, Vector3, type Object3D } from 'three';
import type { Interior, Room } from '../../engine/types';
import type { Collector } from '../../interior/collision';
import { material } from '../../engine/materials';
import { model, hasModel } from '../../engine/model';
import { R } from '../../engine/random';
import type { BuildingData, BuildingModel, Fixture, Point3, Stair } from '../types';

interface Layout {
  rooms: Omit<Room, 'n' | 't' | 'beds'>[];
  structural: Collector;
  smoke: Point3[];
  top: number;
  stair: Stair | null;
  draws: number;
  textures: string[];
}

const layouts = import.meta.glob<Layout>('./assets/*.json', { eager: true, import: 'default' });

const layers = ['ground', 'roof', 'up'] as const;

/** The `hp*` custom properties that Blender exports on every part of a building. */
interface PartInfo {
  layer: (typeof layers)[number];
  kind: string;
  id: string;
  /** Shared GLB that replaces this part. */
  model?: string;
  furniture?: {
    /** Floor, row and column of the room. */
    room: string;
    /** Stacked goods with the same placement share a footprint. */
    placement: string;
    solid: boolean;
    sleeps: number;
  };
}

function partInfo(node: Object3D, building: string): PartInfo {
  const extras: Record<string, unknown> = node.userData;
  const invalid = (key: string) => new Error(`Invalid ${key} in ${building}: ${node.name}`);
  function text(key: string): string {
    const value = extras[key];
    if (typeof value !== 'string' || !value) throw invalid(key);
    return value;
  }
  const layer = layers.find((name) => name === extras.hpLayer);
  if (!layer) throw invalid('hpLayer');
  const part: PartInfo = { layer, kind: text('hpKind'), id: text('hpId') };
  if (extras.hpModel !== undefined) part.model = text('hpModel');
  // The shell has neither key. Furniture needs both.
  if (extras.hpRoom === undefined && extras.hpPlacement === undefined) return part;
  const { hpSolid: solid, hpSleeps: sleeps = 0 } = extras;
  if (typeof solid !== 'boolean') throw invalid('hpSolid');
  if (typeof sleeps !== 'number' || !Number.isSafeInteger(sleeps) || sleeps < 0)
    throw invalid('hpSleeps');
  part.furniture = { room: text('hpRoom'), placement: text('hpPlacement'), solid, sleeps };
  return part;
}

function bounds(part: Object3D): Box3 {
  const box = new Box3(),
    vertex = new Vector3();
  part.updateMatrixWorld(true);
  part.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const points = child.geometry.getAttribute('position');
    for (let i = 0; i < points.count; i++)
      box.expandByPoint(vertex.fromBufferAttribute(points, i).applyMatrix4(child.matrixWorld));
  });
  return box;
}

function stove(node: Object3D): Group {
  const part = model('pine-knot-stove');
  const flue = part.getObjectByName('Flue');
  const middle = part.getObjectByName('Pipe_joint001');
  const upper = part.getObjectByName('Pipe_joint002');
  if (!(flue instanceof Mesh) || !middle || !upper) throw new Error('Missing stove pipe parts');

  // The building mesh records the ceiling in building coordinates. Keep the socket fixed.
  const height = (bounds(node).max.y - node.position.y) / node.scale.y;
  const pipe = bounds(flue);
  const delta = height - pipe.max.y;
  flue.scale.y *= (height - pipe.min.y) / (pipe.max.y - pipe.min.y);
  flue.position.y += delta / 2;
  middle.position.y += delta / 2;
  upper.position.y += delta;
  return part;
}

function addSolid({ col, surf }: Collector, room: Room, box: Box3) {
  const {
    min: { x: x0, z: z0 },
    max: { x: x1, z: z1, y: top },
  } = box;
  const y = room.y;
  (room.used ??= []).push({ x0, x1, z0, z1 });
  surf.push([x0, x1, z0, z1, top, room.fi]);
  col.push(
    [x0, z0, x1, z0, y, top],
    [x1, z0, x1, z1, y, top],
    [x1, z1, x0, z1, y, top],
    [x0, z1, x0, z0, y, top],
  );
}

/** Load a building's model, rooms, furniture and collision, all in building-local metres. */
export function authoredBuilding(interior: Interior): {
  data: BuildingData;
  model: BuildingModel;
} {
  const id = interior.building;
  const layout = layouts['./assets/' + id + '.json'];
  if (!layout) throw new Error('Missing layout for ' + id + '.json');
  if (
    !layout.rooms?.length ||
    !layout.structural?.col?.length ||
    !layout.structural?.surf?.length ||
    !Array.isArray(layout.smoke) ||
    !Number.isFinite(layout.top) ||
    layout.stair === undefined ||
    (interior.fl.length > 1 && !layout.stair) ||
    !Number.isSafeInteger(layout.draws) ||
    layout.draws < 0 ||
    !Array.isArray(layout.textures)
  )
    throw new Error('Incomplete building layout for ' + id + '.json');
  // Replay these in placement order so edits do not move the forest or recolour later buildings.
  for (let i = 0; i < layout.draws; i++) R();
  layout.textures.forEach((key) => material(key));
  const group = new Group(),
    roof = new Group(),
    up = new Group();
  group.add(roof, up);
  roof.userData.layer = 'roof';
  up.userData.layer = 'up';
  const rooms: Room[] = layout.rooms.map((room) => {
    const spec = interior.fl[room.fi]?.rows?.[room.ri]?.r?.[room.ci];
    if (!spec) throw new Error(`Missing room ${room.fi}-${room.ri}-${room.ci} in ${id}`);
    const [n, , t, beds = 0] = spec;
    return { ...room, n, t, beds };
  });
  const fixtures: Fixture[] = [];
  const collision: Collector = {
    col: [...layout.structural.col],
    surf: [...layout.structural.surf],
  };
  const seen = new Set<string>();
  const stacks = new Map<string, { room: Room; box: Box3 }>();
  for (const node of [...model(id).children]) {
    const info = partInfo(node, id);
    if (seen.has(info.id)) throw new Error(`Duplicate part ${info.id} in ${id}`);
    seen.add(info.id);
    const target = info.layer === 'up' ? up : info.layer === 'roof' ? roof : group;
    const part =
      info.kind === 'stove'
        ? stove(node)
        : info.model && hasModel(info.model)
          ? model(info.model)
          : node;
    if (part !== node) {
      part.position.copy(node.position);
      part.quaternion.copy(node.quaternion);
      part.scale.copy(node.scale);
    }
    target.add(part);
    if (!info.furniture) continue;
    const { room: roomId, placement, solid, sleeps } = info.furniture;
    const room = rooms.find((r) => [r.fi, r.ri, r.ci].join('-') === roomId);
    if (!room) throw new Error(`Unknown room ${roomId} for ${info.id} in ${id}`);
    const box = bounds(part);
    if (box.isEmpty()) throw new Error(`Empty fixture ${info.id} in ${id}`);
    fixtures.push({
      kind: info.kind,
      id: info.id,
      fi: room.fi,
      room: roomId,
      sleeps,
      x0: box.min.x,
      x1: box.max.x,
      z0: box.min.z,
      z1: box.max.z,
    });
    if (!solid) continue;
    if (['crate', 'barrel', 'sack'].includes(info.kind) && placement !== info.id) {
      const stack = stacks.get(placement);
      if (stack) stack.box.union(box);
      else stacks.set(placement, { room, box });
    } else addSolid(collision, room, box);
  }
  if (!fixtures.length) throw new Error('Missing fixtures in ' + id + '.glb');
  for (const { room, box } of stacks.values()) addSolid(collision, room, box);
  const { top, smoke, stair } = layout;
  const sleeps = fixtures.reduce((sum, fixture) => sum + fixture.sleeps, 0);
  return {
    data: { ...collision, rooms, fixtures, stair, smoke, top, sleeps },
    model: { group, roof, up },
  };
}
