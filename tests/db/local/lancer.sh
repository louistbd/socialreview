#!/usr/bin/env bash
# Rejoue toutes les migrations sur un PostgreSQL local jetable, puis vérifie les règles de regles/*.sql.
# Aucune connexion à la vraie base. Il faut PostgreSQL 15 ou plus (initdb, pg_ctl, psql).
#   tests/db/local/lancer.sh                   tout
#   tests/db/local/lancer.sh limites           seulement les fichiers dont le nom contient « limites »
#   JUSQUA=20261219110000 …/lancer.sh          s'arrête à cette migration
#   GARDER=1 …/lancer.sh                       laisse la base allumée et dit comment s'y connecter
set -euo pipefail
ici=$(cd "$(dirname "$0")" && pwd)
migrations="$ici/../../../supabase/migrations"
bin=${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1 || true)}
[ -n "$bin" ] || bin=$(dirname "$(command -v initdb)")
dossier=$(mktemp -d /tmp/avise-pg.XXXXXX)

# PostgreSQL refuse de tourner en root : dans ce cas, le serveur passe par le compte système postgres.
serveur() { if [ "$(id -u)" = 0 ]; then (cd / && runuser -u postgres -- "$@"); else "$@"; fi; }
[ "$(id -u)" = 0 ] && chown postgres "$dossier"
chmod 755 "$dossier"
fin() {
  if [ -n "${GARDER:-}" ]; then echo "Base gardée : psql -h $dossier -U maitre avise ; données dans $dossier"; return; fi
  serveur "$bin/pg_ctl" -D "$dossier/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$dossier"
}
trap fin EXIT
serveur "$bin/initdb" -D "$dossier/data" -U maitre --auth=trust -E UTF8 --locale=C.UTF-8 >/dev/null
# Aucune écoute réseau : seulement une prise locale dans le dossier temporaire.
serveur "$bin/pg_ctl" -D "$dossier/data" -w -l "$dossier/journal" -o "-k $dossier -c listen_addresses=''" start >/dev/null

sql() { env -u PGOPTIONS -u PGPASSWORD -u PGSERVICE PGHOST="$dossier" PGPORT=5432 PGDATABASE="${BASE:-avise}" \
  PGOPTIONS='-c client_min_messages=warning' psql -X -q -v ON_ERROR_STOP=1 "$@"; }
BASE=postgres sql -U maitre -c 'create database avise'
sql -U maitre -f "$ici/00_faux_supabase.sql"

for m in "$migrations"/*.sql; do
  v=$(basename "$m" | cut -d_ -f1)
  [ -n "${JUSQUA:-}" ] && [ "$v" -gt "$JUSQUA" ] && break
  # Des données d'avant la v5, pour vérifier que les migrations v5 les reprennent.
  if [ "$v" -ge 20261222000000 ] && [ -z "${semee:-}" ]; then sql -U maitre -f "$ici/02_donnees_v4.sql"; semee=1; fi
  # pg_cron est remplacé par la fausse table cron.job.
  sed '/^create extension if not exists pg_cron/d' "$m" | sql -U postgres -1 -o /dev/null -f - || { echo "Migration en échec : $(basename "$m")"; exit 1; }
done
[ -n "${semee:-}" ] || sql -U maitre -f "$ici/02_donnees_v4.sql"
echo "Migrations appliquées."
sql -U maitre -f "$ici/01_outils.sql"

# Une autre commande peut se servir de la base (tests/navigateur/vraie-base.sh), à la place des règles.
if [ -n "${COMMANDE:-}" ]; then AVISE_PG="$dossier" bash -c "$COMMANDE"; exit; fi

ko=0
for f in "$ici"/regles/*"${1:-}"*.sql; do
  echo "$(basename "$f")"
  { echo 'begin;'; cat "$f"; echo "select t.base(); set local client_min_messages = notice; select t.bilan('$(basename "$f")'); rollback;"; } \
    | sql -U maitre -o /dev/null -f - 2>&1 | sed -E 's/^psql:<stdin>:[0-9]+: (NOTICE|ERROR):  /\1 /; s/^NOTICE //; /^CONTEXT/d' || ko=1
done
[ $ko = 0 ] && echo 'Toutes les règles tiennent.' || { echo 'Au moins une règle ne tient pas.'; exit 1; }
