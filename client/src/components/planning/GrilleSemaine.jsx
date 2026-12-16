import { Plus } from 'lucide-react';
import { proteinOnlyShares } from '../../utils/macros.js';
import {
  formatNombre,
  infoProteines,
  jourComplet,
  jourCourt,
  numeroJour,
  papierDuCreneau,
} from '../../utils/planning.js';
import Anneau from '../ui/Anneau.jsx';

// PC : toute la semaine d'un coup (DESIGN.md § 9, variante 21 piste 1). Sept colonnes du lundi au dimanche ;
// en tête de chaque colonne le jour, son anneau, ses calories et ses protéines ; dessous, une bande par créneau,
// alignée d'un jour à l'autre, avec son nom et son total de la semaine à gauche. Aujourd'hui est sur fond blanc,
// contour tomate. Un « + » dans chaque case ajoute un plat à ce jour et ce créneau.
// Lecture seule (planning d'une autre personne) : sans `onAdd`, `onOpenEntry`, `onOpenDay` ni `onCopyInto`.
// `onAdd(date, slotId)`, `onOpenEntry(entry)`, `onOpenDay(date)` (actions du jour), `onCopyInto(date)` (jour vide).
// Les protéines d'un plat n'apparaissent que si la colonne fait au moins 150 px (requête de conteneur ; 1 650 px d’écran donne environ 163 px) : sinon les calories seules.
export default function GrilleSemaine({
  week,
  slots,
  aujourdhui,
  onAdd,
  onOpenEntry,
  onOpenDay,
  onCopyInto,
}) {
  const colonneAuj = week.days.findIndex((day) => day.date === aujourdhui);
  return (
    <div
      // Sous 1 280 px, colonne des créneaux amincie (96 px) pour élargir les jours ; « Porridg / e… » était coupé
      // au milieu du mot à 1 024 px (choix de l'utilisatrice, 2026-12-16 : garder les 7 colonnes plutôt que le
      // planning du téléphone).
      className="relative grid grid-cols-[96px_repeat(7,minmax(0,1fr))] gap-2 xl:grid-cols-[128px_repeat(7,minmax(0,1fr))] xl:gap-2.5"
    >
      {colonneAuj >= 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none -mx-1.25 -my-1.5 rounded-panneau border-2 border-tomate bg-surface"
          style={{ gridColumn: colonneAuj + 2, gridRow: `1 / ${slots.length + 2}` }}
        />
      )}

      {slots.map((slot, i) => (
        <LibelleCreneau
          key={slot.id}
          slot={slot}
          papier={papierDuCreneau(i)}
          rang={i + 2}
          total={totalCreneau(week.days, slot.id)}
        />
      ))}

      {week.days.map((day, k) => (
        <TeteJour
          key={day.date}
          day={day}
          colonne={k + 2}
          auj={day.date === aujourdhui}
          onOpenDay={onOpenDay}
          onCopyInto={onCopyInto}
        />
      ))}

      {week.days.map((day, k) =>
        slots.map((slot, i) => {
          const entries = day.entries.filter((entry) => entry.slotId === slot.id);
          const position = { gridColumn: k + 2, gridRow: i + 2 };
          return entries.length === 0 ? (
            <CaseVide
              key={`${day.date}-${slot.id}`}
              style={position}
              slot={slot}
              date={day.date}
              onAdd={onAdd}
            />
          ) : (
            <CasePleine
              key={`${day.date}-${slot.id}`}
              style={position}
              slot={slot}
              papier={papierDuCreneau(i)}
              entries={entries}
              date={day.date}
              onAdd={onAdd}
              onOpenEntry={onOpenEntry}
            />
          );
        }),
      )}
    </div>
  );
}

const totalCreneau = (days, slotId) =>
  days.reduce(
    (somme, day) =>
      somme +
      day.entries
        .filter((entry) => entry.slotId === slotId && entry.calories !== null)
        .reduce((s, entry) => s + entry.calories, 0),
    0,
  );

// Le nom du créneau, à gauche de sa bande, avec son total sur la semaine
function LibelleCreneau({ slot, papier, rang, total }) {
  return (
    <div className="relative z-10 flex flex-col gap-0.5 pt-3 pr-0.5 pl-1" style={{ gridRow: rang }}>
      <p className="flex items-center gap-1.75 text-[14.5px] leading-tight font-bold">
        <i
          aria-hidden="true"
          className="size-3 rounded-[3px] border border-encre/10"
          style={{ background: `var(--${papier})` }}
        />
        {slot.name}
      </p>
      <p className="text-mention leading-snug text-encre-2">
        {formatNombre(total)} kcal
        <br />
        sur la semaine
      </p>
    </div>
  );
}

// L'en-tête d'un jour : bouton « actions du jour » (sauf lecture seule), puis pour un jour vide le lien de copie
function TeteJour({ day, colonne, auj, onOpenDay, onCopyInto }) {
  const rempli = day.entries.length > 0;
  const kcal = day.totalCalories > 0 ? day.totalCalories : null;
  const contenu = (
    <>
      <span className={`text-[15px] leading-tight font-bold ${auj ? 'text-tomate-fonce' : ''}`}>
        {auj ? (
          <>
            {/* Colonnes étroites (PC de 1 024 à 1 280 px) : le mot entier dépassait de la colonne */}
            <span className="lg:max-xl:hidden">Aujourd'hui</span>
            <span className="hidden lg:max-xl:inline">Auj.</span>
          </>
        ) : (
          <span className="capitalize">{jourCourt(day.date)}.</span>
        )}{' '}
        <span className={auj ? 'font-bold' : 'font-medium text-encre-2'}>
          {numeroJour(day.date)}
        </span>
      </span>
      {rempli ? (
        <Anneau
          kcal={kcal}
          partages={proteinOnlyShares(kcal, day.totalProteins)}
          taille={42}
          centre="vide"
        />
      ) : (
        <span
          aria-hidden="true"
          className="size-10.5 shrink-0 rounded-full border-2 border-dashed border-tirets"
        />
      )}
      {rempli ? (
        <>
          <span className="text-lecture leading-tight font-extrabold">
            {kcal === null ? '?' : formatNombre(kcal)}{' '}
            <span className="text-[12.5px] font-medium">kcal</span>
          </span>
          {day.totalProteins > 0 && (
            <span className="text-[12.5px] leading-tight font-semibold text-prot-texte">
              {infoProteines(day.entries).auMoins && '≥ '}
              {formatNombre(day.totalProteins)} g prot.
            </span>
          )}
          {day.unknownCount > 0 && (
            <span className="text-mention leading-tight text-encre-2">
              + {day.unknownCount} {day.unknownCount > 1 ? 'lignes' : 'ligne'} sans kcal
            </span>
          )}
        </>
      ) : (
        <span className="text-[13px] text-encre-2">rien de prévu</span>
      )}
    </>
  );
  const classes =
    'flex w-full flex-col items-center gap-1.25 rounded-carte px-1.5 py-2 text-center';
  return (
    <div
      className={`relative z-10 flex flex-col items-center rounded-carte ${auj ? '' : 'bg-surface'}`}
      style={{ gridColumn: colonne, gridRow: 1 }}
    >
      {onOpenDay ? (
        <button
          type="button"
          onClick={() => onOpenDay(day.date)}
          aria-label={`Actions du ${jourComplet(day.date)}`}
          className={`${classes} cursor-pointer hover:bg-fond/60 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus`}
        >
          {contenu}
        </button>
      ) : (
        <div className={classes}>{contenu}</div>
      )}
      {!rempli && onCopyInto && (
        <button
          type="button"
          onClick={() => onCopyInto(day.date)}
          className="mb-2 cursor-pointer text-[13px] font-semibold underline decoration-tomate decoration-2 underline-offset-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          Copier un jour ici
        </button>
      )}
    </div>
  );
}

function CaseVide({ style, slot, date, onAdd }) {
  const classes =
    'relative z-10 flex min-h-12 items-center justify-center rounded-coin border-[1.5px] border-dashed border-tirets text-encre-2';
  if (!onAdd) return <div aria-hidden="true" className={classes} style={style} />;
  return (
    <button
      type="button"
      onClick={() => onAdd(date, slot.id)}
      aria-label={`Ajouter au ${slot.name.toLowerCase()}, ${jourComplet(date)}`}
      style={style}
      className={`${classes} group cursor-pointer hover:border-encre-2 hover:bg-surface hover:text-encre focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus`}
    >
      <Plus size={18} strokeWidth={1.8} aria-hidden="true" />
      <span
        aria-hidden="true"
        className="hidden text-libelle font-bold group-hover:ml-1 group-hover:inline"
      >
        {slot.name}
      </span>
    </button>
  );
}

function CasePleine({ style, slot, papier, entries, date, onAdd, onOpenEntry }) {
  return (
    <div className="group @container relative z-10" style={style}>
      <div
        className="ticket-dente flex h-full flex-col gap-1.75 rounded-[4px] bg-(--papier) px-1.5 pt-3 pb-3 text-encre xl:px-2.5"
        style={{ '--papier': `var(--${papier})` }}
      >
        {entries.map((entry, i) => (
          <Plat key={entry.id} entry={entry} premier={i === 0} onOpen={onOpenEntry} />
        ))}
        {onAdd && (
          <button
            type="button"
            onClick={() => onAdd(date, slot.id)}
            aria-label={`Ajouter au ${slot.name.toLowerCase()}, ${jourComplet(date)}`}
            className="mt-auto flex h-bouton-petit cursor-pointer items-center justify-center gap-1 rounded-[6px] bg-surface/80 text-[13px] font-bold opacity-0 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <Plus size={15} strokeWidth={1.8} aria-hidden="true" />
            Ajouter
          </button>
        )}
      </div>
    </div>
  );
}

function Plat({ entry, premier, onOpen }) {
  const kcal = formatNombre(entry.calories);
  const contenu = (
    <>
      <span className="line-clamp-2 text-ui leading-[1.28] font-semibold [overflow-wrap:anywhere]">
        {entry.label}
      </span>
      <span className="mt-px block text-[12.5px] leading-snug text-encre-2">
        {kcal === null ? (
          <>
            <b className="text-encre">?</b> à compléter
          </>
        ) : (
          <>
            <b className="text-[13.5px] font-bold text-encre tabular-nums">{kcal}</b> kcal
          </>
        )}
        {entry.proteins != null && kcal !== null && (
          <span className="hidden font-semibold text-prot-texte @min-[150px]:inline">
            {' · '}
            {formatNombre(entry.proteins)} g prot.
          </span>
        )}
      </span>
      {entry.recipeAvailable === false && (
        <span className="block text-mention text-encre-2">recette retirée</span>
      )}
    </>
  );
  const bord = premier ? '' : 'border-t border-encre/10 pt-1.75';
  if (!onOpen) return <div className={bord}>{contenu}</div>;
  return (
    <button
      type="button"
      onClick={() => onOpen(entry)}
      aria-label={`Modifier : ${entry.label}`}
      className={`block w-full cursor-pointer text-left hover:bg-surface/40 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus ${bord}`}
    >
      {contenu}
    </button>
  );
}
