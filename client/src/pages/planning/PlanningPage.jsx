import { useState } from 'react';
import { Copy, Plus, Share2, SlidersHorizontal, Users } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router';
import ActionsJour from '../../components/planning/ActionsJour.jsx';
import BandeauSemaine from '../../components/planning/BandeauSemaine.jsx';
import BarreJours from '../../components/planning/BarreJours.jsx';
import FenetreAjoutPlat from '../../components/planning/FenetreAjoutPlat.jsx';
import FenetreCopierJour from '../../components/planning/FenetreCopierJour.jsx';
import FenetreCopierVersJour from '../../components/planning/FenetreCopierVersJour.jsx';
import GrilleSemaine from '../../components/planning/GrilleSemaine.jsx';
import FenetreModifierPlat from '../../components/planning/FenetreModifierPlat.jsx';
import FenetrePartagePlanning from '../../components/planning/FenetrePartagePlanning.jsx';
import NavigationSemaine from '../../components/planning/NavigationSemaine.jsx';
import ResumeJour from '../../components/planning/ResumeJour.jsx';
import ResumeSemaine from '../../components/planning/ResumeSemaine.jsx';
import TicketJour from '../../components/planning/TicketJour.jsx';
import EnTetePage from '../../components/layout/EnTetePage.jsx';
import Bouton from '../../components/ui/Bouton.jsx';
import Chargement from '../../components/ui/Chargement.jsx';
import Confirmation from '../../components/ui/Confirmation.jsx';
import MessageErreur from '../../components/ui/MessageErreur.jsx';
import { useSession } from '../../hooks/auth/useSession.js';
import { useIsDesktop } from '../../hooks/layout/useIsDesktop.js';
import { usePlanningWeek } from '../../hooks/planning/usePlanning.js';
import { displayNameFor } from '../../utils/names.js';
import { addDays, jourComplet, mondayOf, parseIso, toIso, today } from '../../utils/planning.js';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const bouton =
  'relative zone-doigt flex size-bouton shrink-0 items-center justify-center rounded-coin border-[1.5px] border-trait bg-fond disabled:cursor-not-allowed disabled:opacity-50';

// Une adresse `?j=2026-11-19` : le jour choisi ; sans elle (ou si elle est fausse), aujourd'hui.
function dayFrom(params) {
  const j = params.get('j');
  return j && ISO.test(j) && toIso(parseIso(j)) === j ? j : today();
}

// Planning de la semaine. Téléphone : barre des 7 jours puis le ticket du jour. PC (variante 21, piste 1) : bandeau
// de la semaine, puis la semaine entière en 7 colonnes (créneaux en bandes), pleine largeur.
// Planning d'une autre personne (`/planning/partages/:userId`, `partage`) : même écran en lecture seule, sans
// aucun bouton d'ajout, de modification, de copie ni de partage.
export default function PlanningPage({ partage = false }) {
  const { userId: ownerId } = useParams();
  const { user } = useSession();
  const isDesktop = useIsDesktop();
  const [params, setParams] = useSearchParams();
  const date = dayFrom(params);
  const monday = mondayOf(date);
  const { week, loading, error, reload } = usePlanningWeek(monday, partage ? ownerId : undefined);
  // adding : { date, slotId } (créneau proposé) ; copying : le jour à copier ; copyingInto : le jour vide à remplir (PC) ;
  // dayActions : le jour dont on ouvre les actions (PC, clic sur l'en-tête d'une colonne)
  const [adding, setAdding] = useState(null);
  const [editing, setEditing] = useState(null);
  const [copying, setCopying] = useState(null);
  const [copyingInto, setCopyingInto] = useState(null);
  const [dayActions, setDayActions] = useState(null);
  const [sharing, setSharing] = useState(false);
  const [notice, setNotice] = useState('');

  const select = (iso) => setParams({ j: iso }, { replace: true });
  const move = (weeks) => select(addDays(date, weeks * 7));
  const day = week?.days.find((d) => d.date === date);
  const slots = week?.slots ?? [];
  // Créneau proposé : le premier qui n'a encore rien ce jour-là
  const creneauLibre = (jour) =>
    slots.find((s) => !jour?.entries.some((e) => e.slotId === s.id)) ?? slots[0];
  const ajouter = (jour, slotId) =>
    setAdding({ date: jour.date, slotId: slotId ?? creneauLibre(jour)?.id });

  const closeWindow = (message) => {
    setAdding(null);
    setEditing(null);
    setCopying(null);
    setCopyingInto(null);
    setDayActions(null);
    setNotice(message || '');
  };

  const jourVide = !day || day.entries.length === 0;
  const onOpenEntry = partage ? undefined : setEditing;
  const titre = partage
    ? week
      ? `Planning de ${displayNameFor(week.owner, user?.id)}`
      : 'Planning partagé'
    : 'Planning';

  const boutonCopie = (
    <Bouton
      type="contour"
      onClick={() => setCopying(date)}
      disabled={!week || jourVide}
      title={jourVide ? 'Ce jour est vide : rien à copier' : undefined}
      className={isDesktop ? '' : 'w-full'}
    >
      <Copy size={16} strokeWidth={1.8} aria-hidden="true" />
      Copier ce jour
    </Bouton>
  );

  const lienPartages = (
    <Link
      to="/planning/partages"
      className="flex items-center gap-2 text-ui font-bold underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <Users size={16} strokeWidth={1.8} aria-hidden="true" />
      {partage ? 'Tous les plannings partagés avec moi' : 'Plannings partagés avec moi'}
    </Link>
  );

  const boutonAjout = (
    <Bouton
      type="principal"
      onClick={() => ajouter(day ?? { date, entries: [] })}
      disabled={!week || slots.length === 0}
      className={isDesktop ? '' : 'w-full'}
    >
      <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
      Ajouter une ligne
    </Bouton>
  );

  return (
    <div>
      <EnTetePage titre={titre} retour={partage}>
        {isDesktop && <NavigationSemaine monday={monday} onMove={move} />}
        {/* Sur PC, pas de « Ajouter une ligne » ni « Copier ce jour » en haut (2026-12-08) : avec la semaine
            entière, rien ne disait quel jour était visé ; le « + » d'une case et l'en-tête d'un jour le font. */}
        {!partage && (
          <>
            <button
              type="button"
              onClick={() => setSharing(true)}
              aria-label="Partager mon planning"
              className={`${bouton} cursor-pointer`}
            >
              <Share2 size={18} strokeWidth={1.8} aria-hidden="true" />
            </button>
            <Link to="/planning/reglages" aria-label="Régler les créneaux" className={bouton}>
              <SlidersHorizontal size={18} strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </>
        )}
      </EnTetePage>

      {!isDesktop && (
        <div className="mb-3">
          <NavigationSemaine monday={monday} onMove={move} />
        </div>
      )}

      {notice && (
        <div className="mb-4">
          <Confirmation>{notice}</Confirmation>
        </div>
      )}
      {loading && <Chargement label="Chargement du planning…" />}
      {error && (
        <div className="space-y-3">
          <MessageErreur>{error}</MessageErreur>
          <Bouton type="contour" onClick={reload}>
            Réessayer
          </Bouton>
        </div>
      )}

      {week && day && !isDesktop && (
        <div>
          <BarreJours days={week.days} selected={date} onSelect={select} />
          <ResumeJour day={day} />
          <TicketJour key={date} day={day} slots={slots} onOpenEntry={onOpenEntry} />
          <div className="mt-4 space-y-4">
            {!partage && (
              <div className="grid grid-cols-2 gap-2 max-[360px]:grid-cols-1 [&>*]:px-2 [&>*]:whitespace-nowrap [&>*]:gap-1.5">
                {/* Sous 360 px, les deux boutons l'un sous l'autre : côte à côte, « Ajouter une ligne » dépassait du bouton (2026-12-16). */}
                {boutonAjout}
                {boutonCopie}
              </div>
            )}
            <ResumeSemaine week={week} selected={date} />
            {lienPartages}
          </div>
        </div>
      )}

      {week && isDesktop && (
        <div className="space-y-4.5">
          <BandeauSemaine week={week} aujourdhui={today()} />
          <GrilleSemaine
            key={monday}
            week={week}
            slots={slots}
            aujourdhui={today()}
            onAdd={
              partage
                ? undefined
                : (iso, slotId) =>
                    ajouter(
                      week.days.find((d) => d.date === iso),
                      slotId,
                    )
            }
            onOpenEntry={onOpenEntry}
            onOpenDay={partage ? undefined : setDayActions}
            onCopyInto={partage ? undefined : setCopyingInto}
          />
          <div>{lienPartages}</div>
        </div>
      )}

      {!partage && week && slots.length === 0 && (
        <p className="mt-3 font-text text-ui text-encre-2">
          Aucun créneau n’est visible : il faut en afficher un pour ajouter un plat.
        </p>
      )}

      {!partage && adding && week && (
        <FenetreAjoutPlat
          date={adding.date}
          slots={slots}
          slotId={adding.slotId}
          userId={user?.id}
          onAdded={reload}
          onClose={closeWindow}
        />
      )}
      {!partage && dayActions && week && (
        <ActionsJour
          date={dayActions}
          vide={(week.days.find((d) => d.date === dayActions)?.entries.length ?? 0) === 0}
          onAdd={() => {
            const cible = week.days.find((d) => d.date === dayActions);
            setDayActions(null);
            ajouter(cible);
          }}
          onCopy={() => {
            setCopying(dayActions);
            setDayActions(null);
          }}
          onClose={() => closeWindow('')}
        />
      )}
      {!partage && copyingInto && week && (
        <FenetreCopierVersJour
          toDate={copyingInto}
          days={week.days}
          onDone={(count, from) => {
            reload();
            closeWindow(
              `${count} ${count > 1 ? 'lignes copiées' : 'ligne copiée'} depuis le ${jourComplet(from)}.`,
            );
          }}
          onClose={() => closeWindow('')}
        />
      )}
      {!partage && editing && week && (
        <FenetreModifierPlat entry={editing} slots={slots} onSaved={reload} onClose={closeWindow} />
      )}
      {!partage && copying && week && (
        <FenetreCopierJour
          fromDate={copying}
          onDone={(count) => {
            reload();
            closeWindow(
              `${count} ${count > 1 ? 'lignes copiées' : 'ligne copiée'} depuis le ${jourComplet(copying)}.`,
            );
          }}
          onClose={() => closeWindow('')}
        />
      )}
      {!partage && sharing && (
        <FenetrePartagePlanning
          userId={user?.id}
          onDone={() => {}}
          onClose={() => setSharing(false)}
        />
      )}
    </div>
  );
}
