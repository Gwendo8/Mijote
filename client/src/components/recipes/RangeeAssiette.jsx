import { Users } from 'lucide-react';
import { Link } from 'react-router';
import { useIsDesktop } from '../../hooks/layout/useIsDesktop.js';
import Anneau from '../ui/Anneau.jsx';
import { bordure, racineProps } from '../../utils/selection.js';
import CaseSelection from './CaseSelection.jsx';
import { macroShares, proteinOnlyShares } from '../../utils/macros.js';
import { formatNombre } from '../../utils/foods.js';
import { displayNameFor } from '../../utils/names.js';
import { formatParts } from '../../utils/recipes.js';

// Au-delà, les aliments suivants se résument en « +2 » (la fiche donne tout le détail).
const MAX_ALIMENTS = 8;

// Une assiette dans la liste : une rangée (et non une carte ronde, réservée aux recettes) avec l'anneau des calories,
// le nom, les aliments en étiquettes avec leurs grammes, puis calories, protéines et parts.
// `recipe.ingredients` : [{ label, grams }] renvoyés par la liste de l'API ; sans eux (ancienne API), pas d'étiquettes.
// `userId` sert à écrire « de Léa » sous les assiettes des autres.
// `talon` : { libelle: 'Mer. midi', papier: 'menthe' }, posé à côté du titre si l'assiette est au planning.
// `onOpen(id)` (PC) : un clic ouvre l'aperçu à droite au lieu de la fiche ; Ctrl ou Cmd + clic ouvre toujours la fiche.
// `choisie` : la rangée de l'aperçu ouvert, entourée de rouge.
// `selection` : mode « Sélectionner », voir CarteRecette.
export default function RangeeAssiette({
  recipe,
  userId,
  talon,
  onOpen,
  choisie = false,
  selection,
}) {
  const isDesktop = useIsDesktop();
  const auteur = recipe.isMine ? null : displayNameFor(recipe.owner, userId);
  const nutrition = recipe.nutrition;
  const kcal = nutrition?.caloriesPerServing ?? null;
  const proteins = nutrition?.proteinsPerServing ?? null;
  const partages = macroShares(nutrition?.perServing ?? {}) ?? proteinOnlyShares(kcal, proteins);
  const aliments = recipe.ingredients ?? [];
  const visibles = aliments.slice(0, MAX_ALIMENTS);
  const reste = aliments.length - visibles.length;
  const Racine = selection ? 'div' : Link;

  const etiquetteTalon = talon && (
    <span
      style={{ background: `var(--${talon.papier})` }}
      className="talon-dente inline-block -rotate-3 rounded-[3px] px-2 pt-0.5 pb-1 text-[11.5px] font-semibold text-encre"
    >
      {talon.libelle}
    </span>
  );

  return (
    <li className="border-t border-trait first:border-t-0">
      <Racine
        {...racineProps(recipe, { onOpen, choisie, selection })}
        className={`-mx-2 flex items-start gap-2.5 rounded-xl border-2 px-2 py-3.5 hover:bg-fond lg:items-center lg:gap-4 ${bordure(choisie, selection)}`}
      >
        {selection?.possible && (
          <CaseSelection recipe={recipe} selection={selection} className="self-center" />
        )}
        <Anneau kcal={kcal} partages={partages} taille={isDesktop ? 76 : 48} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h2 className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] leading-tight font-bold lg:text-[17px]">
            <span className="min-w-0 [overflow-wrap:anywhere]">{recipe.title}</span>
            {etiquetteTalon}
          </h2>
          {visibles.length > 0 && (
            <ul className="flex flex-wrap gap-1 lg:gap-1.5" aria-label="Aliments">
              {visibles.map((aliment, index) => (
                <li
                  key={index}
                  // Nom Ciqual trop long : coupé par « … », les grammes restent visibles
                  className="flex max-w-full min-w-0 gap-1 rounded-md bg-fond px-1.5 py-0.5 text-[12.5px] whitespace-nowrap text-encre-2 lg:px-2 lg:text-[14px]"
                >
                  <span className="min-w-0 truncate">{aliment.label}</span>
                  {aliment.grams !== null && aliment.grams !== undefined && (
                    <b className="shrink-0 font-semibold text-encre">
                      {formatNombre(aliment.grams)} g
                    </b>
                  )}
                </li>
              ))}
              {reste > 0 && (
                <li className="rounded-md bg-fond px-1.5 py-0.5 text-[12.5px] font-semibold whitespace-nowrap text-encre-2 lg:px-2 lg:text-[14px]">
                  +{reste}
                </li>
              )}
            </ul>
          )}
          {!isDesktop && (
            <p className="flex flex-wrap gap-x-2 text-[12.5px] text-encre-2">
              {proteins !== null && (
                <span className="font-semibold text-prot-texte">
                  {Math.round(proteins)} g prot. par part
                </span>
              )}
              {auteur && <span>de {auteur}</span>}
            </p>
          )}
        </div>
        {isDesktop && (
          <div className="flex shrink-0 flex-col items-end gap-1 text-right">
            {kcal === null ? (
              <p className="rounded-lg border-[1.5px] border-dashed border-tirets px-2 py-0.5 text-[13px] text-encre-2">
                kcal à compléter
              </p>
            ) : (
              <p className="text-[22px] leading-none font-extrabold tracking-tight">
                {Math.round(kcal)}{' '}
                <small className="text-[12px] font-medium tracking-normal text-encre-2">
                  kcal/part
                </small>
              </p>
            )}
            {proteins !== null && (
              <p className="text-[13px] font-semibold text-prot-texte">
                {Math.round(proteins)} g prot.
              </p>
            )}
            <p className="inline-flex items-center gap-1 text-[12.5px] text-encre-2">
              <Users size={14} strokeWidth={1.9} aria-hidden="true" />
              {formatParts(recipe.servings)}
            </p>
            {auteur && <p className="text-[12.5px] text-encre-2">de {auteur}</p>}
          </div>
        )}
      </Racine>
    </li>
  );
}
