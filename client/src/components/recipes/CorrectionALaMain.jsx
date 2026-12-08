import { Pencil } from 'lucide-react';
import Bouton from '../ui/Bouton.jsx';
import Champ from '../ui/Champ.jsx';

// « Corriger les calories à la main » (facultatif, replié) : remplace le calcul par tes valeurs, « Revenir au calcul » les efface.
export default function CorrectionALaMain({ ouvert, fields, errors, onChange, onOpen, onClose }) {
  if (!ouvert) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="inline-flex cursor-pointer items-center gap-1.5 self-start text-ui font-semibold underline decoration-tomate decoration-2 underline-offset-3"
      >
        <Pencil size={14} strokeWidth={1.8} aria-hidden="true" />
        Corriger les calories à la main
      </button>
    );
  }
  return (
    <div className="space-y-3 rounded-[12px] border-[1.5px] border-dashed border-tirets p-3">
      <Champ
        label="Calories par part"
        name="caloriesManual"
        inputMode="decimal"
        autoComplete="off"
        value={fields.caloriesManual}
        onChange={onChange('caloriesManual')}
        error={errors.caloriesPerServingManual}
      />
      <Champ
        label="Protéines par part (g)"
        name="proteinsManual"
        inputMode="decimal"
        autoComplete="off"
        value={fields.proteinsManual}
        onChange={onChange('proteinsManual')}
        error={errors.proteinsPerServingManual}
      />
      <Bouton type="contour" onClick={onClose}>
        Revenir au calcul
      </Bouton>
    </div>
  );
}
