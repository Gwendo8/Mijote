import { basePath } from './recipes.js';

// Mode « Sélectionner » des listes de recettes et d'assiettes (2026-12-16), partagé par CarteRecette et RangeeAssiette.

// Ce que reçoit la racine d'une carte : un lien vers la fiche, ou en mode sélection une zone qui coche au toucher.
export function racineProps(recipe, { onOpen, choisie, selection }) {
  if (selection) {
    return { onClick: selection.possible ? () => selection.onToggle(recipe.id) : undefined };
  }
  return {
    to: `${basePath(recipe.kind)}/${recipe.id}`,
    onClick: (event) => {
      if (!onOpen || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      onOpen(recipe.id);
    },
    'aria-current': choisie ? 'true' : undefined,
  };
}

// Bordure : rouge pour l'aperçu ouvert ou une fiche cochée ; fiche non supprimable grisée.
export function bordure(choisie, selection) {
  if (!selection) return choisie ? 'border-tomate' : 'border-transparent';
  if (!selection.possible) return 'border-transparent opacity-40';
  return selection.selected ? 'cursor-pointer border-tomate' : 'cursor-pointer border-transparent';
}
