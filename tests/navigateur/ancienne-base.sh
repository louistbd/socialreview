#!/usr/bin/env bash
# L'appli d'aujourd'hui sur la base d'avant la v6 : un vrai PostgreSQL local, avec les migrations v5 seulement.
# Il faut PostgreSQL, Playwright et un export (voir scripts/fausse-base.js). Jamais la base en ligne.
set -euo pipefail
cd "$(dirname "$0")/../.."
JUSQUA=20261222112000 COMMANDE="node --test --test-reporter=spec tests/navigateur/ancienne-base.parcours.js" exec bash tests/db/local/lancer.sh
