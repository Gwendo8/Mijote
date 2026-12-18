# Déploiement de Mijote (serveur maison)

Pas-à-pas pour mettre Mijote en ligne sur les VM du serveur maison, sur le modèle de Platine : conteneurs `api` (Node) et `site` (Caddy) derrière Traefik et le tunnel Cloudflare, base dans le PostgreSQL commun de la VM, déploiement par les workflows GitHub (`.github/workflows/dev.yml` et `prod.yml`).

Ce qui est entre `<…>` est à remplacer par tes vraies valeurs (voir `~/Documents/serveur-maison/NOTES-SERVEUR.md` sur le Mac, et le guide Proxmox, étapes 30 à 40, qui décrit ce qui a été fait pour Platine). Aucun secret ne s'écrit dans ce fichier.

Ordre : d'abord la **VM dev** (étapes 1 à 8), la prod plus tard (étape 9).

## 0. Déjà fait

- Fichiers Docker (`compose.yaml`, `server/Dockerfile`, `client/Dockerfile`, `client/Caddyfile`, `.dockerignore`) et réglage `TRUST_PROXY` commités.
- Workflows `dev.yml` et `prod.yml` posés.

## 1. Accéder au serveur

- Depuis le Mac ou le PC du boulot, avec Tailscale allumé. Règle Tailscale (2026-12-04) : le Mac et le PC du boulot peuvent joindre Proxmox, le serveur ne peut joindre ni l'un ni l'autre.
- Raccourcis dans `~/.ssh/config` (Mac : guide Proxmox, étapes 30 et 38 ; PC du boulot : ajoutés le 2026-12-04, clé `pc-travail`) : `ssh dev` ouvre la VM dev en `root`, en rebondissant par Proxmox (`ssh prod` pour la prod, `ssh proxmox` pour Proxmox).
- Les VM s'administrent en `root` : pas de `sudo` (le compte `gwen` n'y a aucun droit d'administration).
- Clé `pc-travail` ajoutée sur la VM prod le 2026-12-09 : Proxmox n'a pas de clé vers les VM (`ssh root@192.168.1.201` depuis Proxmox demande un mot de passe), elle a été écrite par l'agent invité QEMU, depuis Proxmox : `KEY=$(grep -m1 pc-travail /root/.ssh/authorized_keys | sed 's/^ *//')` puis `qm guest exec 101 -- bash -c "echo '$KEY' >> /root/.ssh/authorized_keys"` (VMID : `qm list`, prod = 101, dev = 102). Même méthode pour toute nouvelle clé.
- Pour retirer l'accès du PC du boulot : effacer la ligne finissant par `pc-travail` dans `/root/.ssh/authorized_keys`, sur Proxmox et dans chaque VM.

## 2. Adresse dans Cloudflare

1. https://one.dash.cloudflare.com, puis ton compte.
2. Menu de gauche : **Réseaux** (Networks), puis **Tunnels**.
3. Clique sur le tunnel de la VM (`serveur-maison-dev` pour le dev), onglet **Routes**.
4. La ligne `dev-platine.gwendo.fr` envoie vers le service `http://traefik:80`.
5. **Add route** (bouton bleu) :
   - Subdomain : `dev-mijote`
   - Domain : `gwendo.fr`
   - Path : vide
   - Service URL : `http://traefik:80` (protocole obligatoire dans le champ ; Traefik trie ensuite entre Platine et Mijote)
   - Réglages supplémentaires : par défaut
6. **Add route** : Cloudflare crée l'entrée DNS tout seul.
7. Vérifier : https://dev-mijote.gwendo.fr répond « 404 page not found » (Traefik) tant que Mijote n'est pas lancé.

Fait pour le dev le 2026-12-04 (404 de Traefik constaté).

Si aucun bouton ne permet d'ajouter une adresse, le tunnel est sans doute réglé par un fichier sur la VM (à vérifier) : le modifier comme l'entrée de Platine.

## 3. Code, dossiers et runner : le script

Sur un compte GitHub personnel, un runner ne sert qu'un seul dépôt : ceux de Platine (`vm-dev`, `vm-prod`) ne prennent pas les travaux de Mijote. Le script de Platine (`/root/installer-runner.sh`) ne doit pas servir pour Mijote : tout y vise Platine (dépôt, clé, dossier `actions-runner`), et son `--replace` écraserait le runner de Platine.

Mijote a son propre script, `/root/installer-runner-mijote.sh` (créé sur la VM dev le 2026-12-04). Le dépôt étant public, la VM récupère le code par `https://`, sans clé de déploiement. Ce que fait le script, en `root` :

1. Clone le dépôt dans `/opt/mijote` (compte `github`) et, en dev, écrit `MIJOTE_HOST=…` dans `/opt/mijote/.env`.
2. Crée `/srv/mijote` (750, groupe `github`) et `/srv/mijote/uploads` (compte 1000 = « node » de l'image).
3. S'arrête si `/srv/mijote/.env` n'existe pas encore (sinon le runner lancerait un déploiement sans réglages).
4. Sinon, lit le jeton d'inscription sur l'entrée, installe le runner dans `/home/github/actions-runner-mijote` (version 2.338.2 vérifiée par son empreinte, comme Platine), le déclare pour `Gwendo8/Mijote` et le lance en service (`actions.runner.Gwendo8-Mijote.<nom>`).

Pour la prod, copier le script depuis la dev, depuis le terminal du PC ou du Mac (pas depuis une VM : elles n'ont pas de clé l'une vers l'autre) : `scp dev:/root/installer-runner-mijote.sh .` puis `scp installer-runner-mijote.sh prod:/root/`, puis effacer la copie locale. Pas de `ssh … | ssh …` sous PowerShell : le tuyau peut ajouter des fins de ligne Windows au script.

Premier passage (code et dossiers) :

```bash
bash /root/installer-runner-mijote.sh vm-dev-mijote dev dev-mijote.gwendo.fr     # prod : vm-prod-mijote prod (sans adresse)
```

## 4. Base et réglages, en une fois

Le mot de passe de la base est tiré au hasard et écrit directement dans le `.env` : jamais tapé ni affiché. La clé Brevo et l'adresse d'expéditeur sont reprises de Platine (mêmes noms de réglages). En prod, remplacer les deux adresses par `https://mijote.gwendo.fr`.

```bash
umask 077
MDP=$(tr -dc a-f0-9 </dev/urandom | head -c 48)
docker exec -i postgres psql -U postgres -v ON_ERROR_STOP=1   -c "CREATE ROLE mijote LOGIN PASSWORD '$MDP';"   -c "CREATE DATABASE mijote OWNER mijote;"
{
cat <<FIN
NODE_ENV=production
PORT=3000
TRUST_PROXY=2
DATABASE_URL=postgres://mijote:$MDP@postgres:5432/mijote
APP_URL=https://dev-mijote.gwendo.fr
CORS_ORIGIN=https://dev-mijote.gwendo.fr
MAIL_FROM_NAME=Mijote
FIN
grep -E '^(BREVO_API_KEY|MAIL_FROM_EMAIL)=' /srv/platine/.env
} > /srv/mijote/.env
unset MDP
chgrp github /srv/mijote/.env && chmod 640 /srv/mijote/.env
grep -oE '^[A-Z_]+=' /srv/mijote/.env          # noms seulement, sans les valeurs
```

- Le compte `mijote` doit être propriétaire de la base : la première migration installe l'extension `unaccent`.
- `TRUST_PROXY=2` : tunnel Cloudflare puis Traefik. Sans lui, tous les visiteurs partagent les mêmes compteurs anti-abus.
- Sans `BREVO_API_KEY` et `MAIL_FROM_EMAIL`, l'API refuse de démarrer en production.
- `OFF_USER_AGENT` absent : valeur par défaut de `server/src/config/env.js`.

## 5. Runner

1. Jeton : https://github.com/Gwendo8/Mijote/settings/actions/runners/new, **Linux**, **x64**, la suite après `--token` dans la ligne `./config.sh` (valable 1 heure).
2. Second passage du script :

   ```bash
   echo "<JETON>" | bash /root/installer-runner-mijote.sh vm-dev-mijote dev dev-mijote.gwendo.fr
   ```

3. Attendu : `Active: active (running)` et `git par le compte github : ok` ; sur GitHub, le runner en vert.

## 6. Premier déploiement

- Dès qu'il est en ligne, le runner prend l'exécution en attente de « Dev — tester et déployer » (sinon : https://github.com/Gwendo8/Mijote/actions, **Run workflow**, ou un push sur `main`).
- Le workflow lance lint et tests, puis le runner fait `git reset --hard`, `docker compose up -d --build` et attend que `/api/health` réponde.
- En cas d'échec : copier le journal de l'étape en rouge à Claude. Sur la VM : `cd /opt/mijote && docker compose logs --tail 80 api`.

## 7. État

- VM dev faite le 2026-12-04 : runner `vm-dev-mijote` en ligne, premier déploiement réussi (exécution 47352343491 : tests 2 min, déploiement 41 s), `https://dev-mijote.gwendo.fr/api/health` répond `{"status":"ok"}` et le site répond 200 (vérifié par Claude avec curl). Pas encore vu sur le téléphone.
- VM prod faite le 2026-12-09 : route `mijote.gwendo.fr` ajoutée dans le tunnel de la VM prod, base `mijote` et `/srv/mijote/.env` créés (9 réglages), runner `vm-prod-mijote` en ligne, « Prod — déployer » réussi (exécution 48311519785, commit `ea90405`, 46 s) ; `https://mijote.gwendo.fr/api/health` répond `{"status":"ok"}` et le site 200 (vérifié par Claude avec curl). Compte admin créé et Ciqual importé (3 484 aliments) ; connexion essayée par l'utilisatrice, ça marche.

## 8. Après la première mise en route (VM dev)

Compte admin (le mot de passe est demandé dans le terminal ; pas de `< >` dans la vraie commande) :

```bash
cd /opt/mijote
docker compose exec api npm run admin:create -- ton@email.fr "Prénom" "Nom"
```

Table Ciqual : la VM télécharge elle-même les 3 fichiers utiles depuis recherche.data.gouv.fr (doi:10.57745/RDMHWY, version 2025 du 03/11/2025 ; les numéros `666…` sont ceux des fichiers de cette version, à revoir quand l'ANSES en publie une nouvelle), puis l'import tourne dans le conteneur `api` :

```bash
mkdir -p /tmp/ciqual && cd /tmp/ciqual
curl -fsSL -o alim_2025_11_03.xml https://entrepot.recherche.data.gouv.fr/api/access/datafile/666252
curl -fsSL -o alim_grp_2025_11_03.xml https://entrepot.recherche.data.gouv.fr/api/access/datafile/666250
curl -fsSL -o compo_2025_11_03.xml https://entrepot.recherche.data.gouv.fr/api/access/datafile/666249
chmod -R a+rX /tmp/ciqual          # lisibles par le compte « node » du conteneur
cd /opt/mijote
docker compose cp /tmp/ciqual api:/tmp/ciqual
docker compose exec api npm run ciqual:import -- /tmp/ciqual
rm -rf /tmp/ciqual
```

Données de démonstration (VM dev ou local seulement, après Ciqual) : 15 recettes et idées, des étiquettes, le planning de cette semaine et de la suivante, et deux comptes « Léa Démo » et « Tom Démo » (`@mijote.invalid`, sans connexion possible) qui partagent des recettes et un planning. Relancer n'écrit rien en double ; `--retirer` enlève ce qui a été ajouté (sauf les étiquettes). Le script refuse de tourner si `APP_URL` n'est ni `localhost` ni `dev-…`.

```bash
cd /opt/mijote
docker compose exec api npm run demo:fill -- ton@email.fr
docker compose exec api npm run demo:fill -- ton@email.fr --retirer   # pour tout enlever
```

Recettes et assiettes de base (local, dev **et prod**, après Ciqual) : compte « Mijote » (connexion impossible) et 14 fiches publiques (8 recettes, 6 assiettes). Le script vérifie d'abord que tous les aliments Ciqual existent et n'écrit rien s'il en manque un. Il pose les étiquettes qui existent déjà dans l'admin (Plat, Petit-déj, Dessert, Collation, Végé, Rapide, Batch cooking, Riche en protéines, Léger) et liste les autres : les créer avant pour qu'elles soient posées. Relancer n'écrit rien en double. Après une correction du script (mise en ligne d'abord), `--mettre-a-jour` réécrit les fiches existantes en gardant leur identifiant : le planning et les copies restent reliés. À préférer à `--retirer` puis relance, qui recrée les fiches avec de nouveaux identifiants (les cases du planning redeviennent du texte).

```bash
cd /opt/mijote
docker compose exec api npm run base:fill
docker compose exec api npm run base:fill -- --mettre-a-jour   # après une correction du script
docker compose exec api npm run base:fill -- --retirer   # pour tout enlever (fiches et compte « Mijote »)
```

Le message « .env not found » est normal : sous Docker, les réglages arrivent par `/srv/mijote/.env`, pas par un fichier dans le conteneur.

Fait en dev le 2026-12-04 : compte admin créé (connexion essayée par l'utilisatrice), Ciqual en base (3 484 aliments ; le second passage de l'import les a trouvés tous « inchangés »).

Facultatif, pour garder les recettes de la base locale : `pg_dump` de la base locale, `pg_restore` dans la base `mijote` de la VM (avant de créer l'admin), et copie du dossier `server/uploads` dans `/srv/mijote/uploads`.

## 9. Prod (faite le 2026-12-09, voir l'étape 7)

Les écrans admin (invitations) sont faits depuis le 2026-12-03 : la prod peut se préparer quand la dev convient.

- Refaire les étapes 2 à 6 sur la **VM prod**, avec :
  - sous-domaine Cloudflare `mijote` dans le tunnel de la VM prod ;
  - runner nommé `vm-prod-mijote`, étiquette `prod` ;
  - `APP_URL` et `CORS_ORIGIN` = `https://mijote.gwendo.fr` ;
  - **pas** de `/opt/mijote/.env` (adresse par défaut `mijote.gwendo.fr`).
- Déployer : https://github.com/Gwendo8/Mijote/actions, « Prod — déployer », **Run workflow**. Le workflow refuse un commit qui n'est pas passé en dev.
- Refaire l'étape 8 (admin, Ciqual) sur la VM prod.

## Mettre à jour à la main (sans GitHub)

```bash
cd /opt/mijote && git pull && APP_COMMIT=$(git rev-parse --short HEAD) docker compose up -d --build
```
