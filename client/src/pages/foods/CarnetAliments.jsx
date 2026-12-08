import MesAliments from '../../components/foods/MesAliments.jsx';
import SouventUtilises from '../../components/foods/SouventUtilises.jsx';
import VusRecemment from '../../components/foods/VusRecemment.jsx';
import { useFrequentFoods, useMyFoodsPreview } from '../../hooks/foods/useCarnetAliments.js';
import { useIsDesktop } from '../../hooks/layout/useIsDesktop.js';

// « Le carnet » : ce qu'on voit avant de taper une recherche. Les aliments vus récemment (gardés dans ce
// navigateur, tenus par la page), mes aliments perso, ceux qui reviennent le plus dans mes recettes.
// PC : `onOpen(id)` ouvre l'aperçu à droite ; `serre` : l'aperçu est ouvert, la page est plus étroite (une seule colonne).
export default function CarnetAliments({ vus, onOpen, serre = false }) {
  const desktop = useIsDesktop();
  const mes = useMyFoodsPreview();
  const souvent = useFrequentFoods();

  return (
    <div className="space-y-4 lg:space-y-5">
      <VusRecemment items={vus.items} onClear={vus.clear} onOpen={onOpen} serre={serre} />
      <div
        className={`space-y-4 lg:grid lg:items-start lg:gap-5 lg:space-y-0 ${serre ? '' : 'lg:grid-cols-2'}`}
      >
        <MesAliments {...mes} desktop={desktop} onOpen={onOpen} />
        <SouventUtilises {...souvent} desktop={desktop} onOpen={onOpen} />
      </div>
    </div>
  );
}
