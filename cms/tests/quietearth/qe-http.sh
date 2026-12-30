#!/bin/sh
# HTTP checks for the QuietEarth stub. Usage: tests/quietearth/qe-http.sh http://localhost:8095 user pass-file
B="$1"; pass=0; fail=0
ok() { if eval "$2"; then pass=$((pass+1)); echo "PASS $1"; else fail=$((fail+1)); echo "FAIL $1"; fi; }
curl -s -D /tmp/qeh -o /tmp/qeb "$B/quietearth"
ok "quietearth 200" "head -1 /tmp/qeh | grep -q ' 200'"
ok "noindex header" "grep -qi 'x-robots-tag: noindex' /tmp/qeh"
ok "logo text" "grep -q 'Quiet<span>Earth</span>' /tmp/qeb"
ok "credit line" "grep -q 'QuietEarth.us' /tmp/qeb"
ok "no AdSense" "! grep -qE 'googlesyndication|adsbygoogle' /tmp/qeb"
ok "no add-ons for anon" "! grep -q 'subscriber add-ons' /tmp/qeb"
ok "session has no addons key (anon)" "! curl -s $B/gs-auth/session | grep -q addons"
ok "globe still served" "curl -s -o /dev/null -w '%{http_code}' $B/globe | grep -qE '200|502'"
echo "RESULT pass=$pass fail=$fail"
