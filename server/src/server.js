import app from './app.js';
import { env } from './config/env.js';

// Express 5 appelle ce callback aussi en cas d'échec (port déjà pris, etc.)
app.listen(env.PORT, (erreur) => {
  if (erreur) {
    if (erreur.code === 'EADDRINUSE') {
      console.error(`Port ${env.PORT} déjà utilisé : une autre API tourne sans doute déjà.`);
    } else {
      console.error("Impossible de démarrer l'API :", erreur);
    }
    process.exit(1);
  }
  console.log(`API démarrée sur http://localhost:${env.PORT}`);
});
