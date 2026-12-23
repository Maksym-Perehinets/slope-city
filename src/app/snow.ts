import * as T from 'three';
import type { TownCtx } from '../towns';

const radius = 18;
const count = 1800;

// Wrap only beyond the visible sphere so walking never drags flakes along.
function wrap(value: number, center: number) {
  return value - 2 * radius * Math.round((value - center) / (2 * radius));
}

export function snowfall(ctx: TownCtx) {
  // Capture overhangs and porches before baking removes the individual meshes.
  const cover = ctx.places.flatMap((p) =>
    p.kind === 'building' ? [new T.Box3().setFromObject(p.model.group)] : [],
  );
  for (const deck of ctx.wsurf ?? []) {
    const halfX = (Math.abs(deck.c) * deck.w + Math.abs(deck.s) * deck.d) / 2;
    const halfZ = (Math.abs(deck.s) * deck.w + Math.abs(deck.c) * deck.d) / 2;
    cover.push(
      new T.Box3(
        new T.Vector3(deck.x - halfX, deck.y, deck.z - halfZ),
        new T.Vector3(deck.x + halfX, deck.y + 5, deck.z + halfZ),
      ).expandByScalar(0.3),
    );
  }
  function sheltered(p: T.Vector3) {
    for (const { min, max } of cover)
      if (p.y <= max.y && p.x >= min.x && p.x <= max.x && p.z >= min.z && p.z <= max.z) return true;
    return false;
  }

  let seed = 547;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const flakes = Array.from({ length: count }, () => ({
    x: random() * 2 * radius,
    y: random() * 2 * radius,
    z: random() * 2 * radius,
    speed: 0.72 + random() * 0.55,
  }));
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(
    T.DynamicDrawUsage,
  );
  const geometry = new T.BufferGeometry().setAttribute('position', positions);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying float alpha;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.);
        float d = length(eye.xyz);
        alpha = .58 * smoothstep(.7, 2., d) * (1. - smoothstep(7., ${radius}.0, d));
        gl_PointSize = clamp(8. / max(d, 1.), 1., 2.);
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      varying float alpha;
      void main() { gl_FragColor = vec4(.86, .91, 1., alpha); }`,
  });
  const points = new T.Points(geometry, material);
  points.name = 'Snowfall';
  points.frustumCulled = false;
  points.visible = false;
  ctx.root.add(points);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const p = new T.Vector3();
  return (camera: T.Vector3, t: number, enabled: boolean) => {
    points.visible = enabled && !motion.matches && !sheltered(camera);
    if (!points.visible) return;
    let n = 0;
    for (const f of flakes) {
      p.set(
        wrap(f.x + 0.21 * t + 0.23 * Math.sin(f.z + t * f.speed), camera.x),
        wrap(f.y - t * f.speed, camera.y),
        wrap(f.z + 0.07 * t, camera.z),
      );
      if (p.distanceToSquared(camera) >= radius * radius || sheltered(p)) continue;
      positions.setXYZ(n++, p.x, p.y, p.z);
    }
    geometry.setDrawRange(0, n);
    positions.needsUpdate = true;
  };
}
