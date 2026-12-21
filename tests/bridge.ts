import { InstancedMesh, Matrix4, Vector3 } from 'three';
import { town } from '../src/app/state';

export function checkBridgeApproach() {
  const issues: string[] = [];
  const { root } = town.ctx;
  const matrix = new Matrix4();
  const centre = new Vector3();
  root.traverseVisible((part) => {
    if (!(part instanceof InstancedMesh)) return;
    // Check rocks and stumps separately from the low snowbanks along Main Street.
    if (!['DodecahedronGeometry', 'CylinderGeometry'].includes(part.geometry.type)) return;
    for (let i = 0; i < part.count; i++) {
      part.getMatrixAt(i, matrix);
      centre.setFromMatrixPosition(matrix).applyMatrix4(part.matrixWorld);
      if (centre.x > -19 && centre.x < 2 && Math.abs(centre.z - 13) < 2)
        issues.push(
          `Scenery on west bridge approach at ${centre.x.toFixed(1)}, ${centre.z.toFixed(1)}`,
        );
    }
  });
  return issues;
}
