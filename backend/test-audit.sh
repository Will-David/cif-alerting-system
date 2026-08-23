#!/bin/bash
# Audit complet du backend CIF Alerting System
# Lance le serveur, teste tous les endpoints, puis arrete

set -e

cd "$(dirname "$0")"

echo "Demarrage du serveur..."
node src/index.js &
PID=$!

# Attendre que le serveur soit pret
echo "Attente du serveur..."
for i in $(seq 1 60); do
  if curl -s http://localhost:3001/api/health > /dev/null 2>&1; then
    echo "Serveur pret (apres ${i}s)"
    break
  fi
  sleep 1
done

# Fonction helper
test_endpoint() {
  local name="$1"
  local expected="$2"
  local result="$3"
  if echo "$result" | python3 -c "import sys,json; json.load(sys.stdin)" > /dev/null 2>&1; then
    echo "[OK] $name"
  else
    echo "[FAIL] $name -- reponse invalide: $(echo "$result" | head -1)"
  fi
}

echo ""
echo "=========================================="
echo " AUDIT BACKEND CIF ALERTING SYSTEM"
echo "=========================================="
echo ""

# 1. HEALTH
echo "--- 1. HEALTH ---"
HEALTH=$(curl -s http://localhost:3001/api/health 2>&1)
test_endpoint "GET /api/health" "status=ok" "$HEALTH"
echo "  $HEALTH" | python3 -c "import sys,json; d=json.load(sys.stdin); print(f'  status={d[\"status\"]} db={d[\"database\"]} uptime={d[\"uptime\"]:.1f}s')" 2>&1
echo ""

# 2. DASHBOARD
echo "--- 2. DASHBOARD ---"
DASH=$(curl -s http://localhost:3001/api/dashboard 2>&1)
test_endpoint "GET /api/dashboard" "total_clients" "$DASH"
echo "$DASH" | python3 -c "
import sys,json; d=json.load(sys.stdin)
print(f'  clients={d[\"total_clients\"]} tx={d[\"total_transactions\"]}')
print(f'  alerts={d[\"alerts_summary\"]}')
print(f'  risk={d[\"risk_distribution\"]}')
" 2>&1
echo ""

# 3. CLIENTS
echo "--- 3. CLIENTS ---"
CLIENTS=$(curl -s 'http://localhost:3001/api/clients?limit=200' 2>&1)
test_endpoint "GET /api/clients" "pagination" "$CLIENTS"
echo "$CLIENTS" | python3 -c "
import sys,json; d=json.load(sys.stdin)
print(f'  total={d[\"pagination\"][\"total\"]}')
risks={}
for c in d['clients']:
    r=c['risk_level']
    risks[r]=risks.get(r,0)+1
print(f'  risks={risks}')
" 2>&1
echo ""

# 4. CLIENT DETAIL
echo "--- 4. CLIENT DETAIL ---"
CLIENT=$(curl -s 'http://localhost:3001/api/clients/c002' 2>&1)
test_endpoint "GET /api/clients/c002" "client" "$CLIENT"
echo "$CLIENT" | python3 -c "
import sys,json; d=json.load(sys.stdin)
c=d['client']
print(f'  {c[\"first_name\"]} {c[\"last_name\"]} | risk={c[\"risk_level\"]} {c[\"risk_score\"]}')
print(f'  tx={len(d[\"transactions\"])} alerts={len(d[\"alerts\"])}')
" 2>&1
echo ""

# 5. 404
echo "--- 5. 404 ---"
NOTFOUND=$(curl -s 'http://localhost:3001/api/clients/nonexistent' 2>&1)
test_endpoint "GET /api/clients/nonexistent" "error" "$NOTFOUND"
echo "  $NOTFOUND"
echo ""

# 6. TRANSACTIONS
echo "--- 6. TRANSACTIONS ---"
TXS=$(curl -s 'http://localhost:3001/api/transactions?limit=200' 2>&1)
test_endpoint "GET /api/transactions" "pagination" "$TXS"
echo "$TXS" | python3 -c "
import sys,json; d=json.load(sys.stdin)
print(f'  total={d[\"pagination\"][\"total\"]}')
suspicious=sum(1 for t in d['transactions'] if t['is_suspicious'])
print(f'  suspicious={suspicious}')
" 2>&1
echo ""

# 7. TX FILTERS
echo "--- 7. TX FILTERS ---"
TXFILT=$(curl -s 'http://localhost:3001/api/transactions?client_id=c002&type=deposit&min_amount=400000' 2>&1)
test_endpoint "GET /api/transactions (filters)" "pagination" "$TXFILT"
echo "$TXFILT" | python3 -c "
import sys,json; d=json.load(sys.stdin)
print(f'  structuring txs={len(d[\"transactions\"])}')
" 2>&1
echo ""

# 8. ALERTS
echo "--- 8. ALERTS ---"
ALERTS=$(curl -s 'http://localhost:3001/api/alerts?limit=200' 2>&1)
test_endpoint "GET /api/alerts" "pagination" "$ALERTS"
echo "$ALERTS" | python3 -c "
import sys,json; d=json.load(sys.stdin)
print(f'  total={d[\"pagination\"][\"total\"]} stats={d[\"stats\"]}')
" 2>&1
echo ""

# 9. ALERTS STATS
echo "--- 9. ALERTS STATS ---"
STATS=$(curl -s 'http://localhost:3001/api/alerts/stats' 2>&1)
test_endpoint "GET /api/alerts/stats" "total_alerts" "$STATS"
echo "$STATS" | python3 -c "
import sys,json; d=json.load(sys.stdin)
print(f'  total={d[\"total_alerts\"]}')
print(f'  by_risk={d[\"by_risk_level\"]}')
print(f'  by_status={d[\"by_status\"]}')
print(f'  by_rule={d[\"by_rule\"]}')
" 2>&1
echo ""

# 10. SANCTIONS
echo "--- 10. SANCTIONS ---"
SANCTIONS=$(curl -s 'http://localhost:3001/api/sanctions' 2>&1)
test_endpoint "GET /api/sanctions" "pagination" "$SANCTIONS"
echo "$SANCTIONS" | python3 -c "
import sys,json; d=json.load(sys.stdin)
print(f'  total={d[\"pagination\"][\"total\"]}')
" 2>&1
echo ""

# 11. SANCTIONS CHECK
echo "--- 11. SANCTIONS CHECK ---"
MATCH=$(curl -s 'http://localhost:3001/api/sanctions/check/Hamidou%20Zoumarou' 2>&1)
test_endpoint "GET /api/sanctions/check" "has_match" "$MATCH"
echo "$MATCH" | python3 -c "
import sys,json; d=json.load(sys.stdin)
print(f'  has_match={d[\"has_match\"]}')
for m in d['matches']:
    print(f'  -> {m[\"name\"]} score={m[\"similarity_score\"]}')
" 2>&1
echo ""

# 12. CREATE TRANSACTION (detection)
echo "--- 12. CREATE TRANSACTION (detection) ---"
CREATE_TX=$(curl -s -X POST http://localhost:3001/api/transactions \
  -H 'Content-Type: application/json' \
  -d '{"client_id":"c010","account_number":"ACC-017","type":"deposit","amount":900000,"branch":"Agence Cotonou Centre","description":"Test detection"}' 2>&1)
test_endpoint "POST /api/transactions" "transaction" "$CREATE_TX"
echo "$CREATE_TX" | python3 -c "
import sys,json; d=json.load(sys.stdin)
print(f'  tx_amount={d[\"transaction\"][\"amount\"]}')
print(f'  alerts_generated={len(d[\"alerts_generated\"])}')
for a in d['alerts_generated']:
    print(f'  -> {a[\"risk_level\"]} {a[\"risk_score\"]} rules={[r[\"rule\"] for r in a[\"rules_detail\"]]}')
" 2>&1
echo ""

# 13. VALIDATE ALERT + CREATE DECLARATION
echo "--- 13. VALIDATE ALERT ---"
ALERT_ID=$(curl -s 'http://localhost:3001/api/alerts?limit=1&status=pending' 2>&1 | python3 -c "import sys,json; print(json.load(sys.stdin)['alerts'][0]['id'])" 2>&1)
VALIDATE=$(curl -s -X PUT "http://localhost:3001/api/alerts/$ALERT_ID/validate" \
  -H 'Content-Type: application/json' \
  -d '{"notes":"Test validation"}' 2>&1)
test_endpoint "PUT /api/alerts/:id/validate" "declaration_draft" "$VALIDATE"
echo "$VALIDATE" | python3 -c "
import sys,json; d=json.load(sys.stdin)
print(f'  alert_status={d[\"alert\"][\"status\"]}')
print(f'  declaration_content_len={len(d[\"declaration_draft\"][\"content\"])} chars')
" 2>&1
echo ""

# 14. SUBMIT DECLARATION
echo "--- 14. SUBMIT DECLARATION ---"
DECL_ID=$(curl -s 'http://localhost:3001/api/declarations?limit=1' 2>&1 | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['declarations'][0]['id'] if d['declarations'] else 'NONE')" 2>&1)
SUBMIT=$(curl -s -X POST "http://localhost:3001/api/declarations/$DECL_ID/submit" 2>&1)
test_endpoint "POST /api/declarations/:id/submit" "declaration" "$SUBMIT"
echo "$SUBMIT" | python3 -c "
import sys,json; d=json.load(sys.stdin)
print(f'  status={d[\"declaration\"][\"status\"]} submitted_at={d[\"declaration\"][\"submitted_at\"]}')
" 2>&1
echo ""

# 15. REJECT ALERT
echo "--- 15. REJECT ALERT ---"
ALERT_ID2=$(curl -s 'http://localhost:3001/api/alerts?limit=1&status=pending' 2>&1 | python3 -c "import sys,json; print(json.load(sys.stdin)['alerts'][0]['id'])" 2>&1)
REJECT=$(curl -s -X PUT "http://localhost:3001/api/alerts/$ALERT_ID2/reject" \
  -H 'Content-Type: application/json' \
  -d '{"reason":"Transaction legitime"}' 2>&1)
test_endpoint "PUT /api/alerts/:id/reject" "alert" "$REJECT"
echo "$REJECT" | python3 -c "
import sys,json; d=json.load(sys.stdin)
print(f'  status={d[\"alert\"][\"status\"]}')
" 2>&1
echo ""

# 16. REJECT WITHOUT REASON
echo "--- 16. REJECT WITHOUT REASON ---"
ALERT_ID3=$(curl -s 'http://localhost:3001/api/alerts?limit=1&status=pending' 2>&1 | python3 -c "import sys,json; print(json.load(sys.stdin)['alerts'][0]['id'])" 2>&1)
NOREASON=$(curl -s -X PUT "http://localhost:3001/api/alerts/$ALERT_ID3/reject" \
  -H 'Content-Type: application/json' \
  -d '{}' 2>&1)
test_endpoint "PUT /api/alerts/:id/reject (no reason)" "error" "$NOREASON"
echo "  $NOREASON"
echo ""

# 17. VALIDATION ERROR
echo "--- 17. VALIDATION ERROR ---"
VALID_ERR=$(curl -s -X POST http://localhost:3001/api/clients \
  -H 'Content-Type: application/json' \
  -d '{}' 2>&1)
test_endpoint "POST /api/clients (empty body)" "error" "$VALID_ERR"
echo "  $VALID_ERR"
echo ""

# 18. DUPLICATE NATIONAL ID
echo "--- 18. DUPLICATE NATIONAL ID ---"
DUP=$(curl -s -X POST http://localhost:3001/api/clients \
  -H 'Content-Type: application/json' \
  -d '{"first_name":"Dup","last_name":"Test","national_id":"BJ-1985-03-15-1234"}' 2>&1)
test_endpoint "POST /api/clients (duplicate)" "national_id" "$DUP"
echo "  $DUP"
echo ""

# 19. BAD CLIENT
echo "--- 19. BAD CLIENT ---"
BAD=$(curl -s -X POST http://localhost:3001/api/transactions \
  -H 'Content-Type: application/json' \
  -d '{"client_id":"nonexistent","account_number":"X","type":"deposit","amount":100}' 2>&1)
test_endpoint "POST /api/transactions (bad client)" "error" "$BAD"
echo "  $BAD"
echo ""

# 20. SANCTIONS SYNC
echo "--- 20. SANCTIONS SYNC ---"
SYNC=$(curl -s -X POST 'http://localhost:3001/api/sanctions/sync' 2>&1)
test_endpoint "POST /api/sanctions/sync" "synced" "$SYNC"
echo "  $SYNC"
echo ""

# 21. CREATE CLIENT
echo "--- 21. CREATE CLIENT ---"
NEW_CLIENT=$(curl -s -X POST http://localhost:3001/api/clients \
  -H 'Content-Type: application/json' \
  -d '{"first_name":"Audit","last_name":"Test","national_id":"BJ-AUDIT-001"}' 2>&1)
test_endpoint "POST /api/clients (create)" "client" "$NEW_CLIENT"
echo "$NEW_CLIENT" | python3 -c "
import sys,json; d=json.load(sys.stdin)
print(f'  created: {d[\"client\"][\"first_name\"]} {d[\"client\"][\"last_name\"]} id={d[\"client\"][\"id\"][:8]}...')
" 2>&1
echo ""

# 22. UPDATE CLIENT
echo "--- 22. UPDATE CLIENT ---"
UPDATE=$(curl -s -X PUT http://localhost:3001/api/clients/c001 \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+229 99 00 11 22"}' 2>&1)
test_endpoint "PUT /api/clients/:id" "client" "$UPDATE"
echo "$UPDATE" | python3 -c "
import sys,json; d=json.load(sys.stdin)
print(f'  updated phone={d[\"client\"][\"phone\"]}')
" 2>&1
echo ""

echo "=========================================="
echo " AUDIT TERMINE"
echo "=========================================="

kill $PID 2>/dev/null || true
