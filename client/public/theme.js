// Applique le thème choisi avant l'affichage (évite un flash). Clair par défaut.
// Fichier à part, et non script dans index.html : la politique de sécurité du site (Caddyfile)
// n'autorise que les scripts servis par le site lui-même.
try {
  var t = localStorage.getItem('mijote-theme');
  if (t === 'dark' || t === 'auto' || t === 'light') {
    document.documentElement.setAttribute('data-theme', t);
  }
} catch {
  /* stockage indisponible : thème clair */
}
