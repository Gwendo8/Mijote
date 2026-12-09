import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Base de test remise à zéro avant toute la série (voir prepare-db.mjs).
export default function globalSetup() {
  execFileSync(process.execPath, ['--env-file=server/.env.test', 'e2e/prepare-db.mjs'], {
    cwd: root,
    stdio: 'inherit',
  });
}
