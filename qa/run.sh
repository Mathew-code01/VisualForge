#!/bin/sh
# Starts the QA dev server if needed, then runs a command against it.
# usage: sh qa/run.sh python3 qa/shoot.py full label 1440x900 / --full
cd "$(dirname "$0")/.."
if ! curl -s -o /dev/null -m 2 http://127.0.0.1:5299/; then
  (setsid nohup npx vite --config qa/vite.qa.config.js --port 5299 --host 127.0.0.1 >/tmp/vite-qa.log 2>&1 </dev/null &)
  for i in 1 2 3 4 5 6 7 8 9 10; do curl -s -o /dev/null -m 2 http://127.0.0.1:5299/ && break; sleep 1; done
fi
"$@"
