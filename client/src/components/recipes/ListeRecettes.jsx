import CarteRecette from './CarteRecette.jsx';

// Les étiquettes en grille. Le nombre de colonnes suit la place laissée à la liste (pas la largeur de l'écran),
// car l'aperçu ouvert à droite la rétrécit : 2 colonnes, 3 dès 450 px, 4 dès 720 px.
// `onOpen` et `choisieId` : voir CarteRecette.
export default function ListeRecettes({ recipes, userId, talons, onOpen, choisieId = null }) {
  return (
    <div className="@container">
      <ul className="grid grid-cols-2 gap-3 @min-[450px]:grid-cols-3 @min-[720px]:grid-cols-4">
        {recipes.map((recipe) => (
          <CarteRecette
            key={recipe.id}
            recipe={recipe}
            userId={userId}
            talon={talons?.get(recipe.id)}
            onOpen={onOpen}
            choisie={recipe.id === choisieId}
          />
        ))}
      </ul>
    </div>
  );
}
