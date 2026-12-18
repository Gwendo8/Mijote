import { useEffect } from 'react';
import { X } from 'lucide-react';
import { Link } from 'react-router';
import { useRecipe } from '../../hooks/recipes/useRecipe.js';
import { formatNombre } from '../../utils/foods.js';
import { basePath, formatPieces, introuvable, nutritionView } from '../../utils/recipes.js';
import Anneau from '../ui/Anneau.jsx';
import Bouton from '../ui/Bouton.jsx';
import Chargement from '../ui/Chargement.jsx';
import MessageErreur from '../ui/MessageErreur.jsx';
import LigneIngredient from './LigneIngredient.jsx';

// PC : l'aperçu d'une recette (ou d'une assiette), ouvert à droite de la liste quand on clique sur une carte.
// Photo, titre, calories et protéines par part, parts, ingrédients, et un lien vers la fiche complète (étapes).
// Il se ferme avec la croix ou la touche Échap. Il occupe le vide laissé à droite du contenu (Layout) :
// la page se rétrécit seulement si ce vide est trop petit (RecettesPage).
export const LARGEUR_APERCU = 430;

export default function ApercuRecette({ id, kind, onClose, flottant = false }) {
  const charge = useRecipe(id);
  const mauvaisType = charge.recipe && charge.recipe.kind !== kind;
  const recipe = mauvaisType ? null : charge.recipe;
  const error = mauvaisType ? introuvable(kind) : charge.error;

  useEffect(() => {
    if (!onClose) return undefined;
    const onKey = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <>
      {/* Par-dessus la liste (écran de moins de 1 440 px) : un voile qu'on touche pour fermer */}
      {flottant && onClose && (
        <button
          type="button"
          aria-hidden="true"
          tabIndex={-1}
          onClick={onClose}
          className="fixed inset-0 z-20 cursor-default bg-encre/25"
        />
      )}
      <aside
        aria-label={kind === 'idea' ? 'Aperçu de l’assiette' : 'Aperçu de la recette'}
        style={{ width: LARGEUR_APERCU }}
        className={`fixed inset-y-0 right-0 z-30 flex flex-col overflow-y-auto border-l border-trait bg-surface px-6 py-5 text-encre ${
          flottant ? 'shadow-[-12px_0_32px_-12px_rgb(28_34_48/0.35)]' : ''
        }`}
      >
        <div className="mb-3 flex items-center justify-between">
          <p className="text-ui font-semibold text-encre-2">Aperçu</p>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer l’aperçu"
              className="relative zone-doigt -mr-2 flex size-bouton cursor-pointer items-center justify-center rounded-coin text-encre-2 hover:bg-fond"
            >
              <X size={20} strokeWidth={1.8} aria-hidden="true" />
            </button>
          )}
        </div>
        {charge.loading && <Chargement label="Chargement…" />}
        <MessageErreur>{error}</MessageErreur>
        {recipe && <Contenu recipe={recipe} />}
      </aside>
    </>
  );
}

function Contenu({ recipe }) {
  const idee = recipe.kind === 'idea';
  const vue = nutritionView(recipe.nutrition);
  const kcal = vue.kcal ?? vue.partialKcal;

  return (
    <div className="flex flex-1 flex-col gap-4">
      {recipe.photoUrl ? (
        <img
          src={recipe.photoUrl}
          alt={`Photo de ${recipe.title}`}
          className="h-48 w-full rounded-carte object-cover"
        />
      ) : (
        <div className="flex justify-center">
          <Anneau taille={120} kcal={vue.kcal} partages={vue.partages} />
        </div>
      )}
      <h2 className="text-[24px] leading-tight font-extrabold tracking-tight [overflow-wrap:anywhere]">
        {recipe.title}
      </h2>
      <div className="grid grid-cols-3 gap-2.5">
        <Chiffre
          valeur={kcal === null ? '?' : formatNombre(kcal, 0)}
          libelle={vue.kcal === null && kcal !== null ? 'kcal / part (partiel)' : 'kcal / part'}
        />
        <Chiffre
          valeur={vue.proteins === null ? '?' : `${formatNombre(vue.proteins, 0)} g`}
          libelle="protéines / part"
          prot
        />
        <Chiffre valeur={recipe.servings} libelle={recipe.servings > 1 ? 'parts' : 'part'} />
      </div>
      {formatPieces(recipe) && <p className="-mt-2 text-ui text-encre-2">{formatPieces(recipe)}</p>}
      <div>
        <h3 className="mb-1 text-ui font-bold text-encre-2">
          {idee ? 'Dans l’assiette' : 'Ingrédients'}
        </h3>
        {recipe.ingredients.length === 0 ? (
          <p className="text-ui text-encre-2">Aucun ingrédient.</p>
        ) : (
          <ul className="text-ui">
            {recipe.ingredients.map((ingredient) => (
              <LigneIngredient
                key={ingredient.id}
                label={ingredient.label}
                grams={ingredient.grams}
                negligible={ingredient.isNegligible}
                cochable={false}
              />
            ))}
          </ul>
        )}
      </div>
      <Bouton as={Link} to={`${basePath(recipe.kind)}/${recipe.id}`} className="mt-auto w-full">
        {idee ? 'Voir l’assiette complète' : 'Voir la recette complète'}
      </Bouton>
    </div>
  );
}

function Chiffre({ valeur, libelle, prot = false }) {
  return (
    <div className="rounded-coin bg-fond px-3 py-2.5">
      <p
        className={`text-[22px] leading-none font-extrabold tracking-tight ${prot ? 'text-prot-texte' : ''}`}
      >
        {valeur}
      </p>
      <p className="mt-1 text-mention text-encre-2">{libelle}</p>
    </div>
  );
}
