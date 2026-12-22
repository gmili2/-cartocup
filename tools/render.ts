/* Outil interne (non publié) : rend les visuels de l'accueil avec le vrai gobelet 3D.
   http://localhost:5190/tools/render.html?t=coiffeur&c=blanc&w=880&h=1100&bg=%23F6E7E1,%23E5CBBF&face=avant */
import type { ColorId, TemplateId } from '../src/config';
import { renderDesign } from '../src/design/design';
import { CupViewer } from '../src/three/CupViewer';

const q = new URLSearchParams(location.search);
const w = +(q.get('w') ?? 880), h = +(q.get('h') ?? 1100);
const [b1, b2] = (q.get('bg') ?? '#EEF2FB,#D8E2F7').split(',');
const scene = document.getElementById('scene')!;
Object.assign(scene.style, { width: w + 'px', height: h + 'px', background: `radial-gradient(120% 90% at 50% 30%, ${b1}, ${b2})` });
const v = new CupViewer(document.getElementById('cup')!, { tilt: +(q.get('tilt') ?? 0) });
const color = (q.get('c') ?? 'blanc') as ColorId;
v.setColor(color, q.get('flat'));
v.setSource(await renderDesign(null, color, 1.8, null, q.get('flat'), (q.get('t') || null) as TemplateId | null));
v.face((q.get('face') ?? 'avant') as 'avant' | 'arriere');
v.turn(+(q.get('turn') ?? 0.35));
setTimeout(() => ((window as unknown as { done: boolean }).done = true), 1800);
