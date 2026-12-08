import MessageErreur from '../ui/MessageErreur.jsx';
import LigneCompacte from './LigneCompacte.jsx';

const NB_TEL = 3;
const NB_PC = 12;

// « Souvent dans tes recettes » : les aliments que je mets le plus dans mes recettes et assiettes.
// `items` : [{ food, uses }] de l'API, déjà du plus utilisé au moins utilisé.
// PC : place principale du carnet, en deux colonnes. `choisieId` : l'aliment de l'aperçu.
export default function SouventUtilises({
  items,
  loading,
  error,
  desktop,
  onOpen,
  choisieId = null,
}) {
  const montres = items.slice(0, desktop ? NB_PC : NB_TEL);
  return (
    <section
      aria-labelledby="souvent-recettes"
      className="rounded-panneau bg-surface px-4 py-4 text-encre lg:px-5 lg:py-4.5"
    >
      <h2 id="souvent-recettes" className="mb-1 text-ticket-titre-pc font-bold">
        Souvent dans tes recettes
      </h2>
      {loading && <p className="py-2 text-ui text-encre-2">Chargement…</p>}
      {error && <MessageErreur>{error}</MessageErreur>}
      {!loading && !error && items.length === 0 && (
        <p className="py-1 text-ui text-encre-2">
          Les aliments que tu relies à tes recettes et à tes assiettes apparaîtront ici.
        </p>
      )}
      <ul className="lg:grid lg:grid-cols-2 lg:gap-x-10">
        {montres.map(({ food, uses }) => (
          <LigneCompacte
            key={food.id}
            food={food}
            onOpen={onOpen}
            choisie={food.id === choisieId}
            detail={`${desktop ? 'dans ' : ''}${uses} ${uses > 1 ? 'recettes' : 'recette'}`}
          />
        ))}
      </ul>
    </section>
  );
}
