import { fullName } from '../../utils/names.js';
import ActionsCompte from './ActionsCompte.jsx';

// Colonnes du tableau (PC) : nom et e-mail, rôle, recettes, arrivée, actions.
const COLONNES = 'xl:grid-cols-[minmax(0,1fr)_7rem_5.5rem_8rem_24rem]';

const dateCourte = (iso) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

// Comptes. Grand écran (1 280 px et plus) : tableau, actions en fin de ligne. En dessous : une carte par compte, ses actions
// sur une petite ligne sous le nom (à 1 024 px, le tableau écrasait le nom en une lettre par ligne).
// Un seul rendu pour les deux (mise en page par CSS) : pas de texte en double pour les lecteurs d'écran.
export default function ListeComptes({ users, meId, onDone }) {
  return (
    <div>
      <div
        aria-hidden="true"
        className={`hidden h-10 items-center gap-4 border-b-2 border-encre text-ui font-semibold text-encre-2 xl:grid ${COLONNES}`}
      >
        <span>Nom</span>
        <span>Rôle</span>
        <span>Recettes</span>
        <span>Arrivée</span>
        <span />
      </div>
      <ul>
        {users.map((user) => (
          <li
            key={user.id}
            className={`grid items-center gap-x-4 gap-y-1 border-b border-trait py-3 last:border-b-0 ${COLONNES}`}
          >
            <span className="grid min-w-0">
              <span className="font-bold [overflow-wrap:anywhere]">{fullName(user)}</span>
              <span className="font-text text-ui text-encre-2 [overflow-wrap:anywhere]">
                {user.email}
              </span>
            </span>
            <span className="text-ui xl:text-lecture">
              <span className="xl:sr-only">Rôle : </span>
              {user.role === 'admin' ? 'Admin' : 'Compte'}
              <span className="text-encre-2 xl:hidden">
                {' · '}
                {user.recipeCount} recette{user.recipeCount > 1 ? 's' : ''} · depuis le{' '}
                {dateCourte(user.createdAt)}
              </span>
            </span>
            <span className="hidden text-lecture xl:inline">
              <span className="sr-only">Recettes : </span>
              {user.recipeCount}
            </span>
            <span className="hidden text-lecture text-encre-2 xl:inline">
              <span className="sr-only">Arrivée le </span>
              {dateCourte(user.createdAt)}
            </span>
            <span className="flex flex-wrap items-center gap-x-5 xl:justify-end">
              {user.id === meId ? (
                <span className="inline-flex min-h-11 items-center text-ui font-bold text-encre-2 xl:min-h-9">
                  C’est toi
                </span>
              ) : (
                <ActionsCompte user={user} onDone={onDone} />
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
