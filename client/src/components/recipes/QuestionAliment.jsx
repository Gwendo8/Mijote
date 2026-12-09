import { foodName, foodOrigine } from '../../utils/foods.js';
import { grammesDeLaLigne, kcalDeLaLigne, kcalTexte } from '../../utils/ingredients.js';
import Roue from '../ui/Roue.jsx';

const MAX = 4;

// « C'est lequel ? » sous la ligne en cours : les aliments déjà choisis pour ce mot d'abord, puis la recherche normale.
// Chaque proposition dit ses calories pour la quantité de la ligne quand on peut la calculer.
// `survol` : proposition en surbrillance (flèches du clavier sur PC, Entrée valide).
export default function QuestionAliment({
  ligne,
  question,
  survol,
  onChoose,
  onMore,
  onSkip,
  onLater,
}) {
  const foods = question.foods.slice(0, MAX);
  return (
    <div
      role="group"
      aria-label="C’est lequel ?"
      className="mt-1.5 mr-7 overflow-hidden rounded-[12px] border-[1.5px] border-trait bg-surface shadow-[0_8px_20px_-10px_rgb(28_34_48/0.3)]"
    >
      <p className="px-3 pt-2 pb-0.5 text-[13px] font-bold text-encre-2">
        C’est lequel ?
        <span className="sr-only"> Flèches haut et bas pour parcourir, Entrée pour valider.</span>
      </p>
      {question.offEnCours && (
        <p role="status" className="flex items-center gap-1.5 px-3 py-2 text-ui text-encre-2">
          <Roue />
          Je cherche aussi chez Open Food Facts…
        </p>
      )}
      {foods.length === 0 && !question.offEnCours && (
        <p className="px-3 py-2 text-ui text-encre-2">
          Aucun aliment trouvé pour « {question.word} ». Essaie « Plus de choix » ou crée l’aliment.
        </p>
      )}
      {/* Panne, surcharge ou limite atteinte : la recherche Open Food Facts n'a pas pu se faire */}
      {question.offEchec && (
        <p role="status" className="px-3 pb-2 text-mention text-encre-2">
          Open Food Facts n’a pas pu répondre pour le moment : réessaie dans un instant avec « Plus
          de choix ».
        </p>
      )}
      <ul>
        {foods.map((food, index) => {
          const grammes = grammesDeLaLigne(ligne, food);
          const kcal = kcalDeLaLigne(food, grammes);
          return (
            <li key={food.id}>
              <button
                type="button"
                onClick={() => onChoose(food)}
                aria-current={index === survol ? 'true' : undefined}
                className={`flex w-full cursor-pointer items-center gap-2.5 border-b-2 border-dotted border-encre/20 px-3 py-2 text-left last:border-b-0 ${
                  index === survol ? 'bg-fond outline-2 -outline-offset-2 outline-encre' : ''
                }`}
              >
                <span className="min-w-0 flex-1 text-[15px] leading-tight font-semibold">
                  <span className="[overflow-wrap:anywhere]">{foodName(food)}</span>
                  <span className="block text-mention font-normal text-encre-2">
                    {foodOrigine(food)}
                    {grammes ? ` · ≈ ${grammes} g` : ''}
                  </span>
                </span>
                <span className="text-right text-[13.5px] font-bold whitespace-nowrap">
                  {kcal !== null
                    ? kcalTexte(kcal)
                    : food.energyKcal === null
                      ? 'calories inconnues'
                      : `${Math.round(food.energyKcal)} kcal/100 g`}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 border-t-[1.5px] border-trait px-3 py-2.5 text-[13px]">
        {[
          ['Plus de choix', onMore],
          ['Ne pas compter', onSkip],
          ['Plus tard', onLater],
        ].map(([texte, action]) => (
          <button
            key={texte}
            type="button"
            onClick={action}
            className="cursor-pointer font-semibold underline decoration-tomate decoration-2 underline-offset-3"
          >
            {texte}
          </button>
        ))}
      </div>
    </div>
  );
}
