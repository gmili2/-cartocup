/* Zone d'impression : un bandeau qui fait le tour du gobelet. Moitié gauche = face avant, moitié droite = face arrière.
   Coordonnées logiques fixes (1200 × 520) ; l'affichage est mis à l'échelle. */
import { FabricImage, FabricObject, Group, IText, loadSVGFromString, StaticCanvas, util } from 'fabric';
import QRCode from 'qrcode';
import { bgOf, type ColorId, inkFor, type TemplateId, TEMPLATES } from '../config';

export const W = 1200;
export const H = 520;
export const FACE_W = W / 2;
/** Marge de sécurité (pointillés) : rien d'important au-delà. */
export const SAFE = 26;

export type Kind = 'title' | 'text' | 'image' | 'qr' | 'sticker';
declare module 'fabric' {
  interface FabricObject { kind?: Kind; label?: string; qrText?: string; qrColor?: string; sticker?: string }
  interface SerializedObjectProps { kind?: Kind; label?: string; qrText?: string; qrColor?: string; sticker?: string }
}
// Propriétés gardées dans le JSON du design.
FabricObject.customProperties = ['kind', 'label', 'qrText', 'qrColor', 'sticker'];
Object.assign(FabricObject.ownDefaults, {
  originX: 'center', originY: 'center',
  cornerColor: '#0034AA', cornerStrokeColor: '#FFFFFF', borderColor: '#0034AA', cornerStyle: 'circle', cornerSize: 12,
  transparentCorners: false, borderScaleFactor: 1.5, padding: 6,
});

export const FONTS = ['Inter', 'Montserrat', 'Playfair Display', 'Pacifico', 'Bebas Neue', 'Mona Sans'];
export const SWATCHES = ['#0A2A22', '#0A1F4D', '#0034AA', '#2F6BFF', '#B42318', '#C8A47A', '#D4A017', '#178A4C', '#FFFFFF', '#1C1C1E'];

/** Polices chargées avant le premier rendu (sinon Fabric dessine avec la police par défaut). */
export const fontsReady = Promise.all(FONTS.flatMap((f) => [`400 40px "${f}"`, `700 40px "${f}"`].map((s) => document.fonts.load(s).catch(() => undefined)))).then(() => undefined);

export const faceOf = (o: FabricObject) => ((o.getCenterPoint().x < FACE_W) ? 'Face avant' : 'Face arrière');

export function makeText(kind: 'title' | 'text', text: string, x: number, y: number, ink: string, opts: Partial<IText> = {}) {
  return new IText(text, {
    kind, left: x, top: y, fill: ink, fontFamily: kind === 'title' ? 'Mona Sans' : 'Inter',
    fontSize: kind === 'title' ? 52 : 28, fontWeight: kind === 'title' ? 800 : 500, textAlign: 'center', ...opts,
  });
}

/** QR code en vecteurs (net à toutes les tailles). */
export async function makeQR(text: string, color: string, size = 150) {
  const svg = await QRCode.toString(text || ' ', { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: color, light: '#0000' } });
  const { objects, options } = await loadSVGFromString(svg);
  const g = util.groupSVGElements(objects.filter((o): o is FabricObject => !!o), options) as Group;
  g.set({ kind: 'qr', qrText: text, qrColor: color, label: 'QR code' });
  g.scaleToWidth(size);
  return g;
}

export async function makeSVG(svg: string, kind: Kind, label: string, width: number) {
  const { objects, options } = await loadSVGFromString(svg);
  const g = util.groupSVGElements(objects.filter((o): o is FabricObject => !!o), options);
  g.set({ kind, label });
  g.scaleToWidth(width);
  return g;
}

/** Image importée : réduite à 1 600 px pour garder un design léger (le fichier d'impression reste net). */
export async function makeImage(file: File) {
  if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) return makeSVG(await file.text(), 'image', file.name.replace(/\.[^.]+$/, ''), 260);
  const url = await readAsDataURL(file);
  const img = await loadImg(url);
  const max = 1600, k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  const fi = await FabricImage.fromURL(c.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.92));
  fi.set({ kind: 'image', label: file.name.replace(/\.[^.]+$/, '') || 'Image' });
  fi.scaleToWidth(Math.min(300, fi.width));
  if (fi.getScaledHeight() > H - 2 * SAFE) fi.scaleToHeight(H - 2 * SAFE - 40);
  return fi;
}
export const readAsDataURL = (f: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(f); });
const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

/** Logo de démonstration (feuille stylisée), dessiné pour CartoCup. */
export const DEMO_MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"><path d="M60 6c10 12 13 26 0 44C47 32 50 18 60 6z" fill="#2F6BFF"/><path d="M58 52C44 50 30 40 26 24c14 2 27 10 32 28z" fill="#0034AA"/><path d="M62 52c14-2 28-12 32-28-14 2-27 10-32 28z" fill="#0034AA"/></svg>`;

/** Pictogrammes des modèles métier (dessinés pour CartoCup). */
const TEMPLATE_MARKS: Record<TemplateId, string> = {
  coiffeur: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#1046D8" stroke-width="6" stroke-linecap="round"><circle cx="28" cy="74" r="13"/><circle cx="72" cy="74" r="13"/><path d="M37 64 74 10M63 64 26 10"/></svg>`,
  avocat: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#1046D8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M50 10v76M30 88h40M18 24h64"/><path d="M18 24 6 54h24zM82 24l-12 30h24z"/><path d="M6 54a12 8 0 0 0 24 0M70 54a12 8 0 0 0 24 0"/></svg>`,
  immo: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#1046D8" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 48 50 14l40 34"/><path d="M22 40v46h56V40"/><path d="M42 86V62h16v24"/></svg>`,
};

/** Design de départ : logo et slogan devant ; QR code et téléphone derrière. Un modèle métier remplace le logo et le slogan. */
export async function defaultObjects(color: ColorId, quick?: { logo: string | null; text: string } | null, template?: TemplateId | null, flat?: string | null) {
  const ink = inkFor(color, flat);
  const blue = flat ? ink : color === 'noir' ? '#8FB0FF' : '#1046D8';
  const objs: FabricObject[] = [];
  const cx = FACE_W / 2, bx = FACE_W + FACE_W / 2;
  if (template) {
    const t = TEMPLATES[template];
    const mark = await makeSVG(TEMPLATE_MARKS[template], 'sticker', 'Pictogramme', 104);
    mark.set({ left: cx, top: 140 });
    if (flat || color === 'noir') (mark as Group).getObjects().forEach((p) => p.set({ stroke: blue }));
    objs.push(mark, makeText('title', t.name, cx, 240, ink, { label: t.name, fontSize: 42 }), makeText('text', t.tagline, cx, 300, blue, { label: 'Slogan', fontSize: 26 }));
  } else if (quick?.logo) {
    const img = await FabricImage.fromURL(quick.logo);
    img.set({ kind: 'image', label: 'Mon logo', left: cx, top: 210 });
    img.scaleToWidth(Math.min(320, img.width));
    if (img.getScaledHeight() > 230) img.scaleToHeight(230);
    objs.push(img);
  } else {
    const mark = await makeSVG(DEMO_MARK, 'sticker', 'Symbole', 110);
    mark.set({ left: cx, top: 140, sticker: 'feuille' });
    objs.push(mark, makeText('title', 'VOTRE LOGO', cx, 238, ink, { label: 'VOTRE LOGO' }));
  }
  if (!template) objs.push(makeText('text', quick?.text || 'Votre slogan ici', cx, quick?.logo ? 375 : 310, blue, { label: 'Slogan' }));
  const qr = await makeQR('https://www.votre-site.fr', ink, 150);
  qr.set({ left: bx, top: 210 });
  objs.push(qr, makeText('text', '06 00 00 00 00', bx, 330, ink, { fontWeight: 700, fontSize: 30, label: 'Téléphone' }));
  return objs;
}

/** Rendu d'un design (JSON) sur un canvas, sans éditeur : aperçus 3D, miniatures, fichier d'impression. */
export async function renderDesign(json: Record<string, unknown> | null, color: ColorId, scale = 1, quick?: { logo: string | null; text: string } | null, flat?: string | null, template?: TemplateId | null) {
  await fontsReady;
  const el = document.createElement('canvas');
  const sc = new StaticCanvas(el, { width: W * scale, height: H * scale, enableRetinaScaling: false, renderOnAddRemove: false });
  if (json) await sc.loadFromJSON(json);
  else sc.add(...(await defaultObjects(color, quick, template, flat)));
  sc.backgroundColor = bgOf(color, flat);
  sc.setZoom(scale);
  sc.renderAll();
  const out = sc.toCanvasElement(1);
  sc.dispose();
  return out;
}
