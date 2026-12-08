import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, ScanBarcode } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import CarnetAliments from './CarnetAliments.jsx';
import ApercuAliment, { LARGEUR_APERCU_ALIMENT } from '../../components/foods/ApercuAliment.jsx';
import ChampRecherche from '../../components/foods/ChampRecherche.jsx';
import FenetreScan from '../../components/foods/FenetreScan.jsx';
import FiltresAliments from '../../components/foods/FiltresAliments.jsx';
import { ListeAlimentsTicket, TableauAliments } from '../../components/foods/ListeAliments.jsx';
import PasLeBonAliment from '../../components/foods/PasLeBonAliment.jsx';
import EnTetePage from '../../components/layout/EnTetePage.jsx';
import Bouton from '../../components/ui/Bouton.jsx';
import Chargement from '../../components/ui/Chargement.jsx';
import Confirmation from '../../components/ui/Confirmation.jsx';
import EtatVide from '../../components/ui/EtatVide.jsx';
import MessageErreur from '../../components/ui/MessageErreur.jsx';
import { useSession } from '../../hooks/auth/useSession.js';
import { useDebounced } from '../../hooks/common/useDebounced.js';
import {
  useFrequentFoods,
  useMyFoodsPreview,
  useRecentFoods,
} from '../../hooks/foods/useCarnetAliments.js';
import { useOffSearch } from '../../hooks/foods/useFoodActions.js';
import { libelleOff } from '../../utils/foods.js';
import { MIN_LENGTH, useFoodSearch } from '../../hooks/foods/useFoodSearch.js';
import { useApercuACote, useIsDesktop } from '../../hooks/layout/useIsDesktop.js';
import { FILTRES } from '../../utils/foods.js';

const SOURCES_TEXT = 'Données : Ciqual (ANSES), Open Food Facts, USDA FoodData Central';

// Aliments : recherche (Ciqual, produits Open Food Facts, mes aliments), valeurs pour 100 g, scan du code-barres.
// La recherche et le filtre vivent dans l'adresse (?q=skyr&f=ciqual) : le retour depuis une fiche les retrouve.
// En dessous de ce nombre de résultats dans la base, on cherche aussi chez Open Food Facts.
const AUTO_OFF_SOUS = 3;

export default function AlimentsPage() {
  const isDesktop = useIsDesktop();
  const aCote = useApercuACote();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const [scanning, setScanning] = useState(false);

  const q = params.get('q') ?? '';
  const requested = params.get('f');
  const filter = FILTRES.some((f) => f.id === requested) ? requested : 'all';
  // PC : ?v=12 est l'aliment de l'aperçu, choisi par un clic ; sans lui, c'est le premier résultat (voir plus bas)
  const vu = Number(params.get('v'));
  const choisiId = isDesktop && Number.isInteger(vu) && vu > 0 ? vu : null;
  // ?v=0 : aperçu fermé par la croix, jusqu'au prochain clic sur un aliment (2026-12-08)
  const ferme = params.get('v') === '0';
  const update = (next) => {
    // Une nouvelle recherche ou un autre filtre efface le choix : l'aperçu reprend le premier résultat
    const nouvelleRecherche = next.q !== undefined || next.f !== undefined;
    const merged = {
      q,
      f: filter,
      v: nouvelleRecherche || !choisiId ? (ferme ? '0' : '') : choisiId,
      ...next,
    };
    // Plus de recherche : on retrouve le carnet, sans filtre gardé en cachette (sauf « Mes aliments »)
    if (!merged.q && merged.f !== 'user') merged.f = 'all';
    const clean = {};
    if (merged.q) clean.q = merged.q;
    if (merged.f !== 'all') clean.f = merged.f;
    if (merged.v) clean.v = String(merged.v);
    setParams(clean, { replace: true, state: location.state });
  };

  const search = useFoodSearch(useDebounced(q), filter);
  const off = useOffSearch(q);
  const term = q.trim();
  const canSearchOff = term.length >= MIN_LENGTH && (filter === 'all' || filter === 'off');

  // Recherche Open Food Facts automatique (choix de l'utilisatrice) : seulement quand la base trouve
  // moins de 3 aliments, une fois la frappe finie, et une seule fois par recherche. Open Food Facts limite
  // les appels (10 recherches par minute pour tout le serveur) : le reste du temps, le lien suffit.
  const calme = useDebounced(q, 800).trim();
  const tentee = useRef(null);
  const { search: lancerOff } = off;
  const peu = search.items.length < AUTO_OFF_SOUS;
  const pret =
    canSearchOff &&
    calme === term &&
    !search.loading &&
    !search.error &&
    !search.idle &&
    off.attente === 0;
  useEffect(() => {
    if (!pret || !peu || tentee.current === term) return;
    tentee.current = term;
    lancerOff();
  }, [pret, peu, term, lancerOff]);

  // Les produits venus d'Open Food Facts s'ajoutent à la liste (sans doublon)
  const known = new Set(search.items.map((food) => food.id));
  const items = canSearchOff
    ? [...search.items, ...off.items.filter((food) => !known.has(food.id))]
    : search.items;

  // Avant toute recherche : le carnet (vus récemment, mes aliments, souvent dans mes recettes)
  const carnet = search.idle && !search.mine;

  // Aperçu à droite (PC) : l'aliment choisi, sinon le premier résultat d'une recherche (pas dans le carnet).
  // Seul un choix réel est ajouté aux « Vus récemment », pas l'aperçu par défaut.
  const { user } = useSession();
  const vus = useRecentFoods(user?.id);
  // Le carnet : sur PC on demande plus d'aliments « souvent utilisés » pour remplir la largeur
  const mes = useMyFoodsPreview();
  const souvent = useFrequentFoods(isDesktop ? 24 : 12);
  // Aperçu par défaut : le premier résultat d'une recherche ; dans le carnet, le premier des vus récemment,
  // sinon des plus utilisés dans mes recettes, sinon de mes aliments.
  const premierResultat = !search.loading && !search.error ? (items[0]?.id ?? null) : null;
  const premierCarnet = vus.items[0]?.id ?? souvent.items[0]?.food.id ?? mes.items[0]?.id ?? null;
  const premier = carnet ? premierCarnet : premierResultat;
  const apercuId = choisiId ?? (aCote && !ferme ? premier : null);
  const fermerApercu = useCallback(() => {
    setParams(
      (current) => {
        // ?v=0 : aperçu fermé ; il le reste (filtres, recherche) jusqu'au prochain clic
        const next = new URLSearchParams(current);
        next.set('v', '0');
        return next;
      },
      { replace: true, state: location.state },
    );
  }, [setParams, location.state]);
  // Aperçu ouvert : la page laisse sa place à droite (menu 248 + marge 32 + écart 24 + aperçu), comme pour les recettes
  const placeApercu =
    apercuId && aCote
      ? { maxWidth: `calc(100vw - ${248 + 32 + 24 + LARGEUR_APERCU_ALIMENT}px)` }
      : undefined;
  const ouvrir = isDesktop ? (id) => update({ v: id }) : undefined;

  const boutonScan = (
    <Bouton type="contour" onClick={() => setScanning(true)}>
      <ScanBarcode size={18} strokeWidth={1.8} aria-hidden="true" />
      Scanner un code-barres
    </Bouton>
  );

  return (
    <div style={placeApercu}>
      <EnTetePage titre="Aliments">
        <div className="hidden gap-3 lg:flex">
          {boutonScan}
          <Bouton as={Link} to="/aliments/nouveau">
            <Plus size={18} strokeWidth={1.8} aria-hidden="true" />
            Nouvel aliment
          </Bouton>
        </div>
      </EnTetePage>

      {location.state?.notice && (
        <div className="mb-4">
          <Confirmation>{location.state.notice}</Confirmation>
        </div>
      )}

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex gap-2 lg:w-130">
          <ChampRecherche
            className="min-w-0 flex-1"
            value={q}
            onChange={(value) => update({ q: value })}
          />
          <button
            type="button"
            onClick={() => setScanning(true)}
            aria-label="Scanner un code-barres"
            className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-coin bg-encre text-surface lg:hidden"
          >
            <ScanBarcode size={20} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
        {!carnet && <FiltresAliments value={filter} onChange={(value) => update({ f: value })} />}
      </div>

      {carnet ? (
        <CarnetAliments
          vus={vus}
          mes={mes}
          souvent={souvent}
          onOpen={ouvrir}
          choisieId={apercuId}
        />
      ) : (
        <Resultats
          search={search}
          items={items}
          filter={filter}
          isDesktop={isDesktop}
          onOpen={ouvrir}
          choisieId={apercuId}
          onCreate={() => navigate('/aliments/nouveau')}
        />
      )}

      <div className="mt-4 space-y-3">
        {(isDesktop ? false : !carnet && !search.loading) && (
          <PasLeBonAliment
            off={off}
            peutChercherOff={canSearchOff}
            onScan={() => setScanning(true)}
          />
        )}
        {isDesktop && !carnet && canSearchOff && !search.loading && (
          <div className="max-w-115 space-y-2">
            <Bouton
              type="contour"
              pending={off.pending}
              pendingLabel="Recherche…"
              onClick={off.search}
              disabled={off.attente > 0}
            >
              {libelleOff(off)}
            </Bouton>
            <MessageErreur>{off.error}</MessageErreur>
            {off.done && !off.error && (
              <p role="status" className="font-text text-ui text-encre-2">
                {off.items.length === 0
                  ? 'Open Food Facts n’a rien trouvé de plus.'
                  : `Open Food Facts : ${off.items.length} produits de plus dans la liste.`}
              </p>
            )}
          </div>
        )}
        <p className="text-mention text-encre-2">
          {isDesktop ? `Valeurs pour 100 g. ${SOURCES_TEXT}.` : SOURCES_TEXT}
        </p>
      </div>

      {apercuId && (
        <ApercuAliment
          key={apercuId}
          id={apercuId}
          flottant={!aCote}
          onClose={fermerApercu}
          onVu={choisiId ? vus.add : undefined}
        />
      )}

      {scanning && (
        <FenetreScan
          onClose={() => setScanning(false)}
          onUse={(food) => navigate(`/aliments/${food.id}`)}
        />
      )}
    </div>
  );
}

function Resultats({ search, items, filter, isDesktop, onOpen, choisieId, onCreate }) {
  if (search.loading) return <Chargement label="Recherche en cours…" />;
  if (search.error) {
    return (
      <div className="space-y-3">
        <MessageErreur>{search.error}</MessageErreur>
        <Bouton type="contour" onClick={search.reload}>
          Réessayer
        </Bouton>
      </div>
    );
  }
  if (items.length === 0) {
    return search.mine ? (
      <EtatVide texte="Tu n’as pas encore créé d’aliment. Ajoute celui que tu ne trouves nulle part ailleurs.">
        <Bouton onClick={onCreate}>
          <Plus size={18} strokeWidth={1.8} aria-hidden="true" />
          Créer un aliment
        </Bouton>
      </EtatVide>
    ) : (
      <EtatVide
        titre="Aucun résultat"
        texte={
          filter === 'all'
            ? 'Rien ne correspond à cette recherche. Essaie un autre mot, cherche chez Open Food Facts ou crée ton aliment.'
            : 'Rien ne correspond dans cette liste. Essaie l’onglet « Tout », ou crée ton aliment.'
        }
      />
    );
  }
  return (
    <>
      {isDesktop ? (
        <TableauAliments foods={items} onOpen={onOpen} choisieId={choisieId} />
      ) : (
        <ListeAlimentsTicket foods={items} />
      )}
      {search.total > items.length && !search.mine && (
        <p className="mt-2 text-ui text-encre-2">
          {items.length} aliments affichés sur {search.total} : précise ta recherche pour les
          trouver.
        </p>
      )}
    </>
  );
}
