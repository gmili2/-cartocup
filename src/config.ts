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

export const QUANTITIES = [1000, 3000, 5000, 10000] as const;
export type Qty = (typeof QUANTITIES)[number];

/** Prix HT en euros par format et par quantité (provisoires, pour la démonstration). */
export const PRICES: Record<FormatId, Record<Qty, number>> = {
  '18': { 1000: 119, 3000: 249, 5000: 379, 10000: 690 },
  '10': { 1000: 99, 3000: 209, 5000: 319, 10000: 590 },
};

export const TVA = 0.2;
/** Livraison : 0 = offerte. */
export const SHIPPING_HT = 0;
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
  ['Délai de livraison', '[X jours ouvrés après validation]'],
  ['Commande minimum', '1 000 gobelets par format'],
  ['Validation de votre visuel', 'BAT envoyé par e-mail avant impression'],
  ['Paiement sécurisé', 'Carte bancaire ou virement'],
];

/** Avis clients : la section s'affiche dès qu'il y en a au moins un. Ne mettre que de vrais avis. */
export const TESTIMONIALS: { text: string; name: string; role: string }[] = [];

export const FAQ: [string, string][] = [
  ['Que comprend l’offre à 249 € HT ?', '3 000 gobelets 18 cl personnalisés à votre logo, soit huit centimes le gobelet. Impression sur tout le tour du gobelet, BAT avant fabrication et livraison en France.'],
  ['Puis-je voir mon gobelet avant de commander ?', 'Oui. Le configurateur affiche votre gobelet en 3D : faites-le tourner pour vérifier chaque face. Un BAT vous est ensuite envoyé par e-mail avant impression.'],
  ['Quel fichier pour mon logo ?', 'PNG, JPG ou SVG. Le SVG ou un PNG sur fond transparent donnent le meilleur rendu ; une image d’au moins 1 000 pixels de large suffit pour une impression nette.'],
  ['Quels sont les délais ?', 'Comptez [X jours ouvrés] après validation de votre BAT, livraison comprise.'],
];

export const euro = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }) + ' €';
export const euro2 = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
export const qtyFmt = (n: number) => n.toLocaleString('fr-FR').replace(/ | /g, ' ');
export const unitPrice = (f: FormatId, q: Qty) => PRICES[f][q] / q;
