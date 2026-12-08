import { useState } from 'react';
import { ClipboardList, Plus } from 'lucide-react';
import Bouton from '../ui/Bouton.jsx';
import Fenetre from '../ui/Fenetre.jsx';
import MessageErreur from '../ui/MessageErreur.jsx';
import FenetreAliment from './FenetreAliment.jsx';
import LigneIngredientSaisie from './LigneIngredientSaisie.jsx';

const EXEMPLE = '400 g de pois chiches\n1 oignon\n2 c. à s. de pâte de curry';

// Le contenu de la partie « Ingrédients » (ou « Dans l'assiette ») : une zone de texte par ligne, « Ajoute une ligne… »,
// « Coller toute une liste ». Tout l'état vient de `useIngredients` (`ingredients`) ; `errors` : messages par clé de ligne.
export default function LignesIngredients({
  ingredients,
  errors = {},
  error,
  idee = false,
  children,
}) {
  const { rows, infos, openKey, highlight, toFocus } = ingredients;
  const [sheet, setSheet] = useState(null); // clé de la ligne dont on change l'aliment
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState('');
  // La feuille ouverte : celle qu'on a touchée, ou celle que le choix d'un aliment incomplet demande d'ouvrir
  const ouverte = sheet ?? ingredients.aCompleter;
  const sheetRow = rows.find((row) => row.key === ouverte);
  const fermer = () => {
    setSheet(null);
    ingredients.clearACompleter();
  };

  function paste(event) {
    event.preventDefault();
    ingredients.pasteList(pasted);
    setPasted('');
    setPasting(false);
  }

  return (
    <>
      <p className="-mt-1 text-[13.5px] leading-snug text-encre-2">
        {idee
          ? 'Un aliment par ligne, avec son poids : « 40 g de flocons d’avoine ».'
          : 'Une ligne par ingrédient, quantité comprise, comme sur ta recette.'}
      </p>
      <ul>
        {rows.map((row, index) => (
          <LigneIngredientSaisie
            key={row.key}
            row={row}
            numero={index + 1}
            info={infos[row.key]}
            ouverte={openKey === row.key}
            survol={highlight}
            erreur={errors[row.key]}
            prendreLeFocus={toFocus === row.key}
            onLabel={(label) => ingredients.setLabel(row.key, label)}
            onRemove={() => ingredients.removeRow(row.key)}
            onFocus={() => ingredients.onFocusRow(row.key)}
            onKey={(event) => {
              if (ingredients.onKeyRow(row.key, event)) return true;
              if (event.key === 'Enter' && row.label.trim()) ingredients.addRow();
              return false;
            }}
            onOpenSheet={() => setSheet(row.key)}
            onReopen={() => ingredients.reopenQuestion(row.key)}
            onChoose={(food) => ingredients.chooseFromQuestion(row.key, food)}
            onSkip={() => ingredients.skip(row.key)}
            onLater={ingredients.closeQuestion}
          />
        ))}
      </ul>
      <MessageErreur>{error}</MessageErreur>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Bouton type="contour" className="min-h-11! px-3.5" onClick={ingredients.addRow}>
          <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
          Ajoute une ligne…
        </Bouton>
        <button
          type="button"
          onClick={() => setPasting(true)}
          className="inline-flex cursor-pointer items-center gap-1.5 text-ui font-semibold underline decoration-tomate decoration-2 underline-offset-3"
        >
          <ClipboardList size={16} strokeWidth={1.8} aria-hidden="true" />
          Coller toute une liste
        </button>
      </div>
      {children}

      {sheetRow && (
        <FenetreAliment
          row={sheetRow}
          onChoose={(food, grams) => {
            ingredients.chooseFood(sheetRow.key, food, grams);
            fermer();
          }}
          onSkip={() => {
            ingredients.skip(sheetRow.key);
            fermer();
          }}
          onClose={fermer}
        />
      )}
      {pasting && (
        <Fenetre titre="Coller toute une liste" onClose={() => setPasting(false)}>
          <form onSubmit={paste} className="space-y-3">
            <label htmlFor="liste-ingredients" className="block text-ui font-semibold">
              Une ligne par ingrédient
            </label>
            <textarea
              id="liste-ingredients"
              rows={8}
              value={pasted}
              onChange={(event) => setPasted(event.target.value)}
              placeholder={EXEMPLE}
              className="w-full rounded-coin border-[1.5px] border-trait bg-fond p-3 font-heading text-lecture focus:border-encre focus:bg-surface"
            />
            <Bouton htmlType="submit" disabled={pasted.trim() === ''}>
              Ajouter ces lignes
            </Bouton>
          </form>
        </Fenetre>
      )}
    </>
  );
}
