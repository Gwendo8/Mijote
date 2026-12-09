import { useEffect, useRef } from 'react';
import { useDebounced } from '../common/useDebounced.js';
import { useOffSearch } from './useFoodActions.js';
import { MIN_LENGTH } from './useFoodSearch.js';

// En dessous de ce nombre de résultats dans la base, on cherche aussi chez Open Food Facts.
export const AUTO_OFF_SOUS = 3;
// Recherche automatique : après 1,5 s sans frappe, et pas pour moins de 3 lettres (le bouton marche dès 2).
// Choix de l'utilisatrice le 2026-12-09 : quelqu'un qui tape lentement ne doit pas épuiser la limite.
const PAUSE_AUTO = 1500;
const LETTRES_AUTO = 3;

// Recherche Open Food Facts, automatique ou au clic (page Aliments et sélecteur d'aliment des recettes).
// Automatique (choix de l'utilisatrice) : seulement quand la base trouve moins de 3 aliments, une fois la frappe
// finie, et une seule fois par recherche. Open Food Facts limite les appels (10 recherches par minute pour tout
// le serveur) : le reste du temps, le bouton suffit. Limite atteinte : rien ne part pendant le compte à rebours.
// `search` : le résultat de useFoodSearch ; `actif` : la recherche peut aller chez Open Food Facts (filtre).
// Renvoie `off` (useOffSearch : search, pending, error, attente, done…), `peutChercher` et `items` : les
// résultats de la base suivis des produits venus d'Open Food Facts, sans doublon.
export function useOffAuto(q, search, actif = true) {
  const off = useOffSearch(q);
  const term = q.trim();
  const peutChercher = actif && term.length >= MIN_LENGTH;

  const calme = useDebounced(q, PAUSE_AUTO).trim();
  const tentee = useRef(null);
  const { search: lancer } = off;
  const peu = search.items.length < AUTO_OFF_SOUS;
  const pret =
    peutChercher &&
    term.length >= LETTRES_AUTO &&
    calme === term &&
    !search.loading &&
    !search.error &&
    !search.idle &&
    off.attente === 0;
  useEffect(() => {
    if (!pret || !peu || tentee.current === term) return;
    tentee.current = term;
    lancer();
  }, [pret, peu, term, lancer]);

  const connus = new Set(search.items.map((food) => food.id));
  const items = peutChercher
    ? [...search.items, ...off.items.filter((food) => !connus.has(food.id))]
    : search.items;

  return { off, peutChercher, items };
}
