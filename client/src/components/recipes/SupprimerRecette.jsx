import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useDeleteRecipe } from '../../hooks/recipes/useRecipeActions.js';
import { basePath } from '../../utils/recipes.js';
import Bouton from '../ui/Bouton.jsx';
import DialogueConfirmation from '../ui/DialogueConfirmation.jsx';
import { fullName } from '../../utils/names.js';

// « Supprimer la recette » avec confirmation. Suppression réelle (pas de corbeille) : le dialogue le dit.
// Posé dans la barre d'actions en haut de la fiche (2026-12-16 : en bas, on ne le trouvait pas).
// `icone` : simple icône de 40 px (téléphone), sinon un bouton avec son texte (PC).
export default function SupprimerRecette({ recipe, icone = false, className = '' }) {
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const remove = useDeleteRecipe(recipe.id);
  const idee = recipe.kind === 'idea';

  async function confirm() {
    const result = await remove.run();
    if (result.ok) {
      navigate(basePath(recipe.kind), {
        replace: true,
        state: { notice: `« ${recipe.title} » est supprimée.` },
      });
    }
  }

  return (
    <>
      {icone ? (
        <button
          type="button"
          onClick={() => setAsking(true)}
          aria-label={`Supprimer ${idee ? 'l’assiette' : 'la recette'}`}
          className={`relative zone-doigt flex size-bouton shrink-0 cursor-pointer items-center justify-center rounded-coin border-[1.5px] border-trait bg-fond text-erreur ${className}`}
        >
          <Trash2 size={18} strokeWidth={1.8} aria-hidden="true" />
        </button>
      ) : (
        <Bouton
          type="contour"
          onClick={() => setAsking(true)}
          className={`text-erreur ${className}`}
        >
          <Trash2 size={16} strokeWidth={1.8} aria-hidden="true" />
          Supprimer
        </Bouton>
      )}
      {asking && (
        <DialogueConfirmation
          titre={`Supprimer ${idee ? 'l’assiette' : 'la recette'} ?`}
          message={`${recipe.isMine ? '' : `Cette fiche est celle de ${fullName(recipe.owner)}. `}« ${recipe.title} » sera supprimée pour de bon, avec sa photo. Les copies faites par d’autres personnes restent. Dans le planning, les cases qui l’utilisaient gardent son titre en texte libre.`}
          confirmLabel={`Supprimer ${recipe.title}`}
          pending={remove.pending}
          error={remove.error}
          onConfirm={confirm}
          onCancel={() => setAsking(false)}
        />
      )}
    </>
  );
}
