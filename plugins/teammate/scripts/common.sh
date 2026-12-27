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
