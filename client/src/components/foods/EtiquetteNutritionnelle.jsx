import { formatGrammes, formatKcal, formatNombre, sourceLabel } from '../../utils/foods.js';
import { mesuresMenageres } from '../../utils/mesures.js';

const arrondi = (value) => (value === null ? null : Math.round(value * 10) / 10);

const th =
  'border-b-2 border-solid border-encre py-1.5 pl-2 text-mention font-bold whitespace-nowrap text-encre-2';
const td = 'border-b border-solid border-trait py-1.5 pl-2 whitespace-nowrap';
const moi = 'bg-tomate-clair pr-1.5 font-bold';

// Étiquette comme sur un emballage : « pour 100 g » et « pour ta portion » côte à côte,
// la colonne de la portion en couleur (absente à 100 g, elle doublerait la première).
export default function EtiquetteNutritionnelle({ food, portion }) {
  const { grams, values } = portion;
  const titrePortion = grams === null ? 'Ta portion' : `Pour ${formatNombre(grams, 1)} g`;
  const avecMesures = mesuresMenageres(food).length > 0;
  // À 100 g, la colonne de la portion répéterait la première : on ne la montre pas
  const avecPortion = grams !== 100;
  const nutriments = [
    ['Protéines', 'bg-prot', food.proteinsG, values.proteinsG],
    ['Glucides', 'bg-gluc', food.carbsG, values.carbsG],
    ['Lipides', 'bg-lip', food.fatsG, values.fatsG],
  ];

  return (
    <section
      aria-labelledby="etiquette"
      className="rounded-panneau bg-surface px-4 pt-3.5 pb-3 text-encre lg:px-5.5 lg:pt-4.5 lg:pb-3.5"
    >
      <h2
        id="etiquette"
        className="border-b-[6px] border-solid border-encre pb-1.5 text-[20px] font-extrabold tracking-tight"
      >
        Valeurs nutritionnelles
      </h2>
      <table className="w-full text-lecture">
        <thead>
          <tr>
            <th scope="col" className={`${th} pl-0 text-left`}>
              <span className="sr-only">Nutriment</span>
            </th>
            <th scope="col" className={`${th} text-right`}>
              Pour 100 g
            </th>
            {avecPortion && (
              <th scope="col" className={`${th} ${moi} rounded-t-md text-right text-tomate-fonce`}>
                {titrePortion}
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th
              scope="row"
              className={`${td} border-b-4 border-encre pl-0 text-left font-semibold`}
            >
              Énergie
            </th>
            <td className={`${td} border-b-4 border-encre text-right text-[17px] font-extrabold`}>
              {formatKcal(food.energyKcal)}
            </td>
            {avecPortion && (
              <td
                className={`${td} ${moi} border-b-4 border-encre text-right text-[17px] font-extrabold`}
              >
                {formatKcal(values.kcal === null ? null : Math.round(values.kcal))}
              </td>
            )}
          </tr>
          {nutriments.map(([nom, couleur, pour100, pourPortion]) => (
            <tr key={nom}>
              <th scope="row" className={`${td} pl-0 text-left font-semibold`}>
                <i
                  aria-hidden="true"
                  className={`mr-1.5 inline-block size-2.5 rounded-[3px] ${couleur}`}
                />
                {nom}
              </th>
              <td className={`${td} text-right`}>{formatGrammes(pour100)}</td>
              {avecPortion && (
                <td className={`${td} ${moi} text-right`}>{formatGrammes(arrondi(pourPortion))}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-mention text-encre-2">
        Données : {sourceLabel(food.source)}
        {food.source === 'ciqual' ? ' (ANSES)' : ''}.
        {avecMesures && ' Mesures : USDA FoodData Central.'}
      </p>
    </section>
  );
}
