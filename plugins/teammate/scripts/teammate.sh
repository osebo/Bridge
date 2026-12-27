#!/bin/sh
# teammate.sh <data folder> code | connect <code> | disconnect <name> | send <name> (message on stdin)
data=$1; action=$2; who=$3
. "$(dirname "$0")/common.sh"
[ -s "$data/token" ] || { echo "Not set up yet. Start a new Claude Code session while online, then try again."; exit 1; }
case $action in
  code) cat "$data/code"; echo; exit ;;
  connect) reply=$(call_as_me teammate_connect --data-urlencode "their_code=$who" 2>&1) ;;
  disconnect) reply=$(call_as_me teammate_disconnect --data-urlencode "to_name=$who" 2>&1) ;;
  send) reply=$(call_as_me teammate_send --data-urlencode "to_name=$who" --data-urlencode "body@-" 2>&1) ;;
  *) echo "Unknown action: $action"; exit 1 ;;
esac && echo "Done: $action $reply" || { echo "Failed: $reply"; exit 1; }
