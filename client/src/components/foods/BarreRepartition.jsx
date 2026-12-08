import { macroShares } from '../../utils/macros.js';

// Petite barre qui montre d'où viennent les calories : bleu protéines, jaune glucides, rose lipides
// (part de chaque macro dans les calories, comme l'anneau). Décorative : les grammes sont écrits à côté.
// Valeurs inconnues : une barre grise.
export default function BarreRepartition({ food, largeur = 64 }) {
  const shares = macroShares({
    proteins: food.proteinsG,
    carbs: food.carbsG,
    fats: food.fatsG,
  });
  return (
    <span
      aria-hidden="true"
      className="flex h-1.5 shrink-0 gap-0.5 overflow-hidden rounded-[3px] bg-tirets"
      style={{ width: largeur }}
    >
      {shares && (
        <>
          <i className="block h-full bg-prot" style={{ width: `${shares.proteins}%` }} />
          <i className="block h-full bg-gluc" style={{ width: `${shares.carbs}%` }} />
          <i className="block h-full bg-lip" style={{ width: `${shares.fats}%` }} />
        </>
      )}
    </span>
  );
}
