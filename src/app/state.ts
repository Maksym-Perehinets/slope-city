/* Shared state of the page: the renderer, the camera and the open town. */
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as E from '../engine';
import type { TownState } from './types';

export type View = ReturnType<typeof E.view>;

/** Camera flight between two views. */
export interface Tween {
  p0: T.Vector3;
  t0: T.Vector3;
  P: T.Vector3;
  G: T.Vector3;
  s: number;
}

/** Built towns, by index in `towns`. */
export const S: TownState[] = [];

export const state = {
  /** Index of the open town, -1 before the first one opens. */
  cur: -1,
  /** Current camera flight. */
  tw: null as Tween | null,
  /** Index of the last chosen shot. */
  curShot: 0,
};

/** The open town. Valid after the first `open`. */
export const current = (): TownState => S[state.cur];

export let view: View;
export let cam: T.PerspectiveCamera;
export let oc: OrbitControls;

/** Start the renderer on the canvas. Returns false when WebGL does not work. */
export function initViewer(canvas: HTMLCanvasElement): boolean {
  try {
    view = E.view(canvas);
  } catch {
    return false;
  }
  if (!view) return false;
  cam = new T.PerspectiveCamera(58, 16 / 9, 0.3, 1400);
  oc = new OrbitControls(cam, view.r.domElement);
  oc.maxPolarAngle = Math.PI * 0.495;
  oc.minDistance = 2;
  oc.maxDistance = 320;
  oc.screenSpacePanning = false;
  view.size(384);
  return true;
}
