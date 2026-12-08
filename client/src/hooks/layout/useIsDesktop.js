import { useEffect, useState } from 'react';

// Vrai tant que l'écran répond à `query` (ex. '(min-width: 1024px)'), mis à jour quand la fenêtre change de taille.
export function useMediaQuery(query) {
  const read = () =>
    typeof window.matchMedia === 'function' ? window.matchMedia(query).matches : false;
  const [matches, setMatches] = useState(read);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const media = window.matchMedia(query);
    const onChange = () => setMatches(media.matches);
    onChange();
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}

// Vrai sur PC (1024 px et plus). Sert quand la disposition change vraiment (pas seulement la taille) :
// sur PC les formulaires du profil sont posés dans la page, sur téléphone ils s'ouvrent dans une fenêtre.
export const useIsDesktop = () => useMediaQuery('(min-width: 1024px)');

// Vrai à partir de 1 440 px : l'aperçu (recette, assiette, aliment) a alors la place d'être posé à droite de la
// page, ouvert par défaut. En dessous (PC plus petit, écran d'un portable), la page garde toute sa largeur et
// l'aperçu ne s'ouvre qu'au clic, par-dessus la liste (2026-12-08 : sur le Mac de l'utilisatrice, 1 512 px,
// l'aperçu fixe écrasait le titre et les cartes).
export const useApercuACote = () => useMediaQuery('(min-width: 1440px)');
