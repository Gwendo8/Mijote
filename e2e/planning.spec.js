import { expect, test } from '@playwright/test';
import { JULIE } from './donnees.mjs';
import { creerRecette, seConnecter } from './outils.js';

test('mettre une recette au planning et la retrouver dans la semaine', async ({ page }) => {
  await seConnecter(page, JULIE);
  // 400 g de riz, 2 parts : 260 kcal la part
  const recette = await creerRecette(page, { title: 'Riz du planning' });

  await page.goto(`/recettes/${recette.id}`);
  await page.getByRole('button', { name: 'Mettre au planning' }).click();
  const fenetre = page.getByRole('dialog');
  await fenetre.getByRole('button', { name: 'Midi' }).click();
  await fenetre.getByRole('button', { name: 'Mettre au planning' }).click();
  await expect(page.getByText(/est au planning/)).toBeVisible();

  await page.getByRole('link', { name: 'Voir le planning' }).click();
  await expect(page).toHaveURL(/\/planning/);
  await expect(page.getByText('Riz du planning').first()).toBeVisible();
  await expect(page.getByText(/260 kcal/).first()).toBeVisible();
});
