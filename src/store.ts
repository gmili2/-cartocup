/* État de la boutique (démo) : design en cours, choix du gobelet, panier. Tout est gardé dans le navigateur. */
import { reactive, watch } from 'vue';
import { type ColorId, FLAT_PRICE_HT, type FormatId, PRICES, type Qty, type ShippingId, type TemplateId } from './config';

export type DesignJSON = Record<string, unknown>;
export type CartItem = { id: string; format: FormatId; color: ColorId; qty: Qty; flat: string | null; design: DesignJSON; thumb: string; summary: string };

type State = {
  format: FormatId;
  color: ColorId;
  qty: Qty;
  /** Aplat de couleur (option payante) : couleur de fond imprimée, ou null. */
  flat: string | null;
  shipping: ShippingId;
  /** Modèle métier choisi sur l'accueil, à charger dans le configurateur. */
  template: TemplateId | null;
  /** Design en cours d'édition (JSON Fabric). null = design par défaut. */
  design: DesignJSON | null;
  /** Article du panier en cours de modification. */
  editing: string | null;
  cart: CartItem[];
  promo: string;
  /** Données saisies dans la page d'accueil (« Créez votre gobelet ») à reprendre dans le configurateur. */
  quick: { logo: string | null; text: string } | null;
};

const KEY = 'cartocup-demo-v2';
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<State> | null; } catch { return null; } })();

export const store = reactive<State>({
  format: '18', color: 'blanc', qty: 3000, flat: null, shipping: 'standard', design: null, editing: null, cart: [], promo: '', quick: null, template: null,
  ...saved,
});
store.qty = 3000;

let t: number | undefined;
watch(store, () => {
  window.clearTimeout(t);
  t = window.setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ ...store, quick: null, template: null })); } catch { /* stockage plein : le design reste en mémoire */ }
  }, 300);
}, { deep: true });

export const priceOf = (i: { format: FormatId; qty: Qty; flat?: string | null }) => PRICES[i.format][i.qty] + (i.flat ? FLAT_PRICE_HT : 0);
export const cartCount = () => store.cart.length;
export const newId = () => Math.random().toString(36).slice(2, 10);
