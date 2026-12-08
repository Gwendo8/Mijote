import { Copy, Plus } from 'lucide-react';
import { jourComplet } from '../../utils/planning.js';
import Bouton from '../ui/Bouton.jsx';
import Fenetre from '../ui/Fenetre.jsx';

// PC : les actions d'un jour, ouvertes en cliquant sur son en-tête dans la grille : ajouter une ligne, copier ce jour.
export default function ActionsJour({ date, vide, onAdd, onCopy, onClose }) {
  return (
    <Fenetre titre={jourComplet(date)} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <Bouton onClick={onAdd}>
          <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
          Ajouter une ligne
        </Bouton>
        <Bouton
          type="contour"
          onClick={onCopy}
          disabled={vide}
          title={vide ? 'Ce jour est vide : rien à copier' : undefined}
        >
          <Copy size={16} strokeWidth={1.8} aria-hidden="true" />
          Copier ce jour
        </Bouton>
      </div>
    </Fenetre>
  );
}
