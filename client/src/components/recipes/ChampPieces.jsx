import Champ from '../ui/Champ.jsx';

// « Une part, c'est… [3] [pancakes] » : facultatif, pour une recette qui se compte à la pièce
// (choix de l'utilisatrice, 2026-12-18 : ligne toujours visible, sous les parts). Les deux cases vont ensemble.
export default function ChampPieces({ nombre, nom, onNombre, onNom, erreurNombre, erreurNom }) {
  return (
    <fieldset className="lg:max-w-md">
      <legend className="mb-1.5 text-ui font-semibold">
        Une part, c’est… <span className="font-normal text-encre-2">(facultatif)</span>
      </legend>
      <div className="grid grid-cols-[5.5rem_1fr] items-start gap-3">
        <Champ
          label="Combien dans une part"
          labelCache
          name="piecesPerServing"
          inputMode="decimal"
          autoComplete="off"
          placeholder="3"
          value={nombre}
          onChange={onNombre}
          error={erreurNombre}
        />
        <Champ
          label="Ce que tu comptes"
          labelCache
          name="pieceName"
          autoComplete="off"
          placeholder="pancakes, cookies…"
          maxLength={40}
          value={nom}
          onChange={onNom}
          error={erreurNom}
        />
      </div>
    </fieldset>
  );
}
