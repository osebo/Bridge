# The mailbox everyone using this plugin shares. The key is Supabase's publishable key, which is meant to be public.
url=${TEAMMATE_URL:-https://esilvupxbygssshyczdx.supabase.co}
key=sb_publishable_VNv3n-5YlhhXX8nqOXgaHQ_4PDo3YBO

# call <function> <curl data args...>: prints the reply, fails if the mailbox refuses
call() {
  fn=$1; shift
  curl -sS --fail-with-body --max-time 15 -H "apikey: $key" "$@" "$url/rest/v1/rpc/$fn"
}
# The private token is read from a file so it never shows in the process list.
call_as_me() { fn=$1; shift; call "$fn" --data "@$data/token" "$@"; }

# Gets a code for a new person and saves it. The folder makes sure two sessions don't both do it.
join() {
  [ -s "$data/token" ] && return 0
  mkdir "$data/joining" 2>/dev/null || return 1
  if made=$(call teammate_join --data-urlencode "display_name=$1"); then
    made=$(printf %s "$made" | tr -d '"')
    printf %s "${made%% *}" > "$data/code"
    printf 'token=%s' "${made#* }" > "$data/token"
  fi
  rmdir "$data/joining"
  [ -s "$data/token" ]
}

# save_pictures <claimed messages>: saves each picture a message carries, and prints where.
save_pictures() {
  if echo QQ== | base64 -d >/dev/null 2>&1; then decode=-d; else decode=-D; fi
  for id in $(printf %s "$1" | grep -o '"picture" *: *"[0-9a-f-]*"' | grep -o '[0-9a-f-]\{36\}'); do
    mkdir -p "$data/pictures"; got=$data/pictures/$id.part
    if call teammate_picture --data "id=$id" -o "$got" 2>/dev/null; then
      case $(head -c 12 "$got" | tr -d '"' | cut -d ' ' -f 1) in
        image/png) to=$id.png ;; image/jpeg) to=$id.jpg ;; image/gif) to=$id.gif ;; image/webp) to=$id.webp ;; *) to= ;;
      esac
      [ -n "$to" ] && tr -d '"' < "$got" | cut -d ' ' -f 2 | base64 $decode > "$data/pictures/$to" &&
        echo "The picture $id is saved at $data/pictures/$to"
    fi
    rm -f "$got"
  done
  find "$data/pictures" -type f -mtime +7 -delete 2>/dev/null
  return 0
}
