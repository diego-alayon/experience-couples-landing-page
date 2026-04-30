import * as THREE from 'three';

export interface GLPlane {
  mesh: THREE.Mesh;
  locked?: boolean;
  syncToDOM: () => void;
}

interface GLContext {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  addPlane: (p: GLPlane) => void;
  removePlane: (p: GLPlane) => void;
}

let ctx: GLContext | null = null;

export function useGL(): GLContext {
  if (ctx) return ctx;
  if (typeof window === 'undefined') {
    // SSR guard — useGL must only be invoked client-side (onMounted).
    throw new Error('useGL() called during SSR');
  }

  const canvas = document.getElementById('gl') as HTMLCanvasElement | null;
  if (!canvas) throw new Error('useGL: #gl canvas not found in DOM');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();

  // Orthographic camera with frustum in CSS pixels: world units == screen px.
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1000, 1000);
  camera.position.z = 1;

  const planes = new Set<GLPlane>();

  const setSize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.left = -w / 2;
    camera.right = w / 2;
    camera.top = h / 2;
    camera.bottom = -h / 2;
    camera.updateProjectionMatrix();
  };
  setSize();
  window.addEventListener('resize', setSize);

  const tick = (): void => {
    for (const p of planes) {
      if (!p.locked) p.syncToDOM();
    }
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  ctx = {
    renderer,
    scene,
    camera,
    addPlane: (p) => {
      planes.add(p);
      scene.add(p.mesh);
    },
    removePlane: (p) => {
      planes.delete(p);
      scene.remove(p.mesh);
    },
  };
  return ctx;
}
