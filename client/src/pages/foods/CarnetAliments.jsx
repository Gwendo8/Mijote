import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import MesAliments from '../../components/foods/MesAliments.jsx';
import SouventUtilises from '../../components/foods/SouventUtilises.jsx';
import VusRecemment from '../../components/foods/VusRecemment.jsx';
import Bouton from '../../components/ui/Bouton.jsx';
import EtatVide from '../../components/ui/EtatVide.jsx';
import { useIsDesktop } from '../../hooks/layout/useIsDesktop.js';

// « Le carnet » : ce qu'on voit avant de taper une recherche. Les aliments vus récemment (gardés dans ce
// navigateur, tenus par la page), mes aliments perso, ceux qui reviennent le plus dans mes recettes.
// Les données viennent de la page (elle en tire aussi l'aperçu par défaut) : `vus`, `mes`, `souvent`.
// PC : `onOpen(id)` ouvre l'aperçu à droite, `choisieId` est l'aliment affiché dans l'aperçu.
// Les sections se suivent sur toute la largeur (le carnet ne laisse pas de trou, même avec peu de données).
export default function CarnetAliments({ vus, mes, souvent, onOpen, choisieId = null }) {
  const desktop = useIsDesktop();
  const vide =
    !mes.loading &&
    !souvent.loading &&
    !mes.error &&
    !souvent.error &&
    vus.items.length === 0 &&
    mes.items.length === 0 &&
    souvent.items.length === 0;

  if (desktop && vide) return <Accueil />;

  if (!desktop) {
    return (
      <div className="space-y-4">
        <VusRecemment items={vus.items} onClear={vus.clear} />
        <div className="space-y-4">
          <MesAliments {...mes} desktop={false} />
          <SouventUtilises {...souvent} desktop={false} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <VusRecemment items={vus.items} onClear={vus.clear} onOpen={onOpen} choisieId={choisieId} />
      <SouventUtilises {...souvent} desktop onOpen={onOpen} choisieId={choisieId} />
      <MesAliments {...mes} desktop onOpen={onOpen} choisieId={choisieId} />
    </div>
  );
}

// PC, carnet tout neuf : ni aliment vu, ni aliment perso, ni recette. Un accueil qui occupe la largeur.
function Accueil() {
  return (
    <EtatVide
      titre="Ton carnet est vide pour l’instant"
      texte="Tu n’as pas encore créé d’aliment. Cherche-en un dans la barre ci-dessus (Ciqual, Open Food Facts) ou crée celui que tu ne trouves nulle part : les aliments que tu ouvres et ceux de tes recettes apparaîtront ici."
    >
      {/* Contour : le bouton tomate « Nouvel aliment » est déjà en haut de la page (un seul par écran, 2026-12-16). */}
      <Bouton as={Link} to="/aliments/nouveau" type="contour">
        <Plus size={18} strokeWidth={1.8} aria-hidden="true" />
        Nouvel aliment
      </Bouton>
    </EtatVide>
  );
}
