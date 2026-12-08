import { Link } from 'react-router';
import TexteTronque from '../ui/TexteTronque.jsx';
import { formatGrammes, formatNombre, foodOrigine } from '../../utils/foods.js';
import BarreRepartition from './BarreRepartition.jsx';

const kcalNombre = (value) => formatNombre(value, 0);
const macrosTexte = (food) =>
  `${formatNombre(food.proteinsG)} prot. · ${formatNombre(food.carbsG)} gluc. · ${formatNombre(food.fatsG)} lip.`;

// Une ligne de liste serrée (téléphone, et « Mes aliments » sur PC) : le nom, d'où il vient, la barre de
// répartition des calories avec les grammes écrits à côté, et les calories pour 100 g en gros à droite.
export function LigneAliment({ food, origine = true, largeurBarre = 64 }) {
  return (
    <li className="border-b border-solid border-trait last:border-0">
      <Link to={`/aliments/${food.id}`} className="flex items-start gap-3 py-2.5">
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] leading-tight font-semibold [overflow-wrap:anywhere]">
            {food.name}
          </span>
          {origine && (
            <span className="mt-px block truncate text-mention text-encre-2">
              {foodOrigine(food)}
            </span>
          )}
          <span className="mt-1.5 flex items-center gap-2 text-mention whitespace-nowrap text-encre-2">
            <BarreRepartition food={food} largeur={largeurBarre} />
            {macrosTexte(food)}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-[18px] leading-[1.1] font-extrabold tracking-tight">
            {kcalNombre(food.energyKcal)}
          </span>
          <span className="block text-mention text-encre-2">kcal</span>
        </span>
      </Link>
    </li>
  );
}

// Résultats sur téléphone : une carte « Pour 100 g … kcal » avec une ligne serrée par aliment.
export function ListeAlimentsTicket({ foods }) {
  return (
    <div className="rounded-panneau bg-surface px-3.5 py-2.5 text-encre">
      <div className="flex justify-between border-b-[1.5px] border-solid border-trait pb-1 text-mention font-bold text-encre-2">
        <span>Pour 100 g</span>
        <span>kcal</span>
      </div>
      <ul>
        {foods.map((food) => (
          <LigneAliment key={food.id} food={food} />
        ))}
      </ul>
    </div>
  );
}

const th = 'pt-3 pb-2.5 text-mention font-bold text-encre-2 whitespace-nowrap';
const td = 'py-2 whitespace-nowrap border-b border-solid border-trait group-last:border-0';
const colNombre = 'w-28 pl-4 text-right';

// Résultats sur PC : un tableau (aliment avec sa source, kcal, protéines, glucides, lipides)
// et la barre de répartition des calories, qui permet de comparer d'un coup d'œil.
export function TableauAliments({ foods }) {
  return (
    <div className="rounded-panneau bg-surface px-5.5 pt-1 pb-1.5 text-encre">
      <table className="w-full text-lecture">
        <caption className="sr-only">Aliments trouvés, valeurs pour 100 g</caption>
        <thead>
          <tr className="border-b-[1.5px] border-solid border-trait">
            <th scope="col" className={`${th} text-left`}>
              Aliment
            </th>
            <th scope="col" className={`${th} ${colNombre}`}>
              kcal
            </th>
            <th scope="col" className={`${th} ${colNombre}`}>
              Protéines
            </th>
            <th scope="col" className={`${th} ${colNombre}`}>
              Glucides
            </th>
            <th scope="col" className={`${th} ${colNombre}`}>
              Lipides
            </th>
            <th scope="col" className={`${th} w-52 pl-7 text-left`}>
              Répartition des calories
            </th>
          </tr>
        </thead>
        <tbody>
          {foods.map((food) => (
            <tr key={food.id} className="group">
              <td className={`${td} max-w-0 text-left`}>
                <Link
                  to={`/aliments/${food.id}`}
                  className="block underline-offset-2 hover:underline"
                >
                  {/* Nom long : une ligne avec « … », nom complet dans une bulle au survol */}
                  <TexteTronque className="font-semibold">{food.name}</TexteTronque>
                </Link>
                <span className="block truncate text-ui text-encre-2">{foodOrigine(food)}</span>
              </td>
              <td className={`${td} ${colNombre} text-[17px] font-extrabold`}>
                {kcalNombre(food.energyKcal)}
              </td>
              <td className={`${td} ${colNombre}`}>{formatGrammes(food.proteinsG)}</td>
              <td className={`${td} ${colNombre}`}>{formatGrammes(food.carbsG)}</td>
              <td className={`${td} ${colNombre}`}>{formatGrammes(food.fatsG)}</td>
              <td className={`${td} w-52 pl-7`}>
                <BarreRepartition food={food} largeur={150} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
