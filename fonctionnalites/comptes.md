# Comptes (invitations, connexion, mot de passe oublié, admin, suppression)

Statut : back fait (blocs 1 et 2 : connexion, sessions, inscription, mot de passe oublié, `/api/me`, admin : comptes, invitations, réglages, étiquettes, recherche de personnes) ; front fait pour connexion, inscription, mots de passe et profil (bloc 1, voir « Socle client ») ; écrans admin faits (bloc 6, 2026-12-03 : lint, build et 334 tests du client verts ; vus par Claude dans le navigateur avec la vraie API sur le compte démo passé admin, en 1 440 px (comptes, étiquettes, corrections) et 390 px (comptes, confirmation de suppression ouverte puis annulée). Pas vus avec des données : étiquettes et corrections (listes vides dans la base de dev), invitation en attente, « Voir plus » (2 comptes seulement))

- Front admin (bloc 6) : `pages/admin/{AdminPage,EtiquettesAdminPage,CorrectionsPage}.jsx` (`/admin` : inscription libre + invitations + comptes ; `/admin/etiquettes` ; `/admin/corrections`), `components/admin/{NavAdmin,InscriptionLibre,Invitations,Comptes,ListeComptes,ActionsCompte,Etiquettes,ListeCorrections}.jsx`, `components/ui/Interrupteur.jsx`, `services/admin/adminService.js`, `hooks/admin/{useAdminData,useAdminActions}.js`, `hooks/common/usePagedList.js` (« Voir plus »), `schemas/admin.js` (dont la liste d'étiquettes proposées) ; test : `pages/admin/AdminPages.test.jsx`, `services/admin/adminService.test.js`.
- Choix de l'utilisatrice (2026-12-03) : trois écrans avec une barre de puces ; actions d'un compte écrites dans la ligne (« Passer admin » / « Retirer le rôle d'admin », « Envoyer un lien », « Supprimer »), chacune avec sa confirmation `DialogueConfirmation` (comme Platine), la suppression annonce les N recettes ; aucune action sur son propre compte (« C'est toi ») ; confirmation seulement pour OUVRIR l'inscription libre ; bouton « Ajouter les étiquettes proposées » si la liste est vide (9 POST à la suite) ; flèches monter/descendre pour l'ordre des étiquettes ; « Voir plus » (comptes, corrections) ; accès téléphone inchangé (Mon compte > Liens > Administration), PC : menu latéral.

- Contrat : `API.md` (sections 1 à 3)
- Admin : `server/src/routes/admin.routes.js` (tout `/api/admin`, réservé aux admins) ; `GET /api/tags` : `tags.routes.js` ; `GET /api/users/search` : `users.routes.js` ; logique : `server/src/services/{admin-users,invitations,tags,settings,users}.service.js` ; accès base : `repositories/{tags}.repository.js` et les fonctions ajoutées à `users`, `invitations`, `settings`
- Routes : `server/src/routes/{auth,me,settings}.routes.js` ; schémas Zod : `server/src/schemas/{auth,me}.schema.js`
- Logique : `server/src/services/{auth,me,session,emails}.service.js` / `emails.js` ; accès base : `server/src/repositories/{users,sessions,invitations,password-reset-tokens,settings,meal-slots}.repository.js`
- Socle : `server/src/middlewares/{auth,rateLimits}.js` (cookie `mijote_session`, session en base), `server/src/utils/{password,tokens}.js` (scrypt, jetons), `server/src/integrations/mailer.js` (Brevo ou terminal)
- Lien « mot de passe oublié » : `GET /api/auth/reset-password/:token` (e-mail + date de fin) ; invitation : `GET /api/auth/invitations/:token` renvoie aussi `expiresAt`
- Premier compte admin : `server/scripts/create-admin.js` (`npm run admin:create -- email "Prénom" "Nom"`)
- Tests : `server/tests/integration/{auth,me,admin,admin-email}.test.js`, `server/tests/unit/password-rules.test.js`, outils `server/tests/helpers.js`

## Décisions

- 2026-11-19 — Comptes sur invitation, avec un réglage pour ouvrir l'inscription plus tard, car l'appli pourra être ouverte au public.
- 2026-11-19 — Réinitialisation par l'admin = un lien envoyé à la personne (l'admin ne connaît jamais le mot de passe).
- 2026-11-20 — Session : une ligne par appareil dans `sessions` (empreinte du jeton seulement), cookie httpOnly valable 6 mois et prolongé à chaque visite, comme Platine pour tout ce qui se voit. « Se déconnecter » ne ferme que l'appareil en cours, « Me déconnecter partout » ferme tout. Pourquoi : Platine déconnecte tous les appareils d'un coup (son « option B », notée dans `platine/SUITE.md`, à reprendre depuis Mijote une fois testée).
- 2026-11-20 — Prénom et nom séparés comme Platine (`first_name` + `last_name`, 100 caractères, obligatoires) à la place de `display_name`. Les comptes existants gardent leur ancien nom en prénom et un nom vide. Affichage côté appli : les autres en « Prénom Nom », soi-même par le prénom.

## Pièges

- Suppression d'un compte (par lui-même ou par l'admin) : `usersRepository.remove` dans `me.service.js` et `admin-users.service.js` ; le bloc 3 devra y effacer les photos des recettes avant.
- Sessions : un cookie = une ligne de `sessions` (empreinte SHA-256 du jeton). Valable 6 mois, prolongée au plus une fois par jour. Supprimer un compte supprime ses sessions par cascade de la base, mais pas ses fichiers : le bloc 3 (photos) devra effacer les photos des recettes du compte avant `usersRepository.remove`.
- « Mot de passe oublié » répond `204` même si l'e-mail ne part pas (échec noté dans le journal du serveur) : on ne doit pas pouvoir deviner qui a un compte. Connexion : même délai et même message pour une adresse inconnue.
- E-mails Brevo envoyés avec une adresse Gmail : risque d'arriver en indésirables tant qu'il n'y a pas de nom de domaine à soi.
