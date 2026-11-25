import { Outlet } from 'react-router';
import { useSession } from '../../hooks/auth/useSession.js';
import SideMenu from './SideMenu.jsx';
import TabBar from './TabBar.jsx';

// Cadre des écrans connectés : onglets en bas sur téléphone, menu latéral sur PC.
// Sur PC, le contenu part juste après le menu (largeur max 1 200 px) : le vide d'un grand écran reste à droite,
// où s'ouvre l'aperçu d'une recette (choix de l'utilisatrice, 2026-11-25).
// Chaque écran pose son propre titre avec EnTetePage (bouton du compte inclus sur téléphone).
export default function Layout() {
  const { user } = useSession();
  const isAdmin = user?.role === 'admin';

  return (
    <div className="min-h-screen bg-fond text-encre">
      <SideMenu isAdmin={isAdmin} />
      <main className="mx-auto max-w-360 px-4 pt-13 pb-28 md:max-w-180 lg:mr-0 lg:ml-62 lg:max-w-300 lg:px-8 lg:pt-8 lg:pb-10">
        <Outlet />
      </main>
      <TabBar />
    </div>
  );
}
