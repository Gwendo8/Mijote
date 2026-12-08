import { useState } from 'react';
import { useCreateFood } from '../../hooks/foods/useFoodActions.js';
import { foodName } from '../../utils/foods.js';
import { lireQuantite } from '../../utils/quantites.js';
import { nomDeLaLigne } from '../../utils/ingredients.js';
import FormulaireAliment from '../foods/FormulaireAliment.jsx';
import SelecteurAliment from '../foods/SelecteurAliment.jsx';
import Fenetre from '../ui/Fenetre.jsx';

const lien =
  'cursor-pointer font-semibold underline decoration-tomate decoration-2 underline-offset-3';

// « Quel aliment pour « 400 ml de lait de coco » ? » : feuille (téléphone) ou fenêtre (PC) pour changer l'aliment
// d'une ligne. On y cherche, on voit le poids compté (lu dans la ligne, modifiable ; si la ligne ne le dit pas,
// « 1 pot », on le demande), on garde l'aliment, ou on choisit « Ne pas compter » / « Créer l'aliment ».
// Une ligne qui a déjà un aliment s'ouvre sur son poids (« Changer d'aliment » ramène à la recherche).
export default function FenetreAliment({ row, onChoose, onSkip, onClose }) {
  const [creation, setCreation] = useState(false);
  const create = useCreateFood();
  const texte = row.label.trim();

  async function creer(values) {
    const result = await create.run(values);
    if (result.ok) onChoose(result.data, undefined);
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
            submitLabel="Garder cet aliment"
            initialQuery={row.word || nomDeLaLigne(texte)}
            initialFood={row.food}
            initialGrams={row.gramsText || ''}
            demanderPoids
            quantite={lireQuantite(texte)}
            onAdd={({ food, grams }) => onChoose(food, grams)}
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
