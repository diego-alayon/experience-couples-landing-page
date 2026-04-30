import * as THREE from 'three';

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Cover-fit + subtle inner zoom (uProgress) + vertical shutter close
// (uClip 0 = open, 1 = top and bottom edges meet at center). The
// carousel controls uOpacity for neighbor falloff; the click-to-open
// transition drives uClip on side slides instead of fading them.
const FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex;
  uniform vec2 uPlaneSize;
  uniform vec2 uImageSize;
  uniform float uOpacity;
  uniform float uProgress;
  uniform float uClip;
  varying vec2 vUv;

  void main() {
    float planeAspect = uPlaneSize.x / uPlaneSize.y;
    float imageAspect = uImageSize.x / uImageSize.y;
    // Cover-fit: when the image is wider than the plane (imageAspect
    // > planeAspect) we crop the X axis (ratio.x < 1, ratio.y = 1);
    // when taller, we crop the Y axis. Aspect of the rendered image
    // is always preserved — only the visible section changes.
    vec2 ratio = vec2(
      min(planeAspect / imageAspect, 1.0),
      min(imageAspect / planeAspect, 1.0)
    );
    vec2 uv = vec2(
      vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
      vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
    );
    vec2 c = vec2(0.5);
    uv = (uv - c) * (1.0 - 0.1 * uProgress) + c;
    vec4 color = texture2D(uTex, uv);

    // Slight overshoot past 0.5 so uClip = 1 fully closes (otherwise
    // the smoothstep leaves a 1-pixel alpha=0.25 band at vUv.y = 0.5).
    float halfClip = uClip * 0.501;
    float top = smoothstep(halfClip - 0.001, halfClip + 0.001, vUv.y);
    float bot = smoothstep(halfClip - 0.001, halfClip + 0.001, 1.0 - vUv.y);
    float clipMask = top * bot;

    gl_FragColor = vec4(color.rgb, color.a * uOpacity * clipMask);
  }
`;

export interface MediaPlaneUniforms {
  uTex: { value: THREE.Texture | null };
  uProgress: { value: number };
  uOpacity: { value: number };
  uClip: { value: number };
  uPlaneSize: { value: THREE.Vector2 };
  uImageSize: { value: THREE.Vector2 };
}

export class MediaPlane {
  mesh: THREE.Mesh;
  el: HTMLElement | null;
  uniforms: MediaPlaneUniforms;
  locked = false;
  ready: Promise<void>;

  private geometry: THREE.PlaneGeometry;
  private material: THREE.ShaderMaterial;

  constructor(src: string, el: HTMLElement | null = null) {
    this.el = el;
    this.geometry = new THREE.PlaneGeometry(1, 1);
    this.uniforms = {
      uTex: { value: null },
      uProgress: { value: 0 },
      uOpacity: { value: 1 },
      uClip: { value: 0 },
      uPlaneSize: { value: new THREE.Vector2(1, 1) },
      uImageSize: { value: new THREE.Vector2(1, 1) },
    };
    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms as unknown as Record<string, THREE.IUniform>,
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
    });
    this.mesh = new THREE.Mesh(this.geometry, this.material);

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    this.ready = new Promise((resolve, reject) => {
      loader.load(
        src,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = false;
          this.uniforms.uTex.value = tex;
          const img = tex.image as { width: number; height: number };
          this.uniforms.uImageSize.value.set(img.width, img.height);
          resolve();
        },
        undefined,
        (err) => reject(err)
      );
    });
  }

  // Carousel mode: el = null, position/scale set externally.
  // DOM-bound mode: el != null and !locked, sync rect → mesh every frame.
  syncToDOM = (): void => {
    if (this.locked || !this.el) return;
    const r = this.el.getBoundingClientRect();
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.mesh.scale.set(r.width, r.height, 1);
    this.mesh.position.set(
      r.left + r.width / 2 - w / 2,
      -(r.top + r.height / 2) + h / 2,
      0
    );
    this.uniforms.uPlaneSize.value.set(r.width, r.height);
  };

  setTarget(el: HTMLElement | null): void {
    this.el = el;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
    if (this.uniforms.uTex.value) this.uniforms.uTex.value.dispose();
  }
}
