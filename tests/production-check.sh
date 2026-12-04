#!/usr/bin/env bash

set -e
umask 077

cd "$(dirname "$0")/.."

echo "=== SOURCE VALIDATION ==="

find src js -type f -name '*.js' -print0 |
  xargs -0 -n1 node --check

node --check server.js

git diff --check

echo "PASS: JavaScript syntax"

echo "=== FRONTEND ASSETS ==="

python3 - <<'PY'
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit

class Assets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths=[]

    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)

        if tag=='script':
            value=attrs.get('src')
        elif tag=='link':
            value=attrs.get('href')
        else:
            return

        if not value:return

        url=urlsplit(value)

        if url.scheme or url.netloc:return

        self.paths.append(url.path)

parser=Assets()
parser.feed(Path('index.html').read_text())

missing=[
    p for p in parser.paths
    if not Path(p).is_file()
]

assert not missing,missing

scripts=[
    p for p in parser.paths
    if p.endswith('.js')
]

assert len(scripts)==len(set(scripts)), \
    'Duplicate script loader'

print('PASS:',len(parser.paths),'local assets')
print('PASS: No duplicate script loader')
PY

echo "=== REGRESSION TESTS ==="

for test in \
 tests/social-smoke.sh \
 tests/arena-smoke.sh \
 tests/marketplace-smoke.sh \
 tests/personalization-smoke.sh
do
  test -f "$test"
  bash "$test"
done

node tests/mission-tracking.mjs

echo "=== DATABASE VALIDATION ==="

node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import {db} from './src/database/db.js';

assert.equal(
  db.pragma('quick_check',{simple:true}),
  'ok'
);

assert.equal(
  db.pragma('foreign_key_check').length,0
);

assert.equal(
  db.prepare(`
    SELECT COUNT(*) AS n
    FROM users WHERE psc<0
  `).get().n,0
);

console.log('PASS: Database integrity');
console.log('PASS: Foreign keys');
console.log('PASS: PSC balance integrity');

db.close();
JS

echo "=== AUTHENTICATION CHECK ==="

API=https://punkshit-os.eastasia.cloudapp.azure.com

for route in \
 me \
 missions \
 community/goals \
 community/competition \
 community/events \
 community/activity \
 members/directory \
 personalization/me \
 personalization/rooms \
 spark/duo-activity \
 arena/state
do
  code=$(curl -sS --max-time 15 \
    -o /dev/null -w '%{http_code}' \
    "$API/api/$route")

  test "$code" = "401"

  echo "PASS: $route ($code)"
done

echo "=== DEPENDENCY SECURITY ==="

npm audit --omit=dev --audit-level=high

echo "ALL PRODUCTION CHECKS PASSED"
