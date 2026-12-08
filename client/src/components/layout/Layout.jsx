import { Outlet, ScrollRestoration, useMatches } from 'react-router';
import { useSession } from '../../hooks/auth/useSession.js';
import SideMenu from './SideMenu.jsx';
import TabBar from './TabBar.jsx';

// Cadre des écrans connectés : onglets en bas sur téléphone, menu latéral sur PC.
// Sur PC, le contenu part juste après le menu (largeur max 1 200 px) : le vide d'un grand écran reste à droite,
// où s'ouvre l'aperçu d'une recette (choix de l'utilisatrice, 2026-11-25).
// Exception : les formulaires de recette et d'assiette (route avec `handle.pleineLargeur`) prennent toute la largeur,
// pour que les cadres Ingrédients et Étapes s'élargissent avec l'écran (choix de l'utilisatrice, 2026-12-03).
// Chaque écran pose son propre titre avec EnTetePage (bouton du compte inclus sur téléphone).
export default function Layout() {
  const { user } = useSession();
  const isAdmin = user?.role === 'admin';
  const matches = useMatches();
  const pleineLargeur = matches.some((match) => match.handle?.pleineLargeur);
  const sansOnglets = matches.some((match) => match.handle?.sansOnglets);

  return (
    <div className="min-h-screen bg-fond text-encre">
      <SideMenu isAdmin={isAdmin} />
      <main
        className={`mx-auto max-w-360 px-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+8rem)] md:max-w-180 lg:mr-0 lg:ml-62 lg:px-8 lg:pt-8 lg:pb-10 ${
          pleineLargeur ? 'lg:max-w-none' : 'lg:max-w-300'
        }`}
      >
        <Outlet />
      </main>
      {!sansOnglets && <TabBar />}
      {/* Défilement : un nouvel écran s'ouvre en haut, le retour arrière retrouve l'endroit quitté (2026-12-08).
          Clé = chemin seul : changer un filtre ou ouvrir un aperçu (`?q=`, `?apercu=`) ne fait pas remonter la page. */}
      <ScrollRestoration getKey={(location) => location.pathname} />
    </div>
  );
}
