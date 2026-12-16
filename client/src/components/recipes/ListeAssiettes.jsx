import RangeeAssiette from './RangeeAssiette.jsx';

// Les assiettes en liste : une rangée par assiette dans un panneau blanc, séparées par un trait.
// Pas de grille de cartes rondes : c'est ce qui les distingue des recettes. `onOpen` et `choisieId` : voir RangeeAssiette.
export default function ListeAssiettes({
  recipes,
  userId,
  talons,
  onOpen,
  choisieId = null,
  selection,
}) {
  return (
    <ul className="rounded-panneau bg-surface px-5 py-0.5">
      {recipes.map((recipe) => (
        <RangeeAssiette
          key={recipe.id}
          recipe={recipe}
          userId={userId}
          talon={talons?.get(recipe.id)}
          onOpen={onOpen}
          choisie={recipe.id === choisieId}
          selection={selection?.(recipe)}
        />
      ))}
    </ul>
  );
}
