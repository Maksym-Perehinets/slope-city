import { Box3, Group, Mesh, Vector3, type Object3D } from 'three';
import type { Box, Interior, Room } from '../../engine/types';
import type { Collector } from '../../interior/collision';
import { material } from '../../engine/materials';
import { model, hasModel } from '../../engine/model';
import { R } from '../../engine/random';

interface Layout {
  rooms: Omit<Room, 'n' | 't' | 'beds'>[];
  structural: Collector;
  smoke: number[][];
  top: number;
  stair: (Box & { h: number }) | null;
  draws: number;
  textures: string[];
}

const layouts = import.meta.glob<Layout>('./assets/*.json', { eager: true, import: 'default' });

export interface Fixture extends Box {
  kind: string;
  id: string;
  fi: number;
  sleeps: number;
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

function solid({ col, surf }: Collector, room: Room, box: Box3) {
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

export function authoredBuilding(interior: Interior): Group {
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
  const root = new Group(),
    roof = new Group(),
    up = new Group();
  root.add(roof, up);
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
    const {
      hpLayer,
      hpKind,
      hpId,
      hpRoom,
      hpSolid,
      hpSleeps = 0,
      hpModel,
      hpPlacement,
    } = node.userData;
    if (!hpId || !hpKind || seen.has(hpId) || !['ground', 'roof', 'up'].includes(hpLayer))
      throw new Error('Invalid building node in ' + id + ': ' + node.name);
    seen.add(hpId);
    const target = hpLayer === 'up' ? up : hpLayer === 'roof' ? roof : root;
    const part =
      hpKind === 'stove' ? stove(node) : hpModel && hasModel(hpModel) ? model(hpModel) : node;
    if (part !== node) {
      part.position.copy(node.position);
      part.quaternion.copy(node.quaternion);
      part.scale.copy(node.scale);
    }
    target.add(part);
    if (!hpRoom) continue;
    const room = rooms.find((r) => [r.fi, r.ri, r.ci].join('-') === hpRoom);
    if (!room) throw new Error(`Unknown room ${hpRoom} for ${hpId} in ${id}`);
    const box = bounds(part);
    if (box.isEmpty()) throw new Error(`Empty fixture ${hpId} in ${id}`);
    fixtures.push({
      kind: hpKind,
      id: hpId,
      fi: room.fi,
      sleeps: hpSleeps,
      x0: box.min.x,
      x1: box.max.x,
      z0: box.min.z,
      z1: box.max.z,
    });
    // The bake removes meshes. Preserve sleeping capacity on the building.
    root.userData.sleeps = (root.userData.sleeps ?? 0) + hpSleeps;
    if (!hpSolid) continue;
    if (['crate', 'barrel', 'sack'].includes(hpKind) && hpPlacement !== hpId) {
      const stack = stacks.get(hpPlacement);
      if (stack) stack.box.union(box);
      else stacks.set(hpPlacement, { room, box });
    } else solid(collision, room, box);
  }
  if (!fixtures.length) throw new Error('Missing fixtures in ' + id + '.glb');
  for (const { room, box } of stacks.values()) solid(collision, room, box);
  const { top, smoke, stair } = layout;
  Object.assign(root.userData, {
    ...collision,
    rooms,
    fixtures,
    top,
    smoke,
    stair,
    L: { roof, up },
  });
  return root;
}
