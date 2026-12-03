import { useState } from 'react';
import { useUpdateSettings } from '../../hooks/admin/useAdminActions.js';
import { useAdminSettings } from '../../hooks/admin/useAdminData.js';
import Chargement from '../ui/Chargement.jsx';
import Confirmation from '../ui/Confirmation.jsx';
import DialogueConfirmation from '../ui/DialogueConfirmation.jsx';
import Interrupteur from '../ui/Interrupteur.jsx';
import MessageErreur from '../ui/MessageErreur.jsx';
import Ticket, { TicketEntete } from '../ui/Ticket.jsx';

// Réglage « inscription libre ». L'ouvrir demande une confirmation (n'importe qui pourra s'inscrire) ; la fermer, non.
export default function InscriptionLibre() {
  const { data, loading, error, reload } = useAdminSettings();
  const update = useUpdateSettings();
  const [demande, setDemande] = useState(false);
  const [notice, setNotice] = useState('');

  async function change(registrationOpen) {
    const result = await update.run({ registrationOpen });
    setDemande(false);
    if (result.ok) {
      setNotice(registrationOpen ? 'Inscription ouverte à tous.' : 'Inscription sur invitation.');
      reload();
    }
  }

  if (loading) return <Chargement label="Chargement des réglages…" />;
  if (!data) return <MessageErreur>{error}</MessageErreur>;

  return (
    <Ticket aere>
      <TicketEntete titre="Inscription" as="h2" aGauche />
      <Interrupteur
        label="Inscription libre"
        aide={
          data.registrationOpen
            ? 'Ouverte : toute personne qui connaît l’adresse peut créer un compte.'
            : 'Fermée : on ne s’inscrit qu’avec une invitation.'
        }
        checked={data.registrationOpen}
        disabled={update.pending}
        onChange={(valeur) => (valeur ? setDemande(true) : change(false))}
      />
      <div className="mt-3 space-y-2">
        <MessageErreur>{demande ? null : update.error}</MessageErreur>
        {notice && !update.error && <Confirmation>{notice}</Confirmation>}
      </div>
      {demande && (
        <DialogueConfirmation
          titre="Ouvrir l’inscription ?"
          message="Toute personne qui connaît l’adresse de Mijote pourra créer un compte, sans invitation. Tu pourras la refermer à tout moment."
          confirmLabel="Ouvrir l’inscription"
          danger={false}
          pending={update.pending}
          error={update.error}
          onConfirm={() => change(true)}
          onCancel={() => {
            update.reset();
            setDemande(false);
          }}
        />
      )}
    </Ticket>
  );
}
