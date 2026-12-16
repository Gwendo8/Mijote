import { useEffect, useRef } from 'react';
import { Check, ChevronRight, CircleAlert, X } from 'lucide-react';
import { foodName } from '../../utils/foods.js';
import { kcalDeLaLigne, kcalTexte, poidsAffiche } from '../../utils/ingredients.js';
import QuestionAliment from './QuestionAliment.jsx';
import Roue from '../ui/Roue.jsx';

const BASE =
  'mt-1 flex w-full cursor-pointer items-center gap-1.5 rounded-[8px] px-0.5 py-1 text-left text-[12.5px] leading-snug lg:text-[14px]';

// Une ligne d'ingrédient : UNE zone de texte, quantité comprise (« 400 g de pois chiches »), et dessous l'aliment
// utilisé, écrit en petit avec ses calories : on le touche pour le changer.
// Sous la ligne, selon le cas : « Je cherche… », l'aliment choisi et sa coche, « à préciser » (rien de choisi),
// « pas compté » (sel, poivre, eau, ou « Ne pas compter »), « poids à préciser » (aliment choisi mais poids inconnu),
// « calories inconnues » (aliment sans calories, comme « Tomate, séchée » dans Ciqual : la feuille propose de les compléter).
export default function LigneIngredientSaisie({
  row,
  numero,
  info,
  ouverte,
  survol,
  erreur,
  prendreLeFocus,
  onLabel,
  onRemove,
  onFocus,
  onKey,
  onOpenSheet,
  onReopen,
  onChoose,
  onSkip,
  onLater,
}) {
  const ref = useRef(null);
  useEffect(() => {
    if (prendreLeFocus) ref.current?.focus();
  }, [prendreLeFocus]);

  const texte = row.label.trim();
  const kcal = kcalDeLaLigne(row.food, row.gramsText);
  const poids = poidsAffiche(texte, row.gramsText);
  const question = info?.question ?? null;
  const fin = (
    <>
      <ChevronRight
        size={14}
        strokeWidth={2.3}
        aria-hidden="true"
        className="shrink-0 text-encre-2 lg:hidden"
      />
      <span
        aria-hidden="true"
        className="hidden shrink-0 text-[13px] font-semibold underline decoration-tomate decoration-2 underline-offset-3 lg:inline"
      >
        {row.food || row.isNegligible ? 'Changer' : 'Choisir'}
      </span>
    </>
  );

  let dessous = null;
  if (texte) {
    if (row.isNegligible) {
      dessous = (
        <button type="button" onClick={onOpenSheet} className={BASE}>
          <span className="min-w-0 flex-1 text-encre-2">Pas compté (sel, poivre, eau)</span>
          <span className="font-bold whitespace-nowrap text-encre-2">0 kcal</span>
          {fin}
        </button>
      );
    } else if (row.food) {
      dessous = (
        <button type="button" onClick={onOpenSheet} className={BASE}>
          <Check size={14} strokeWidth={2.5} aria-hidden="true" className="shrink-0 text-tomate" />
          <span className="min-w-0 flex-1 text-encre-2">
            <b className="font-semibold text-encre">{foodName(row.food)}</b>
            {poids && ` · ${poids}`}
          </span>
          {row.food.energyKcal === null ? (
            <span className="font-semibold whitespace-nowrap text-erreur">calories inconnues</span>
          ) : kcal === null ? (
            <span className="font-semibold whitespace-nowrap text-erreur">poids à préciser</span>
          ) : (
            <span className="font-bold whitespace-nowrap">{kcalTexte(kcal)}</span>
          )}
          {fin}
        </button>
      );
    } else if (info?.searching) {
      dessous = (
        <p
          role="status"
          className="mt-1 flex items-center gap-1.5 px-0.5 py-1 text-[12.5px] text-encre-2 lg:text-[14px]"
        >
          <Roue />
          Je cherche l’aliment…
        </p>
      );
    } else {
      dessous = (
        <button type="button" onClick={question ? onReopen : onOpenSheet} className={BASE}>
          <span className="inline-flex h-6 shrink-0 items-center rounded-[6px] border-[1.5px] border-dashed border-erreur px-2 text-[12.5px] font-semibold whitespace-nowrap text-erreur">
            à préciser
          </span>
          <span className="min-w-0 flex-1 text-encre-2">
            {!question ? (
              'touche pour choisir'
            ) : question.foods.length === 0 ? (
              question.offEnCours ? (
                <span className="inline-flex items-center gap-1.5">
                  <Roue />
                  je cherche chez Open Food Facts…
                </span>
              ) : (
                'aucun aliment trouvé'
              )
            ) : (
              'choisis l’aliment dans la liste'
            )}
          </span>
          {fin}
        </button>
      );
    }
  }

  return (
    <li className="border-b-2 border-dotted border-encre/20 py-2 last:border-b-0">
      <div className="flex items-center gap-1.5">
        <input
          ref={ref}
          aria-label={`Ingrédient ${numero}`}
          aria-invalid={erreur ? true : undefined}
          value={row.label}
          onChange={(event) => onLabel(event.target.value)}
          onFocus={onFocus}
          onKeyDown={(event) => {
            // Entrée ne doit jamais envoyer la recette : elle valide la proposition ou ajoute une ligne
            if (onKey(event) || event.key === 'Enter') event.preventDefault();
          }}
          autoComplete="off"
          placeholder="Ex. 400 g de pois chiches"
          className={`min-h-bouton min-w-0 flex-1 rounded-coin border-[1.5px] px-2.5 font-heading text-[15.5px] text-encre focus:border-2 focus:border-focus focus:bg-surface lg:text-[16px] ${
            erreur ? 'border-erreur bg-erreur-fond' : 'border-trait bg-fond'
          }`}
        />
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Retirer l’ingrédient ${numero}`}
          className="relative zone-doigt-petit flex size-bouton-petit shrink-0 cursor-pointer items-center justify-center text-encre-2"
        >
          <X size={16} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      {erreur && (
        <p className="mt-1 flex items-start gap-1.5 font-text text-ui text-erreur">
          <CircleAlert size={14} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" />
          {erreur}
        </p>
      )}
      {dessous}
      {ouverte && question && (
        <QuestionAliment
          ligne={texte}
          question={question}
          survol={survol}
          onChoose={onChoose}
          onMore={onOpenSheet}
          onSkip={onSkip}
          onLater={onLater}
        />
      )}
    </li>
  );
}
