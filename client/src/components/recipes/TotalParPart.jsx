import { TicketLigne, TicketTotal } from '../ui/Ticket.jsx';
import { formatNombre } from '../../utils/foods.js';

// Le bas du ticket : « PAR PART » avec le total souligné deux fois, puis « dont protéines ».
// `pieces` : « 1 part = 3 pancakes », sous le total, pour une recette comptée à la pièce.
// Calories inconnues : « ? kcal ». Calcul partiel : le nombre connu et une phrase qui dit quoi faire.
export default function TotalParPart({
  kcal,
  partialKcal = null,
  proteins,
  libelle = 'Par part',
  pieces = null,
  children,
}) {
  const valeur = kcal ?? partialKcal;
  return (
    <div>
      <TicketTotal
        libelle={libelle}
        valeur={valeur === null ? '? kcal' : `${formatNombre(valeur, 0)} kcal`}
      />
      {pieces && <p className="font-text text-ui text-encre-2">{pieces}</p>}
      <TicketLigne
        nom="dont protéines"
        valeur={proteins === null ? '? g' : `${formatNombre(proteins, 0)} g`}
      />
      {children}
    </div>
  );
}
