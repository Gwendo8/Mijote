import { useEffect, useState } from 'react';
import { Pencil, ShieldCheck } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router';
import CalculPortion from '../../components/foods/CalculPortion.jsx';
import DansMesRecettes from '../../components/foods/DansMesRecettes.jsx';
import EtiquetteNutritionnelle from '../../components/foods/EtiquetteNutritionnelle.jsx';
import FenetreCorrection from '../../components/foods/FenetreCorrection.jsx';
import MesuresMenageres from '../../components/foods/MesuresMenageres.jsx';
import NoteCorrection from '../../components/foods/NoteCorrection.jsx';
import BoutonRetour from '../../components/layout/BoutonRetour.jsx';
import Bouton from '../../components/ui/Bouton.jsx';
import Chargement from '../../components/ui/Chargement.jsx';
import Confirmation from '../../components/ui/Confirmation.jsx';
import MessageErreur from '../../components/ui/MessageErreur.jsx';
import { useSession } from '../../hooks/auth/useSession.js';
import { useFoodRecipes, useRecentFoods } from '../../hooks/foods/useCarnetAliments.js';
import { useFood } from '../../hooks/foods/useFood.js';
import { usePortion } from '../../hooks/foods/usePortion.js';
import { useIsDesktop } from '../../hooks/layout/useIsDesktop.js';
import { foodOrigine } from '../../utils/foods.js';

// Fiche d'un aliment, en pleine page : « ta portion » (grammes ou mesure ménagère, résultat en direct),
// l'étiquette nutritionnelle (pour 100 g et pour ta portion), les mesures ménagères et mes recettes qui l'utilisent.
// Téléphone : tout en une colonne ; PC : la portion à gauche, l'étiquette et les recettes à droite.
export default function AlimentPage() {
  const { id } = useParams();
  const { user } = useSession();
  const { food, loading, error, reload } = useFood(id);
  // Le message vit ici : pendant le rechargement après une correction, la fiche disparaît un instant
  const location = useLocation();
  const [notice, setNotice] = useState(location.state?.notice ?? '');

  return (
    <div>
      {loading && (
        <>
          <div className="mb-3">
            <BoutonRetour to="/aliments" libelle="Aliments" />
          </div>
          <Chargement label="Chargement de l’aliment…" />
        </>
      )}
      {error && (
        <>
          <div className="mb-3">
            <BoutonRetour to="/aliments" libelle="Aliments" />
          </div>
          <MessageErreur>{error}</MessageErreur>
        </>
      )}
      {food && (
        <Fiche
          key={food.id}
          food={food}
          user={user}
          notice={notice}
          onNotice={setNotice}
          reload={reload}
        />
      )}
    </div>
  );
}

function Fiche({ food, user, notice, onNotice, reload }) {
  const isDesktop = useIsDesktop();
  const portion = usePortion(food);
  const recettes = useFoodRecipes(food.id);
  const { add: noterVu } = useRecentFoods(user?.id);
  const [correcting, setCorrecting] = useState(false);

  // Ouvrir la fiche l'ajoute aux « Vus récemment » (gardés dans ce navigateur)
  useEffect(() => {
    noterVu(food);
  }, [noterVu, food]);

  const canCorrect = user?.role === 'admin' && food.source !== 'user';
  const canEdit = food.isMine;

  function corrected(message) {
    setCorrecting(false);
    onNotice(message);
    reload();
  }

  const actions = (canEdit || canCorrect) && (
    <div className="flex flex-wrap gap-3">
      {canEdit && (
        <Bouton as={Link} to={`/aliments/${food.id}/modifier`} type="contour">
          <Pencil size={16} strokeWidth={1.8} aria-hidden="true" />
          Modifier
        </Bouton>
      )}
      {canCorrect && (
        <Bouton type="contour" onClick={() => setCorrecting(true)}>
          <ShieldCheck size={16} strokeWidth={1.8} aria-hidden="true" />
          Corriger
        </Bouton>
      )}
    </div>
  );

  const calcul = (
    <CalculPortion food={food} portion={portion} tailleAnneau={isDesktop ? 150 : 96} />
  );
  const etiquette = <EtiquetteNutritionnelle food={food} portion={portion} />;
  const dansRecettes = <DansMesRecettes {...recettes} />;
  const correction = food.isCorrected && <NoteCorrection food={food} carte />;

  return (
    <>
      <header className="mb-4 flex items-start gap-3 lg:mb-5">
        <BoutonRetour to="/aliments" libelle="Aliments" />
        <div className="min-w-0 flex-1">
          <h1 className="text-[22px] leading-[1.15] font-extrabold tracking-[-0.02em] [overflow-wrap:anywhere] lg:text-[30px] lg:tracking-[-0.025em]">
            {food.name}
          </h1>
          <p className="mt-0.5 text-ui text-encre-2 lg:text-lecture">{foodOrigine(food)}</p>
        </div>
        {isDesktop && actions}
      </header>
      {notice && (
        <div className="mb-4">
          <Confirmation>{notice}</Confirmation>
        </div>
      )}

      {isDesktop ? (
        <div className="grid max-w-[1158px] grid-cols-[440px_1fr] items-start gap-6">
          <div className="space-y-4 rounded-panneau bg-surface p-5.5 text-encre">
            {calcul}
            <MesuresMenageres food={food} />
          </div>
          <div className="space-y-4">
            {etiquette}
            {correction}
            {dansRecettes}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-panneau bg-surface px-4 py-4 text-encre">{calcul}</div>
          {etiquette}
          {correction}
          {dansRecettes}
          {actions}
        </div>
      )}

      {correcting && (
        <FenetreCorrection food={food} onClose={() => setCorrecting(false)} onDone={corrected} />
      )}
    </>
  );
}
