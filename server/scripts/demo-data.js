// Remplit la base de démonstration (dev ou local) pour voir les écrans avec des données :
// recettes, idées de plats, étiquettes, planning de la semaine en cours et de la suivante,
// et deux comptes « démo » (Léa et Tom) qui partagent des recettes et un planning.
// Usage : npm run demo:fill -- ton@email.fr          (remplit, sans rien écrire en double)
//         npm run demo:fill -- ton@email.fr --retirer (enlève ce que le script a ajouté)
// Refuse de tourner ailleurs qu'en local ou sur la VM dev (APP_URL en localhost ou dev-…).
// Les aliments viennent de Ciqual (déjà chargé) : un nom introuvable laisse la ligne sans aliment.
import { randomBytes } from 'node:crypto';
import { Op } from 'sequelize';
import { env } from '../src/config/env.js';
import { Food, MealPlanEntry, Recipe, Tag, User, sequelize } from '../src/models/index.js';
import * as mealSlotsRepository from '../src/repositories/meal-slots.repository.js';
import { createRecipeBody } from '../src/schemas/recipes.schema.js';
import * as planningShares from '../src/services/planning-shares.service.js';
import * as planning from '../src/services/planning.service.js';
import * as recipes from '../src/services/recipes.service.js';
import { addDays, mondayOf, today } from '../src/utils/dates.js';
import { hashPassword } from '../src/utils/password.js';

const TAGS = ['Rapide', 'Végétarien', 'Batch cooking', 'Léger', 'Petit-déj', 'Dessert'];

const DEMO_USERS = [
  { email: 'lea.demo@mijote.invalid', firstName: 'Léa', lastName: 'Démo' },
  { email: 'tom.demo@mijote.invalid', firstName: 'Tom', lastName: 'Démo' },
];

// [texte affiché, nom Ciqual exact (ou null), grammes (ou null), négligeable]
const i = (label, food, grams, negligible = false) => ({ label, food, grams, negligible });
const sel = i('Sel, poivre', null, null, true);

// owner : 'me' (le compte donné), 'lea' ou 'tom'. share : prénoms des personnes qui voient la recette.
const RECIPES = [
  {
    owner: 'me',
    kind: 'recipe',
    title: 'Pâtes carbonara',
    description: 'La vraie, sans crème : œufs, parmesan et lardons.',
    servings: 2,
    prep: 10,
    cook: 12,
    visibility: 'public',
    tags: ['Rapide'],
    ingredients: [
      i('200 g de spaghetti', 'Pâtes sèches, standard, crues', 200),
      i('150 g de lardons fumés', 'Lardon fumé, cru', 150),
      i('2 œufs', 'Oeuf cru', 110),
      i('40 g de parmesan râpé', 'Parmesan', 40),
      sel,
    ],
    steps: [
      'Cuire les pâtes dans une grande casserole d’eau salée.',
      'Faire dorer les lardons à sec dans une poêle.',
      'Battre les œufs avec le parmesan et beaucoup de poivre.',
      'Hors du feu, mélanger les pâtes égouttées, les lardons puis les œufs. Servir tout de suite.',
    ],
  },
  {
    owner: 'me',
    kind: 'recipe',
    title: 'Curry de pois chiches au lait de coco',
    description: 'Se garde 4 jours au frigo, encore meilleur réchauffé.',
    servings: 4,
    prep: 15,
    cook: 25,
    visibility: 'private',
    tags: ['Végétarien', 'Batch cooking'],
    ingredients: [
      i('2 boîtes de pois chiches égouttés', 'Pois chiche, appertisé, égoutté', 480),
      i('40 cl de lait de coco', 'Lait de coco', 400),
      i('1 oignon', 'Oignon, cru', 100),
      i('400 g d’épinards frais', 'Épinard, cru', 400),
      i('2 cuillères à soupe de curry', 'Curry, poudre', 12),
      i('1 cuillère à soupe d’huile d’olive', "Huile d'olive vierge extra", 10),
      i('240 g de riz (cuit) pour servir', 'Riz blanc, cuit, sans sel ajouté', 600),
      sel,
    ],
    steps: [
      'Faire revenir l’oignon émincé dans l’huile, ajouter le curry.',
      'Ajouter les pois chiches et le lait de coco, laisser mijoter 15 minutes.',
      'Ajouter les épinards à la fin, ils fondent en 2 minutes.',
      'Servir avec le riz.',
    ],
  },
  {
    owner: 'me',
    kind: 'recipe',
    title: 'Poulet rôti aux légumes',
    description: 'Le plat du dimanche, tout au four.',
    servings: 4,
    prep: 20,
    cook: 50,
    visibility: 'shared',
    share: ['lea'],
    tags: [],
    ingredients: [
      i('600 g de filets de poulet', 'Poulet, filet sans peau cru', 600),
      i('800 g de pommes de terre', 'Pomme de terre, sans peau, crue', 800),
      i('4 carottes', 'Carotte, crue', 300),
      i('2 poivrons rouges', 'Poivron rouge, cru', 300),
      i('3 cuillères à soupe d’huile d’olive', "Huile d'olive vierge extra", 30),
      // Ligne sans aliment ni grammes : le calcul des calories est marqué incomplet (état à voir aussi)
      i('1 bouquet garni', null, null),
      sel,
    ],
    steps: [
      'Préchauffer le four à 200 °C.',
      'Couper les légumes en morceaux, les mélanger avec l’huile, le sel et le poivre.',
      'Poser le poulet par-dessus et enfourner 50 minutes en remuant à mi-cuisson.',
    ],
  },
  {
    owner: 'me',
    kind: 'recipe',
    title: 'Porridge banane',
    description: 'Petit-déjeuner qui tient jusqu’à midi.',
    servings: 1,
    prep: 2,
    cook: 5,
    visibility: 'private',
    tags: ['Petit-déj', 'Rapide'],
    ingredients: [
      i('50 g de flocons d’avoine', "Flocons d'avoine", 50),
      i('20 cl de lait demi-écrémé', 'Lait demi-écrémé, UHT', 200),
      i('1 banane', 'Banane, chair sans peau, crue', 120),
      i('1 cuillère à café de miel', 'Miel', 8),
    ],
    steps: [
      'Faire chauffer les flocons dans le lait en remuant, 5 minutes.',
      'Ajouter la banane en rondelles et le miel.',
    ],
  },
  {
    owner: 'me',
    kind: 'recipe',
    title: 'Saumon, riz et épinards',
    servings: 2,
    prep: 5,
    cook: 20,
    visibility: 'private',
    tags: ['Léger'],
    ingredients: [
      i('2 pavés de saumon', 'Saumon, élevage, cru', 260),
      i('120 g de riz (cru), soit 300 g cuit', 'Riz blanc, cuit, sans sel ajouté', 300),
      i('300 g d’épinards', 'Épinard, cru', 300),
      i('Le jus d’un demi-citron', 'Jus de citron, pur jus', 20),
      sel,
    ],
    steps: [
      'Cuire le riz.',
      'Cuire le saumon à la poêle, 4 minutes de chaque côté.',
      'Faire tomber les épinards dans la même poêle, arroser de citron.',
    ],
  },
  {
    owner: 'me',
    kind: 'recipe',
    title: 'Gâteau au chocolat fondant',
    description: 'Celui de mamie. Encore meilleur le lendemain.',
    servings: 8,
    prep: 15,
    cook: 25,
    visibility: 'public',
    tags: ['Dessert'],
    ingredients: [
      i('200 g de chocolat noir', 'Chocolat noir 50 % de cacao environ, tablette', 200),
      i('150 g de beurre', 'Beurre à 80% MG minimum, doux', 150),
      i('150 g de sucre', 'Sucre blanc', 150),
      i('4 œufs', 'Oeuf cru', 220),
      i('50 g de farine', 'Farine de blé tendre ou froment T65', 50),
    ],
    steps: [
      'Faire fondre le chocolat et le beurre.',
      'Fouetter les œufs et le sucre, ajouter le chocolat puis la farine.',
      'Cuire 25 minutes à 180 °C : le centre doit rester tremblotant.',
    ],
  },
  {
    owner: 'me',
    kind: 'recipe',
    title: 'Soupe de lentilles corail',
    servings: 4,
    prep: 10,
    cook: 25,
    visibility: 'private',
    tags: ['Végétarien', 'Batch cooking', 'Léger'],
    ingredients: [
      i('200 g de lentilles corail', 'Lentille corail, sèche', 200),
      i('3 carottes', 'Carotte, crue', 250),
      i('1 oignon', 'Oignon, cru', 100),
      i('20 cl de lait de coco', 'Lait de coco', 200),
      i('1 cuillère à café de cumin', 'Cumin, graine', 3),
      i('1 cube de bouillon de légumes', 'Bouillon de légumes, déshydraté', 10),
      sel,
    ],
    steps: [
      'Faire revenir l’oignon et les carottes coupés.',
      'Ajouter les lentilles, le cumin, le bouillon et 1 litre d’eau. Cuire 20 minutes.',
      'Mixer avec le lait de coco.',
    ],
  },
  {
    owner: 'me',
    kind: 'recipe',
    title: 'Omelette courgette et feta',
    servings: 1,
    prep: 5,
    cook: 8,
    visibility: 'private',
    tags: ['Rapide', 'Végétarien'],
    ingredients: [
      i('3 œufs', 'Oeuf cru', 165),
      i('1 petite courgette', 'Courgette, chair et peau, crue', 150),
      i('40 g de feta', 'Feta, au lait de brebis 70% minimum et lait de chèvre 30% maximum', 40),
      i('1 filet d’huile d’olive', "Huile d'olive vierge extra", 5),
      sel,
    ],
    steps: [
      'Faire dorer la courgette en dés dans l’huile.',
      'Verser les œufs battus, émietter la feta, plier quand c’est pris.',
    ],
  },
  // Idées de plats : des aliments et des grammes, sans étapes
  {
    owner: 'me',
    kind: 'idea',
    title: 'Bowl poulet avocat',
    servings: 1,
    visibility: 'private',
    tags: ['Léger'],
    ingredients: [
      i('Riz cuit', 'Riz blanc, cuit, sans sel ajouté', 150),
      i('Poulet grillé', 'Poulet, filet sans peau grillé/poêlé', 120),
      i('Avocat', 'Avocat, chair sans peau, sans noyau, cru', 70),
      i('Concombre', 'Concombre, chair et peau, cru', 80),
      i('Tomate', 'Tomate ronde, crue', 100),
    ],
  },
  {
    owner: 'me',
    kind: 'idea',
    title: 'Fromage blanc, banane et miel',
    servings: 1,
    visibility: 'private',
    tags: ['Petit-déj', 'Rapide'],
    ingredients: [
      i('Fromage blanc 0 %', 'Fromage blanc, nature, 0% MG', 200),
      i('Banane', 'Banane, chair sans peau, crue', 100),
      i('Miel', 'Miel', 10),
    ],
  },
  {
    owner: 'me',
    kind: 'idea',
    title: 'Croque jambon emmental',
    servings: 1,
    visibility: 'private',
    tags: ['Rapide'],
    ingredients: [
      i('Pain de mie', 'Pain de mie blanc, préemballé', 60),
      i('Jambon', 'Jambon cuit, supérieur', 45),
      i('Emmental râpé', 'Emmental ou emmenthal, râpé', 30),
    ],
  },
  {
    owner: 'me',
    kind: 'idea',
    title: 'Tomate mozzarella',
    servings: 1,
    visibility: 'public',
    tags: ['Végétarien', 'Léger'],
    ingredients: [
      i('Tomates', 'Tomate ronde, crue', 200),
      i('Mozzarella', 'Mozzarella au lait de vache', 125),
      i('Huile d’olive', "Huile d'olive vierge extra", 10),
      i('Basilic frais', 'Basilic, frais', 5, true),
    ],
  },
  // Recettes des comptes démo : visibles par tout le monde ou partagées avec toi
  {
    owner: 'lea',
    kind: 'recipe',
    title: 'Chili con carne',
    description: 'Version rapide, prête en 30 minutes.',
    servings: 4,
    prep: 10,
    cook: 30,
    visibility: 'public',
    tags: ['Batch cooking'],
    ingredients: [
      i('500 g de bœuf haché 5 %', 'Boeuf, steak haché 5% MG cru', 500),
      i(
        '1 boîte de coulis de tomates',
        'Tomate, coulis, appertisé (purée de tomates mi-réduite à 11%)',
        400,
      ),
      i('1 poivron rouge', 'Poivron rouge, cru', 150),
      i('1 oignon', 'Oignon, cru', 100),
      i('1 cuillère à café de cumin', 'Cumin, graine', 3),
      sel,
    ],
    steps: [
      'Faire revenir l’oignon et le poivron, ajouter la viande.',
      'Ajouter le coulis et le cumin, laisser mijoter 20 minutes.',
    ],
  },
  {
    owner: 'lea',
    kind: 'recipe',
    title: 'Pancakes moelleux',
    servings: 4,
    prep: 10,
    cook: 15,
    visibility: 'shared',
    share: ['me'],
    tags: ['Petit-déj', 'Dessert'],
    ingredients: [
      i('250 g de farine', 'Farine de blé tendre ou froment T65', 250),
      i('30 cl de lait', 'Lait demi-écrémé, UHT', 300),
      i('2 œufs', 'Oeuf cru', 110),
      i('30 g de sucre', 'Sucre blanc', 30),
      i('1 sachet de levure', null, null, true),
    ],
    steps: [
      'Mélanger farine, sucre et levure, puis les œufs et le lait.',
      'Cuire des petites louches dans une poêle chaude, 1 minute de chaque côté.',
    ],
  },
  {
    owner: 'tom',
    kind: 'recipe',
    title: 'Salade grecque',
    servings: 2,
    prep: 10,
    visibility: 'public',
    tags: ['Végétarien', 'Léger', 'Rapide'],
    ingredients: [
      i('2 tomates', 'Tomate ronde, crue', 250),
      i('1 concombre', 'Concombre, chair et peau, cru', 300),
      i('150 g de feta', 'Feta, au lait de brebis 70% minimum et lait de chèvre 30% maximum', 150),
      i('½ oignon rouge', 'Oignon, cru', 40),
      i('2 cuillères à soupe d’huile d’olive', "Huile d'olive vierge extra", 20),
    ],
    steps: ['Tout couper en morceaux, arroser d’huile, c’est prêt.'],
  },
];

// Planning de la semaine en cours (0 = lundi) et de la suivante (7 à 13).
// slot : nom du créneau par défaut ; recipe : titre d'une recette ci-dessus ; sinon label (+ kcal) en texte libre.
const PLAN = [
  { day: 0, slot: 'Petit-déjeuner', recipe: 'Porridge banane' },
  { day: 0, slot: 'Midi', recipe: 'Curry de pois chiches au lait de coco', servings: 1 },
  { day: 0, slot: 'Soir', recipe: 'Omelette courgette et feta' },
  { day: 1, slot: 'Petit-déjeuner', recipe: 'Fromage blanc, banane et miel' },
  { day: 1, slot: 'Midi', recipe: 'Curry de pois chiches au lait de coco', servings: 1 },
  { day: 1, slot: 'Collation', label: 'Une pomme', kcal: 80 },
  { day: 1, slot: 'Soir', recipe: 'Soupe de lentilles corail', servings: 1 },
  { day: 2, slot: 'Petit-déjeuner', recipe: 'Porridge banane' },
  { day: 2, slot: 'Midi', recipe: 'Bowl poulet avocat' },
  { day: 2, slot: 'Soir', recipe: 'Pâtes carbonara', servings: 1 },
  { day: 3, slot: 'Petit-déjeuner', recipe: 'Pancakes moelleux', servings: 1 },
  { day: 3, slot: 'Midi', label: 'Resto avec les collègues', kcal: 900 },
  { day: 3, slot: 'Soir', recipe: 'Soupe de lentilles corail', servings: 1 },
  { day: 4, slot: 'Petit-déjeuner', recipe: 'Fromage blanc, banane et miel' },
  { day: 4, slot: 'Midi', recipe: 'Croque jambon emmental' },
  { day: 4, slot: 'Midi', recipe: 'Tomate mozzarella' },
  { day: 4, slot: 'Soir', recipe: 'Chili con carne', servings: 1 },
  { day: 5, slot: 'Midi', recipe: 'Salade grecque', servings: 1 },
  { day: 5, slot: 'Collation', recipe: 'Gâteau au chocolat fondant', servings: 1 },
  { day: 5, slot: 'Soir', label: 'Pizza maison' },
  { day: 6, slot: 'Midi', recipe: 'Poulet rôti aux légumes', servings: 1.5 },
  { day: 6, slot: 'Soir', recipe: 'Saumon, riz et épinards', servings: 1 },
  { day: 7, slot: 'Petit-déjeuner', recipe: 'Porridge banane' },
  { day: 7, slot: 'Midi', recipe: 'Poulet rôti aux légumes', servings: 1 },
  { day: 7, slot: 'Soir', recipe: 'Soupe de lentilles corail', servings: 1 },
  { day: 8, slot: 'Midi', recipe: 'Bowl poulet avocat' },
  { day: 8, slot: 'Soir', recipe: 'Pâtes carbonara', servings: 1 },
  { day: 9, slot: 'Midi', recipe: 'Chili con carne', servings: 1 },
];

// Planning de Léa, partagé avec toi en lecture seule (semaine en cours)
const LEA_PLAN = [
  { day: 0, slot: 'Midi', recipe: 'Chili con carne', servings: 1 },
  { day: 1, slot: 'Soir', recipe: 'Pâtes carbonara', servings: 1 },
  { day: 2, slot: 'Petit-déjeuner', recipe: 'Pancakes moelleux', servings: 1 },
  { day: 3, slot: 'Midi', recipe: 'Salade grecque', servings: 1 },
  { day: 4, slot: 'Soir', label: 'Raclette chez Tom', kcal: 1100 },
];

const PLAN_LABELS = [...PLAN, ...LEA_PLAN].filter((e) => e.label).map((e) => e.label);

function checkEnvironment() {
  const host = new URL(env.APP_URL).hostname;
  if (host !== 'localhost' && !host.startsWith('dev-')) {
    throw new Error(`Refusé : APP_URL (${env.APP_URL}) n'est ni en local ni sur la VM dev`);
  }
}

async function ensureDemoUser({ email, firstName, lastName }) {
  const existing = await User.findOne({ where: { email } });
  if (existing) return existing;
  // Mot de passe aléatoire jamais affiché : ces comptes servent d'auteurs, pas à se connecter
  const passwordHash = await hashPassword(randomBytes(24).toString('base64url'));
  return sequelize.transaction(async (transaction) => {
    const user = await User.create({ email, passwordHash, firstName, lastName }, { transaction });
    await mealSlotsRepository.createDefaults(user.id, { transaction });
    return user;
  });
}

async function ensureTags() {
  const ids = new Map();
  let position = await Tag.max('position');
  for (const name of TAGS) {
    let tag = await Tag.findOne({ where: { name } });
    if (!tag) tag = await Tag.create({ name, position: (position = (position ?? -1) + 1) });
    ids.set(name, tag.id);
  }
  return ids;
}

async function findFood(name, missing) {
  if (!name) return null;
  const food = await Food.findOne({ where: { source: 'ciqual', name, archivedAt: null } });
  if (!food) missing.add(name);
  return food;
}

async function fillRecipes(users, tagIds) {
  const byTitle = new Map();
  const missing = new Set();
  let created = 0;
  for (const recipe of RECIPES) {
    const owner = users[recipe.owner];
    const existing = await Recipe.findOne({ where: { ownerId: owner.id, title: recipe.title } });
    if (existing) {
      byTitle.set(recipe.title, existing.id);
      continue;
    }
    const ingredients = [];
    for (const line of recipe.ingredients) {
      const food = await findFood(line.food, missing);
      ingredients.push({
        label: line.label,
        foodId: food?.id ?? null,
        grams: food ? line.grams : null,
        isNegligible: line.negligible,
      });
    }
    const body = createRecipeBody.parse({
      kind: recipe.kind,
      title: recipe.title,
      description: recipe.description ?? null,
      instructions: recipe.steps?.join('\n') ?? null,
      servings: recipe.servings,
      prepTimeMinutes: recipe.prep ?? null,
      cookTimeMinutes: recipe.cook ?? null,
      visibility: recipe.visibility,
      sharedWith: (recipe.share ?? []).map((key) => users[key].id),
      tagIds: recipe.tags.map((name) => tagIds.get(name)),
      ingredients,
    });
    const saved = await recipes.create(owner.id, body);
    byTitle.set(recipe.title, saved.id);
    created += 1;
  }
  return { byTitle, created, missing };
}

async function fillPlanning(user, plan, byTitle) {
  const slots = await mealSlotsRepository.listOfUser(user.id);
  const monday = mondayOf(today());
  const days = new Set();
  let added = 0;
  for (const item of plan) {
    const date = addDays(monday, item.day);
    // Un jour qui a déjà quelque chose n'est pas touché (relancer le script n'écrit rien en double)
    if (!days.has(date) && (await MealPlanEntry.count({ where: { userId: user.id, date } })) > 0) {
      continue;
    }
    days.add(date);
    const slot = slots.find((s) => s.name === item.slot);
    if (!slot) continue;
    await planning.addEntry(user.id, {
      date,
      slotId: slot.id,
      recipeId: item.recipe ? byTitle.get(item.recipe) : null,
      label: item.label,
      servings: item.servings ?? null,
      caloriesManual: item.kcal ?? null,
    });
    added += 1;
  }
  return added;
}

async function fill(me) {
  const [lea, tom] = await Promise.all(DEMO_USERS.map(ensureDemoUser));
  const users = { me, lea, tom };
  const tagIds = await ensureTags();
  const { byTitle, created, missing } = await fillRecipes(users, tagIds);
  const planned = await fillPlanning(me, PLAN, byTitle);
  const leaPlanned = await fillPlanning(users.lea, LEA_PLAN, byTitle);
  try {
    await planningShares.create(users.lea.id, { userId: me.id, weekStart: null });
  } catch (error) {
    if (error.status !== 409) throw error; // déjà partagé
  }

  console.log(`Recettes et idées créées : ${created} (sur ${RECIPES.length})`);
  console.log(`Planning : ${planned} repas pour toi, ${leaPlanned} pour Léa (partagé avec toi)`);
  if (missing.size > 0) {
    console.log(
      `⚠ Aliments Ciqual introuvables (lignes gardées sans aliment) : ${[...missing].join(' ; ')}`,
    );
  }
}

async function remove(me) {
  const myTitles = RECIPES.filter((r) => r.owner === 'me').map((r) => r.title);
  const recipesDeleted = await Recipe.destroy({ where: { ownerId: me.id, title: myTitles } });
  // Les repas qui pointaient sur ces recettes ou les textes libres ajoutés par le script
  const titles = RECIPES.map((r) => r.title);
  const entriesDeleted = await MealPlanEntry.destroy({
    where: { userId: me.id, [Op.or]: [{ label: titles }, { label: PLAN_LABELS }] },
  });
  const usersDeleted = await User.destroy({ where: { email: DEMO_USERS.map((u) => u.email) } });
  console.log(
    `Retirés : ${recipesDeleted} recettes ou idées, ${entriesDeleted} repas du planning, ${usersDeleted} comptes démo`,
  );
  console.log('Les étiquettes sont gardées (à retirer depuis l’administration si besoin).');
}

const [, , email, option] = process.argv;
if (!email || (option && option !== '--retirer')) {
  console.error('Usage : npm run demo:fill -- ton@email.fr [--retirer]');
  process.exit(1);
}

try {
  checkEnvironment();
  const me = await User.findOne({ where: { email: email.trim().toLowerCase() } });
  if (!me) throw new Error(`Aucun compte avec l'adresse ${email}`);
  if (option === '--retirer') await remove(me);
  else await fill(me);
} catch (error) {
  console.error(`✖ ${error.message}`);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
