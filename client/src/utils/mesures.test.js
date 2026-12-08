import { describe, expect, it } from 'vitest';
import { mesuresMenageres } from './mesures.js';

describe('utils/mesures', () => {
  it('calcule cuillères et tasse avec la densité de référence', () => {
    const mesures = mesuresMenageres({
      measures: { gramsPerMl: 1.03, gramsPerMlSource: 'reference', pieceGrams: null },
    });
    expect(mesures.map((m) => [m.libelle, m.grammes])).toEqual([
      ['1 c. à café', 5],
      ['1 c. à soupe', 15],
      ['1 tasse', 244],
    ]);
  });

  it('ajoute le poids d’une pièce, et n’invente rien quand la densité est « comme l’eau »', () => {
    const mesures = mesuresMenageres({
      measures: {
        gramsPerMl: 1,
        gramsPerMlSource: 'water',
        pieceGrams: 50,
        pieceLabel: '1 œuf (gros)',
      },
    });
    expect(mesures).toEqual([{ id: 'piece', libelle: '1 œuf (gros)', grammes: 50 }]);
    expect(mesuresMenageres({})).toEqual([]);
  });
});
