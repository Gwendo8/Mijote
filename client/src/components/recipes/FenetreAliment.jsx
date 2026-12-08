import { useState } from 'react';
import { useSession } from '../../hooks/auth/useSession.js';
import { useCreateFood } from '../../hooks/foods/useFoodActions.js';
import { getFood, searchFoods } from '../../services/foods/foodsService.js';
import { foodName, memeNom, parseDecimal } from '../../utils/foods.js';
import { lireQuantite } from '../../utils/quantites.js';
import { nomDeLaLigne } from '../../utils/ingredients.js';
import FenetreCorrection from '../foods/FenetreCorrection.jsx';
import FormulaireAliment from '../foods/FormulaireAliment.jsx';
import SelecteurAliment from '../foods/SelecteurAliment.jsx';
import Fenetre from '../ui/Fenetre.jsx';

const lien =
  'cursor-pointer font-semibold underline decoration-tomate decoration-2 underline-offset-3';

// « Quel aliment pour « 400 ml de lait de coco » ? » : feuille (téléphone) ou fenêtre (PC) pour changer l'aliment
// d'une ligne. On y cherche, on voit le poids compté (lu dans la ligne, modifiable ; si la ligne ne le dit pas,
// « 1 pot », on le demande), on garde l'aliment, ou on choisit « Ne pas compter » / « Créer l'aliment ».
// Une ligne qui a déjà un aliment s'ouvre sur son poids (« Changer d'aliment » ramène à la recherche).
// Aliment sans calories (« Tomate, séchée » dans Ciqual, 2026-12-08) : « Compléter les calories » crée MON aliment,
// rempli avec le nom et les valeurs connues, je n'ajoute que les calories ; si j'ai déjà un aliment de ce nom, il est
// repris (jamais deux aliments du même nom chez moi). L'admin peut aussi « Corriger cet aliment (pour tout le monde) ».
export default function FenetreAliment({ row, onChoose, onSkip, onClose }) {
  const { user } = useSession();
  const [creation, setCreation] = useState(false);
  const [completion, setCompletion] = useState(null); // { food, grams } : l'aliment à compléter
  const [correction, setCorrection] = useState(null); // aliment commun en cours de correction (admin)
  const [courant, setCourant] = useState(null); // aliment relu après une correction
  const create = useCreateFood();
  const texte = row.label.trim();

  async function creer(values) {
    const result = await create.run(values);
    if (result.ok) onChoose(result.data, completion?.grams);
  }

  async function completer(food, gramsText) {
    const grams = parseDecimal(gramsText) ?? undefined;
    // Déjà complété une fois : on reprend mon aliment au lieu d'en créer un deuxième
    const miens = await searchFoods({ q: food.name, source: 'user', limit: 20 })
      .then((page) => page.items)
      .catch(() => []);
    const dejaLa = miens.find((item) => memeNom(item.name, food.name));
    if (dejaLa) return onChoose(dejaLa, grams);
    setCompletion({ food, grams });
  }

  async function corrige(food) {
    setCorrection(null);
    const frais = await getFood(food.id).catch(() => null);
    if (frais) setCourant(frais);
  }

  if (correction) {
    return (
      <FenetreCorrection
        food={correction}
        onClose={() => setCorrection(null)}
        onDone={() => corrige(correction)}
      />
    );
  }

  if (completion) {
    const { food } = completion;
    return (
      <Fenetre titre="Compléter les calories" onClose={onClose}>
        <div className="space-y-4">
          <p className="-mt-1 text-ui text-encre-2">
            {food.source === 'off' ? 'Open Food Facts' : 'Ciqual'} ne donne pas les calories de «{' '}
            {foodName(food)} ». Indique-les pour 100 g (sur l’emballage, par exemple) : ton aliment
            servira dans toutes tes recettes.
          </p>
          <FormulaireAliment
            initial={{
              name: food.name,
              proteinsG: food.proteinsG,
              carbsG: food.carbsG,
              fatsG: food.fatsG,
            }}
            pending={create.pending}
            error={create.error}
            fieldErrors={create.fieldErrors}
            onSubmit={creer}
            onCancel={() => setCompletion(null)}
          />
        </div>
      </Fenetre>
    );
  }

  return (
    <Fenetre titre={`Quel aliment pour « ${texte} » ?`} onClose={onClose}>
      {creation ? (
        <FormulaireAliment
          initial={{ name: nomDeLaLigne(texte) }}
          pending={create.pending}
          error={create.error}
          fieldErrors={create.fieldErrors}
          onSubmit={creer}
          onCancel={() => setCreation(false)}
        />
      ) : (
        <div className="space-y-4">
          <p className="-mt-1 text-ui text-encre-2">
            Mijote s’en sert pour compter les calories de cette ligne.
          </p>
          <SelecteurAliment
            key={courant ? `corrige-${courant.id}-${courant.energyKcal}` : 'ligne'}
            submitLabel="Garder cet aliment"
            initialQuery={row.word || nomDeLaLigne(texte)}
            initialFood={courant ?? row.food}
            initialGrams={row.gramsText || ''}
            demanderPoids
            quantite={lireQuantite(texte)}
            onAdd={({ food, grams }) => onChoose(food, grams)}
            onCompleter={completer}
            onCorriger={user?.role === 'admin' ? setCorrection : undefined}
          />
          {row.food && (
            <p className="text-mention text-encre-2">Aliment actuel : {foodName(row.food)}.</p>
          )}
          <div className="flex justify-between gap-3 text-ui">
            <button type="button" onClick={onSkip} className={lien}>
              Ne pas compter (0 kcal)
            </button>
            <button type="button" onClick={() => setCreation(true)} className={lien}>
              Créer l’aliment
            </button>
          </div>
        </div>
      )}
    </Fenetre>
  );
}
