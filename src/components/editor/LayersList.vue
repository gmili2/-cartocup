<script setup lang="ts">
import { computed } from 'vue';
import { faceOf } from '../../design/design';
import type { Editor } from '../../design/editor';
import Icon from '../Icon.vue';

const props = defineProps<{ editor: Editor; title?: boolean }>();
const list = computed(() => props.editor.layers());
const sel = computed(() => { void props.editor.ui.tick; return props.editor.selected.value; });
const ICON: Record<string, string> = { title: 'text', text: 'text', image: 'image', qr: 'qr', sticker: 'star' };
const ids = new WeakMap<object, number>();
let n = 0;
const uid = (o: object) => { if (!ids.has(o)) ids.set(o, ++n); return ids.get(o)!; };
const KIND: Record<string, string> = { title: 'Titre', text: 'Texte', image: 'Image', qr: 'QR code', sticker: 'Sticker' };
</script>

<template>
  <div class="ly">
    <div v-if="title" class="ly-h"><h2>Calques</h2><span class="muted">{{ list.length }} élément{{ list.length > 1 ? 's' : '' }} · le premier est au-dessus</span></div>
    <ul v-if="list.length" class="ly-l">
      <li v-for="(o, i) in list" :key="uid(o)" :class="{ on: sel === o, off: !o.visible }">
        <button class="ly-name" :aria-label="`Sélectionner ${o.label}`" @click="editor.select(o)">
          <span class="ly-ic"><Icon :name="ICON[o.kind ?? 'text'] ?? 'text'" /></span>
          <span><b>{{ o.label || KIND[o.kind ?? 'text'] }}</b><small>{{ KIND[o.kind ?? 'text'] }} · {{ faceOf(o) }}</small></span>
        </button>
        <span class="ly-act">
          <button class="sq sm ghost" :disabled="i === 0" aria-label="Monter" title="Monter" @click="editor.up(o)"><Icon name="up" :size="17" /></button>
          <button class="sq sm ghost" :disabled="i === list.length - 1" aria-label="Descendre" title="Descendre" @click="editor.down(o)"><Icon name="down" :size="17" /></button>
          <button class="sq sm ghost" :aria-label="o.visible ? 'Masquer' : 'Afficher'" :title="o.visible ? 'Masquer' : 'Afficher'" @click="editor.toggle(o)"><Icon :name="o.visible ? 'eye' : 'eyeOff'" :size="17" /></button>
          <button class="sq sm ghost del" aria-label="Supprimer" title="Supprimer" @click="editor.remove(o)"><Icon name="trash" :size="17" /></button>
        </span>
      </li>
    </ul>
    <p v-else class="muted empty">Votre gobelet est vide : ajoutez un texte, une image ou un QR code.</p>
  </div>
</template>

<style scoped>
.ly-h{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.ly-h h2{margin:0;font-size:21px;font-stretch:112%}
.ly-h span{font-size:13px}
.ly-l{list-style:none;margin:0;padding:0;border:1px solid var(--line);border-radius:var(--r);overflow:hidden}
.ly-l li{display:flex;align-items:center;gap:8px;padding:8px 10px 8px 8px;border-top:1px solid var(--line-2)}
.ly-l li:first-child{border-top:0}
.ly-l li.on{background:var(--soft-2);box-shadow:inset 3px 0 0 var(--blue)}
.ly-l li.off .ly-name{opacity:.5}
.ly-name{flex:1;min-width:0;display:flex;align-items:center;gap:12px;background:none;border:0;padding:4px;text-align:left;min-height:44px}
.ly-name b{display:block;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ly-name small{color:var(--muted);font-size:13px}
.ly-name>span:last-child{min-width:0}
.ly-ic{width:38px;height:38px;border:1px solid var(--line);border-radius:8px;display:flex;align-items:center;justify-content:center;flex:none;background:#fff}
.ly-act{display:flex;gap:2px}
.ghost{border-color:transparent;background:transparent}
.del{color:var(--danger)}
.empty{font-size:14px;margin:0}
@media (max-width:520px){.ly-act .sq:nth-child(-n+2){display:none}}
</style>
