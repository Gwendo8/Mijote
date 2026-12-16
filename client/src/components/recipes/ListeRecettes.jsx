import CarteRecette from './CarteRecette.jsx';

// Les étiquettes en grille. Le nombre de colonnes suit la place laissée à la liste (pas la largeur de l'écran),
// car l'aperçu ouvert à droite la rétrécit. Téléphone et tablette : 2 colonnes, 3 dès 450 px. PC : autant de
// colonnes que de cartes d'au moins 200 px ; quand la place manque, il y a moins de cartes par ligne, jamais des
// cartes étroites (2026-12-08, retour de l'utilisatrice sur l'écran de son Mac).
// `onOpen` et `choisieId` : voir CarteRecette.
export default function ListeRecettes({
  recipes,
  userId,
  talons,
  onOpen,
  choisieId = null,
  selection,
}) {
  return (
    <div className="@container">
      <ul className="grid grid-cols-2 gap-3 max-lg:@min-[450px]:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(200px,1fr))]">
        {recipes.map((recipe) => (
          <CarteRecette
            key={recipe.id}
            recipe={recipe}
            userId={userId}
            talon={talons?.get(recipe.id)}
            onOpen={onOpen}
            choisie={recipe.id === choisieId}
            selection={selection?.(recipe)}
            selection={selection?.(recipe)}
          />
        ))}
      </ul>
    </div>
  );
}
