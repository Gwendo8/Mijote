import { useState } from 'react';
import { Link } from 'react-router';
import FenetreCorrection from '../../components/foods/FenetreCorrection.jsx';
import EnTetePage from '../../components/layout/EnTetePage.jsx';
import ListeCorrections from '../../components/admin/ListeCorrections.jsx';
import NavAdmin from '../../components/admin/NavAdmin.jsx';
import Bouton from '../../components/ui/Bouton.jsx';
import Chargement from '../../components/ui/Chargement.jsx';
import Confirmation from '../../components/ui/Confirmation.jsx';
import EtatVide from '../../components/ui/EtatVide.jsx';
import MessageErreur from '../../components/ui/MessageErreur.jsx';
import Ticket, { TicketEntete } from '../../components/ui/Ticket.jsx';
import { useCorrections } from '../../hooks/admin/useAdminData.js';

// `/admin/corrections` : les aliments communs (Ciqual, Open Food Facts) corrigés par l'admin.
// Corriger un nouvel aliment se fait depuis sa fiche : le bouton mène à la recherche.
export default function CorrectionsPage() {
  const corrections = useCorrections();
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');

  function done(message) {
    setEditing(null);
    setNotice(message);
    corrections.reload();
  }

  const aucune = !corrections.loading && !corrections.error && corrections.items.length === 0;

  return (
    <div>
      <EnTetePage titre="Administration" retour />
      <NavAdmin />
      <Ticket aere>
        <TicketEntete
          titre="Aliments corrigés"
          sousTitre="La valeur d’origine reste conservée à côté."
          as="h2"
          aGauche
        />
        <Bouton as={Link} to="/aliments" type="contour" className="mb-3 w-full sm:w-auto">
          {/* Libellé court : « Chercher un aliment à corriger » passait sur deux lignes à 320 px (choix de
              l'utilisatrice, 2026-12-16). */}
          Chercher un aliment
        </Bouton>
        {notice && (
          <div className="mb-3">
            <Confirmation>{notice}</Confirmation>
          </div>
        )}
        {corrections.loading && <Chargement label="Chargement des corrections…" />}
        {!corrections.loading && corrections.error && corrections.items.length === 0 && (
          <MessageErreur>{corrections.error}</MessageErreur>
        )}
        {aucune && (
          <EtatVide
            titre="Aucune correction"
            texte="Ouvre la fiche d’un aliment commun, puis choisis « Corriger » pour changer ses valeurs."
          />
        )}
        {corrections.items.length > 0 && (
          <>
            <ListeCorrections foods={corrections.items} onEdit={setEditing} />
            {corrections.error && <MessageErreur>{corrections.error}</MessageErreur>}
            {corrections.hasMore && (
              <div className="mt-4 flex justify-center">
                <Bouton
                  type="contour"
                  pending={corrections.loadingMore}
                  pendingLabel="Chargement…"
                  onClick={corrections.loadMore}
                >
                  Voir plus d’aliments
                </Bouton>
              </div>
            )}
          </>
        )}
      </Ticket>
      {editing && (
        <FenetreCorrection food={editing} onClose={() => setEditing(null)} onDone={done} />
      )}
    </div>
  );
}
