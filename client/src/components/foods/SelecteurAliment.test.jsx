import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../test/axe.js';
import { apiError, mockApi } from '../../test/helpers.jsx';
import SelecteurAliment from './SelecteurAliment.jsx';

const skyr = {
  id: 1,
  source: 'ciqual',
  name: 'Skyr nature',
  brand: null,
  energyKcal: 63,
  proteinsG: 11,
  carbsG: 4,
  fatsG: 0.2,
};

const siggis = {
  id: 2,
  source: 'off',
  name: 'Skyr nature 0 %',
  brand: 'Siggi’s',
  energyKcal: 57,
  proteinsG: 10,
  carbsG: 3.6,
  fatsG: 0,
};
const page = (items) => ({ body: { items, total: items.length } });
const appelsOff = (fetchMock) =>
  fetchMock.mock.calls.filter(([url]) => String(url).includes('/off/search'));

afterEach(() => vi.unstubAllGlobals());

describe('SelecteurAliment', () => {
  it('cherche, choisit un aliment, demande les grammes puis ajoute', async () => {
    mockApi({ 'GET /foods?q=skyr&limit=50': { body: { items: [skyr], total: 1 } } });
    const onAdd = vi.fn();
    const { container } = render(<SelecteurAliment onAdd={onAdd} />);
    await expectNoA11yViolations(container);

    await userEvent.type(screen.getByLabelText('Chercher un aliment'), 'skyr');
    await userEvent.click(await screen.findByRole('button', { name: /Skyr nature/ }));
    const grams = screen.getByLabelText('Poids (g)');
    await userEvent.clear(grams);
    await userEvent.type(grams, '150');
    expect(screen.getByText('Environ 95 kcal')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }));

    expect(onAdd).toHaveBeenCalledWith({ food: skyr, grams: 150 });
    expect(screen.getByLabelText('Chercher un aliment')).toHaveValue('');
  });

  it('refuse un poids vide ou nul', async () => {
    mockApi({ 'GET /foods?q=skyr&limit=50': { body: { items: [skyr], total: 1 } } });
    const onAdd = vi.fn();
    render(
      <MemoryRouter>
        <SelecteurAliment onAdd={onAdd} />
      </MemoryRouter>,
    );
    await userEvent.type(screen.getByLabelText('Chercher un aliment'), 'skyr');
    await userEvent.click(await screen.findByRole('button', { name: /Skyr nature/ }));
    await userEvent.clear(screen.getByLabelText('Poids (g)'));
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }));
    expect(screen.getByText(/Indique un poids en grammes/)).toBeInTheDocument();
    expect(onAdd).not.toHaveBeenCalled();
  });

  it('dit quand rien n’est trouvé', async () => {
    mockApi({ 'GET /foods?q=zzz&limit=50': { body: { items: [], total: 0 } } });
    render(<SelecteurAliment onAdd={() => {}} />);
    await userEvent.type(screen.getByLabelText('Chercher un aliment'), 'zzz');
    expect(await screen.findByText(/Aucun aliment trouvé/)).toBeInTheDocument();
  });

  it('cherche tout seul chez Open Food Facts sous 3 résultats, et le produit se choisit', async () => {
    const fetchMock = mockApi({
      'GET /foods?q=skyr&limit=50': page([skyr]),
      'GET /foods/off/search?q=skyr': page([siggis]),
    });
    const onAdd = vi.fn();
    render(<SelecteurAliment onAdd={onAdd} />);
    await userEvent.type(screen.getByLabelText('Chercher un aliment'), 'skyr');
    const produit = await screen.findByRole(
      'button',
      { name: /Skyr nature 0 %.*Siggi’s, Open Food Facts/ },
      { timeout: 3000 },
    );
    expect(appelsOff(fetchMock)).toHaveLength(1);
    await userEvent.click(produit);
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }));
    expect(onAdd).toHaveBeenCalledWith({ food: siggis, grams: 100 });
  });

  it('ne dérange pas Open Food Facts quand la base trouve assez d’aliments, mais garde le bouton', async () => {
    const autres = [
      skyr,
      { ...skyr, id: 3, name: 'Skyr vanille' },
      { ...skyr, id: 4, name: 'Skyr fraise' },
    ];
    const fetchMock = mockApi({
      'GET /foods?q=skyr&limit=50': page(autres),
      'GET /foods/off/search?q=skyr': page([siggis]),
    });
    render(<SelecteurAliment onAdd={() => {}} />);
    await userEvent.type(screen.getByLabelText('Chercher un aliment'), 'skyr');
    await screen.findByRole('button', { name: /Skyr vanille/ });
    await new Promise((resolve) => setTimeout(resolve, 1200));
    expect(appelsOff(fetchMock)).toHaveLength(0);

    await userEvent.click(
      screen.getByRole('button', { name: 'Chercher aussi chez Open Food Facts' }),
    );
    expect(await screen.findByRole('button', { name: /Skyr nature 0 %/ })).toBeInTheDocument();
    expect(
      screen.getByText('Open Food Facts : 1 produit de plus dans la liste.'),
    ).toBeInTheDocument();
  });

  it('grise le bouton avec un compte à rebours quand la limite est atteinte (429)', async () => {
    const autres = [
      skyr,
      { ...skyr, id: 3, name: 'Skyr vanille' },
      { ...skyr, id: 4, name: 'Skyr fraise' },
    ];
    const fetchMock = mockApi({ 'GET /foods?q=skyr&limit=50': page(autres) });
    fetchMock.mockImplementation(async (url) =>
      String(url).includes('/off/search')
        ? Response.json(
            { error: { message: 'Open Food Facts est très demandé' } },
            { status: 429, headers: { 'Retry-After': '42' } },
          )
        : Response.json(page(autres).body),
    );
    render(<SelecteurAliment onAdd={() => {}} />);
    await userEvent.type(screen.getByLabelText('Chercher un aliment'), 'skyr');
    await screen.findByRole('button', { name: /Skyr vanille/ });
    await userEvent.click(
      screen.getByRole('button', { name: 'Chercher aussi chez Open Food Facts' }),
    );
    expect(await screen.findByRole('button', { name: /réessaie dans 4\d s/ })).toBeDisabled();
  });

  it('affiche la phrase du serveur quand Open Food Facts est surchargé (502)', async () => {
    mockApi({
      'GET /foods?q=kinder&limit=50': page([]),
      'GET /foods/off/search?q=kinder': apiError(
        502,
        'Open Food Facts est surchargé pour le moment, réessaie dans un instant',
      ),
    });
    render(<SelecteurAliment onAdd={() => {}} />);
    await userEvent.type(screen.getByLabelText('Chercher un aliment'), 'kinder');
    expect(
      await screen.findByText(/Open Food Facts est surchargé/, {}, { timeout: 3000 }),
    ).toBeInTheDocument();
  });

  it('moins de 3 lettres : pas de recherche automatique, mais le bouton marche', async () => {
    const fetchMock = mockApi({
      'GET /foods?q=pk&limit=50': page([]),
      'GET /foods/off/search?q=pk': page([siggis]),
    });
    render(<SelecteurAliment onAdd={() => {}} />);
    await userEvent.type(screen.getByLabelText('Chercher un aliment'), 'pk');
    await screen.findByText(/Aucun aliment trouvé/);
    await new Promise((resolve) => setTimeout(resolve, 1800));
    expect(appelsOff(fetchMock)).toHaveLength(0);
    await userEvent.click(
      screen.getByRole('button', { name: 'Chercher aussi chez Open Food Facts' }),
    );
    expect(await screen.findByRole('button', { name: /Skyr nature 0 %/ })).toBeInTheDocument();
  });
});
