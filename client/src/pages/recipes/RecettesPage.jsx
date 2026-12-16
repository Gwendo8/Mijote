import { useCallback, useState } from 'react';
import { BookOpen, Link2, ListChecks, Plus, Salad, X } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import ChampRecherche from '../../components/foods/ChampRecherche.jsx';
import EnTetePage from '../../components/layout/EnTetePage.jsx';
import FenetreImport from '../../components/recipes/FenetreImport.jsx';
import ApercuRecette, { LARGEUR_APERCU } from '../../components/recipes/ApercuRecette.jsx';
import BandeauJour from '../../components/recipes/BandeauJour.jsx';
import BarreSelection from '../../components/recipes/BarreSelection.jsx';
import { BarreFiltres, ColonneFiltres } from '../../components/recipes/FiltresRecettes.jsx';
import ListeAssiettes from '../../components/recipes/ListeAssiettes.jsx';
import ListeRecettes from '../../components/recipes/ListeRecettes.jsx';
import FormulaireImport from '../../components/recipes/FormulaireImport.jsx';
import Bouton from '../../components/ui/Bouton.jsx';
import Chargement from '../../components/ui/Chargement.jsx';
import Confirmation from '../../components/ui/Confirmation.jsx';
import EtatVide from '../../components/ui/EtatVide.jsx';
import MessageErreur from '../../components/ui/MessageErreur.jsx';
import { useSession } from '../../hooks/auth/useSession.js';
import { useDebounced } from '../../hooks/common/useDebounced.js';
import { useApercuACote, useIsDesktop } from '../../hooks/layout/useIsDesktop.js';
import { useSemaineEnCours } from '../../hooks/planning/useSemaineEnCours.js';
import { LIMIT, useRecipes } from '../../hooks/recipes/useRecipes.js';
import { basePath, peutSupprimer, PORTEES } from '../../utils/recipes.js';

// Liste des recettes : recherche (titre et ingrédients, sans accents), étiquettes, filtres.
// Tout vit dans l'adresse (?q=&t=2,4&s=mine&cal=500&prot=20&v=12) : le retour depuis une fiche retrouve la liste telle quelle.
// Téléphone : toucher une étiquette ouvre la fiche (/recettes/:id). PC : un clic ouvre l'aperçu à droite (?v=12),
// qui mène à la fiche complète (choix de l'utilisatrice, 2026-11-25). À partir de 1 440 px, l'aperçu est posé à côté
// de la liste et, sans clic, la première de la liste y est affichée par défaut. La croix (ou Échap) ferme
// l'aperçu, par défaut ou choisi, jusqu'au prochain clic (?v=0, demande de l'utilisatrice du 2026-12-08). Entre 1 024 et 1 440 px, l'aperçu ne s'ouvre qu'au clic, par-dessus
// la liste (voir useApercuACote).
// Mode « importer » (/recettes/importer) : une fenêtre sur PC, un écran sur téléphone.
// « Sélectionner » (2026-12-16) : des cases sur les fiches qu'on a le droit de supprimer (les siennes ; toutes
// celles qu'il voit pour l'admin), puis une barre en bas pour les supprimer d'un coup.
export default function RecettesPage({ mode = 'liste', kind = 'recipe' }) {
  const idee = kind === 'idea';
  const base = basePath(kind);
  const isDesktop = useIsDesktop();
  const aCote = useApercuACote();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSession();
  const [params, setParams] = useSearchParams();

  const q = params.get('q') ?? '';
  const tagIds = (params.get('t') ?? '')
    .split(',')
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0);
  const requested = params.get('s');
  const scope = PORTEES.some((p) => p.id === requested) ? requested : 'all';
  const maxCalories = params.get('cal') ?? '';
  const minProteins = params.get('prot') ?? '';
  const [supprimees, setSupprimees] = useState('');
  const notice = supprimees || (location.state?.notice ?? '');
  // Mode « Sélectionner » : null quand il est fermé, sinon les identifiants cochés
  const [coches, setCoches] = useState(null);
  const vu = Number(params.get('v'));
  const choisiId = isDesktop && Number.isInteger(vu) && vu > 0 ? vu : null;
  const ferme = params.get('v') === '0';

  const update = (next) => {
    const merged = {
      q,
      t: tagIds.join(','),
      s: scope,
      cal: maxCalories,
      prot: minProteins,
      v: choisiId ?? (ferme ? '0' : ''),
      ...next,
    };
    const clean = {};
    if (merged.q) clean.q = merged.q;
    if (merged.t) clean.t = merged.t;
    if (merged.s !== 'all') clean.s = merged.s;
    if (merged.cal) clean.cal = merged.cal;
    if (merged.prot) clean.prot = merged.prot;
    if (merged.v) clean.v = String(merged.v);
    setParams(clean, { replace: true, state: location.state });
  };

  const semaine = useSemaineEnCours();
  const search = useRecipes({
    kind,
    scope,
    q: useDebounced(q).trim(),
    tagIds,
    maxCalories: Number(maxCalories) > 0 ? maxCalories : undefined,
    minProteins: Number(minProteins) > 0 ? minProteins : undefined,
  });
  // PC : sans choix dans l'adresse, l'aperçu montre la première de la liste affichée (déduite, jamais écrite
  // dans l'adresse), sauf si la croix l'a fermé (?v=0).
  const premiereId = search.loading || search.error ? null : (search.items[0]?.id ?? null);
  const parDefaut = aCote && mode === 'liste' && !choisiId && !ferme && premiereId;
  const apercuId = choisiId ?? (parDefaut ? premiereId : null);
  const possibles =
    search.loading || search.error ? [] : search.items.filter((r) => peutSupprimer(r, user));
  const choisies = coches ? possibles.filter((r) => coches.has(r.id)) : [];
  const basculer = (id) =>
    setCoches((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const selection = coches
    ? (recipe) => ({
        possible: peutSupprimer(recipe, user),
        selected: coches.has(recipe.id),
        onToggle: basculer,
      })
    : undefined;
  function apresSuppression(n) {
    setCoches(null);
    setSupprimees(`${n} ${nom(idee, n)} ${n > 1 ? 'supprimées' : 'supprimée'}.`);
    search.reload();
  }
  // Puce « Sélectionner » (même taille que la puce « Filtres ») : à côté des filtres sur téléphone,
  // à côté du nombre de fiches sur PC. Elle devient « Annuler » en mode sélection.
  const boutonSelection = (coches || possibles.length > 0) && (
    <button
      type="button"
      aria-pressed={Boolean(coches)}
      onClick={() => {
        setSupprimees('');
        setCoches(coches ? null : new Set());
      }}
      className="relative zone-doigt inline-flex min-h-bouton shrink-0 cursor-pointer items-center gap-1.5 rounded-puce border-[1.5px] border-trait bg-surface px-3 text-ui font-semibold whitespace-nowrap"
    >
      {coches ? (
        'Annuler'
      ) : (
        <>
          <ListChecks size={16} strokeWidth={1.8} aria-hidden="true" />
          Sélectionner
        </>
      )}
    </button>
  );
  const filtered =
    q.trim() !== '' ||
    tagIds.length > 0 ||
    scope !== 'all' ||
    maxCalories !== '' ||
    minProteins !== '';

  // Stable pour l'écoute de la touche Échap de l'aperçu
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

  function ouvrirBrouillon(draft) {
    navigate(`${base}/nouveau`, { state: { draft } });
  }
  function manual(url) {
    navigate(`${base}/nouveau`, { state: { sourceUrl: url } });
  }

  // Téléphone : l'import est un écran à part entière
  if (mode === 'importer' && !isDesktop) {
    return (
      <div>
        <EnTetePage titre="Importer" retour />
        <FormulaireImport onUse={ouvrirBrouillon} onManual={manual} />
      </div>
    );
  }

  const filters = { scope, maxCalories, minProteins, tagIds };
  const onFiltres = (changes) =>
    update({
      ...(changes.scope !== undefined && { s: changes.scope }),
      ...(changes.tagIds !== undefined && { t: changes.tagIds.join(',') }),
      ...(changes.maxCalories !== undefined && { cal: changes.maxCalories }),
      ...(changes.minProteins !== undefined && { prot: changes.minProteins }),
    });
  const champRecherche = (
    <ChampRecherche
      className="lg:w-85 lg:min-w-40 lg:shrink"
      value={q}
      onChange={(value) => update({ q: value })}
      label={idee ? 'Chercher une assiette' : 'Chercher une recette'}
      placeholder={
        idee
          ? isDesktop
            ? 'Chercher une assiette, un aliment'
            : 'Chercher une assiette'
          : isDesktop
            ? 'Chercher une recette, un ingrédient'
            : 'Chercher une recette'
      }
    />
  );

  // Aperçu posé à côté (1 440 px et plus) : la page laisse sa place à droite (menu 248 + marge 32 + écart 24 + aperçu).
  // Sur un grand écran le vide suffit et rien ne bouge ; sinon la liste se rétrécit (moins de cartes par ligne).
  const placeApercu =
    apercuId && aCote
      ? { maxWidth: `calc(100vw - ${248 + 32 + 24 + LARGEUR_APERCU}px)` }
      : undefined;

  return (
    <div style={placeApercu}>
      <EnTetePage titre={idee ? 'Assiettes' : 'Recettes'}>
        <div className="hidden min-w-0 items-center gap-3 lg:flex [&>a]:shrink-0 [&>a]:whitespace-nowrap">
          {isDesktop && champRecherche}
          {!idee && (
            <Bouton as={Link} to="/recettes/importer" type="contour">
              <Link2 size={16} strokeWidth={1.8} aria-hidden="true" />
              Importer par lien
            </Bouton>
          )}
          <Bouton as={Link} to={`${base}/nouveau`}>
            <Plus size={18} strokeWidth={1.8} aria-hidden="true" />
            {idee ? 'Nouvelle assiette' : 'Nouvelle recette'}
          </Bouton>
        </div>
      </EnTetePage>
      <p className="-mt-1 mb-4 flex items-start gap-2 text-ui text-encre-2">
        {idee ? (
          <Salad
            size={18}
            strokeWidth={1.8}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-encre"
          />
        ) : (
          <BookOpen
            size={18}
            strokeWidth={1.8}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-encre"
          />
        )}
        {idee ? (
          <span>
            <b className="font-semibold text-encre">À assembler.</b>{' '}
            <span className="hidden lg:inline">
              Des aliments pesés, posés dans l’assiette, sans cuisson ni étapes. Les calories se
              calculent toutes seules.
            </span>
            <span className="lg:hidden">Des aliments pesés, sans étapes.</span>
          </span>
        ) : (
          <span>
            <b className="font-semibold text-encre">À cuisiner.</b>{' '}
            <span className="hidden lg:inline">
              Des ingrédients, des étapes, un temps de préparation. Écrites par toi ou importées
              depuis un lien.
            </span>
            <span className="lg:hidden">Avec des étapes.</span>
          </span>
        )}
      </p>

      {notice && (
        <div className="mb-4">
          <Confirmation>{notice}</Confirmation>
        </div>
      )}

      <div className="lg:grid lg:grid-cols-[230px_minmax(0,1fr)] lg:items-start lg:gap-7">
        {isDesktop && (
          <ColonneFiltres
            idee={idee}
            filters={filters}
            onChange={onFiltres}
            onReset={() => update({ s: 'all', t: '', cal: '', prot: '' })}
          />
        )}
        <div className="min-w-0">
          {!isDesktop && <div className="mb-3">{champRecherche}</div>}
          {!idee && <BandeauJour jour={semaine.jour} slots={semaine.slots} />}
          {!isDesktop && (
            <div className="mb-3 flex items-center gap-1.5">
              <div className="min-w-0 flex-1">
                <BarreFiltres
                  idee={idee}
                  filters={filters}
                  onChange={onFiltres}
                  total={search.loading || search.error ? null : search.total}
                />
              </div>
              {boutonSelection}
            </div>
          )}

          <div className="mb-3 flex items-center justify-between gap-3">
            <p role="status" className="whitespace-nowrap text-ui text-encre-2">
              {search.loading || search.error ? ' ' : `${search.total} ${nom(idee, search.total)}`}
            </p>
            <div className="flex shrink-0 items-center gap-2">
              {isDesktop && boutonSelection}
              {!idee && !coches && (
                <Bouton as={Link} to="/recettes/importer" type="contour" className="lg:hidden">
                  <Link2 size={16} strokeWidth={1.8} aria-hidden="true" />
                  Importer par lien
                </Bouton>
              )}
            </div>
          </div>

          <Resultats
            search={search}
            filtered={filtered}
            idee={idee}
            userId={user?.id}
            talons={semaine.talons}
            onOpen={isDesktop ? (id) => update({ v: id }) : undefined}
            choisieId={apercuId}
            selection={selection}
            onCreate={() => navigate(`${base}/nouveau`)}
            onReset={() => setParams({}, { replace: true })}
          />
          {coches && (
            <BarreSelection
              idee={idee}
              choisies={choisies}
              possibles={possibles}
              onToutChoisir={(tout) =>
                setCoches(tout ? new Set(possibles.map((r) => r.id)) : new Set())
              }
              onDone={apresSuppression}
            />
          )}
        </div>
      </div>

      <Link
        to={`${base}/nouveau`}
        hidden={Boolean(coches)}
        className="fixed right-4 bottom-[calc(max(0.375rem,env(safe-area-inset-bottom))+5rem)] z-10 inline-flex min-h-bouton zone-doigt items-center gap-2 rounded-coin bg-tomate px-5 font-heading text-ui font-extrabold text-sur-tomate shadow-[0_6px_16px_-6px_rgb(28_34_48/0.35)] hover:brightness-90 lg:hidden"
      >
        <Plus size={18} strokeWidth={1.8} aria-hidden="true" />
        {idee ? 'Nouvelle assiette' : 'Nouvelle recette'}
      </Link>

      {apercuId && (
        <ApercuRecette
          key={apercuId}
          id={apercuId}
          kind={kind}
          flottant={!aCote}
          onClose={fermerApercu}
        />
      )}

      {!idee && mode === 'importer' && isDesktop && (
        <FenetreImport
          onClose={() => navigate('/recettes')}
          onUse={ouvrirBrouillon}
          onManual={manual}
        />
      )}
    </div>
  );
}

// « 3 assiettes », « 1 recette » : le nom suit le type d'écran et le nombre.
const nom = (idee, total) =>
  idee ? (total > 1 ? 'assiettes' : 'assiette') : total > 1 ? 'recettes' : 'recette';

function Resultats({
  search,
  filtered,
  idee,
  userId,
  talons,
  onOpen,
  choisieId,
  selection,
  onCreate,
  onReset,
}) {
  if (search.loading)
    return <Chargement label={idee ? 'Chargement des assiettes…' : 'Chargement des recettes…'} />;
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
  if (search.items.length === 0) {
    return filtered ? (
      <EtatVide
        titre={idee ? 'Aucune assiette' : 'Aucune recette'}
        texte="Rien ne correspond à cette recherche. Essaie un autre mot, retire une étiquette ou un filtre."
      >
        <Bouton type="contour" onClick={onReset}>
          <X size={16} strokeWidth={1.8} aria-hidden="true" />
          Tout effacer
        </Bouton>
      </EtatVide>
    ) : (
      <EtatVide
        texte={
          idee
            ? 'Tu n’as pas encore d’assiette. Compose une assiette avec des aliments et leurs grammes.'
            : 'Tu n’as pas encore de recette. Écris la première, ou importe-la depuis un lien.'
        }
      >
        <Bouton onClick={onCreate}>
          <Plus size={18} strokeWidth={1.8} aria-hidden="true" />
          {idee ? 'Créer une assiette' : 'Créer une recette'}
        </Bouton>
      </EtatVide>
    );
  }
  const Liste = idee ? ListeAssiettes : ListeRecettes;
  return (
    <>
      <Liste
        recipes={search.items}
        userId={userId}
        talons={talons}
        onOpen={selection ? undefined : onOpen}
        choisieId={selection ? null : choisieId}
        selection={selection}
      />
      {search.total > LIMIT && (
        <p className="mt-3 text-ui text-encre-2">
          {search.items.length} {idee ? 'assiettes affichées' : 'recettes affichées'} sur{' '}
          {search.total} : précise ta recherche pour trouver les autres.
        </p>
      )}
    </>
  );
}
