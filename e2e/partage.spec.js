import { expect, test } from '@playwright/test';
import { JULIE, TOM } from './donnees.mjs';
import { creerRecette, seConnecter } from './outils.js';

test('une recette partagée se voit et se copie, une recette privée reste introuvable', async ({
  browser,
}) => {
  // Julie : une recette privée et une recette qu'elle partage avec Tom par l'écran de partage
  const julie = await (await browser.newContext()).newPage();
  await seConnecter(julie, JULIE);
  const privee = await creerRecette(julie, { title: 'Secret de Julie' });
  const partagee = await creerRecette(julie, { title: 'Riz pour Tom' });

  await julie.goto(`/recettes/${partagee.id}`);
  await julie.getByRole('button', { name: 'Partager' }).click();
  await julie.getByLabel(/Des personnes choisies/).check();
  await julie.getByLabel('Chercher une personne par son nom').fill('Tom');
  await julie.getByRole('button', { name: `Ajouter ${TOM.firstName} ${TOM.lastName}` }).click();
  await julie.getByRole('button', { name: 'Enregistrer le partage' }).click();
  await expect(julie.getByRole('dialog')).toBeHidden();

  // Tom : il voit la recette partagée et la copie chez lui
  const tom = await (await browser.newContext()).newPage();
  await seConnecter(tom, TOM);
  await tom.goto(`/recettes/${partagee.id}`);
  await expect(tom.getByRole('heading', { name: 'Riz pour Tom' })).toBeVisible();
  await expect(tom.getByRole('link', { name: 'Modifier' })).toHaveCount(0);
  await tom.getByRole('button', { name: 'Copier chez moi' }).click();
  await expect(tom.getByText(/Recette copiée chez toi/)).toBeVisible();

  // La recette privée de Julie : introuvable à l'écran et par l'API (lecture, modification) ; la recette partagée ne se supprime pas
  await tom.goto(`/recettes/${privee.id}`);
  await expect(tom.getByRole('alert')).toHaveText(/n'existe pas/);
  await expect(tom.getByText('Secret de Julie')).toHaveCount(0);
  expect((await tom.request.get(`/api/recipes/${privee.id}`)).status()).toBe(404);
  expect(
    (
      await tom.request.put(`/api/recipes/${privee.id}`, {
        data: { title: 'Pris', ingredients: [] },
      })
    ).status(),
  ).toBe(404);
  expect((await tom.request.delete(`/api/recipes/${partagee.id}`)).status()).toBe(403);
});
