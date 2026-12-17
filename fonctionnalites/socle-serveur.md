# Socle serveur (santé de l'API)

Statut : faite

- `server/src/app.js`, `server/src/server.js`, `server/src/routes/health.routes.js`, `server/src/controllers/health.controller.js`
- Erreurs : `server/src/middlewares/errorHandler.js` (dernier middleware, réponse JSON, `Retry-After`) ; en production, une `HttpError` (`utils/HttpError.js`) garde sa phrase même en 5xx, seul un plantage imprévu devient « Erreur serveur ». Tests : `server/tests/unit/error-handler.test.js`.
- Piège (2026-12-16) : Cloudflare, devant le site, remplace la réponse d'un 502 par sa propre page d'erreur (plan gratuit ; laisser passer la réponse du serveur est réservé à Enterprise), et le front n'a plus la phrase. Les pannes d'un service extérieur (Open Food Facts, e-mail, page à importer) répondent donc `424` ; le front affiche la phrase du serveur pour ce code (`client/src/utils/errorMessage.js`). Confirmé le 2026-12-16 : après le passage en 424, l'utilisatrice voit le vrai message sur dev (lien SharkNinja, téléphone).

## Pièges

- Express 5 : `app.listen` appelle son callback même quand le démarrage échoue (port déjà pris), avec l'erreur en paramètre. `server/src/server.js` la teste ; sinon « API démarrée » s'affiche et le processus s'arrête aussitôt. Port 3000 pris = un ancien `npm run dev` tourne encore (lancé en arrière-plan par une session Claude, par exemple).
