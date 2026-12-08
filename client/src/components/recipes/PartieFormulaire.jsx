import { useId } from 'react';

// Une partie numérotée du formulaire (« 1 La recette », « 2 Ingrédients »…), dans une carte blanche.
// `statut` : « fait » (rond noir), « actif » (rond tomate), « attente » (rond vide). `etat` : petit texte à droite.
const RONDS = {
  fait: 'bg-encre text-surface',
  actif: 'bg-tomate text-sur-tomate',
  attente: 'border-[1.5px] border-tirets bg-surface text-encre-2',
};

export default function PartieFormulaire({ numero, titre, statut = 'actif', etat, children }) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-3 rounded-panneau bg-surface p-4 lg:p-5.5"
    >
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className={`grid size-7 shrink-0 place-items-center rounded-full text-[15px] font-extrabold ${RONDS[statut]}`}
        >
          {numero}
        </span>
        <h2 id={id} className="text-[17px] font-bold">
          {titre}
        </h2>
        {etat && <span className="ml-auto text-mention text-encre-2 lg:text-ui">{etat}</span>}
      </div>
      {children}
    </section>
  );
}
