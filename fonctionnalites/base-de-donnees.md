# Base de données (schéma, migrations, modèles)

Statut : faite (bases `mijote_test` et `mijote` créées et migrées)

- Schéma de référence : `server/src/database/schema.dbml` (diagramme exiDraw « mijote — schéma BDD »)
- Migrations : `server/src/database/migrations/20261119150001-create-users.cjs` à `…150014-create-planning-shares.cjs` (14 tables), puis `20261120140000-split-user-display-name.cjs` (prénom + nom à la place de `display_name`), `20261120125704-enable-unaccent.cjs`, `20261120125705-create-sessions.cjs` (15e table), `20261120125705-add-last-known-values-to-meal-plan-entries.cjs`, `20261218100000-add-piece-to-recipes.cjs` (`recipes.pieces_per_serving` et `piece_name`, facultatives, voir la fiche Recettes)
- Modèles et relations : `server/src/models/*.js`, relations dans `server/src/models/index.js` (dont `Session.js`)
- Tests : `server/tests/models.test.js` (suppressions, unicités, sessions, `unaccent`)
- Tables de la liste de courses (`shopping_lists`, `shopping_list_items`) : dessinées dans le schéma, créées quand on attaquera la fonctionnalité.

## Pièges

- exiDraw refuse de rendre l'aperçu d'un schéma de 16 tables (« Rendu trop long ») : vérifier la mise en page en ouvrant exiDraw. Compte gratuit plein (3 documents sur 3) : mettre à jour le diagramme existant.
