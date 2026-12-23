import { Box3, Group, Mesh, Vector3, type BufferGeometry } from 'three';
import { checkOverlaps } from './overlaps';
import { fence } from '../src/engine/props';
import { model } from '../src/engine/model';
import town from '../src/towns/hollow-pine/town';
import type { TownCtx } from '../src/towns';

// Approximate world centres in metres. Labels are only for diagnostics.
type Site = [label: string, x: number, y: number, z: number];
const sites: Record<string, Site[]> = {
  'livery-sleigh': [['livery', -23.2, 4, 27]],
  'livery-trough': [['livery', -25.2, 3.7, 15.4]],
  outhouse: [
    ['store', -54.05, 6.6, -33.98],
    ['doctor', -45.43, 5.6, -6.68],
    ['saloon', -13.47, 6.1, -47.98],
    ['smithy', -10.98, 5.1, -25.81],
    ['Widow Carr', -1.1, 3.6, 19.81],
    ['Swede Pete', -83.65, 20.6, -49.1],
  ],
  'pine-knot-lamp': [
    ['lodge porch', -42.26, 9.93, -49.35],
    ['store porch', -41.17, 8.6, -34],
    ['sheriff porch', -37.86, 8.1, -17.88],
    ['saloon porch', -28.96, 8.63, -51.09],
    ['chapel porch', 35.9, 8.33, 19.49],
    ['covered bridge', 22.23, 5.28, 13],
    ['mine', -88.71, 28.9, -59.4],
    ['west street -60', -41.64, 9.28, -60],
    ['east street -60', -30.3, 8.64, -60],
    ['west street -47', -40.74, 9.58, -47],
    ['east street -47', -29.4, 8.08, -47],
    ['west street -34', -38.69, 8.58, -34],
    ['east street -34', -27.35, 7.58, -34],
    ['west street -21', -35.68, 8.08, -21],
    ['east street -21', -24.34, 7.11, -21],
    ['west street -8', -32.05, 7.58, -8],
    ['east street -8', -20.71, 6.58, -8],
    ['west street 5', -28.17, 7.08, 5],
    ['east street 5', -16.83, 6.1, 5],
    ['west street 18', -24.45, 6.56, 18],
    ['east street 18', -13.11, 5.58, 18],
  ],
  'pine-knot-woodpile': [
    ['store', -48.4, 6, -25.5],
    ['sheriff', -44.2, 5.2, -11.7],
    ['doctor', -40.1, 4.8, -0.5],
    ['school', -38.3, 4.2, 13.2],
    ['saloon', -18.6, 5.5, -58.9],
    ['assay', -20.1, 5, -43.8],
    ['smithy', -16.5, 4.5, -33],
    ['bunkhouse', -11.9, 4, -21],
    ['Widow Carr', -5.5, 3, 14.4],
    ['Olsens', -65.9, 11, -17.1],
    ['Swede Pete', -80.2, 20, -43.8],
    ['chapel', 46, 5.5, 17.1],
  ],
};

export const siteCounts = Object.fromEntries(
  Object.entries(sites).map(([id, expected]) => [id, expected.length]),
);
export let issues = ['Town placement check did not run'];

function checkSites({ root }: TownCtx, id: string, expected: Site[]) {
  // Three clones share geometry with the GLB template until the static bake.
  const parts = new Map<BufferGeometry, number>();
  model(id).traverseVisible((part) => {
    if (part instanceof Mesh && part.geometry.attributes.position.count > 0)
      parts.set(part.geometry, (parts.get(part.geometry) ?? 0) + 1);
  });
  if (!parts.size) throw new Error(id + ' has no geometry');
  // Allow for separate meshes on the 2.4 m shed and the 5 m sleigh with its shafts.
  const radius = { outhouse: 1.5, 'livery-sleigh': 2.5 }[id] ?? 1;
  const remaining = expected.map(() => new Map(parts));
  root.traverseVisible((part) => {
    if (!(part instanceof Mesh) || !parts.has(part.geometry)) return;
    const center = new Box3()
      .setFromBufferAttribute(part.geometry.attributes.position)
      .applyMatrix4(part.matrixWorld)
      .getCenter(new Vector3());
    const index = expected.findIndex(
      ([, x, y, z]) => Math.hypot(center.x - x, center.y - y, center.z - z) < radius,
    );
    if (index < 0) {
      issues.push(
        id +
          ' unexpected geometry at ' +
          center
            .toArray()
            .map((n) => n.toFixed(1))
            .join(', '),
      );
      return;
    }
    const counts = remaining[index];
    counts.set(part.geometry, counts.get(part.geometry)! - 1);
  });
  remaining.forEach((counts, i) => {
    const values = [...counts.values()];
    const site = id + ' at ' + expected[i][0];
    if (values.some((n) => n > 0)) issues.push(site + ' missing geometry');
    if (values.some((n) => n < 0)) issues.push(site + ' duplicate geometry');
  });
}

function checkSlopingRails() {
  const section = new Group();
  fence(section, (x) => x, [
    [0, 0],
    [2, 0],
  ]);
  const bounds = section.children.map((part) => new Box3().setFromObject(part));
  const [start, end, ...rails] = bounds;
  for (const rail of rails) {
    if (!rail.intersectsBox(start) || !rail.intersectsBox(end))
      issues.push('Sloping fence rail misses a post');
  }
}

const build = town.build;
town.build = function (ctx) {
  build.call(this, ctx);
  ctx.root.updateMatrixWorld(true);
  issues = [];
  const doorway = new Vector3(-21.75, 5.9, -26.24);
  if (!ctx.lamps.some(({ l }) => l.position.distanceTo(doorway) < 0.1))
    issues.push('Missing smithy firelight');
  for (const part of ctx.root.children) {
    if (part instanceof Mesh && part.position.distanceTo(doorway) < 0.1)
      issues.push('Unexpected mesh floating in the smithy doorway');
  }
  checkSlopingRails();
  issues.push(...checkOverlaps(ctx));
  for (const [id, expected] of Object.entries(sites)) checkSites(ctx, id, expected);
};
