import { ChevronLeft, ShieldCheck, User, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useSession } from '../../hooks/auth/useSession.js';

const bouton =
  'flex size-bouton shrink-0 items-center justify-center rounded-full bg-tomate-clair font-bold text-tomate-fonce';

// Titre d'un écran connecté. Téléphone : le titre, et à droite le bouton du compte, précédé pour un admin du bouton
// de l'administration (bouclier, à la demande de l'utilisatrice le 2026-12-08 : le lien du profil ne se voyait pas)
// (un titre long, comme « Assiettes », est un peu plus petit pour tenir sur une ligne) (ou, avec `retour`, un bouton retour à gauche ; `retour="fermer"` : une croix, pour un formulaire qu'on quitte). PC : le titre seul, le menu latéral fait le reste.
// Sur un petit téléphone, le titre rétrécit avec l'écran (22 px à 320 px, 32 px dès 470 px) pour laisser la place
// aux boutons ronds (2026-12-16 : « Planning » était caché par le bouton de partage à 320 px). Un titre de plusieurs
// mots passe à la ligne s'il manque encore de place ; un titre d'un seul mot finit par « … » plutôt que de passer
// sous les boutons.
// `children` (recherche, boutons) : à droite du titre. Sur PC, le titre ne rétrécit jamais ; s'il manque de place,
// les boutons passent sur la ligne du dessous, alignés à gauche sous le titre (2026-12-08 : sur un écran de portable, le titre était réduit à « R »).
export default function EnTetePage({ titre, retour = false, children }) {
  const navigate = useNavigate();
  const { user } = useSession();
  return (
    <header className="mb-4 flex flex-wrap items-center justify-between gap-2 lg:mb-5 lg:gap-3">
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
          retour || titre.length > 10
            ? 'text-[clamp(22px,6.8vw,26px)]'
            : 'text-[clamp(22px,6.8vw,32px)]'
        } ${titre.includes(' ') ? '' : 'truncate'} ${children ? 'lg:min-w-fit' : ''}`}
      >
        {titre}
      </h1>
      {children && (
        <div className="flex max-w-full min-w-0 items-center gap-2 lg:gap-3">{children}</div>
      )}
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
