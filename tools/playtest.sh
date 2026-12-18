#!/usr/bin/env bash
# Play the game: serves this folder and opens it in the Mac's browser.
# The iPad can play the same copy over home Wi-Fi (the address is printed),
# or the published copy on GitHub Pages once changes are pushed.
#
#   tools/playtest.sh             the home page
#   tools/playtest.sh traitors    The Traitors
#   tools/playtest.sh missions    The Traitors with the "Test a mission" button
#   tools/playtest.sh sammy-os    Sammy-O's
#   tools/playtest.sh sammy-tests Sammy-O's test page
#   tools/playtest.sh tests       The Traitors' test page, in a visible browser
#   tools/playtest.sh home-tests  the home page's test page
#
# Stop it with Ctrl+C (or the terminal's stop button).
set -euo pipefail
cd "$(dirname "$0")/.."

PORT=8000
PAGE=""
case "${1:-}" in
  "") PAGE="" ;;
  traitors) PAGE="traitors/" ;;
  missions) PAGE="traitors/?debug" ;;
  tests) PAGE="traitors/tests/" ;;
  sammy-os) PAGE="sammy-os/" ;;
  sammy-tests) PAGE="sammy-os/tests/" ;;
  home-tests) PAGE="tests/" ;;
  -h|--help) sed -n '2,14p' "$0"; exit 0 ;;
  *) echo "Unknown page '$1'. Try: tools/playtest.sh, or add traitors, missions, tests, sammy-os, sammy-tests or home-tests"; exit 2 ;;
esac

VERSION="$(sed -n 's/^export const VERSION = "\(.*\)";/\1/p' traitors/js/version.js)"
SAMMY="$(sed -n 's/^export const VERSION = "\(.*\)";/\1/p' sammy-os/js/version.js)"
WIFI_IP="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || true)"

echo "Starting Sam's games (The Traitors v$VERSION, Sammy-O's v$SAMMY)"
echo "  On this Mac:       http://localhost:$PORT/$PAGE"
[ -n "$WIFI_IP" ] && echo "  On the iPad:       http://$WIFI_IP:$PORT/$PAGE   (same Wi-Fi)"
echo "  Published (iPad):  https://84gareth.github.io/project-sam/"

# Already serving from an earlier run? Just open the page.
if python3 -c "import socket,sys; socket.create_connection(('127.0.0.1', $PORT), 0.2)" 2>/dev/null; then
  open "http://localhost:$PORT/$PAGE"
  exit 0
fi

( sleep 0.7; open "http://localhost:$PORT/$PAGE" ) &
# Serve to the home network too, so the iPad can reach it. Ctrl+C stops it.
# "no-store" stops browsers keeping old copies of the game's files: a
# stale js/main.js made "All aboard!" do nothing (2026-10-24).
exec python3 -c '
import http.server, sys
class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()
http.server.ThreadingHTTPServer(("0.0.0.0", int(sys.argv[1])), NoCache).serve_forever()
' "$PORT"
