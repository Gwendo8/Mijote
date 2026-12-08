import { normalizeSearchText } from './text.js';

// Le « mot » d'une ligne d'ingrédient : ce qui reste quand on enlève la quantité, l'unité et « de / d' ».
// « 400 g de pois chiches » → « pois chiche », « 2 oignons » → « oignon », « 2 c. à s. de pâte de curry » → « pate de curry ».
// Sert à retrouver les aliments déjà choisis pour un même mot (GET /api/foods/choices).
// Fonction pure, sans base de données. Reste proche de la lecture des quantités du client (client/src/utils/quantites.js).

const NOMBRE = String.raw`\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?`;

// Unités et contenants, déjà sans accents ni majuscules (texte passé par normalizeSearchText).
const UNITES = [
  String.raw`c(?:uilleres?)?\.?\s*a\.?\s*(?:soupe|s|cafe|c)`,
  'cs',
  'cas',
  'cc',
  'cac',
  'tasses?',
  'kilogrammes?',
  'kilos?',
  'kg',
  'milligrammes?',
  'mg',
  'grammes?',
  'gr',
  'g',
  'millilitres?',
  'ml',
  'centilitres?',
  'cl',
  'decilitres?',
  'dl',
  'litres?',
  'l',
  'verres?',
  'pincees?',
  'boites?',
  'sachets?',
  'pots?',
  'briques?',
  'paquets?',
  'bouteilles?',
  'canettes?',
  'barquettes?',
  'bocal',
  'bocaux',
  'conserves?',
  'bottes?',
  'bouquets?',
  'poignees?',
  'brins?',
  'branches?',
  'gousses?',
  'tranches?',
  'feuilles?',
  'filets?',
  'morceaux?',
  'cubes?',
  'carres?',
  'tablettes?',
  'traits?',
  'gouttes?',
  'louches?',
  'rouleaux?',
  'parts?',
  'portions?',
  'doses?',
  'tetes?',
  'quartiers?',
  'bols?',
  'zestes?',
  'pieces?',
];
const UNITE = new RegExp(`^(?:${UNITES.join('|')})(?![a-z])\\.?\\s*`);
const UNITE_ECRITE_PLUS_LOIN = new RegExp(
  `(?<![a-z\\d.,/])(?:\\d+\\s*[x×]\\s*)?(?:${NOMBRE})\\s*(?:${UNITES.join('|')})(?![a-z])`,
  'g',
);

// Quantité au début : « 400 », « 1/2 », « 2 x 140 », « un », « une », « quelques », « un peu »
const QUANTITE = new RegExp(
  `^(?:(?:\\d+\\s*[x×]\\s*)?(?:${NOMBRE})|un peu|quelques|une|un)(?![a-z])\\s*`,
);
const PARTICULE = /^(?:(?:de la|du|des|de)(?![a-z])|de l'|d')\s*/;
const ARTICLE = /^(?:l'|(?:le|la|les)(?![a-z]))\s*/;

// Mots qui finissent par « s » ou « x » sans être des pluriels
const INVARIABLES = new Set([
  'pois',
  'mais',
  'ananas',
  'noix',
  'riz',
  'couscous',
  'cassis',
  'tapas',
]);

function singulier(mot) {
  if (INVARIABLES.has(mot) || mot.length <= 3) return mot;
  if (/(?:ss|us|is|as)$/.test(mot)) return mot;
  if (mot.endsWith('eaux')) return mot.slice(0, -1);
  return mot.endsWith('s') ? mot.slice(0, -1) : mot;
}

export function ingredientWord(line) {
  let texte = normalizeSearchText(String(line ?? ''))
    .replace(/[’‘]/g, "'")
    .replace(/(\d)\s*½/g, '$1 1/2')
    .replace(/(\d)\s*¼/g, '$1 1/4')
    .replace(/(\d)\s*¾/g, '$1 3/4')
    .replace(/½/g, '1/2')
    .replace(/¼/g, '1/4')
    .replace(/¾/g, '3/4')
    .replace(/\([^)]*\)/g, ' ') // « 2 oignons (200 g) »
    .split(/,(?!\d)|;/)[0] // « oignon, émincé » : ce qui suit la virgule précise la préparation
    .replace(/\s+/g, ' ')
    .trim();

  // Quantités au début, plusieurs fois possible : « 1 boîte de 400 g de pois chiches »
  for (let i = 0; i < 4; i += 1) {
    const quantite = QUANTITE.exec(texte);
    if (!quantite) break;
    texte = texte.slice(quantite[0].length);
    texte = texte.replace(UNITE, '').replace(PARTICULE, '');
  }
  texte = texte.replace(UNITE_ECRITE_PLUS_LOIN, ' '); // « farine 200 g »
  texte = texte.replace(PARTICULE, '').replace(ARTICLE, '');

  return texte
    .replace(/[^a-z0-9' ]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(singulier)
    .join(' ');
}
