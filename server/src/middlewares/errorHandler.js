import { env } from '../config/env.js';
import { HttpError } from '../utils/HttpError.js';

// Dernier middleware : transforme toute erreur en réponse JSON.
// Une HttpError porte une phrase écrite pour l'utilisateur (« Open Food Facts est surchargé… ») : elle passe
// telle quelle. Un plantage imprévu devient « Erreur serveur » en production, sans détail technique.
// Panne d'un service extérieur : 424 et non 502, car Cloudflare (devant le site) remplace la réponse d'un 502
// par sa propre page d'erreur et la phrase se perd.
// eslint-disable-next-line no-unused-vars -- Express reconnaît ce middleware grâce à ses 4 paramètres
export function errorHandler(err, req, res, next) {
  const status = err.status ?? 500;
  const prevue = err instanceof HttpError;

  if (status >= 500) console.error(err);
  if (err.retryAfter) res.set('Retry-After', String(err.retryAfter));

  res.status(status).json({
    error: {
      message:
        status >= 500 && !prevue && env.NODE_ENV === 'production' ? 'Erreur serveur' : err.message,
      ...(err.details && { details: err.details }),
    },
  });
}
