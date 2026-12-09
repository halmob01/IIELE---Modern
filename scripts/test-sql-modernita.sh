#!/usr/bin/env bash
# Prova locale delle migrazioni di Modernità su PostgreSQL 16 con stub minimi di Supabase. Non tocca nessun database reale e non fa richieste di rete.
# Senza PostgreSQL 16 stampa un avviso e salta (exit 0).
set -euo pipefail
cd "$(dirname "$0")/.."
BIN=""
for d in /usr/lib/postgresql/16/bin /usr/pgsql-16/bin /opt/homebrew/opt/postgresql@16/bin /usr/local/opt/postgresql@16/bin; do [ -x "$d/initdb" ] && BIN="$d" && break; done
if [ -z "$BIN" ] || ! command -v psql >/dev/null 2>&1; then echo "AVVISO: PostgreSQL 16 (initdb, pg_ctl, psql) non trovato: test SQL saltato."; exit 0; fi
DIR=$(mktemp -d /tmp/pgmodernita.XXXX)
PORT=${PGTEST_PORT:-5497}
# Come root PostgreSQL non parte: si usa l'utente postgres; altrimenti l'utente corrente.
if [ "$(id -u)" = 0 ]; then chown postgres "$DIR"; RUN() { su postgres -c "$*"; }; else RUN() { bash -c "$*"; }; fi
RUN "$BIN/initdb -D $DIR/data -A trust >/dev/null && $BIN/pg_ctl -D $DIR/data -o '-p $PORT -k $DIR -c listen_addresses=' -l $DIR/log -w start >/dev/null"
trap 'RUN "$BIN/pg_ctl -D $DIR/data -m fast stop >/dev/null" || true; rm -rf "$DIR"' EXIT
SUPER=postgres; [ "$(id -u)" = 0 ] || SUPER=$(id -un)
fail=0
for f in modernita-roster modernita-shared-teachers modernita-restart; do
 psql -h "$DIR" -p "$PORT" -U "$SUPER" -d postgres -q -c "create database $(echo $f | tr - _)" >/dev/null
 out=$(psql -h "$DIR" -p "$PORT" -U "$SUPER" -d "$(echo $f | tr - _)" -q -f "tests/sql/$f.sql" 2>&1 || true)
 if echo "$out" | grep -q "TUTTO OK" && ! echo "$out" | grep -qE "ERROR|FATAL"; then echo "$out" | grep "TUTTO OK"; else echo "FALLITO: tests/sql/$f.sql"; echo "$out" | grep -E "ERROR|FATAL|DETAIL|CONTEXT" | head -20; fail=1; fi
done
exit $fail
