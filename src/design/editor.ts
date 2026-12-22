/* Éditeur du gobelet (Fabric.js) : ajout d'éléments, calques, annuler/rétablir, repères de centrage,
   et une texture haute définition tenue à jour pour l'aperçu 3D. */
import { ActiveSelection, Canvas, type FabricObject, type Group, IText, Point } from 'fabric';
import { markRaw, reactive, shallowRef } from 'vue';
import { bgOf, type ColorId, inkFor, type TemplateId } from '../config';
import { defaultObjects, FACE_W, fontsReady, H, type Kind, makeImage, makeQR, makeSVG, makeText, SAFE, W } from './design';
import { STICKERS } from './stickers';

export type Face = 'avant' | 'arriere';
const TEX_W = 2048;
const SNAP = 8;
const LABEL: Record<Kind, string> = { title: 'Titre', text: 'Texte', image: 'Image', qr: 'QR code', sticker: 'Sticker' };

export class Editor {
  canvas!: Canvas;
  /** Texture de l'aperçu 3D (taille fixe, indépendante de l'écran). */
  readonly texture = document.createElement('canvas');
  readonly selected = shallowRef<FabricObject | null>(null);
  readonly ui = reactive({ tick: 0, canUndo: false, canRedo: false, face: 'avant' as Face, guideV: false, guideH: false, guideX: 0, zoom: 1, editing: false });
  onRender?: () => void;
  onChange?: (json: Record<string, unknown>) => void;
  private color: ColorId = 'blanc';
  private flat: string | null = null;
  private undo: string[] = [];
  private redo: string[] = [];
  private restoring = false;
  private saveT?: number;
  private texT?: number;
  private ro?: ResizeObserver;
  private addCount = 0;

  constructor() {
    this.texture.width = TEX_W;
    this.texture.height = Math.round(TEX_W * H / W);
    markRaw(this);
  }

  async mount(el: HTMLCanvasElement, box: HTMLElement, json: Record<string, unknown> | null, color: ColorId, quick?: { logo: string | null; text: string } | null, flat: string | null = null, template: TemplateId | null = null) {
    await fontsReady;
    this.color = color;
    this.flat = flat;
    this.canvas = markRaw(new Canvas(el, { width: W, height: H, preserveObjectStacking: true, selectionColor: 'rgba(0,52,170,.08)', selectionBorderColor: '#0034AA', fireRightClick: false, stopContextMenu: true }));
    if (json) await this.canvas.loadFromJSON(json);
    else this.canvas.add(...(await defaultObjects(color, quick, template, flat)));
    this.canvas.backgroundColor = bgOf(color, flat);
    this.bind();
    this.ro = new ResizeObserver(() => this.fit(box));
    this.ro.observe(box);
    this.fit(box);
    this.undo = [this.snapshot()];
    this.sync();
  }

  private gone = false;
  dispose() { this.gone = true; this.ro?.disconnect(); window.clearTimeout(this.saveT); if (this.texT) cancelAnimationFrame(this.texT); this.canvas?.dispose(); }

  /** L'affichage suit la largeur du cadre ; les coordonnées restent 1200 × 520. */
  private fit(box: HTMLElement) {
    const w = Math.max(240, Math.floor(box.clientWidth));
    const z = w / W;
    this.canvas.setDimensions({ width: w, height: Math.round(H * z) });
    this.canvas.setZoom(z);
    this.ui.zoom = z;
    this.canvas.requestRenderAll();
  }

  private bind() {
    const c = this.canvas;
    const sel = () => { this.selected.value = c.getActiveObjects().length === 1 ? markRaw(c.getActiveObject()!) : (c.getActiveObject() ? markRaw(c.getActiveObject()!) : null); const o = this.selected.value; if (o) this.ui.face = o.getCenterPoint().x < FACE_W ? 'avant' : 'arriere'; this.ui.tick++; };
    c.on('selection:created', sel);
    c.on('selection:updated', sel);
    c.on('selection:cleared', () => { this.selected.value = null; this.ui.tick++; });
    c.on('object:moving', ({ target }) => this.snap(target));
    c.on('object:scaling', () => { this.ui.tick++; });
    c.on('object:rotating', ({ target }) => { const a = target.angle ?? 0; const r = Math.round(a / 45) * 45; if (Math.abs(a - r) < 4) target.rotate(r); this.ui.tick++; });
    c.on('mouse:up', () => { this.ui.guideV = this.ui.guideH = false; });
    c.on('object:modified', () => { this.ui.guideV = this.ui.guideH = false; this.commit(); });
    c.on('text:changed', ({ target }) => { (target as FabricObject).label = (target as IText).text?.slice(0, 40); this.ui.tick++; this.scheduleTexture(); });
    c.on('text:editing:entered', () => { this.ui.editing = true; });
    c.on('text:editing:exited', () => { this.ui.editing = false; this.commit(); });
    c.on('after:render', () => this.scheduleTexture());
  }

  /** Centrage magnétique : ligne rouge quand l'élément est centré sur sa face (horizontalement) ou sur la hauteur. */
  private snap(o: FabricObject) {
    const p = o.getCenterPoint();
    const fx = p.x < FACE_W ? FACE_W / 2 : FACE_W * 1.5;
    let x = Math.min(W - 4, Math.max(4, p.x)), y = Math.min(H - 4, Math.max(4, p.y));
    this.ui.guideV = Math.abs(x - fx) < SNAP;
    this.ui.guideH = Math.abs(y - H / 2) < SNAP;
    if (this.ui.guideV) x = fx;
    if (this.ui.guideH) y = H / 2;
    this.ui.guideX = fx;
    o.setPositionByOrigin(new Point(x, y), 'center', 'center');
    this.ui.face = x < FACE_W ? 'avant' : 'arriere';
  }

  private scheduleTexture() {
    if (this.texT || this.gone) return;
    this.texT = requestAnimationFrame(() => {
      if (this.gone) return;
      this.texT = undefined;
      const c = this.canvas;
      const out = c.toCanvasElement(TEX_W / c.getWidth());
      const g = this.texture.getContext('2d')!;
      g.clearRect(0, 0, this.texture.width, this.texture.height);
      g.drawImage(out, 0, 0, this.texture.width, this.texture.height);
      this.onRender?.();
    });
  }

  /* ───────────── Historique ───────────── */
  private snapshot() { return JSON.stringify(this.canvas.toObject()); }
  /** Enregistre l'état après une modification (regroupe les changements rapprochés). */
  commit() {
    if (this.restoring) return;
    window.clearTimeout(this.saveT);
    this.saveT = window.setTimeout(() => {
      const s = this.snapshot();
      if (s === this.undo[this.undo.length - 1]) return;
      this.undo.push(s); if (this.undo.length > 80) this.undo.shift();
      this.redo = [];
      this.sync();
    }, 120);
  }
  private sync() {
    this.ui.canUndo = this.undo.length > 1;
    this.ui.canRedo = this.redo.length > 0;
    this.ui.tick++;
    this.onChange?.(JSON.parse(this.undo[this.undo.length - 1]));
  }
  async back() { if (this.undo.length < 2) return; this.redo.push(this.undo.pop()!); await this.restore(this.undo[this.undo.length - 1]); }
  async forward() { const s = this.redo.pop(); if (!s) return; this.undo.push(s); await this.restore(s); }
  private async restore(s: string) {
    this.restoring = true;
    this.canvas.discardActiveObject();
    await this.canvas.loadFromJSON(JSON.parse(s));
    this.canvas.backgroundColor = bgOf(this.color, this.flat);
    this.canvas.requestRenderAll();
    this.restoring = false;
    this.selected.value = null;
    this.sync();
  }

  /* ───────────── Ajouts ───────────── */
  /** Pose l'élément sur la face affichée, à l'endroit le plus libre (évite de recouvrir le logo). */
  private place(o: FabricObject, y?: number) {
    const fx = this.ui.face === 'avant' ? FACE_W / 2 : FACE_W * 1.5;
    const h = o.getScaledHeight(), w = o.getScaledWidth();
    const others = this.canvas.getObjects().filter((x) => x.visible && Math.abs((x.left ?? 0) - fx) < FACE_W / 2).map((x) => x.getBoundingRect());
    const overlap = (cy: number) => others.reduce((s, r) => {
      const ix = Math.max(0, Math.min(fx + w / 2, r.left + r.width) - Math.max(fx - w / 2, r.left));
      const iy = Math.max(0, Math.min(cy + h / 2, r.top + r.height) - Math.max(cy - h / 2, r.top));
      return s + ix * iy;
    }, 0);
    const lo = SAFE + h / 2 + 4, hi = H - SAFE - h / 2 - 4;
    const cands = [y ?? H / 2, H / 2, lo, hi, (lo + H / 2) / 2, (hi + H / 2) / 2].map((c) => Math.min(hi, Math.max(lo, c)));
    let best = cands[0], score = overlap(best);
    for (const c of cands) { const v = overlap(c); if (v < score - 1) { best = c; score = v; } }
    if (score > 0) best = Math.min(hi, best + (this.addCount++ % 4) * 18);
    o.set({ left: fx, top: best });
    o.setCoords();
    o.label ??= LABEL[o.kind ?? 'text'];
    this.canvas.add(o);
    this.canvas.setActiveObject(o);
    this.canvas.requestRenderAll();
    this.commit();
    return o;
  }
  get ink() { return inkFor(this.color, this.flat); }
  addTitle() { return this.place(makeText('title', 'VOTRE TITRE', 0, 0, this.ink, { label: 'VOTRE TITRE' }), 200); }
  addText(text = 'Votre texte', label?: string) { return this.place(makeText('text', text, 0, 0, this.ink, { label: label ?? text }), 320); }
  addShortcut(k: 'tel' | 'mail' | 'web') {
    const t = { tel: ['06 00 00 00 00', 'Téléphone'], mail: ['contact@votre-site.fr', 'E-mail'], web: ['www.votre-site.fr', 'Site web'] }[k];
    const o = this.addText(t[0], t[1]);
    o.set({ fontWeight: 700 }); this.canvas.requestRenderAll();
    return o;
  }
  async addImage(file: File) { return this.place(await makeImage(file)); }
  async addQR(text: string, color: string) { return this.place(await makeQR(text, color, 150)); }
  async addSticker(id: string) {
    const s = STICKERS.find((x) => x.id === id)!;
    const o = await makeSVG(s.svg, 'sticker', s.label, 110);
    o.sticker = id;
    return this.place(o);
  }
  /** Regénère un QR code (nouveau lien ou nouvelle couleur) à la même place et à la même taille. */
  async updateQR(o: Group, text: string, color: string) {
    const n = await makeQR(text, color, o.getScaledWidth());
    n.set({ left: o.left, top: o.top, angle: o.angle, opacity: o.opacity, visible: o.visible });
    const i = this.canvas.getObjects().indexOf(o);
    const wasActive = this.canvas.getActiveObject() === o;
    this.canvas.remove(o);
    this.canvas.insertAt(i, n);
    if (wasActive) this.canvas.setActiveObject(n);
    this.canvas.requestRenderAll();
    this.commit();
  }

  /* ───────────── Élément sélectionné ───────────── */
  set(props: Record<string, unknown>, o = this.selected.value) {
    if (!o) return;
    o.set(props);
    o.setCoords();
    this.canvas.requestRenderAll();
    this.ui.tick++;
    this.commit();
  }
  /** Couleur d'un sticker ou d'un SVG : toutes ses formes prennent la couleur. */
  recolor(o: FabricObject, color: string) {
    if (o.kind === 'qr') return this.updateQR(o as Group, o.qrText ?? '', color);
    if ((o as Group).getObjects) (o as Group).getObjects().forEach((p) => { if (p.fill && p.fill !== 'none' && p.fill !== '#fff' && p.fill !== '#ffffff') p.set({ fill: color }); if (p.stroke && p.stroke !== '#fff') p.set({ stroke: color }); });
    else o.set({ fill: color });
    (o as Group).set({ dirty: true });
    this.canvas.requestRenderAll(); this.ui.tick++; this.commit();
  }
  select(o: FabricObject) {
    if (!o.visible) return;
    this.canvas.setActiveObject(o);
    this.canvas.requestRenderAll();
  }
  remove(o = this.selected.value) {
    if (!o) return;
    if (o instanceof ActiveSelection) o.getObjects().forEach((x) => this.canvas.remove(x)); else this.canvas.remove(o);
    this.canvas.discardActiveObject();
    this.canvas.requestRenderAll();
    this.commit();
  }
  async duplicate(o = this.selected.value) {
    if (!o) return;
    const c = await o.clone();
    c.set({ left: (o.left ?? 0) + 24, top: (o.top ?? 0) + 24 });
    this.canvas.add(c);
    this.canvas.setActiveObject(c);
    this.canvas.requestRenderAll();
    this.commit();
  }
  up(o: FabricObject) { this.canvas.bringObjectForward(o); this.canvas.requestRenderAll(); this.commit(); }
  down(o: FabricObject) { this.canvas.sendObjectBackwards(o); this.canvas.requestRenderAll(); this.commit(); }
  toggle(o: FabricObject) {
    o.visible = !o.visible;
    if (!o.visible && this.canvas.getActiveObject() === o) this.canvas.discardActiveObject();
    this.canvas.requestRenderAll(); this.commit();
  }
  /** Centre l'élément sur sa face. */
  center(o = this.selected.value) {
    if (!o) return;
    const p = o.getCenterPoint();
    const fx = p.x < FACE_W ? FACE_W / 2 : FACE_W * 1.5;
    o.setPositionByOrigin(new Point(fx, H / 2), 'center', 'center');
    o.setCoords(); this.canvas.requestRenderAll(); this.commit();
  }
  /** Déplace l'élément sur l'autre face. */
  moveToFace(f: Face, o = this.selected.value) {
    if (!o) return;
    const p = o.getCenterPoint();
    const local = p.x < FACE_W ? p.x : p.x - FACE_W;
    o.setPositionByOrigin(new Point(f === 'avant' ? local : local + FACE_W, p.y), 'center', 'center');
    o.setCoords(); this.ui.face = f; this.canvas.requestRenderAll(); this.commit();
  }
  /** Taille : facteur d'échelle uniforme. */
  scale(o: FabricObject, k: number) { this.set({ scaleX: k, scaleY: k }, o); }

  /** Change la couleur du gobelet : fond, et les textes « encre par défaut » suivent pour rester lisibles. */
  setCupColor(color: ColorId) { this.paint(color, this.flat); }
  /** Aplat de couleur (option) : fond imprimé sur tout le tour, ou null pour revenir au carton. */
  setFlat(flat: string | null) { this.paint(this.color, flat); }
  private paint(color: ColorId, flat: string | null) {
    const old = this.ink;
    this.color = color; this.flat = flat;
    const ink = this.ink;
    this.canvas.backgroundColor = bgOf(color, flat);
    this.canvas.getObjects().forEach((o) => {
      if (o instanceof IText && String(o.fill).toUpperCase() === old.toUpperCase()) o.set({ fill: ink });
      if (o.kind === 'qr' && (o.qrColor ?? '').toUpperCase() === old.toUpperCase()) void this.updateQR(o as Group, o.qrText ?? '', ink);
    });
    this.canvas.requestRenderAll();
    this.commit();
  }

  /** Remet le modèle par défaut (logo, slogan, QR code et téléphone). */
  async resetDefault(template: TemplateId | null = null) {
    this.canvas.discardActiveObject();
    this.canvas.remove(...this.canvas.getObjects());
    this.canvas.add(...(await defaultObjects(this.color, null, template, this.flat)));
    this.selected.value = null;
    this.canvas.requestRenderAll();
    this.commit();
  }

  layers() { void this.ui.tick; return this.canvas ? [...this.canvas.getObjects()].reverse() : []; }
  json() { return this.canvas.toObject() as Record<string, unknown>; }
  /** Désélectionne sans laisser de poignées (avant capture d'écran ou mise au panier). */
  deselect() { this.canvas.discardActiveObject(); this.canvas.requestRenderAll(); }
}
