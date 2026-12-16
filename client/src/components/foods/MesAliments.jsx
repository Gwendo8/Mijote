import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import Bouton from '../ui/Bouton.jsx';
import MessageErreur from '../ui/MessageErreur.jsx';
import { lienDiscret } from './VusRecemment.jsx';
import LigneCompacte from './LigneCompacte.jsx';
import { LigneAliment } from './ListeAliments.jsx';

const petit = 'px-3 text-ui';
const NB_TEL = 3;

// « Mes aliments » avant toute recherche : les aliments que j'ai créés.
// Téléphone : trois lignes compactes et « Voir les N » ; PC : tout l'aperçu en deux colonnes, avec la barre de
// répartition, et un simple bandeau (pas un grand cadre vide) tant qu'on n'a rien créé.
export default function MesAliments({
  items,
  total,
  loading,
  error,
  desktop,
  onOpen,
  choisieId = null,
}) {
  const montres = desktop ? items : items.slice(0, NB_TEL);
  const creer = (
    // Même nom partout (« Nouvel aliment », comme « Nouvelle recette ») ; tomate sur téléphone, seul moyen de créer
    // un aliment sur l'écran ; contour sur PC, où le bouton tomate est en haut de la page (2026-12-16).
    <Bouton
      as={Link}
      to="/aliments/nouveau"
      type={desktop ? 'contour' : 'principal'}
      className={petit}
    >
      <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
      Nouvel aliment
    </Bouton>
  );

  if (desktop && !loading && !error && items.length === 0) {
    return (
      <section
        aria-labelledby="mes-aliments"
        className="flex items-center justify-between gap-6 rounded-panneau bg-surface px-5 py-3 text-encre"
      >
        <div className="min-w-0">
          <h2 id="mes-aliments" className="text-ticket-titre-pc font-bold">
            Mes aliments
          </h2>
          <p className="text-ui text-encre-2">
            Tu n’as pas encore créé d’aliment. Ajoute celui que tu ne trouves nulle part ailleurs.
          </p>
        </div>
        {creer}
      </section>
    );
  }

  return (
    <section
      aria-labelledby="mes-aliments"
      className="rounded-panneau bg-surface px-4 py-4 text-encre lg:px-5 lg:py-4.5"
    >
      <div className="mb-1 flex items-center justify-between gap-3">
        <h2 id="mes-aliments" className="text-ticket-titre-pc font-bold">
          Mes aliments
        </h2>
        <div className="flex items-center gap-3">
          {total > montres.length && (
            <Link to="/aliments?f=user" className={lienDiscret}>
              Voir les {total}
            </Link>
          )}
          {desktop && items.length > 0 && creer}
        </div>
      </div>
      {loading && <p className="py-2 text-ui text-encre-2">Chargement…</p>}
      {error && <MessageErreur>{error}</MessageErreur>}
      {!loading && !error && items.length === 0 && (
        <div className="space-y-3 py-1">
          <p className="text-ui text-encre-2">
            Tu n’as pas encore créé d’aliment. Ajoute celui que tu ne trouves nulle part ailleurs.
          </p>
          {creer}
        </div>
      )}
      {items.length > 0 && (
        <>
          <ul className="lg:grid lg:grid-cols-2 lg:gap-x-10">
            {montres.map((food) =>
              desktop ? (
                <LigneAliment
                  key={food.id}
                  food={food}
                  origine={false}
                  largeurBarre={90}
                  onOpen={onOpen}
                  choisie={food.id === choisieId}
                />
              ) : (
                <LigneCompacte key={food.id} food={food} />
              ),
            )}
          </ul>
          {!desktop && <div className="mt-1.5">{creer}</div>}
        </>
      )}
    </section>
  );
}
