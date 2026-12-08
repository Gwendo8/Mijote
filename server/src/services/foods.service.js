import { UniqueConstraintError } from 'sequelize';
import * as foodsRepository from '../repositories/foods.repository.js';
import { inTransaction } from '../repositories/transactions.js';
import { fetchProduct, searchProducts } from '../integrations/openfoodfacts.js';
import { HttpError } from '../utils/HttpError.js';
import { offsetOf, paginated } from '../utils/pagination.js';
import { ingredientWord } from '../utils/ingredient-word.js';
import { normalizeSearchText } from '../utils/text.js';
import { measuresFor } from '../data/measures/index.js';
import { photoUrl } from './recipes.service.js';

const OFF_CACHE_MS = 90 * 24 * 60 * 60 * 1000; // un produit gardé plus de 90 jours est rafraîchi

// Les décimales de la base arrivent en texte : on renvoie des nombres, arrondis à 1 décimale.
const num = (value) =>
  value === null || value === undefined ? null : Math.round(Number(value) * 10) / 10;

// Aliment tel que le renvoie l'API : valeurs effectives (la correction de l'admin si elle existe),
// la valeur d'origine reste visible dans `original`.
export function toFood(food, userId) {
  const correction = food.correction ?? null;
  const pick = (field) => correction?.[field] ?? food[field];
  const result = {
    id: food.id,
    source: food.source,
    name: pick('name'),
    brand: food.brand,
    category: food.category,
    barcode: food.barcode,
    energyKcal: num(pick('energyKcal')),
    proteinsG: num(pick('proteinsG')),
    carbsG: num(pick('carbsG')),
    fatsG: num(pick('fatsG')),
    measures: measuresFor({ name: pick('name'), category: food.category }),
    isCorrected: Boolean(correction),
    isMine: food.source === 'user' && food.ownerId === userId,
    archivedAt: food.archivedAt,
  };
  if (correction) {
    result.original = {
      name: food.name,
      energyKcal: num(food.energyKcal),
      proteinsG: num(food.proteinsG),
      carbsG: num(food.carbsG),
      fatsG: num(food.fatsG),
    };
    result.correctionNote = correction.note;
  }
  return result;
}

const toList = ({ rows, total }, query, userId) =>
  paginated(
    rows.map((row) => toFood(row, userId)),
    total,
    query,
  );

export async function search(userId, query) {
  const result = await foodsRepository.search({
    q: query.q,
    source: query.source,
    userId,
    offset: offsetOf(query),
    limit: query.limit,
  });
  return toList(result, query, userId);
}

export async function listMine(userId, query) {
  const result = await foodsRepository.listMine(userId, {
    offset: offsetOf(query),
    limit: query.limit,
  });
  return toList(result, query, userId);
}

// Un aliment perso d'une autre personne ne se lit que si une recette que je vois l'utilise
async function readableOrNull(food, userId) {
  if (!food) return null;
  if (food.source !== 'user' || food.ownerId === userId) return food;
  return (await foodsRepository.isUsedInRecipeVisibleTo(food.id, userId)) ? food : null;
}

export async function get(userId, id) {
  const food = await readableOrNull(await foodsRepository.findById(id), userId);
  if (!food) throw new HttpError(404, 'Aliment introuvable');
  return toFood(food, userId);
}

// « Souvent dans tes recettes » : mes aliments les plus utilisés, avec le nombre de recettes/idées
export async function listFrequent(userId, { limit }) {
  const frequent = await foodsRepository.findFrequent(userId, limit);
  const foods = new Map(
    (await foodsRepository.findManyByIds(frequent.map((f) => f.foodId))).map((f) => [f.id, f]),
  );
  return frequent.map(({ foodId, uses }) => ({ food: toFood(foods.get(foodId), userId), uses }));
}

// « Dans tes recettes » : mes recettes et idées qui utilisent cet aliment (404 si je ne peux pas le lire)
export async function listMyRecipes(userId, id) {
  await get(userId, id);
  const uses = await foodsRepository.findMyRecipesUsing(userId, id);
  return uses.map(({ recipe, grams }) => ({
    id: recipe.id,
    kind: recipe.kind,
    title: recipe.title,
    photoUrl: photoUrl(recipe),
    grams: num(grams),
  }));
}

// ---------- Aliments perso ----------

const duplicateBarcode = () => new HttpError(409, 'Tu as déjà un aliment avec ce code-barres');

// Refuse un code-barres déjà porté par un autre de mes aliments (l'index de la base garde la même règle en dernier recours)
async function assertBarcodeFree(userId, barcode, exceptId) {
  if (!barcode) return;
  const found = await foodsRepository.findMineByBarcode(userId, barcode);
  if (found && found.id !== exceptId) throw duplicateBarcode();
}

// Une personne n'a jamais deux aliments du même nom (sans tenir compte des accents ni des majuscules).
// Le même nom qu'un aliment Ciqual ou Open Food Facts reste permis (« Tomate, séchée » complétée), 2026-12-08.
async function assertNameFree(userId, name, exceptId) {
  if (name === undefined) return;
  const found = await foodsRepository.findMineByName(userId, normalizeSearchText(name));
  if (found && found.id !== exceptId) {
    throw new HttpError(400, 'Données invalides', [
      {
        path: ['name'],
        message: `Tu as déjà un aliment qui s’appelle « ${found.name} »`,
        code: 'custom',
      },
    ]);
  }
}

export async function create(userId, data) {
  await assertNameFree(userId, data.name);
  await assertBarcodeFree(userId, data.barcode);
  let food;
  try {
    food = await foodsRepository.create({
      ...data,
      source: 'user',
      ownerId: userId,
      searchName: normalizeSearchText(data.name),
    });
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw duplicateBarcode();
    throw error;
  }
  return get(userId, food.id);
}

// Aliment perso modifiable par cette personne : 404 si introuvable ou archivé, 403 si ce n'est pas le sien
async function findOwned(userId, id) {
  const food = await foodsRepository.findById(id);
  if (!food || food.archivedAt) throw new HttpError(404, 'Aliment introuvable');
  if (food.source === 'user' && food.ownerId === userId) return food;
  if (!(await readableOrNull(food, userId))) throw new HttpError(404, 'Aliment introuvable');
  throw new HttpError(403, 'Tu ne peux modifier que tes propres aliments');
}

export async function update(userId, id, data) {
  await findOwned(userId, id);
  await assertNameFree(userId, data.name, id);
  await assertBarcodeFree(userId, data.barcode, id);
  const changes = { ...data };
  if (data.name !== undefined) changes.searchName = normalizeSearchText(data.name);
  try {
    await foodsRepository.update(id, changes);
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw duplicateBarcode();
    throw error;
  }
  return get(userId, id);
}

// Jamais utilisé dans une recette : supprimé pour de vrai. Utilisé : archivé (il disparaît de la liste et des
// recherches, mais les recettes qui l'utilisent gardent leurs calories).
export async function remove(userId, id) {
  await findOwned(userId, id);
  if (await foodsRepository.isUsedInRecipes(id)) {
    await foodsRepository.archive(id);
    return { result: 'archived' };
  }
  await foodsRepository.remove(id);
  return { result: 'deleted' };
}

// ---------- Open Food Facts ----------

// Garde les produits reçus en base, puis les relit avec leur éventuelle correction
async function cacheProducts(userId, products) {
  const ids = await inTransaction(async (transaction) => {
    const saved = [];
    for (const product of products) {
      saved.push(await foodsRepository.saveOffProduct(product, { transaction }));
    }
    return saved;
  });
  return Promise.all(ids.map((id) => get(userId, id)));
}

export async function getByBarcode(userId, code) {
  // Mon propre aliment perso avec ce code passe avant le cache et Open Food Facts
  const mine = await foodsRepository.findMineByBarcode(userId, code);
  if (mine) return toFood(mine, userId);

  const cached = await foodsRepository.findOffByBarcode(code);
  const fresh = cached?.fetchedAt && Date.now() - cached.fetchedAt.getTime() < OFF_CACHE_MS;
  if (fresh) return toFood(cached, userId);

  let product;
  try {
    product = await fetchProduct(code);
  } catch (error) {
    // Open Food Facts ne répond pas : on se contente de la version gardée, même ancienne
    if (cached && (error.status === 502 || error.status === 429)) return toFood(cached, userId);
    throw error;
  }
  if (!product) {
    if (cached) return toFood(cached, userId);
    throw new HttpError(404, 'Produit introuvable : ajoute-le à la main');
  }
  const [food] = await cacheProducts(userId, [product]);
  return food;
}

export async function searchOff(userId, { q }) {
  const items = await cacheProducts(userId, await searchProducts(q));
  return { items, total: items.length };
}

// ---------- Corrections de l'admin ----------

export async function listCorrections(adminId, query) {
  const result = await foodsRepository.listCorrected({
    offset: offsetOf(query),
    limit: query.limit,
  });
  return toList(result, query, adminId);
}

async function findCommon(id) {
  const food = await foodsRepository.findById(id);
  if (!food) throw new HttpError(404, 'Aliment introuvable');
  if (food.source === 'user') {
    throw new HttpError(400, 'Seuls les aliments communs peuvent être corrigés');
  }
  return food;
}

export async function correct(adminId, id, { name, energyKcal, proteinsG, carbsG, fatsG, note }) {
  await findCommon(id);
  await foodsRepository.saveCorrection(id, {
    name: name ?? null,
    energyKcal: energyKcal ?? null,
    proteinsG: proteinsG ?? null,
    carbsG: carbsG ?? null,
    fatsG: fatsG ?? null,
    note: note ?? null,
    correctedById: adminId,
  });
  return get(adminId, id);
}

export async function removeCorrection(id) {
  await findCommon(id);
  await foodsRepository.removeCorrection(id);
}

// « C'est lequel ? » : les aliments que j'ai déjà choisis, dans mes recettes et idées, pour le mot de cette ligne.
// Le front envoie la ligne telle qu'elle est tapée ; le serveur en tire le mot (ingredientWord).
// Du plus utilisé au moins utilisé (`uses` = recettes différentes), puis du plus récent au plus ancien.
// `unique` : un seul aliment a déjà été choisi, le front peut le prendre tout seul.
export async function listChoices(userId, { q }) {
  const word = ingredientWord(q);
  if (!word) return { word, unique: false, choices: [] };

  const stats = new Map();
  for (const row of await foodsRepository.findMyLinkedIngredients(userId)) {
    if (ingredientWord(row.label) !== word) continue;
    const entry = stats.get(row.foodId) ?? { recipes: new Set(), lastUsedAt: null };
    entry.recipes.add(row.recipeId);
    const at = new Date(row.createdAt);
    if (!entry.lastUsedAt || at > entry.lastUsedAt) entry.lastUsedAt = at;
    stats.set(row.foodId, entry);
  }
  if (stats.size === 0) return { word, unique: false, choices: [] };

  const foods = new Map(
    (await foodsRepository.findManyByIds([...stats.keys()])).map((f) => [f.id, f]),
  );
  const choices = [...stats.entries()]
    .map(([foodId, { recipes, lastUsedAt }]) => ({
      food: toFood(foods.get(foodId), userId),
      uses: recipes.size,
      lastUsedAt: lastUsedAt.toISOString(),
    }))
    .sort(
      (a, b) =>
        b.uses - a.uses || b.lastUsedAt.localeCompare(a.lastUsedAt) || a.food.id - b.food.id,
    );
  return { word, unique: choices.length === 1, choices };
}
