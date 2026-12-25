import * as T from 'three';
import type { BuildingPlace } from '../towns';
import { clearInside, openCutaway } from './buildings';
import { $, ease, reduce } from './dom';
import { onPlace } from './framing';
import { raiseWalls, seeThrough, trianglesNear, type Triangles } from './see-through';
import { cam, oc, state, town } from './state';
import { WK, walkStop } from './walk';

/* The camera stays with one person. The viewer still turns and zooms around them. */

export interface Followed {
  building: BuildingPlace;
  /** Stands between the feet, or lies down with the person. */
  body: T.Object3D;
  /** Floor of the building they are on, or null outside. */
  floor(): number | null;
  /** On a chair at a table. */
  isSeated(): boolean;
}

/** Angle from straight up. High over the open rooms, low under the porch roof. */
const INSIDE = 0.72;
const OUTSIDE = 1.25;
/** Turn away from the front of the house, to look between the porch posts and at the stairs. */
const SIDE = -0.4;
/** From straight above, the walls beside him could not sink out of the way. */
const STEEPEST = 0.35;
const DISTANCE = 8.5;
/** Further away he is a few pixels, and other houses get in between. */
const FURTHEST = 16;
/** Seconds of the flight to them and of a change between inside and outside. */
const FLIGHT = 1.2;
/** Seconds the camera trails behind. */
const LAG = 0.18;
/** A move this long in one frame is a jump of the clock. Cut instead of racing after them. */
const JUMP = 4;
/** With reduced motion the camera waits until they are this far from the middle. */
const STILL = 2.5;

interface Follow extends Followed {
  triangles: Triangles;
  /** Undefined until the first frame. */
  shownFloor?: number | null;
  /** Camera place around them. */
  around: T.Spherical;
  /** The flight to them. */
  start: { camera: T.Vector3; target: T.Vector3; age: number } | null;
  /** Change of the angle at the door. */
  tilt: { from: number; to: number; age: number } | null;
  speed: T.Vector3;
  last: T.Vector3;
}

let current: Follow | null = null;
const aim = new T.Vector3();
const offset = new T.Vector3();
const gap = new T.Vector3();
const push = new T.Vector3();

export const following = (person: Followed): boolean => current?.body === person.body;

export function startFollow({ building, body, floor, isSeated }: Followed): void {
  if (WK.on) walkStop();
  endFollow();
  clearInside(town);
  state.tw = null;
  const { x, y, z, ry } = building;
  current = {
    building,
    body,
    floor,
    isSeated,
    triangles: trianglesNear(town.scene, new T.Vector3(x, y, z)),
    around: new T.Spherical(DISTANCE, floor() === null ? OUTSIDE : INSIDE, ry + SIDE),
    start: { camera: cam.position.clone(), target: oc.target.clone(), age: 0 },
    tilt: null,
    speed: new T.Vector3(),
    last: body.localToWorld(new T.Vector3(0, 1, 0)),
  };
  oc.minDistance = 2;
  // Two fingers always slide a little while they zoom. That must not lose him.
  oc.enablePan = false;
  oc.addEventListener('start', stopTilt);
  $('residentFollow').setAttribute('aria-pressed', 'true');
}

/** Let go of the camera. Every other camera move calls this first. */
export function endFollow(): void {
  if (!current) return;
  current = null;
  raiseWalls();
  oc.enablePan = true;
  oc.maxDistance = 320;
  oc.minPolarAngle = 0;
  oc.removeEventListener('start', stopTilt);
  $('residentFollow').setAttribute('aria-pressed', 'false');
}

/** End it from the button. The roof closes, so step out of the house. */
export function stopFollow(): void {
  const inside = town.ins?.p;
  endFollow();
  if (inside) onPlace(inside.no);
}

function stopTilt(): void {
  if (current) current.tilt = null;
}

/** Pull `oc.target` to `aim` like a damped spring, so speed never changes at once. */
function trail(speed: T.Vector3, seconds: number): void {
  const pull = 2 / LAG;
  const fade = Math.exp(-pull * seconds);
  gap.copy(oc.target).sub(aim);
  push.copy(speed).addScaledVector(gap, pull).multiplyScalar(seconds);
  speed.addScaledVector(push, -pull).multiplyScalar(fade);
  oc.target.copy(aim).add(gap.add(push).multiplyScalar(fade));
}

/** Runs after the people have moved and before the frame is drawn. */
export function followTick(seconds: number): void {
  const now = current;
  if (!now) return;
  const { around, body, building, last, speed } = now;
  const floor = now.floor();
  const moved = floor !== now.shownFloor;
  if (moved) {
    const wasInside = now.shownFloor !== null;
    if (floor === null) clearInside(town);
    else openCutaway(town, building, floor);
    if (now.shownFloor !== undefined && wasInside !== (floor !== null)) {
      const from = around.phi;
      now.tilt = { from, to: floor === null ? OUTSIDE : INSIDE, age: 0 };
    }
    now.shownFloor = floor;
  }
  // He was drawn before the floor changed.
  body.parent!.visible = true;
  body.updateWorldMatrix(true, false);
  body.localToWorld(aim.set(0, 1, 0));
  const jump = aim.distanceTo(last) > JUMP;
  last.copy(aim);

  if (!now.start) around.setFromVector3(offset.copy(cam.position).sub(oc.target));
  if (now.tilt) {
    now.tilt.age += reduce ? FLIGHT : seconds;
    const { from, to, age } = now.tilt;
    around.phi = T.MathUtils.lerp(from, to, ease(age / FLIGHT));
    if (age >= FLIGHT) now.tilt = null;
  }
  offset.setFromSpherical(around);
  if (now.start && !reduce) {
    const { camera, target } = now.start;
    now.start.age += seconds;
    const k = ease(now.start.age / FLIGHT);
    oc.target.lerpVectors(target, aim, k);
    cam.position.lerpVectors(camera, offset.add(aim), k);
    cam.lookAt(oc.target);
    if (k < 1) return;
    now.start = null;
  } else {
    if (now.start || jump || (reduce && (moved || aim.distanceTo(oc.target) > STILL))) {
      now.start = null;
      oc.target.copy(aim);
      speed.set(0, 0, 0);
    } else if (!reduce) trail(speed, seconds);
    cam.position.copy(oc.target).add(offset);
  }
  oc.maxDistance = FURTHEST;
  oc.minPolarAngle = STEEPEST;
  oc.update();
  seeThrough(now.triangles, body, now.isSeated(), seconds);
}
