/* Gobelet en 3D (Three.js) : la zone d'impression (canvas 1200 × 520) est enroulée autour de la paroi.
   Faire glisser pour tourner, flèches du clavier, rotation automatique optionnelle. */
import * as THREE from 'three';
import { COLORS, type ColorId, type FormatId } from '../config';

const DIMS: Record<FormatId, { top: number; bottom: number; height: number }> = {
  '18': { top: 1, bottom: 0.72, height: 1.5 },
  '10': { top: 0.9, bottom: 0.68, height: 1.12 },
};
/** Rotation qui met le centre de la face avant (u = 0,25) ou arrière (u = 0,75) face à la caméra. */
export const FACE_ANGLE = { avant: -Math.PI / 2, arriere: Math.PI / 2 };

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, 'rgba(10,31,77,.35)');
  grd.addColorStop(1, 'rgba(10,31,77,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export class CupViewer {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  private cup = new THREE.Group();
  private wallMat: THREE.MeshStandardMaterial;
  private innerMat: THREE.MeshStandardMaterial;
  private rimMat: THREE.MeshStandardMaterial;
  private texture: THREE.CanvasTexture | null = null;
  private target = FACE_ANGLE.avant;
  private angle = FACE_ANGLE.avant;
  private auto = false;
  private drag: { x: number; a: number } | null = null;
  private raf = 0;
  private ro: ResizeObserver;
  private dirty = true;
  private format: FormatId = '18';
  /** Appelé quand l'utilisateur fait tourner le gobelet à la main. */
  onUserRotate?: () => void;

  constructor(private host: HTMLElement, opts: { auto?: boolean; tilt?: number } = {}) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    host.appendChild(this.renderer.domElement);
    Object.assign(this.renderer.domElement.style, { width: '100%', height: '100%', display: 'block', touchAction: 'pan-y', cursor: 'grab' });

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xc9d3e6, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 1.9);
    key.position.set(-3, 4, 5); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0xdfe8ff, 0.8);
    rim.position.set(4, 2, -3); this.scene.add(rim);

    this.wallMat = new THREE.MeshStandardMaterial({ roughness: 0.48, metalness: 0 });
    this.innerMat = new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.BackSide });
    this.rimMat = new THREE.MeshStandardMaterial({ roughness: 0.6 });
    this.scene.add(this.cup);
    this.auto = !!opts.auto;
    this.camera.position.set(0, 1.15 + (opts.tilt ?? 0), 6.1);
    this.build();

    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.down);
    window.addEventListener('pointermove', this.move);
    window.addEventListener('pointerup', this.up);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
    this.loop();
  }

  /** Paroi (avec le design), intérieur, café, rebord et fond, selon le format. */
  private build() {
    this.cup.clear();
    const d = DIMS[this.format];
    const pts = [new THREE.Vector2(d.bottom, 0), new THREE.Vector2(d.top, d.height)];
    const wall = new THREE.LatheGeometry(pts, 128);
    this.cup.add(new THREE.Mesh(wall, this.wallMat));
    const inner = new THREE.LatheGeometry([new THREE.Vector2(d.bottom * 0.97, 0.04), new THREE.Vector2(d.top * 0.975, d.height)], 96);
    this.cup.add(new THREE.Mesh(inner, this.innerMat));
    const coffeeY = d.height * 0.86, coffeeR = d.bottom + (d.top - d.bottom) * 0.86;
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(coffeeR * 0.97, 64), new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.25 }));
    coffee.rotation.x = -Math.PI / 2; coffee.position.y = coffeeY; this.cup.add(coffee);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(d.top, 0.028, 12, 128), this.rimMat);
    lip.rotation.x = Math.PI / 2; lip.position.y = d.height; this.cup.add(lip);
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(d.bottom, 64), this.rimMat);
    bottom.rotation.x = Math.PI / 2; this.cup.add(bottom);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(d.top * 3, d.top * 1.4), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.01; this.cup.add(shadow);
    this.cup.position.y = -d.height / 2 + 0.55;
    this.camera.lookAt(0, 0.5, 0);
    this.dirty = true;
  }

  setFormat(f: FormatId) { if (f !== this.format) { this.format = f; this.build(); } }

  setColor(c: ColorId) {
    this.innerMat.color.set(COLORS[c].inner);
    this.rimMat.color.set(COLORS[c].hex);
    this.dirty = true;
  }

  /** Source du design : un canvas 2D (rendu Fabric). Appeler refresh() quand il change. */
  setSource(canvas: HTMLCanvasElement) {
    if (this.texture?.image === canvas) { this.refresh(); return; }
    this.texture?.dispose();
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.wallMat.map = this.texture;
    this.wallMat.needsUpdate = true;
    this.dirty = true;
  }
  refresh() { if (this.texture) { this.texture.needsUpdate = true; this.dirty = true; } }

  face(f: 'avant' | 'arriere') { this.auto = false; this.target = this.nearest(FACE_ANGLE[f]); }
  turn(step: number) { this.auto = false; this.target += step; }
  reset() { this.auto = false; this.target = this.nearest(FACE_ANGLE.avant); }
  setAuto(on: boolean) { this.auto = on; }
  get isAuto() { return this.auto; }
  /** Image du gobelet (miniature du panier). */
  snapshot(w = 360) {
    this.renderer.render(this.scene, this.camera);
    const src = this.renderer.domElement, c = document.createElement('canvas');
    c.width = w; c.height = Math.round(w * src.height / src.width);
    const g = c.getContext('2d')!;
    g.fillStyle = '#EEF2FB'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(src, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85);
  }

  private nearest(a: number) {
    const k = Math.round((this.angle - a) / (2 * Math.PI));
    return a + k * 2 * Math.PI;
  }
  private down = (e: PointerEvent) => { this.drag = { x: e.clientX, a: this.target }; this.auto = false; this.renderer.domElement.style.cursor = 'grabbing'; this.onUserRotate?.(); };
  private move = (e: PointerEvent) => {
    if (!this.drag) return;
    this.target = this.drag.a + (e.clientX - this.drag.x) * 0.011;
  };
  private up = () => { if (this.drag) { this.drag = null; this.renderer.domElement.style.cursor = 'grab'; } };

  private resize() {
    const w = this.host.clientWidth || 300, h = this.host.clientHeight || 300;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Le gobelet reste entier quelle que soit la forme du cadre.
    const fit = Math.max(1, 0.95 / this.camera.aspect);
    this.camera.position.z = 6.1 * fit;
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    if (this.auto && !this.drag) this.target += 0.006;
    const diff = this.target - this.angle;
    if (Math.abs(diff) > 0.0005) { this.angle += diff * 0.14; this.dirty = true; }
    if (!this.dirty) return;
    this.cup.rotation.y = this.angle;
    this.renderer.render(this.scene, this.camera);
    this.dirty = false;
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    window.removeEventListener('pointermove', this.move);
    window.removeEventListener('pointerup', this.up);
    this.texture?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
