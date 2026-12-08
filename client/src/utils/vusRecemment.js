// « Vus récemment » : les derniers aliments ouverts, gardés dans le navigateur (localStorage), par appareil
// et par compte. On garde de quoi afficher la carte sans rappeler l'API : l'identifiant, le nom et les calories.
export const MAX_RECENTS = 8;

const cle = (userId) => `mijote.alimentsVus.${userId}`;

export function lireVus(userId) {
  try {
    const liste = JSON.parse(window.localStorage.getItem(cle(userId)) ?? '[]');
    if (!Array.isArray(liste)) return [];
    return liste
      .filter((item) => item && Number.isInteger(item.id) && typeof item.name === 'string')
      .slice(0, MAX_RECENTS);
  } catch {
    return [];
  }
}

function ecrireVus(userId, liste) {
  try {
    window.localStorage.setItem(cle(userId), JSON.stringify(liste));
  } catch {
    // stockage plein ou interdit (navigation privée) : la liste ne sera simplement pas gardée
  }
}

// Ajoute l'aliment en tête (sans doublon) et renvoie la nouvelle liste.
export function ajouterVu(userId, food) {
  const item = {
    id: food.id,
    name: food.name,
    brand: food.brand ?? null,
    energyKcal: food.energyKcal,
  };
  const liste = [item, ...lireVus(userId).filter((autre) => autre.id !== food.id)].slice(
    0,
    MAX_RECENTS,
  );
  ecrireVus(userId, liste);
  return liste;
}

export function effacerVus(userId) {
  try {
    window.localStorage.removeItem(cle(userId));
  } catch {
    // rien à faire
  }
}
