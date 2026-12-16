import { ArrowDown, ArrowUp } from 'lucide-react';
import { useState } from 'react';
import {
  useCreateProposedTags,
  useCreateTag,
  useDeleteTag,
  useUpdateTag,
} from '../../hooks/admin/useAdminActions.js';
import { useAdminTags } from '../../hooks/admin/useAdminData.js';
import { ETIQUETTES_PROPOSEES, tagNameSchema } from '../../schemas/admin.js';
import { validate } from '../../utils/validate.js';
import Bouton from '../ui/Bouton.jsx';
import Champ from '../ui/Champ.jsx';
import Chargement from '../ui/Chargement.jsx';
import Confirmation from '../ui/Confirmation.jsx';
import DialogueConfirmation from '../ui/DialogueConfirmation.jsx';
import EtatVide from '../ui/EtatVide.jsx';
import Fenetre from '../ui/Fenetre.jsx';
import MessageErreur from '../ui/MessageErreur.jsx';
import Ticket, { TicketEntete } from '../ui/Ticket.jsx';

const petit =
  'relative zone-doigt-petit inline-flex min-h-bouton-petit cursor-pointer items-center text-ui font-bold hover:underline';
const fleche =
  'relative zone-doigt-petit inline-flex size-bouton-petit cursor-pointer items-center justify-center rounded-coin border-[1.5px] border-trait bg-surface disabled:cursor-not-allowed disabled:opacity-40';

// Étiquettes de recettes : ajouter, renommer, monter ou descendre d'un rang, supprimer (avec confirmation).
export default function Etiquettes() {
  const { data, loading, error, reload } = useAdminTags();
  const create = useCreateTag();
  const proposed = useCreateProposedTags();
  const update = useUpdateTag();
  const remove = useDeleteTag();
  const [name, setName] = useState('');
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [rename, setRename] = useState(null);
  const [newName, setNewName] = useState('');
  const [toDelete, setToDelete] = useState(null);

  async function add(event) {
    event.preventDefault();
    setNotice('');
    const result = validate(tagNameSchema, { name });
    if (result.errors) return setErrors(result.errors);
    setErrors({});
    const outcome = await create.run(result.data.name);
    if (outcome.ok) {
      setNotice(`Étiquette « ${result.data.name} » ajoutée.`);
      setName('');
      reload();
    }
  }

  async function addProposed() {
    const outcome = await proposed.run(ETIQUETTES_PROPOSEES);
    if (outcome.ok) setNotice('Étiquettes ajoutées.');
    reload();
  }

  async function move(tag, index, delta) {
    setNotice('');
    const outcome = await update.run({ id: tag.id, position: index + delta });
    if (outcome.ok) reload();
  }

  async function saveName(event) {
    event.preventDefault();
    const result = validate(tagNameSchema, { name: newName });
    if (result.errors) return setErrors(result.errors);
    setErrors({});
    const outcome = await update.run({ id: rename.id, name: result.data.name });
    if (outcome.ok) {
      setNotice(`Étiquette renommée en « ${result.data.name} ».`);
      setRename(null);
      reload();
    }
  }

  async function confirmDelete() {
    const outcome = await remove.run(toDelete.id);
    if (outcome.ok) {
      setNotice(`Étiquette « ${toDelete.name} » supprimée.`);
      setToDelete(null);
      reload();
    }
  }

  const tags = data ?? [];

  return (
    <Ticket aere className="max-w-2xl">
      <TicketEntete titre="Étiquettes de recettes" as="h2" aGauche />
      <form onSubmit={add} noValidate className="mb-3 space-y-3">
        <Champ
          label="Nouvelle étiquette"
          name="name"
          autoComplete="off"
          maxLength={50}
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name ?? create.fieldErrors.name ?? create.error}
        />
        <Bouton htmlType="submit" pending={create.pending} pendingLabel="Ajout…" className="w-full">
          Ajouter l’étiquette
        </Bouton>
      </form>
      {notice && (
        <div className="mb-3">
          <Confirmation>{notice}</Confirmation>
        </div>
      )}
      <MessageErreur>{rename ? null : (update.error ?? proposed.error)}</MessageErreur>
      {loading && <Chargement label="Chargement des étiquettes…" />}
      {!loading && !data && <MessageErreur>{error}</MessageErreur>}
      {data && tags.length === 0 && (
        <EtatVide
          titre="Aucune étiquette"
          texte="Les recettes n’ont pas d’étiquette tant que tu n’en crées pas. Tu peux ajouter celles que je te propose, puis les modifier."
        >
          {/* Libellé court : « Ajouter les étiquettes proposées » passait sur deux lignes à 320 et 375 px
              (choix de l'utilisatrice, 2026-12-16) ; le texte au-dessus dit déjà qu'on les ajoute. */}
          <Bouton pending={proposed.pending} pendingLabel="Ajout…" onClick={addProposed}>
            Étiquettes proposées
          </Bouton>
        </EtatVide>
      )}
      {tags.length > 0 && (
        <ul>
          {tags.map((tag, index) => (
            <li
              key={tag.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-0.5 border-b border-trait py-2.5 last:border-b-0 lg:py-2"
            >
              <span className="min-w-0 flex-1 text-lecture font-semibold [overflow-wrap:anywhere]">
                {tag.name}
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  className={fleche}
                  disabled={index === 0 || update.pending}
                  onClick={() => move(tag, index, -1)}
                  aria-label={`Monter ${tag.name}`}
                >
                  <ArrowUp size={16} strokeWidth={1.8} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={fleche}
                  disabled={index === tags.length - 1 || update.pending}
                  onClick={() => move(tag, index, 1)}
                  aria-label={`Descendre ${tag.name}`}
                >
                  <ArrowDown size={16} strokeWidth={1.8} aria-hidden="true" />
                </button>
              </span>
              <span className="flex basis-full gap-6 lg:basis-auto lg:gap-4">
                <button
                  type="button"
                  className={`${petit} text-encre`}
                  onClick={() => {
                    update.reset();
                    setErrors({});
                    setNewName(tag.name);
                    setRename(tag);
                  }}
                >
                  Renommer <span className="sr-only">{tag.name}</span>
                </button>
                <button
                  type="button"
                  className={`${petit} text-erreur`}
                  onClick={() => setToDelete(tag)}
                >
                  Supprimer <span className="sr-only">{tag.name}</span>
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {rename && (
        <Fenetre titre="Renommer l’étiquette" onClose={() => setRename(null)}>
          <form onSubmit={saveName} noValidate className="space-y-4">
            <Champ
              label="Nom de l’étiquette"
              name="newName"
              autoComplete="off"
              maxLength={50}
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              error={errors.name ?? update.fieldErrors.name ?? update.error}
            />
            <div className="flex flex-col gap-3">
              <Bouton htmlType="submit" pending={update.pending}>
                Enregistrer
              </Bouton>
              <Bouton type="contour" onClick={() => setRename(null)}>
                Annuler
              </Bouton>
            </div>
          </form>
        </Fenetre>
      )}
      {toDelete && (
        <DialogueConfirmation
          titre={`Supprimer « ${toDelete.name} » ?`}
          message="L’étiquette sera aussi retirée de toutes les recettes qui la portent."
          confirmLabel={`Supprimer l’étiquette ${toDelete.name}`}
          pending={remove.pending}
          error={remove.error}
          onConfirm={confirmDelete}
          onCancel={() => {
            remove.reset();
            setToDelete(null);
          }}
        />
      )}
    </Ticket>
  );
}
