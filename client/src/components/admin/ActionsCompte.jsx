import { useState } from 'react';
import {
  useDeleteUser,
  useSendResetLink,
  useSetUserRole,
} from '../../hooks/admin/useAdminActions.js';
import { fullName } from '../../utils/names.js';
import DialogueConfirmation from '../ui/DialogueConfirmation.jsx';

const bouton =
  'relative zone-doigt inline-flex min-h-bouton cursor-pointer items-center text-ui font-bold hover:underline';

// Les trois actions d'une ligne de compte, écrites dans la ligne. Chacune demande une confirmation oui / non,
// et affiche dans cette confirmation le message du serveur en cas d'échec (dernier admin, e-mail non parti…).
export default function ActionsCompte({ user, onDone }) {
  const [ouvert, setOuvert] = useState(null);
  const role = useSetUserRole();
  const lien = useSendResetLink();
  const suppression = useDeleteUser();
  const nom = fullName(user);
  const devientAdmin = user.role !== 'admin';

  const dialogues = {
    role: {
      action: role,
      titre: devientAdmin ? `Passer ${nom} administrateur ?` : `Retirer le rôle d’admin à ${nom} ?`,
      message: devientAdmin
        ? `${nom} pourra inviter des personnes, gérer les comptes, les étiquettes et corriger les aliments.`
        : `${nom} ne pourra plus gérer les comptes, les étiquettes ni les aliments communs. Ses recettes ne changent pas.`,
      confirmLabel: devientAdmin ? 'Passer admin' : 'Retirer le rôle d’admin',
      danger: !devientAdmin,
      run: () => role.run({ id: user.id, role: devientAdmin ? 'admin' : 'user' }),
      fait: devientAdmin ? `${nom} est maintenant admin.` : `${nom} n’est plus admin.`,
    },
    lien: {
      action: lien,
      titre: `Envoyer un lien à ${nom} ?`,
      message: `Un e-mail partira à ${user.email} avec un lien pour choisir un nouveau mot de passe (valable 24 h). Tu ne verras ni le lien ni le mot de passe.`,
      confirmLabel: 'Envoyer le lien',
      danger: false,
      run: () => lien.run(user.id),
      fait: `Lien envoyé à ${user.email}.`,
    },
    supprimer: {
      action: suppression,
      titre: `Supprimer le compte de ${nom} ?`,
      message: `Le compte et tout ce qu’il possède seront supprimés pour de bon (${
        user.recipeCount > 0
          ? `${user.recipeCount} recette${user.recipeCount > 1 ? 's' : ''}, `
          : ''
      }aliments perso, planning). Les copies faites par d’autres personnes restent.`,
      // Sans recette, « et 0 recette » ne veut rien dire : le bouton dit seulement « Supprimer le compte ».
      confirmLabel:
        user.recipeCount > 0
          ? `Supprimer le compte et ${user.recipeCount} recette${user.recipeCount > 1 ? 's' : ''}`
          : 'Supprimer le compte',
      danger: true,
      run: () => suppression.run(user.id),
      fait: `Compte de ${nom} supprimé.`,
    },
  };
  const courant = dialogues[ouvert];

  async function confirmer() {
    const result = await courant.run();
    if (result.ok) {
      setOuvert(null);
      onDone(courant.fait);
    }
  }

  function fermer() {
    courant.action.reset();
    setOuvert(null);
  }

  return (
    <>
      <button type="button" onClick={() => setOuvert('role')} className={`${bouton} text-encre`}>
        {devientAdmin ? 'Passer admin' : 'Retirer le rôle d’admin'}{' '}
        <span className="sr-only">de {nom}</span>
      </button>
      <button type="button" onClick={() => setOuvert('lien')} className={`${bouton} text-encre`}>
        Envoyer un lien <span className="sr-only">de réinitialisation à {nom}</span>
      </button>
      <button
        type="button"
        onClick={() => setOuvert('supprimer')}
        className={`${bouton} text-erreur`}
      >
        Supprimer <span className="sr-only">le compte de {nom}</span>
      </button>
      {courant && (
        <DialogueConfirmation
          titre={courant.titre}
          message={courant.message}
          confirmLabel={courant.confirmLabel}
          danger={courant.danger}
          pending={courant.action.pending}
          error={courant.action.error}
          onConfirm={confirmer}
          onCancel={fermer}
        />
      )}
    </>
  );
}
