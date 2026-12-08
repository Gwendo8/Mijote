import { useEffect } from 'react';
import { X } from 'lucide-react';
import { Link } from 'react-router';
import { useFoodRecipes } from '../../hooks/foods/useCarnetAliments.js';
import { useFood } from '../../hooks/foods/useFood.js';
import { usePortion } from '../../hooks/foods/usePortion.js';
import { foodOrigine } from '../../utils/foods.js';
import Bouton from '../ui/Bouton.jsx';
import Chargement from '../ui/Chargement.jsx';
import MessageErreur from '../ui/MessageErreur.jsx';
import CalculPortion from './CalculPortion.jsx';
import DansMesRecettes from './DansMesRecettes.jsx';
import EtiquetteNutritionnelle from './EtiquetteNutritionnelle.jsx';

// PC : l'aperçu d'un aliment, à droite de la liste (même principe et même cadre que l'aperçu d'une recette).
// Nom et origine, « Ta portion » (grammes, mesures, anneau), étiquette nutritionnelle, mes recettes qui l'utilisent,
// et un lien vers la fiche complète. `onClose` absent : aperçu par défaut (premier résultat), sans croix ni Échap.
// `onVu(food)` : appelé quand l'aliment est affiché, pour l'ajouter aux « Vus récemment » (choix réel seulement).
export const LARGEUR_APERCU_ALIMENT = 430;

export default function ApercuAliment({ id, onClose, flottant = false, onVu }) {
  const { food, loading, error } = useFood(id);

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
        aria-label="Aperçu de l’aliment"
        style={{ width: LARGEUR_APERCU_ALIMENT }}
        className={`fixed inset-y-0 right-0 z-30 flex flex-col overflow-y-auto border-l border-trait bg-surface px-6 py-5 text-encre ${
          flottant ? 'shadow-[-12px_0_32px_-12px_rgb(28_34_48/0.35)]' : ''
        }`}
      >
        <div className="mb-3 flex min-h-10 items-center justify-between">
          <p className="text-ui font-semibold text-encre-2">Aperçu</p>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer l’aperçu"
              className="-mr-2 flex size-10 cursor-pointer items-center justify-center rounded-coin text-encre-2 hover:bg-fond"
            >
              <X size={20} strokeWidth={1.8} aria-hidden="true" />
            </button>
          )}
        </div>
        {loading && <Chargement label="Chargement…" />}
        <MessageErreur>{error}</MessageErreur>
        {food && <Contenu key={food.id} food={food} onVu={onVu} />}
      </aside>
    </>
  );
}

function Contenu({ food, onVu }) {
  const portion = usePortion(food);
  const recettes = useFoodRecipes(food.id);

  useEffect(() => {
    onVu?.(food);
  }, [onVu, food]);

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <h2 className="text-[24px] leading-tight font-extrabold tracking-tight [overflow-wrap:anywhere]">
          {food.name}
        </h2>
        <p className="mt-0.5 text-ui text-encre-2">{foodOrigine(food)}</p>
      </div>
      <div className="rounded-panneau bg-fond px-4 py-4">
        <CalculPortion food={food} portion={portion} tailleAnneau={96} indice={false} />
      </div>
      <EtiquetteNutritionnelle food={food} portion={portion} />
      {(recettes.loading || recettes.error || recettes.items.length > 0) && (
        <DansMesRecettes {...recettes} />
      )}
      <Bouton as={Link} to={`/aliments/${food.id}`} className="mt-auto w-full">
        Voir la fiche complète
      </Bouton>
    </div>
  );
}
