// Mode « Sélectionner » des listes de recettes et d'assiettes (2026-12-16).

// La case à cocher posée sur une carte ou une rangée. Son nom dit quelle fiche elle coche.
// Le clic ne remonte pas à la carte, qui coche aussi (sinon la case se cocherait puis se décocherait).
export default function CaseSelection({ recipe, selection, className = '' }) {
  return (
    <input
      type="checkbox"
      checked={selection.selected}
      onChange={() => selection.onToggle(recipe.id)}
      onClick={(event) => event.stopPropagation()}
      aria-label={`Choisir « ${recipe.title} »`}
      className={`z-10 size-6 shrink-0 cursor-pointer accent-tomate ${className}`}
    />
  );
}
