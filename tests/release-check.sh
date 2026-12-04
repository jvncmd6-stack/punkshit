#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

echo "=== BASE PRODUCTION CHECK ==="

bash tests/production-check.sh

echo "=== ALL EXTENDED TESTS ==="

count=0

for f in tests/*.mjs
do
  echo
  echo "=== $f ==="

  node "$f"

  count=$((count+1))
done

echo "PASS: $count extended test files"

echo "=== SOURCE SIZE CHECK ==="

python3 - <<'PY'
from pathlib import Path

errors=[]

for folder in ['src','js','css']:
    for f in Path(folder).rglob('*'):
        if f.is_file() and f.suffix in [
            '.js','.mjs','.css'
        ]:
            n=len(f.read_text().splitlines())

            if n>500:
                errors.append((str(f),n))

assert not errors,errors

print('PASS: All source modules within 500 lines')
PY

echo "=== PROTECTED API CHECK ==="

base="https://punkshit-os.eastasia.cloudapp.azure.com/api"

for endpoint in \
 me \
 missions \
 members/directory \
 personalization/me \
 personalization/rooms \
 community/activity \
 community/events \
 community/competition \
 community/goals \
 arena/state \
 connections \
 discovery \
 discovery/settings \
 showcase \
 showcase/moderation \
 gift-studio/catalog \
 post-office/catalog \
 memory-box \
 spark/evolution \
 spark/duo-activity \
 raka/living \
 district/npc
do
  code=$(curl -sS --max-time 15 \
    -o /dev/null -w '%{http_code}' \
    "$base/$endpoint")

  test "$code" = "401"

  echo "PASS: $endpoint"
done

echo "ALL RELEASE CHECKS PASSED"
