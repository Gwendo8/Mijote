import { expect, test } from '@playwright/test';
import { JULIE } from './donnees.mjs';
import { seConnecter } from './outils.js';

test('connexion puis déconnexion', async ({ page }) => {
  await seConnecter(page, JULIE);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  await page.getByRole('link', { name: 'Mon compte' }).first().click();
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL(/\/connexion/);

  // Session vraiment fermée : une page connectée renvoie à la connexion
  await page.goto('/planning');
  await expect(page).toHaveURL(/\/connexion/);
});

test('un mauvais mot de passe est refusé', async ({ page }) => {
  await page.goto('/connexion');
  await page.getByLabel('E-mail').fill(JULIE.email);
  await page.getByLabel('Mot de passe', { exact: true }).fill('Pas-le-bon1!');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByText('Adresse e-mail ou mot de passe incorrect')).toBeVisible();
  await expect(page).toHaveURL(/\/connexion/);
});
