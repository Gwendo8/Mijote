import { useState } from 'react';
import { useCopyDay } from '../../hooks/planning/usePlanning.js';
import { jourComplet } from '../../utils/planning.js';
import Bouton from '../ui/Bouton.jsx';
import Fenetre from '../ui/Fenetre.jsx';
import MessageErreur from '../ui/MessageErreur.jsx';

// « Copier un jour ici » (PC, jour vide) : choisir, parmi les jours de la semaine qui ont des plats, celui à copier.
// Les plats sont ajoutés au jour d'arrivée. `onDone(count, fromDate)` : copié.
export default function FenetreCopierVersJour({ toDate, days, onDone, onClose }) {
  const sources = days.filter((day) => day.date !== toDate && day.entries.length > 0);
  const [from, setFrom] = useState(sources[0]?.date ?? '');
  const copy = useCopyDay();

  async function submit(event) {
    event.preventDefault();
    const result = await copy.run(from, [toDate]);
    if (result.ok) onDone(result.data.count, from);
  }

  return (
    <Fenetre titre={`Copier un jour vers le ${jourComplet(toDate)}`} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {sources.length === 0 ? (
          <p className="mb-3 font-text text-lecture text-encre-2">
            Aucun autre jour de cette semaine n’a de plat à copier.
          </p>
        ) : (
          <fieldset>
            <legend className="mb-2 font-text text-lecture leading-[1.55]">
              Quel jour copier ? Ses plats seront <strong>ajoutés</strong> à ce jour.
            </legend>
            <ul className="divide-y-2 divide-dotted divide-tirets">
              {sources.map((day) => (
                <li key={day.date}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1">
                    <input
                      type="radio"
                      name="jour-source"
                      checked={from === day.date}
                      onChange={() => setFrom(day.date)}
                      className="size-5 shrink-0 cursor-pointer accent-tomate"
                    />
                    <span>{jourComplet(day.date)}</span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        )}
        <div className="my-3">
          <MessageErreur>{copy.error}</MessageErreur>
        </div>
        <div className="flex flex-col gap-3 lg:flex-row-reverse">
          <Bouton htmlType="submit" pending={copy.pending} pendingLabel="Copie…" disabled={!from}>
            Copier ce jour ici
          </Bouton>
          <Bouton type="contour" onClick={onClose}>
            Annuler
          </Bouton>
        </div>
      </form>
    </Fenetre>
  );
}
