import { useState } from 'react';
import { parseDecimal, portionValues } from '../../utils/foods.js';

// La portion d'une fiche aliment : les grammes tapés (texte) et ce qu'ils valent.
// → { text, setText, grams (nombre ou null), values: { kcal, proteinsG, carbsG, fatsG } }
export function usePortion(food, initial = '100') {
  const [text, setText] = useState(initial);
  const grams = parseDecimal(text);
  return { text, setText, grams, values: portionValues(food, grams ?? NaN) };
}
