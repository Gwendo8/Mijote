import { useState } from 'react';
import { ChevronDown, Lock } from 'lucide-react';
import { visibiliteLabel } from '../../utils/recipes.js';
import ChoixVisibilite from './ChoixVisibilite.jsx';

// « Qui peut la voir ? » replié sur une ligne (« Moi seulement ») : on le déplie pour changer.
export default function PartageReplie({ value, onChange, userId, error }) {
  const [ouvert, setOuvert] = useState(value.visibility !== 'private' || Boolean(error));
  const texte = visibiliteLabel(value.visibility);
  return (
    <div>
      <button
        type="button"
        aria-expanded={ouvert}
        onClick={() => setOuvert(!ouvert)}
        className="flex min-h-bouton w-full cursor-pointer items-center gap-2 rounded-coin border-[1.5px] border-trait bg-fond px-3 text-left text-lecture"
      >
        <Lock size={16} strokeWidth={1.8} aria-hidden="true" className="text-encre-2" />
        <span className="flex-1">
          <span className="sr-only">Qui peut la voir : </span>
          <span className="first-letter:uppercase">{texte}</span>
        </span>
        <ChevronDown
          size={16}
          strokeWidth={1.8}
          aria-hidden="true"
          className={`text-encre-2 transition-transform ${ouvert ? 'rotate-180' : ''}`}
        />
      </button>
      {ouvert && (
        <div className="mt-3">
          <ChoixVisibilite value={value} onChange={onChange} userId={userId} error={error} />
        </div>
      )}
    </div>
  );
}
