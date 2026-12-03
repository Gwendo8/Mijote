import { apiFetch } from '../api.js';

// Administration (API.md, section 3). Tout est réservé aux comptes admin : le serveur vérifie les droits.
function query(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

// Comptes
export const listUsers = ({ q, page, limit } = {}) =>
  apiFetch(`/admin/users${query({ q, page, limit })}`);
export const setUserRole = (id, role) =>
  apiFetch(`/admin/users/${id}`, { method: 'PATCH', json: { role } });
export const deleteUser = (id) => apiFetch(`/admin/users/${id}`, { method: 'DELETE' });
export const sendResetLink = (id) => apiFetch(`/admin/users/${id}/reset-link`, { method: 'POST' });

// Invitations
export const listInvitations = () => apiFetch('/admin/invitations');
export const createInvitation = (email) =>
  apiFetch('/admin/invitations', { method: 'POST', json: { email } });
export const cancelInvitation = (id) => apiFetch(`/admin/invitations/${id}`, { method: 'DELETE' });

// Réglages
export const getAdminSettings = () => apiFetch('/admin/settings');
export const updateAdminSettings = (values) =>
  apiFetch('/admin/settings', { method: 'PATCH', json: values });

// Étiquettes de recettes (la liste se lit avec listTags, services/tags)
export const createTag = (name) => apiFetch('/admin/tags', { method: 'POST', json: { name } });
export const updateTag = (id, values) =>
  apiFetch(`/admin/tags/${id}`, { method: 'PATCH', json: values });
export const deleteTag = (id) => apiFetch(`/admin/tags/${id}`, { method: 'DELETE' });

// Aliments corrigés (la correction elle-même : services/foods)
export const listCorrections = ({ page, limit } = {}) =>
  apiFetch(`/admin/foods/corrections${query({ page, limit })}`);

// Crée plusieurs étiquettes à la suite (liste proposée), dans l'ordre : une requête par étiquette.
export async function createTags(names) {
  const created = [];
  for (const name of names) created.push(await createTag(name));
  return created;
}
