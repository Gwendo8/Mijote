import { z } from 'zod';

// Variables d'environnement vérifiées au démarrage : on s'arrête tout de suite si l'une manque.
const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.url(),
    CORS_ORIGIN: z.string().default('http://localhost:5173'),

    // Nombre d'intermédiaires (proxys) devant le serveur, pour retrouver l'adresse réelle du visiteur :
    // vide = 1 en production (un seul proxy, ex. Caddy), aucun sinon. Trop haut, un visiteur pourrait se faire
    // passer pour un autre ; trop bas, tous les visiteurs partagent les mêmes compteurs anti-abus.
    // (une valeur vide, comme dans .env.example, compte comme absente)
    TRUST_PROXY: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .string()
        .regex(/^\d+$/, 'TRUST_PROXY doit être un nombre (intermédiaires devant le serveur)')
        .transform(Number)
        .optional(),
    ),

    // Adresse du front, utilisée pour construire les liens envoyés par e-mail
    APP_URL: z.url().default('http://localhost:5173'),

    // E-mails : sans clé Brevo, les e-mails sont affichés dans le terminal (développement, tests)
    BREVO_API_KEY: z.string().optional(),
    MAIL_FROM_EMAIL: z.string().optional(),
    MAIL_FROM_NAME: z.string().default('Mijote'),

    // Open Food Facts demande que chaque appli se présente (nom, version, contact)
    OFF_USER_AGENT: z.string().default('Mijote/1.0 (appli perso de cuisine)'),

    // Dossier des photos de recettes (relatif au dossier server/ ; jamais versionné)
    UPLOAD_DIR: z.string().default('uploads'),
  })
  // En production, les e-mails doivent vraiment partir (invitations, mot de passe oublié)
  .refine((v) => v.NODE_ENV !== 'production' || (v.BREVO_API_KEY && v.MAIL_FROM_EMAIL), {
    message: 'BREVO_API_KEY et MAIL_FROM_EMAIL sont obligatoires en production',
    path: ['BREVO_API_KEY'],
  });

const result = schema.safeParse(process.env);

if (!result.success) {
  throw new Error(
    `Variables d'environnement invalides (voir .env.example) :\n${z.prettifyError(result.error)}`,
  );
}

export const env = result.data;
