import { useCallback, useState } from 'react';
import {
  listFoodRecipes,
  listFrequentFoods,
  listMyFoods,
} from '../../services/foods/foodsService.js';
import { ajouterVu, effacerVus, lireVus } from '../../utils/vusRecemment.js';
import { useLoad } from '../common/useLoad.js';

// Les aliments que j'utilise le plus dans mes recettes : { items: [{ food, uses }], loading, error }.
export function useFrequentFoods(limit = 12) {
  const { data, loading, error } = useLoad(`frequent|${limit}`, () => listFrequentFoods({ limit }));
  return { items: data ?? [], loading, error };
}

// Un aperçu de mes aliments perso : { items, total, loading, error }.
export function useMyFoodsPreview(limit = 6) {
  const { data, loading, error } = useLoad(`mine|${limit}`, () => listMyFoods({ limit }));
  return { items: data?.items ?? [], total: data?.total ?? 0, loading, error };
}

// Mes recettes et idées qui utilisent un aliment : { items, loading, error }.
export function useFoodRecipes(id) {
  const { data, loading, error } = useLoad(id ? `recettes|${id}` : null, () => listFoodRecipes(id));
  return { items: data ?? [], loading, error };
}

// Les aliments vus récemment, gardés dans le navigateur : { items, add, clear }.
export function useRecentFoods(userId) {
  const [state, setState] = useState(() => ({ userId, items: lireVus(userId) }));
  // Un autre compte sur le même appareil : on relit sa liste
  const items = state.userId === userId ? state.items : lireVus(userId);
  const add = useCallback((food) => setState({ userId, items: ajouterVu(userId, food) }), [userId]);
  const clear = useCallback(() => {
    effacerVus(userId);
    setState({ userId, items: [] });
  }, [userId]);
  return { items, add, clear };
}
