import { beforeEach, describe, expect, it } from 'vitest';
import { ajouterVu, effacerVus, lireVus, MAX_RECENTS } from './vusRecemment.js';

beforeEach(() => window.localStorage.clear());

describe('utils/vusRecemment', () => {
  it('met le dernier vu en tête, sans doublon, par compte', () => {
    ajouterVu(1, { id: 1, name: 'A', energyKcal: 10 });
    ajouterVu(1, { id: 2, name: 'B', energyKcal: 20 });
    ajouterVu(1, { id: 1, name: 'A', energyKcal: 10 });
    expect(lireVus(1).map((f) => f.id)).toEqual([1, 2]);
    expect(lireVus(2)).toEqual([]);
  });

  it('garde au plus 8 aliments et sait tout effacer', () => {
    for (let i = 1; i <= 12; i++) ajouterVu(1, { id: i, name: `A${i}`, energyKcal: i });
    expect(lireVus(1)).toHaveLength(MAX_RECENTS);
    expect(lireVus(1)[0].id).toBe(12);
    effacerVus(1);
    expect(lireVus(1)).toEqual([]);
  });

  it('ignore un contenu illisible', () => {
    window.localStorage.setItem('mijote.alimentsVus.1', 'pas du json');
    expect(lireVus(1)).toEqual([]);
  });
});
