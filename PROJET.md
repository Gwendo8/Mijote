# PROJET.md — Mijote

Sommaire du projet : besoin, puis pour chaque fonctionnalité son statut, ses fichiers principaux et le lien vers sa fiche (`fonctionnalites/`), où se trouve tout le détail. Décisions et pièges communs à tout le projet, puis journal. Règle : `regles/projet-md.md` du plugin ia-kit.

## Besoin (cadrage validé le 2026-11-19)

Mijote est une appli web gratuite, sans IA, sur le serveur maison de l'utilisatrice. Pensée d'abord pour le téléphone (installable sur l'écran d'accueil), elle marche aussi sur PC. Elle sert à garder ses recettes au même endroit, à planifier ses repas et à ne plus rechercher sans arrêt les calories des mêmes plats, en particulier pendant une sèche.

**Utilisateurs** : l'utilisatrice et ses proches au début, peut-être tout le monde plus tard.

- Comptes sur invitation, avec un réglage admin pour ouvrir l'inscription libre plus tard.
- Mot de passe oublié par e-mail (Brevo), plus réinitialisation par l'admin. Suppression de compte.
- Admin (l'utilisatrice) : comptes, réglages, seule à corriger les aliments communs.
- Chacun ne modifie que ses propres données ; ce qui lui est partagé, il le voit ou le copie chez lui.

**V1**

1. **Recettes** : perso ou importées par lien (fiche schema.org Recipe des sites de recettes ; TikTok : lien gardé, recette tapée à la main). Photo (importée ou prise au téléphone, réduite automatiquement), nombre de parts ajustable, étiquettes dans une liste fixe, calories et protéines par part si les ingrédients sont reliés à des aliments (sinon « à compléter »), recherche et filtres. Visibilité : privée, partagée avec des personnes choisies, ou visible par tous.
2. **Idées de plats** : sans étapes, aliments + grammes, calories et protéines calculées et corrigeables, étiquettes, même partage que les recettes.
3. **Aliments** : Ciqual chargé en base (calories, protéines, glucides, lipides) ; Open Food Facts pour les produits du commerce, avec scan du code-barres ; aliments personnels de chacun ; corrections des aliments communs réservées à l'admin, valeur d'origine conservée.
4. **Planning de la semaine** : 4 créneaux par défaut (petit-déj, midi, collation, soir), masquables ou complétables par chacun ; on y met une recette, une idée de plat ou un texte libre ; total des calories prévues par jour ; partage en lecture seule.
5. **Liste de courses** générée depuis le planning, en dernier dans la V1 (bascule en V2 si besoin). Les ingrédients sans grammes précis s'affichent tels quels.

**Plus tard (V2)** : journal de ce qu'on mange vraiment (recette ou idée en parts ou en grammes, ou aliment + grammes) et suivi du déficit ; modification d'un planning partagé ; nom de domaine acheté.

**Hébergement** : serveur maison (Ubuntu, Caddy, Node 24, PostgreSQL 18), adresse HTTPS gratuite Tailscale Funnel (2e appli sur 3), e-mails Brevo déjà réglés pour Platine. Voir `~/Documents/serveur-maison/NOTES-SERVEUR.md`. Pas de délai.

## Fonctionnalités

### Socle serveur (santé de l'API)

Statut : faite
Fichiers : `server/src/app.js`, `server/src/server.js`, `server/src/middlewares/`
Fiche : [fonctionnalites/socle-serveur.md](fonctionnalites/socle-serveur.md)

### Socle client (fondations du front, bloc 1)

Statut : faite jusqu'au bloc 6 ; reste le bloc 7 (hors-ligne de la PWA)
Fichiers : `client/src/index.css`, `client/src/services/api.js`, `client/src/components/layout/`, `client/src/components/ui/`, `client/public/manifest.webmanifest`
Fiche : [fonctionnalites/socle-client.md](fonctionnalites/socle-client.md)

### Base de données (schéma, migrations, modèles)

Statut : faite (bases `mijote_test` et `mijote` créées et migrées)
Fichiers : `server/src/database/`, `server/src/models/`
Fiche : [fonctionnalites/base-de-donnees.md](fonctionnalites/base-de-donnees.md)

### Design (style, DESIGN.md, maquettes Figma)

Statut : en cours : habillage « Anneaux et papiers » appliqué à tout le front, reste à voir avec les vraies données
Fichiers : `DESIGN.md`, `design/variantes/12-mixte.html`, `design/ecrans/`
Fiche : [fonctionnalites/design.md](fonctionnalites/design.md)

### Contrat de l'API

Statut : faite (validé par l'utilisatrice le 2026-11-20)
Fichiers : `API.md`
Fiche : [fonctionnalites/contrat-api.md](fonctionnalites/contrat-api.md)

### Comptes (invitations, connexion, mot de passe oublié, admin, suppression)

Statut : back et front faits, écrans admin compris (bloc 6) ; quelques écrans admin pas encore vus avec des données
Fichiers : `server/src/services/{auth,invitations,me,admin-users,session}.service.js`, `client/src/pages/auth/`, `client/src/pages/admin/`, `client/src/components/admin/`
Fiche : [fonctionnalites/comptes.md](fonctionnalites/comptes.md)

### Aliments (Ciqual, Open Food Facts, scan, aliments perso, corrections admin)

Statut : faite (back bloc 2, front bloc 2 ; Ciqual importé)
Fichiers : `server/src/services/{foods,ciqual-import}.service.js`, `server/src/integrations/`, `client/src/pages/foods/`, `client/src/components/foods/`, `client/src/utils/foods.js`
Fiche : [fonctionnalites/aliments.md](fonctionnalites/aliments.md)

### Recettes (création, import par lien, photo, parts, étiquettes, calories, recherche, partage)

Statut : faite (back bloc 3, front bloc 3)
Fichiers : `server/src/services/{recipes,recipe-import,recipe-photos}.service.js`, `client/src/pages/recipes/`, `client/src/components/recipes/`, `client/src/utils/recipes.js`
Fiche : [fonctionnalites/recettes.md](fonctionnalites/recettes.md)

### Idées de plats (« Assiettes » dans l'appli depuis le 2026-12-08)

Statut : faite (même table et mêmes routes que les recettes ; front bloc 4)
Fichiers : `client/src/pages/recipes/`, `client/src/components/recipes/`, `client/src/utils/recipes.js`
Fiche : [fonctionnalites/idees-de-plats.md](fonctionnalites/idees-de-plats.md)

### Planning de la semaine

Statut : back et front faits (blocs 4, 5a, 5b) ; reste un essai sur la vraie API (détail dans la fiche)
Fichiers : `server/src/services/{planning,meal-slots,planning-shares}.service.js`, `client/src/pages/planning/`, `client/src/components/planning/`, `client/src/utils/planning.js`
Fiche : [fonctionnalites/planning.md](fonctionnalites/planning.md)

### Déploiement (serveur maison, sur le modèle de Platine)

Statut : dev en ligne depuis le 2026-12-04 (https://dev-mijote.gwendo.fr), prod depuis le 2026-12-09 (https://mijote.gwendo.fr)
Fichiers : `server/Dockerfile`, `client/Dockerfile`, `client/Caddyfile`, `server/src/config/`
Fiche : [fonctionnalites/deploiement.md](fonctionnalites/deploiement.md)

### Liste de courses

Statut : à faire
Fichiers : aucun pour l'instant
Fiche : [fonctionnalites/liste-de-courses.md](fonctionnalites/liste-de-courses.md)

### Audit et tests de bout en bout

Statut : premier audit fait le 2026-12-09 ; corrections en cours (détail dans la fiche)
Fichiers : `AUDIT.md`, `e2e/`
Fiche : [fonctionnalites/audit.md](fonctionnalites/audit.md)

## Décisions

- 2026-11-19 — Un seul dépôt (mono), stack habituelle ia-kit. Ordre : bdd → design → back → front → auditeur.
- 2026-11-19 — Schéma : recettes et idées de plats dans une seule table `recipes` (colonne `kind`), mais deux boutons, formulaires et listes distincts dans l'appli. Pourquoi : planning, partage, étiquettes et futur journal pointent vers un seul endroit.
- 2026-11-19 — Calories recalculées à chaque affichage (jamais stockées), sauf correction à la main par part (recettes et idées). Case « négligeable » sur l'ingrédient (sel, poivre) : compte pour 0 sans bloquer le calcul.
- 2026-11-19 — Suppression réelle partout, sans corbeille. Supprimer un compte supprime tout ce qu'il possède, y compris ses recettes publiques (les copies faites par d'autres restent). Recette supprimée : les cases du planning gardent son titre en texte libre.
- 2026-11-19 — Pas de seeders : étiquettes saisies par l'admin dans l'écran admin. Liste proposée : Petit-déj, Plat, Dessert, Collation, Végé, Rapide, Batch cooking, Riche en protéines, Léger.
- 2026-11-20 — Recherche sans accents par l'extension `unaccent`, comme Platine, sans colonne normalisée en plus ; elle couvre les titres et le texte des ingrédients.
- 2026-11-20 — Contrat : invitations par l'admin seule, plusieurs admins possibles (au moins un toujours), partage par recherche du nom (sans e-mail), corrections admin sur Ciqual et Open Food Facts, « public » = visible par les comptes connectés, mot de passe comme Platine (8 caractères, un chiffre, un caractère spécial).
- 2026-11-19 — Lecture seule de l'utilisatrice sur les bases : Claude crée et migre seulement `mijote_test` ; la base de dev `mijote` est créée et migrée par l'utilisatrice.

## Pièges

- Scan du code-barres et installation PWA : ne marchent qu'en HTTPS (ou sur localhost en développement).
- Appli sur l'écran d'accueil de l'iPhone : sans manifeste, iOS déduit la zone de l'appli de la page où on l'a ajoutée et remet la barre de Safari dès qu'on en sort. Le manifeste fixe `scope` à `/` ; après un changement de manifeste, supprimer l'icône et la rajouter (iOS garde l'ancien). Icône : l'anneau du logo sur une assiette blanche, fond tomate (même dessin dans `favicon.svg` et les PNG).
- `password_hash` et `token_hash` ne doivent jamais sortir dans une réponse de l'API.

## Journal

- 2026-12-16 — Titre d'écran sur petit téléphone (`client/src/components/layout/EnTetePage.jsx`) : un titre long (plus de 10 caractères, ou avec `retour`) rétrécit aussi avec l'écran (`clamp(22px, 6.8vw, 26px)` au lieu de 26 px fixes). Un titre de plusieurs mots passe à la ligne au lieu d'être coupé ; un titre d'un seul mot garde `truncate` (« … ») plutôt que de passer sous les boutons ronds. Suite du réglage du titre « Planning » caché par le bouton de partage à 320 px (commit 58e7e24) ; raison de ce complément : l'utilisatrice a vu « Modifier la recette » coupé par « … » à 320 px (2026-12-16), causé par le `truncate` ajouté dans 58e7e24. Vérifié au navigateur sur 14 écrans à 320 et 375 px (aucun titre coupé ni chevauché) ; commit b4b6b65.
- 2026-12-16 — Aliments, bouton de création : « Créer » / « Créer un aliment » devient « Nouvel aliment » partout (`client/src/components/foods/MesAliments.jsx`, `client/src/pages/foods/{AlimentsPage,CarnetAliments}.jsx`). Couleur : tomate sur téléphone (dans `MesAliments.jsx`, seul moyen de créer un aliment sur l'écran ; et dans l'état vide du filtre « Mes aliments »), contour sur PC et dans l'état vide du carnet, car le bouton tomate « Nouvel aliment » est déjà en haut de la page (un seul bouton tomate par écran). Raisons écrites dans le code ; origine de la demande : l'utilisatrice (2026-12-16), qui ne voyait pas la différence entre « Créer un aliment » et « Nouvel aliment » ni pourquoi l'un était tomate sur PC et blanc sur téléphone ; solution acceptée le même jour. Vérifié au navigateur (carnet vide et rempli, 1 280, 375 et 320 px). Tests et vérification au navigateur : pas connus lors de cette mise à jour ; pas encore commité.
- 2026-12-16 — Grammes sous l'anneau et répartition de l'anneau d'une recette : une seule règle, `partagesRecette` et `calculComplet` (`client/src/utils/macros.js`), utilisée par `nutritionView` (`utils/recipes.js` : `macros` et `partages`), `FicheRecette`, `ApercuRecette`, `CarteRecette`, `RangeeAssiette` et `ChoixPlat`. Prot., Gluc. et Lip. seulement si calories et protéines viennent du calcul complet ; avec une valeur saisie à la main, seulement les protéines affichées et l'anneau bleu et gris (`proteinOnlyShares`) ; `LegendeMacros` n'écrit pas une valeur inconnue. Origine : l'utilisatrice (2026-12-16), « Prot. 0 g · Gluc. 0 g · Lip. 0 g » sous l'anneau d'une recette à 38 g de protéines saisis à la main (la fiche prenait le calcul des ingrédients, non reliés). Tests : 2 cas dans `utils/recipes.test.js` (398 tests passés). Vérifié au navigateur (fiche à 375 et 320 px, aperçu PC à 1 280 px).
- 2026-12-16 — Anneaux du formulaire de recette : `resume.partages` (`FormulaireRecette.jsx`) donne la répartition aux trois anneaux (photo dans `ChampPhoto`, carte « Par part » sur PC et barre du bas sur téléphone dans `ResumeTotal.jsx`). Avec une saisie à la main : part des protéines en bleu et reste en gris, et la carte PC n'écrit plus « Glucides 0 g » ni « Lipides 0 g » (avant : anneau tout bleu). L'anneau de la photo affiche les calories par part de la saisie en cours (avant : toujours « ? »). Origine : défauts repérés par Claude pendant la revue, corrections acceptées par l'utilisatrice le 2026-12-16. `DESIGN.md` § 5 : retrait de la ligne « Puces : 36 px », qui contredisait la règle des 40 px (accord de l'utilisatrice, 2026-12-16). 398 tests passés ; vérifié au navigateur à 320, 375 et 1 280 px (recette saisie à la main, recette sans calories).
- 2026-12-16 — Boutons photo du formulaire sur téléphone (`client/src/components/recipes/ChampPhoto.jsx`) : « Prendre une photo » / « Choisir une image » deviennent « Appareil » / « Galerie » (noms lus par les lecteurs d'écran inchangés, en `sr-only`). Choix de l'utilisatrice le 2026-12-16 (proposition A, libellés courts plutôt que boutons sous la photo) ; raison : à 320 px les deux libellés passaient sur deux lignes. PC inchangé (« Ajouter une photo » / « Changer la photo »). 398 tests passés ; vérifié au navigateur à 320, 375 et 1 280 px, avec et sans photo, et noms accessibles contrôlés.
- 2026-12-16 — Barre collée en bas du formulaire de recette sur téléphone (`BarreTotale`, `client/src/components/recipes/ResumeTotal.jsx`) : sous 360 px de large, le petit anneau n'est plus affiché (`max-[360px]:hidden`). Raison : « 620 kcal /part » passait sur deux lignes à 320 px (102 px de place, 132 px pour « 1 250 kcal /part »). Choix de l'utilisatrice le 2026-12-16 (solution B, plutôt que « par part » sur la 2e ligne). Piège Tailwind : `max-[Npx]` veut dire « moins de N px ». 398 tests passés ; vérifié au navigateur à 320, 359, 360 et 375 px (620 kcal, et 1 250 kcal avec une ligne « sans … » longue).
- 2026-12-16 — Revue responsive de tous les écrans par Claude, à la demande de l'utilisatrice (« passe sur tous les écrans », elle regarde après) : 20 écrans à 320, 375, 1 024, 1 280 et 1 512 px, aucun défilement horizontal. Corrigé : planning sur téléphone, « Ajouter une ligne » et « Copier ce jour » l'un sous l'autre sous 360 px (le texte dépassait du bouton, `PlanningPage.jsx`) ; icônes des boutons qui ne rétrécissent plus (`Bouton.jsx`, `[&>svg]:shrink-0`) ; onglets de l'admin, marges réduites sous 360 px pour que « Corrections » tienne (`NavAdmin.jsx`) ; Mon compte sur PC, champ E-mail sur toute la largeur du panneau (coupé à « design@m » à 1 024 px, `InfosForm.jsx`) ; formulaire de recette, colonne « Par part » à 300 px entre 1 024 et 1 279 px puis 360 px (« La recette » et « Ajouter une photo » passaient sur deux lignes, `FormulaireRecette.jsx`). Vérifié au navigateur (avant / après) ; lint et 398 tests du client verts. Restent à décider par l'utilisatrice : planning PC à 1 024 px, réglages des créneaux à 320 px, deux libellés longs de l'admin, « 0 g » dans la carte « Par part » d'un formulaire vide.
- 2026-12-16 — Suite de la revue responsive, choix de l'utilisatrice le 2026-12-16 : planning PC, colonne des créneaux à 96 px sous 1 280 px (128 px au-delà) et cases plus serrées, les 7 colonnes sont gardées plutôt que le planning du téléphone (`GrilleSemaine.jsx` ; « Porridg / e… » coupé à 1 024 px) ; réglages des créneaux, sous 360 px les flèches et le crayon passent sous le nom (`CreneauReglage.jsx`) ; admin, libellés courts « Étiquettes proposées » et « Chercher un aliment » (`Etiquettes.jsx`, `CorrectionsPage.jsx`, test adapté) ; formulaire de recette vide, carte « Par part » à « – » au lieu de « 0 g » tant qu'aucune ligne n'est comptée (`FormulaireRecette.jsx`, `ResumeTotal.jsx` : `null` = pas encore calculé, `undefined` = inconnu, ligne cachée). Essayé puis retiré : coupure avec trait d'union (`hyphens-auto`), qui coupait aussi « ba-nane » à 1 180 et 1 280 px. Vérifié au navigateur (planning à 1 024, 1 180, 1 280 et 1 512 px ; réglages à 320, 359, 360 et 375 px ; admin à 320 px ; formulaire vide et avec une ligne à 1 280 px) ; lint et 398 tests du client verts.
- 2026-12-16 — Précision sur la ligne précédente : dans `CreneauReglage.jsx`, les petits boutons (monter, descendre, renommer, supprimer) sont regroupés dans un bloc qui passe en dernier sur toute la largeur sous 360 px (`max-[360px]:order-last max-[360px]:basis-full`, ligne en `flex-wrap`) ; l'interrupteur reste à côté du nom. Dans `AdminPages.test.jsx`, le test des étiquettes proposées cherche le bouton par son nouveau libellé « Étiquettes proposées ». Carte et statuts inchangés (les deux fichiers y figuraient déjà). Modifications préparées, pas encore commitées lors de cette mise à jour.
- 2026-12-16 — Revue responsive close : corrections poussées (commits `ffa7e46` à `785937f`) et vérifiées sur dev par l'utilisatrice le 2026-12-16 (« plutôt clean »), rien à reprendre. Coup d'œil, pas un nouveau tour de toutes les largeurs : un détail vu plus tard à l'usage se note ici.

<!-- ia-kit:synchro arbre=fa2f3d79c9b8c5b5be9d5c69406eba7bb0ee21b6 projet=3fbfa18614513c6c442191c950a669510c4ec143 : point de synchro des hooks ia-kit, ne pas modifier -->
