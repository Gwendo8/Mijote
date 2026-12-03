import {
  getAdminSettings,
  listCorrections,
  listInvitations,
  listUsers,
} from '../../services/admin/adminService.js';
import { listTags } from '../../services/tags/tagsService.js';
import { usePagedList } from '../common/usePagedList.js';
import { useReloadable } from '../common/useReloadable.js';

// Lectures de l'administration. Chacune renvoie { data | items, loading, error, reload }.

// Comptes, avec recherche (nom ou e-mail) et « Voir plus ».
export const useAdminUsers = (q) => usePagedList((page) => listUsers({ q, page }), q);

// Aliments corrigés par l'admin, « Voir plus ».
export const useCorrections = () =>
  usePagedList((page) => listCorrections({ page }), 'corrections');

export const useInvitations = () => useReloadable(listInvitations);
export const useAdminSettings = () => useReloadable(getAdminSettings);
export const useAdminTags = () => useReloadable(listTags);
