import { Link } from 'react-router';
import { formatKcal, sourceLabel } from '../../utils/foods.js';

// Aliments corrigés : nom, source, calories d'origine puis corrigées, note. Un bouton ouvre la fenêtre de correction.
export default function ListeCorrections({ foods, onEdit }) {
  return (
    <ul>
      {foods.map((food) => (
        <li
          key={food.id}
          className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-trait py-3 last:border-b-0"
        >
          <span className="min-w-0 flex-1">
            <span className="block font-bold [overflow-wrap:anywhere]">{food.name}</span>
            <span className="block font-text text-ui text-encre-2">
              {sourceLabel(food.source)} · {formatKcal(food.original?.energyKcal)} →{' '}
              {formatKcal(food.energyKcal)}
              {food.original?.name && food.original.name !== food.name && (
                <> · d’origine « {food.original.name} »</>
              )}
            </span>
            {food.correctionNote && (
              <span className="block font-text text-ui">{food.correctionNote}</span>
            )}
          </span>
          <span className="flex items-center gap-5">
            <Link
              to={`/aliments/${food.id}`}
              className="relative zone-doigt inline-flex min-h-bouton items-center text-ui font-bold hover:underline"
            >
              Voir la fiche <span className="sr-only">de {food.name}</span>
            </Link>
            <button
              type="button"
              onClick={() => onEdit(food)}
              className="relative zone-doigt inline-flex min-h-bouton cursor-pointer items-center text-ui font-bold hover:underline"
            >
              Corriger <span className="sr-only">{food.name}</span>
            </button>
          </span>
        </li>
      ))}
    </ul>
  );
}
