import { describe, expect, it } from 'vitest';
import { ingredientWord } from '../../src/utils/ingredient-word.js';

describe('ingredientWord : le mot d’une ligne d’ingrédient', () => {
  it.each([
    ['400 g de pois chiches', 'pois chiche'],
    ['pois chiche', 'pois chiche'],
    ['1 oignon', 'oignon'],
    ['2 oignons', 'oignon'],
    ['2 c. à s. de pâte de curry', 'pate de curry'],
    ['3 c. à soupe d’huile d’olive', "huile d'olive"],
    ['1 c. à café de sel', 'sel'],
    ['20 cl de lait', 'lait'],
    ['1,5 l de lait de coco', 'lait de coco'],
    ['1/2 citron', 'citron'],
    ['1 1/2 tasse de riz', 'riz'],
    ['½ oignon', 'oignon'],
    ['2 gousses d’ail', 'ail'],
    ['une pincée de sel', 'sel'],
    ['un peu de poivre', 'poivre'],
    ['quelques feuilles de basilic', 'basilic'],
    ['1 boîte de 400 g de pois chiches', 'pois chiche'],
    ['2 x 140 g de thon', 'thon'],
    ['4 œufs', 'oeuf'],
    ['4 Œufs', 'oeuf'],
    ['4 pommes de terre', 'pomme de terre'],
    ['2 oignons (200 g)', 'oignon'],
    ['oignon, émincé', 'oignon'],
    ['farine 200 g', 'farine'],
    ['pois chiches 400g', 'pois chiche'],
    ['l’ail', 'ail'],
    ['des tomates cerises', 'tomate cerise'],
    ['  Poulet  ', 'poulet'],
    ['ananas', 'ananas'],
    ['100 g de noix', 'noix'],
  ])('« %s » → « %s »', (ligne, mot) => {
    expect(ingredientWord(ligne)).toBe(mot);
  });

  it('donne le même mot au singulier et au pluriel, avec ou sans quantité', () => {
    expect(ingredientWord('3 oignons rouges')).toBe(ingredientWord('1 oignon rouge'));
    expect(ingredientWord('pois chiches')).toBe(ingredientWord('200 g de pois chiche'));
  });

  it('renvoie une chaîne vide quand il ne reste rien', () => {
    expect(ingredientWord('')).toBe('');
    expect(ingredientWord('200 g')).toBe('');
    expect(ingredientWord(null)).toBe('');
  });
});
