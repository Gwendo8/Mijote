import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../test/axe.js';
import { admin, alice, apiError, mockApi, renderApp, sentBody } from '../../test/helpers.jsx';

afterEach(() => vi.unstubAllGlobals());

const camille = {
  id: 7,
  email: 'camille@example.fr',
  firstName: 'Camille',
  lastName: 'Durand',
  role: 'user',
  createdAt: '2026-11-20T10:00:00Z',
  recipeCount: 3,
};
const moi = { ...admin, createdAt: '2026-11-01T10:00:00Z', recipeCount: 1 };
const page = (items) => ({ body: { items, total: items.length, page: 1, limit: 20 } });

const base = (extra = {}) => ({
  'GET /auth/me': { body: admin },
  'GET /admin/settings': { body: { registrationOpen: false } },
  'GET /admin/invitations': { body: [] },
  'GET /admin/users?page=1': page([moi, camille]),
  ...extra,
});

describe('Administration : comptes', () => {
  it('liste les comptes, sans action sur le sien, et est accessible', async () => {
    mockApi(base());
    const { container } = renderApp('/admin');
    expect(await screen.findByText('Camille Durand')).toBeInTheDocument();
    expect(screen.getByText('C’est toi')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Supprimer le compte/ })).toHaveLength(1);
    await expectNoA11yViolations(container);
  });

  it('refuse l’accès à un compte qui n’est pas admin', async () => {
    mockApi({ 'GET /auth/me': { body: alice }, 'GET /recettes': { body: [] } });
    const { router } = renderApp('/admin');
    await waitFor(() => expect(router.state.location.pathname).not.toBe('/admin'));
  });

  it('change le rôle après confirmation', async () => {
    const fetchMock = mockApi(
      base({ 'PATCH /admin/users/7': { body: { ...camille, role: 'admin' } } }),
    );
    renderApp('/admin');
    await userEvent.click(await screen.findByRole('button', { name: /Passer admin/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Passer admin' }));
    expect(await screen.findByText('Camille Durand est maintenant admin.')).toBeInTheDocument();
    expect(sentBody(fetchMock, 'PATCH /admin/users/7')).toEqual({ role: 'admin' });
  });

  it('affiche le message du serveur quand on retire le dernier admin', async () => {
    mockApi(
      base({
        'GET /admin/users?page=1': page([moi, { ...camille, role: 'admin' }]),
        'PATCH /admin/users/7': apiError(409, 'Il doit rester au moins un administrateur'),
      }),
    );
    renderApp('/admin');
    await userEvent.click(await screen.findByRole('button', { name: /Retirer le rôle d’admin/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Retirer le rôle d’admin' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/au moins un administrateur/);
  });

  it('annonce les recettes supprimées et supprime le compte', async () => {
    const fetchMock = mockApi(base({ 'DELETE /admin/users/7': { status: 204 } }));
    renderApp('/admin');
    await userEvent.click(await screen.findByRole('button', { name: /Supprimer le compte/ }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Supprimer le compte et 3 recettes' }),
    );
    expect(await screen.findByText('Compte de Camille Durand supprimé.')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([, o]) => o?.method === 'DELETE')).toBe(true);
  });

  it('ne parle pas de « 0 recette » pour un compte qui n’en a pas', async () => {
    mockApi(base({ 'GET /admin/users?page=1': page([moi, { ...camille, recipeCount: 0 }]) }));
    renderApp('/admin');
    await userEvent.click(await screen.findByRole('button', { name: /Supprimer le compte/ }));
    const dialogue = screen.getByRole('dialog');
    expect(
      within(dialogue).getByRole('button', { name: 'Supprimer le compte' }),
    ).toBeInTheDocument();
    expect(dialogue).not.toHaveTextContent(/0 recette/);
  });

  it('envoie un lien de réinitialisation, ou explique l’échec d’e-mail', async () => {
    mockApi(base({ 'POST /admin/users/7/reset-link': apiError(502, 'E-mail non envoyé') }));
    renderApp('/admin');
    await userEvent.click(await screen.findByRole('button', { name: /Envoyer un lien/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Envoyer le lien' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});

describe('Administration : invitations et inscription', () => {
  it('invite une adresse et vérifie l’e-mail avant l’envoi', async () => {
    const fetchMock = mockApi(
      base({
        'POST /admin/invitations': { status: 201, body: { id: 1, email: 'neuf@example.fr' } },
      }),
    );
    renderApp('/admin');
    const champ = await screen.findByLabelText('Adresse e-mail à inviter');
    await userEvent.type(champ, 'pas-un-mail');
    await userEvent.click(screen.getByRole('button', { name: 'Inviter' }));
    expect(await screen.findByText('Adresse e-mail invalide')).toBeInTheDocument();
    await userEvent.clear(champ);
    await userEvent.type(champ, 'neuf@example.fr');
    await userEvent.click(screen.getByRole('button', { name: 'Inviter' }));
    expect(await screen.findByText('Invitation envoyée à neuf@example.fr.')).toBeInTheDocument();
    expect(sentBody(fetchMock, 'POST /admin/invitations')).toEqual({ email: 'neuf@example.fr' });
  });

  it('annule une invitation en attente après confirmation', async () => {
    mockApi(
      base({
        'GET /admin/invitations': {
          body: [
            {
              id: 4,
              email: 'attend@example.fr',
              expiresAt: '2026-12-10T10:00:00Z',
              invitedBy: { id: 2, firstName: 'Alice', lastName: 'Martin' },
            },
          ],
        },
        'DELETE /admin/invitations/4': { status: 204 },
      }),
    );
    renderApp('/admin');
    expect(await screen.findByText(/Valable jusqu’au 10 décembre/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Annuler l’invitation de/ }));
    const dialogue = screen.getByRole('dialog');
    await userEvent.click(within(dialogue).getByRole('button', { name: 'Annuler l’invitation' }));
    expect(await screen.findByText('Invitation de attend@example.fr annulée.')).toBeInTheDocument();
  });

  it('demande confirmation pour ouvrir l’inscription, pas pour la fermer', async () => {
    const fetchMock = mockApi(
      base({ 'PATCH /admin/settings': (o) => ({ body: JSON.parse(o.body) }) }),
    );
    renderApp('/admin');
    const interrupteur = await screen.findByRole('switch', { name: 'Inscription libre' });
    await userEvent.click(interrupteur);
    expect(fetchMock.mock.calls.some(([, o]) => o?.method === 'PATCH')).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Ouvrir l’inscription' }));
    expect(await screen.findByText('Inscription ouverte à tous.')).toBeInTheDocument();
    expect(sentBody(fetchMock, 'PATCH /admin/settings')).toEqual({ registrationOpen: true });
  });
});

describe('Administration : étiquettes', () => {
  const tags = [
    { id: 1, name: 'Végé', position: 0 },
    { id: 2, name: 'Rapide', position: 1 },
  ];

  it('liste, monte, et supprime avec confirmation', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { body: admin },
      'GET /tags': { body: tags },
      'PATCH /admin/tags/2': { body: { id: 2, name: 'Rapide', position: 0 } },
      'DELETE /admin/tags/1': { status: 204 },
    });
    const { container } = renderApp('/admin/etiquettes');
    expect(await screen.findByRole('button', { name: 'Monter Végé' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Monter Végé' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Monter Rapide' }));
    await waitFor(() =>
      expect(sentBody(fetchMock, 'PATCH /admin/tags/2')).toEqual({ position: 0 }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer Végé' }));
    expect(screen.getByText(/retirée de toutes les recettes/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer l’étiquette Végé' }));
    expect(await screen.findByText('Étiquette « Végé » supprimée.')).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it('crée une étiquette et montre le doublon sous le champ', async () => {
    mockApi({
      'GET /auth/me': { body: admin },
      'GET /tags': { body: tags },
      'POST /admin/tags': apiError(409, 'Cette étiquette existe déjà'),
    });
    renderApp('/admin/etiquettes');
    await userEvent.type(await screen.findByLabelText('Nouvelle étiquette'), 'Végé');
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter l’étiquette' }));
    expect(await screen.findByText(/existe déjà/)).toBeInTheDocument();
  });

  it('propose la liste de départ quand il n’y a aucune étiquette', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { body: admin },
      'GET /tags': { body: [] },
      'POST /admin/tags': (o) => ({ status: 201, body: { id: 1, ...JSON.parse(o.body) } }),
    });
    renderApp('/admin/etiquettes');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Ajouter les étiquettes proposées' }),
    );
    await waitFor(() =>
      expect(fetchMock.mock.calls.filter(([, o]) => o?.method === 'POST')).toHaveLength(9),
    );
  });
});

describe('Administration : corrections', () => {
  const corrige = {
    id: 12,
    source: 'ciqual',
    name: 'Poulet cuit',
    energyKcal: 160,
    proteinsG: 29,
    carbsG: 0,
    fatsG: 4,
    isCorrected: true,
    original: { name: 'Poulet cuit', energyKcal: 151, proteinsG: 29.8, carbsG: 0, fatsG: 3.5 },
    correctionNote: 'Vérifié sur l’emballage',
  };

  it('liste les aliments corrigés et ouvre la fenêtre de correction', async () => {
    mockApi({
      'GET /auth/me': { body: admin },
      'GET /admin/foods/corrections?page=1': page([corrige]),
    });
    const { container } = renderApp('/admin/corrections');
    expect(await screen.findByText(/151 kcal → 160 kcal/)).toBeInTheDocument();
    expect(screen.getByText('Vérifié sur l’emballage')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Corriger Poulet cuit/ }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it('explique quoi faire quand aucun aliment n’est corrigé', async () => {
    mockApi({
      'GET /auth/me': { body: admin },
      'GET /admin/foods/corrections?page=1': page([]),
    });
    renderApp('/admin/corrections');
    expect(await screen.findByText('Aucune correction')).toBeInTheDocument();
  });

  it('affiche une erreur claire si le chargement échoue', async () => {
    mockApi({
      'GET /auth/me': { body: admin },
      'GET /admin/foods/corrections?page=1': apiError(500, 'boom'),
    });
    renderApp('/admin/corrections');
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
