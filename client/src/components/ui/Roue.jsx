import { Loader } from 'lucide-react';

// Petite roue qui tourne, à côté d'un texte « je cherche… » (la même que dans un Bouton en attente).
// Décorative : le texte à côté dit ce qui se passe. Mouvement réduit : arrêtée par index.css.
export default function Roue({ size = 14 }) {
  return (
    <Loader
      size={size}
      strokeWidth={2}
      className="inline-block shrink-0 animate-spin align-[-2px]"
      aria-hidden="true"
    />
  );
}
