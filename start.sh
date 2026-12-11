#!/bin/bash
# Starts the local Postgres (port 5433) and the notes app (http://localhost:5000)
cd "$(dirname "$0")"
/usr/lib/postgresql/16/bin/pg_ctl -D ./pgdata status >/dev/null 2>&1 || \
  /usr/lib/postgresql/16/bin/pg_ctl -D ./pgdata -o "-p 5433 -k /tmp" -l pgdata/log.txt start
sleep 1
if curl -s -o /dev/null http://localhost:5000/api/notes; then
  echo "Notes app is already running at http://localhost:5000"
  exit 0
fi
node server/index.js
