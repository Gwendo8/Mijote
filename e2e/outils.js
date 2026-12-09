import { expect } from '@playwright/test';
import { PASSWORD, RIZ } from './donnees.mjs';

// Se connecter par l'écran de connexion, comme une vraie personne
export async function seConnecter(page, personne) {
  await page.goto('/connexion');
  await page.getByLabel('E-mail').fill(personne.email);
  await page.getByLabel('Mot de passe', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/recettes/);
}

// L'aliment commun de départ (créé par prepare-db.mjs), lu par l'API avec la session de la page
export async function idDuRiz(page) {
  const reponse = await page.request.get(`/api/foods?q=${encodeURIComponent(RIZ.name)}`);
  expect(reponse.ok()).toBeTruthy();
  const { items } = await reponse.json();
  return items.find((food) => food.name === RIZ.name).id;
}

// Recette créée directement par l'API (pour les parcours qui ne testent pas le formulaire)
export async function creerRecette(page, { title, grams = 400, servings = 2, ...reste }) {
  const reponse = await page.request.post('/api/recipes', {
    data: {
      kind: 'recipe',
      title,
      servings,
      ingredients: [{ label: `${grams} g de riz`, foodId: await idDuRiz(page), grams }],
      ...reste,
    },
  });
  expect(reponse.status()).toBe(201);
  return reponse.json();
}
