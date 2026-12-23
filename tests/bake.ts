import {
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PointLight,
  Uint16BufferAttribute,
  Vector3,
} from 'three';
import { bake } from '../src/engine/bake';

export function checkBake(): string[] {
  const issues: string[] = [];
  const root = new Group();
  root.position.set(6, 2, -3);
  const roof = new Group();
  roof.userData.layer = 'roof';
  roof.rotation.y = Math.PI / 2;
  const up = new Group();
  up.userData.layer = 'up';
  root.add(roof, up);

  const material = new MeshBasicMaterial();
  const plane = new PlaneGeometry(2, 2);
  const packed = plane.clone();
  packed.setAttribute(
    'uv',
    new Uint16BufferAttribute([0, 65535, 65535, 65535, 0, 0, 65535, 0], 2, true),
  );
  const first = new Mesh(plane, material);
  const second = new Mesh(packed, material);
  second.position.x = 4;
  second.scale.setScalar(2);
  roof.add(first, second);

  // The same material on another floor must stay independent of the roof.
  const grouped = packed.clone();
  grouped.addGroup(0, 3, 0);
  grouped.addGroup(3, 3, 0);
  const floor = new Mesh(grouped, [material]);
  floor.layers.set(2);
  up.add(floor);
  // A lantern hangs on its light. Only the lantern is merged.
  const light = new PointLight();
  light.add(new Mesh(plane, material));
  root.add(light);

  root.updateMatrixWorld(true);
  const expected = [first, second].map((mesh) =>
    new Vector3(-1, 1, 0).applyMatrix4(mesh.matrixWorld),
  );
  const parts = bake(root);
  root.updateMatrixWorld(true);
  const roofs: Mesh[] = roof.userData.baked ?? [];
  const floors: Mesh[] = up.userData.baked ?? [];
  const meshes = root.children.filter((child) => child instanceof Mesh);
  if (parts !== 5 || meshes.length !== 4 || roofs.length !== 2 || floors.length !== 1)
    issues.push('bake lost or duplicated parts');
  if (light.parent !== root) issues.push('bake removed a light');
  if (roof.parent || up.parent) issues.push('bake kept emptied groups');
  for (const [i, source] of [plane, packed].entries()) {
    const uv = source.attributes.uv;
    const mesh = roofs.find((m) => m.geometry.attributes.uv.normalized === uv.normalized);
    if (!mesh || !meshes.includes(mesh) || mesh.material !== material) {
      issues.push('bake missing roof UV format ' + i);
      continue;
    }
    const { position, uv: result } = mesh.geometry.attributes;
    const point = new Vector3().fromBufferAttribute(position, 0).applyMatrix4(mesh.matrixWorld);
    if (point.distanceTo(expected[i]) > 1e-5 || position.count !== 6)
      issues.push('bake roof transform ' + i);
    if (result.array.constructor !== uv.array.constructor || result.getY(0) !== uv.getY(0))
      issues.push('bake roof UV values ' + i);
  }
  const upper = floors[0];
  if (
    !upper ||
    !meshes.includes(upper) ||
    upper.layers.mask !== floor.layers.mask ||
    !upper.geometry.attributes.uv.normalized ||
    upper.geometry.attributes.position.count !== 6
  )
    issues.push('bake upper floor groups');
  return issues;
}
