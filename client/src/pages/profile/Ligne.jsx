import { ChevronRight } from 'lucide-react';

// Une ligne : libellé à gauche, valeur en gris à droite (coupée par « … » si trop longue), chevron.
// `fort` : action (se déconnecter), sans chevron ; `rouge` : supprimer le compte.
export default function Ligne({
  icone: Icone,
  libelle,
  valeur,
  choisie = false,
  fort = false,
  rouge = false,
  chevron = true,
  ...props
}) {
  const couleur = rouge
    ? 'text-erreur font-bold'
    : choisie
      ? 'bg-tomate-clair text-tomate-fonce font-bold'
      : fort
        ? 'font-bold'
        : 'font-medium';
  return (
    <li className="border-t border-trait first:border-t-0">
      <button
        type="button"
        aria-current={choisie ? 'true' : undefined}
        // Nom lu : « Prénom, Alice » (sans la virgule, libellé et valeur seraient collés)
        aria-label={valeur ? `${libelle}, ${valeur}` : undefined}
        {...props}
        className={`flex min-h-12.5 w-full cursor-pointer items-center gap-3 px-3.5 text-left text-lecture hover:bg-fond disabled:opacity-50 ${couleur}`}
      >
        {Icone && (
          <Icone
            size={18}
            strokeWidth={1.8}
            aria-hidden="true"
            className={rouge || choisie ? '' : 'text-encre-2'}
          />
        )}
        <span className="whitespace-nowrap">{libelle}</span>
        {valeur && (
          <span className="ml-auto min-w-0 truncate font-normal text-encre-2">{valeur}</span>
        )}
        {chevron && (
          <ChevronRight
            size={16}
            strokeWidth={2}
            aria-hidden="true"
            className={`shrink-0 ${valeur ? '' : 'ml-auto'} ${choisie ? '' : 'text-tirets'}`}
          />
        )}
      </button>
    </li>
  );
}
