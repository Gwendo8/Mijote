import { useEffect, useRef, useState } from 'react';
import { getFoodChoices, searchFoods, searchOffFoods } from '../../services/foods/foodsService.js';
import { AUTO_OFF_SOUS } from '../foods/useOffAuto.js';
import { decouperListe, estPasCompte, grammesDeLaLigne } from '../../utils/ingredients.js';
import { emptyRow } from '../../utils/recipes.js';

const DELAI = 400; // pause de frappe avant de chercher l'aliment de la ligne
// Open Food Facts est limité à 10 recherches par minute pour tout le serveur. Sur téléphone, on tape lettre par
// lettre : sans précaution, « n », « nu », « nut »… partaient chacun (2026-12-09, 7 appels pour « nutella », la
// limite était épuisée avant le vrai mot). D'où, choix de l'utilisatrice le 2026-12-09 : environ 1,5 s sans
// frappe en tout (DELAI + OFF_PAUSE) et pas d'appel pour un mot de moins de 3 lettres.
const OFF_PAUSE = 1100;
const OFF_LETTRES_MIN = 3;

// Les lignes d'ingrédients d'un formulaire de recette (une zone de texte par ingrédient) et le choix de leur aliment.
//
// Règle du choix (décision de l'utilisatrice, 2026-12-08, revue le même jour) : pendant la frappe, après une courte
// pause, `GET /foods/choices?q=<ligne>` donne les aliments déjà choisis pour ce mot.
// - un ou plusieurs : « C'est lequel ? » avec ces choix en premier (le premier en surbrillance, Entrée le valide),
//   puis la recherche normale ; rien n'est choisi tout seul (un seul choix passé pour « tomate » verrouillait le mot) ;
// - aucun : « C'est lequel ? » avec la recherche normale seulement (jamais de choix automatique sur une recherche) ;
// - sel, poivre, eau : « pas compté » tout seul.
// Règle de re-choix : une ligne qui a déjà un aliment (ou « pas compté »), qu'elle vienne d'une recette enregistrée,
// d'un choix automatique ou de ton choix, le garde tant que le MOT de la ligne ne change pas (le serveur compare
// l'ancien et le nouveau texte, `word`) : changer « 400 g » en « 500 g », ou ajouter « émincé », ne change rien.
// Si le mot change (« oignon » → « échalote »), la ligne repart de zéro. Changer l'aliment d'une ligne ne touche qu'elle.
//
// `initialRows` : lignes du formulaire (voir emptyRow). `resolveAtStart` : chercher l'aliment des lignes écrites mais
// non reliées dès l'ouverture (brouillon d'un import par lien), jamais pour une recette qu'on modifie.
export function useIngredients(initialRows, { resolveAtStart = false } = {}) {
  const [rows, setRows] = useState(() =>
    initialRows.map((row) => ({
      word: '',
      refLabel: row.food || row.isNegligible ? row.label : null,
      ...row,
    })),
  );
  const [infos, setInfos] = useState({}); // par ligne : { searching, question: { word, foods, offEnCours, offEchec } | null }
  const [openKey, setOpenKey] = useState(null); // la ligne dont « C'est lequel ? » est ouvert
  const [highlight, setHighlight] = useState(0);
  const [toFocus, setToFocus] = useState(null);
  // Ligne dont la feuille doit s'ouvrir toute seule : aliment choisi dans « C'est lequel ? » sans poids connu
  // ou sans calories (2026-12-08 : il fallait deviner qu'on devait toucher « poids à préciser »)
  const [aCompleter, setACompleter] = useState(null);
  const rowsRef = useRef(rows);
  const focusRef = useRef(null);
  const timers = useRef(new Map());
  const words = useRef(new Map()); // texte de ligne → mot, pour comparer l'ancien et le nouveau texte
  const alive = useRef(false);

  useEffect(() => {
    rowsRef.current = rows;
  });

  const patch = (key, changes) =>
    setRows((prev) => prev.map((row) => (row.key === key ? { ...row, ...changes } : row)));
  const setInfo = (key, value) => setInfos((prev) => ({ ...prev, [key]: value }));

  async function wordOf(label) {
    if (!words.current.has(label)) {
      const result = await getFoodChoices(label).catch(() => null);
      if (result) words.current.set(label, result.word);
    }
    return words.current.get(label) ?? null;
  }

  const current = (key, text) => {
    if (!alive.current) return null;
    const row = rowsRef.current.find((item) => item.key === key);
    return row && row.label.trim() === text ? row : null; // la ligne a changé depuis : réponse ignorée
  };

  async function resolve(key, text) {
    setInfo(key, { searching: true, question: null });
    const result = await getFoodChoices(text).catch(() => null);
    let row = current(key, text);
    if (!row) return;
    if (!result) return setInfo(key, { searching: false, question: null });
    words.current.set(text, result.word);

    if (row.food || row.isNegligible) {
      const before =
        row.refLabel && row.refLabel !== text ? await wordOf(row.refLabel) : result.word;
      row = current(key, text);
      if (!row) return;
      if (before === null || before === result.word) {
        // Même mot : l'aliment reste, seuls les grammes suivent la ligne
        const grammes = row.food ? grammesDeLaLigne(text, row.food) : null;
        patch(key, { refLabel: text, word: result.word, gramsText: grammes ?? row.gramsText });
        return setInfo(key, { searching: false, question: null });
      }
    }

    const start = {
      food: null,
      isNegligible: false,
      gramsText: '',
      refLabel: text,
      word: result.word,
    };
    if (estPasCompte(result.word)) {
      patch(key, { ...start, isNegligible: true });
      return setInfo(key, { searching: false, question: null });
    }
    patch(key, start);
    if (result.word === '') return setInfo(key, { searching: false, question: null });

    // Plusieurs choix ou aucun : les choix passés d'abord, puis la recherche normale
    const choisis = result.choices.map((choice) => choice.food);
    const trouves = await searchFoods({ q: result.word, limit: 8 })
      .then((page) => page.items)
      .catch(() => []);
    if (!current(key, text)) return;
    const vus = new Set(choisis.map((food) => food.id));
    let foods = [...choisis, ...trouves.filter((food) => !vus.has(food.id))];
    // Moins de 3 propositions : on demande aussi à Open Food Facts (même règle que la page Aliments et le
    // sélecteur, choix de l'utilisatrice le 2026-12-09). Les propositions de la base s'affichent d'abord ; Open
    // Food Facts n'est appelé que si la ligne n'a pas changé pendant la pause. Limite atteinte ou panne : on le dit.
    const peu = foods.length < AUTO_OFF_SOUS && result.word.length >= OFF_LETTRES_MIN;
    setInfo(key, { searching: false, question: { word: result.word, foods, offEnCours: peu } });
    if (focusRef.current === key) {
      setHighlight(0);
      setOpenKey(key);
    }
    if (!peu) return;

    await new Promise((resolve) => setTimeout(resolve, OFF_PAUSE));
    // La frappe a continué (la recherche suivante s'en charge) ou un aliment a déjà été choisi : on s'arrête
    const encore = () => {
      const row = current(key, text);
      return row && !row.food && !row.isNegligible;
    };
    if (!encore()) return;
    let offEchec = false;
    const produits = await searchOffFoods(result.word)
      .then((page) => page.items)
      .catch(() => {
        offEchec = true;
        return [];
      });
    if (!encore()) return;
    const connus = new Set(foods.map((food) => food.id));
    foods = [...foods, ...produits.filter((food) => !connus.has(food.id))];
    setInfo(key, { searching: false, question: { word: result.word, foods, offEchec } });
  }

  function schedule(key, text, delay = DELAI) {
    clearTimeout(timers.current.get(key));
    timers.current.set(
      key,
      setTimeout(() => resolve(key, text), delay),
    );
  }

  useEffect(() => {
    alive.current = true;
    const pending = timers.current;
    if (resolveAtStart) {
      rowsRef.current
        .filter((row) => row.label.trim() && !row.food && !row.isNegligible)
        .forEach((row, index) => schedule(row.key, row.label.trim(), 50 + index * 40));
    }
    return () => {
      alive.current = false;
      pending.forEach(clearTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seulement à l'ouverture
  }, []);

  function setLabel(key, label) {
    focusRef.current = key;
    const text = label.trim();
    if (text === '') {
      clearTimeout(timers.current.get(key));
      patch(key, { label }); // la ligne vidée garde son choix : retaper le même mot ne change rien
      setInfo(key, { searching: false, question: null });
      return setOpenKey((open) => (open === key ? null : open));
    }
    patch(key, { label });
    setOpenKey((open) => (open === key ? null : open));
    schedule(key, text);
  }

  function chooseFood(key, food, grams) {
    const row = rowsRef.current.find((item) => item.key === key);
    const label = row?.label.trim() ?? '';
    clearTimeout(timers.current.get(key));
    patch(key, {
      food,
      isNegligible: false,
      refLabel: label,
      gramsText:
        grams !== undefined && grams !== null
          ? String(grams).replace('.', ',')
          : (grammesDeLaLigne(label, food) ?? ''),
    });
    setInfo(key, { searching: false, question: null });
    setOpenKey(null);
  }

  // Choix dans « C'est lequel ? » (clic ou Entrée) : s'il manque le poids ou les calories, on demande la suite
  function chooseFromQuestion(key, food) {
    const label = rowsRef.current.find((item) => item.key === key)?.label.trim() ?? '';
    chooseFood(key, food);
    if (food.energyKcal === null || !grammesDeLaLigne(label, food)) setACompleter(key);
  }

  function skip(key) {
    const row = rowsRef.current.find((item) => item.key === key);
    clearTimeout(timers.current.get(key));
    patch(key, {
      food: null,
      isNegligible: true,
      gramsText: '',
      refLabel: row?.label.trim() ?? '',
    });
    setInfo(key, { searching: false, question: null });
    setOpenKey(null);
  }

  function addRow() {
    const row = emptyRow();
    setRows((prev) => [...prev, row]);
    setToFocus(row.key);
  }

  function removeRow(key) {
    clearTimeout(timers.current.get(key));
    setRows((prev) => prev.filter((row) => row.key !== key));
    setOpenKey((open) => (open === key ? null : open));
  }

  // « Coller toute une liste » : une ligne par ingrédient ; renvoie le nombre de lignes ajoutées
  function pasteList(text) {
    const lignes = decouperListe(text);
    const created = lignes.map((label) => emptyRow({ label }));
    if (created.length === 0) return 0;
    setRows((prev) => [...prev.filter((row) => row.label.trim()), ...created]);
    created.forEach((row, index) => schedule(row.key, row.label.trim(), 50 + index * 40));
    return created.length;
  }

  function onFocusRow(key) {
    focusRef.current = key;
    setToFocus(null);
    setHighlight(0);
    setOpenKey(infos[key]?.question ? key : null);
  }

  // Flèches et Entrée dans « C'est lequel ? » ; renvoie true quand la touche a servi
  function onKeyRow(key, event) {
    const question = openKey === key ? infos[key]?.question : null;
    const total = Math.min(question?.foods.length ?? 0, 4);
    if (!question || total === 0) return false;
    if (event.key === 'ArrowDown') setHighlight((index) => (index + 1) % total);
    else if (event.key === 'ArrowUp') setHighlight((index) => (index + total - 1) % total);
    else if (event.key === 'Enter')
      chooseFromQuestion(key, question.foods[highlight] ?? question.foods[0]);
    else return false;
    return true;
  }

  return {
    rows,
    infos,
    openKey,
    highlight,
    toFocus,
    setLabel,
    chooseFood,
    chooseFromQuestion,
    aCompleter,
    clearACompleter: () => setACompleter(null),
    skip,
    addRow,
    removeRow,
    pasteList,
    onFocusRow,
    onKeyRow,
    closeQuestion: () => setOpenKey(null),
    reopenQuestion: (key) => {
      setHighlight(0);
      setOpenKey(key);
    },
  };
}
