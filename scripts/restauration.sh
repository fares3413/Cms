#!/usr/bin/env sh
# Reconstruit la boutique dans Docker à partir du dépôt.
# À lancer depuis la racine du dépôt, après avoir créé .env depuis .env.example.
#
#   sh scripts/restauration.sh
#   BACKUP_DATE=2026-12-08 SOURCE_URL=http://ecom-project.local sh scripts/restauration.sh
set -eu

: "${BACKUP_DATE:=2026-12-08}"
: "${SOURCE_URL:=http://localhost:8080}"
: "${TARGET_URL:=http://localhost:8080}"

# Le mot de passe admin n'est pas dans la sauvegarde versionnée : il vient de .env.
WP_ADMIN_PASSWORD="$(grep -E '^WP_ADMIN_PASSWORD=' .env | cut -d= -f2-)"
: "${WP_ADMIN_PASSWORD:?Renseignez WP_ADMIN_PASSWORD dans .env}"

docker compose up -d
docker compose run --rm cli db import "/sauvegardes/base-${BACKUP_DATE}.sql"

# Changement d'adresse : toujours avec wp search-replace, jamais dans le fichier SQL
# (les données sérialisées casseraient).
if [ "$SOURCE_URL" != "$TARGET_URL" ]; then
  docker compose run --rm cli search-replace "$SOURCE_URL" "$TARGET_URL" --all-tables --precise
fi

docker compose run --rm cli plugin install woocommerce --activate

# Médias : images des produits et logo.
docker compose exec -T wordpress tar -xzf "/sauvegardes/medias-${BACKUP_DATE}.tar.gz" -C /var/www/html/wp-content
docker compose exec -T wordpress chown -R www-data:www-data /var/www/html/wp-content/uploads

docker compose run --rm cli user update admin --user_pass="$WP_ADMIN_PASSWORD" --skip-email
docker compose run --rm cli cache flush

echo "Restauration terminée sur ${TARGET_URL}"
