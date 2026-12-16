import { CircleAlert } from 'lucide-react';
import { formatNombre } from '../../utils/foods.js';
import Anneau from '../ui/Anneau.jsx';
import Bouton from '../ui/Bouton.jsx';
import { FORM_ID } from './formId.js';

// Le total par part, toujours visible : barre du bas sur téléphone, carte collée à droite sur PC.
// `resume` : { kcal, macros: { proteins, carbs, fats }, partages (répartition de l'anneau), parts, manquants: ['pâte de curry'], manuel, survol }.
// `parties` : « Où tu en es » (PC) : [{ numero, nom, detail, statut, alerte }].
const phraseManque = (manquants) => (manquants.length > 0 ? `sans ${manquants.join(', ')}` : '');

export function BarreTotale({ resume, libelle, pending }) {
  const manque = phraseManque(resume.manquants);
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2.5 border-t border-trait bg-surface px-4 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden">
      {/* Sous 360 px, pas d'anneau : « 1 250 kcal /part » n'y tenait pas sur une ligne
          (choix de l'utilisatrice, 2026-12-16 ; les calories restent écrites juste à côté) */}
      <Anneau
        taille={42}
        kcal={resume.kcal}
        partages={resume.partages}
        centre="vide"
        className="max-[360px]:hidden"
      />
      <div className="min-w-0 flex-1 leading-tight" aria-live="polite">
        <p className="text-[20px] font-extrabold tracking-tight">
          {resume.kcal === null ? '? kcal' : `${formatNombre(resume.kcal, 0)} kcal`}
          <span className="text-[13px] font-medium tracking-normal"> /part</span>
        </p>
        {manque && <p className="truncate text-[12.5px] text-erreur">{manque}</p>}
        {!manque && resume.manuel && (
          <p className="text-[12.5px] text-encre-2">corrigé à la main</p>
        )}
      </div>
      <Bouton
        htmlType="submit"
        form={FORM_ID}
        pending={pending}
        pendingLabel="Enregistrement…"
        aria-label={libelle}
        className="shrink-0 px-3.5"
      >
        Enregistrer
      </Bouton>
    </div>
  );
}

const ROND = {
  fait: 'bg-encre text-surface',
  actif: 'bg-tomate text-sur-tomate',
  attente: 'border-[1.5px] border-tirets text-encre-2',
};

export function CarteTotale({ resume, parties }) {
  const { macros } = resume;
  const manque = resume.manquants.join(', ');
  return (
    <aside
      aria-label="Total par part"
      className="sticky top-6 hidden flex-col gap-4 rounded-panneau bg-surface p-5.5 lg:flex"
    >
      <p className="text-[15px] font-bold">Par part (sur {resume.parts})</p>
      <div className="flex items-center gap-4">
        <Anneau taille={120} kcal={resume.kcal} partages={resume.partages} />
        <ul className="flex flex-1 flex-col gap-1.5 text-[14px]">
          {[
            ['Protéines', macros.proteins, 'bg-prot'],
            ['Glucides', macros.carbs, 'bg-gluc'],
            ['Lipides', macros.fats, 'bg-lip'],
          ]
            // `undefined` : valeur inconnue (saisie à la main sans glucides ni lipides), pas de ligne, jamais « 0 g ».
            // `null` : rien de calculé pour l'instant, ligne gardée avec « – ».
            .filter(([, grammes]) => grammes !== undefined)
            .map(([nom, grammes, couleur]) => (
              <li key={nom} className="flex items-center gap-2">
                <span aria-hidden="true" className={`size-2.5 rounded-[3px] ${couleur}`} />
                {nom}
                <b className="ml-auto tabular-nums">
                  {grammes === null ? '–' : `${formatNombre(grammes, 0)} g`}
                </b>
              </li>
            ))}
        </ul>
      </div>
      {manque && (
        <p className="flex items-start gap-1.5 rounded-[12px] border-[1.5px] border-dashed border-erreur bg-erreur-fond px-3 py-2.5 text-[14px] text-erreur">
          <CircleAlert size={16} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>
            <b>Sans {manque}</b> : le vrai total est un peu plus haut.
          </span>
        </p>
      )}
      {resume.survol && (
        <p className="rounded-[12px] border-[1.5px] border-dashed border-tirets px-3 py-2.5 text-[14px]">
          Avec {resume.survol.nom} :{' '}
          <b className="tabular-nums">{formatNombre(resume.survol.kcal, 0)} kcal</b> par part (
          {resume.survol.diff >= 0 ? '+' : ''}
          {formatNombre(resume.survol.diff, 0)}).
        </p>
      )}
      <hr className="border-0 border-t-[1.5px] border-dashed border-tirets" />
      <p className="text-[15px] font-bold">Où tu en es</p>
      <ul className="flex flex-col gap-2.5 text-[15px]">
        {parties.map((partie) => (
          <li key={partie.numero} className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className={`grid size-6 place-items-center rounded-full text-[13px] font-extrabold ${ROND[partie.statut]}`}
            >
              {partie.numero}
            </span>
            {partie.nom}
            <span
              className={`ml-auto text-[13.5px] ${partie.alerte ? 'font-semibold text-erreur' : 'text-encre-2'}`}
            >
              {partie.detail}
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
