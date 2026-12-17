# Audit et tests de bout en bout

Statut : premier audit complet fait le 2026-12-09 (0 critique, 1 important, 13 mineurs, 6 suggestions). M-2 (cache) réglé le 2026-12-09, vérifié en prod avec curl le 2026-12-15 ; I-1 (en-têtes de sécurité) corrigé le 2026-12-16, en ligne sur dev (en-têtes vérifiés avec curl ; scan, mode sombre et import essayés par l'utilisatrice sur son téléphone), pas encore en prod ; le reste « à corriger »

- Rapport : `AUDIT.md` (racine) ; les audits suivants rangeront l'ancien dans `audits/AAAA-MM-JJ-<sujet>.md`
- Tests de bout en bout : `npm run test:e2e` à la racine (`@playwright/test`, Chromium téléchargé par `npx playwright install chromium`) ; configuration `playwright.config.js` (API sur la base de test, port 3101 ; front port 5181 avec `API_PROXY_TARGET`) ; `e2e/global-setup.js` → `e2e/prepare-db.mjs` (refuse une base qui ne finit pas par `_test`, migre, vide, crée Julie, Tom et un aliment, données dans `e2e/donnees.mjs`) ; outils `e2e/outils.js` ; parcours `e2e/{connexion,recette,planning,partage}.spec.js` ; `e2e/package.json` met le dossier en modules ES (`import.meta`). Résultats dans `test-results/` (ignoré par git).
- Piège : ne pas lancer `npm run test:e2e` en même temps que `npm test` du serveur, ils vident la même base `mijote_test`.
