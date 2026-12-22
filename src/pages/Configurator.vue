<script setup lang="ts">
/* Configurateur : éditeur à plat (Fabric) + gobelet 3D synchronisé.
   Trois présentations du même éditeur : page (ordinateur), studio (plein écran) et mobile. */
import { computed, markRaw, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { useRouter } from 'vue-router';
import Cup3D from '../components/Cup3D.vue';
import ElementPanel from '../components/editor/ElementPanel.vue';
import LayersList from '../components/editor/LayersList.vue';
import PriceBox from '../components/editor/PriceBox.vue';
import ToolPanel, { type Tool } from '../components/editor/ToolPanel.vue';
import Icon from '../components/Icon.vue';
import { toast } from '../components/Toast.vue';
import { COLORS, euro, FORMATS, qtyFmt, unitPrice } from '../config';
import { FACE_W, H, SAFE, W } from '../design/design';
import { Editor, type Face } from '../design/editor';
import { newId, priceOf, store } from '../store';

const props = defineProps<{ studio?: boolean }>();
const router = useRouter();
const cvs = ref<HTMLCanvasElement>();
const box = ref<HTMLDivElement>();
const cup = ref<InstanceType<typeof Cup3D>>();
const ed = shallowRef<Editor | null>(null);
const ready = ref(false);
const version = ref(0);
const tool = ref<Tool>('texte');
const mobile = ref(window.matchMedia('(max-width: 900px)').matches);
const mq = window.matchMedia('(max-width: 900px)');
const onMq = () => (mobile.value = mq.matches);

const editingItem = computed(() => store.cart.find((i) => i.id === store.editing) ?? null);
const colorLabel = computed(() => COLORS[store.color].label);
const price = computed(() => priceOf(store));
const unit = computed(() => unitPrice(store.format, store.qty, store.flat).toLocaleString('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 }));

onMounted(async () => {
  mq.addEventListener('change', onMq);
  const e = markRaw(new Editor());
  e.onRender = () => { version.value++; };
  e.onChange = (json) => { if (ready.value) store.design = json; };
  const json = editingItem.value?.design ?? store.design;
  if (editingItem.value) store.flat = editingItem.value.flat ?? null;
  await e.mount(cvs.value!, box.value!, json, store.color, json ? null : store.quick, store.flat, json ? null : store.template);
  store.quick = null; store.template = null;
  ed.value = e;
  ready.value = true;
  store.design = e.json();
  window.addEventListener('keydown', onKey);
});
onBeforeUnmount(() => { window.removeEventListener('keydown', onKey); mq.removeEventListener('change', onMq); ed.value?.dispose(); });

watch(() => store.flat, (f) => ed.value?.setFlat(f));
// La 3D montre la face de l'élément sélectionné.
watch(() => ed.value?.selected.value, (o) => { if (o && ed.value) cup.value?.face(ed.value.ui.face); });
function showFace(f: Face) { if (!ed.value) return; ed.value.ui.face = f; cup.value?.face(f); }

function onKey(e: KeyboardEvent) {
  const x = ed.value; if (!x) return;
  const tag = (e.target as HTMLElement).tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || x.ui.editing) return;
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); void (e.shiftKey ? x.forward() : x.back()); return; }
  if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); void x.forward(); return; }
  const o = x.selected.value; if (!o) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); x.remove(); return; }
  const step = e.shiftKey ? 10 : 2;
  const mv: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (mv[e.key]) { e.preventDefault(); x.set({ left: (o.left ?? 0) + mv[e.key][0], top: (o.top ?? 0) + mv[e.key][1] }); }
}

async function addToCart() {
  const x = ed.value; if (!x) return;
  x.deselect();
  cup.value?.face('avant');
  await new Promise((r) => setTimeout(r, 450));
  const design = x.json();
  const n = x.layers().length;
  const summary = `${store.flat ? 'Aplat de couleur' : 'Carton ' + colorLabel.value.toLowerCase()} · ${n} élément${n > 1 ? 's' : ''} personnalisé${n > 1 ? 's' : ''}`;
  const thumb = cup.value?.snapshot(320) ?? '';
  const item = { id: store.editing ?? newId(), format: store.format, color: store.color, qty: store.qty, flat: store.flat, design, thumb, summary };
  const i = store.cart.findIndex((c) => c.id === item.id);
  if (i >= 0) store.cart[i] = item; else store.cart.push(item);
  store.editing = null;
  store.design = design;
  toast(i >= 0 ? 'Panier mis à jour' : 'Gobelet ajouté au panier');
  router.push('/panier');
}
function save() { if (ed.value) { store.design = ed.value.json(); toast('Design enregistré sur cet appareil'); } }
async function onAdded() { await nextTick(); if (mobile.value) document.querySelector('.cv-canvas')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }

const TOOLS: [Tool, string, string][] = [['texte', 'Texte', 'text'], ['image', 'Image', 'image'], ['qr', 'QR code', 'qr'], ['stickers', 'Stickers', 'star'], ['gobelet', 'Gobelet', 'cup']];
const tools = computed(() => (props.studio ? [...TOOLS, ['calques', 'Calques', 'layers'] as [Tool, string, string]] : TOOLS));
const guide = computed(() => ed.value?.ui);
const pct = (v: number, of: number) => `${(v / of) * 100}%`;
</script>

<template>
  <div class="cv" :class="{ studio, mobile }">
    <!-- Barre du studio (plein écran) -->
    <header v-if="studio" class="st-bar">
      <RouterLink to="/" class="logo">CartoCup</RouterLink>
      <b class="hide-sm">Studio</b><span class="st-sub hide-sm">Gobelet {{ FORMATS[store.format].label }} · {{ colorLabel }}</span>
      <span class="st-hist"><button class="btn btn-ghost-d dash" :disabled="!ed?.ui.canUndo" @click="ed?.back()"><Icon name="undo" :size="17" /><span class="hide-sm">Annuler</span></button><button class="btn btn-ghost-d dash" :disabled="!ed?.ui.canRedo" @click="ed?.forward()"><Icon name="redo" :size="17" /><span class="hide-sm">Rétablir</span></button></span>
      <span class="st-price hide-sm"><b>{{ euro(price) }} HT</b><small>soit {{ unit }} € HT / gobelet</small></span>
      <button class="btn btn-ghost-d hide-sm" @click="save">Enregistrer</button>
      <button class="btn btn-bright" @click="addToCart">{{ editingItem ? 'Mettre à jour' : 'Ajouter au panier' }}<Icon name="cart" :size="18" /></button>
    </header>

    <!-- Bandeau de la page configurateur -->
    <div v-else-if="!mobile" class="cv-strip"><div class="wrap cv-strip-in"><span>Fabrication française · Livraison rapide</span><b>Gobelet {{ FORMATS[store.format].label }} · {{ colorLabel }}</b><RouterLink to="/">Retour à la boutique</RouterLink></div></div>

    <!-- En-tête mobile -->
    <div v-else class="mb-top">
      <RouterLink to="/" class="lnk">Retour</RouterLink>
      <div><b>Mon gobelet</b><small>Gobelet {{ FORMATS[store.format].label }} · {{ colorLabel }}</small></div>
      <button class="btn btn-ghost-d dash" :disabled="!ed?.ui.canUndo" @click="ed?.back()">Annuler</button>
    </div>

    <div class="cv-grid" :class="{ wrap: !studio && !mobile }">
      <!-- Outils -->
      <nav v-if="!mobile" class="rail card" aria-label="Outils">
        <button v-for="[id, l, ic] in tools" :key="id" class="rail-b" :class="{ on: tool === id }" :aria-pressed="tool === id" @click="tool = id">{{ l }}<Icon :name="ic" :size="18" /></button>
        <RouterLink v-if="studio" to="/personnaliser" class="rail-back">Boutique</RouterLink>
      </nav>
      <aside v-if="!mobile" class="panel" :class="{ card: !studio }">
        <template v-if="ed">
          <ElementPanel v-if="studio && ed.selected.value" :editor="ed" />
          <LayersList v-else-if="tool === 'calques'" :editor="ed" title />
          <ToolPanel v-else :editor="ed" :tool="tool" @added="onAdded" />
          <p v-if="studio && !ed.selected.value && tool !== 'calques'" class="muted st-hint">Sélectionnez un élément sur la zone d’impression pour le modifier ici.</p>
        </template>
      </aside>

      <!-- 3D en haut sur mobile -->
      <div v-if="mobile" class="mb-3d">
        <div class="mb-3d-l">
          <button class="sq" :class="{ on: ed?.ui.face === 'avant' }" aria-label="Voir la face avant" title="Face avant" @click="showFace('avant')"><Icon name="cup" /></button>
          <button class="sq" :class="{ on: ed?.ui.face === 'arriere' }" aria-label="Voir la face arrière" title="Face arrière" @click="showFace('arriere')"><Icon name="swap" /></button>
        </div>
        <div class="mb-3d-v"><Cup3D ref="cup" :format="store.format" :color="store.color" :source="ed?.texture" :version="version" :flat="store.flat" /></div>
        <button class="sq mb-3d-r" aria-label="Revenir à la face avant" title="Face avant" @click="cup?.reset()"><Icon name="rotate" /></button>
        <p>Glissez le gobelet pour le tourner</p>
      </div>

      <!-- Zone d'impression -->
      <section class="work" :class="{ card: !studio && !mobile }">
        <div v-if="!studio && !mobile" class="work-h">
          <div><h1 class="h-wide">Créez votre gobelet</h1><p class="muted">Zone d’impression : tout le tour du gobelet</p></div>
          <span class="work-hist"><button class="btn btn-outline dash" :disabled="!ed?.ui.canUndo" @click="ed?.back()"><Icon name="undo" :size="17" />Annuler</button><button class="btn btn-outline dash" :disabled="!ed?.ui.canRedo" @click="ed?.forward()"><Icon name="redo" :size="17" />Rétablir</button></span>
        </div>
        <div v-if="!mobile" class="faces" role="group" aria-label="Face affichée en 3D">
          <button class="btn" :class="ed?.ui.face === 'avant' ? 'btn-primary' : 'btn-outline'" @click="showFace('avant')">Face avant</button>
          <button class="btn" :class="ed?.ui.face === 'arriere' ? 'btn-primary' : 'btn-outline'" @click="showFace('arriere')">Face arrière</button>
        </div>
        <div class="cv-canvas">
          <div class="cv-labels"><span>Avant</span><span>Arrière</span></div>
          <div ref="box" class="cv-box">
            <canvas ref="cvs" aria-label="Zone d’impression du gobelet : glisser pour déplacer, double-cliquer pour réécrire un texte" />
            <div class="ov" aria-hidden="true">
              <div class="ov-safe" :style="{ left: pct(SAFE, W), right: pct(SAFE, W), top: pct(SAFE, H), bottom: pct(SAFE, H) }" />
              <div class="ov-mid" :style="{ left: pct(FACE_W, W) }" />
              <div class="ov-face" :class="{ on: ed?.ui.face === 'arriere' }" :style="{ left: ed?.ui.face === 'avant' ? '0' : '50%' }" />
              <div v-if="guide?.guideV" class="ov-v" :style="{ left: pct(guide.guideX, W) }" />
              <div v-if="guide?.guideH" class="ov-h" />
            </div>
            <div v-if="!ready" class="cv-load">Chargement de l’éditeur…</div>
          </div>
        </div>
        <ul v-if="!mobile" class="tips"><li>Glisser pour déplacer</li><li>Coins pour redimensionner</li><li>Rond pour pivoter</li><li>Double-clic pour réécrire</li><li><span class="red" />Ligne rouge : élément bien centré</li></ul>
        <div v-if="!studio && !mobile && ed" class="work-ly"><LayersList :editor="ed" title /></div>
      </section>

      <!-- Colonne droite (page ordinateur) -->
      <aside v-if="!studio && !mobile" class="side">
        <section class="card side-3d">
          <div class="side-h"><h2>Aperçu 3D</h2><span class="muted">{{ FORMATS[store.format].label }} · {{ colorLabel }}</span></div>
          <div class="side-cup"><Cup3D ref="cup" :format="store.format" :color="store.color" :source="ed?.texture" :version="version" :flat="store.flat" controls /></div>
          <p class="side-f">Faites glisser le gobelet pour le tourner à 360°</p>
          <RouterLink to="/studio" class="link side-studio"><Icon name="expand" :size="16" />Ouvrir en plein écran</RouterLink>
        </section>
        <section v-if="ed" class="card pad"><ElementPanel :editor="ed" /></section>
        <section class="card pad"><PriceBox :editing-cart="!!editingItem" @add="addToCart" @save="save" /></section>
      </aside>

      <!-- Mini 3D du studio -->
      <div v-if="studio && !mobile" class="st-mini">
        <RouterLink to="/personnaliser" class="sq sm st-x" aria-label="Quitter le plein écran" title="Quitter le plein écran"><Icon name="shrink" :size="17" /></RouterLink>
        <button class="sq sm st-l" aria-label="Tourner vers la gauche" @click="cup?.turn(-Math.PI / 4)"><Icon name="left" :size="17" /></button>
        <div class="st-mini-v"><Cup3D ref="cup" :format="store.format" :color="store.color" :source="ed?.texture" :version="version" :flat="store.flat" /></div>
        <button class="sq sm st-r" aria-label="Tourner vers la droite" @click="cup?.turn(Math.PI / 4)"><Icon name="right" :size="17" /></button>
        <button class="sq sm st-rs" aria-label="Revenir à la face avant" @click="cup?.reset()"><Icon name="rotate" :size="17" /></button>
      </div>

      <!-- Mobile : réglages sous la zone d'impression -->
      <section v-if="mobile && ed" class="mb-panel">
        <ElementPanel v-if="ed.selected.value" :editor="ed" compact />
        <template v-else><ToolPanel :editor="ed" :tool="tool" compact @added="onAdded" /><p class="muted mb-hint">Touchez un élément du gobelet pour le modifier.</p></template>
        <details class="mb-ly"><summary>Calques ({{ ed.layers().length }})</summary><LayersList :editor="ed" /></details>
        <div class="mb-qty"><PriceBox :editing-cart="!!editingItem" @add="addToCart" @save="save" /></div>
      </section>
    </div>

    <template v-if="mobile">
      <nav class="mb-tabs" aria-label="Outils">
        <button v-for="[id, l] in TOOLS" :key="id" :class="{ on: tool === id && !ed?.selected.value }" :aria-pressed="tool === id" @click="ed?.deselect(); tool = id">{{ l }}</button>
      </nav>
      <div class="mb-buy"><div><b>{{ euro(price) }} HT</b><small>{{ FORMATS[store.format].label }} · {{ qtyFmt(store.qty) }} gobelets</small></div><button class="btn btn-bright btn-lg" @click="addToCart">{{ editingItem ? 'Mettre à jour' : 'Ajouter au panier' }}</button></div>
    </template>

    <ul v-if="!studio && !mobile" class="wrap reass card"><li><b>Qualité premium</b><span>Impression haute définition</span></li><li><b>Livraison rapide</b><span>Partout en France</span></li><li><b>Accompagnement dédié</b><span>Un conseiller à votre écoute</span></li><li><b>Paiement sécurisé</b><span>Transaction 100 % sécurisée</span></li></ul>
  </div>
</template>

<style scoped>
.cv{min-height:calc(100vh - 64px);padding-bottom:40px}
.dash{border-style:dashed}
.cv-strip{background:#E4EBFA;border-bottom:1px solid var(--line);font-size:14px}
.cv-strip-in{display:flex;justify-content:space-between;align-items:center;min-height:52px;gap:16px}
.cv-strip-in span{color:var(--muted)}
.cv-strip-in a{font-weight:700}
.cv-grid.wrap,.reass.wrap,.cv-strip-in.wrap{width:min(1440px,100% - 40px)}
.cv-grid{display:grid;grid-template-columns:84px 264px minmax(0,1fr) 340px;gap:20px;align-items:start;padding-top:24px}
.rail{display:flex;flex-direction:column;gap:4px;padding:8px;position:sticky;top:88px}
.rail-b{display:flex;flex-direction:column-reverse;justify-content:center;align-items:center;gap:5px;min-height:64px;padding:4px;border:0;border-radius:8px;background:transparent;font-weight:650;font-size:12.5px;color:var(--ink);text-align:center}
.rail-b:hover{background:var(--soft-2)}
.rail-b.on{background:var(--soft)}
.panel{padding:22px;position:sticky;top:88px}
.work{padding:28px;min-width:0}
.work-h{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap}
.work-h h1{margin:0;font-size:30px}
.work-h p{margin:4px 0 0;font-size:14px}
.work-hist{display:flex;gap:8px}
.work-hist .btn{min-height:40px;padding:0 14px}
.faces{display:flex;justify-content:center;gap:10px;margin:20px 0 16px}
.faces .btn{min-width:170px}
.cv-canvas{background:#EEF2FB;border-radius:var(--r);padding:8px 14px 14px}
.cv-labels{display:grid;grid-template-columns:1fr 1fr;text-align:center;font-size:13px;font-weight:600;color:var(--muted);padding-bottom:6px}
.cv-box{position:relative;border:1px solid #8EA0C8;background:#fff;line-height:0;touch-action:none}
.cv-box canvas{display:block}
.cv-load{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:14px;color:var(--muted);line-height:1.4;aspect-ratio:1200/520}
.ov{position:absolute;inset:0;pointer-events:none}
.ov-safe{position:absolute;border:1px dashed #8EA0C8}
.ov-mid{position:absolute;top:0;bottom:0;border-left:1px solid #8EA0C8}
.ov-face{position:absolute;top:0;bottom:0;width:50%;background:rgba(0,52,170,.035);transition:left .2s}
.ov-v{position:absolute;top:0;bottom:0;border-left:1.5px solid #E5372A}
.ov-h{position:absolute;left:0;right:0;top:50%;border-top:1.5px solid #E5372A}
.tips{list-style:none;padding:14px 0 0;margin:0;display:flex;flex-wrap:wrap;gap:6px 24px;font-size:13.5px;color:var(--muted)}
.tips li{display:flex;align-items:center;gap:6px}
.red{width:14px;border-top:2px solid #E5372A;display:inline-block}
.work-ly{margin-top:20px;padding-top:20px;border-top:1px solid var(--line-2)}
.side{display:flex;flex-direction:column;gap:16px}
.pad{padding:22px}
.side-3d{padding:22px 22px 18px}
.side-h{display:flex;justify-content:space-between;align-items:baseline}
.side-h h2{margin:0;font-size:21px;font-stretch:112%}
.side-h span{font-size:13px;font-weight:600}
.side-cup{height:360px;margin:12px 0 64px;background:#EEF2FB;border-radius:var(--r)}
.side-f{text-align:center;font-size:13.5px;color:var(--muted);margin:0}
.side-studio{display:flex;justify-content:center;align-items:center;gap:6px;margin:8px auto 0;font-size:14px}
.reass{list-style:none;display:grid;grid-template-columns:repeat(4,1fr);gap:20px;padding:22px 26px;margin-top:24px}
.reass li{display:flex;flex-direction:column;font-size:14px}
.reass span{color:var(--muted)}
/* Studio */
.studio{padding:0;height:100vh;display:flex;flex-direction:column;overflow:hidden}
.st-bar{background:var(--navy);color:#F5F7FC;display:flex;align-items:center;gap:16px;padding:0 20px;min-height:64px;flex:none}
.st-sub{font-size:14px;color:#C9D5F0}
.st-hist{display:flex;gap:8px;margin-right:auto}
.st-hist .btn{min-height:40px;padding:0 12px}
.st-price{display:flex;flex-direction:column;align-items:flex-end;line-height:1.2}
.st-price b{font-size:19px}
.st-price small{font-size:12.5px;color:#C9D5F0}
.studio .cv-grid{grid-template-columns:112px 340px minmax(0,1fr);gap:0;padding:0;flex:1;min-height:0}
.studio .rail{position:static;border-radius:0;border:0;border-right:1px solid var(--line-2);box-shadow:none;height:100%;gap:6px;background:#fff}
.studio .rail-b{font-size:13px}
.rail-back{margin-top:auto;text-align:center;font-size:13.5px;font-weight:600;padding:12px 0}
.studio .panel{position:static;height:100%;overflow:auto;background:#fff;border-right:1px solid var(--line-2);padding:26px 24px}
.st-hint{font-size:13.5px;margin:14px 0 0}
.studio .work{height:100%;overflow:auto;padding:48px 56px;background:#E5EBF8 radial-gradient(#B9C5DE 1px,transparent 1px) 0 0/22px 22px;display:flex;flex-direction:column;justify-content:center}
.studio .cv-canvas{background:transparent;padding:0}
.studio .cv-labels span{justify-self:center;background:#fff;border:1px solid var(--line);padding:0 8px;line-height:22px;border-radius:4px;margin-bottom:4px}
.studio .tips{justify-content:center;padding-right:236px}
.st-mini{position:fixed;right:18px;bottom:18px;width:220px;height:210px;background:#E4EBFA;border:1px solid var(--line);border-radius:var(--r-lg);box-shadow:var(--shadow)}
.st-mini-v{position:absolute;inset:6px 40px}
.st-mini .sq{position:absolute;z-index:2}
.st-x{left:8px;top:8px}.st-l{left:8px;top:50%;transform:translateY(-50%)}.st-r{right:8px;top:50%;transform:translateY(-50%)}.st-rs{right:8px;bottom:8px}
/* Mobile */
.mobile{padding-bottom:150px;min-height:100vh}
.mobile .cv-grid{display:block;padding:0}
.mb-top{background:var(--navy);color:#F5F7FC;display:flex;align-items:center;gap:14px;padding:10px 16px;min-height:60px}
.mb-top .lnk{color:var(--sky);font-weight:650;text-decoration:underline;text-underline-offset:4px}
.mb-top div{flex:1;display:flex;flex-direction:column;line-height:1.25}
.mb-top small{font-size:12.5px;color:#C9D5F0}
.mb-top .btn{min-height:40px;padding:0 12px}
.mb-3d{position:relative;background:#E4EBFA;height:250px;border-bottom:1px solid var(--line)}
.mb-3d-v{position:absolute;inset:6px 64px 28px}
.mb-3d-l{position:absolute;left:12px;top:12px;display:flex;flex-direction:column;gap:8px;z-index:2}
.mb-3d-r{position:absolute;right:12px;top:12px;z-index:2}
.mb-3d p{position:absolute;bottom:6px;left:0;right:0;text-align:center;margin:0;font-size:13px;color:var(--muted)}
.mobile .work{padding:10px 12px 4px;background:#fff}
.mobile .cv-canvas{padding:0;background:transparent}
.mb-panel{padding:14px 16px 8px;background:#fff;display:flex;flex-direction:column;gap:14px}
.mb-hint{font-size:13.5px;margin:0}
.mb-ly{border-top:1px solid var(--line-2);padding-top:10px}
.mb-ly summary{font-weight:700;min-height:44px;display:flex;align-items:center;cursor:pointer}
.mb-qty{border-top:1px solid var(--line-2);padding-top:14px}
.mb-tabs{position:fixed;left:0;right:0;bottom:76px;z-index:30;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:6px;background:#fff;border-top:1px solid var(--line)}
.mb-tabs button{min-height:48px;border:0;border-radius:10px;background:transparent;font-weight:650;font-size:13.5px;color:var(--ink)}
.mb-tabs button.on{background:var(--soft)}
.mb-buy{position:fixed;left:0;right:0;bottom:0;z-index:30;background:var(--navy);color:#fff;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 16px calc(12px + env(safe-area-inset-bottom));min-height:76px}
.mb-buy div{display:flex;flex-direction:column;line-height:1.25}
.mb-buy b{font-size:20px}
.mb-buy small{font-size:12.5px;color:#C9D5F0}
@media (max-width:1360px) and (min-width:901px){
  .cv:not(.studio) .cv-grid{grid-template-columns:76px 240px minmax(0,1fr) 300px;gap:16px}
  .studio .cv-grid{grid-template-columns:96px 300px minmax(0,1fr)}
  .studio .work{padding:32px}
}
@media (max-width:1140px) and (min-width:901px){
  .cv:not(.studio) .cv-grid{grid-template-columns:76px 240px minmax(0,1fr)}
  .side{grid-column:2 / -1;display:grid;grid-template-columns:1fr 1fr;align-items:start}
  .side-3d{grid-row:span 2}
  .reass{grid-template-columns:1fr 1fr}
}
</style>
