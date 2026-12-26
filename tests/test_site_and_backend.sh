#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

PORT=18080
SUB_TMP="/tmp/ner_test_submissions_$$"
SAMPLE_MANUSCRIPT="/tmp/ner_sample_paper_$$.tex"

cleanup() {
  if [ -n "${SRV_PID:-}" ]; then
    kill "$SRV_PID" 2>/dev/null || true
    wait "$SRV_PID" 2>/dev/null || true
  fi
  rm -rf "$SUB_TMP" "$SAMPLE_MANUSCRIPT"
}
trap cleanup EXIT

echo "=== [1/3] Building static site with cl ssg ==="
CL_BIN="${CL_BIN:-/media/alamgir-zk/debian13-hdd/alamgir-zk/Cluster-Family/cluster-lang/bin/cl}"
if [ ! -x "$CL_BIN" ]; then CL_BIN="$(command -v cl)"; fi
"$CL_BIN" ssg build --clean

echo "=== [2/3] Starting pure Cluster backend on port $PORT ==="
./bin/research-server --port "$PORT" --dist dist --submissions "$SUB_TMP" >/tmp/ner_srv_$$.log 2>&1 &
SRV_PID=$!

for i in $(seq 1 30); do
  if curl -sf "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1; then
    break
  fi
  sleep 0.1
done

PASS=0
FAIL=0

check_status() {
  local url="$1"
  local expected="$2"
  local code
  code="$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT$url")"
  if [ "$code" = "$expected" ]; then
    echo "  PASS $url -> HTTP $code"
    PASS=$((PASS + 1))
  else
    echo "  FAIL $url -> expected $expected, got $code"
    FAIL=$((FAIL + 1))
  fi
}

echo "=== [3/3] Testing static routes, binary assets, and Cluster APIs ==="
check_status "/" "200"
check_status "/articles/" "200"
check_status "/articles/cluster-lang/" "200"
check_status "/authors/" "200"
check_status "/categories/" "200"
check_status "/about/" "200"
check_status "/submit/" "200"
check_status "/search/" "200"
check_status "/feed.xml" "200"
check_status "/sitemap.xml" "200"
check_status "/static/style.css" "200"
check_status "/static/app.js" "200"
check_status "/static/og-default.jpg" "200"
check_status "/api/health" "200"
check_status "/api/articles" "200"
check_status "/api/authors" "200"
check_status "/api/stats" "200"
check_status "/nonexistent-route-check" "404"

printf '\\documentclass{article}\n\\begin{document}\nPure Cluster Research Paper Test\n\\end{document}\n' > "$SAMPLE_MANUSCRIPT"

SUBMIT_RESP="$(curl -s -w '\n%{http_code}' \
  -F "firstName=Ada" \
  -F "lastName=Lovelace" \
  -F "email=ada@analytical.edu" \
  -F "institution=Analytical Engine Lab" \
  -F "title=Notes on the Pure Cluster Engine" \
  -F "category=Computer Science" \
  -F "abstract=A foundational manuscript." \
  -F "keywords=cluster,compiler,ssg" \
  -F "manuscript=@$SAMPLE_MANUSCRIPT" \
  "http://127.0.0.1:$PORT/api/submit")"

SUBMIT_CODE="$(echo "$SUBMIT_RESP" | tail -n1)"
SUBMIT_BODY="$(echo "$SUBMIT_RESP" | sed '$d')"
echo "  POST /api/submit -> HTTP $SUBMIT_CODE : $SUBMIT_BODY"

if [ "$SUBMIT_CODE" = "201" ] && echo "$SUBMIT_BODY" | grep -q '"ok":true' && [ -f "$SUB_TMP/NER-2026-1001/metadata.json" ]; then
  echo "  PASS multipart manuscript upload & metadata persistence"
  PASS=$((PASS + 1))
else
  echo "  FAIL multipart manuscript upload"
  FAIL=$((FAIL + 1))
fi

rm -f /tmp/ner_srv_$$.log
echo "=== Summary: $PASS passed, $FAIL failed ==="
[ "$FAIL" -eq 0 ]
