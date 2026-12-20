#!/usr/bin/env sh
# Roda todos os testes funcionais (requer Node 18+). Sai com código 1 se algum falhar.
set -e
cd "$(dirname "$0")"
node --check harness.js
node test_local.js | tee /tmp/vd_local.txt
node test_casa.js  | tee /tmp/vd_casa.txt
! grep -q FAIL /tmp/vd_local.txt /tmp/vd_casa.txt
echo "OK: todos os testes passaram"
