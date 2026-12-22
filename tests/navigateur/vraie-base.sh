#!/usr/bin/env bash
# Rejoue les parcours du navigateur avec un vrai PostgreSQL local et jetable : vraies migrations, vrais droits, vraies règles.
# Il faut PostgreSQL, Playwright et un export (voir scripts/fausse-base.js). Jamais la base en ligne.
#   tests/navigateur/vraie-base.sh             tous les parcours
#   tests/navigateur/vraie-base.sh noter       un seul fichier
set -euo pipefail
cd "$(dirname "$0")/../.."
COMMANDE="node --test --test-reporter=spec tests/navigateur/*${1:-}*.essai.js" exec bash tests/db/local/lancer.sh
