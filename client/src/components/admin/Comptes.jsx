import { useState } from 'react';
import { useAdminUsers } from '../../hooks/admin/useAdminData.js';
import { useDebounced } from '../../hooks/common/useDebounced.js';
import ChampRecherche from '../foods/ChampRecherche.jsx';
import Bouton from '../ui/Bouton.jsx';
import Chargement from '../ui/Chargement.jsx';
import Confirmation from '../ui/Confirmation.jsx';
import EtatVide from '../ui/EtatVide.jsx';
import MessageErreur from '../ui/MessageErreur.jsx';
import Ticket, { TicketEntete } from '../ui/Ticket.jsx';
import ListeComptes from './ListeComptes.jsx';

// Les comptes : recherche (nom ou e-mail), liste, « Voir plus ». Une action réussie recharge la liste.
export default function Comptes({ meId }) {
  const [saisie, setSaisie] = useState('');
  const [notice, setNotice] = useState('');
  const q = useDebounced(saisie.trim());
  const users = useAdminUsers(q);

  function fait(message) {
    setNotice(message);
    users.reload();
  }

  return (
    <Ticket aere>
      <TicketEntete
        titre="Comptes"
        sousTitre={users.loading ? undefined : `${users.total} au total`}
        as="h2"
        aGauche
      />
      <ChampRecherche
        value={saisie}
        onChange={setSaisie}
        label="Chercher un compte"
        placeholder="Chercher par nom ou e-mail"
        className="mb-3"
      />
      {notice && (
        <div className="mb-3">
          <Confirmation>{notice}</Confirmation>
        </div>
      )}
      {users.loading && <Chargement label="Chargement des comptes…" />}
      {!users.loading && users.error && users.items.length === 0 && (
        <MessageErreur>{users.error}</MessageErreur>
      )}
      {!users.loading && !users.error && users.items.length === 0 && (
        <EtatVide
          titre="Aucun compte trouvé"
          texte={q ? `Aucun compte ne correspond à « ${q} ».` : 'Aucun compte pour l’instant.'}
        />
      )}
      {users.items.length > 0 && (
        <>
          <ListeComptes users={users.items} meId={meId} onDone={fait} />
          {users.error && (
            <div className="mt-3">
              <MessageErreur>{users.error}</MessageErreur>
            </div>
          )}
          {users.hasMore && (
            <div className="mt-4 flex justify-center">
              <Bouton
                type="contour"
                pending={users.loadingMore}
                pendingLabel="Chargement…"
                onClick={users.loadMore}
              >
                Voir plus de comptes
              </Bouton>
            </div>
          )}
        </>
      )}
    </Ticket>
  );
}
