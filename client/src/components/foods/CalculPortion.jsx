import Anneau from '../ui/Anneau.jsx';
import Puce from '../ui/Puce.jsx';
import { formatNombre, toFieldText } from '../../utils/foods.js';
import { mesuresMenageres } from '../../utils/mesures.js';
import LegendeMacros from './LegendeMacros.jsx';

// « Ta portion » : on tape ses grammes, ou on touche une mesure ménagère, et le résultat se calcule en direct
// (anneau et macros). L'état (les grammes tapés) est tenu par la page, avec le hook `usePortion`.
// `indice` : le petit texte d'aide à côté du titre (masqué dans l'aperçu, où la place manque).
export default function CalculPortion({ food, portion, tailleAnneau = 96, indice = true }) {
  const { text, setText, grams, values } = portion;
  const choix = [{ id: 'cent', libelle: '100 g', grammes: 100 }, ...mesuresMenageres(food)];
  const kcal = values.kcal === null ? null : Math.round(values.kcal);

  return (
    <div className="space-y-3 lg:space-y-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-ticket-titre-pc font-bold">Ta portion</h2>
        {indice && (
          <span className="hidden text-ui text-encre-2 lg:inline">
            tape les grammes ou choisis une mesure
          </span>
        )}
      </div>
      <div className="flex h-bouton w-28 items-center gap-1.5 rounded-coin border-2 border-encre bg-surface px-3 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-label="Poids de la portion, en grammes"
          inputMode="decimal"
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent font-heading text-[22px] font-bold text-encre outline-none"
        />
        <span aria-hidden="true" className="text-lecture font-medium text-encre-2">
          g
        </span>
      </div>
      <div role="group" aria-label="Mesures" className="flex flex-wrap gap-1.5">
        {choix.map((mesure) => (
          <Puce
            key={mesure.id}
            actif={grams === mesure.grammes}
            onClick={() => setText(toFieldText(mesure.grammes))}
          >
            {mesure.id === 'cent' ? mesure.libelle : `${mesure.libelle} · ${mesure.grammes} g`}
          </Puce>
        ))}
      </div>
      <div aria-live="polite" className="flex items-center gap-4 pt-1 lg:gap-6">
        <Anneau
          kcal={kcal}
          proteins={values.proteinsG}
          carbs={values.carbsG}
          fats={values.fatsG}
          taille={tailleAnneau}
          label={
            kcal === null
              ? 'Calories inconnues'
              : `${formatNombre(kcal, 0)} kcal pour ${formatNombre(grams, 1)} g`
          }
        />
        <div className="flex-1">
          <LegendeMacros values={values} />
        </div>
      </div>
    </div>
  );
}
