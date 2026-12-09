import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../test/axe.js';
import { ajouterVu, lireVus } from '../../utils/vusRecemment.js';
import { admin, alice, apiError, mockApi, renderApp, sentBody } from '../../test/helpers.jsx';

const skyr = {
  id: 1,
  source: 'ciqual',
  name: 'Skyr nature',
  brand: null,
  category: 'produits laitiers frais',
  barcode: null,
  energyKcal: 63,
  proteinsG: 11,
  carbsG: 4,
  fatsG: 0.2,
  isCorrected: false,
  isMine: false,
};
const siggis = {
  ...skyr,
  id: 2,
  source: 'off',
  name: 'Skyr nature 0 %',
  brand: "Siggi's",
  category: null,
  energyKcal: 57,
  proteinsG: 12,
};
const mine = { ...skyr, id: 4, source: 'user', name: 'Skyr maison', category: null, isMine: true };
const page = (items) => ({ body: { items, total: items.length, page: 1, limit: 50 } });

// Avant toute recherche, la page charge le carnet ; sur une fiche, mes recettes qui utilisent l'aliment.
const carnet = {
  'GET /foods/mine?limit=6': page([]),
  'GET /foods/frequent?limit=12': { body: [] },
  'GET /foods/frequent?limit=24': { body: [] },
};

function setDesktop(matches) {
  window.matchMedia = vi.fn().mockImplementation(() => ({
    matches,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  delete window.matchMedia;
});

describe.each([
  ['téléphone', false],
  ['PC', true],
])('Aliments, recherche (%s)', (_name, desktop) => {
  beforeEach(() => setDesktop(desktop));

  it('montre le carnet tant qu’il n’y a pas 2 lettres, et est accessible', async () => {
    mockApi({ 'GET /auth/me': { body: alice }, ...carnet });
    const { container } = renderApp('/aliments');
    expect(await screen.findByText(/pas encore créé d’aliment/)).toBeInTheDocument();
    expect(screen.getByText(/apparaîtront ici/)).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it('affiche les résultats avec leurs valeurs, sans accents ni majuscules', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { body: alice },
      'GET /foods?q=skyr&limit=50': page([skyr, siggis]),
    });
    const { container } = renderApp('/aliments?q=skyr');
    expect(await screen.findByText('Skyr nature')).toBeInTheDocument();
    expect(screen.getByText('Skyr nature 0 %')).toBeInTheDocument();
    expect(screen.getByText("Siggi's, produit Open Food Facts")).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes('q=skyr'))).toBe(true);
    await expectNoA11yViolations(container);
  });

  it('dit quand rien ne correspond', async () => {
    mockApi({ 'GET /auth/me': { body: alice }, 'GET /foods?q=zzz&limit=50': page([]) });
    renderApp('/aliments?q=zzz');
    expect(await screen.findByText('Aucun résultat')).toBeInTheDocument();
  });

  it('affiche une phrase claire si la recherche échoue', async () => {
    mockApi({ 'GET /auth/me': { body: alice }, 'GET /foods?q=skyr&limit=50': apiError(500, 'x') });
    renderApp('/aliments?q=skyr');
    expect(await screen.findByText(/erreur est survenue/)).toBeInTheDocument();
  });

  it('« Mes aliments » liste mes aliments, ou invite à en créer', async () => {
    mockApi({ 'GET /auth/me': { body: alice }, 'GET /foods/mine?limit=50': page([]) });
    renderApp('/aliments?f=user');
    expect(await screen.findByText(/pas encore créé d’aliment/)).toBeInTheDocument();
  });

  it('ajoute à la liste les produits trouvés chez Open Food Facts', async () => {
    mockApi({
      'GET /auth/me': { body: alice },
      'GET /foods?q=skyr&limit=50': page([skyr]),
      'GET /foods/off/search?q=skyr': page([siggis]),
    });
    renderApp('/aliments?q=skyr');
    await screen.findByText('Skyr nature');
    await userEvent.click(screen.getByRole('button', { name: /Open Food Facts/ }));
    expect(await screen.findByText('Skyr nature 0 %')).toBeInTheDocument();
  });

  it('cherche tout seul chez Open Food Facts quand la base trouve moins de 3 aliments', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { body: alice },
      'GET /foods?q=skyr&limit=50': page([skyr]),
      'GET /foods/off/search?q=skyr': page([siggis]),
    });
    renderApp('/aliments?q=skyr');
    expect(await screen.findByText('Skyr nature 0 %', {}, { timeout: 3000 })).toBeInTheDocument();
    const offCalls = fetchMock.mock.calls.filter(([u]) => String(u).includes('/off/search'));
    expect(offCalls).toHaveLength(1);
  });

  it('ne dérange pas Open Food Facts quand la base trouve assez d’aliments', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { body: alice },
      'GET /foods?q=skyr&limit=50': page([skyr, siggis, mine]),
    });
    renderApp('/aliments?q=skyr');
    await screen.findByText('Skyr nature');
    await new Promise((resolve) => setTimeout(resolve, 1200));
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes('/off/search'))).toBe(false);
  });

  it('grise le bouton avec un compte à rebours quand la limite est atteinte (429)', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { body: alice },
      'GET /foods?q=skyr&limit=50': page([skyr, siggis, mine]),
    });
    fetchMock.mockImplementation(async (url) => {
      const u = String(url);
      if (u.includes('/auth/me')) return Response.json(alice);
      if (u.includes('/off/search')) {
        return Response.json(
          { error: { message: 'Open Food Facts est très demandé' } },
          { status: 429, headers: { 'Retry-After': '42' } },
        );
      }
      return Response.json(page([skyr, siggis, mine]).body);
    });
    renderApp('/aliments?q=skyr');
    await screen.findByText('Skyr nature');
    await userEvent.click(screen.getByRole('button', { name: /Chercher aussi/ }));
    const grise = await screen.findByRole('button', { name: /réessaie dans 4\d s/ });
    expect(grise).toBeDisabled();
  });

  it('explique la panne d’Open Food Facts (502)', async () => {
    mockApi({
      'GET /auth/me': { body: alice },
      'GET /foods?q=skyr&limit=50': page([skyr]),
      'GET /foods/off/search?q=skyr': apiError(
        502,
        'Open Food Facts ne répond pas, réessaie plus tard',
      ),
    });
    renderApp('/aliments?q=skyr');
    await screen.findByText('Skyr nature');
    await userEvent.click(screen.getByRole('button', { name: /Open Food Facts/ }));
    expect(await screen.findByText(/Open Food Facts ne répond pas/)).toBeInTheDocument();
  });
});

describe('Aliments, scan du code-barres', () => {
  beforeEach(() => setDesktop(true));

  async function openScan(handlers) {
    mockApi({ 'GET /auth/me': { body: alice }, ...carnet, ...handlers });
    renderApp('/aliments');
    // Deux boutons existent (PC et téléphone, un seul visible grâce au CSS) : on prend le premier
    await screen.findByText(/pas encore créé d’aliment/);
    await userEvent.click(screen.getAllByRole('button', { name: 'Scanner un code-barres' })[0]);
    return screen.findByRole('dialog');
  }

  it('retrouve un produit par son numéro tapé à la main puis ouvre sa fiche', async () => {
    const dialog = await openScan({
      'GET /foods/barcode/5060334870123': { body: siggis },
      'GET /foods/2': { body: siggis },
      'GET /foods/2/recipes': { body: [] },
    });
    await userEvent.type(within(dialog).getByLabelText('Code-barres'), '5 060 334 870 123');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Chercher' }));
    expect(await within(dialog).findByText(/Skyr nature 0 %/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Utiliser cet aliment' }));
    expect(await screen.findByText('Ta portion')).toBeInTheDocument();
  });

  it('refuse un numéro trop court sans appeler l’API', async () => {
    const dialog = await openScan({});
    await userEvent.type(within(dialog).getByLabelText('Code-barres'), '123');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Chercher' }));
    expect(await within(dialog).findByText(/8 à 14 chiffres/)).toBeInTheDocument();
  });

  it.each([
    [404, 'Produit introuvable', /pas chez Open Food Facts/],
    [429, 'Trop de requêtes', /Trop de produits cherchés/],
    [502, 'Open Food Facts ne répond pas, réessaie plus tard', /Open Food Facts ne répond pas/],
  ])('gère l’erreur %s', async (status, message, expected) => {
    const dialog = await openScan({
      'GET /foods/barcode/5060334870123': apiError(status, message),
    });
    await userEvent.type(within(dialog).getByLabelText('Code-barres'), '5060334870123');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Chercher' }));
    expect(await within(dialog).findByText(expected)).toBeInTheDocument();
  });
});

describe('Fiche d’un aliment', () => {
  beforeEach(() => setDesktop(false));

  it('calcule une portion et affiche la valeur d’origine d’un aliment corrigé', async () => {
    const corrected = {
      ...skyr,
      isCorrected: true,
      original: { name: 'Skyr nature', energyKcal: 65, proteinsG: 10.4 },
    };
    mockApi({
      'GET /auth/me': { body: alice },
      'GET /foods/1': { body: corrected },
      'GET /foods/1/recipes': { body: [] },
    });
    const { container } = renderApp('/aliments/1');
    const input = await screen.findByLabelText('Poids de la portion, en grammes');
    await userEvent.clear(input);
    await userEvent.type(input, '150');
    expect(screen.getByText('95 kcal')).toBeInTheDocument();
    expect(
      screen.getByText(/Valeur d’origine Ciqual : 65 kcal, 10,4 g de protéines/),
    ).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it('montre « Corriger » seulement à un admin, sur un aliment commun', async () => {
    mockApi({
      'GET /auth/me': { body: alice },
      'GET /foods/1': { body: skyr },
      'GET /foods/1/recipes': { body: [] },
    });
    const { unmount } = renderApp('/aliments/1');
    await screen.findByText('Ta portion');
    expect(screen.queryByRole('button', { name: 'Corriger' })).not.toBeInTheDocument();
    unmount();

    mockApi({
      'GET /auth/me': { body: admin },
      'GET /foods/1': { body: skyr },
      'GET /foods/1/recipes': { body: [] },
    });
    renderApp('/aliments/1');
    expect(await screen.findByRole('button', { name: 'Corriger' })).toBeInTheDocument();
  });

  it('envoie seulement les valeurs changées pour une correction', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { body: admin },
      'GET /foods/1': { body: skyr },
      'GET /foods/1/recipes': { body: [] },
      'PUT /admin/foods/1/correction': { body: { ...skyr, energyKcal: 65 } },
    });
    renderApp('/aliments/1');
    await userEvent.click(await screen.findByRole('button', { name: 'Corriger' }));
    const dialog = await screen.findByRole('dialog');
    const kcal = within(dialog).getByLabelText('Calories (kcal)');
    await userEvent.clear(kcal);
    await userEvent.type(kcal, '65');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Enregistrer la correction' }),
    );
    await waitFor(() =>
      expect(sentBody(fetchMock, 'PUT /admin/foods/1/correction')).toEqual({ energyKcal: 65 }),
    );
    expect(await screen.findByText('Correction enregistrée.')).toBeInTheDocument();
  });

  it('retaper la valeur d’origine sur un aliment corrigé retire la correction', async () => {
    const corrige = {
      ...skyr,
      energyKcal: 65,
      isCorrected: true,
      original: { name: 'Skyr nature', energyKcal: 63, proteinsG: 11, carbsG: 4, fatsG: 0.2 },
      correctionNote: null,
    };
    const fetchMock = mockApi({
      'GET /auth/me': { body: admin },
      'GET /foods/1': { body: corrige },
      'GET /foods/1/recipes': { body: [] },
      'DELETE /admin/foods/1/correction': { status: 204 },
    });
    renderApp('/aliments/1');
    await userEvent.click(await screen.findByRole('button', { name: 'Corriger' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/d’origine \(Ciqual\)/)).toBeInTheDocument();
    const kcal = within(dialog).getByLabelText('Calories (kcal)');
    await userEvent.clear(kcal);
    await userEvent.type(kcal, '63');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Enregistrer la correction' }),
    );
    expect(await screen.findByText('Retour à la valeur d’origine.')).toBeInTheDocument();
    expect(screen.queryByText(/Change au moins une valeur/)).toBeNull();
    expect(
      fetchMock.mock.calls.some(
        ([u, init]) => String(u).includes('/admin/foods/1/correction') && init?.method === 'DELETE',
      ),
    ).toBe(true);
  });

  it('propose « Modifier » pour mon aliment', async () => {
    mockApi({
      'GET /auth/me': { body: alice },
      'GET /foods/4': { body: mine },
      'GET /foods/4/recipes': { body: [] },
    });
    renderApp('/aliments/4');
    expect(await screen.findByRole('link', { name: 'Modifier' })).toHaveAttribute(
      'href',
      '/aliments/4/modifier',
    );
  });

  it('dit quand l’aliment n’existe pas', async () => {
    mockApi({ 'GET /auth/me': { body: alice }, 'GET /foods/99': apiError(404, 'x') });
    renderApp('/aliments/99');
    expect(await screen.findByText(/n'existe pas/)).toBeInTheDocument();
  });
});

describe('Aliment perso (formulaire)', () => {
  beforeEach(() => setDesktop(false));

  it('vérifie les saisies avant l’envoi, avec le message de la maquette', async () => {
    const fetchMock = mockApi({ 'GET /auth/me': { body: alice } });
    const { container } = renderApp('/aliments/nouveau');
    await userEvent.type(await screen.findByLabelText('Nom'), 'Skyr maison');
    await userEvent.type(screen.getByLabelText('Calories (kcal)'), '57');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer l’aliment' }));
    expect((await screen.findAllByText('Indique un nombre, même 0')).length).toBe(3);
    expect(fetchMock.mock.calls.some(([, o]) => o?.method === 'POST')).toBe(false);
    await expectNoA11yViolations(container);
  });

  it('crée l’aliment (virgule acceptée) et ouvre sa fiche', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { body: alice },
      'POST /foods': { status: 201, body: { ...mine, id: 7 } },
      'GET /foods/7': { body: { ...mine, id: 7 } },
    });
    renderApp('/aliments/nouveau');
    await userEvent.type(await screen.findByLabelText('Nom'), 'Skyr maison');
    await userEvent.type(screen.getByLabelText('Calories (kcal)'), '57');
    await userEvent.type(screen.getByLabelText('Protéines (g)'), '10,5');
    await userEvent.type(screen.getByLabelText('Glucides (g)'), '4');
    await userEvent.type(screen.getByLabelText('Lipides (g)'), '0');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer l’aliment' }));
    expect(await screen.findByText('Aliment enregistré.')).toBeInTheDocument();
    expect(sentBody(fetchMock, 'POST /foods')).toEqual({
      name: 'Skyr maison',
      brand: null,
      energyKcal: 57,
      proteinsG: 10.5,
      carbsG: 4,
      fatsG: 0,
      barcode: null,
    });
  });

  it('reprend le code-barres d’un scan sans résultat et l’envoie', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { body: alice },
      'POST /foods': { status: 201, body: { ...mine, id: 7 } },
      'GET /foods/7': { body: { ...mine, id: 7 } },
    });
    renderApp('/aliments/nouveau?code=3017620422003');
    expect(await screen.findByLabelText('Code-barres (facultatif)')).toHaveValue('3017620422003');
    await userEvent.type(screen.getByLabelText('Nom'), 'Pâte à tartiner');
    for (const label of ['Calories (kcal)', 'Protéines (g)', 'Glucides (g)', 'Lipides (g)']) {
      await userEvent.type(screen.getByLabelText(label), '1');
    }
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer l’aliment' }));
    expect(await screen.findByText('Aliment enregistré.')).toBeInTheDocument();
    expect(sentBody(fetchMock, 'POST /foods').barcode).toBe('3017620422003');
  });

  it('refuse un code-barres qui n’a pas 8 à 14 chiffres', async () => {
    mockApi({ 'GET /auth/me': { body: alice } });
    renderApp('/aliments/nouveau');
    await userEvent.type(await screen.findByLabelText('Code-barres (facultatif)'), '123');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer l’aliment' }));
    expect(
      await screen.findByText('Le code-barres doit contenir 8 à 14 chiffres'),
    ).toBeInTheDocument();
  });

  it('affiche sous le champ l’erreur renvoyée par l’API', async () => {
    mockApi({
      'GET /auth/me': { body: alice },
      'POST /foods': apiError(400, 'Données invalides', [
        { path: ['name'], message: 'Le nom est obligatoire' },
      ]),
    });
    renderApp('/aliments/nouveau');
    await userEvent.type(await screen.findByLabelText('Nom'), ' a');
    for (const label of ['Calories (kcal)', 'Protéines (g)', 'Glucides (g)', 'Lipides (g)']) {
      await userEvent.type(screen.getByLabelText(label), '1');
    }
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer l’aliment' }));
    expect(await screen.findByText('Le nom est obligatoire')).toBeInTheDocument();
  });

  it('supprime un aliment utilisé : explique qu’il est rangé (archivé)', async () => {
    mockApi({
      'GET /auth/me': { body: alice },
      'GET /foods/4': { body: mine },
      'GET /foods/4/recipes': { body: [] },
      'DELETE /foods/4': { body: { result: 'archived' } },
      'GET /foods/mine?limit=50': page([]),
    });
    renderApp('/aliments/4/modifier');
    await userEvent.click(await screen.findByRole('button', { name: 'Supprimer cet aliment' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/il sera rangé/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer cet aliment' }));
    expect(await screen.findByText(/il est rangé/)).toBeInTheDocument();
  });

  it('refuse de modifier l’aliment d’un autre', async () => {
    mockApi({
      'GET /auth/me': { body: alice },
      'GET /foods/1': { body: skyr },
      'GET /foods/1/recipes': { body: [] },
    });
    renderApp('/aliments/1/modifier');
    expect(await screen.findByText(/que tes propres aliments/)).toBeInTheDocument();
  });
});

describe('Aliments, le carnet et la fiche en pleine page', () => {
  beforeEach(() => {
    setDesktop(false);
    window.localStorage.clear();
  });

  const yaourt = {
    ...skyr,
    id: 9,
    name: 'Yaourt nature',
    energyKcal: 46,
    measures: {
      gramsPerMl: 1.03,
      gramsPerMlSource: 'reference',
      pieceGrams: null,
      source: 'USDA FoodData Central (densité : fdc 1)',
    },
  };

  it('montre mes aliments et ceux qui reviennent dans mes recettes', async () => {
    mockApi({
      'GET /auth/me': { body: alice },
      'GET /foods/mine?limit=6': page([mine]),
      'GET /foods/frequent?limit=12': { body: [{ food: skyr, uses: 5 }] },
      'GET /foods/frequent?limit=24': { body: [{ food: skyr, uses: 5 }] },
    });
    const { container } = renderApp('/aliments');
    expect(await screen.findByText('Skyr maison')).toBeInTheDocument();
    expect(screen.getByText('Skyr nature')).toBeInTheDocument();
    expect(screen.getByText('5 recettes')).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it('garde les aliments ouverts dans « Vus récemment », qu’on peut effacer', async () => {
    mockApi({
      'GET /auth/me': { body: alice },
      'GET /foods/9': { body: yaourt },
      'GET /foods/9/recipes': { body: [] },
      ...carnet,
    });
    const { router, unmount } = renderApp('/aliments/9');
    await screen.findByText('Ta portion');
    unmount();
    renderApp('/aliments');
    expect(await screen.findByText('Vus récemment')).toBeInTheDocument();
    expect(screen.getByText('Yaourt nature')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Effacer' }));
    expect(screen.queryByText('Vus récemment')).not.toBeInTheDocument();
    expect(router).toBeDefined();
  });

  it('une mesure ménagère remplit les grammes, et l’étiquette suit', async () => {
    mockApi({
      'GET /auth/me': { body: alice },
      'GET /foods/9': { body: yaourt },
      'GET /foods/9/recipes': {
        body: [{ id: 3, kind: 'recipe', title: 'Sauce yaourt', photoUrl: null, grams: 150 }],
      },
    });
    const { container } = renderApp('/aliments/9');
    await userEvent.click(await screen.findByRole('button', { name: /1 c\. à soupe · 15 g/ }));
    expect(screen.getByLabelText('Poids de la portion, en grammes')).toHaveValue('15');
    expect(screen.getByText('Pour 15 g')).toBeInTheDocument();
    expect(screen.getByText('7 kcal')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /Sauce yaourt/ })).toHaveAttribute(
      'href',
      '/recettes/3',
    );
    await expectNoA11yViolations(container);
  });

  it('dit quand l’aliment n’est dans aucune recette', async () => {
    mockApi({
      'GET /auth/me': { body: alice },
      'GET /foods/9': { body: yaourt },
      'GET /foods/9/recipes': { body: [] },
    });
    renderApp('/aliments/9');
    expect(await screen.findByText(/n’est dans aucune de tes recettes/)).toBeInTheDocument();
  });
});

describe('Aliments, aperçu à droite (PC)', () => {
  beforeEach(() => window.localStorage.clear());

  const recherche = {
    'GET /auth/me': { body: alice },
    'GET /foods?q=skyr&limit=50': page([skyr, siggis]),
    'GET /foods/off/search?q=skyr': page([]),
    'GET /foods/1': { body: skyr },
    'GET /foods/1/recipes': { body: [] },
    'GET /foods/2': { body: siggis },
    'GET /foods/2/recipes': { body: [] },
  };

  it('montre le premier résultat en aperçu, sans rien écrire dans l’adresse', async () => {
    setDesktop(true);
    mockApi(recherche);
    const { router, container } = renderApp('/aliments?q=skyr');
    const apercu = await screen.findByRole('complementary', { name: 'Aperçu de l’aliment' });
    expect(await within(apercu).findByRole('heading', { name: 'Skyr nature' })).toBeInTheDocument();
    expect(within(apercu).getByRole('link', { name: 'Voir la fiche complète' })).toHaveAttribute(
      'href',
      '/aliments/1',
    );
    // Aperçu par défaut : rien dans l'adresse, mais une croix pour le fermer
    expect(router.state.location.search).toBe('?q=skyr');
    await userEvent.click(within(apercu).getByRole('button', { name: 'Fermer l’aperçu' }));
    expect(router.state.location.search).toBe('?q=skyr&v=0');
    expect(screen.queryByRole('complementary', { name: 'Aperçu de l’aliment' })).toBeNull();
    await expectNoA11yViolations(container);
  });

  it('un clic sur une ligne ouvre son aperçu, la garde dans « Vus récemment », et Échap le ferme pour de bon', async () => {
    setDesktop(true);
    mockApi(recherche);
    const { router } = renderApp('/aliments?q=skyr');
    await screen.findByRole('complementary', { name: 'Aperçu de l’aliment' });
    await userEvent.click(screen.getByRole('link', { name: /Skyr nature 0 %/ }));
    const apercu = await screen.findByRole('complementary', { name: 'Aperçu de l’aliment' });
    expect(await within(apercu).findByRole('heading', { name: 'Skyr nature 0 %' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/aliments');
    expect(router.state.location.search).toBe('?q=skyr&v=2');
    expect(lireVus(alice.id).map((food) => food.name)).toEqual(['Skyr nature 0 %']);
    await userEvent.keyboard('{Escape}');
    expect(router.state.location.search).toBe('?q=skyr&v=0');
    expect(screen.queryByRole('complementary', { name: 'Aperçu de l’aliment' })).toBeNull();
  });

  it('pas de résultats : pas d’aperçu', async () => {
    setDesktop(true);
    mockApi({ 'GET /auth/me': { body: alice }, 'GET /foods?q=zzz&limit=50': page([]) });
    renderApp('/aliments?q=zzz');
    await screen.findByText('Aucun résultat');
    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('ouvre l’aperçu d’un aliment du carnet, et l’ajoute aux « Vus récemment »', async () => {
    setDesktop(true);
    mockApi({
      'GET /auth/me': { body: alice },
      'GET /foods/mine?limit=6': page([mine]),
      'GET /foods/frequent?limit=12': { body: [{ food: skyr, uses: 5 }] },
      'GET /foods/frequent?limit=24': { body: [{ food: skyr, uses: 5 }] },
      'GET /foods/1': { body: skyr },
      'GET /foods/1/recipes': { body: [] },
    });
    const { router } = renderApp('/aliments');
    await userEvent.click(await screen.findByRole('link', { name: /Skyr nature/ }));
    await new Promise((r) => setTimeout(r, 200));
    const apercu = await screen.findByRole('complementary', { name: 'Aperçu de l’aliment' });
    expect(await within(apercu).findByRole('heading', { name: 'Skyr nature' })).toBeVisible();
    expect(router.state.location.search).toBe('?v=1');
    expect(await screen.findByText('Vus récemment')).toBeInTheDocument();
  });

  describe('aperçu par défaut du carnet', () => {
    const base = {
      'GET /auth/me': { body: alice },
      'GET /foods/1': { body: skyr },
      'GET /foods/1/recipes': { body: [] },
      'GET /foods/4': { body: mine },
      'GET /foods/4/recipes': { body: [] },
      'GET /foods/2': { body: siggis },
      'GET /foods/2/recipes': { body: [] },
    };
    const titreApercu = async (nom) => {
      const apercu = await screen.findByRole('complementary', { name: 'Aperçu de l’aliment' });
      expect(await within(apercu).findByRole('heading', { name: nom })).toBeVisible();
      expect(within(apercu).getByRole('button', { name: 'Fermer l’aperçu' })).toBeInTheDocument();
      return apercu;
    };

    it('prend d’abord le premier des « Vus récemment », sans rien écrire dans l’adresse', async () => {
      setDesktop(true);
      ajouterVu(alice.id, siggis);
      mockApi({
        ...base,
        'GET /foods/mine?limit=6': page([mine]),
        'GET /foods/frequent?limit=24': { body: [{ food: skyr, uses: 5 }] },
      });
      const { router } = renderApp('/aliments');
      await titreApercu('Skyr nature 0 %');
      expect(router.state.location.search).toBe('');
      expect(screen.getByRole('link', { name: /Skyr nature 0 %/ })).toHaveAttribute(
        'aria-current',
        'true',
      );
    });

    it('sinon le premier de « Souvent dans tes recettes »', async () => {
      setDesktop(true);
      mockApi({
        ...base,
        'GET /foods/mine?limit=6': page([mine]),
        'GET /foods/frequent?limit=24': { body: [{ food: skyr, uses: 5 }] },
      });
      const { router } = renderApp('/aliments');
      await titreApercu('Skyr nature');
      expect(router.state.location.search).toBe('');
    });

    it('sinon le premier de « Mes aliments »', async () => {
      setDesktop(true);
      mockApi({
        ...base,
        'GET /foods/mine?limit=6': page([mine]),
        ...{ 'GET /foods/frequent?limit=24': { body: [] } },
      });
      renderApp('/aliments');
      await titreApercu('Skyr maison');
    });

    it('aucun aliment : pas d’aperçu, mais un accueil qui propose de créer', async () => {
      setDesktop(true);
      mockApi({ ...base, ...carnet });
      renderApp('/aliments');
      expect(await screen.findByText('Ton carnet est vide pour l’instant')).toBeInTheDocument();
      expect(screen.queryByRole('complementary')).toBeNull();
    });

    it('sur téléphone, le carnet n’ouvre aucun aperçu', async () => {
      setDesktop(false);
      mockApi({
        ...base,
        'GET /foods/mine?limit=6': page([mine]),
        'GET /foods/frequent?limit=12': { body: [{ food: skyr, uses: 5 }] },
      });
      renderApp('/aliments');
      await screen.findByText('Skyr maison');
      expect(screen.queryByRole('complementary')).toBeNull();
    });
  });

  it('sur téléphone, un clic ouvre la fiche et il n’y a pas d’aperçu', async () => {
    setDesktop(false);
    mockApi({
      ...recherche,
      'GET /foods/1': { body: skyr },
    });
    const { router } = renderApp('/aliments?q=skyr');
    expect(screen.queryByRole('complementary')).toBeNull();
    await userEvent.click(await screen.findByRole('link', { name: /Skyr nature 0 %/ }));
    expect(router.state.location.pathname).toBe('/aliments/2');
  });
});
