# Déploiement de Mijote (serveur maison)

Pas-à-pas pour mettre Mijote en ligne sur les VM du serveur maison, sur le modèle de Platine : conteneurs `api` (Node) et `site` (Caddy) derrière Traefik et le tunnel Cloudflare, base dans le PostgreSQL commun de la VM, déploiement par les workflows GitHub (`.github/workflows/dev.yml` et `prod.yml`).

Ce qui est entre `<…>` est à remplacer par tes vraies valeurs (voir `~/Documents/serveur-maison/NOTES-SERVEUR.md` sur le PC perso). Aucun secret ne s'écrit dans ce fichier.

Ordre : d'abord la **VM dev** (étapes 1 à 8), la prod plus tard (étape 9).

## 0. Déjà fait

- Fichiers Docker (`compose.yaml`, `server/Dockerfile`, `client/Dockerfile`, `client/Caddyfile`, `.dockerignore`) et réglage `TRUST_PROXY` commités.
- Workflows `dev.yml` et `prod.yml` posés.

## 1. Accéder au serveur

- Depuis le PC perso, avec Tailscale allumé (le PC de travail n'a pas Tailscale).
- Liste des machines et de leurs adresses `100.x.y.z` : https://login.tailscale.com/admin/machines
- Se connecter directement à la VM, sans passer par Proxmox :

  ```bash
  ssh <ton-utilisateur>@<adresse-100.x-de-la-vm-dev>
  ```

- Interface Proxmox (si besoin) : `https://<ip-locale>.100:8006`, avec `https` et `:8006`. Accepter l'avertissement du navigateur (« Avancé » puis « Continuer »). Elle n'est joignable que depuis le réseau de la maison, ou par Tailscale si Tailscale sait joindre ce réseau (à vérifier si ça ne répond pas).

## 2. Adresse dans Cloudflare

1. https://one.dash.cloudflare.com, puis ton compte.
2. Menu de gauche : **Réseaux** (Networks), puis **Tunnels**.
3. Clique sur le tunnel de la **VM dev**, puis **Modifier** (Edit).
4. Onglet **Public Hostname**, parfois appelé **Published application routes**.
5. Ouvre la ligne `dev-platine` et note son **Service** (type HTTP et URL, par exemple `localhost:80` ou `traefik:80`).
6. **Add a public hostname** :
   - Sous-domaine : `dev-mijote`
   - Domaine : `gwendo.fr`
   - Service : exactement le même que `dev-platine` (Traefik trie ensuite entre Platine et Mijote)
7. Enregistre : Cloudflare crée l'entrée DNS tout seul.

Si aucun bouton ne permet d'ajouter une adresse, le tunnel est sans doute réglé par un fichier sur la VM (à vérifier) : le modifier comme l'entrée de Platine.

## 3. Runner GitHub pour Mijote

Sur un compte GitHub personnel, un runner ne sert qu'un seul dépôt : celui de Platine ne prend pas les travaux de Mijote. Il en faut un second par VM, dans un dossier à part.

1. Sur GitHub : https://github.com/Gwendo8/Mijote/settings/actions/runners, **New self-hosted runner**, **Linux**, **x64**. Garder la page ouverte (lien de téléchargement et jeton valable 1 heure).
2. Sur la VM :

   ```bash
   sudo -iu github                      # compte qui fait tourner les runners
   mkdir ~/runner-mijote && cd ~/runner-mijote
   # copier-coller ici les lignes « Download » de la page GitHub (curl … puis tar xzf …)
   ./config.sh --url https://github.com/Gwendo8/Mijote --token <JETON_DE_LA_PAGE> --name vm-dev-mijote --labels dev
   # Entrée aux autres questions
   exit                                 # revenir à ton compte
   cd /home/github/runner-mijote
   sudo ./svc.sh install github         # le runner démarre tout seul avec la VM
   sudo ./svc.sh start
   ```

3. Vérifier : en rechargeant la page GitHub, `vm-dev-mijote` apparaît en vert, « Idle ».

## 4. Base de données

```bash
docker ps                              # repérer le conteneur PostgreSQL (celui de /opt/postgres)
docker exec -it <nom-du-conteneur-postgres> psql -U <ton-compte-principal>
```

Dans psql (mot de passe à choisir, il resservira à l'étape 6) :

```sql
CREATE ROLE mijote LOGIN PASSWORD '<mot-de-passe-mijote>';
CREATE DATABASE mijote OWNER mijote;
\q
```

Le compte `mijote` doit être propriétaire de la base : la première migration installe l'extension `unaccent`.

## 5. Dossiers et code

GitHub refuse la même clé de déploiement pour deux dépôts : il en faut une pour Mijote.

```bash
sudo -iu github
ssh-keygen -t ed25519 -f ~/.ssh/mijote_deploy -N ""
cat ~/.ssh/mijote_deploy.pub           # copier cette ligne
```

Sur GitHub : https://github.com/Gwendo8/Mijote/settings/keys, **Add deploy key**, coller la ligne, **sans** cocher « Allow write access ».

Toujours sous le compte `github` :

```bash
cat >> ~/.ssh/config <<'EOF'
Host github-mijote
  HostName github.com
  User git
  IdentityFile ~/.ssh/mijote_deploy
  IdentitiesOnly yes
EOF
exit
```

Puis avec ton compte :

```bash
sudo mkdir -p /opt/mijote /srv/mijote/uploads
sudo chown github:github /opt/mijote
sudo chown 1000:1000 /srv/mijote/uploads          # 1000 = compte « node » de l'image
sudo chgrp github /srv/mijote && sudo chmod 750 /srv/mijote
sudo -iu github git clone git@github-mijote:Gwendo8/Mijote.git /opt/mijote
echo "MIJOTE_HOST=dev-mijote.gwendo.fr" | sudo -u github tee /opt/mijote/.env   # dev seulement
```

## 6. Réglages et secrets

`sudo nano /srv/mijote/.env`, puis coller :

```
NODE_ENV=production
PORT=3000
TRUST_PROXY=2
DATABASE_URL=postgres://mijote:<mot-de-passe-mijote>@postgres:5432/mijote
APP_URL=https://dev-mijote.gwendo.fr
CORS_ORIGIN=https://dev-mijote.gwendo.fr
BREVO_API_KEY=<la même clé que Platine, dans /srv/platine/.env>
MAIL_FROM_EMAIL=<la même adresse que Platine>
MAIL_FROM_NAME=Mijote
OFF_USER_AGENT=Mijote/1.0 (<ton e-mail>)
```

```bash
sudo chgrp github /srv/mijote/.env && sudo chmod 640 /srv/mijote/.env
```

- `TRUST_PROXY=2` : tunnel Cloudflare puis Traefik. Sans lui, tous les visiteurs partagent les mêmes compteurs anti-abus.
- Sans `BREVO_API_KEY` et `MAIL_FROM_EMAIL`, l'API refuse de démarrer en production.

## 7. Premier déploiement

- https://github.com/Gwendo8/Mijote/actions, « Dev — tester et déployer », **Run workflow** (ou un push sur `main`).
- Le workflow lance lint et tests, puis le runner de la VM fait `git reset --hard`, `docker compose up -d --build` et attend que `/api/health` réponde.
- En cas d'échec : ouvrir l'étape en rouge et copier son journal à Claude. Sur la VM : `cd /opt/mijote && docker compose logs --tail 80 api`.
- Vérifier ensuite https://dev-mijote.gwendo.fr sur le téléphone.

## 8. Après la première mise en route (VM dev)

Compte admin (le mot de passe est demandé dans le terminal) :

```bash
cd /opt/mijote
docker compose exec api npm run admin:create -- <ton@email.fr> "<Prénom>" "<Nom>"
```

Table Ciqual : récupérer les fichiers XML (`alim_….xml`, `alim_grp_….xml`, `compo_….xml`) sur recherche.data.gouv.fr (doi:10.57745/RDMHWY), les copier sur la VM, puis :

```bash
scp -r <dossier-ciqual-local> <ton-utilisateur>@<adresse-vm>:/tmp/ciqual        # depuis le PC perso
cd /opt/mijote
docker compose run --rm -v /tmp/ciqual:/ciqual api npm run ciqual:import -- /ciqual
```

Facultatif, pour garder les recettes de la base locale : `pg_dump` de la base locale, `pg_restore` dans la base `mijote` de la VM (avant de créer l'admin), et copie du dossier `server/uploads` dans `/srv/mijote/uploads`.

## 9. Prod (plus tard)

Quand les écrans admin permettront d'inviter des comptes :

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
