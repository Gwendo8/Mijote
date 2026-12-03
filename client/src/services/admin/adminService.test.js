import { afterEach, expect, it, vi } from 'vitest';
import { mockApi } from '../../test/helpers.jsx';
import * as admin from './adminService.js';

afterEach(() => vi.unstubAllGlobals());

// Appelle une fonction du service et renvoie [adresse, méthode, corps] de la requête envoyée.
async function sent(call) {
  const fetchMock = mockApi({});
  await call().catch(() => {});
  const [url, options = {}] = fetchMock.mock.calls[0];
  return [url, options.method ?? 'GET', options.body ? JSON.parse(options.body) : undefined];
}

it('appelle la bonne route, avec la bonne méthode et le bon corps', async () => {
  expect(await sent(() => admin.listUsers({ q: 'léa', page: 2 }))).toEqual([
    '/api/admin/users?q=l%C3%A9a&page=2',
    'GET',
    undefined,
  ]);
  expect(await sent(() => admin.setUserRole(4, 'admin'))).toEqual([
    '/api/admin/users/4',
    'PATCH',
    { role: 'admin' },
  ]);
  expect(await sent(() => admin.deleteUser(4))).toEqual([
    '/api/admin/users/4',
    'DELETE',
    undefined,
  ]);
  expect(await sent(() => admin.sendResetLink(4))).toEqual([
    '/api/admin/users/4/reset-link',
    'POST',
    undefined,
  ]);
  expect(await sent(() => admin.listInvitations())).toEqual([
    '/api/admin/invitations',
    'GET',
    undefined,
  ]);
  expect(await sent(() => admin.createInvitation('a@b.fr'))).toEqual([
    '/api/admin/invitations',
    'POST',
    { email: 'a@b.fr' },
  ]);
  expect(await sent(() => admin.cancelInvitation(7))).toEqual([
    '/api/admin/invitations/7',
    'DELETE',
    undefined,
  ]);
  expect(await sent(() => admin.getAdminSettings())).toEqual([
    '/api/admin/settings',
    'GET',
    undefined,
  ]);
  expect(await sent(() => admin.updateAdminSettings({ registrationOpen: true }))).toEqual([
    '/api/admin/settings',
    'PATCH',
    { registrationOpen: true },
  ]);
  expect(await sent(() => admin.createTag('Végé'))).toEqual([
    '/api/admin/tags',
    'POST',
    { name: 'Végé' },
  ]);
  expect(await sent(() => admin.updateTag(3, { position: 0 }))).toEqual([
    '/api/admin/tags/3',
    'PATCH',
    { position: 0 },
  ]);
  expect(await sent(() => admin.deleteTag(3))).toEqual(['/api/admin/tags/3', 'DELETE', undefined]);
  expect(await sent(() => admin.listCorrections({ page: 3 }))).toEqual([
    '/api/admin/foods/corrections?page=3',
    'GET',
    undefined,
  ]);
});

it('crée plusieurs étiquettes à la suite, dans l’ordre', async () => {
  const fetchMock = mockApi({
    'POST /admin/tags': (options) => ({ status: 201, body: JSON.parse(options.body) }),
  });
  await admin.createTags(['Plat', 'Dessert']);
  expect(fetchMock.mock.calls.map(([, options]) => JSON.parse(options.body).name)).toEqual([
    'Plat',
    'Dessert',
  ]);
});
