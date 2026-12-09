// Prépare la base de TEST (nom en _test) avant les tests de bout en bout :
// migrations à jour, tables vidées, puis deux comptes et un aliment « Ciqual » de départ.
// Lancé par global-setup.js avec les variables de server/.env.test.
import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../server');

if (!/_test(\?|$)/.test(process.env.DATABASE_URL ?? '')) {
  console.error('✖ DATABASE_URL ne vise pas une base _test : arrêt, rien n’est touché.');
  process.exit(1);
}

execSync('node scripts/db-migrate-test.js', { cwd: serverDir, stdio: 'inherit' });

const { sequelize, User, Food, AppSetting } = await import('../server/src/models/index.js');
const { hashPassword } = await import('../server/src/utils/password.js');
const { createDefaults } = await import('../server/src/repositories/meal-slots.repository.js');
const { normalizeSearchText } = await import('../server/src/utils/text.js');
const { PASSWORD, JULIE, TOM, RIZ } = await import('./donnees.mjs');

await sequelize.truncate({ cascade: true, restartIdentity: true });
await AppSetting.upsert({ id: 1, registrationOpen: false });

for (const person of [JULIE, TOM]) {
  const user = await User.create({
    email: person.email,
    firstName: person.firstName,
    lastName: person.lastName,
    role: 'user',
    passwordHash: await hashPassword(PASSWORD),
  });
  await createDefaults(user.id);
}

await Food.create({
  source: 'ciqual',
  ciqualCode: 'E2E-1',
  name: RIZ.name,
  searchName: normalizeSearchText(RIZ.name),
  category: 'céréales',
  energyKcal: RIZ.kcal,
  proteinsG: 2.7,
  carbsG: 28,
  fatsG: 0.3,
});

await sequelize.close();
