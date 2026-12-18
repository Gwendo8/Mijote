import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../test/axe.js';
import { admin, alice, apiError, mockApi, renderApp, sentBody } from '../../test/helpers.jsx';

const lea = { id: 5, firstName: 'Léa', lastName: 'Durand' };
const nutrition = (k, p) => ({
  caloriesPerServing: k,
  proteinsPerServing: p,
  caloriesSource: k ? 'computed' : null,
  isComplete: k !== null,
  missingIngredients: k === null ? 1 : 0,
});
const short = (id, title, extra = {}) => ({
  id,
  kind: 'recipe',
  title,
  servings: 2,
  prepTimeMinutes: 15,
  cookTimeMinutes: 20,
  photoUrl: null,
  visibility: 'private',
  owner: alice,
  isMine: true,
  tags: [],
  nutrition: nutrition(270, 17),
  ...extra,
});
const food = {
  id: 1,
  source: 'ciqual',
  name: 'Œuf entier, cru',
  brand: null,
  energyKcal: 140,
  proteinsG: 12,
  carbsG: 1,
  fatsG: 10,
};
const detail = (extra = {}) => ({
  ...short(12, 'Shakshuka'),
  description: 'Des œufs pochés.',
  instructions: 'Faire revenir.\nAjouter les tomates.',
  sourceUrl: null,
  copiedFrom: null,
  sharedWith: [],
  caloriesPerServingManual: null,
  proteinsPerServingManual: null,
  tags: [{ id: 1, name: 'Végé' }],
  ingredients: [
    { id: 1, position: 0, label: '4 œufs', grams: 200, isNegligible: false, food },
    { id: 2, position: 1, label: '1 poivron', grams: null, isNegligible: false, food: null },
  ],
  nutrition: {
    ...nutrition(270, 17),
    total: { calories: 540, proteins: 34, carbs: 30, fats: 32 },
    perServing: { calories: 270, proteins: 17, carbs: 15, fats: 16 },
  },
  ...extra,
});
const tags = [
  { id: 1, name: 'Végé', position: 0 },
  { id: 2, name: 'Rapide', position: 1 },
];
const page = (items) => ({ body: { items, total: items.length, page: 1, limit: 50 } });
const base = { 'GET /auth/me': { body: alice }, 'GET /tags': { body: tags } };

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
])('Recettes, liste (%s)', (_name, desktop) => {
  beforeEach(() => setDesktop(desktop));

  it('affiche les étiquettes avec calories, protéines, durée et auteur, et est accessible', async () => {
    mockApi({
      ...base,
      'GET /recipes?kind=recipe&scope=all&limit=50': page([
        short(1, 'Shakshuka'),
        short(2, 'Pad thaï', { isMine: false, owner: lea, nutrition: nutrition(null, null) }),
      ]),
    });
    const { container } = renderApp('/recettes');
    expect(await screen.findByRole('heading', { name: 'Shakshuka' })).toBeInTheDocument();
    expect(screen.getAllByText('35 min').length).toBeGreaterThan(0);
    expect(screen.getByText('de Léa Durand')).toBeInTheDocument();
    expect(screen.getByText('kcal à compléter')).toBeInTheDocument();
    expect(screen.getByText('2 recettes')).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it('cherche sans accents et filtre par étiquette (dans l’adresse)', async () => {
    const fetchMock = mockApi({
      ...base,
      'GET /recipes?kind=recipe&scope=all&limit=50': page([short(1, 'Shakshuka')]),
      'GET /recipes?kind=recipe&scope=all&tagIds=1&limit=50': page([short(1, 'Shakshuka')]),
      'GET /recipes?kind=recipe&scope=all&q=epinards&tagIds=1&limit=50': page([]),
    });
    renderApp('/recettes');
    await screen.findByRole('heading', { name: 'Shakshuka' });
    const ouvrir = screen.queryByRole('button', { name: /^Filtres/ });
    if (ouvrir) await userEvent.click(ouvrir);
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Végé' }));
    if (ouvrir) await userEvent.click(screen.getByRole('button', { name: /^Voir/ }));
    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([u]) => String(u).includes('tagIds=1'))).toBe(true),
    );
    await userEvent.type(screen.getByLabelText('Chercher une recette'), 'epinards');
    expect(await screen.findByText('Aucune recette')).toBeInTheDocument();
  });

  it('invite à créer la première recette quand il n’y en a aucune', async () => {
    mockApi({ ...base, 'GET /recipes?kind=recipe&scope=all&limit=50': page([]) });
    renderApp('/recettes');
    expect(await screen.findByText('Créer une recette')).toBeInTheDocument();
  });

  it('« Sélectionner » : coche ses fiches, celles des autres sont grisées, supprime après confirmation', async () => {
    const fetchMock = mockApi({
      ...base,
      'GET /recipes?kind=recipe&scope=all&limit=50': page([
        short(1, 'Shakshuka'),
        short(2, 'Dahl'),
        short(3, 'Pad thaï', { isMine: false, owner: lea }),
      ]),
      'POST /recipes/delete': { body: { deleted: 2 } },
    });
    const { container } = renderApp('/recettes');
    await screen.findByRole('heading', { name: 'Shakshuka' });
    await userEvent.click(screen.getByRole('button', { name: 'Sélectionner' }));

    expect(screen.queryByRole('checkbox', { name: 'Choisir « Pad thaï »' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Supprimer' })).toBeDisabled();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Choisir « Shakshuka »' }));
    // toucher la carte coche aussi
    await userEvent.click(screen.getByRole('heading', { name: 'Dahl' }));
    expect(screen.getByText('2 recettes choisies')).toBeInTheDocument();
    await expectNoA11yViolations(container);

    await userEvent.click(screen.getByRole('button', { name: 'Supprimer (2)' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('« Shakshuka », « Dahl » seront supprimées pour de bon');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer les 2 recettes' }));
    expect(await screen.findByText('2 recettes supprimées.')).toBeInTheDocument();
    expect(sentBody(fetchMock, 'POST /recipes/delete')).toEqual({ ids: [1, 2] });
  });

  it('admin : « Tout choisir » coche aussi les fiches des autres, et la confirmation le dit', async () => {
    mockApi({
      ...base,
      'GET /auth/me': { body: admin },
      'GET /recipes?kind=recipe&scope=all&limit=50': page([
        short(1, 'Shakshuka', { owner: admin }),
        short(3, 'Pad thaï', { isMine: false, owner: lea, visibility: 'public' }),
      ]),
    });
    renderApp('/recettes');
    await screen.findByRole('heading', { name: 'Shakshuka' });
    await userEvent.click(screen.getByRole('button', { name: 'Sélectionner' }));
    await userEvent.click(screen.getByRole('button', { name: 'Tout choisir' }));
    expect(screen.getByRole('checkbox', { name: 'Choisir « Pad thaï »' })).toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer (2)' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent(
      'une de ces fiches est celle d’une autre personne',
    );
  });

  it('dit une phrase claire si le chargement échoue, avec « Réessayer »', async () => {
    mockApi({ ...base, 'GET /recipes?kind=recipe&scope=all&limit=50': apiError(500, 'x') });
    renderApp('/recettes');
    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue');
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeInTheDocument();
  });
});

describe('Recettes, fiche', () => {
  beforeEach(() => setDesktop(false));

  it('affiche la recette, les parts font suivre les quantités, et propose modifier et partager', async () => {
    mockApi({ ...base, 'GET /recipes/12': { body: detail() } });
    const { container } = renderApp('/recettes/12');
    expect(await screen.findByRole('heading', { name: 'Shakshuka' })).toBeInTheDocument();
    expect(screen.getByText('200 g')).toBeInTheDocument();
    expect(screen.getByText('? g')).toBeInTheDocument();
    expect(screen.getByText('270 kcal')).toBeInTheDocument();
    expect(screen.getByText('Faire revenir.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Modifier' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Partager' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Une part de plus' }));
    expect(screen.getByText('300 g')).toBeInTheDocument();
    expect(screen.getByText('6 œufs')).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it('dit « à compléter » quand les calories manquent', async () => {
    mockApi({
      ...base,
      'GET /recipes/12': {
        body: detail({
          nutrition: {
            ...nutrition(null, null),
            perServing: { calories: 0, proteins: 0, carbs: 0, fats: 0 },
          },
        }),
      },
    });
    renderApp('/recettes/12');
    expect(await screen.findByText('? kcal')).toBeInTheDocument();
    expect(screen.getByText(/1 ingrédient n’est pas relié/)).toBeInTheDocument();
  });

  it('recette comptée à la pièce : « 1 part = 3 pancakes » sous le total par part', async () => {
    mockApi({
      ...base,
      'GET /recipes/12': { body: detail({ piecesPerServing: 3, pieceName: 'pancakes' }) },
    });
    renderApp('/recettes/12');
    expect(await screen.findByText('1 part = 3 pancakes')).toBeInTheDocument();
  });

  it('recette d’une autre personne : « Copier chez moi » à la place de modifier', async () => {
    const fetchMock = mockApi({
      ...base,
      'GET /recipes/12': { body: detail({ isMine: false, owner: lea }) },
      'POST /recipes/12/copy': { status: 201, body: detail({ id: 20 }) },
      'GET /recipes/20': { body: detail({ id: 20 }) },
    });
    renderApp('/recettes/12');
    await screen.findByRole('heading', { name: 'Shakshuka' });
    expect(screen.queryByRole('link', { name: 'Modifier' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Supprimer/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Copier chez moi' }));
    expect(await screen.findByText(/Recette copiée chez toi/)).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([u, o]) => o?.method === 'POST' && String(u).endsWith('/copy')),
    ).toBe(true);
  });

  it('supprime après confirmation', async () => {
    const fetchMock = mockApi({
      ...base,
      'GET /recipes/12': { body: detail() },
      'DELETE /recipes/12': { status: 204 },
      'GET /recipes?kind=recipe&scope=all&limit=50': page([]),
    });
    renderApp('/recettes/12');
    await userEvent.click(await screen.findByRole('button', { name: 'Supprimer la recette' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: /Supprimer Shakshuka/ }));
    expect(await screen.findByText(/« Shakshuka » est supprimée/)).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([, o]) => o?.method === 'DELETE')).toBe(true);
  });

  it('admin : supprime la recette d’une autre personne depuis la fiche, en le disant', async () => {
    mockApi({
      ...base,
      'GET /auth/me': { body: admin },
      'GET /recipes/12': { body: detail({ isMine: false, owner: lea, visibility: 'public' }) },
    });
    renderApp('/recettes/12');
    await userEvent.click(await screen.findByRole('button', { name: /Supprimer/ }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('celle de Léa Durand');
  });

  it('recette d’une autre personne : pas de suppression pour un compte normal', async () => {
    mockApi({
      ...base,
      'GET /recipes/12': { body: detail({ isMine: false, owner: lea, visibility: 'public' }) },
    });
    renderApp('/recettes/12');
    await screen.findByRole('button', { name: 'Copier chez moi' });
    expect(screen.queryByRole('button', { name: /Supprimer/ })).toBeNull();
  });

  it('partage avec une personne choisie par son nom', async () => {
    const fetchMock = mockApi({
      ...base,
      'GET /recipes/12': { body: detail() },
      'GET /users/search?q=le': { body: [lea] },
      'PUT /recipes/12': { body: detail({ visibility: 'shared' }) },
    });
    renderApp('/recettes/12');
    await userEvent.click(await screen.findByRole('button', { name: 'Partager' }));
    await userEvent.click(screen.getByLabelText(/Des personnes choisies/));
    await userEvent.type(screen.getByLabelText('Chercher une personne par son nom'), 'le');
    await userEvent.click(await screen.findByRole('button', { name: 'Ajouter Léa Durand' }));
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer le partage' }));
    await waitFor(() => expect(sentBody(fetchMock, 'PUT /recipes/12')).toBeDefined());
    const body = sentBody(fetchMock, 'PUT /recipes/12');
    expect(body.visibility).toBe('shared');
    expect(body.sharedWith).toEqual([5]);
    expect(body.title).toBe('Shakshuka');
    expect(body.ingredients[0]).toMatchObject({ foodId: 1, grams: 200 });
  });
});

describe('Recettes, création', () => {
  beforeEach(() => setDesktop(false));

  it('vérifie le titre avant l’envoi et explique quoi faire sous le champ', async () => {
    const fetchMock = mockApi(base);
    const { container } = renderApp('/recettes/nouveau');
    await userEvent.click(
      (await screen.findAllByRole('button', { name: 'Enregistrer la recette' })).at(-1),
    );
    expect(await screen.findByText('Le titre est obligatoire')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([, o]) => o?.method === 'POST')).toBe(false);
    await expectNoA11yViolations(container);
  });

  it('change l’aliment d’une ligne par la feuille, sans envoyer la recette', async () => {
    const fetchMock = mockApi({
      ...base,
      'GET /recipes/12': { body: detail() },
      'GET /foods/choices?q=1+poivron': { body: { word: 'poivron', unique: false, choices: [] } },
      'GET /foods?q=oeuf&limit=50': { body: { items: [food], total: 1 } },
    });
    renderApp('/recettes/12/modifier');
    expect(await screen.findByLabelText('Ingrédient 2')).toHaveValue('1 poivron');
    await userEvent.click(screen.getByRole('button', { name: /à préciser/ }));
    const fenetre = await screen.findByRole('dialog', {
      name: /Quel aliment pour « 1 poivron » ?/,
    });
    await userEvent.clear(within(fenetre).getByLabelText('Chercher un aliment'));
    await userEvent.type(within(fenetre).getByLabelText('Chercher un aliment'), 'oeuf');
    await userEvent.click(await within(fenetre).findByRole('button', { name: /Œuf entier/ }));
    await userEvent.type(within(fenetre).getByLabelText('Poids (g)'), '120');
    await userEvent.click(within(fenetre).getByRole('button', { name: 'Garder cet aliment' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getAllByText('Œuf entier, cru')).toHaveLength(2);
    expect(fetchMock.mock.calls.some(([, o]) => o?.method === 'PUT')).toBe(false);
  });

  it('enregistre une recette et ouvre sa fiche', async () => {
    const fetchMock = mockApi({
      ...base,
      'POST /recipes': { status: 201, body: detail() },
      'GET /recipes/12': { body: detail() },
    });
    renderApp('/recettes/nouveau');
    await userEvent.type(await screen.findByLabelText('Titre'), 'Shakshuka');
    await userEvent.type(screen.getByLabelText('Ingrédient 1'), '200 g de carottes');
    await userEvent.click(screen.getByRole('button', { name: 'Végé' }));
    await userEvent.click(screen.getAllByRole('button', { name: 'Enregistrer la recette' }).at(-1));
    expect(await screen.findByText('Recette enregistrée.')).toBeInTheDocument();
    const body = sentBody(fetchMock, 'POST /recipes');
    expect(body).toMatchObject({
      kind: 'recipe',
      title: 'Shakshuka',
      servings: 1,
      visibility: 'private',
      tagIds: [1],
      sharedWith: [],
    });
    expect(body.ingredients).toEqual([
      { label: '200 g de carottes', foodId: null, grams: null, isNegligible: false },
    ]);
  });

  it('montre sous le bon champ une erreur renvoyée par l’API', async () => {
    mockApi({
      ...base,
      'POST /recipes': apiError(400, 'Données invalides', [
        { path: ['ingredients', 0, 'grams'], message: 'Les grammes sont trop élevés' },
      ]),
    });
    renderApp('/recettes/nouveau');
    await userEvent.type(await screen.findByLabelText('Titre'), 'Soupe');
    await userEvent.type(screen.getByLabelText('Ingrédient 1'), 'une pincée de sel');
    await userEvent.click(screen.getAllByRole('button', { name: 'Enregistrer la recette' }).at(-1));
    expect(await screen.findByText('Les grammes sont trop élevés')).toBeInTheDocument();
  });

  it('nom déjà pris : le dit sous le titre', async () => {
    mockApi({
      ...base,
      'POST /recipes': apiError(400, 'Données invalides', [
        { path: ['title'], message: 'Tu as déjà une recette qui s’appelle « Soupe »' },
      ]),
    });
    renderApp('/recettes/nouveau');
    await userEvent.type(await screen.findByLabelText('Titre'), 'soupe');
    await userEvent.type(screen.getByLabelText('Ingrédient 1'), 'une pincée de sel');
    await userEvent.click(screen.getAllByRole('button', { name: 'Enregistrer la recette' }).at(-1));
    expect(
      await screen.findByText('Tu as déjà une recette qui s’appelle « Soupe »'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Titre')).toHaveAccessibleDescription(
      expect.stringContaining('Tu as déjà une recette'),
    );
  });

  it('ouvre le formulaire rempli avec un brouillon d’import, et envoie l’adresse de la photo', async () => {
    const draft = {
      title: 'Shakshuka facile',
      description: null,
      instructions: 'a\nb',
      servings: 2,
      prepTimeMinutes: 15,
      cookTimeMinutes: 20,
      sourceUrl: 'https://site.fr/r',
      imageUrl: 'https://site.fr/photo.jpg',
      ingredients: [{ label: '4 œufs' }],
    };
    const fetchMock = mockApi({
      ...base,
      'POST /recipes/import': { body: draft },
      'POST /recipes': { status: 201, body: detail() },
      'GET /recipes/12': { body: detail() },
    });
    renderApp('/recettes/importer');
    await userEvent.type(await screen.findByLabelText('Lien de la recette'), 'https://site.fr/r');
    await userEvent.click(screen.getByRole('button', { name: 'Lire la recette' }));
    expect(await screen.findByText('Recette trouvée')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Vérifier et enregistrer' }));
    expect(await screen.findByLabelText('Titre')).toHaveValue('Shakshuka facile');
    expect(screen.getByLabelText('Ingrédient 1')).toHaveValue('4 œufs');
    await userEvent.click(screen.getAllByRole('button', { name: 'Enregistrer la recette' }).at(-1));
    await screen.findByText('Recette enregistrée.');
    const body = sentBody(fetchMock, 'POST /recipes');
    expect(body.photoUrl).toBe('https://site.fr/photo.jpg');
    expect(body.sourceUrl).toBe('https://site.fr/r');
  });

  it('« une part, c’est… 3 pancakes » : envoyé avec la recette, et les deux cases vont ensemble', async () => {
    const fetchMock = mockApi({
      ...base,
      'POST /recipes': { status: 201, body: detail() },
      'GET /recipes/12': { body: detail() },
    });
    renderApp('/recettes/nouveau');
    await userEvent.type(await screen.findByLabelText('Titre'), 'Pancakes');
    await userEvent.type(screen.getByLabelText('Ingrédient 1'), '250 g de farine');
    await userEvent.type(screen.getByLabelText('Combien dans une part'), '3');
    await userEvent.click(screen.getAllByRole('button', { name: 'Enregistrer la recette' }).at(-1));
    expect(
      await screen.findByText('Écris ce que tu comptes (pancakes, cookies…)'),
    ).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Ce que tu comptes'), 'pancakes');
    await userEvent.click(screen.getAllByRole('button', { name: 'Enregistrer la recette' }).at(-1));
    await screen.findByText('Recette enregistrée.');
    expect(sentBody(fetchMock, 'POST /recipes')).toMatchObject({
      piecesPerServing: 3,
      pieceName: 'pancakes',
    });
  });

  it('import « 12 pancakes » : demande le nombre de personnes, puis remplit les parts et les pièces', async () => {
    const draft = {
      title: 'Pancakes',
      description: null,
      instructions: 'a',
      servings: 12,
      yieldPieces: { count: 12, name: 'pancakes' },
      prepTimeMinutes: 10,
      cookTimeMinutes: 15,
      sourceUrl: 'https://site.fr/p',
      imageUrl: null,
      ingredients: [{ label: '250 g de farine' }],
    };
    mockApi({ ...base, 'POST /recipes/import': { body: draft } });
    renderApp('/recettes/importer');
    await userEvent.type(await screen.findByLabelText('Lien de la recette'), 'https://site.fr/p');
    await userEvent.click(screen.getByRole('button', { name: 'Lire la recette' }));
    const question = await screen.findByLabelText(
      'Le site dit 12 pancakes. Ça fait combien de personnes ?',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Vérifier et enregistrer' }));
    expect(
      await screen.findByText('Indique un nombre de personnes, de 1 à 100'),
    ).toBeInTheDocument();
    await userEvent.type(question, '4');
    expect(screen.getByText('1 part = 3 pancakes')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Vérifier et enregistrer' }));
    expect(await screen.findByLabelText('Parts')).toHaveValue('4');
    expect(screen.getByLabelText('Combien dans une part')).toHaveValue('3');
    expect(screen.getByLabelText('Ce que tu comptes')).toHaveValue('pancakes');
  });

  it('page sans fiche lisible (TikTok) : propose de créer à la main en gardant le lien', async () => {
    mockApi({
      ...base,
      'POST /recipes/import': apiError(
        422,
        'Aucune recette trouvée sur cette page : ajoute-la à la main (le lien sera gardé)',
      ),
    });
    renderApp('/recettes/importer');
    await userEvent.type(
      await screen.findByLabelText('Lien de la recette'),
      'https://www.tiktok.com/@x/video/1',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Lire la recette' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Aucune recette trouvée');
    await userEvent.click(screen.getByRole('button', { name: /Créer la recette à la main/ }));
    expect(await screen.findByLabelText('Lien d’origine (facultatif)')).toHaveValue(
      'https://www.tiktok.com/@x/video/1',
    );
  });
});

describe('Recettes, clic sur PC', () => {
  beforeEach(() => setDesktop(true));

  const ouvrirApercu = async () => {
    mockApi({
      ...base,
      'GET /recipes?kind=recipe&scope=all&limit=50': page([short(12, 'Shakshuka')]),
      'GET /recipes/12': { body: detail() },
    });
    renderApp('/recettes');
    await userEvent.click(await screen.findByRole('link', { name: /Shakshuka/ }));
    return screen.findByRole('complementary', { name: 'Aperçu de la recette' });
  };

  it('ouvre l’aperçu à droite, la liste reste affichée', async () => {
    const apercu = await ouvrirApercu();
    expect(await within(apercu).findByRole('heading', { name: 'Shakshuka' })).toBeInTheDocument();
    expect(within(apercu).getByRole('link', { name: 'Voir la recette complète' })).toHaveAttribute(
      'href',
      '/recettes/12',
    );
    expect(screen.getByRole('heading', { name: 'Recettes', level: 1 })).toBeInTheDocument();
    expect(screen.queryByText('Ajouter les tomates.')).not.toBeInTheDocument();
  });

  it('Échap ferme un aperçu choisi, et il reste fermé quand on change de filtre', async () => {
    mockApi({
      ...base,
      'GET /recipes?kind=recipe&scope=all&limit=50': page([
        short(12, 'Shakshuka'),
        short(13, 'Tarte'),
      ]),
      'GET /recipes/12': { body: detail() },
      'GET /recipes/13': { body: detail({ id: 13, title: 'Tarte' }) },
    });
    renderApp('/recettes');
    await userEvent.click(await screen.findByRole('link', { name: /Tarte/ }));
    const apercu = await screen.findByRole('complementary', { name: 'Aperçu de la recette' });
    expect(await within(apercu).findByRole('heading', { name: 'Tarte' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(
        screen.queryByRole('complementary', { name: 'Aperçu de la recette' }),
      ).not.toBeInTheDocument(),
    );
    await userEvent.click(screen.getByText('Mes recettes', { exact: true }));
    expect(
      screen.queryByRole('complementary', { name: 'Aperçu de la recette' }),
    ).not.toBeInTheDocument();
  });

  it('sans clic, n’ouvre aucun aperçu ; la croix ferme celui qu’on a choisi', async () => {
    mockApi({
      ...base,
      'GET /recipes?kind=recipe&scope=all&limit=50': page([
        short(12, 'Shakshuka'),
        short(13, 'Tarte'),
      ]),
      'GET /recipes/13': { body: detail({ id: 13, title: 'Tarte' }) },
    });
    const { router } = renderApp('/recettes');
    await screen.findByRole('link', { name: /Shakshuka/ });
    expect(
      screen.queryByRole('complementary', { name: 'Aperçu de la recette' }),
    ).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: /Tarte/ }));
    const apercu = await screen.findByRole('complementary', { name: 'Aperçu de la recette' });
    await userEvent.click(within(apercu).getByRole('button', { name: 'Fermer l’aperçu' }));
    expect(router.state.location.search).toBe('');
    expect(
      screen.queryByRole('complementary', { name: 'Aperçu de la recette' }),
    ).not.toBeInTheDocument();
  });

  it('« Voir la recette complète » ouvre la fiche avec les étapes', async () => {
    const apercu = await ouvrirApercu();
    await userEvent.click(
      await within(apercu).findByRole('link', { name: 'Voir la recette complète' }),
    );
    expect(await screen.findByText('Ajouter les tomates.')).toBeInTheDocument();
  });
});

describe('Recettes, téléphone', () => {
  it('n’affiche aucun aperçu par défaut', async () => {
    setDesktop(false);
    mockApi({
      ...base,
      'GET /recipes?kind=recipe&scope=all&limit=50': page([short(12, 'Shakshuka')]),
    });
    renderApp('/recettes');
    await screen.findByRole('link', { name: /Shakshuka/ });
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });
});

describe('Recettes, étapes du formulaire', () => {
  beforeEach(() => setDesktop(false));

  const ouvrir = async () => {
    const fetchMock = mockApi({
      ...base,
      'GET /recipes/12': { body: detail() },
      'PUT /recipes/12': { body: detail() },
    });
    renderApp('/recettes/12/modifier');
    await screen.findByLabelText('Étape 1');
    return fetchMock;
  };

  it('découpe le texte de l’API : une étape par champ', async () => {
    await ouvrir();
    expect(screen.getByLabelText('Étape 1')).toHaveValue('Faire revenir.');
    expect(screen.getByLabelText('Étape 2')).toHaveValue('Ajouter les tomates.');
    expect(screen.queryByLabelText('Étape 3')).not.toBeInTheDocument();
  });

  it('ajoute et retire une étape, envoie les étapes recollées sans l’étape vide', async () => {
    const fetchMock = await ouvrir();
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter une étape' }));
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter une étape' }));
    await userEvent.type(screen.getByLabelText('Étape 3'), 'Servir chaud.');
    // l'étape 4 reste vide ; on retire la première
    await userEvent.click(screen.getByRole('button', { name: 'Retirer l’étape 1' }));
    expect(screen.getByLabelText('Étape 1')).toHaveValue('Ajouter les tomates.');
    await userEvent.click(screen.getAllByRole('button', { name: 'Enregistrer la recette' }).at(-1));
    await waitFor(() => expect(sentBody(fetchMock, 'PUT /recipes/12')).toBeTruthy());
    expect(sentBody(fetchMock, 'PUT /recipes/12').instructions).toBe(
      'Ajouter les tomates.\nServir chaud.',
    );
  });

  it('remplace les retours à la ligne d’une étape par une espace', async () => {
    const fetchMock = await ouvrir();
    await userEvent.type(screen.getByLabelText('Étape 2'), '{Enter}Saler.');
    expect(screen.getByLabelText('Étape 2')).toHaveValue('Ajouter les tomates. Saler.');
    await userEvent.click(screen.getAllByRole('button', { name: 'Enregistrer la recette' }).at(-1));
    await waitFor(() => expect(sentBody(fetchMock, 'PUT /recipes/12')).toBeTruthy());
    expect(sentBody(fetchMock, 'PUT /recipes/12').instructions).toBe(
      'Faire revenir.\nAjouter les tomates. Saler.',
    );
  });

  it('montre sous les étapes l’erreur renvoyée par l’API', async () => {
    mockApi({
      ...base,
      'GET /recipes/12': { body: detail() },
      'PUT /recipes/12': apiError(400, 'Données invalides', [
        { path: ['instructions'], message: 'Les étapes sont trop longues' },
      ]),
    });
    renderApp('/recettes/12/modifier');
    await screen.findByLabelText('Étape 1');
    await userEvent.click(screen.getAllByRole('button', { name: 'Enregistrer la recette' }).at(-1));
    expect(await screen.findByText('Les étapes sont trop longues')).toBeInTheDocument();
  });

  it('place les infos, puis les ingrédients, puis les étapes (ordre du téléphone)', async () => {
    await ouvrir();
    const position = (node) => node.compareDocumentPosition.bind(node);
    const titre = screen.getByLabelText('Titre');
    const ingredient = screen.getByLabelText('Ingrédient 1');
    const etape = screen.getByLabelText('Étape 1');
    expect(position(titre)(ingredient) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(position(ingredient)(etape) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
