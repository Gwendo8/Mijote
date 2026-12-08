import EnTetePage from '../../components/layout/EnTetePage.jsx';
import Comptes from '../../components/admin/Comptes.jsx';
import InscriptionLibre from '../../components/admin/InscriptionLibre.jsx';
import Invitations from '../../components/admin/Invitations.jsx';
import NavAdmin from '../../components/admin/NavAdmin.jsx';
import { useSession } from '../../hooks/auth/useSession.js';

// `/admin` : qui peut entrer (inscription libre, invitations) et les comptes.
// PC : inscription et invitations côte à côte, puis le tableau des comptes en pleine largeur.
export default function AdminPage() {
  const { user } = useSession();
  return (
    <div>
      <EnTetePage titre="Administration" retour />
      <NavAdmin />
      <div className="space-y-4">
        <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0 lg:[&>*:last-child]:order-first">
          <InscriptionLibre />
          <Invitations />
        </div>
        <Comptes meId={user?.id} />
      </div>
    </div>
  );
}
