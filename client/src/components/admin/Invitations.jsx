import { useState } from 'react';
import { useCancelInvitation, useCreateInvitation } from '../../hooks/admin/useAdminActions.js';
import { useInvitations } from '../../hooks/admin/useAdminData.js';
import { inviteSchema } from '../../schemas/admin.js';
import { formatJourMois } from '../../utils/dates.js';
import { fullName } from '../../utils/names.js';
import { validate } from '../../utils/validate.js';
import Bouton from '../ui/Bouton.jsx';
import Champ from '../ui/Champ.jsx';
import Chargement from '../ui/Chargement.jsx';
import Confirmation from '../ui/Confirmation.jsx';
import DialogueConfirmation from '../ui/DialogueConfirmation.jsx';
import MessageErreur from '../ui/MessageErreur.jsx';
import Ticket, { TicketEntete, TicketPartie } from '../ui/Ticket.jsx';

// Invitations : on invite une adresse (un e-mail part avec un lien valable 7 jours),
// puis on voit celles qui attendent et on peut les annuler. Inviter deux fois la même adresse renouvelle le lien.
export default function Invitations() {
  const { data, loading, error, reload } = useInvitations();
  const create = useCreateInvitation();
  const cancel = useCancelInvitation();
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [aAnnuler, setAAnnuler] = useState(null);

  async function submit(event) {
    event.preventDefault();
    setNotice('');
    const result = validate(inviteSchema, { email });
    if (result.errors) return setErrors(result.errors);
    setErrors({});
    const outcome = await create.run(result.data.email);
    if (outcome.ok) {
      setNotice(`Invitation envoyée à ${result.data.email}.`);
      setEmail('');
      reload();
    }
  }

  async function annuler() {
    const outcome = await cancel.run(aAnnuler.id);
    if (outcome.ok) {
      setNotice(`Invitation de ${aAnnuler.email} annulée.`);
      setAAnnuler(null);
      reload();
    }
  }

  return (
    <Ticket aere>
      <TicketEntete titre="Invitations" as="h2" aGauche />
      <form onSubmit={submit} noValidate className="space-y-3">
        <Champ
          label="Adresse e-mail à inviter"
          name="email"
          type="email"
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email ?? create.fieldErrors.email}
          help="Un e-mail part avec un lien valable 7 jours."
        />
        <MessageErreur>
          {create.error && !create.fieldErrors.email ? create.error : null}
        </MessageErreur>
        <Bouton htmlType="submit" pending={create.pending} pendingLabel="Envoi…" className="w-full">
          Inviter
        </Bouton>
      </form>
      {notice && (
        <div className="mt-3">
          <Confirmation>{notice}</Confirmation>
        </div>
      )}
      <TicketPartie>En attente</TicketPartie>
      {loading && <Chargement label="Chargement des invitations…" />}
      {!loading && !data && <MessageErreur>{error}</MessageErreur>}
      {data?.length === 0 && (
        <p className="font-text text-lecture text-encre-2">Aucune invitation en attente.</p>
      )}
      {data?.length > 0 && (
        <ul>
          {data.map((invitation) => (
            <li
              key={invitation.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-trait py-3 last:border-b-0"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-semibold [overflow-wrap:anywhere]">
                  {invitation.email}
                </span>
                <span className="block font-text text-ui text-encre-2">
                  Valable jusqu’au {formatJourMois(invitation.expiresAt)}
                  {invitation.invitedBy && ` · invitée par ${fullName(invitation.invitedBy)}`}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setAAnnuler(invitation)}
                className="relative zone-doigt inline-flex min-h-bouton cursor-pointer items-center text-ui font-bold text-erreur hover:underline"
              >
                Annuler <span className="sr-only">l’invitation de {invitation.email}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {aAnnuler && (
        <DialogueConfirmation
          titre="Annuler l’invitation ?"
          message={`Le lien envoyé à ${aAnnuler.email} ne fonctionnera plus.`}
          confirmLabel="Annuler l’invitation"
          pending={cancel.pending}
          error={cancel.error}
          onConfirm={annuler}
          onCancel={() => {
            cancel.reset();
            setAAnnuler(null);
          }}
        />
      )}
    </Ticket>
  );
}
