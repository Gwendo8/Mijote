# Audit de Mijote

**Date** : 2026-12-09 · **Périmètre** : audit complet (sécurité, cohérence, qualité, tests, performance, accessibilité) + 4 parcours de bout en bout · **Auditeur** : `ia-kit:auditeur`

## Résumé

Le projet est en bon état. Aucun problème critique : chaque route qui touche une donnée vérifie les droits (et pas seulement la connexion), toutes les entrées passent par `validate`, les requêtes SQL écrites à la main n'utilisent que des valeurs échappées ou converties en nombre, les mots de passe sont hachés avec scrypt, les sessions et jetons ne sont stockés qu'en empreinte. Les tests sont solides (serveur 357 tests, 97 % des lignes ; client 375 tests, 92 %), le lint est vert des deux côtés, et les 4 parcours de bout en bout passent.

Les points à reprendre sont surtout du réglage : le site servi par Caddy n'envoie **aucun en-tête de sécurité ni de cache** (seul point classé important), un gros fichier JavaScript unique, quelques écarts de rangement dans le front, des documents un peu en retard sur le code.

- 🔴 Critique : 0
- 🟠 Important : 1
- 🟡 Mineur : 13
- 💡 Suggestion : 6

État des lieux lancé (rien modifié) : `npm run lint` vert (client et serveur) ; `npm run test:coverage` : serveur 20 fichiers / 357 tests verts (97,3 % instructions, 89,5 % branches), client 36 fichiers / 375 tests verts (90 % instructions, 86,3 % branches) ; `npm audit` : serveur 8 alertes (1 critique, 7 modérées), client 2 (1 critique, 1 faible), voir M-8 ; `npm run build` (client) vert.

## 🟠 Important

### I-1 — Le site (front) n'envoie aucun en-tête de sécurité ni de cache

- **Ce qui ne va pas** : `client/Caddyfile` sert les fichiers sans aucun en-tête. Vérifié le 2026-12-09 sur `https://dev-mijote.gwendo.fr/connexion` (curl) : ni `Content-Security-Policy`, ni `X-Frame-Options` / `frame-ancestors`, ni `X-Content-Type-Options`, ni `Strict-Transport-Security`, ni `Cache-Control`. L'API, elle, les a (helmet : CSP, HSTS, `frame-ancestors 'self'`, vérifié sur `/api/health`).
- **Où** : `client/Caddyfile:3-8`.
- **Pourquoi c'est un problème** : sans `frame-ancestors`, n'importe quel site peut afficher Mijote dans un cadre invisible et faire cliquer la personne connectée à son insu (« détournement de clic ») : par exemple lui faire passer une recette en « Tout le monde » ou ouvrir l'inscription si c'est l'admin. Sans CSP, une faille d'injection future dans le front aurait le champ libre. C'est le seul endroit de l'appli où la protection manque, et la correction tient en quelques lignes.
- **Correction proposée** : dans le bloc `:80` du Caddyfile, ajouter un bloc `header` : `Content-Security-Policy` (au minimum `frame-ancestors 'none'; object-src 'none'; base-uri 'self'`, puis `default-src 'self'` en vérifiant que les polices, les images d'import par lien et le scan marchent encore), `X-Content-Type-Options nosniff`, `Referrer-Policy strict-origin-when-cross-origin`, `Strict-Transport-Security "max-age=31536000"`. Voir aussi M-2 pour le cache, dans le même fichier.
- **Agent responsable** : `front` (fichier du client), à vérifier ensuite sur le serveur dev.
- **Statut** : corrigé le 2026-12-16 (`client/Caddyfile`, `client/public/theme.js`, `client/src/schemas/config.js`), vérifié en local puis sur dev (2026-12-16), pas encore en prod.

## 🟡 Mineur

### M-1 — `npm run db:migrate:test` ne marche pas sous Windows

- **Ce qui ne va pas** : le script s'écrit `NODE_ENV=test sequelize-cli db:migrate`. Sous Windows, npm lance les scripts avec `cmd`, qui ne comprend pas cette syntaxe : « 'NODE_ENV' n'est pas reconnu… » (reproduit le 2026-12-09).
- **Où** : `server/package.json`, script `db:migrate:test`.
- **Pourquoi** : la commande documentée pour préparer la base de test échoue sur le PC (elle marche sur le Mac). `npm test` n'est pas touché : son `pretest` passe par `scripts/db-migrate-test.js`.
- **Correction proposée** : `"db:migrate:test": "node scripts/db-migrate-test.js"` (le script pose déjà `NODE_ENV=test` lui-même).
- **Agent** : `back` · **Statut** : à corriger.

### M-2 — Pas de cache pour les fichiers du site

- **Ce qui ne va pas** : aucun `Cache-Control` sur les fichiers de `/assets/` (noms avec empreinte, donc jamais modifiés). Lighthouse (page de connexion du serveur dev, 2026-12-09) estime 314 Kio à économiser à chaque visite.
- **Où** : `client/Caddyfile`.
- **Pourquoi** : sur le téléphone, chaque ouverture peut retélécharger tout le JavaScript (687 Ko) au lieu de le garder ; plus lent en 4G et pour la future PWA hors ligne.
- **Correction proposée** : `@assets path /assets/*` + `header @assets Cache-Control "public, max-age=31536000, immutable"`, et `Cache-Control: no-cache` sur `index.html` (pour recevoir tout de suite une nouvelle version).
- **Agent** : `front` · **Statut** : corrigé le 2026-12-09 (688c47b), vérifié en prod avec curl le 2026-12-15.

### M-3 — Tout le front dans un seul fichier JavaScript de 687 Ko

- **Ce qui ne va pas** : `npm run build` produit `index-….js` de 686,8 Ko (200 Ko compressé) et Vite prévient « Some chunks are larger than 500 kB ». Seul le lecteur de code-barres (`@zxing`) est chargé à part.
- **Où** : `client/src/router.jsx` (toutes les pages importées directement).
- **Pourquoi** : la page de connexion charge aussi l'admin, le planning, les formulaires… Mesure Lighthouse : encore 100 en performance sur la connexion, donc pas urgent, mais Lighthouse note 137 Kio de JavaScript inutilisé et ça grossira avec chaque écran.
- **Correction proposée** : charger les écrans à la demande (`lazy` de React Router ou `React.lazy`) au moins pour l'admin, le planning et les formulaires de recette.
- **Agent** : `front` · **Statut** : à corriger.

### M-4 — Un composant appelle l'API lui-même et avale les erreurs

- **Ce qui ne va pas** : `FenetreAliment.jsx` importe `searchFoods` et `getFood` et les appelle directement, avec `.catch(() => [])` / `.catch(() => null)`.
- **Où** : `client/src/components/recipes/FenetreAliment.jsx:4`, `:40-42`, `:50`.
- **Pourquoi** : la règle du projet (`client/README.md`) veut les appels dans un hook ; ici, si l'API ne répond pas pendant « Compléter les calories », l'erreur disparaît sans message et un second aliment du même nom peut être proposé à la création (le serveur le refusera alors avec « Tu as déjà un aliment qui s'appelle… », ce qui est déroutant).
- **Correction proposée** : un petit hook (par exemple dans `hooks/foods/`) qui expose « chercher mon aliment de ce nom » et « relire l'aliment », avec état d'erreur affiché.
- **Agent** : `front` · **Statut** : à corriger.

### M-5 — Couleurs d'ombre écrites en dur

- **Ce qui ne va pas** : `rgb(28_34_48/…)` en dur dans 4 ombres.
- **Où** : `client/src/components/foods/ApercuAliment.jsx:47`, `client/src/components/recipes/ApercuRecette.jsx:48`, `client/src/components/recipes/QuestionAliment.jsx:23`, `client/src/pages/recipes/RecettesPage.jsx:272`.
- **Pourquoi** : `DESIGN.md` veut des couleurs par variable de thème. Ces ombres ne suivent pas le thème sombre (même teinte dans les deux thèmes, rendu non regardé) ; un changement de teinte devra être fait à 4 endroits.
- **Correction proposée** : une variable d'ombre dans `index.css` (claire et sombre) et une classe ou valeur `shadow-…` qui l'utilise. Le blanc de la zone caméra du scan (`FenetreScan.jsx:159`, `ZoneCamera.jsx:20,23`) est posé sur la vidéo : il peut rester.
- **Agent** : `front` · **Statut** : à corriger.

### M-6 — Boutons-liens trop bas pour le doigt sur téléphone

- **Ce qui ne va pas** : mesurés à 390 px dans le navigateur, ces boutons font 20 px de haut : « Ajouter une description (ou un lien) » (`FormulaireRecette.jsx:364`), « Coller toute une liste » (`LignesIngredients.jsx:85`), « Corriger les calories à la main » (`CorrectionALaMain.jsx:15`), et le lien « Plannings partagés avec moi » (`PlanningPage.jsx:106`).
- **Pourquoi** : en dessous de 24 px (minimum WCAG 2.2) et loin des 44 px visés par `DESIGN.md`, on rate facilement la cible, surtout au pouce.
- **Correction proposée** : garder l'aspect de lien mais donner une zone de clic de 44 px de haut (`min-h-11` + `inline-flex items-center`, ou un remplissage vertical).
- **Agent** : `front` · **Statut** : à corriger.

### M-7 — Deux routes qui font travailler le serveur sans compteur dédié

- **Ce qui ne va pas** : `POST /api/recipes` accepte `photoUrl` et télécharge alors l'image (jusqu'à 10 Mo) puis la réduit avec sharp ; `PUT /api/recipes/:id/photo` réduit l'image envoyée. Les deux ne passent que par le compteur général (2 000 requêtes / 15 min), alors que l'import par lien a le sien (`importLimiter`, 20 / min).
- **Où** : `server/src/routes/recipes.routes.js:21` et `:29` ; `server/src/services/recipe-photos.service.js:39-47`.
- **Pourquoi** : un compte (ou une session volée) peut faire télécharger et recompresser des centaines d'images en quelques minutes et occuper le processeur du serveur maison. Risque faible tant que les comptes sont sur invitation.
- **Correction proposée** : un compteur « photos envoyées » (par exemple 30 / 15 min) sur `PUT /photo`, et `importLimiter` (ou le même compteur) quand `POST /api/recipes` contient `photoUrl`.
- **Agent** : `back` · **Statut** : à corriger.

### M-8 — Alertes `npm audit` dans les outils

- **Ce qui ne va pas** : serveur : `cross-spawn` (critique), `glob`, `minimatch`, `js-beautify`, `editorconfig` (outils : `eslint`, `sequelize-cli`) et `uuid` < 11.1.1 via `sequelize` ; client : `cross-spawn` via `eslint`.
- **Pourquoi** : `cross-spawn` ne sert qu'aux outils de développement sur le poste ; la faille de `uuid` ne joue que si on lui passe un tampon (`buf`), ce que Sequelize ne fait pas. Aucun risque réel en production aujourd'hui, mais la liste masquera une vraie alerte un jour.
- **Correction proposée** : `npm audit fix` (sans `--force` : le `--force` proposé ferait redescendre Sequelize en version 3) dans `server/` et `client/`, puis lint et tests.
- **Agent** : `back` (serveur) et `front` (client) · **Statut** : à corriger.

### M-9 — `schema.dbml` ne montre pas les index

- **Ce qui ne va pas** : les colonnes, clés étrangères et `ON DELETE` concordent entre `schema.dbml`, les migrations et les modèles (et les 19 migrations sont appliquées sur la base locale, `db:migrate:status`). Mais le dbml ne déclare que 4 index : les autres (dont les deux index uniques partiels des codes-barres et les vérifications `users_email_lowercase`, `app_settings_single_row`) n'existent que dans les migrations.
- **Où** : `server/src/database/schema.dbml` ; index dans `migrations/20261119150003` à `…150014`, `20261120125705-create-sessions.cjs`, `20261120160000-add-user-food-barcode-unique.cjs`.
- **Pourquoi** : le schéma de référence ne dit pas qu'un code-barres est unique par personne, ni ce qui est indexé ; on peut ajouter un index en double ou oublier une règle.
- **Correction proposée** : ajouter un bloc `indexes` à chaque table du dbml (et les deux `CHECK` en note).
- **Agent** : `bdd` · **Statut** : à corriger.
- **Non vérifié** : la vraie base au-delà de l'état des migrations (pgAdmin n'a pas de mot de passe enregistré, la lecture des colonnes réelles a échoué).

### M-10 — `PROJET.md` se contredit sur les assiettes et l'accès admin

- **Ce qui ne va pas** : la section « Idées de plats » décrit à la fois les adresses `/assiettes` (2026-12-08) et, plus bas, `/idees`, `IdeesPages.test.jsx` (remplacé par `AssiettesPages.test.jsx`) et `basePath(kind)` qui « donne `/recettes` ou `/idees` ». La section « Comptes » dit « accès téléphone inchangé (Mon compte > Liens > Administration) » alors que la partie « Liens » a été retirée le 2026-12-08 (bouton bouclier dans l'en-tête).
- **Où** : `PROJET.md`, sections « Idées de plats » (lignes ~190-198) et « Comptes » (ligne ~112).
- **Pourquoi** : `PROJET.md` est la carte du projet ; une session suivante ouvrira de mauvais fichiers ou croira que `/idees` est encore la vraie adresse.
- **Correction proposée** : réécrire ces lignes à l'état actuel (ou les marquer « avant le 2026-12-08 »).
- **Agent** : `front` · **Statut** : à corriger.

### M-11 — Message « idée de plat » resté côté serveur et client

- **Ce qui ne va pas** : « Une idée de plat doit contenir au moins un aliment avec ses grammes » alors que l'interface dit « assiette » partout. Déjà noté dans `PROJET.md` (« Reste à trancher »).
- **Où** : `server/src/services/recipes.service.js:259`, `client/src/schemas/recipes.js:99-100`.
- **Correction proposée** : « Une assiette doit contenir au moins un aliment avec ses grammes », aux deux endroits en même temps (le front compare le texte).
- **Agent** : `back` et `front` · **Statut** : à corriger.

### M-12 — Page jamais branchée

- **Ce qui ne va pas** : `client/src/pages/placeholder/PlaceholderPage.jsx` n'est importée nulle part (vérifié, et noté dans `PROJET.md`), 0 % de couverture.
- **Correction proposée** : la supprimer (avec son dossier).
- **Agent** : `front` · **Statut** : à corriger.

### M-13 — Quelques parties du front peu testées

- **Ce qui ne va pas** (couverture des lignes) : `components/admin/Etiquettes.jsx` 63 % (renommer, supprimer, monter/descendre), `pages/admin/CorrectionsPage.jsx` 56 %, `hooks/planning/useSemaineEnCours.js` 35 % (talon « Mer. midi » des cartes), `components/recipes/ChampPhoto.jsx` 44 % (choix et retrait de la photo), `hooks/common/usePagedList.js` 66 % (« Voir plus »), `hooks/foods/useCodeScanner.js` 51 %.
- **Pourquoi** : ce sont des actions qui écrivent (étiquettes, photo) ou un calcul affiché sur chaque carte ; une régression passerait inaperçue.
- **Correction proposée** : un test par action manquante dans `AdminPages.test.jsx` et `RecettesPages.test.jsx`, un test unitaire de `useSemaineEnCours`.
- **Agent** : `front` · **Statut** : à corriger.

## 💡 Suggestions

- **S-1 — Mot de passe oublié plus discret** : `forgotPassword` attend l'envoi de l'e-mail seulement quand l'adresse a un compte (`server/src/services/auth.service.js:107-123`) ; la durée de la réponse peut donc trahir qui est inscrit, malgré le même message. Envoyer sans attendre (`sendEmail(...).catch(...)` sans `await`). Agent `back`.
- **S-2 — Recherche de personnes** : tout compte peut lister les noms de tous les comptes, 10 par 10 (`GET /api/users/search`, 2 lettres suffisent). Normal entre proches ; à revoir si l'inscription s'ouvre au public (par exemple ne proposer que les personnes avec qui on a déjà partagé, ou exiger plus de lettres). Agent `back`.
- **S-3 — Changement d'adresse e-mail** : protégé par le mot de passe, mais la nouvelle adresse n'est pas confirmée (`server/src/services/me.service.js:25-33`). Une faute de frappe coupe l'accès au « mot de passe oublié ». Un e-mail de confirmation (ou un avertissement à l'ancienne adresse) éviterait ça. Agent `back`.
- **S-4 — Recherches qui grossiront** : la recherche d'aliments fait un « contient » sans index (`foods.repository.js:30-75`) et `GET /api/foods/choices` relit tous mes ingrédients reliés à chaque appel (`foods.service.js:280-309`). Très bien pour quelques milliers de lignes ; si le cache Open Food Facts grandit, un index `pg_trgm` sur `search_name` et un filtre SQL sur le mot. Agents `bdd` et `back`.
- **S-5 — `API.md`** : `GET /api/health` existe mais n'est pas documentée (toutes les autres routes concordent avec le code et les services du front). Agent `back`.
- **S-6 — Parcours de bout en bout sur téléphone** : les 4 parcours tournent en PC 1 440 px ; ajouter un projet « téléphone » (390 px) dans `playwright.config.js` couvrirait la barre d'onglets et les feuilles du bas. Agent `auditeur`.

## Tests de bout en bout

Commande : `npm run test:e2e` à la racine (Playwright Test, Chromium). La configuration (`playwright.config.js`) démarre l'API sur la base de **test** (`server/.env.test`, port 3101) et le front avec `API_PROXY_TARGET` (port 5181) ; `e2e/global-setup.js` lance `e2e/prepare-db.mjs`, qui refuse toute base dont le nom ne finit pas par `_test`, applique les migrations, vide les tables et crée Julie, Tom et un aliment de départ (`e2e/donnees.mjs`). À ne pas lancer en même temps que `npm test` du serveur (même base).

Résultat du 2026-12-09 : **5 tests, 5 verts** (24 s).

- `e2e/connexion.spec.js` : connexion, puis déconnexion depuis Mon compte (une page connectée renvoie ensuite à la connexion) ; mauvais mot de passe refusé avec son message.
- `e2e/recette.spec.js` : nouvelle recette, « 200 g de riz… » relié à l'aliment par « C'est lequel ? », enregistrée ; calories de la recette = 260 kcal (200 g × 130 kcal/100 g) et calories par part affichées.
- `e2e/planning.spec.js` : depuis la fiche, « Mettre au planning » au midi, puis la recette et ses 260 kcal retrouvées dans la semaine.
- `e2e/partage.spec.js` : Julie partage une recette avec Tom par l'écran de partage ; Tom la voit sans « Modifier » et la copie chez lui ; la recette privée de Julie lui affiche « n'existe pas » et l'API lui répond 404 en lecture comme en modification ; supprimer la recette partagée lui est refusé (403).

## Accessibilité (vrai navigateur)

Vérifié avec le compte démo sur la base locale, à 390 px et 1 440 px, thèmes clair et sombre, sur Recettes, Assiettes, Aliments, Planning, Nouvelle recette, Mon compte et Admin :

- **Contrastes** : chaque texte visible mesuré (calcul WCAG sur les couleurs réelles, avec transparences) : aucun sous 4,5:1 (3:1 pour les grands textes). Seul « Copier ce jour » sort à 3,18:1, mais c'est un bouton désactivé (exclu par la norme).
- **Clavier** : chaque élément focalisable de ces écrans montre un focus visible.
- **Noms** : aucun bouton, lien ou champ sans nom accessible ; une seule balise `h1` par écran ; `lang="fr"`.
- **Taille des cibles** : voir M-6.
- **Lighthouse** (page de connexion du serveur dev, téléphone) : performance 100, accessibilité 100, bonnes pratiques 96 (la seule remarque est l'erreur 401 attendue de `/api/auth/me` avant connexion).

## Ce qui va bien

- **Droits** : lecture d'une recette = la sienne, publique ou partagée (`canSee`, `findVisible`), sinon 404 sans révéler qu'elle existe ; modification = 403 si on la voit sans en être l'autrice ; un aliment perso d'une autre personne n'est lisible que via une recette visible ; un planning partagé se lit semaine par semaine selon les partages, en lecture seule ; l'admin ne peut ni se supprimer ni retirer le dernier admin. Reproduit dans le parcours « Partage et droits ».
- **Entrées** : les 65 routes ont `requireAuth` ou `requireAdmin`, sauf les 8 publiques prévues (santé, réglages publics, connexion, inscription, liens) ; chaque paramètre, requête et corps passe par Zod.
- **SQL** : les rares `literal` n'insèrent que des valeurs passées par `sequelize.escape` ou `Number`.
- **Comptes** : scrypt salé, comparaison en temps constant, faux hachage pour une adresse inconnue, jetons de session et de liens stockés en empreinte SHA-256, cookie `HttpOnly; Secure; SameSite=Lax` (vérifié sur le serveur dev), sessions fermées au changement de mot de passe, limites anti-essais sur la connexion et les e-mails.
- **Photos** : jamais servies par une adresse publique, contrôle des droits à chaque lecture, taille et nombre de pixels limités, clés de stockage confinées au dossier ; import par lien protégé contre les adresses internes (`safeFetch`).
- **Erreurs** : en production l'API répond « Erreur serveur » sans détail technique (le serveur dev tourne bien en production).
- **Cohérence** : `API.md`, routes et services du front concordent (aucun appel sans route, aucune route documentée absente) ; les couches sont respectées (aucun contrôleur qui lit la base, aucun dépôt qui lève une erreur HTTP, aucun appel réseau dans les pages).
- **Tests** : 732 tests unitaires et d'intégration verts, couverture élevée, tests qui vérifient des comportements réels (droits, erreurs, envois annulés).

## Corrections par agent

- `front` : I-1, M-2, M-3, M-4, M-5, M-6, M-8 (client), M-10, M-11 (client), M-12, M-13
- `back` : M-1, M-7, M-8 (serveur), M-11 (serveur), S-1, S-2, S-3, S-4 (filtre), S-5
- `bdd` : M-9, S-4 (index)
- `auditeur` : S-6
