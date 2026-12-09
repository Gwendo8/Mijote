import { expect, test } from '@playwright/test';
import { JULIE, RIZ } from './donnees.mjs';
import { seConnecter } from './outils.js';

test('créer une recette avec un ingrédient relié à un aliment', async ({ page }) => {
  await seConnecter(page, JULIE);
  await page.goto('/recettes/nouveau');

  await page.getByLabel('Titre').fill('Riz e2e');
  await page.getByLabel('Ingrédient 1', { exact: true }).fill('200 g de riz blanc e2e');
  const question = page.getByRole('group', { name: 'C’est lequel ?' });
  await question.getByRole('button', { name: new RegExp(RIZ.name.split(',')[0]) }).click();

  await page.getByRole('button', { name: 'Enregistrer la recette' }).last().click();
  await expect(page.getByText('Recette enregistrée.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Riz e2e' })).toBeVisible();

  // 200 g à 130 kcal pour 100 g = 260 kcal pour la recette entière, réparties sur ses parts
  const reponse = await page.request.get('/api/recipes?scope=mine&q=Riz%20e2e');
  const { items } = await reponse.json();
  const recette = items.find((item) => item.title === 'Riz e2e');
  expect(recette.nutrition.caloriesPerServing * recette.servings).toBeCloseTo(260, 0);
  await expect(page.getByText(String(recette.nutrition.caloriesPerServing)).first()).toBeVisible();
});
