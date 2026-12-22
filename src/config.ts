/* CartoCup — tout le contenu « métier » modifiable au même endroit : prix, formats, coordonnées.
   Les valeurs entre crochets sont à compléter (elles s'affichent telles quelles sur le site de démonstration). */

export type FormatId = '18' | '10';
export type ColorId = 'blanc' | 'kraft' | 'noir';

export const FORMATS: Record<FormatId, { label: string; usage: string }> = {
  '18': { label: '18 cl', usage: 'Café allongé, thé, boissons.' },
  '10': { label: '10 cl', usage: 'Expresso, accueil client.' },
};

/** Couleur du gobelet : fond de la zone d'impression et teinte de l'intérieur en 3D. */
export const COLORS: Record<ColorId, { label: string; hex: string; inner: string; ink: string }> = {
  blanc: { label: 'Blanc', hex: '#F8F8F5', inner: '#FFFFFF', ink: '#0A2A22' },
  kraft: { label: 'Kraft', hex: '#C8A47A', inner: '#D9BC97', ink: '#2B1D10' },
  noir: { label: 'Noir', hex: '#1C1C1E', inner: '#2A2A2D', ink: '#F5F5F0' },
};

/** Une seule quantité vendue : le lot de 3 000 gobelets. */
export const QUANTITIES = [3000] as const;
export type Qty = (typeof QUANTITIES)[number];

/** Prix HT en euros du lot de 3 000, par format (provisoires, pour la démonstration). */
export const PRICES: Record<FormatId, Record<Qty, number>> = {
  '18': { 3000: 249 },
  '10': { 3000: 209 },
};

/** Option « aplat de couleur » : tout le tour du gobelet imprimé dans une couleur de fond. */
export const FLAT_PRICE_HT = 50;
export const FLAT_COLORS = ['#1046D8', '#0A1F4D', '#0E7A5F', '#B42318', '#E8590C', '#F2C230', '#E64980', '#6741D9', '#1C1C1E', '#8FB0FF'];

export const TVA = 0.2;
export type ShippingId = 'standard' | 'express';
export const SHIPPING: Record<ShippingId, { label: string; delay: string; ht: number }> = {
  standard: { label: 'Livraison standard', delay: 'Livrée en 10 jours', ht: 0 },
  express: { label: 'Livraison express', delay: 'Livrée sous 48 h', ht: 30 },
};
/** Code promo de démonstration. */
export const PROMO = { code: 'PRO2027', rate: 0.1, label: '−10 % offre de bienvenue' };

export const CONTACT = {
  address: '[ADRESSE]',
  phone: '[TÉLÉPHONE]',
  email: '[E-MAIL]',
  /** Numéro WhatsApp au format international sans « + » (ex. 33612345678). Vide = bouton masqué. */
  whatsapp: '',
  social: { linkedin: '', instagram: '', youtube: '' },
};

/** Fiche technique (à compléter avec les vraies caractéristiques). */
export const SPECS: [string, string, string][] = [
  ['Contenance', '18 cl', '10 cl'],
  ['Dimensions', '[Hauteur × Ø]', '[Hauteur × Ø]'],
  ['Matière', '[À compléter]', '[À compléter]'],
  ['Couleurs', 'Blanc, kraft, noir', 'Blanc, kraft, noir'],
  ['Impression', '[Type d’impression]', '[Type d’impression]'],
  ['Usage conseillé', 'Café allongé, thé', 'Expresso, accueil'],
];

export const TRUST = [
  ['Livraison', 'Standard offerte en 10 jours, ou express en 48 h (+30 € HT)'],
  ['Quantité', 'Lot de 3 000 gobelets'],
  ['Validation de votre visuel', 'BAT envoyé par e-mail avant impression'],
  ['Paiement sécurisé', 'Carte bancaire ou virement'],
];

/** Avis clients : la section s'affiche dès qu'il y en a au moins un. Ne mettre que de vrais avis. */
export const TESTIMONIALS: { text: string; name: string; role: string }[] = [];

export const FAQ: [string, string][] = [
  ['Que comprend l’offre à 249 € HT ?', '3 000 gobelets 18 cl personnalisés à votre logo, soit huit centimes le gobelet. Impression sur tout le tour du gobelet, BAT avant fabrication et livraison en France.'],
  ['Puis-je voir mon gobelet avant de commander ?', 'Oui. Le configurateur affiche votre gobelet en 3D : faites-le tourner pour vérifier chaque face. Un BAT vous est ensuite envoyé par e-mail avant impression.'],
  ['Quel fichier pour mon logo ?', 'PNG, JPG ou SVG. Le SVG ou un PNG sur fond transparent donnent le meilleur rendu ; une image d’au moins 1 000 pixels de large suffit pour une impression nette.'],
  ['Quels sont les délais ?', 'Livraison standard offerte en 10 jours après validation de votre BAT, ou livraison express sous 48 h pour 30 € HT de plus.'],
  ['Qu’est-ce que l’aplat de couleur ?', 'Une couleur de fond imprimée sur tout le tour du gobelet, au lieu du blanc, du kraft ou du noir du carton. L’option coûte 50 € HT par lot de 3 000.'],
];

export const euro = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }) + ' €';
export const euro2 = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
export const qtyFmt = (n: number) => n.toLocaleString('fr-FR').replace(/ | /g, ' ');
export const unitPrice = (f: FormatId, q: Qty, flat?: string | null) => (PRICES[f][q] + (flat ? FLAT_PRICE_HT : 0)) / q;

/** Fond de la zone d'impression : l'aplat choisi, sinon la couleur du carton. */
export const bgOf = (c: ColorId, flat?: string | null) => flat || COLORS[c].hex;
/** Couleur d'écriture par défaut, lisible sur ce fond. */
export function inkFor(c: ColorId, flat?: string | null) {
  if (!flat) return COLORS[c].ink;
  const n = parseInt(flat.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#0A1F4D' : '#FFFFFF';
}

/** Modèles prêts à l'emploi par métier (page d'accueil → configurateur). */
export type TemplateId = 'coiffeur' | 'avocat' | 'immo';
export const TEMPLATES: Record<TemplateId, { label: string; name: string; tagline: string; alt: string }> = {
  coiffeur: { label: 'Coiffeur', name: 'SALON LUMIÈRE', tagline: 'Coiffure & beauté', alt: 'Gobelet personnalisé pour un salon de coiffure' },
  avocat: { label: 'Avocat', name: 'CABINET MARTIN', tagline: 'Avocats associés', alt: 'Gobelet personnalisé pour un cabinet d’avocats' },
  immo: { label: 'Agence immobilière', name: 'IMMO HORIZON', tagline: 'Votre agence immobilière', alt: 'Gobelet personnalisé pour une agence immobilière' },
};
