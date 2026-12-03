import EnTetePage from '../../components/layout/EnTetePage.jsx';
import Etiquettes from '../../components/admin/Etiquettes.jsx';
import NavAdmin from '../../components/admin/NavAdmin.jsx';

// `/admin/etiquettes` : la liste fixe des étiquettes de recettes.
export default function EtiquettesAdminPage() {
  return (
    <div>
      <EnTetePage titre="Administration" retour />
      <NavAdmin />
      <Etiquettes />
    </div>
  );
}
