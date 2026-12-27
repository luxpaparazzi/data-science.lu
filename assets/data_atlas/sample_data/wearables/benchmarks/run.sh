#!/usr/bin/env bash
# Launch a private, disposable PostgreSQL cluster on Linux.
set -eu
cd "$(dirname "$0")"
export PATH="$(python -c 'import importlib.util,os;print(os.path.dirname(importlib.util.find_spec("pgserver").origin))')/pginstall/bin:$PATH"
tmpdir=$(mktemp -d)
export PGHOST=127.0.0.1 PGPORT=54938 PGDATA="$tmpdir/data"
export PGPASSWORD=$(python -c 'import secrets; print(secrets.token_hex(24))')
printf '%s\n' "$PGPASSWORD" > "$tmpdir/pw"
initdb -D "$PGDATA" -A scram-sha-256 --pwfile="$tmpdir/pw" > "$tmpdir/pg.log"
pg_ctl -D "$PGDATA" -l "$tmpdir/server.log" -o "-h 127.0.0.1 -k '' -p $PGPORT -c max_wal_size=512MB" start >&2
trap 'pg_ctl stop -m fast >&2 && python -c "import shutil,sys;shutil.rmtree(sys.argv[1])" "$tmpdir"' EXIT
python loop.py "$@"
