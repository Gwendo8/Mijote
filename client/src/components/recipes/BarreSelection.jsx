import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useDeleteRecipes } from '../../hooks/recipes/useRecipeActions.js';
import DialogueConfirmation from '../ui/DialogueConfirmation.jsx';

// Au-delà, la confirmation résume les titres en « et 3 autres ».
const MAX_TITRES = 5;

// Barre du mode « Sélectionner » (2026-12-16, forme A choisie par l'utilisatrice) : collée en bas de la liste,
// au-dessus de la barre d'onglets sur téléphone. « Tout choisir » coche les fiches affichées qu'on a le droit
// de supprimer. La suppression passe par une confirmation qui liste les titres ; tout ou rien côté serveur.
// `choisies` : les fiches cochées (objets de la liste) ; `possibles` : celles qu'on peut cocher.
// `onDone(nombre)` : après la suppression.
export default function BarreSelection({ idee, choisies, possibles, onToutChoisir, onDone }) {
  const [asking, setAsking] = useState(false);
  const remove = useDeleteRecipes();
  const n = choisies.length;
  const toutes = n > 0 && n === possibles.length;
  const mot = idee ? (n > 1 ? 'assiettes' : 'assiette') : n > 1 ? 'recettes' : 'recette';
  const autres = choisies.filter((recipe) => !recipe.isMine).length;
  const titres = choisies.slice(0, MAX_TITRES).map((recipe) => `« ${recipe.title} »`);
  const reste = n - titres.length;

  async function confirmer() {
    const result = await remove.run(choisies.map((recipe) => recipe.id));
    if (result.ok) {
      setAsking(false);
      onDone(result.data.deleted);
    }
  }

  return (
    <>
      <div className="sticky bottom-[calc(max(0.375rem,env(safe-area-inset-bottom))+5rem)] z-10 mt-4 flex items-center gap-3 rounded-panneau bg-surface p-3 shadow-[0_6px_16px_-6px_rgb(28_34_48/0.35)] lg:bottom-4">
        <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5 whitespace-nowrap">
          <p role="status" className="text-ui text-encre-2">
            {n === 0
              ? 'Touche les fiches à supprimer'
              : `${n} ${mot} ${n > 1 ? 'choisies' : 'choisie'}`}
          </p>
          <button
            type="button"
            onClick={() => onToutChoisir(!toutes)}
            className="cursor-pointer text-ui font-semibold text-encre underline underline-offset-2"
          >
            {toutes ? 'Tout décocher' : 'Tout choisir'}
          </button>
        </div>
        {/* Puce de la même taille que « Sélectionner » (demande de l'utilisatrice, 2026-12-16) */}
        <button
          type="button"
          disabled={n === 0}
          onClick={() => setAsking(true)}
          className="relative zone-doigt inline-flex min-h-bouton shrink-0 cursor-pointer items-center gap-1.5 rounded-puce bg-erreur px-3 text-ui font-semibold whitespace-nowrap text-surface hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Trash2 size={16} strokeWidth={1.8} aria-hidden="true" />
          Supprimer{n > 0 ? ` (${n})` : ''}
        </button>
      </div>
      {asking && (
        <DialogueConfirmation
          titre={`Supprimer ${n} ${mot} ?`}
          message={`${titres.join(', ')}${reste > 0 ? ` et ${reste} ${reste > 1 ? 'autres' : 'autre'}` : ''} ${n > 1 ? 'seront supprimées' : 'sera supprimée'} pour de bon, avec ${n > 1 ? 'leurs photos' : 'sa photo'}.${autres === 1 ? ' Attention : une de ces fiches est celle d’une autre personne.' : autres > 1 ? ` Attention : ${autres} de ces fiches sont celles d’autres personnes.` : ''} Les copies faites par d’autres personnes restent. Dans le planning, les cases qui les utilisaient gardent leur titre en texte libre.`}
          confirmLabel={n > 1 ? `Supprimer les ${n} ${mot}` : `Supprimer ${choisies[0].title}`}
          pending={remove.pending}
          error={remove.error}
          onConfirm={confirmer}
          onCancel={() => setAsking(false)}
        />
      )}
    </>
  );
}
