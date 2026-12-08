import { Link } from 'react-router';
import { clicApercu, formatNombre } from '../../utils/foods.js';

// Une ligne de petite liste (« Mes aliments », « Souvent dans tes recettes ») : nom, pointillés, calories.
// `detail` : mot discret après le nom (« 5 recettes »). `onOpen(id)` (PC) : ouvre l'aperçu au lieu de la fiche.
// `choisie` : la ligne de l'aperçu, marquée d'un liseré rouge.
export default function LigneCompacte({ food, detail, onOpen, choisie = false }) {
  return (
    <li
      aria-current={choisie ? 'true' : undefined}
      className={`-ml-2 border-l-4 pl-2 ${choisie ? 'border-l-tomate bg-fond' : 'border-l-transparent'}`}
    >
      <Link
        to={`/aliments/${food.id}`}
        onClick={clicApercu(onOpen, food.id)}
        className="flex items-baseline gap-2.5 py-1.5 text-lecture"
      >
        <span className="min-w-0 truncate font-semibold">
          {food.name}
          {detail && <small className="ml-1 text-mention font-normal text-encre-2">{detail}</small>}
        </span>
        <span
          aria-hidden="true"
          className="min-w-4 flex-1 translate-y-[-3px] self-end border-t-2 border-dotted border-encre/25"
        />
        <span className="shrink-0 font-bold">
          {formatNombre(food.energyKcal, 0)}{' '}
          <small className="text-mention font-medium text-encre-2">kcal</small>
        </span>
      </Link>
    </li>
  );
}
