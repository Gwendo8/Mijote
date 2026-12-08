import { useId, useState } from 'react';
import { Check } from 'lucide-react';
import { formatNombre } from '../../utils/foods.js';

// Un ingrédient d'une fiche : case à cocher (on coche en cuisinant : texte barré, encre pâle), nom, pointillés, grammes.
// Pas de grammes et pas négligeable : « ? g » (l'ingrédient est à compléter).
// Assiette : liste de pesée (`grand`) : case à cocher, une ligne de détail sous le nom (« Ciqual, 105 kcal »)
// et les grammes en gros à droite, lisibles de loin devant la balance.
// `cochable={false}` : pas de case (ancien affichage) ; `valeur` remplace les grammes à droite.
export default function LigneIngredient({
  label,
  grams,
  negligible,
  cochable = true,
  detail = null,
  valeur: valeurImposee = null,
  grand = false,
}) {
  const id = useId();
  const [checked, setChecked] = useState(false);
  const valeur =
    valeurImposee ?? (grams !== null ? `${formatNombre(grams)} g` : negligible ? '0' : '? g');

  // Liste de pesée : le nom peut passer sur deux lignes, les pointillés restent à la hauteur de la première
  const pointilles = (
    <span
      aria-hidden="true"
      className={`min-w-4 flex-1 border-t-2 border-dotted border-encre/25 ${
        grand ? 'mt-4 self-start' : 'translate-y-[-3px] self-end'
      }`}
    />
  );

  if (!cochable) {
    return (
      <li className="py-1">
        <div className="flex items-baseline gap-2">
          <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
          {pointilles}
          <span className="shrink-0 font-extrabold">{valeur}</span>
        </div>
        {detail && <p className="text-mention text-encre-2">{detail}</p>}
      </li>
    );
  }

  const tailleValeur = grand ? 'text-[20px]' : '';

  return (
    <li className={`flex items-baseline gap-2 ${grand ? 'py-1.5' : 'py-1'}`}>
      <span className="relative flex size-4 shrink-0 translate-y-0.5 items-center justify-center">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => setChecked(event.target.checked)}
          className="peer absolute inset-0 m-0 size-4 cursor-pointer appearance-none rounded-[2px] border-[1.5px] border-trait bg-surface checked:bg-encre"
        />
        <Check
          size={12}
          strokeWidth={3}
          aria-hidden="true"
          className="pointer-events-none relative text-surface opacity-0 peer-checked:opacity-100"
        />
      </span>
      <div className="min-w-0">
        <label
          htmlFor={id}
          className={`block cursor-pointer [overflow-wrap:anywhere] ${checked ? 'text-encre-2 line-through' : ''}`}
        >
          {label}
        </label>
        {detail && <p className="text-mention text-encre-2">{detail}</p>}
      </div>
      {pointilles}
      <span
        className={`shrink-0 font-extrabold ${tailleValeur} ${checked ? 'text-encre-2 line-through' : ''}`}
      >
        {valeur}
      </span>
    </li>
  );
}
