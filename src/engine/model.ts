import { Mesh, type Group } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { material } from './materials';

/** Blender material names are town palette keys. Keep the original matte and unlit shaders. */
export async function loadModel(url: string): Promise<Group> {
  const { scene } = await new GLTFLoader().loadAsync(url);
  scene.traverse((part) => {
    if (part instanceof Mesh) part.material = material(part.material.name);
  });
  return scene;
}
