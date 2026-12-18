import { useEffect, useState } from 'react';
import { Link2 } from 'lucide-react';
import { useSession } from '../../hooks/auth/useSession.js';
import { useIngredients } from '../../hooks/recipes/useIngredients.js';
import { IDEA_NEEDS_FOOD, recipeFormSchema, recipeFormValues } from '../../schemas/recipes.js';
import { foodName, parseDecimal, toFieldText } from '../../utils/foods.js';
import { grammesDeLaLigne, nomDeLaLigne } from '../../utils/ingredients.js';
import { lireQuantite } from '../../utils/quantites.js';
import {
  computeNutrition,
  emptyRow,
  emptyStep,
  ingredientBody,
  rowFromIngredient,
  rowsFromDraft,
  stepsFromText,
  stepsToText,
  visibiliteLabel,
} from '../../utils/recipes.js';
import { macroShares, proteinOnlyShares } from '../../utils/macros.js';
import { validate } from '../../utils/validate.js';
import Champ from '../ui/Champ.jsx';
import ChampTexteLong from '../ui/ChampTexteLong.jsx';
import MessageErreur from '../ui/MessageErreur.jsx';
import ChampsEtapes from './ChampsEtapes.jsx';
import ChampPhoto from './ChampPhoto.jsx';
import ChoixEtiquettes from './ChoixEtiquettes.jsx';
import CorrectionALaMain from './CorrectionALaMain.jsx';
import { FORM_ID } from './formId.js';
import LignesIngredients from './LignesIngredients.jsx';
import ChampPieces from './ChampPieces.jsx';
import PartageReplie from './PartageReplie.jsx';
import PartieFormulaire from './PartieFormulaire.jsx';
import { BarreTotale, CarteTotale } from './ResumeTotal.jsx';

export { FORM_ID };

// Au moins un champ d'étape pour commencer
const startSteps = (text) => {
  const steps = stepsFromText(text);
  return steps.length > 0 ? steps : [emptyStep()];
};

const lien =
  'cursor-pointer self-start text-ui font-semibold underline decoration-tomate decoration-2 underline-offset-3';

// Une assiette garde le nom de l'aliment comme texte de ligne : on le montre comme on le saisirait (« 40 g de … »).
function ligneAssiette(row) {
  const grams = parseDecimal(row.gramsText);
  if (!row.food || !grams || lireQuantite(row.label)) return row;
  return { ...row, label: `${row.gramsText} g de ${row.label}` };
}

// Point de départ du formulaire : la recette qu'on modifie, le brouillon d'un import, ou rien.
function initialState({ initial, draft, sourceUrl, idee }) {
  const source = initial ?? draft ?? {};
  let rows = initial
    ? initial.ingredients.map(rowFromIngredient)
    : draft
      ? rowsFromDraft(draft.ingredients)
      : [];
  if (idee) rows = rows.map(ligneAssiette);
  return {
    fields: {
      title: source.title ?? '',
      description: source.description ?? '',
      servings: String(source.servings ?? 1),
      piecesPerServing: toFieldText(source.piecesPerServing),
      pieceName: source.pieceName ?? '',
      prepTimeMinutes: toFieldText(source.prepTimeMinutes),
      cookTimeMinutes: toFieldText(source.cookTimeMinutes),
      sourceUrl: source.sourceUrl ?? sourceUrl ?? '',
      caloriesManual: toFieldText(initial?.caloriesPerServingManual),
      proteinsManual: toFieldText(initial?.proteinsPerServingManual),
    },
    steps: startSteps(source.instructions),
    rows: rows.length > 0 ? rows : [emptyRow()],
    tagIds: initial?.tags.map((tag) => tag.id) ?? [],
    visibility: {
      visibility: initial?.visibility ?? 'private',
      people: initial?.sharedWith ?? [],
    },
    manualOpen:
      initial?.caloriesPerServingManual != null || initial?.proteinsPerServingManual != null,
  };
}

// Compté : « pas compté » (0 kcal), ou un aliment dont on connaît les calories, avec ses grammes (même règle que
// computeNutrition et que le serveur ; un aliment sans calories reste « à compléter »).
const estCompte = (row) =>
  row.isNegligible ||
  Boolean(row.food && row.food.energyKcal !== null && (parseDecimal(row.gramsText) ?? 0) > 0);

// Formulaire d'une recette (ou d'une assiette avec kind="idea") : création et modification, en 4 parties numérotées
// (1 La recette, 2 Ingrédients, 3 Étapes, 4 Partage et étiquettes ; une assiette n'a pas d'étapes : 3 parties).
// Maquette design/variantes/19-nouvelle-recette-mix.html. Le total par part reste visible (barre du bas sur téléphone,
// carte à droite sur PC). Vérifie les saisies avant l'envoi (mêmes messages que l'API) ; les erreurs de l'API
// (`fieldErrors`) s'affichent aussi sous les champs. `onSubmit(body, photo)` reçoit le corps prêt pour l'API et
// { file, removed } pour la photo. L'adresse de la photo d'un import (`draft.imageUrl`) part dans `photoUrl`
// (création seulement) : le serveur la télécharge.
export default function FormulaireRecette({
  kind = 'recipe',
  initial = null,
  draft = null,
  sourceUrl = '',
  pending = false,
  error = null,
  fieldErrors = {},
  onSubmit,
}) {
  const { user } = useSession();
  const idee = kind === 'idea';
  const [start] = useState(() => initialState({ initial, draft, sourceUrl, idee }));
  const ingredients = useIngredients(start.rows, { resolveAtStart: !initial });
  const [fields, setFields] = useState(start.fields);
  const [steps, setSteps] = useState(start.steps);
  const [tagIds, setTagIds] = useState(start.tagIds);
  const [visibility, setVisibility] = useState(start.visibility);
  const [manualOpen, setManualOpen] = useState(start.manualOpen);
  const [detailsOpen, setDetailsOpen] = useState(
    Boolean(start.fields.description || start.fields.sourceUrl),
  );
  const [errors, setErrors] = useState({});
  const [errorKeys, setErrorKeys] = useState({}); // erreurs des lignes, par clé de ligne
  const [photo, setPhoto] = useState({ file: null, preview: null, removed: false });
  const [photoError, setPhotoError] = useState('');

  // Aperçu d'une photo choisie : l'adresse locale est libérée quand elle change ou à la fermeture
  useEffect(() => () => photo.preview && URL.revokeObjectURL(photo.preview), [photo.preview]);

  const change = (field) => (event) => setFields({ ...fields, [field]: event.target.value });
  const shown = { ...fieldErrors, ...errors };
  const { rows } = ingredients;
  const lignes = rows.filter((row) => row.label.trim());

  // Erreurs de l'API sur une ligne (« ingredients.2.label ») : l'indice est celui des lignes envoyées
  const ingredientErrors = { ...errorKeys };
  for (const [key, message] of Object.entries(fieldErrors)) {
    const match = /^ingredients\.(\d+)\.(?:label|grams)$/.exec(key);
    if (match && lignes[Number(match[1])])
      ingredientErrors[lignes[Number(match[1])].key] ??= message;
  }

  const calcul = computeNutrition(lignes, fields.servings);
  const apercuPhoto =
    photo.preview ?? (photo.removed ? null : (initial?.photoUrl ?? draft?.imageUrl ?? null));
  const manquantes = lignes.filter((row) => !estCompte(row));
  const auMoinsUn = lignes.some((row) => !row.isNegligible && estCompte(row));

  // « Avec la pâte de curry rouge : 323 kcal par part (+9) » : l'effet de la proposition en surbrillance
  let survol = null;
  const question = ingredients.openKey ? ingredients.infos[ingredients.openKey]?.question : null;
  const proposee = question?.foods.slice(0, 4)[ingredients.highlight];
  if (proposee && !manualOpen) {
    const ligne = lignes.find((row) => row.key === ingredients.openKey);
    const grammes = ligne && grammesDeLaLigne(ligne.label, proposee);
    if (grammes) {
      const avec = computeNutrition(
        lignes.map((row) =>
          row.key === ligne.key ? { ...row, food: proposee, gramsText: grammes } : row,
        ),
        fields.servings,
      );
      survol = {
        nom: foodName(proposee),
        kcal: avec.perServing.calories,
        diff: avec.perServing.calories - calcul.perServing.calories,
      };
    }
  }

  const kcalResume = manualOpen
    ? parseDecimal(fields.caloriesManual)
    : auMoinsUn
      ? calcul.perServing.calories
      : null;
  const resume = {
    kcal: kcalResume,
    // Rien de calculé (aucune ligne comptée) : `null` partout, affiché « – » comme les « ? kcal », au lieu de
    // « 0 g » inventés (choix de l'utilisatrice, 2026-12-16).
    macros: manualOpen
      ? { proteins: parseDecimal(fields.proteinsManual) ?? undefined }
      : auMoinsUn
        ? calcul.perServing
        : { proteins: null, carbs: null, fats: null },
    // Saisie à la main : glucides et lipides inconnus, donc la part des protéines en bleu et le reste en gris
    // (comme la fiche), pas un anneau tout bleu.
    partages: manualOpen
      ? proteinOnlyShares(kcalResume, parseDecimal(fields.proteinsManual))
      : macroShares(calcul.perServing),
    parts: Math.max(1, Number(fields.servings) || 1),
    manquants: manualOpen ? [] : manquantes.map((row) => nomDeLaLigne(row.label) || 'une ligne'),
    manuel: manualOpen,
    survol,
  };

  function pickPhoto(file) {
    if (file.size > 25 * 1024 * 1024) {
      return setPhotoError('Cette photo est trop lourde. Choisis une image de moins de 25 Mo.');
    }
    setPhotoError('');
    setPhoto({ file, preview: URL.createObjectURL(file), removed: false });
  }

  function submit(event) {
    event.preventDefault();
    const corps = lignes.map((row) => ({
      ...ingredientBody(row),
      // Une assiette garde le nom de l'aliment comme texte (la quantité est dans les grammes)
      ...(idee && row.food ? { label: foodName(row.food) } : {}),
    }));
    const values = recipeFormValues(
      {
        ...fields,
        instructions: stepsToText(steps),
        ...visibility,
        sharedWith: visibility.people.map((person) => person.id),
      },
      corps,
    );
    if (!manualOpen) {
      values.caloriesPerServingManual = null;
      values.proteinsPerServingManual = null;
    }
    const result = validate(recipeFormSchema, values);
    const found = { ...(result.errors ?? {}) };
    const parLigne = {};
    for (const [key, message] of Object.entries(found)) {
      const match = /^ingredients\.(\d+)\.(?:label|grams)$/.exec(key);
      if (match && lignes[Number(match[1])]) parLigne[lignes[Number(match[1])].key] = message;
    }
    if (idee && !lignes.some((row) => row.food && (parseDecimal(row.gramsText) ?? 0) > 0)) {
      found.ingredients = IDEA_NEEDS_FOOD;
    }
    setErrors(found);
    setErrorKeys(parLigne);
    if (Object.keys(found).length > 0) return;

    const data = result.data;
    const body = {
      title: data.title,
      description: data.description || null,
      instructions: idee ? null : data.instructions || null,
      servings: data.servings,
      piecesPerServing: idee ? null : data.piecesPerServing,
      pieceName: idee ? null : data.pieceName,
      prepTimeMinutes: idee ? null : data.prepTimeMinutes,
      cookTimeMinutes: idee ? null : data.cookTimeMinutes,
      sourceUrl: data.sourceUrl || null,
      visibility: data.visibility,
      sharedWith: data.visibility === 'shared' ? data.sharedWith : [],
      tagIds,
      caloriesPerServingManual: data.caloriesPerServingManual,
      proteinsPerServingManual: data.proteinsPerServingManual,
      ingredients: data.ingredients,
    };
    if (!initial && draft?.imageUrl && !photo.file && !photo.removed)
      body.photoUrl = draft.imageUrl;
    onSubmit(body, { file: photo.file, removed: photo.removed && !photo.file });
  }

  const nombre = (field, label, extra = {}) => (
    <Champ
      label={label}
      name={field}
      inputMode="numeric"
      autoComplete="off"
      value={fields[field]}
      onChange={change(field)}
      error={shown[field]}
      {...extra}
    />
  );

  const generale = error && Object.keys(fieldErrors).length === 0 ? error : null;
  const titreOk = fields.title.trim() !== '';
  const libelle = idee ? 'Enregistrer l’assiette' : 'Enregistrer la recette';
  const numeroPartage = idee ? 3 : 4;
  const stepsEcrites = steps.some((step) => step.text.trim());
  const parties = [
    {
      numero: 1,
      nom: idee ? 'L’idée' : 'La recette',
      statut: titreOk ? 'fait' : 'actif',
      detail: titreOk
        ? `titre, ${resume.parts} ${resume.parts > 1 ? 'parts' : 'part'}`
        : 'titre à écrire',
    },
    {
      numero: 2,
      nom: idee ? 'Dans l’assiette' : 'Ingrédients',
      statut: lignes.length === 0 ? 'attente' : manquantes.length > 0 ? 'actif' : 'fait',
      detail:
        lignes.length === 0
          ? 'à écrire'
          : manquantes.length > 0
            ? `${manquantes.length} à préciser`
            : 'tout est compté',
      alerte: manquantes.length > 0,
    },
    ...(idee
      ? []
      : [
          {
            numero: 3,
            nom: 'Étapes',
            statut: stepsEcrites ? 'fait' : 'attente',
            detail: stepsEcrites ? 'écrites' : 'à écrire',
          },
        ]),
    {
      numero: numeroPartage,
      nom: 'Partage',
      statut: 'attente',
      detail: visibiliteLabel(visibility.visibility),
    },
  ];

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate>
      <p className="mb-3 text-[13.5px] text-encre-2 lg:hidden">
        Seul le titre est obligatoire. Le reste peut attendre.
      </p>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-7 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4 lg:gap-5">
          <PartieFormulaire
            numero={1}
            titre={idee ? 'L’idée' : 'La recette'}
            statut={titreOk ? 'fait' : 'actif'}
            etat={<span className="hidden lg:inline">seul le titre est obligatoire</span>}
          >
            <ChampPhoto
              apercu={apercuPhoto}
              kcal={resume.kcal}
              partages={resume.partages}
              onPick={pickPhoto}
              onRemove={() => setPhoto({ file: null, preview: null, removed: true })}
              error={photoError}
            />
            <Champ
              label={idee ? 'Nom de l’assiette' : 'Titre'}
              name="title"
              autoComplete="off"
              value={fields.title}
              onChange={change('title')}
              error={shown.title}
            />
            <div
              className={`grid gap-3 ${idee ? 'grid-cols-1 lg:max-w-40' : 'grid-cols-3 lg:max-w-md'}`}
            >
              {nombre('servings', 'Parts', { placeholder: '1' })}
              {!idee && nombre('prepTimeMinutes', 'Prépa.', { placeholder: 'min' })}
              {!idee && nombre('cookTimeMinutes', 'Cuisson', { placeholder: 'min' })}
            </div>
            {!idee && (
              <ChampPieces
                nombre={fields.piecesPerServing}
                nom={fields.pieceName}
                onNombre={change('piecesPerServing')}
                onNom={change('pieceName')}
                erreurNombre={shown.piecesPerServing}
                erreurNom={shown.pieceName}
              />
            )}
            {detailsOpen ? (
              <div className="space-y-3">
                <ChampTexteLong
                  label="Description (facultatif)"
                  name="description"
                  rows={2}
                  value={fields.description}
                  onChange={change('description')}
                  error={shown.description}
                />
                {!idee && (
                  <Champ
                    label="Lien d’origine (facultatif)"
                    name="sourceUrl"
                    type="url"
                    icone={Link2}
                    autoComplete="off"
                    inputMode="url"
                    placeholder="https://"
                    value={fields.sourceUrl}
                    onChange={change('sourceUrl')}
                    error={shown.sourceUrl}
                  />
                )}
              </div>
            ) : (
              <button type="button" onClick={() => setDetailsOpen(true)} className={lien}>
                {idee ? 'Ajouter une description' : 'Ajouter une description ou un lien'}
              </button>
            )}
          </PartieFormulaire>

          <PartieFormulaire
            numero={2}
            titre={idee ? 'Dans l’assiette' : 'Ingrédients'}
            statut={parties[1].statut}
            etat={
              lignes.length > 0 && `${lignes.filter(estCompte).length} sur ${lignes.length} comptés`
            }
          >
            <LignesIngredients
              ingredients={ingredients}
              errors={ingredientErrors}
              error={shown.ingredients}
              idee={idee}
            >
              <CorrectionALaMain
                ouvert={manualOpen}
                fields={fields}
                errors={shown}
                onChange={change}
                onOpen={() => setManualOpen(true)}
                onClose={() => {
                  setManualOpen(false);
                  setFields({ ...fields, caloriesManual: '', proteinsManual: '' });
                }}
              />
            </LignesIngredients>
          </PartieFormulaire>

          {!idee && (
            <PartieFormulaire
              numero={3}
              titre="Étapes"
              statut={stepsEcrites ? 'fait' : 'attente'}
              etat="une par case"
            >
              <ChampsEtapes steps={steps} onChange={setSteps} error={shown.instructions} />
            </PartieFormulaire>
          )}

          <PartieFormulaire numero={numeroPartage} titre="Partage et étiquettes" statut="attente">
            <PartageReplie
              value={visibility}
              onChange={setVisibility}
              userId={user?.id}
              error={shown.sharedWith}
            />
            <ChoixEtiquettes value={tagIds} onChange={setTagIds} />
          </PartieFormulaire>

          <MessageErreur>{generale}</MessageErreur>
        </div>
        <CarteTotale resume={resume} parties={parties} />
      </div>
      <BarreTotale resume={resume} libelle={libelle} pending={pending} />
    </form>
  );
}
