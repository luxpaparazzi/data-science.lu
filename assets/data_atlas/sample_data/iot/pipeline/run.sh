set -eu
cd /srv/ha
set -a
. /srv/ha/private.env
set +a
exec /srv/ha/.venv/bin/python hourly.py model --live
