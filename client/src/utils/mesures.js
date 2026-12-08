// Mesures ménagères d'un aliment (fiche « ta portion ») : « 1 c. à soupe · 15 g », « 1 œuf (gros) · 50 g ».
// Calculées d'après `food.measures` (API.md, section 4) : la densité ne sert que si elle vient d'une table
// de référence (USDA), jamais quand le serveur a seulement pris « comme l'eau ».
import { ML_CUILLERE_CAFE, ML_CUILLERE_SOUPE, ML_TASSE } from './quantites.js';

// Du plus petit au plus gros. `volume` : texte entre parenthèses dans la liste de la fiche PC.
const VOLUMES = [
  { id: 'cafe', libelle: '1 c. à café', ml: ML_CUILLERE_CAFE },
  { id: 'soupe', libelle: '1 c. à soupe', ml: ML_CUILLERE_SOUPE },
  { id: 'tasse', libelle: '1 tasse', ml: ML_TASSE, volume: '24 cl' },
];

// → [{ id, libelle, detail?, grammes }] ; vide si on n'a aucune mesure fiable.
export function mesuresMenageres(food) {
  const m = food?.measures;
  if (!m) return [];
  const mesures = [];
  if (m.gramsPerMlSource === 'reference' && m.gramsPerMl > 0) {
    for (const v of VOLUMES) {
      mesures.push({
        id: v.id,
        libelle: v.libelle,
        detail: v.volume,
        grammes: Math.round(v.ml * m.gramsPerMl),
      });
    }
  }
  if (m.pieceGrams > 0 && m.pieceLabel) {
    mesures.push({ id: 'piece', libelle: m.pieceLabel, grammes: Math.round(m.pieceGrams) });
  }
  return mesures;
}
