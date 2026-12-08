import { Navigate, useLocation } from 'react-router';

// Les « idées de plats » s'appellent maintenant « assiettes » : /idees, /idees/12, /idees/12/modifier, /idees/nouveau
// renvoient vers /assiettes… (les anciens liens et favoris continuent de marcher). L'adresse garde sa suite
// (?q=…, ?v=…) et l'éventuel message d'état.
export default function RedirectionAssiette() {
  const { pathname, search, hash, state } = useLocation();
  return (
    <Navigate
      to={{ pathname: pathname.replace(/^\/idees/, '/assiettes'), search, hash }}
      state={state}
      replace
    />
  );
}
