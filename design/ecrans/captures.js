async (page) => {
  const OUT = 'C:/Users/g.dardari/source/projet/Mijote/design/ecrans';
  const BASE = 'http://localhost:5173';
  const ecrans = [
    // [fichier, titre, chemin, connecté ?]
    ['01-connexion', 'Connexion', '/connexion', false],
    ['02-inscription', 'Inscription', '/inscription', false],
    ['03-mot-de-passe-oublie', 'Mot de passe oublié', '/mot-de-passe-oublie', false],
    ['10-recettes', 'Recettes', '/recettes', true],
    ['11-recette', 'Fiche recette', '/recettes/7', true],
    ['12-recette-sans-photo', 'Fiche recette sans photo', '/recettes/3', true],
    ['13-recette-nouvelle', 'Nouvelle recette', '/recettes/nouveau', true],
    ['14-recette-modifier', 'Modifier une recette', '/recettes/7/modifier', true],
    ['15-recette-importer', 'Importer une recette', '/recettes/importer', true],
    ['20-idees', 'Idées', '/idees', true],
    ['21-idee', 'Fiche idée', '/idees/11', true],
    ['22-idee-nouvelle', 'Nouvelle idée', '/idees/nouveau', true],
    ['30-planning', 'Planning', '/planning', true],
    ['31-planning-reglages', 'Réglages du planning', '/planning/reglages', true],
    ['32-plannings-partages', 'Plannings partagés', '/planning/partages', true],
    ['40-aliments', 'Aliments', '/aliments', true],
    ['41-aliment-ciqual', 'Fiche aliment Ciqual', '/aliments/2641', true],
    ['42-aliment-perso', 'Fiche aliment perso', '/aliments/3485', true],
    ['43-aliment-nouveau', 'Nouvel aliment', '/aliments/nouveau', true],
    ['50-profil', 'Profil', '/profil', true],
    ['90-introuvable', 'Page introuvable', '/nimporte-quoi', true],
  ];
  const tailles = { tel: { width: 390, height: 844 }, pc: { width: 1440, height: 900 } };
  const fait = [];
  for (const connecte of [false, true]) {
    await page.context().clearCookies();
    if (connecte) {
      const r = await page.request.post('http://localhost:3000/api/auth/login', {
        data: { email: 'demo@mijote.local', password: 'Demo-mijote1!' },
      });
      if (!r.ok()) return 'connexion impossible ' + r.status();
      // le front appelle l'API via le proxy Vite : poser le cookie sur localhost
      const cookies = await page.context().cookies('http://localhost:3000');
      await page.context().addCookies(cookies.map((c) => ({ ...c, domain: 'localhost', path: '/' })));
    }
    for (const [nom, , chemin, besoin] of ecrans) {
      if (besoin !== connecte) continue;
      for (const [t, vp] of Object.entries(tailles)) {
        await page.setViewportSize(vp);
        await page.goto(BASE + chemin);
        await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
        await page.waitForTimeout(700);
        // Fenêtre agrandie à la hauteur de la page : la barre d'onglets et le bouton flottant restent en bas
        const h = await page.evaluate(() => document.documentElement.scrollHeight);
        if (h > vp.height) {
          await page.setViewportSize({ width: vp.width, height: h });
          await page.waitForTimeout(400);
        }
        await page.screenshot({ path: `${OUT}/${t}/${nom}.png` });
        fait.push(`${t}/${nom}`);
      }
    }
  }
  return fait.length + ' captures : ' + fait.join(', ');
}
