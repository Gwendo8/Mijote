import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../test/axe.js';
import { alice, mockApi, renderApp, sentBody } from '../../test/helpers.jsx';

// Saisie des ingrédients en une ligne (maquette 19) : choix automatique de l'aliment, « C'est lequel ? », feuille.
const TEMPS = { timeout: 4000 };

const aliment = (id, name, extra = {}) => ({
  id,
  source: 'ciqual',
  name,
  brand: null,
  category: null,
  energyKcal: 100,
  proteinsG: 5,
  carbsG: 10,
  fatsG: 2,
  measures: null,
  ...extra,
});
const oignon = aliment(10, 'Oignon, cru', {
  energyKcal: 34,
  measures: { gramsPerMl: null, gramsPerMlSource: null, pieceGrams: 110, source: 'USDA' },
});
const pois = aliment(11, 'Pois chiche, appertisé, égoutté', { energyKcal: 125 });
const rouge = aliment(20, 'Pâte de curry rouge', { source: 'off', energyKcal: 120 });
const vert = aliment(21, 'Pâte de curry vert', { source: 'off', energyKcal: 150 });
const poudre = aliment(22, 'Curry, poudre', { energyKcal: 330 });
const potPlein = aliment(30, 'Yaourt nature');
// Ciqual ne donne pas ses calories (2026-12-08)
const tomateSechee = aliment(40, 'Tomate, séchée', { energyKcal: null, proteinsG: 14.1 });
const maTomate = aliment(41, 'Tomate, séchée', {
  source: 'user',
  energyKcal: 260,
  proteinsG: 14.1,
});
const mesTomates = `GET /foods?${new URLSearchParams({ q: 'Tomate, séchée', source: 'user', limit: 20 })}`;

const choix = (word, foods = []) => ({
  body: {
    word,
    unique: foods.length === 1,
    choices: foods.map((food) => ({ food, uses: 2, lastUsedAt: '2026-12-01T10:00:00.000Z' })),
  },
});
const page = (items) => ({ body: { items, total: items.length, page: 1, limit: 8 } });
const base = { 'GET /auth/me': { body: alice }, 'GET /tags': { body: [] } };

beforeEach(() => {
  window.matchMedia = vi.fn().mockImplementation(() => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  delete window.matchMedia;
});

const ouvrir = (handlers) => {
  const fetchMock = mockApi({
    ...base,
    'POST /recipes': { status: 201, body: { id: 12, kind: 'recipe', title: 'Curry' } },
    'GET /recipes/12': {
      body: {
        id: 12,
        kind: 'recipe',
        title: 'Curry',
        servings: 1,
        isMine: true,
        owner: alice,
        tags: [],
        sharedWith: [],
        ingredients: [],
        visibility: 'private',
        nutrition: {},
      },
    },
    ...handlers,
  });
  renderApp('/recettes/nouveau');
  return fetchMock;
};
const taper = async (numero, texte) =>
  userEvent.type(await screen.findByLabelText(`Ingrédient ${numero}`), texte);
// Rien n'est choisi tout seul : le choix passé est en tête de « C'est lequel ? », Entrée le valide
const valider = async () => {
  await screen.findByRole('group', { name: 'C’est lequel ?' }, TEMPS);
  await userEvent.keyboard('{Enter}');
};

describe('Nouvelle recette : une ligne par ingrédient', () => {
  it('un seul choix passé : proposé en tête sans être pris tout seul ; Entrée le valide, écrit dessous avec ses kcal', async () => {
    const fetchMock = ouvrir({ 'GET /foods/choices?q=1+oignon': choix('oignon', [oignon]) });
    await userEvent.type(await screen.findByLabelText('Titre'), 'Curry');
    await taper(1, '1 oignon');
    const question = await screen.findByRole('group', { name: 'C’est lequel ?' }, TEMPS);
    expect(within(question).getAllByRole('button')[0]).toHaveTextContent(/^Oignon, cru/);
    expect(within(question).getAllByRole('button')[0]).toHaveAttribute('aria-current', 'true');
    expect(screen.getByText('à préciser')).toBeInTheDocument();
    await userEvent.keyboard('{Enter}');
    expect(await screen.findByText('Oignon, cru')).toBeInTheDocument();
    expect(screen.getByText('· 110 g', { exact: false })).toBeInTheDocument();
    expect(screen.getAllByText('37 kcal').length).toBeGreaterThan(0);
    expect(screen.queryByRole('group', { name: 'C’est lequel ?' })).not.toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Enregistrer la recette' }).at(-1));
    await screen.findByText('Recette enregistrée.');
    expect(sentBody(fetchMock, 'POST /recipes').ingredients).toEqual([
      { label: '1 oignon', foodId: 10, grams: 110, isNegligible: false },
    ]);
  });

  it('plusieurs choix passés : ne choisit pas, demande « C’est lequel ? » avec ses choix d’abord', async () => {
    ouvrir({
      'GET /foods/choices?q=2+c.+%C3%A0+s.+de+p%C3%A2te+de+curry': choix('pate de curry', [
        rouge,
        vert,
      ]),
      'GET /foods?q=pate+de+curry&limit=8': page([poudre, rouge]),
    });
    await taper(1, '2 c. à s. de pâte de curry');
    const question = await screen.findByRole('group', { name: 'C’est lequel ?' }, TEMPS);
    const noms = within(question)
      .getAllByRole('button')
      .map((bouton) => bouton.textContent);
    expect(noms[0]).toMatch(/^Pâte de curry rouge/);
    expect(noms[1]).toMatch(/^Pâte de curry vert/);
    expect(noms[2]).toMatch(/^Curry, poudre/); // la recherche normale, sans doublon
    expect(noms.filter((nom) => /^Pâte de curry rouge/.test(nom))).toHaveLength(1);
    expect(screen.getByText('à préciser')).toBeInTheDocument();
    // Un choix : la ligne est reliée, la question disparaît ; « 2 c. à s. » de pâte ne se pèse pas sans
    // densité connue : la feuille s'ouvre toute seule pour demander le poids
    await userEvent.click(within(question).getByRole('button', { name: /Pâte de curry vert/ }));
    expect(screen.queryByRole('group', { name: 'C’est lequel ?' })).not.toBeInTheDocument();
    const fenetre = await screen.findByRole('dialog');
    expect(within(fenetre).getByText('Pâte de curry vert')).toBeInTheDocument();
    await userEvent.type(within(fenetre).getByLabelText('Poids (g)'), '30');
    await userEvent.click(within(fenetre).getByRole('button', { name: 'Garder cet aliment' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getAllByText('45 kcal').length).toBeGreaterThan(0);
  });

  it('aucun choix passé : « C’est lequel ? » avec la recherche normale, « Plus tard » laisse « à préciser »', async () => {
    ouvrir({
      'GET /foods/choices?q=sauce+soja': choix('sauce soja'),
      'GET /foods?q=sauce+soja&limit=8': page([aliment(40, 'Sauce soja')]),
    });
    await taper(1, 'sauce soja');
    const question = await screen.findByRole('group', { name: 'C’est lequel ?' }, TEMPS);
    expect(within(question).getByRole('button', { name: /Sauce soja/ })).toBeInTheDocument();
    await userEvent.click(within(question).getByRole('button', { name: 'Plus tard' }));
    expect(screen.queryByRole('group', { name: 'C’est lequel ?' })).not.toBeInTheDocument();
    expect(screen.getByText('à préciser')).toBeInTheDocument();
    // On touche « à préciser » pour rouvrir les propositions
    await userEvent.click(screen.getByRole('button', { name: /à préciser/ }));
    expect(screen.getByRole('group', { name: 'C’est lequel ?' })).toBeInTheDocument();
  });

  it('moins de 3 propositions : demande aussi à Open Food Facts, une seule fois, et ses produits se choisissent', async () => {
    const skyr = aliment(50, 'Skyr nature 0 %', {
      source: 'off',
      brand: 'Siggi’s',
      energyKcal: 57,
    });
    const fetchMock = ouvrir({
      'GET /foods/choices?q=skyr': choix('skyr'),
      'GET /foods?q=skyr&limit=8': page([]),
      'GET /foods/off/search?q=skyr': page([skyr]),
    });
    await taper(1, 'skyr');
    const question = await screen.findByRole('group', { name: 'C’est lequel ?' }, TEMPS);
    expect(
      within(question).getByText('Je cherche aussi chez Open Food Facts…'),
    ).toBeInTheDocument();
    expect(
      await within(question).findByRole('button', { name: /Skyr nature 0 %/ }, TEMPS),
    ).toBeInTheDocument();
    expect(within(question).getByText(/Siggi’s, produit Open Food Facts/)).toBeInTheDocument();
    const appels = fetchMock.mock.calls.filter(([url]) => String(url).includes('/off/search'));
    expect(appels).toHaveLength(1);
  });

  it('Open Food Facts surchargé : le dit dans « C’est lequel ? » au lieu de se taire', async () => {
    ouvrir({
      'GET /foods/choices?q=babybel': choix('babybel'),
      'GET /foods?q=babybel&limit=8': page([]),
      'GET /foods/off/search?q=babybel': {
        status: 502,
        body: { error: { message: 'Open Food Facts est surchargé pour le moment' } },
      },
    });
    await taper(1, 'babybel');
    const question = await screen.findByRole('group', { name: 'C’est lequel ?' }, TEMPS);
    expect(
      await within(question).findByText(/Open Food Facts n’a pas pu répondre/, {}, TEMPS),
    ).toBeInTheDocument();
  });

  it('frappe lente, lettre par lettre (téléphone) : un seul appel à Open Food Facts, pour le mot fini', async () => {
    const off = [];
    mockApi(base).mockImplementation(async (url) => {
      const u = decodeURIComponent(String(url));
      if (u.includes('/auth/me')) return Response.json(alice);
      if (u.includes('/tags')) return Response.json([]);
      const q = new URL(u, 'http://localhost').searchParams.get('q');
      if (u.includes('/foods/choices')) return Response.json(choix(q.trim()).body);
      if (u.includes('/off/search')) {
        off.push(q);
        return Response.json(page([]).body);
      }
      return Response.json(page([]).body);
    });
    renderApp('/recettes/nouveau');
    const user = userEvent.setup({ delay: 500 });
    await user.type(await screen.findByLabelText('Ingrédient 1'), 'nutella');
    await waitFor(() => expect(off).toEqual(['nutella']), { timeout: 3000 });
  }, 15000);

  it('mot de moins de 3 lettres : ne demande rien à Open Food Facts', async () => {
    const fetchMock = ouvrir({
      'GET /foods/choices?q=pk': choix('pk'),
      'GET /foods?q=pk&limit=8': page([]),
    });
    await taper(1, 'pk');
    const question = await screen.findByRole('group', { name: 'C’est lequel ?' }, TEMPS);
    expect(within(question).getByText(/Aucun aliment trouvé pour « pk »/)).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 1500));
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/off/search'))).toBe(false);
  });

  it('assez de propositions dans la base : ne dérange pas Open Food Facts', async () => {
    const fetchMock = ouvrir({
      'GET /foods/choices?q=curry': choix('curry'),
      'GET /foods?q=curry&limit=8': page([rouge, vert, poudre]),
    });
    await taper(1, 'curry');
    await screen.findByRole('group', { name: 'C’est lequel ?' }, TEMPS);
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/off/search'))).toBe(false);
  });

  it('sel, poivre, eau : « pas compté » tout seul ; « Ne pas compter » le fait aussi à la main', async () => {
    const fetchMock = ouvrir({
      'GET /foods/choices?q=sel': choix('sel'),
      'GET /foods/choices?q=truc': choix('truc'),
      'GET /foods?q=truc&limit=8': page([]),
    });
    await userEvent.type(await screen.findByLabelText('Titre'), 'Soupe');
    await taper(1, 'sel');
    expect(await screen.findByText('Pas compté (sel, poivre, eau)', {}, TEMPS)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ajoute une ligne…' }));
    await userEvent.type(screen.getByLabelText('Ingrédient 2'), 'truc');
    const question = await screen.findByRole('group', { name: 'C’est lequel ?' }, TEMPS);
    await userEvent.click(within(question).getByRole('button', { name: 'Ne pas compter' }));
    expect(screen.getAllByText('Pas compté (sel, poivre, eau)')).toHaveLength(2);
    await userEvent.click(screen.getAllByRole('button', { name: 'Enregistrer la recette' }).at(-1));
    await screen.findByText('Recette enregistrée.');
    expect(sentBody(fetchMock, 'POST /recipes').ingredients).toEqual([
      { label: 'sel', foodId: null, grams: null, isNegligible: true },
      { label: 'truc', foodId: null, grams: null, isNegligible: true },
    ]);
  });

  it('change l’aliment d’une ligne par la feuille : poids lu dans la ligne, une seule ligne touchée', async () => {
    const fetchMock = ouvrir({
      'GET /foods/choices?q=400+g+de+pois+chiches': choix('pois chiche', [pois]),
      'GET /foods/choices?q=1+oignon': choix('oignon', [oignon]),
      'GET /foods?q=pois+chiche&limit=50': {
        body: { items: [pois, aliment(12, 'Pois chiche, sec')], total: 2 },
      },
    });
    await userEvent.type(await screen.findByLabelText('Titre'), 'Curry');
    await taper(1, '400 g de pois chiches');
    await valider();
    await screen.findByText('Pois chiche, appertisé, égoutté');
    await userEvent.click(screen.getByRole('button', { name: /Ajoute une ligne/ }));
    await userEvent.type(screen.getByLabelText('Ingrédient 2'), '1 oignon');
    await valider();
    await screen.findByText('Oignon, cru');
    // On touche l'aliment de la ligne 1 : la feuille s'ouvre sur son poids, « Changer d'aliment » ramène à la recherche
    await userEvent.click(screen.getByRole('button', { name: /Pois chiche, appertisé/ }));
    const fenetre = await screen.findByRole('dialog', {
      name: 'Quel aliment pour « 400 g de pois chiches » ?',
    });
    expect(within(fenetre).getByLabelText('Poids (g)')).toHaveValue('400');
    await userEvent.click(within(fenetre).getByRole('button', { name: 'Changer d’aliment' }));
    expect(within(fenetre).getByLabelText('Chercher un aliment')).toHaveValue('pois chiche');
    await userEvent.click(await within(fenetre).findByRole('button', { name: /Pois chiche, sec/ }));
    expect(within(fenetre).getByLabelText('Poids (g)')).toHaveValue('400');
    await userEvent.click(within(fenetre).getByRole('button', { name: 'Garder cet aliment' }));
    expect(screen.getByText('Pois chiche, sec')).toBeInTheDocument();
    expect(screen.getByText('Oignon, cru')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Enregistrer la recette' }).at(-1));
    await screen.findByText('Recette enregistrée.');
    expect(sentBody(fetchMock, 'POST /recipes').ingredients).toEqual([
      { label: '400 g de pois chiches', foodId: 12, grams: 400, isNegligible: false },
      { label: '1 oignon', foodId: 10, grams: 110, isNegligible: false },
    ]);
  });

  it('« 1 pot » : l’aliment est pris mais le poids est demandé dans la feuille', async () => {
    const fetchMock = ouvrir({
      'GET /foods/choices?q=1+pot+de+yaourt': choix('yaourt', [potPlein]),
    });
    await userEvent.type(await screen.findByLabelText('Titre'), 'Dessert');
    await taper(1, '1 pot de yaourt');
    // « 1 pot » ne se pèse pas : la feuille s'ouvre toute seule dès le choix
    await valider();
    const fenetre = await screen.findByRole('dialog');
    expect(within(fenetre).getByRole('status')).toHaveTextContent(/indique le poids en grammes/);
    await userEvent.type(within(fenetre).getByLabelText('Poids (g)'), '125');
    await userEvent.click(within(fenetre).getByRole('button', { name: 'Garder cet aliment' }));
    expect((await screen.findAllByText('125 kcal')).length).toBeGreaterThan(0);
    await userEvent.click(screen.getAllByRole('button', { name: 'Enregistrer la recette' }).at(-1));
    await screen.findByText('Recette enregistrée.');
    expect(sentBody(fetchMock, 'POST /recipes').ingredients[0]).toMatchObject({
      foodId: 30,
      grams: 125,
    });
  });

  it('aliment sans calories : le dit, et « Compléter les calories » crée mon aliment avec le poids de la ligne', async () => {
    const fetchMock = ouvrir({
      'GET /foods/choices?q=100+g+de+tomate+s%C3%A9ch%C3%A9e': choix('tomate sechee', [
        tomateSechee,
      ]),
      [mesTomates]: page([]),
      'POST /foods': { status: 201, body: maTomate },
    });
    await userEvent.type(await screen.findByLabelText('Titre'), 'Salade');
    await taper(1, '100 g de tomate séchée');
    await userEvent.click(await screen.findByRole('button', { name: /Tomate, séchée/ }, TEMPS));
    const fenetre = await screen.findByRole('dialog');
    expect(within(fenetre).getByRole('status')).toHaveTextContent(
      'Ciqual ne donne pas les calories de cet aliment',
    );
    // Pas d'admin : pas de lien de correction
    expect(within(fenetre).queryByRole('button', { name: /Corriger cet aliment/ })).toBeNull();
    await userEvent.click(within(fenetre).getByRole('button', { name: 'Compléter les calories' }));
    const formulaire = await screen.findByRole('dialog', { name: 'Compléter les calories' });
    expect(within(formulaire).getByLabelText('Nom')).toHaveValue('Tomate, séchée');
    expect(within(formulaire).getByLabelText('Protéines (g)')).toHaveValue('14,1');
    await userEvent.type(within(formulaire).getByLabelText('Calories (kcal)'), '260');
    await userEvent.click(
      within(formulaire).getByRole('button', { name: 'Enregistrer l’aliment' }),
    );
    expect((await screen.findAllByText('260 kcal')).length).toBeGreaterThan(0);
    // L'envoi du petit formulaire n'enregistre pas toute la recette
    expect(sentBody(fetchMock, 'POST /recipes')).toBeUndefined();
    expect(sentBody(fetchMock, 'POST /foods')).toMatchObject({
      name: 'Tomate, séchée',
      energyKcal: 260,
      proteinsG: 14.1,
    });
  });

  it('« Compléter les calories » reprend mon aliment du même nom au lieu d’en créer un deuxième', async () => {
    const fetchMock = ouvrir({
      'GET /foods/choices?q=100+g+de+tomate+s%C3%A9ch%C3%A9e': choix('tomate sechee', [
        tomateSechee,
      ]),
      [mesTomates]: page([maTomate]),
    });
    await taper(1, '100 g de tomate séchée');
    await userEvent.click(await screen.findByRole('button', { name: /Tomate, séchée/ }, TEMPS));
    const fenetre = await screen.findByRole('dialog');
    await userEvent.click(within(fenetre).getByRole('button', { name: 'Compléter les calories' }));
    expect((await screen.findAllByText('260 kcal')).length).toBeGreaterThan(0);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fetchMock.mock.calls.some(([, options]) => options?.method === 'POST')).toBe(false);
  });

  it('« Coller toute une liste » découpe en lignes (puces ignorées) et cherche chaque aliment', async () => {
    ouvrir({
      'GET /foods/choices?q=400+g+de+pois+chiches': choix('pois chiche', [pois]),
      'GET /foods/choices?q=1+oignon': choix('oignon', [oignon]),
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Coller toute une liste' }));
    const fenetre = await screen.findByRole('dialog');
    await userEvent.click(within(fenetre).getByLabelText('Une ligne par ingrédient'));
    await userEvent.paste('- 400 g de pois chiches\n\n• 1 oignon\n');
    await userEvent.click(within(fenetre).getByRole('button', { name: 'Ajouter ces lignes' }));
    expect(screen.getByLabelText('Ingrédient 1')).toHaveValue('400 g de pois chiches');
    expect(screen.getByLabelText('Ingrédient 2')).toHaveValue('1 oignon');
    expect(screen.queryByLabelText('Ingrédient 3')).not.toBeInTheDocument();
    // Chaque ligne est cherchée ; rien n'est choisi tout seul, chacune attend son choix
    await waitFor(() => expect(screen.getAllByText('à préciser')).toHaveLength(2), TEMPS);
  });

  it('indique le total par part et ce qui manque, est accessible', async () => {
    const { container } = renderRecette({
      'GET /foods/choices?q=1+oignon': choix('oignon', [oignon]),
      'GET /foods/choices?q=sauce+x': choix('sauce x'),
      'GET /foods?q=sauce+x&limit=8': page([]),
    });
    await taper(1, '1 oignon');
    await valider();
    await screen.findAllByText('37 kcal');
    await userEvent.click(screen.getByRole('button', { name: /Ajoute une ligne/ }));
    await userEvent.type(screen.getByLabelText('Ingrédient 2'), 'sauce x');
    await screen.findByText('à préciser', {}, TEMPS);
    expect(screen.getAllByText('sans sauce x').length).toBeGreaterThan(0);
    expect(screen.getByText('1 sur 2 comptés')).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
});

function renderRecette(handlers) {
  mockApi({ ...base, ...handlers });
  return renderApp('/recettes/nouveau');
}

describe('Modifier une recette : les lignes déjà reliées le restent', () => {
  const recette = {
    id: 12,
    kind: 'recipe',
    title: 'Curry',
    description: null,
    instructions: 'Cuire.',
    servings: 4,
    prepTimeMinutes: null,
    cookTimeMinutes: null,
    sourceUrl: null,
    photoUrl: null,
    visibility: 'private',
    owner: alice,
    isMine: true,
    tags: [],
    sharedWith: [],
    caloriesPerServingManual: null,
    proteinsPerServingManual: null,
    copiedFrom: null,
    nutrition: {},
    ingredients: [
      {
        id: 1,
        position: 0,
        label: '400 g de pois chiches',
        grams: 400,
        isNegligible: false,
        food: pois,
      },
      { id: 2, position: 1, label: '1 oignon', grams: 110, isNegligible: false, food: oignon },
    ],
  };

  it('affiche les lignes reliées sans rien chercher, garde l’aliment quand on change seulement la quantité, repart de zéro si le mot change', async () => {
    const fetchMock = mockApi({
      ...base,
      'GET /recipes/12': { body: recette },
      'PUT /recipes/12': { body: recette },
      'GET /foods/choices?q=500+g+de+pois+chiches': choix('pois chiche', [
        aliment(99, 'Autre pois'),
      ]),
      'GET /foods/choices?q=400+g+de+pois+chiches': choix('pois chiche', [pois]),
      'GET /foods/choices?q=1+%C3%A9chalote': choix('echalote', [aliment(50, 'Échalote, crue')]),
      'GET /foods/choices?q=1+oignon': choix('oignon', [oignon]),
    });
    renderApp('/recettes/12/modifier');
    expect(await screen.findByLabelText('Ingrédient 1')).toHaveValue('400 g de pois chiches');
    expect(screen.getByText('Pois chiche, appertisé, égoutté')).toBeInTheDocument();
    expect(screen.getAllByText('500 kcal').length).toBeGreaterThan(0);
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/foods'))).toBe(false);

    // 400 g → 500 g : même mot, l'aliment reste (même si un autre choix unique existe), les grammes suivent
    const ligne1 = screen.getByLabelText('Ingrédient 1');
    await userEvent.clear(ligne1);
    await userEvent.type(ligne1, '500 g de pois chiches');
    await waitFor(() => expect(screen.getAllByText('625 kcal').length).toBeGreaterThan(0), TEMPS);
    expect(screen.getByText('Pois chiche, appertisé, égoutté')).toBeInTheDocument();
    expect(screen.queryByText('Autre pois')).not.toBeInTheDocument();

    // oignon → échalote : le mot change, la ligne repart de zéro et le choix passé est proposé en tête
    const ligne2 = screen.getByLabelText('Ingrédient 2');
    await userEvent.clear(ligne2);
    await userEvent.type(ligne2, '1 échalote');
    await valider();
    // « 1 échalote » ne se pèse pas (pas de poids par pièce connu) : la feuille s'ouvre, on la ferme
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Fermer' }),
    );
    expect(screen.getByText('Échalote, crue')).toBeInTheDocument();

    await userEvent.click(screen.getAllByRole('button', { name: 'Enregistrer la recette' }).at(-1));
    await waitFor(() => expect(sentBody(fetchMock, 'PUT /recipes/12')).toBeTruthy());
    expect(sentBody(fetchMock, 'PUT /recipes/12').ingredients).toEqual([
      { label: '500 g de pois chiches', foodId: 11, grams: 500, isNegligible: false },
      { label: '1 échalote', foodId: 50, grams: null, isNegligible: false },
    ]);
  });
});

describe('Nouvelle assiette', () => {
  it('s’écrit comme une recette (« Dans l’assiette », sans étapes) et exige un aliment avec ses grammes', async () => {
    mockApi({
      ...base,
      'GET /foods/choices?q=miel': choix('miel'),
      'GET /foods?q=miel&limit=8': page([]),
    });
    const { container } = renderApp('/assiettes/nouveau');
    expect(await screen.findByRole('heading', { name: 'Dans l’assiette' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Étapes' })).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Nom de l’assiette'), 'Porridge');
    await taper(1, 'miel');
    await screen.findByText('à préciser', {}, TEMPS);
    await userEvent.click(screen.getAllByRole('button', { name: 'Enregistrer l’assiette' }).at(-1));
    expect(await screen.findByText(/doit contenir au moins un aliment/)).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
});
