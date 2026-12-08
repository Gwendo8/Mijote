import { fn, col, literal, Op } from 'sequelize';
import { Food, FoodCorrection, Recipe, RecipeIngredient, sequelize } from '../models/index.js';
import { contains, escapeLike, words } from '../utils/search.js';

// Seul endroit qui lit et écrit les aliments et leurs corrections.
// Chaque lecture ramène aussi la correction de l'admin (`correction`), le service en tire les valeurs effectives.
const withCorrection = { model: FoodCorrection, as: 'correction', required: false };

export const findById = (id) => Food.findByPk(id, { include: [withCorrection] });

export const findOffByBarcode = (barcode) =>
  Food.findOne({ where: { source: 'off', barcode }, include: [withCorrection] });

// Aliment perso non archivé de cette personne portant ce code-barres
export const findMineByBarcode = (userId, barcode) =>
  Food.findOne({
    where: { source: 'user', ownerId: userId, barcode, archivedAt: null },
    include: [withCorrection],
  });

// Aliment perso non archivé de cette personne portant ce nom (comparé sans accents ni majuscules : `searchName`)
export const findMineByName = (userId, searchName) =>
  Food.findOne({
    where: { source: 'user', ownerId: userId, searchName, archivedAt: null },
    attributes: ['id', 'name'],
  });

// Recherche par mots : tous doivent se trouver dans le nom (d'origine ou corrigé) ou la marque.
// Exclut les aliments archivés ; les aliments perso des autres ne sont jamais renvoyés.
export async function search({ q, source, userId, offset, limit }) {
  const sourceCondition = source
    ? source === 'user'
      ? { source: 'user', ownerId: userId }
      : { source }
    : {
        [Op.or]: [{ source: { [Op.in]: ['ciqual', 'off'] } }, { source: 'user', ownerId: userId }],
      };

  const wordConditions = words(q).map((word) => ({
    [Op.or]: [
      contains('Food.name', word),
      contains('correction.name', word),
      contains('Food.brand', word),
    ],
  }));

  // Nom qui commence par la recherche d'abord ; puis un aliment Ciqual ou Open Food Facts qui porte le même nom qu'un de
  // mes aliments passe après le mien (« Tomate, séchée » complétée par moi avant celle de Ciqual, sans la cacher :
  // choix de l'utilisatrice, 2026-12-08) ; puis Ciqual avant mes aliments avant Open Food Facts, puis nom court
  const startsWith = literal(
    `CASE WHEN unaccent(lower("Food"."name")) LIKE unaccent(lower(${sequelize.escape(`${escapeLike(q.trim())}%`)})) THEN 0 ELSE 1 END`,
  );
  const doubleDuMien = literal(
    `CASE WHEN "Food"."source" <> 'user' AND EXISTS (SELECT 1 FROM foods AS mien WHERE mien.source = 'user' AND mien.owner_id = ${sequelize.escape(userId)} AND mien.archived_at IS NULL AND mien.search_name = "Food"."search_name") THEN 1 ELSE 0 END`,
  );
  const sourceRank = literal(
    `CASE "Food"."source" WHEN 'ciqual' THEN 0 WHEN 'user' THEN 1 ELSE 2 END`,
  );

  const { rows, count } = await Food.findAndCountAll({
    where: { [Op.and]: [{ archivedAt: null }, sourceCondition, ...wordConditions] },
    include: [withCorrection],
    order: [
      [startsWith, 'ASC'],
      [doubleDuMien, 'ASC'],
      [sourceRank, 'ASC'],
      [literal('length("Food"."name")'), 'ASC'],
      ['name', 'ASC'],
      ['id', 'ASC'],
    ],
    offset,
    limit,
  });
  return { rows, total: count };
}

export async function listMine(userId, { offset, limit }) {
  const { rows, count } = await Food.findAndCountAll({
    where: { source: 'user', ownerId: userId, archivedAt: null },
    include: [withCorrection],
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
    ],
    offset,
    limit,
  });
  return { rows, total: count };
}

export const create = (data, options = {}) => Food.create(data, options);

export const findManyByIds = (ids) =>
  Food.findAll({ where: { id: ids }, include: [withCorrection] });

export async function update(id, data) {
  await Food.update(data, { where: { id } });
  return findById(id);
}

export const remove = (id) => Food.destroy({ where: { id } });
export const archive = (id) => Food.update({ archivedAt: new Date() }, { where: { id } });

// Cet aliment est-il l'ingrédient d'au moins une recette (de n'importe qui) ?
export const isUsedInRecipes = async (foodId) =>
  Boolean(await RecipeIngredient.findOne({ where: { foodId }, attributes: ['id'] }));

// Une recette que cette personne peut voir (la sienne, publique, ou partagée avec elle) utilise-t-elle cet aliment ?
export async function isUsedInRecipeVisibleTo(foodId, userId) {
  const sharedWithMe = literal(
    `(SELECT recipe_id FROM recipe_shares WHERE user_id = ${Number(userId)})`,
  );
  return Boolean(
    await RecipeIngredient.findOne({
      where: { foodId },
      attributes: ['id'],
      include: [
        {
          model: Recipe,
          as: 'recipe',
          required: true,
          attributes: ['id'],
          where: {
            [Op.or]: [
              { ownerId: userId },
              { visibility: 'public' },
              { visibility: 'shared', id: { [Op.in]: sharedWithMe } },
            ],
          },
        },
      ],
    }),
  );
}

// Les aliments qui reviennent le plus dans les recettes et idées de cette personne (la sienne uniquement).
// `uses` = nombre de recettes ou idées différentes qui l'utilisent. Les aliments archivés sont écartés.
export async function findFrequent(userId, limit) {
  const rows = await RecipeIngredient.findAll({
    attributes: [
      'foodId',
      [fn('COUNT', fn('DISTINCT', col('RecipeIngredient.recipe_id'))), 'uses'],
    ],
    where: { foodId: { [Op.ne]: null } },
    include: [
      { model: Recipe, as: 'recipe', required: true, attributes: [], where: { ownerId: userId } },
      { model: Food, as: 'food', required: true, attributes: [], where: { archivedAt: null } },
    ],
    group: ['RecipeIngredient.food_id'],
    order: [
      [literal('"uses"'), 'DESC'],
      [literal('MAX("food"."name")'), 'ASC'],
      ['foodId', 'ASC'],
    ],
    limit,
    raw: true,
  });
  return rows.map((row) => ({ foodId: row.foodId, uses: Number(row.uses) }));
}

// Mes recettes et idées qui utilisent cet aliment, avec les grammes (somme si l'aliment revient sur plusieurs lignes)
export async function findMyRecipesUsing(userId, foodId) {
  const rows = await RecipeIngredient.findAll({
    where: { foodId },
    include: [{ model: Recipe, as: 'recipe', required: true, where: { ownerId: userId } }],
    order: [
      ['recipeId', 'ASC'],
      ['position', 'ASC'],
    ],
  });
  const byRecipe = new Map();
  for (const row of rows) {
    const entry = byRecipe.get(row.recipeId) ?? { recipe: row.recipe, grams: null };
    if (row.grams !== null) entry.grams = (entry.grams ?? 0) + Number(row.grams);
    byRecipe.set(row.recipeId, entry);
  }
  return [...byRecipe.values()].sort((a, b) => a.recipe.title.localeCompare(b.recipe.title, 'fr'));
}

// Garde un produit Open Food Facts en cache : le crée, ou met à jour ses valeurs d'origine (jamais la correction).
export async function saveOffProduct(data, { transaction } = {}) {
  const existing = await Food.findOne({
    where: { source: 'off', barcode: data.barcode },
    transaction,
  });
  if (existing) {
    await existing.update(data, { transaction });
    return existing.id;
  }
  return (await Food.create({ ...data, source: 'off' }, { transaction })).id;
}

// ---------- Corrections de l'admin ----------

export async function listCorrected({ offset, limit }) {
  const { rows, count } = await Food.findAndCountAll({
    include: [{ ...withCorrection, required: true }],
    order: [
      [{ model: FoodCorrection, as: 'correction' }, 'updatedAt', 'DESC'],
      ['id', 'ASC'],
    ],
    offset,
    limit,
  });
  return { rows, total: count };
}

export async function saveCorrection(foodId, data) {
  await FoodCorrection.upsert({ foodId, ...data });
}

export const removeCorrection = (foodId) => FoodCorrection.destroy({ where: { foodId } });

// ---------- Import Ciqual ----------

export const findAllCiqual = () => Food.findAll({ where: { source: 'ciqual' } });
export const createMany = (rows, options = {}) => Food.bulkCreate(rows, options);
export const updateById = (id, data, options = {}) =>
  Food.update(data, { where: { id }, ...options });
export const archiveMany = (ids, options = {}) =>
  Food.update({ archivedAt: new Date() }, { where: { id: ids }, ...options });

// ---------- Choix passés pour un mot d'ingrédient ----------

// Toutes MES lignes d'ingrédient reliées à un aliment non archivé : texte de la ligne, aliment, recette, date.
// Le « mot » est calculé en JavaScript (utils/ingredient-word.js) : une personne a peu de recettes.
// `createdAt` = dernière écriture de la ligne (les lignes sont réécrites à chaque enregistrement de la recette).
export const findMyLinkedIngredients = (userId) =>
  RecipeIngredient.findAll({
    attributes: ['label', 'foodId', 'recipeId', 'createdAt'],
    where: { foodId: { [Op.ne]: null } },
    include: [
      { model: Recipe, as: 'recipe', required: true, attributes: [], where: { ownerId: userId } },
      { model: Food, as: 'food', required: true, attributes: [], where: { archivedAt: null } },
    ],
    raw: true,
  });
