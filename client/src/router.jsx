import { createBrowserRouter, Navigate } from 'react-router';
import RedirectIfAuth from './components/auth/RedirectIfAuth.jsx';
import RequireAuth from './components/auth/RequireAuth.jsx';
import SessionProvider from './components/auth/SessionProvider.jsx';
import AuthLayout from './components/layout/AuthLayout.jsx';
import Layout from './components/layout/Layout.jsx';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import ResetPasswordPage from './pages/auth/ResetPasswordPage.jsx';
import AlimentFormPage from './pages/foods/AlimentFormPage.jsx';
import AlimentPage from './pages/foods/AlimentPage.jsx';
import AlimentsPage from './pages/foods/AlimentsPage.jsx';
import RedirectionAssiette from './components/recipes/RedirectionAssiette.jsx';
import RecetteFormPage from './pages/recipes/RecetteFormPage.jsx';
import RecettePage from './pages/recipes/RecettePage.jsx';
import RecettesPage from './pages/recipes/RecettesPage.jsx';
import NotFoundPage from './pages/not-found/NotFoundPage.jsx';
import PlanningPage from './pages/planning/PlanningPage.jsx';
import PlanningsPartagesPage from './pages/planning/PlanningsPartagesPage.jsx';
import ReglagesPlanningPage from './pages/planning/ReglagesPlanningPage.jsx';
import AdminPage from './pages/admin/AdminPage.jsx';
import CorrectionsPage from './pages/admin/CorrectionsPage.jsx';
import EtiquettesAdminPage from './pages/admin/EtiquettesAdminPage.jsx';
import ProfilePage from './pages/profile/ProfilePage.jsx';

// Écrans qui prennent toute la largeur à côté du menu sur PC (voir Layout.jsx).
const PLEINE_LARGEUR = { pleineLargeur: true };
// Formulaires de recette et d'assiette : pleine largeur, et la barre du bas (total + Enregistrer) remplace les onglets
const FORMULAIRE = { pleineLargeur: true, sansOnglets: true };

// Toutes les pages de l'application. Ajouter une route = ajouter une entrée dans children.
// SessionProvider est à la racine : toute l'appli sait qui est connecté.
export const routes = [
  {
    element: <SessionProvider />,
    children: [
      // Écrans publics (déjà connecté : on file vers l'appli)
      {
        element: <RedirectIfAuth />,
        children: [
          {
            element: <AuthLayout />,
            children: [
              { path: '/connexion', element: <LoginPage /> },
              { path: '/inscription', element: <RegisterPage /> },
              { path: '/mot-de-passe-oublie', element: <ForgotPasswordPage /> },
            ],
          },
        ],
      },
      // Le lien reçu par e-mail marche connecté ou non
      {
        element: <AuthLayout />,
        children: [{ path: '/mot-de-passe', element: <ResetPasswordPage /> }],
      },
      // Écrans connectés
      {
        element: <RequireAuth />,
        children: [
          {
            element: <Layout />,
            children: [
              { path: '/', element: <Navigate to="/recettes" replace /> },
              { path: '/recettes', element: <RecettesPage /> },
              { path: '/recettes/importer', element: <RecettesPage mode="importer" /> },
              { path: '/recettes/nouveau', element: <RecetteFormPage />, handle: FORMULAIRE },
              { path: '/recettes/:id', element: <RecettePage /> },
              {
                path: '/recettes/:id/modifier',
                element: <RecetteFormPage />,
                handle: FORMULAIRE,
              },
              { path: '/assiettes', element: <RecettesPage kind="idea" /> },
              {
                path: '/assiettes/nouveau',
                element: <RecetteFormPage kind="idea" />,
                handle: FORMULAIRE,
              },
              { path: '/assiettes/:id', element: <RecettePage kind="idea" /> },
              {
                path: '/assiettes/:id/modifier',
                element: <RecetteFormPage kind="idea" />,
                handle: FORMULAIRE,
              },
              // Ancien nom des assiettes : les anciennes adresses renvoient vers les nouvelles
              { path: '/idees/*', element: <RedirectionAssiette /> },
              { path: '/idees', element: <RedirectionAssiette /> },
              { path: '/planning', element: <PlanningPage />, handle: PLEINE_LARGEUR },
              { path: '/planning/reglages', element: <ReglagesPlanningPage /> },
              { path: '/planning/partages', element: <PlanningsPartagesPage /> },
              { path: '/planning/partages/:userId', element: <PlanningPage partage /> },
              { path: '/aliments', element: <AlimentsPage /> },
              { path: '/aliments/nouveau', element: <AlimentFormPage /> },
              { path: '/aliments/:id', element: <AlimentPage /> },
              { path: '/aliments/:id/modifier', element: <AlimentFormPage /> },
              { path: '/profil', element: <ProfilePage /> },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
      // Administration (réservée aux admins)
      {
        element: <RequireAuth admin />,
        children: [
          {
            element: <Layout />,
            children: [
              { path: '/admin', element: <AdminPage /> },
              { path: '/admin/etiquettes', element: <EtiquettesAdminPage /> },
              { path: '/admin/corrections', element: <CorrectionsPage /> },
            ],
          },
        ],
      },
    ],
  },
];

export const router = createBrowserRouter(routes);
