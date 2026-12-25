import * as T from 'three';
import { reduce } from './dom';
import { cam, view } from './state';

/* Walls between the camera and the person it follows sink until the person shows. */

/** Turns pixel x, pixel y and depth into a place in the town. */
const pixels = new T.Matrix4();
/** Vertical plane between the camera and the person: things with a negative distance are in front. */
const plane = new T.Vector4();
export const sinking = {
  sinkPixels: { value: pixels },
  sinkPlane: { value: plane },
  /** Everything in front and above this height is gone. */
  sinkHeight: { value: 1e9 },
};
/** What stays of a wall, in metres above the feet. Tables and the bar stay whole. */
const STUB = 1.2;
/** A wall starts to sink from here. */
const TOP = 4;
/** Leave things this close to the body in place. */
const MARGIN = 0.35;
/** Seconds for the walls to go down or up. */
const SINKING = 0.35;
/** Keep them down this long after the view is free, so they do not bounce. */
const HOLD = 0.6;
/** Points to see, from the feet of the body: hips, chest and head. */
const STANDING = [
  [0, 0.9, 0],
  [0, 1.3, 0],
  [0, 1.65, 0],
];
/** The table hides the hips of someone who eats. Show its far corners instead. */
const SEATED = [
  [-0.4, 1.2, 1],
  [0.4, 1.2, 1],
  [0, 1.65, 0],
];
/** Rays are only checked this often, in seconds. */
const CHECK = 0.1;
/** Metres around a building in which things can hide someone. */
const AROUND = 15;

/** Let the walls of the static town sink. While they stand every pixel stays the same. */
export function allowSinking(root: T.Object3D): void {
  const done = new Set<T.Material>();
  root.traverse((object) => {
    const mesh = object as T.Mesh;
    if (!mesh.isMesh) return;
    for (const material of [mesh.material].flat()) {
      if (material instanceof T.ShaderMaterial || done.has(material)) continue;
      done.add(material);
      const before = material.onBeforeCompile;
      material.onBeforeCompile = (shader, renderer) => {
        before.call(material, shader, renderer);
        Object.assign(shader.uniforms, sinking);
        shader.fragmentShader = shader.fragmentShader.replace(
          'void main() {',
          `uniform mat4 sinkPixels;
          uniform vec4 sinkPlane;
          uniform float sinkHeight;
          void main() {
            float sinkDepth = 1. / gl_FragCoord.w;
            vec4 sinkPlace = sinkPixels * vec4(gl_FragCoord.xy * sinkDepth, sinkDepth, 1.);
            if (sinkPlace.y > sinkHeight && dot(sinkPlace, sinkPlane) < 0.) discard;`,
        );
      };
      // Three compares only the source of onBeforeCompile, which is now the same for all.
      material.customProgramCacheKey = () => 'sink' + before.toString();
    }
  });
}

/** Triangles of the static town near `centre`. Hidden cutaway layers do not count. */
export function trianglesNear(root: T.Object3D, centre: T.Vector3) {
  const parts: { mesh: T.Mesh; points: Float32Array }[] = [];
  for (const object of root.children) {
    const mesh = object as T.Mesh;
    if (!mesh.isMesh || (object as T.InstancedMesh).isInstancedMesh || mesh.geometry.index)
      continue;
    const { array } = mesh.geometry.attributes.position;
    const near: number[] = [];
    for (let i = 0; i < array.length; i += 9)
      if (Math.hypot(array[i] - centre.x, array[i + 2] - centre.z) < AROUND)
        for (let k = 0; k < 9; k++) near.push(array[i + k]);
    if (near.length) parts.push({ mesh, points: new Float32Array(near) });
  }
  return parts;
}
export type Triangles = ReturnType<typeof trianglesNear>;

const ray = new T.Ray();
const [a, b, c, hit, point] = Array.from({ length: 5 }, () => new T.Vector3());

function hidden(parts: Triangles, target: T.Vector3): boolean {
  ray.origin.copy(target);
  ray.direction.copy(cam.position).sub(target);
  const distance = ray.direction.length();
  ray.direction.divideScalar(distance);
  return parts.some(({ mesh, points }) => {
    if (!mesh.visible) return false;
    for (let i = 0; i < points.length; i += 9) {
      a.fromArray(points, i);
      b.fromArray(points, i + 3);
      c.fromArray(points, i + 6);
      if (ray.intersectTriangle(a, b, c, false, hit)) {
        const far = hit.distanceTo(target);
        if (far > MARGIN && far < distance) return true;
      }
    }
    return false;
  });
}

let down = 0;
let hold = 0;
let wait = 0;

/** Keep a view to `body`. Its origin is between the feet. */
export function seeThrough(
  parts: Triangles,
  body: T.Object3D,
  seated: boolean,
  seconds: number,
): void {
  wait -= seconds;
  hold -= seconds;
  if (wait <= 0) {
    wait = CHECK;
    const points = seated ? SEATED : STANDING;
    const covered = points.filter(([x, y, z]) =>
      hidden(parts, body.localToWorld(point.set(x, y, z))),
    );
    // A leg behind a chair is fine. Once down, the walls stay until nothing is covered.
    if (covered.length > (down ? 0 : 1)) hold = HOLD;
  }
  const step = reduce ? 1 : seconds / SINKING;
  down = T.MathUtils.clamp(down + (hold > 0 ? step : -step), 0, 1);
  if (!down) {
    sinking.sinkHeight.value = 1e9;
    return;
  }
  cam.updateMatrixWorld();
  const { width, height } = view.rt;
  const [x, , , , , y] = cam.projectionMatrix.elements;
  pixels
    .set(2 / width / x, 0, -1 / x, 0, 0, 2 / height / y, -1 / y, 0, 0, 0, -1, 0, 0, 0, 0, 1)
    .premultiply(cam.matrixWorld);
  body.localToWorld(point.set(0, 0.95, 0));
  cam.getWorldDirection(hit).setY(0).normalize();
  plane.set(hit.x, 0, hit.z, MARGIN - hit.dot(point));
  sinking.sinkHeight.value = body.parent!.position.y + T.MathUtils.lerp(TOP, STUB, down);
}

export function raiseWalls(): void {
  down = hold = wait = 0;
  sinking.sinkHeight.value = 1e9;
}
