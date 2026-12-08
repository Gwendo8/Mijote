import { formatGrammes } from '../../utils/foods.js';

const LIGNES = [
  { cle: 'proteinsG', libelle: 'Protéines', couleur: 'bg-prot' },
  { cle: 'carbsG', libelle: 'Glucides', couleur: 'bg-gluc' },
  { cle: 'fatsG', libelle: 'Lipides', couleur: 'bg-lip' },
];

// Légende d'une portion : un carré de la couleur du macro, son nom et ses grammes.
// `values` : { proteinsG, carbsG, fatsG } (null = inconnu, écrit « — »).
export default function LegendeMacros({ values }) {
  return (
    <dl className="flex flex-col gap-1.5 text-ui">
      {LIGNES.map(({ cle, libelle, couleur }) => (
        <div key={cle} className="flex items-center gap-2">
          <dt className="flex items-center gap-2">
            <i aria-hidden="true" className={`size-2.5 shrink-0 rounded-[3px] ${couleur}`} />
            {libelle}
          </dt>
          <dd className="ml-auto pl-2.5 font-bold">
            {formatGrammes(values[cle] === null ? null : Math.round(values[cle] * 10) / 10)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
