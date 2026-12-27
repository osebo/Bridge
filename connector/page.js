const style = `<style>
  :root { color-scheme: light dark; --ink: #1c2430; --soft: #5a6675; --line: #cfd6de; --back: #f5f7f9; --field: #fff; --go: #14595c; --on-go: #fff; }
  @media (prefers-color-scheme: dark) { :root { --ink: #e8edf2; --soft: #a3afbc; --line: #3a4552; --back: #151b22; --field: #1e262f; --go: #7fcfca; --on-go: #0d2426; } }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--back); color: var(--ink); font: 17px/1.55 Arial, Helvetica, sans-serif; }
  main { max-width: 34rem; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
  h1 { font-size: 1.9rem; line-height: 1.2; margin: 0 0 .5rem; }
  h2 { font-size: 1.15rem; margin: 2rem 0 .5rem; }
  p { margin: 0 0 1rem; } .soft { color: var(--soft); }
  label { display: block; font-weight: 600; margin-bottom: .35rem; }
  .row { display: flex; gap: .5rem; margin-bottom: .4rem; }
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
  <p>Let your Claude message a teammate's Claude, from any project or chat. Everyone does this once. Claude can also walk you through it: <a href="%BASE%/">copy the prompt</a>.</p>

  <h2>1. Get your code</h2>
  <form id="start">
    <label for="name">Your first name</label>
    <div class="row"><input id="name" maxlength="40" autocomplete="given-name" required><button>Get my code</button></div>
    <p id="error" role="alert"></p>
  </form>
  <section id="done" hidden>
    <p tabindex="-1" id="ready">You're in. Copy your private address now, because this page won't show it again.</p>
    <label for="address">Your private address: keep it secret</label>
    <div class="row"><input id="address" readonly><button type="button" data-copy="address">Copy</button></div>
    <p class="soft">This works like a password. Anyone who has it can read and send your messages.</p>
    <label for="code">Your code: share it</label>
    <div class="row"><input id="code" readonly><button type="button" data-copy="code">Copy</button></div>
    <p class="soft">Teammates use this short code to connect with you.</p>
  </section>

  <h2>2. Add Bridge to Claude</h2>
  <ol>
    <li>Open <a href="https://claude.ai/customize/connectors" target="_blank" rel="noopener">your connectors in Claude</a> and choose <b>Add custom connector</b>.</li>
    <li>Name it Bridge and paste your private address as the URL. If it asks about sign-in, choose <b>No sign-in</b>.</li>
  </ol>

  <h2>3. Connect with a teammate</h2>
  <p>Only one of you needs to do this. In any Claude project or chat, say "Use Bridge to connect with niko-4gyp62pz", using your teammate's code. Then say "Use Bridge to tell Niko the API changed." To send a picture, say "Use Bridge to send Niko a picture" and Claude gives you a link where you choose it.</p>

  <h2>4. Turn on instant alerts</h2>
  <p>This makes messages show up as soon as they're sent, without asking Claude to check. Each person turns it on for themselves, once.</p>
  <ol>
    <li>In a Claude Code project, say "Set up instant alerts with Bridge". Claude creates a task called <b>Bridge messages</b> and gives you a private link.</li>
    <li>In a web browser, not the phone app, open <a href="https://claude.ai/code/routines" target="_blank" rel="noopener">your scheduled tasks</a> and edit <b>Bridge messages</b>.</li>
    <li>In the <b>Trigger</b> row, choose <b>+</b>, then <b>API</b>. Copy the Fire URL, then choose <b>Generate token</b> and copy the token.</li>
    <li>Paste both at the private link from Claude, not into a chat. A test message then shows up by itself.</li>
  </ol>
  <p class="soft">The Fire URL and token let Bridge wake your Claude when a message arrives. They can't be used to read your chats or account. Each message uses a little of your Claude plan.</p>

  <h2>Good to know</h2>
  <p><b>Forgot your code?</b> Ask Claude, "What's my Bridge code?"</p>
  <p><b>Lost your private address?</b> You only need it to add Bridge again. If that happens, set up again and share your new code.</p>
  <p><b>Use Claude Code on a computer?</b> <a href="https://github.com/osebo/Bridge">Install the plugin</a> instead. It has its own code, and messages show up within about 10 seconds while Claude Code is open.</p>
  <p><b>Who can read messages?</b> They pass through a mailbox run by the owner of <a href="https://github.com/osebo/Bridge">Bridge</a>, who can read them and see pictures. Pictures are kept for a week. Don't send passwords or anything confidential.</p>
</main>
<script>
  const $ = (id) => document.getElementById(id)
  $('start').addEventListener('submit', async (e) => {
    e.preventDefault()
    const button = e.submitter ?? $('start').querySelector('button')
    button.disabled = true; $('error').textContent = ''
    try {
      const res = await fetch('%BASE%/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: $('name').value }) })
      const got = await res.json()
      if (!res.ok) throw new Error(got.error)
      $('address').value = got.address; $('code').value = got.code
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
      const res = await fetch('%BASE%/alerts', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ticket: location.pathname.split('/').pop(), url: $('url').value, key: $('key').value }) })
      const got = await res.json()
      if (!res.ok) throw new Error(got.error)
      $('form').hidden = true; $('done').hidden = false; $('done').focus()
    } catch (err) { $('error').textContent = err.message || 'That didn\\'t work. Try again.'; button.disabled = false }
  })
</script>
</body></html>`

export const picturePage = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Send a picture</title>
${style}
</head>
<body><main>
  <h1>Send a picture</h1>
  <form id="form">
    <p>Choose the picture you asked Claude to send. It goes to your teammate when you press Send.</p>
    <p><label for="file">Picture</label><input id="file" type="file" accept="image/*" required style="width:100%"></p>
    <p><img id="preview" alt="The picture you chose" hidden style="max-width:100%;max-height:22rem;border-radius:8px"></p>
    <button>Send</button>
    <p id="error" role="alert"></p>
    <p class="soft">Whoever runs Bridge's mailbox can see pictures, as with messages. They are kept for a week.</p>
  </form>
  <p id="done" tabindex="-1" hidden><b>Sent.</b> You can close this page and go back to Claude.</p>
</main>
<script>
  const $ = (id) => document.getElementById(id)
  const kinds = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']
  // Small pictures go as they are. Large ones, and kinds Bridge doesn't take, are redrawn as a smaller JPEG.
  async function ready(file) {
    if (kinds.includes(file.type) && file.size <= 1000000) return file
    const img = await createImageBitmap(file)
    for (const [side, quality] of [[2000, .85], [1400, .75], [1000, .7]]) {
      const scale = Math.min(1, side / Math.max(img.width, img.height))
      const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * scale), height: Math.round(img.height * scale) })
      const pen = canvas.getContext('2d')
      pen.fillStyle = '#fff'; pen.fillRect(0, 0, canvas.width, canvas.height); pen.drawImage(img, 0, 0, canvas.width, canvas.height)
      const made = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', quality))
      if (made && made.size <= 2500000) return made
    }
    throw new Error('That picture is too large to send.')
  }
  const base64 = (blob) => new Promise((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(reader.result.slice(reader.result.indexOf(',') + 1)); reader.onerror = () => fail(new Error('That picture couldn\\'t be read.'))
    reader.readAsDataURL(blob)
  })
  $('file').addEventListener('change', () => {
    const file = $('file').files[0]
    if ($('preview').src) URL.revokeObjectURL($('preview').src)
    $('preview').hidden = !file
    if (file) $('preview').src = URL.createObjectURL(file)
  })
  $('form').addEventListener('submit', async (e) => {
    e.preventDefault()
    const button = $('form').querySelector('button')
    button.disabled = true; button.textContent = 'Sending'; $('error').textContent = ''
    try {
      let picture
      try { picture = await base64(await ready($('file').files[0])) }
      catch (err) { throw new Error(err.message.startsWith('That picture') ? err.message : 'That file isn\\'t a picture Bridge can send. Try a PNG or JPEG.') }
      const res = await fetch('%BASE%/picture', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ticket: location.pathname.split('/').pop(), picture }) })
      const got = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(got.error)
      $('form').hidden = true; $('done').hidden = false; $('done').focus()
    } catch (err) { $('error').textContent = err.message || 'That didn\\'t work. Try again.'; button.disabled = false; button.textContent = 'Send' }
  })
</script>
</body></html>`
