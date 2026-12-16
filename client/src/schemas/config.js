import { z } from 'zod';

// Réglages de Zod, à importer en tout premier dans main.jsx : les schémas sont créés au chargement
// de leurs fichiers, et `jitless` doit être posé avant.

// Messages en français par défaut (filet de sécurité : chaque schéma donne ses propres messages clairs)
z.config(z.locales.fr());
// Sans eval : la politique de sécurité du site (client/Caddyfile) l'interdit, et Zod signalerait
// une violation à chaque page en testant s'il peut s'en servir.
z.config({ jitless: true });
