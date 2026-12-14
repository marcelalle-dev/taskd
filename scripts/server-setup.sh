#!/usr/bin/env bash
# ============================================================
# Préparation du serveur TaskD (groupe-6), à lancer UNE fois
# par l'administrateur, connecté en ubuntu sur 45.93.21.59 :
#
#   bash server-setup.sh
#
# Le script peut être relancé sans danger : il ne refait que ce qui manque.
# Il ne contient que des clés PUBLIQUES (aucun secret).
# ============================================================
set -euo pipefail

GROUPE="groupe-6"
PORTS="3028:3031"   # site dev, API dev, site prod, API prod

# Clé utilisée par GitHub Actions pour déployer (sa partie privée est le secret SSH_PRIVATE_KEY).
DEPLOY_KEY="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIF9TCf26dVgXNOFoQ1TcUluWoAowIEzIcrYL+cKsUW/k taskd-deploy-github-actions"
# Clé du poste du développeur, pour se connecter à la main.
PERSONAL_KEY="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIJj8ZXEUUXuSzF1KLxR7iJFgw8OCCStGh5NCFv6Uqxrg poste-developpeur"

ok() { printf '  OK  %s\n' "$1"; }
step() { printf '\n== %s\n' "$1"; }

step "Clés SSH autorisées pour $USER"
install -m 700 -d "$HOME/.ssh"
touch "$HOME/.ssh/authorized_keys"
chmod 600 "$HOME/.ssh/authorized_keys"
for key in "$DEPLOY_KEY" "$PERSONAL_KEY"; do
  body=$(printf '%s' "$key" | awk '{print $2}')
  if grep -q "$body" "$HOME/.ssh/authorized_keys"; then
    ok "déjà présente : ${key##* }"
  else
    printf '%s\n' "$key" >> "$HOME/.ssh/authorized_keys"
    ok "ajoutée : ${key##* }"
  fi
done

step "Docker et Docker Compose"
if ! command -v docker > /dev/null 2>&1; then
  sudo apt-get update -y
  sudo apt-get install -y docker.io
fi
if ! docker compose version > /dev/null 2>&1 && ! sudo docker compose version > /dev/null 2>&1; then
  sudo apt-get install -y docker-compose-v2 || sudo apt-get install -y docker-compose-plugin
fi
sudo systemctl enable --now docker
ok "$(sudo docker --version)"
ok "$(sudo docker compose version)"

# Le déploiement lance docker sans sudo : l'utilisateur doit être dans le groupe docker.
if id -nG "$USER" | grep -qw docker; then
  ok "$USER est dans le groupe docker"
else
  sudo usermod -aG docker "$USER"
  ok "$USER ajouté au groupe docker (effectif à la prochaine connexion SSH)"
fi

step "Pare-feu du serveur (ufw)"
if command -v ufw > /dev/null 2>&1 && sudo ufw status | grep -q "Status: active"; then
  sudo ufw allow OpenSSH > /dev/null
  sudo ufw allow "$PORTS/tcp" > /dev/null
  ok "ports $PORTS/tcp ouverts dans ufw"
else
  ok "ufw inactif : rien à ouvrir ici"
fi

step "Dossiers de déploiement"
mkdir -p "$HOME/$GROUPE/frontend" "$HOME/$GROUPE/backend"
ok "$HOME/$GROUPE/{frontend,backend}"

cat <<'FIN'

Terminé. Reste éventuellement : ouvrir les ports 3028 à 3031 (TCP) dans le pare-feu
de l'hébergeur (panneau du fournisseur), puis relancer le pipeline GitHub.
FIN
