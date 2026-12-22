/* Gobelet en 3D (Three.js) : la zone d'impression (canvas 1200 × 520) est enroulée autour de la paroi.
   Faire glisser pour tourner, flèches du clavier, rotation automatique optionnelle. */
import * as THREE from 'three';
import { bgOf, COLORS, type ColorId, type FormatId } from '../config';

const DIMS: Record<FormatId, { top: number; bottom: number; height: number }> = {
  // Proportions réelles : 18 cl ≈ Ø 80 × 95 mm, 10 cl ≈ Ø 70 × 72 mm. Le pourtour garde le rapport 1200 × 520 de la zone d'impression.
  '18': { top: 0.8, bottom: 0.56, height: 1.9 },
  '10': { top: 0.74, bottom: 0.52, height: 1.6 },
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

/** Fibres du carton : une texture de grain partagée (couleur et relief). */
let GRAIN: HTMLCanvasElement | null = null;
function grain() {
  if (GRAIN) return GRAIN;
  const S = 512, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const img = g.createImageData(S, S);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < S * S; i++) { const v = 228 + rnd() * 27; img.data.set([v, v, v, 255], i * 4); }
  g.putImageData(img, 0, 0);
  // Fibres : petits traits clairs et sombres, surtout verticaux (sens de la paroi).
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * S, y = rnd() * S, l = 3 + rnd() * 11, a = Math.PI / 2 + (rnd() - 0.5) * 1.2;
    g.strokeStyle = rnd() < 0.55 ? `rgba(120,100,80,${0.05 + rnd() * 0.12})` : `rgba(255,255,255,${0.1 + rnd() * 0.2})`;
    g.lineWidth = 0.6 + rnd() * 0.8;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  return (GRAIN = c);
}
function grainTexture(repeatX: number, repeatY: number) {
  const t = new THREE.CanvasTexture(grain());
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  return t;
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
  /** Design + grain du carton, recomposés à chaque changement. */
  private paper = document.createElement('canvas');
  private source: HTMLCanvasElement | null = null;
  private color: ColorId = 'blanc';
  private flat: string | null = null;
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

    // Carton couché mat : rugueux, avec le relief des fibres.
    const bump = grainTexture(6, 3);
    this.wallMat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, bumpMap: bump, bumpScale: 1.2 });
    this.innerMat = new THREE.MeshStandardMaterial({ roughness: 0.92, side: THREE.BackSide, map: grainTexture(5, 2), bumpMap: bump, bumpScale: 1.6 });
    this.rimMat = new THREE.MeshStandardMaterial({ roughness: 0.75, bumpMap: bump, bumpScale: 1 });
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
    // Bord roulé du gobelet en carton.
    const lip = new THREE.Mesh(new THREE.TorusGeometry(d.top + 0.012, 0.036, 16, 160), this.rimMat);
    lip.rotation.x = Math.PI / 2; lip.position.y = d.height + 0.004; this.cup.add(lip);
    // Fond en retrait, avec la jupe de carton qui dépasse légèrement.
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(d.bottom * 0.995, d.bottom * 0.985, 0.07, 96, 1, true), this.rimMat);
    skirt.position.y = 0.035; this.cup.add(skirt);
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(d.bottom * 0.985, 64), this.innerMat.clone());
    (bottom.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.065; this.cup.add(bottom);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(d.top * 3, d.top * 1.4), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.01; this.cup.add(shadow);
    this.cup.position.y = -d.height / 2 + 0.55;
    this.camera.lookAt(0, 0.5, 0);
    this.dirty = true;
  }

  setFormat(f: FormatId) { if (f !== this.format) { this.format = f; this.build(); } }

  /** Couleur du carton (intérieur, fond) et aplat éventuel (paroi et bord roulé). */
  setColor(c: ColorId, flat: string | null = null) {
    this.color = c; this.flat = flat;
    this.innerMat.color.set(COLORS[c].inner);
    this.rimMat.color.set(bgOf(c, flat));
    this.cup.children.forEach((m) => { const mat = (m as THREE.Mesh).material as THREE.MeshStandardMaterial; if (mat && mat !== this.innerMat && mat.side === THREE.DoubleSide) mat.color.set(COLORS[c].inner); });
    this.compose();
    this.dirty = true;
  }

  /** Paroi = design × grain du carton (plus marqué sur le kraft), avec la ligne de collage sur le côté. */
  private compose() {
    const src = this.source; if (!src) return;
    const p = this.paper;
    if (p.width !== src.width || p.height !== src.height) { p.width = src.width; p.height = src.height; }
    const g = p.getContext('2d')!;
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = this.color === 'kraft' && !this.flat ? 1 : 0.55;
    const pat = g.createPattern(grain(), 'repeat')!;
    pat.setTransform(new DOMMatrix().scale(p.width / 2048 * 0.9));
    g.fillStyle = pat; g.fillRect(0, 0, p.width, p.height);
    // Ligne de collage (recouvrement du carton), entre les deux faces.
    g.globalAlpha = 0.16; g.fillStyle = '#000';
    g.fillRect(0, 0, Math.max(2, p.width * 0.0025), p.height);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  /** Source du design : un canvas 2D (rendu Fabric). Appeler refresh() quand il change. */
  setSource(canvas: HTMLCanvasElement) {
    if (this.source === canvas && this.texture) { this.refresh(); return; }
    this.source = canvas;
    this.compose();
    this.texture?.dispose();
    this.texture = new THREE.CanvasTexture(this.paper);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.wallMat.map = this.texture;
    this.wallMat.needsUpdate = true;
    this.dirty = true;
  }
  refresh() { if (this.texture) { this.compose(); this.texture.needsUpdate = true; this.dirty = true; } }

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
