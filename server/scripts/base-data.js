// Recettes et assiettes de base, visibles par tout le monde, publiées par le compte « Mijote ».
// Marche en local, en dev et en prod (ce sont de vraies données, pas une démo).
// Usage : npm run base:fill                     (ajoute ce qui manque, sans rien écrire en double)
//         npm run base:fill -- --mettre-a-jour  (ajoute ce qui manque et réécrit les fiches existantes
//                                                d'après ce script, en gardant leur identifiant :
//                                                planning et copies restent reliés)
//         npm run base:fill -- --retirer        (enlève les fiches du compte « Mijote » et le compte)
// Le compte « Mijote » ne peut pas se connecter (adresse en .invalid, mot de passe aléatoire jamais affiché).
// Avant d'écrire quoi que ce soit, le script vérifie que tous les aliments Ciqual existent :
// s'il en manque un, il s'arrête sans rien ajouter (des calories fausses seraient pires que rien).
// Les étiquettes ne sont pas créées : celles qui existent déjà (gérées dans l'admin) sont posées,
// les autres sont signalées (les créer dans l'admin, puis relancer avec --mettre-a-jour).
import { randomBytes } from 'node:crypto';
import { Food, Recipe, Tag, User, sequelize } from '../src/models/index.js';
import * as mealSlotsRepository from '../src/repositories/meal-slots.repository.js';
import { createRecipeBody, updateRecipeBody } from '../src/schemas/recipes.schema.js';
import * as recipes from '../src/services/recipes.service.js';
import { hashPassword } from '../src/utils/password.js';

// Nom vide : l'appli affiche alors seulement « Mijote » (voir client/src/utils/names.js)
const MIJOTE = { email: 'recettes@mijote.invalid', firstName: 'Mijote', lastName: '' };

// [texte affiché, nom Ciqual exact (ou null), grammes (ou null), négligeable]
const i = (label, food, grams, negligible = false) => ({ label, food, grams, negligible });
const sel = i('Sel, poivre', null, null, true);
const OLIVE = "Huile d'olive vierge extra";

const RECIPES = [
  {
    kind: 'recipe',
    title: 'Spaghetti bolognaise',
    description: 'La sauce mijote doucement : encore meilleure le lendemain. Se congèle très bien.',
    servings: 4,
    prep: 15,
    cook: 40,
    tags: ['Plat', 'Batch cooking', 'Riche en protéines'],
    ingredients: [
      i('400 g de spaghetti', 'Pâtes sèches, standard, crues', 400),
      i('500 g de bœuf haché 5 %', 'Boeuf, steak haché 5% MG cru', 500),
      i('1 oignon', 'Oignon, cru', 100),
      i('1 carotte', 'Carotte, crue', 100),
      i('2 gousses d’ail', 'Ail, cru', 10),
      i(
        '1 boîte de tomates pelées (400 g)',
        'Tomate, pelée, appertisée, au jus, non égouttée',
        400,
      ),
      i('2 cuillères à soupe de concentré de tomate', 'Tomate, double concentré, appertisé', 30),
      i('1 cuillère à soupe d’huile d’olive', OLIVE, 10),
      i('40 g de parmesan râpé', 'Parmesan', 40),
      i('Herbes de Provence', null, null, true),
      sel,
    ],
    steps: [
      'Hacher finement l’oignon, la carotte et l’ail.',
      'Les faire revenir 5 minutes dans l’huile d’olive, à feu moyen.',
      'Ajouter le bœuf haché et le faire dorer en l’émiettant.',
      'Ajouter les tomates pelées, le concentré, les herbes, du sel et du poivre. Laisser mijoter 30 minutes à feu doux, à couvert.',
      'Cuire les spaghetti dans une grande casserole d’eau salée.',
      'Servir les pâtes nappées de sauce, avec le parmesan.',
    ],
  },
  {
    kind: 'recipe',
    title: 'Omelette aux champignons',
    description: 'Prête en 15 minutes, riche en protéines.',
    servings: 1,
    prep: 5,
    cook: 10,
    tags: ['Plat', 'Rapide', 'Végé', 'Riche en protéines'],
    ingredients: [
      i('3 œufs', 'Oeuf cru', 165),
      i('150 g de champignons de Paris', 'Champignon de Paris ou champignon de couche, cru', 150),
      i('1 cuillère à soupe de lait', 'Lait demi-écrémé, UHT', 15),
      i('1 cuillère à café d’huile d’olive', OLIVE, 5),
      i('Quelques brins de persil', 'Persil, frais', 5, true),
      sel,
    ],
    steps: [
      'Émincer les champignons et les faire dorer 5 minutes dans l’huile.',
      'Battre les œufs avec le lait, du sel et du poivre.',
      'Verser les œufs sur les champignons, laisser prendre à feu moyen 3 à 4 minutes.',
      'Parsemer de persil, plier l’omelette en deux et servir.',
    ],
  },
  {
    kind: 'recipe',
    title: 'Poulet curry et riz',
    description: 'Un curry doux au lait de coco, en une seule poêle.',
    servings: 4,
    prep: 15,
    cook: 25,
    tags: ['Plat', 'Batch cooking', 'Riche en protéines'],
    ingredients: [
      i('600 g de filets de poulet', 'Poulet, filet sans peau cru', 600),
      i('240 g de riz (cru)', 'Riz blanc, cru', 240),
      i('40 cl de lait de coco', 'Lait de coco', 400),
      i('1 oignon', 'Oignon, cru', 100),
      i('1 poivron rouge', 'Poivron rouge, cru', 150),
      i('2 cuillères à soupe de curry', 'Curry, poudre', 12),
      i('1 cuillère à soupe d’huile d’olive', OLIVE, 10),
      sel,
    ],
    steps: [
      'Lancer la cuisson du riz.',
      'Couper le poulet en morceaux, l’oignon et le poivron en lamelles.',
      'Faire revenir l’oignon et le poivron 5 minutes dans l’huile, puis ajouter le poulet et le faire dorer.',
      'Saupoudrer de curry, mélanger 1 minute, puis verser le lait de coco.',
      'Laisser mijoter 15 minutes à feu doux. Saler, poivrer et servir avec le riz.',
    ],
  },
  {
    kind: 'recipe',
    title: 'Chili sin carne',
    description:
      'Le chili sans viande : haricots rouges et lentilles corail. Se garde 4 jours au frigo.',
    servings: 4,
    prep: 15,
    cook: 35,
    tags: ['Plat', 'Végé', 'Batch cooking'],
    ingredients: [
      i('2 boîtes de haricots rouges égouttés', 'Haricot rouge, appertisé, égoutté', 500),
      i('150 g de lentilles corail', 'Lentille corail, sèche', 150),
      i(
        '1 boîte de tomates pelées (400 g)',
        'Tomate, pelée, appertisée, au jus, non égouttée',
        400,
      ),
      i('1 petite boîte de maïs égoutté', 'Maïs doux, appertisé, égoutté', 140),
      i('1 oignon', 'Oignon, cru', 100),
      i('1 poivron rouge', 'Poivron rouge, cru', 150),
      i('2 gousses d’ail', 'Ail, cru', 10),
      i('1 cuillère à café de cumin', 'Cumin, graine', 3),
      i('1 cuillère à café de paprika', 'Paprika, poudre', 3),
      i('1 cuillère à soupe d’huile d’olive', OLIVE, 10),
      i('240 g de riz (cru) pour servir', 'Riz blanc, cru', 240),
      i('40 cl d’eau', null, null, true),
      sel,
    ],
    steps: [
      'Faire revenir l’oignon, l’ail et le poivron coupés dans l’huile, 5 minutes.',
      'Ajouter le cumin et le paprika, mélanger 1 minute.',
      'Ajouter les tomates, les lentilles corail rincées et l’eau. Laisser mijoter 20 minutes.',
      'Ajouter les haricots rouges rincés et le maïs, cuire encore 10 minutes.',
      'Pendant ce temps, cuire le riz. Saler, poivrer et servir ensemble.',
    ],
  },
  {
    kind: 'recipe',
    title: 'Soupe de légumes',
    description: 'La soupe de base, toute simple. Se congèle en portions.',
    servings: 4,
    prep: 15,
    cook: 30,
    tags: ['Plat', 'Végé', 'Léger', 'Batch cooking'],
    ingredients: [
      i('3 carottes', 'Carotte, crue', 300),
      i('2 poireaux', 'Poireau, cru', 300),
      i('2 pommes de terre', 'Pomme de terre, sans peau, crue', 300),
      i('1 courgette', 'Courgette, chair et peau, crue', 250),
      i('1 oignon', 'Oignon, cru', 100),
      i('1 cube de bouillon de légumes', 'Bouillon de légumes, déshydraté', 10),
      i('1 cuillère à soupe d’huile d’olive', OLIVE, 10),
      i('1,2 litre d’eau', null, null, true),
      sel,
    ],
    steps: [
      'Éplucher et couper tous les légumes en morceaux.',
      'Faire revenir l’oignon et les poireaux 5 minutes dans l’huile.',
      'Ajouter le reste des légumes, le cube de bouillon et l’eau. Cuire 25 minutes à petits bouillons.',
      'Mixer, saler, poivrer.',
    ],
  },
  {
    kind: 'recipe',
    title: 'Pancakes',
    description: 'Environ 12 pancakes moelleux, soit 3 par personne.',
    servings: 4,
    pieces: [3, 'pancakes'],
    prep: 10,
    cook: 15,
    tags: ['Petit-déj', 'Dessert'],
    ingredients: [
      i('250 g de farine', 'Farine de blé tendre ou froment T65', 250),
      i('30 cl de lait demi-écrémé', 'Lait demi-écrémé, UHT', 300),
      i('2 œufs', 'Oeuf cru', 110),
      i('30 g de sucre', 'Sucre blanc', 30),
      i('20 g de beurre fondu', 'Beurre à 80% MG minimum, doux', 20),
      i('1 sachet de levure chimique', 'Levure chimique ou poudre à lever', 11),
      i('1 pincée de sel', null, null, true),
    ],
    steps: [
      'Mélanger la farine, le sucre, la levure et le sel dans un saladier.',
      'Ajouter les œufs, puis le lait petit à petit en fouettant, et enfin le beurre fondu.',
      'Laisser reposer la pâte 10 minutes si tu as le temps.',
      'Cuire de petites louches dans une poêle chaude légèrement graissée : retourner quand des bulles apparaissent, environ 1 minute de chaque côté.',
    ],
  },
  {
    kind: 'recipe',
    title: 'Salade de pâtes au thon',
    description: 'Parfaite pour la gamelle du midi, se garde 2 jours au frigo.',
    servings: 4,
    prep: 15,
    cook: 10,
    tags: ['Plat', 'Rapide', 'Riche en protéines'],
    ingredients: [
      i('300 g de pâtes courtes', 'Pâtes sèches, standard, crues', 300),
      i('2 boîtes de thon au naturel égoutté', 'Thon, au naturel, appertisé, égoutté', 280),
      i('250 g de tomates cerises', 'Tomate cerise, crue', 250),
      i('½ concombre', 'Concombre, chair et peau, cru', 200),
      i('1 petite boîte de maïs égoutté', 'Maïs doux, appertisé, égoutté', 140),
      i('½ oignon rouge', 'Oignon, cru', 50),
      i('3 cuillères à soupe d’huile d’olive', OLIVE, 30),
      i('2 cuillères à soupe de vinaigre', 'Vinaigre de vin rouge', 20),
      i('1 cuillère à café de moutarde', 'Moutarde', 5),
      sel,
    ],
    steps: [
      'Cuire les pâtes dans l’eau salée, les égoutter et les passer sous l’eau froide.',
      'Couper les tomates cerises en deux, le concombre en dés et l’oignon finement.',
      'Préparer la sauce : huile, vinaigre, moutarde, sel et poivre.',
      'Mélanger les pâtes, les légumes, le maïs et le thon émietté avec la sauce.',
    ],
  },
  {
    kind: 'recipe',
    title: 'Gratin de courgettes',
    description: 'Léger et fondant, avec un dessus gratiné à l’emmental.',
    servings: 4,
    prep: 15,
    cook: 35,
    tags: ['Plat', 'Végé', 'Léger'],
    ingredients: [
      i('1 kg de courgettes', 'Courgette, chair et peau, crue', 1000),
      i('3 œufs', 'Oeuf cru', 165),
      i('20 cl de crème légère', 'Crème 12 à 20% MG, légère, fluide, rayon frais', 200),
      i('80 g d’emmental râpé', 'Emmental ou emmenthal, râpé', 80),
      i('1 gousse d’ail', 'Ail, cru', 5),
      i('1 cuillère à café d’huile d’olive', OLIVE, 5),
      i('1 pincée de muscade', 'Noix de muscade', 1, true),
      sel,
    ],
    steps: [
      'Préchauffer le four à 200 °C.',
      'Couper les courgettes en rondelles et les faire revenir 10 minutes dans l’huile avec l’ail haché, pour qu’elles rendent leur eau.',
      'Battre les œufs avec la crème, la muscade, du sel et du poivre.',
      'Mettre les courgettes dans un plat, verser le mélange, parsemer d’emmental.',
      'Cuire 25 minutes, jusqu’à ce que le dessus soit doré.',
    ],
  },
  // Assiettes : des aliments et des grammes, pour une personne, sans étapes
  {
    kind: 'idea',
    title: 'Petit-déj yaourt, flocons et myrtilles',
    servings: 1,
    tags: ['Petit-déj', 'Rapide'],
    ingredients: [
      i('2 yaourts nature', 'Yaourt ou lait fermenté, nature', 250),
      i('Flocons d’avoine', "Flocons d'avoine", 40),
      i('Myrtilles', 'Myrtille, crue', 80),
      i('1 cuillère à café de miel', 'Miel', 10),
    ],
  },
  {
    kind: 'idea',
    title: 'Tartines beurre et confiture',
    servings: 1,
    tags: ['Petit-déj', 'Rapide'],
    ingredients: [
      i('2 tranches de pain complet', 'Pain complet ou intégral (à la farine T150)', 80),
      i('Beurre', 'Beurre à 80% MG minimum, doux', 10),
      i('Confiture de fraise', 'Confiture de fraise (extra ou classique)', 30),
    ],
  },
  {
    kind: 'idea',
    title: 'Poulet, riz et brocolis',
    servings: 1,
    tags: ['Plat', 'Riche en protéines', 'Léger'],
    ingredients: [
      i('Poulet grillé', 'Poulet, filet sans peau grillé/poêlé', 150),
      i('Riz cuit', 'Riz blanc, cuit, sans sel ajouté', 150),
      i('Brocolis vapeur', 'Brocoli, cuit à la vapeur', 200),
      i('1 cuillère à café d’huile d’olive', OLIVE, 5),
    ],
  },
  {
    kind: 'idea',
    title: 'Saumon et patate douce',
    servings: 1,
    tags: ['Plat', 'Riche en protéines'],
    ingredients: [
      i('Pavé de saumon cuit au four', 'Saumon, élevage, rôti/cuit au four', 130),
      i('Patate douce cuite', 'Patate douce, cuite', 200),
      i('1 cuillère à café d’huile d’olive', OLIVE, 5),
    ],
  },
  {
    kind: 'idea',
    title: 'Collation pomme et amandes',
    servings: 1,
    tags: ['Collation', 'Rapide'],
    ingredients: [
      i('1 pomme', 'Pomme, chair et peau, crue', 150),
      i('Une petite poignée d’amandes', 'Amande, avec peau, sans sel ajouté', 20),
    ],
  },
  {
    kind: 'idea',
    title: 'Wrap jambon crudités',
    servings: 1,
    tags: ['Plat', 'Rapide'],
    ingredients: [
      i('1 grande tortilla de blé', 'Tortilla souple (à garnir), à base de blé', 60),
      i('2 tranches de jambon', 'Jambon cuit, supérieur, découenné', 80),
      i(
        'Fromage frais à tartiner allégé',
        'Fromage frais ou spécialité fromagère non affinée, nature, à tartiner, en barquette, allégée en matière grasse',
        20,
      ),
      i('Salade', 'Laitue, crue', 20),
      i('Tomate en rondelles', 'Tomate ronde, crue', 60),
      i('Carotte râpée', 'Carotte, crue', 50),
    ],
  },
];

async function ensureMijote() {
  const existing = await User.findOne({ where: { email: MIJOTE.email } });
  if (existing) return existing;
  const passwordHash = await hashPassword(randomBytes(24).toString('base64url'));
  return sequelize.transaction(async (transaction) => {
    const user = await User.create({ ...MIJOTE, passwordHash }, { transaction });
    await mealSlotsRepository.createDefaults(user.id, { transaction });
    return user;
  });
}

// Tous les aliments d'un coup ; null si l'un d'eux manque (rien n'est écrit dans ce cas)
async function loadFoods() {
  const names = [...new Set(RECIPES.flatMap((r) => r.ingredients.map((l) => l.food)))].filter(
    Boolean,
  );
  const foods = await Food.findAll({ where: { source: 'ciqual', name: names, archivedAt: null } });
  const byName = new Map(foods.map((f) => [f.name, f]));
  const missing = names.filter((name) => !byName.has(name));
  return { byName, missing };
}

async function loadTags() {
  const names = [...new Set(RECIPES.flatMap((r) => r.tags))];
  const tags = await Tag.findAll({ where: { name: names } });
  const ids = new Map(tags.map((t) => [t.name, t.id]));
  return { ids, missing: names.filter((name) => !ids.has(name)) };
}

// Contenu d'une fiche du script, au format de l'API (sans le type, qui ne change pas)
const contentOf = (recipe, foods, tags) => ({
  title: recipe.title,
  description: recipe.description ?? null,
  instructions: recipe.steps?.join('\n') ?? null,
  servings: recipe.servings,
  piecesPerServing: recipe.pieces?.[0] ?? null,
  pieceName: recipe.pieces?.[1] ?? null,
  prepTimeMinutes: recipe.prep ?? null,
  cookTimeMinutes: recipe.cook ?? null,
  visibility: 'public',
  sharedWith: [],
  tagIds: recipe.tags.filter((name) => tags.ids.has(name)).map((name) => tags.ids.get(name)),
  ingredients: recipe.ingredients.map((line) => ({
    label: line.label,
    foodId: line.food ? foods.byName.get(line.food).id : null,
    grams: line.food ? line.grams : null,
    isNegligible: line.negligible,
  })),
});

const describe = (r) => {
  const { caloriesPerServing: kcal, proteinsPerServing: prot, isComplete } = r.nutrition;
  return `  - ${r.kind === 'idea' ? 'Assiette' : 'Recette '} ${r.title} : ${kcal == null ? '?' : Math.round(kcal)} kcal, ${prot == null ? '?' : Math.round(prot)} g de protéines par part${isComplete ? '' : ' (calcul incomplet)'}`;
};

async function fill({ updateExisting }) {
  const foods = await loadFoods();
  if (foods.missing.length > 0) {
    throw new Error(
      `Aliments Ciqual introuvables, rien n'a été ajouté : ${foods.missing.join(' ; ')}`,
    );
  }
  const tags = await loadTags();
  const mijote = await ensureMijote();

  const created = [];
  const updated = [];
  for (const recipe of RECIPES) {
    const existing = await Recipe.findOne({
      where: { ownerId: mijote.id, kind: recipe.kind, title: recipe.title },
    });
    if (existing && !updateExisting) continue;
    if (existing) {
      const body = updateRecipeBody.parse(contentOf(recipe, foods, tags));
      updated.push(await recipes.update(mijote.id, existing.id, body));
    } else {
      const body = createRecipeBody.parse({ kind: recipe.kind, ...contentOf(recipe, foods, tags) });
      created.push(await recipes.create(mijote.id, body));
    }
  }

  console.log(`Compte « Mijote » : ${MIJOTE.email}`);
  console.log(
    updateExisting
      ? `Fiches créées : ${created.length}, mises à jour : ${updated.length} (sur ${RECIPES.length})`
      : `Fiches créées : ${created.length} (sur ${RECIPES.length}, les autres existaient déjà)`,
  );
  for (const r of created) console.log(describe(r));
  if (updated.length > 0) console.log('Mises à jour :');
  for (const r of updated) console.log(describe(r));
  if (tags.missing.length > 0) {
    console.log(
      `⚠ Étiquettes absentes, non posées (à créer dans l'admin, puis relancer avec -- --mettre-a-jour) : ${tags.missing.join(', ')}`,
    );
  }
}

async function remove() {
  const mijote = await User.findOne({ where: { email: MIJOTE.email } });
  if (!mijote) {
    console.log('Pas de compte « Mijote » : rien à retirer.');
    return;
  }
  const deleted = await Recipe.destroy({ where: { ownerId: mijote.id } });
  await mijote.destroy();
  console.log(`Retirés : ${deleted} fiches et le compte « Mijote ».`);
}

const [, , option] = process.argv;
if (option && option !== '--retirer' && option !== '--mettre-a-jour') {
  console.error('Usage : npm run base:fill [-- --mettre-a-jour | -- --retirer]');
  process.exit(1);
}

try {
  if (option === '--retirer') await remove();
  else await fill({ updateExisting: option === '--mettre-a-jour' });
} catch (error) {
  console.error(`✖ ${error.message}`);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
