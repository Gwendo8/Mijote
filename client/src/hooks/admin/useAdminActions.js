import { useCallback } from 'react';
import {
  cancelInvitation,
  createInvitation,
  createTag,
  createTags,
  deleteTag,
  deleteUser,
  sendResetLink,
  setUserRole,
  updateAdminSettings,
  updateTag,
} from '../../services/admin/adminService.js';
import { useAction } from '../common/useAction.js';

// Envois de l'administration : chacun renvoie { pending, error, fieldErrors, run } (voir useAction).
export const useSetUserRole = () =>
  useAction(useCallback(({ id, role }) => setUserRole(id, role), []));
export const useDeleteUser = () => useAction(deleteUser);
export const useSendResetLink = () => useAction(sendResetLink);
export const useCreateInvitation = () => useAction(createInvitation);
export const useCancelInvitation = () => useAction(cancelInvitation);
export const useUpdateSettings = () => useAction(updateAdminSettings);
export const useCreateTag = () => useAction(createTag);
export const useCreateProposedTags = () => useAction(createTags);
export const useDeleteTag = () => useAction(deleteTag);
export const useUpdateTag = () =>
  useAction(useCallback(({ id, ...values }) => updateTag(id, values), []));
