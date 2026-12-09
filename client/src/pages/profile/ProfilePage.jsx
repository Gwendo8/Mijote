import { useState } from 'react';
import { Lock, LogOut, MonitorSmartphone, SunMoon } from 'lucide-react';
import EnTetePage from '../../components/layout/EnTetePage.jsx';
import Anneau from '../../components/ui/Anneau.jsx';
import Bouton from '../../components/ui/Bouton.jsx';
import Confirmation from '../../components/ui/Confirmation.jsx';
import Fenetre from '../../components/ui/Fenetre.jsx';
import MessageErreur from '../../components/ui/MessageErreur.jsx';
import Puce from '../../components/ui/Puce.jsx';
import { useLogout } from '../../hooks/auth/useLogout.js';
import { useSession } from '../../hooks/auth/useSession.js';
import { useIsDesktop } from '../../hooks/layout/useIsDesktop.js';
import { useTheme } from '../../hooks/theme/useTheme.js';
import { fullName } from '../../utils/names.js';
import DeleteAccount from './DeleteAccount.jsx';
import InfosForm from './InfosForm.jsx';
import Ligne from './Ligne.jsx';
import PasswordForm from './PasswordForm.jsx';

const THEME_LABELS = { auto: 'Automatique', light: 'Clair', dark: 'Sombre' };
const THEME_AIDE = {
  auto: 'Automatique : suit le réglage de ton appareil.',
  light: 'Clair : fond clair en toute circonstance.',
  dark: 'Sombre : fond sombre en toute circonstance.',
};

// Ce qu'ouvre chaque ligne : une feuille du bas sur téléphone, le panneau de droite sur PC.
const TITRES = {
  infos: 'Modifier mes infos',
  'mot-de-passe': 'Changer le mot de passe',
  appareils: 'Déconnecter mes appareils',
  theme: 'Thème',
};

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Mon compte (maquette design/variantes/20-mon-compte-mix.html, choisie le 2026-12-08) : l'en-tête de profil
// (initiales dans l'anneau), puis des groupes de lignes « libellé, valeur, chevron » sans pointillés.
// Téléphone : une ligne ouvre une feuille du bas. PC : la liste à gauche, la ligne choisie s'ouvre à droite.
export default function ProfilePage() {
  const { user } = useSession();
  const isDesktop = useIsDesktop();
  // Un seul état pour la ligne « Thème » et le choix ouvert : sinon la ligne garde l'ancien thème
  const [theme, setTheme] = useTheme();
  const [ouvert, setOuvert] = useState(null);
  const [notice, setNotice] = useState('');
  const logout = useLogout(false);
  const nomManquant = !user.lastName?.trim();
  // Sur PC le panneau de droite n'est jamais vide : « Mes infos » par défaut
  const choisi = isDesktop ? (ouvert ?? 'infos') : ouvert;

  function ouvrir(section) {
    setNotice('');
    setOuvert(section);
  }

  function saved(message) {
    setNotice(message);
    if (!isDesktop) setOuvert(null);
  }

  const liste = (
    <div className="space-y-4">
      <EnTeteProfil user={user} />
      <Groupe titre="Mes infos">
        <Ligne
          libelle="Prénom"
          valeur={user.firstName}
          choisie={isDesktop && choisi === 'infos'}
          onClick={() => ouvrir('infos')}
        />
        <Ligne
          libelle="Nom"
          valeur={nomManquant ? 'à compléter' : user.lastName}
          choisie={isDesktop && choisi === 'infos'}
          onClick={() => ouvrir('infos')}
        />
        <Ligne
          libelle="E-mail"
          valeur={user.email}
          choisie={isDesktop && choisi === 'infos'}
          onClick={() => ouvrir('infos')}
        />
      </Groupe>
      {nomManquant && (
        <p className="-mt-2 px-1 text-ui text-encre-2">
          Ton nom manque : il s’affiche aux personnes avec qui tu partages.
        </p>
      )}
      <Groupe titre="Sécurité">
        <Ligne
          icone={Lock}
          libelle="Mot de passe"
          choisie={choisi === 'mot-de-passe' && isDesktop}
          onClick={() => ouvrir('mot-de-passe')}
        />
        <Ligne
          icone={MonitorSmartphone}
          libelle="Déconnecter mes appareils"
          choisie={choisi === 'appareils' && isDesktop}
          onClick={() => ouvrir('appareils')}
        />
      </Groupe>
      <Groupe titre="Affichage">
        <Ligne
          icone={SunMoon}
          libelle="Thème"
          valeur={THEME_LABELS[theme]}
          choisie={choisi === 'theme' && isDesktop}
          onClick={() => ouvrir('theme')}
        />
      </Groupe>
      <div>
        <Groupe>
          <Ligne
            icone={LogOut}
            libelle={logout.pending ? 'Déconnexion…' : 'Se déconnecter'}
            fort
            chevron={false}
            disabled={logout.pending}
            onClick={logout.run}
          />
          <DeleteAccount />
        </Groupe>
        <p className="mt-1.5 px-1 text-ui leading-[1.5] text-encre-2">
          Supprimer ton compte efface pour de bon tes recettes, assiettes, aliments perso et ton
          planning. Les copies faites par d’autres restent chez eux.
        </p>
        <div className="mt-2">
          <MessageErreur>{logout.error}</MessageErreur>
        </div>
      </div>
    </div>
  );

  // Commit et heure de construction : pour vérifier qu'un téléphone a bien la dernière mise à jour
  const version = (
    <p className="font-text text-ui text-encre-2">Version {import.meta.env.VITE_APP_VERSION}</p>
  );

  return (
    <div>
      <EnTetePage titre="Mon compte" retour />
      {notice && (
        <div className="mb-4">
          <Confirmation>{notice}</Confirmation>
        </div>
      )}
      {isDesktop ? (
        <div className="grid grid-cols-[420px_minmax(0,640px)] items-start gap-7">
          {liste}
          <div className="space-y-3">
            <section aria-labelledby="panneau-compte" className="rounded-panneau bg-surface p-6">
              <h2 id="panneau-compte" className="mb-4 text-[20px] font-extrabold tracking-tight">
                {TITRES[choisi]}
              </h2>
              <ContenuSection
                section={choisi}
                enLigne
                onSaved={saved}
                theme={theme}
                setTheme={setTheme}
              />
            </section>
            {version}
          </div>
        </div>
      ) : (
        <>
          {liste}
          <div className="mt-6 text-center">{version}</div>
          {ouvert && (
            <Fenetre titre={TITRES[ouvert]} onClose={() => setOuvert(null)}>
              <ContenuSection section={ouvert} onSaved={saved} theme={theme} setTheme={setTheme} />
            </Fenetre>
          )}
        </>
      )}
    </div>
  );
}

// En-tête de profil : les initiales dans l'anneau de Mijote, le nom complet, l'e-mail et la date d'arrivée.
function EnTeteProfil({ user }) {
  const taille = 84;
  const initiales = [user.firstName, user.lastName]
    .map((part) => (part ?? '').trim().charAt(0))
    .join('')
    .toUpperCase();
  return (
    <div className="flex flex-col items-center gap-2 rounded-panneau bg-surface px-4 py-4.5 text-center">
      <div className="relative">
        <Anneau
          centre="vide"
          kcal={0}
          partages={{ proteins: 34, carbs: 33, fats: 33 }}
          taille={taille}
        />
        <span
          aria-hidden="true"
          className="absolute grid place-items-center rounded-full bg-tomate-clair text-[24px] font-extrabold tracking-tight text-tomate-fonce"
          style={{ inset: taille * 0.145 }}
        >
          {initiales}
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-[20px] leading-tight font-extrabold tracking-tight">{fullName(user)}</p>
        <p className="mt-0.5 text-ui break-all text-encre-2">{user.email}</p>
        <p className="text-mention text-encre-2">
          sur Mijote depuis le {formatDate(user.createdAt)}
        </p>
      </div>
    </div>
  );
}

// Un groupe de lignes dans une carte blanche, avec son petit titre gris.
function Groupe({ titre, children }) {
  return (
    <div>
      {titre && <h2 className="mb-1.5 px-1 text-[13px] font-semibold text-encre-2">{titre}</h2>}
      <ul className="overflow-hidden rounded-carte bg-surface">{children}</ul>
    </div>
  );
}

// Ce qui s'ouvre pour une ligne (feuille du bas sur téléphone, panneau de droite sur PC).
function ContenuSection({ section, enLigne = false, onSaved, theme, setTheme }) {
  if (section === 'infos') return <InfosForm enLigne={enLigne} onSaved={onSaved} />;
  if (section === 'mot-de-passe') return <PasswordForm enLigne={enLigne} onSaved={onSaved} />;
  if (section === 'appareils') return <DeconnexionPartout />;
  return <ChoixTheme theme={theme} setTheme={setTheme} />;
}

// Thème clair, sombre ou automatique, gardé sur l'appareil.
function ChoixTheme({ theme, setTheme }) {
  return (
    <div>
      <div role="group" aria-label="Thème de l’appli" className="grid grid-cols-3 gap-2">
        {Object.entries(THEME_LABELS).map(([value, label]) => (
          <Puce key={value} actif={theme === value} onClick={() => setTheme(value)}>
            {label}
          </Puce>
        ))}
      </div>
      <p className="mt-3 font-text text-ui text-encre-2">{THEME_AIDE[theme]}</p>
    </div>
  );
}

// Déconnexion de tous les appareils, celui-ci compris (téléphone perdu, ordinateur prêté…).
function DeconnexionPartout() {
  const logoutAll = useLogout(true);
  return (
    <div>
      <p className="mb-4 font-text text-lecture leading-[1.55]">
        Mijote se ferme sur tous tes appareils, celui-ci compris : utile si tu as perdu un téléphone
        ou utilisé un ordinateur prêté. Il faudra te reconnecter partout.
      </p>
      <MessageErreur>{logoutAll.error}</MessageErreur>
      <Bouton
        type="noir"
        pending={logoutAll.pending}
        pendingLabel="Déconnexion…"
        onClick={logoutAll.run}
        className="mt-2 w-full lg:w-auto"
      >
        <LogOut size={16} strokeWidth={1.8} aria-hidden="true" />
        Me déconnecter de tous les appareils
      </Bouton>
    </div>
  );
}
