import Champ from '../ui/Champ.jsx';
import { formatNombre } from '../../utils/foods.js';
import { personnesValides } from '../../utils/recipes.js';

// Le site compte à la pièce (« 12 pancakes ») sans dire pour combien de personnes : on le demande, sans deviner
// (choix de l'utilisatrice, 2026-12-18 : question dans l'aperçu de l'import). `pieces` : { count, name }.
export default function QuestionPersonnes({ pieces, valeur, onChange, error }) {
  const personnes = personnesValides(valeur);
  return (
    <div className="mb-3 rounded-coin border-[1.5px] border-trait bg-fond p-3">
      <Champ
        label={`Le site dit ${pieces.count} ${pieces.name}. Ça fait combien de personnes ?`}
        name="personnes"
        inputMode="numeric"
        autoComplete="off"
        placeholder="4"
        value={valeur}
        onChange={(event) => onChange(event.target.value)}
        error={error}
        help={
          personnes
            ? `1 part = ${formatNombre(pieces.count / personnes)} ${pieces.name}`
            : 'Mijote en fera le nombre de parts.'
        }
      />
    </div>
  );
}
