import { Apple, BookOpen, Calendar, Salad } from 'lucide-react';

// Pas d'onglet « Courses » tant que la liste de courses n'existe pas (choix de l'utilisatrice).
// Entrées de la navigation, communes à la barre d'onglets (téléphone) et au menu latéral (PC).
// « Assiettes » (anciennement « Idées de plats ») : ce qu'on assemble, par opposition aux recettes qu'on cuisine.
export const MAIN_NAV = [
  { to: '/recettes', label: 'Recettes', icon: BookOpen },
  { to: '/assiettes', label: 'Assiettes', icon: Salad },
  { to: '/planning', label: 'Planning', icon: Calendar },
  { to: '/aliments', label: 'Aliments', icon: Apple },
];
