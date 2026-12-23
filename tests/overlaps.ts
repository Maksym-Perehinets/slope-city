import {
  Box3,
  DoubleSide,
  InstancedMesh,
  Mesh,
  Ray,
  Scene,
  Triangle,
  Vector3,
  type Material,
  type Object3D,
  type Texture,
} from 'three';
import known from './known-overlaps.txt?raw';
import { grp, pl } from '../src/engine/geometry';
import { material } from '../src/engine/materials';
import type { BuildingPlace, Place, TownCtx } from '../src/towns';

// Metres. Allow float32 export noise without merging millimetre-spaced layers.
const epsilon = 0.00005;
const texel = 1 / 16;
interface Face {
  points: Vector3[];
  normal: Vector3;
  box: Box3;
  part: Object3D;
  site?: BuildingPlace;
  material: Material & { map?: Texture };
  index: number;
  name: string;
}

function faces({ places, root }: Pick<TownCtx, 'root' | 'places'>) {
  const sites = new Map<Object3D, BuildingPlace>();
  for (const p of places) if (p.kind === 'building') sites.set(p.model.group, p);
  const result: Face[] = [];
  root.traverseVisible((mesh) => {
    if (!(mesh instanceof Mesh) || mesh instanceof InstancedMesh) return;
    let part: Object3D = mesh;
    let site: BuildingPlace | undefined;
    for (let p: Object3D | null = mesh; p; p = p.parent) {
      if (p.userData.hpKind) part = p;
      site ??= sites.get(p);
    }
    const g = mesh.geometry;
    const name = mesh.name || g.type + '@' + coordinates(mesh.getWorldPosition(new Vector3()));
    const vertices = Array.from({ length: g.attributes.position.count }, (_, i) =>
      new Vector3().fromBufferAttribute(g.attributes.position, i).applyMatrix4(mesh.matrixWorld),
    );
    const groups = Array.isArray(mesh.material)
      ? g.groups
      : [{ start: 0, count: g.index?.count ?? vertices.length, materialIndex: 0 }];
    for (const group of groups) {
      const mat = Array.isArray(mesh.material)
        ? mesh.material[group.materialIndex ?? 0]
        : mesh.material;
      if (!mat.visible || !mat.depthTest || !mat.depthWrite || mat.polygonOffset) continue;
      for (let i = group.start; i < group.start + group.count; i += 3) {
        const points = [i, i + 1, i + 2].map((j) => vertices[g.index?.getX(j) ?? j]);
        const normal = Triangle.getNormal(points[0], points[1], points[2], new Vector3());
        if (normal.lengthSq())
          result.push({
            points,
            normal,
            box: new Box3().setFromPoints(points),
            part,
            site,
            material: mat,
            index: i / 3,
            name,
          });
      }
    }
  });
  return result;
}

// Clip against the three edge half-planes, also used for projected wall fixtures.
function clip(a: Face, polygon: Vector3[]) {
  for (let i = 0; i < 3; i++) {
    const start = a.points[i];
    const inward = a.normal.clone().cross(a.points[(i + 1) % 3].clone().sub(start));
    const next: Vector3[] = [];
    let prev = polygon[polygon.length - 1];
    let d = inward.dot(prev.clone().sub(start));
    for (const p of polygon) {
      const e = inward.dot(p.clone().sub(start));
      if ((d < 0 && e >= 0) || (d >= 0 && e < 0)) next.push(prev.clone().lerp(p, d / (d - e)));
      if (e >= 0) next.push(p);
      prev = p;
      d = e;
    }
    if (next.length < 3) return;
    polygon = next;
  }
  let area = 0;
  const point = new Vector3();
  for (let i = 2; i < polygon.length; i++) {
    const triangle = new Triangle(polygon[0], polygon[i - 1], polygon[i]);
    const size = triangle.getArea();
    point.addScaledVector(triangle.getMidpoint(new Vector3()), size);
    area += size;
  }
  if (area < 0.00001) return;
  point.divideScalar(area);
  return { area, point, polygon };
}

function* cells(box: Box3) {
  const { min, max } = box;
  for (let x = Math.floor(min.x / 2); x <= max.x / 2; x++)
    for (let y = Math.floor(min.y / 2); y <= max.y / 2; y++)
      for (let z = Math.floor(min.z / 2); z <= max.z / 2; z++) yield x + ',' + y + ',' + z;
}

function clear(grid: Map<string, Face[]>, point: Vector3, eye: Vector3) {
  const ray = new Ray(point, eye.clone().sub(point).normalize());
  const bounds = new Box3().setFromPoints([point, eye]);
  const hit = new Vector3();
  const distance = point.distanceTo(eye);
  for (const key of cells(bounds)) {
    for (const f of grid.get(key) ?? []) {
      if (!bounds.intersectsBox(f.box)) continue;
      const [a, b, c] = f.points;
      if (
        ray.intersectTriangle(a, b, c, false, hit) &&
        hit.distanceTo(point) > epsilon &&
        hit.distanceTo(point) < distance
      )
        return false;
    }
  }
  return true;
}

function cameras(place: Place) {
  if (place.kind !== 'building') return [];
  const { o, data, model } = place;
  const eyes = data.rooms.map((r) => new Vector3((r.x0 + r.x1) / 2, r.y + 1.6, (r.z0 + r.z1) / 2));
  for (const v of [-1, 1])
    for (const y of [1.6, data.top + 2]) {
      eyes.push(new Vector3(v * (o.w / 2 + 5), y, 0), new Vector3(0, y, v * (o.d / 2 + 5)));
    }
  return eyes.map((p) => p.applyMatrix4(model.group.matrixWorld));
}

interface Contact {
  a: Face;
  b: Face;
  point: Vector3;
  reason: string;
  area: number;
}

function surfaceContact(a: Face, b: Face): Contact | undefined {
  const dot = a.normal.dot(b.normal);
  if (
    Math.abs(dot) < 0.999999 ||
    (dot < 0 && a.material.side !== DoubleSide && b.material.side !== DoubleSide)
  )
    return;
  if (!b.points.every((p) => Math.abs(a.normal.dot(p.clone().sub(a.points[0]))) < epsilon)) return;
  const hit = clip(a, b.points);
  if (!hit || hit.area < 0.0001) return;
  const duplicate = a.points.every((p) => b.points.some((v) => p.distanceTo(v) < epsilon));
  if (!duplicate) {
    // Require room for a texel at the sample. Ignore slivers along trim.
    if (
      hit.polygon.some((p, i) => {
        const edge = p.clone().sub(hit.polygon[(i + 1) % hit.polygon.length]);
        return (
          edge.length() > epsilon &&
          edge.normalize().cross(hit.point.clone().sub(p)).length() < texel / 2 - epsilon
        );
      })
    )
      return;
  }
  return {
    a,
    b,
    area: hit.area,
    point: hit.point,
    reason: duplicate ? 'duplicate' : 'coplanar',
  };
}

function surfaces(all: Face[], ctx: Pick<TownCtx, 'places' | 'H'>) {
  const hits: Contact[] = [];
  const grid = new Map<string, Face[]>();
  for (const a of all) {
    const box = a.box.clone().expandByScalar(epsilon);
    const seen = new Set<Face>();
    for (const key of cells(box)) {
      let cell = grid.get(key);
      if (!cell) grid.set(key, (cell = []));
      for (const b of cell) {
        if (!(a.material.map || b.material.map) || !box.intersectsBox(b.box) || seen.has(b))
          continue;
        seen.add(b);
        const contact = surfaceContact(a, b);
        if (contact) hits.push(contact);
      }
      cell.push(a);
    }
  }
  // Trace only after indexing all possible blockers, including plain surfaces.
  const eyes = new Map(ctx.places.map((p) => [p, cameras(p)]));
  return hits.filter(({ a, b, point }) => {
    const site = a.site ?? b.site;
    const normal = a.material.side === DoubleSide ? b.normal : a.normal;
    const twoSided = a.material.side === DoubleSide && b.material.side === DoubleSide;
    if (!site) {
      if (point.y < ctx.H(point.x, point.z)) return false;
      return (
        clear(grid, point, point.clone().add(normal)) ||
        (twoSided && clear(grid, point, point.clone().sub(normal)))
      );
    }
    return eyes.get(site)!.some((eye) => {
      const side = normal.dot(eye.clone().sub(point));
      return (twoSided ? Math.abs(side) : side) > 0.1 && clear(grid, point, eye);
    });
  });
}

const mounted = new Set([
  'hooks',
  'pots',
  'notice',
  'rifles',
  'picture',
  'snowshoes',
  'saddles',
  'antlers',
  'clock',
]);
function fixtures(all: Face[], { places }: TownCtx, issues: string[]) {
  const hits: Contact[] = [];
  for (const site of places) {
    if (site.kind !== 'building') continue;
    const center = site.model.group.getWorldPosition(new Vector3());
    const building = all.filter((f) => f.site === site);
    const curtain = site.o.curt && material(site.o.curt);
    const shutter = site.o.shut && material(site.o.shut);
    const panels = building.filter((f) => {
      if (f.part.userData.hpKind !== 'shell' || Math.abs(f.normal.y) > 0.01) return false;
      const inside = f.normal.dot(center.clone().sub(f.points[0])) > 0;
      if (f.part.name.endsWith('Windows')) return true;
      if (f.material === (inside ? curtain : shutter)) {
        // Wide panel faces only. Ignore the narrow sides and rail ends.
        return new Triangle(f.points[0], f.points[1], f.points[2]).getArea() > 0.08;
      }
      return false;
    });
    const objects = building.filter((f) => mounted.has(f.part.userData.hpKind));
    if (!panels.some((f) => f.part.name.endsWith('Windows')) || !objects.length)
      issues.push(site.n + ' missing window or fixture geometry');
    // The local +Z axis points into the room. Include projecting items like pots
    // and saddles, but reject other walls and fixtures well away from the pane.
    for (const a of panels) {
      const nearby = a.box.clone().expandByScalar(0.5);
      for (const b of objects) {
        if (a.normal.dot(b.normal) < 0.01 || !nearby.intersectsBox(b.box)) continue;
        if (b.part.getWorldDirection(new Vector3()).dot(a.normal) < 0.99) continue;
        const ds = b.points.map((p) => a.normal.dot(p.clone().sub(a.points[0])));
        if (Math.min(...ds) > 0.5 || Math.max(...ds) < -0.15) continue;
        const hit = clip(
          a,
          b.points.map((p, i) => p.clone().addScaledVector(a.normal, -ds[i])),
        );
        if (hit)
          hits.push({
            a,
            b,
            area: hit.area,
            point: hit.point,
            reason:
              a.material === curtain ? 'curtain' : a.material === shutter ? 'shutter' : 'window',
          });
      }
    }
  }
  return hits;
}

function coordinates(point: Vector3) {
  return point
    .toArray()
    .map((n) => n.toFixed(2))
    .join(',');
}

function report(hits: Contact[]) {
  const pairs = new Map<string, Contact[]>();
  for (const hit of hits) {
    const { a, b, reason } = hit;
    const fixture = ['window', 'curtain', 'shutter'].includes(reason);
    const site = a.site?.n ?? b.site?.n ?? 'Town';
    const pair = [site, reason, a.name, fixture ? b.part.name : b.name].join(' | ');
    let group = pairs.get(pair);
    if (!group) pairs.set(pair, (group = []));
    group.push(hit);
  }
  const results = new Map<string, string>();
  for (const [pair, group] of pairs) {
    const area = group.reduce((sum, h) => sum + h.area, 0);
    const { a, b, point } = group[0];
    const key = [pair, coordinates(point), group.length, area.toFixed(4)].join(' | ');
    results.set(key, 'triangles ' + a.index + ' and ' + b.index);
  }
  return results;
}

function controls(issues: string[]) {
  const root = new Scene();
  const parent = grp(root, 3, 2, -1, 0.37);
  const mat = material('plank:#6a4a30');
  const a = pl(1, 1, mat);
  const b = a.clone();
  parent.add(a, b);
  function expect(label: string, reason?: string) {
    root.updateMatrixWorld(true);
    const places: Place[] = [];
    const hits = surfaces(faces({ root, places }), { places, H: () => 0 });
    if (reason ? !hits.length || hits.some((h) => h.reason !== reason) : hits.length)
      issues.push('Overlap control failed: ' + label);
  }
  expect('same texture on duplicate faces', 'duplicate');
  b.position.x = 0.4;
  expect('partial intersection', 'coplanar');
  b.position.x = 1;
  expect('shared edge');
  b.position.set(0, 0, 0.002);
  expect('separate layers');
  b.position.z = 0;
  b.rotation.y = Math.PI;
  expect('opposed join');
  b.rotation.y = 0;
  b.material = mat.clone();
  b.material.polygonOffset = true;
  b.material.polygonOffsetUnits = 1;
  expect('depth-biased overlay');
  b.material = a.material;
  const cover = a.clone();
  cover.position.z = 0.01;
  parent.add(cover);
  expect('covered seam');
}

export function checkOverlaps(ctx: TownCtx) {
  const issues: string[] = [];
  controls(issues);
  const buildings = ctx.places.filter((p) => p.kind === 'building').length;
  if (buildings !== 15) issues.push('Expected 15 buildings for overlap QA, found ' + buildings);
  const all = faces(ctx);
  const results = report([...surfaces(all, ctx), ...fixtures(all, ctx, issues)]);
  const pending = new Set(known.split(/\r?\n/).filter((line) => line && !line.startsWith('#')));
  for (const [key, details] of results) {
    if (!pending.delete(key)) issues.push('New or changed overlap | ' + key + ' | ' + details);
  }
  for (const key of pending) issues.push('Recheck resolved or changed overlap | ' + key);
  console.log(
    `Overlap QA: ${buildings} buildings and town, ${results.size} contact groups. See tests/known-overlaps.txt for outstanding issues.`,
  );
  return issues;
}
