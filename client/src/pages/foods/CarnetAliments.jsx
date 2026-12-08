import MesAliments from '../../components/foods/MesAliments.jsx';
import SouventUtilises from '../../components/foods/SouventUtilises.jsx';
import VusRecemment from '../../components/foods/VusRecemment.jsx';
import { useSession } from '../../hooks/auth/useSession.js';
import {
  useFrequentFoods,
  useMyFoodsPreview,
  useRecentFoods,
} from '../../hooks/foods/useCarnetAliments.js';
import { useIsDesktop } from '../../hooks/layout/useIsDesktop.js';

// « Le carnet » : ce qu'on voit avant de taper une recherche. Les aliments vus récemment (gardés dans ce
// navigateur), mes aliments perso, ceux qui reviennent le plus dans mes recettes.
export default function CarnetAliments() {
  const desktop = useIsDesktop();
  const { user } = useSession();
  const vus = useRecentFoods(user?.id);
  const mes = useMyFoodsPreview();
  const souvent = useFrequentFoods();

  return (
    <div className="space-y-4 lg:space-y-5">
      <VusRecemment items={vus.items} onClear={vus.clear} />
      <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-5 lg:space-y-0">
        <MesAliments {...mes} desktop={desktop} />
        <SouventUtilises {...souvent} desktop={desktop} />
      </div>
    </div>
  );
}
