// Outils de la saisie d'ingrédients « une ligne par ingrédient, quantité comprise » (maquette 19).
import { formatNombre, parseDecimal } from './foods.js';
import { calculerGrammes, lireQuantite } from './quantites.js';

// Mots (tels que le serveur les renvoie : minuscules, sans accents, au singulier) qui ne se comptent pas.
const PAS_COMPTES = new Set([
  'sel',
  'gros sel',
  'sel fin',
  'fleur de sel',
  'poivre',
  'poivre noir',
  'poivre moulu',
  'sel et poivre',
  'poivre et sel',
  'eau',
  'eau chaude',
  'eau froide',
  'eau tiede',
  'eau bouillante',
]);
export const estPasCompte = (mot) => PAS_COMPTES.has(String(mot ?? '').trim());

const texteGrammes = (grammes) => String(grammes).replace('.', ',');

// Grammes lus dans la ligne pour cet aliment (« 400 ml de lait » + densité) : texte, ou null si le calcul est impossible
// ou seulement estimé (densité inconnue : un poids deviné fausserait la recette).
export function grammesDeLaLigne(ligne, food) {
  const calcul = calculerGrammes(lireQuantite(ligne), food?.measures);
  return calcul && !calcul.estime ? texteGrammes(calcul.grammes) : null;
}

// Calories de la ligne : aliment + grammes (texte), ou null.
export function kcalDeLaLigne(food, gramsText) {
  const grams = parseDecimal(gramsText);
  if (!food || food.energyKcal === null || grams === null || grams <= 0) return null;
  return (food.energyKcal * grams) / 100;
}

export const kcalTexte = (kcal) => `${formatNombre(kcal, 0)} kcal`;

// Ce que dit la ligne sous la zone de texte : « 110 g » quand le poids n'est pas écrit dans la ligne.
export const poidsAffiche = (ligne, gramsText) => {
  const grams = parseDecimal(gramsText);
  if (grams === null || grams <= 0) return '';
  return lireQuantite(ligne)?.type === 'masse' ? '' : `${formatNombre(grams)} g`;
};

// « Coller toute une liste » : une ligne par ingrédient, sans puce ni case à cocher.
export const decouperListe = (texte) =>
  String(texte ?? '')
    .split(/\r?\n/)
    .map((ligne) => ligne.replace(/^\s*(?:[-•*·–]|\[[ x]?\]|☐|□)\s*/u, '').trim())
    .filter(Boolean);

// Le nom d'une ligne sans sa quantité (« 2 c. à s. de pâte de curry » → « pâte de curry »), pour dire « sans pâte de curry ».
export function nomDeLaLigne(ligne) {
  const texte = String(ligne ?? '').trim();
  const sans = texte
    .replace(
      /^[\d.,/½¼¾\s]+(?:x\s*[\d.,]+\s*)?(?:(?:kg|g|mg|ml|cl|dl|l|c\.?\s?à\s?s\.?|c\.?\s?à\s?c\.?|cuillères?(?:\s+à\s+(?:soupe|café))?|tasses?|verres?|boîtes?|boites?|gousses?|pincées?|tranches?|sachets?|pots?)(?![\p{L}])\.?\s*)?(?:de\s+|d['’]|du\s+|des\s+)?/iu,
      '',
    )
    .trim();
  return sans || texte;
}
