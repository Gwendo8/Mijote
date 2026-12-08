import { mesuresMenageres } from '../../utils/mesures.js';

// Liste des mesures ménagères connues pour l'aliment (fiche PC) : « 1 c. à soupe ... 15 g ».
// Rien du tout si le serveur n'a aucune valeur de référence : on n'invente pas de mesure.
export default function MesuresMenageres({ food }) {
  const mesures = mesuresMenageres(food);
  if (mesures.length === 0) return null;
  return (
    <div className="border-t border-solid border-trait pt-3.5">
      <h2 className="mb-2 text-ticket-titre-pc font-bold">Mesures ménagères</h2>
      <ul className="flex flex-col gap-1 text-ui">
        {mesures.map((mesure) => (
          <li key={mesure.id} className="flex items-baseline gap-2">
            <b className="font-bold whitespace-nowrap">
              {mesure.libelle}
              {mesure.detail && ` (${mesure.detail})`}
            </b>
            <span
              aria-hidden="true"
              className="min-w-4 flex-1 border-t-2 border-dotted border-encre/25"
            />
            <span>{mesure.grammes} g</span>
          </li>
        ))}
      </ul>
      {food.measures?.source && (
        <p className="mt-1.5 text-mention text-encre-2">{food.measures.source}</p>
      )}
    </div>
  );
}
