import { ChevronLeft, ShieldCheck, User, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useSession } from '../../hooks/auth/useSession.js';

const bouton =
  'flex size-11 shrink-0 items-center justify-center rounded-full bg-tomate-clair font-bold text-tomate-fonce';

// Titre d'un écran connecté. Téléphone : le titre, et à droite le bouton du compte, précédé pour un admin du bouton
// de l'administration (bouclier, à la demande de l'utilisatrice le 2026-12-08 : le lien du profil ne se voyait pas)
// (un titre long, comme « Idées de plats », est un peu plus petit pour tenir sur une ligne) (ou, avec `retour`, un bouton retour à gauche ; `retour="fermer"` : une croix, pour un formulaire qu'on quitte). PC : le titre seul, le menu latéral fait le reste.
export default function EnTetePage({ titre, retour = false, children }) {
  const navigate = useNavigate();
  const { user } = useSession();
  return (
    <header className="mb-4 flex items-center gap-3 lg:mb-5">
      {retour && (
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label={retour === 'fermer' ? 'Fermer' : 'Retour'}
          className={`${bouton} cursor-pointer lg:hidden`}
        >
          {retour === 'fermer' ? (
            <X size={20} strokeWidth={1.8} aria-hidden="true" />
          ) : (
            <ChevronLeft size={20} strokeWidth={1.8} aria-hidden="true" />
          )}
        </button>
      )}
      <h1
        className={`min-w-0 flex-1 font-extrabold tracking-[-0.025em] lg:text-ecran-pc ${
          retour || titre.length > 10 ? 'text-[26px]' : 'text-ecran'
        }`}
      >
        {titre}
      </h1>
      {children}
      {!retour && user?.role === 'admin' && (
        <Link to="/admin" aria-label="Administration" className={`${bouton} lg:hidden`}>
          <ShieldCheck size={20} strokeWidth={1.8} aria-hidden="true" />
        </Link>
      )}
      {!retour && (
        <Link to="/profil" aria-label="Mon compte" className={`${bouton} lg:hidden`}>
          <User size={20} strokeWidth={1.8} aria-hidden="true" />
        </Link>
      )}
    </header>
  );
}
