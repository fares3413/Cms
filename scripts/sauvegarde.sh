#!/usr/bin/env sh
# Sauvegarde la boutique : base de données et médias.
# À lancer depuis la racine WordPress (dans Local : clic droit > Open site shell).
#
#   sh sauvegarde.sh [dossier de destination]
set -eu

DEST="${1:-./sauvegardes}"
DATE_TAG="$(date +%F)"
mkdir -p "$DEST"

# la base : produits, commandes, réglages, pages
wp db export "$DEST/base-${DATE_TAG}.sql"

# les médias : images des produits, logo
tar -czf "$DEST/medias-${DATE_TAG}.tar.gz" -C wp-content uploads

echo "Sauvegarde créée dans $DEST pour ${DATE_TAG}"
