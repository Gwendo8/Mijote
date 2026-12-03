import { z } from 'zod';
import { email } from './auth.js';

// Mêmes règles et mêmes messages que l'API (server/src/schemas/admin.schema.js).
export const inviteSchema = z.object({ email });

export const tagNameSchema = z.object({
  name: z
    .string({ error: "Le nom de l'étiquette est obligatoire" })
    .trim()
    .min(1, { error: "Le nom de l'étiquette est obligatoire" })
    .max(50, { error: "Le nom de l'étiquette ne doit pas dépasser 50 caractères" }),
});

// Liste proposée à l'admin quand il n'y a encore aucune étiquette (PROJET.md, décision du 2026-11-19).
export const ETIQUETTES_PROPOSEES = [
  'Petit-déj',
  'Plat',
  'Dessert',
  'Collation',
  'Végé',
  'Rapide',
  'Batch cooking',
  'Riche en protéines',
  'Léger',
];
