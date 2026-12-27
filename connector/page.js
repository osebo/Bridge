const style = `<style>
  :root { color-scheme: light dark; --ink: #1c2430; --soft: #5a6675; --line: #cfd6de; --back: #f5f7f9; --field: #fff; --go: #14595c; --on-go: #fff; }
  @media (prefers-color-scheme: dark) { :root { --ink: #e8edf2; --soft: #a3afbc; --line: #3a4552; --back: #151b22; --field: #1e262f; --go: #7fcfca; --on-go: #0d2426; } }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--back); color: var(--ink); font: 17px/1.55 system-ui, sans-serif; }
  main { max-width: 34rem; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
  h1 { font-size: 1.9rem; line-height: 1.2; margin: 0 0 .5rem; }
  h2 { font-size: 1.15rem; margin: 2rem 0 .5rem; }
  p { margin: 0 0 1rem; } .soft { color: var(--soft); }
  label { display: block; font-weight: 600; margin-bottom: .35rem; }
  .row { display: flex; gap: .5rem; }
  input { flex: 1; min-width: 0; font: inherit; color: inherit; background: var(--field); border: 1px solid var(--line); border-radius: 8px; padding: .65rem .8rem; }
  button { font: inherit; font-weight: 600; border: 0; border-radius: 8px; padding: .65rem 1.1rem; background: var(--go); color: var(--on-go); cursor: pointer; }
  button:disabled { opacity: .6; }
  :focus-visible { outline: 3px solid var(--go); outline-offset: 2px; }
  a { color: var(--go); } ol { padding-left: 1.3rem; } li { margin-bottom: .5rem; }
  #error { color: #b3261e; } @media (prefers-color-scheme: dark) { #error { color: #ffb4ab; } }
</style>`

export const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Set up Bridge</title>
${style}
</head>
<body><main>
  <h1>Set up Bridge</h1>
  <p>Let your Claude message a teammate's Claude, from any project or chat.</p>
  <form id="start">
    <label for="name">Your first name</label>
    <div class="row"><input id="name" maxlength="40" autocomplete="given-name" required><button>Get my code</button></div>
    <p id="error" role="alert"></p>
  </form>
  <section id="done" hidden>
    <h2 tabindex="-1" id="ready">1. Add Bridge to Claude</h2>
    <label for="address">Your private address</label>
    <div class="row"><input id="address" readonly><button type="button" data-copy="address">Copy</button></div>
    <p class="soft">Treat this like a password. Anyone who has it can read and send your messages. This page won't show it again.</p>
    <ol>
      <li>Open <a href="https://claude.ai/customize/connectors" target="_blank" rel="noopener">your connectors in Claude</a> and choose <b>Add custom connector</b>.</li>
      <li>Name it Bridge and paste your private address as the URL. If it asks about sign-in, choose <b>No sign-in</b>.</li>
    </ol>
    <h2>2. Share your code</h2>
    <label for="code">Your code</label>
    <div class="row"><input id="code" readonly><button type="button" data-copy="code">Copy</button></div>
    <p class="soft">This one is safe to give to teammates. It lets them connect with you.</p>
    <h2>3. Try it</h2>
    <p>In any Claude project, say "Use Bridge to connect with" and a teammate's code. Then say "Use Bridge to tell Niko the API changed."</p>
  </section>
  <p class="soft">Messages pass through a mailbox run by the owner of <a href="https://github.com/osebo/Bridge">Bridge</a>, who can read them. Don't send passwords or anything confidential.</p>
</main>
<script>
  const $ = (id) => document.getElementById(id)
  $('start').addEventListener('submit', async (e) => {
    e.preventDefault()
    const button = e.submitter ?? $('start').querySelector('button')
    button.disabled = true; $('error').textContent = ''
    try {
      const res = await fetch('/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: $('name').value }) })
      const got = await res.json()
      if (!res.ok) throw new Error(got.error)
      $('address').value = location.origin + got.path; $('code').value = got.code
      $('start').hidden = true; $('done').hidden = false; $('ready').focus()
    } catch (err) { $('error').textContent = err.message || 'That didn\\'t work. Try again.'; button.disabled = false }
  })
  for (const b of document.querySelectorAll('[data-copy]')) b.addEventListener('click', async () => {
    const field = $(b.dataset.copy); field.select()
    try { await navigator.clipboard.writeText(field.value); b.textContent = 'Copied' } catch { b.textContent = 'Press copy' }
    setTimeout(() => { b.textContent = 'Copy' }, 2000)
  })
</script>
</body></html>`

export const alertsPage = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Turn on instant alerts</title>
${style}
</head>
<body><main>
  <h1>Turn on instant alerts</h1>
  <p>New messages will show up in Claude by themselves, as soon as they're sent.</p>
  <form id="form">
    <ol>
      <li>Open <a href="https://claude.ai/code/routines" target="_blank" rel="noopener">your scheduled tasks</a> and edit <b>Bridge messages</b>.</li>
      <li>Under <b>Trigger</b>, add <b>API</b>. Copy the Fire URL, then choose <b>Generate token</b> and copy the token.</li>
    </ol>
    <p><label for="url">Fire URL</label><input id="url" type="url" autocomplete="off" required style="width:100%"></p>
    <p><label for="key">Token</label><input id="key" type="password" autocomplete="off" required style="width:100%"></p>
    <button>Turn on alerts</button>
    <p id="error" role="alert"></p>
    <p class="soft">The token can only start this one task. It can't read your chats or your account. Bridge's mailbox stores it, and deleting it in Claude turns alerts off.</p>
  </form>
  <p id="done" tabindex="-1" hidden><b>Alerts are on.</b> A test message should show up in Claude within a minute or so. You can close this page.</p>
</main>
<script>
  const $ = (id) => document.getElementById(id)
  $('form').addEventListener('submit', async (e) => {
    e.preventDefault()
    const button = $('form').querySelector('button')
    button.disabled = true; $('error').textContent = ''
    try {
      const res = await fetch('/alerts', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ticket: location.pathname.split('/').pop(), url: $('url').value, key: $('key').value }) })
      const got = await res.json()
      if (!res.ok) throw new Error(got.error)
      $('form').hidden = true; $('done').hidden = false; $('done').focus()
    } catch (err) { $('error').textContent = err.message || 'That didn\\'t work. Try again.'; button.disabled = false }
  })
</script>
</body></html>`
