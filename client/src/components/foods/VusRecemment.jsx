import { History } from 'lucide-react';
import { Link } from 'react-router';
import { clicApercu, formatNombre } from '../../utils/foods.js';

export const lienDiscret =
  'inline-flex min-h-9 cursor-pointer items-center text-ui font-semibold underline decoration-tomate decoration-2 underline-offset-[3px]';

// « Vus récemment » : les derniers aliments ouverts, en bande qui défile sur téléphone, en grille sur PC.
// Rien à montrer tant qu'aucun aliment n'a été ouvert sur cet appareil.
// `onOpen(id)` (PC) : ouvre l'aperçu à droite ; `serre` : 4 colonnes au lieu de 8 quand l'aperçu rétrécit la page.
export default function VusRecemment({ items, onClear, onOpen, serre = false }) {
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
        className={`-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:overflow-visible lg:px-0 ${serre ? 'lg:grid-cols-4' : 'lg:grid-cols-8'}`}
      >
        {items.map((food) => (
          <li key={food.id} className="w-32 shrink-0 lg:w-auto">
            <Link
              to={`/aliments/${food.id}`}
              onClick={clicApercu(onOpen, food.id)}
              className="flex h-full flex-col gap-1.5 rounded-carte bg-surface px-3 py-2.5 text-encre"
            >
              <span className="line-clamp-2 min-h-[2.4em] text-ui leading-tight font-semibold [overflow-wrap:anywhere]">
                {food.name}
              </span>
              <span className="text-ui text-encre-2">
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
