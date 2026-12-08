import { Link } from 'react-router';
import MessageErreur from '../ui/MessageErreur.jsx';
import { formatGrammes } from '../../utils/foods.js';

// « Dans tes recettes » : mes recettes et assiettes qui utilisent cet aliment, avec la quantité.
export default function DansMesRecettes({ items, loading, error }) {
  return (
    <section
      aria-labelledby="dans-mes-recettes"
      className="rounded-panneau bg-surface px-4 py-4 text-encre lg:px-5.5 lg:py-4.5"
    >
      <h2 id="dans-mes-recettes" className="mb-2 text-ticket-titre-pc font-bold">
        Dans tes recettes
      </h2>
      {loading && <p className="text-ui text-encre-2">Chargement…</p>}
      {error && <MessageErreur>{error}</MessageErreur>}
      {!loading && !error && items.length === 0 && (
        <p className="text-ui text-encre-2">Cet aliment n’est dans aucune de tes recettes.</p>
      )}
      <ul>
        {items.map((recette) => (
          <li key={`${recette.kind}-${recette.id}`}>
            <Link
              to={`/${recette.kind === 'idea' ? 'assiettes' : 'recettes'}/${recette.id}`}
              className="flex items-baseline gap-2.5 py-1.5 text-lecture"
            >
              <span className="min-w-0 truncate font-semibold">{recette.title}</span>
              <span
                aria-hidden="true"
                className="min-w-4 flex-1 translate-y-[-3px] self-end border-t-2 border-dotted border-encre/25"
              />
              <span className="shrink-0 font-bold">
                {recette.grams === null ? '—' : formatGrammes(recette.grams)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
