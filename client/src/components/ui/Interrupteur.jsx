import { useId } from 'react';

// Interrupteur (réglage activé ou non) : libellé et aide à gauche, bouton `role="switch"` à droite.
// Utilisable au clavier (Espace ou Entrée) ; l'état est écrit dans le texte de l'aide, pas seulement par la couleur.
export default function Interrupteur({ label, aide, checked, onChange, disabled = false }) {
  const id = useId();
  return (
    <div className="flex items-start gap-4">
      <div className="min-w-0 flex-1">
        <p id={`${id}-label`} className="text-lecture font-bold">
          {label}
        </p>
        {aide && (
          <p id={`${id}-aide`} className="mt-1 font-text text-ui text-encre-2">
            {aide}
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={aide ? `${id}-aide` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border-[1.5px] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? 'border-tomate bg-tomate' : 'border-trait bg-fond'
        }`}
      >
        <span
          aria-hidden="true"
          className={`absolute left-0.5 size-6 rounded-full transition-transform duration-150 ${
            checked ? 'translate-x-6 bg-sur-tomate' : 'translate-x-0 bg-encre-2'
          }`}
        />
      </button>
    </div>
  );
}
