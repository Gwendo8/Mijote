import { History } from 'lucide-react';
import { Link } from 'react-router';
import { clicApercu, formatNombre } from '../../utils/foods.js';

export const lienDiscret =
  'relative zone-doigt-petit inline-flex min-h-bouton-petit cursor-pointer items-center text-ui font-semibold underline decoration-tomate decoration-2 underline-offset-[3px]';

// « Vus récemment » : les derniers aliments ouverts, en bande qui défile sur téléphone, en grille sur PC.
// Rien à montrer tant qu'aucun aliment n'a été ouvert sur cet appareil.
// `onOpen(id)` (PC) : ouvre l'aperçu à droite ; `choisieId` : la carte de l'aperçu, entourée de rouge.
// PC : les cartes se partagent la largeur (une seule carte occupe toute la ligne, pas une petite carte perdue).
export default function VusRecemment({ items, onClear, onOpen, choisieId = null }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="vus-recemment">
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <h2 id="vus-recemment" className="flex items-center gap-2 text-ticket-titre-pc font-bold">
          <History size={18} strokeWidth={1.8} aria-hidden="true" className="text-encre-2" />
          Vus récemment
        </h2>
        <button type="button" onClick={onClear} className={lienDiscret}>
          Effacer
        </button>
      </div>
      <ul
        className={`-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] lg:overflow-visible lg:px-0`}
      >
        {items.map((food) => (
          <li key={food.id} className="w-32 shrink-0 lg:w-auto">
            <Link
              to={`/aliments/${food.id}`}
              onClick={clicApercu(onOpen, food.id)}
              aria-current={food.id === choisieId ? 'true' : undefined}
              className={`flex h-full flex-col gap-1.5 rounded-carte border-2 bg-surface px-3 py-2.5 text-encre lg:flex-row lg:items-center lg:justify-between lg:gap-3 ${food.id === choisieId ? 'border-tomate' : 'border-transparent'}`}
            >
              <span className="line-clamp-2 min-h-[2.4em] text-ui lg:min-h-0 leading-tight font-semibold [overflow-wrap:anywhere]">
                {food.name}
              </span>
              <span className="text-ui whitespace-nowrap text-encre-2">
                <strong className="text-lecture font-extrabold text-encre">
                  {formatNombre(food.energyKcal, 0)}
                </strong>{' '}
                kcal
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
