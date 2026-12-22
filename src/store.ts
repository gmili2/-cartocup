/* État de la boutique (démo) : design en cours, choix du gobelet, panier. Tout est gardé dans le navigateur. */
import { reactive, watch } from 'vue';
import { type ColorId, type FormatId, PRICES, type Qty } from './config';

export type DesignJSON = Record<string, unknown>;
export type CartItem = { id: string; format: FormatId; color: ColorId; qty: Qty; design: DesignJSON; thumb: string; summary: string };

type State = {
  format: FormatId;
  color: ColorId;
  qty: Qty;
  /** Design en cours d'édition (JSON Fabric). null = design par défaut. */
  design: DesignJSON | null;
  /** Article du panier en cours de modification. */
  editing: string | null;
  cart: CartItem[];
  promo: string;
  /** Données saisies dans la page d'accueil (« Créez votre gobelet ») à reprendre dans le configurateur. */
  quick: { logo: string | null; text: string } | null;
};

const KEY = 'cartocup-demo-v1';
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<State> | null; } catch { return null; } })();

export const store = reactive<State>({
  format: '18', color: 'blanc', qty: 3000, design: null, editing: null, cart: [], promo: '', quick: null,
  ...saved,
});

let t: number | undefined;
watch(store, () => {
  window.clearTimeout(t);
  t = window.setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ ...store, quick: null })); } catch { /* stockage plein : le design reste en mémoire */ }
  }, 300);
}, { deep: true });

export const priceOf = (i: { format: FormatId; qty: Qty }) => PRICES[i.format][i.qty];
export const cartCount = () => store.cart.length;
export const newId = () => Math.random().toString(36).slice(2, 10);
