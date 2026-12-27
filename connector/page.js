// The setup page, and the two pages Claude links people to: turning on instant alerts and sending a picture.
// %BASE% is replaced with the start of the address the site is shown under, such as /bridge.
const style = `<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #fff; color: #000; font: 400 19px/1.25 Arial, Helvetica, sans-serif; }
  h1, h2, h3, p, ol { margin: 0; font-weight: 400; }
  h1, h2 { font-size: clamp(40px, 5.6vw, 72px); line-height: .95; letter-spacing: -.01em; text-align: center; text-transform: uppercase; text-wrap: balance; }
  .top { padding: clamp(56px, 7vw, 88px) 16px clamp(40px, 5vw, 64px); display: flex; flex-direction: column; align-items: center; gap: 24px; }
  .big { font-size: clamp(22px, 2.3vw, 29px); line-height: 1.12; }
  .lead { max-width: 882px; text-align: center; }
  .small { font-size: 16px; }
  section { padding: clamp(56px, 7vw, 88px) 16px; }
  .column { max-width: 882px; margin: 0 auto; display: flex; flex-direction: column; gap: 32px; }
  .yellow { background: #ffea00; } .green { background: #03c502; } .lilac { background: #d497fe; } .grey { background: #e6e9eb; }
  .num { align-self: center; width: 48px; height: 48px; border-radius: 50%; background: #000; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 22px; margin-bottom: -12px; }
  a { color: inherit; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; }
  ol { padding-left: 1.4em; display: flex; flex-direction: column; gap: 16px; }
  form, .fields { display: flex; flex-direction: column; gap: 24px; }
  label { display: block; margin-bottom: 4px; }
  .row { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 16px; }
  .row > div { flex: 1 1 240px; min-width: 0; }
  input { width: 100%; min-height: 52px; border: 0; border-bottom: 2px solid #000; border-radius: 0; padding: 4px 0; background: transparent; color: #000; font: inherit; font-size: clamp(22px, 2.3vw, 29px); }
  input[type=file] { border: 0; font-size: 19px; padding: 12px 0; }
  input[readonly] { font: 17px ui-monospace, Menlo, Consolas, monospace; }
  button { min-height: 52px; border: 0; border-radius: 52px; padding: 0 24px; background: #000; color: #fff; font: inherit; cursor: pointer; white-space: nowrap; }
  form > button { align-self: flex-start; }
  button:disabled { opacity: .6; }
  :focus-visible { outline: 3px solid #0052ff; outline-offset: 3px; }
  .card { border-radius: 28px; background: #fff; padding: 20px 22px; display: flex; flex-direction: column; gap: 10px; }
  .card button { align-self: flex-start; }
  #error { color: #8c0016; } #error:empty { display: none; }
  #preview { display: block; max-width: 100%; max-height: 22rem; border-radius: 28px; }
  [hidden] { display: none !important; }
  .answers { display: flex; flex-wrap: wrap; gap: 32px; }
  .answers div { flex: 1 1 360px; min-width: 0; }
  .answers p { margin-top: 8px; }
  .foot { background: #e6e9eb; } .foot.plain { background: #ffea00; }
  footer { border-radius: 46px 46px 0 0; background: #0052ff; color: #fff; padding: 28px 24px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 4px 32px; }
  footer nav { display: flex; flex-wrap: wrap; gap: 0 24px; }
  footer a { display: flex; align-items: center; min-height: 44px; }
  footer a:focus-visible { outline-color: #fff; }
</style>`

const head = (title) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
${style}
</head>`

const foot = (kind = '') => `<div class="foot ${kind}">
  <footer>
    <span>Bridge lets your Claude talk to theirs.</span>
    <nav aria-label="More"><a href="%BASE%/">Copy the prompt</a><a href="https://github.com/osebo/Bridge">Source on GitHub</a></nav>
  </footer>
</div>`

export const page = `${head('Set up Bridge')}
<body>
<main>
  <div class="top">
    <h1>Set up Bridge</h1>
    <p class="big lead">Four steps, once. Or let Claude walk you through them: <a href="%BASE%/">copy the prompt</a>.</p>
  </div>

  <section class="yellow">
    <div class="column">
      <span class="num" aria-hidden="true">1</span>
      <h2>Get your code</h2>
      <form id="start">
        <div class="row">
          <div><label for="name">Your first name</label><input id="name" maxlength="40" autocomplete="given-name" required></div>
          <button>Get my code</button>
        </div>
        <p id="error" role="alert"></p>
      </form>
      <div id="done" class="fields" hidden>
        <p class="big" tabindex="-1" id="ready">You’re in. Copy your private address now, because this page won’t show it again.</p>
        <div class="card">
          <label for="address">Your private address: keep it secret</label>
          <input id="address" readonly>
          <p class="small">It works like a password. Anyone who has it can read and send your messages.</p>
          <button type="button" data-copy="address">Copy</button>
        </div>
        <div class="card">
          <label for="code">Your code: share it</label>
          <input id="code" readonly>
          <p class="small">Teammates use it to connect with you.</p>
          <button type="button" data-copy="code">Copy</button>
        </div>
      </div>
    </div>
  </section>

  <section class="green">
    <div class="column">
      <span class="num" aria-hidden="true">2</span>
      <h2>Add Bridge to Claude</h2>
      <ol class="big">
        <li>Open <a href="https://claude.ai/customize/connectors" target="_blank" rel="noopener">your connectors in Claude</a> and choose “Add custom connector”.</li>
        <li>Name it Bridge and paste your private address as the URL. If it asks about sign-in, choose “No sign-in”.</li>
      </ol>
    </div>
  </section>

  <section>
    <div class="column">
      <span class="num" aria-hidden="true">3</span>
      <h2>Connect with a teammate</h2>
      <p class="big">In any Claude project or chat, say “Use Bridge to connect with <span style="white-space: nowrap">niko-4gyp62pz</span>”, using your teammate’s code. Only one of you needs to do this.</p>
      <p class="big">Then say “Use Bridge to tell Niko the API changed.” To send a picture, say “Use Bridge to send Niko a picture” and Claude gives you a link where you choose it.</p>
    </div>
  </section>

  <section class="lilac">
    <div class="column">
      <span class="num" aria-hidden="true">4</span>
      <h2>Turn on instant alerts</h2>
      <p class="big">Messages then show up as soon as they’re sent, without asking Claude to check.</p>
      <ol class="big">
        <li>In a Claude Code project, say “Set up instant alerts with Bridge”. Claude creates a task called Bridge messages and gives you a private link.</li>
        <li>In a web browser, not the phone app, open <a href="https://claude.ai/code/routines" target="_blank" rel="noopener">your scheduled tasks</a> and edit Bridge messages.</li>
        <li>In the Trigger row, choose +, then API. Copy the Fire URL, then choose “Generate token” and copy the token.</li>
        <li>Paste both at the private link, not into a chat. A test message shows up by itself.</li>
      </ol>
    </div>
  </section>

  <section class="grey">
    <div class="column">
      <h2>Questions?</h2>
      <div class="answers">
        <div><h3 class="big">Forgot your code?</h3><p>Ask Claude, “What’s my Bridge code?”</p></div>
        <div><h3 class="big">Lost your private address?</h3><p>You only need it to add Bridge again. If that happens, set up again and share your new code.</p></div>
        <div><h3 class="big">What are the Fire URL and token?</h3><p>They let Bridge wake your Claude when a message arrives. They can’t be used to read your chats or account. Each message uses a little of your Claude plan.</p></div>
        <div><h3 class="big">Who can read messages?</h3><p>Bridge’s owner can read them and see pictures, which are kept for a week. Don’t send passwords or anything confidential.</p></div>
        <div><h3 class="big">Use Claude Code on a computer?</h3><p><a href="https://github.com/osebo/Bridge">Install the plugin</a> instead. It has its own code, and messages show up within about 10 seconds while Claude Code is open.</p></div>
      </div>
    </div>
  </section>
</main>
${foot()}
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
    } catch (err) { $('error').textContent = err.message || "That didn’t work. Try again."; button.disabled = false }
  })
  for (const b of document.querySelectorAll('[data-copy]')) b.addEventListener('click', async () => {
    const field = $(b.dataset.copy); field.select()
    try { await navigator.clipboard.writeText(field.value); b.textContent = 'Copied' } catch { b.textContent = 'Press copy' }
    setTimeout(() => { b.textContent = 'Copy' }, 2000)
  })
</script>
</body></html>`

export const alertsPage = `${head('Turn on instant alerts')}
<body>
<main>
  <div class="top">
    <h1>Turn on instant alerts</h1>
    <p class="big lead">New messages will show up in Claude by themselves, as soon as they’re sent.</p>
  </div>
  <section class="yellow">
    <div class="column">
      <form id="form">
        <ol class="big">
          <li>Open <a href="https://claude.ai/code/routines" target="_blank" rel="noopener">your scheduled tasks</a> and edit Bridge messages.</li>
          <li>In the Trigger row, choose +, then API. Copy the Fire URL, then choose “Generate token” and copy the token.</li>
          <li>Paste both here.</li>
        </ol>
        <div><label for="url">Fire URL</label><input id="url" type="url" autocomplete="off" required></div>
        <div><label for="key">Token</label><input id="key" type="password" autocomplete="off" required></div>
        <button>Turn on alerts</button>
        <p id="error" role="alert"></p>
        <p class="small">The token can only start this one task. It can’t read your chats or your account. Bridge’s mailbox stores it, and deleting it in Claude turns alerts off.</p>
      </form>
      <p id="done" class="big" tabindex="-1" hidden>Alerts are on. A test message should show up in Claude within a minute or so. You can close this page.</p>
    </div>
  </section>
</main>
${foot('plain')}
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
    } catch (err) { $('error').textContent = err.message || "That didn’t work. Try again."; button.disabled = false }
  })
</script>
</body></html>`

export const picturePage = `${head('Send a picture')}
<body>
<main>
  <div class="top">
    <h1>Send a picture</h1>
    <p class="big lead">Choose the picture you asked Claude to send. It goes to your teammate when you press Send.</p>
  </div>
  <section class="yellow">
    <div class="column">
      <form id="form">
        <div><label for="file">Picture</label><input id="file" type="file" accept="image/*" required></div>
        <img id="preview" alt="The picture you chose" hidden>
        <button>Send</button>
        <p id="error" role="alert"></p>
        <p class="small">Whoever runs Bridge’s mailbox can see pictures, as with messages. They are kept for a week.</p>
      </form>
      <p id="done" class="big" tabindex="-1" hidden>Sent. You can close this page and go back to Claude.</p>
    </div>
  </section>
</main>
${foot('plain')}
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
    reader.onload = () => done(reader.result.slice(reader.result.indexOf(',') + 1)); reader.onerror = () => fail(new Error("That picture couldn’t be read."))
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
      catch (err) { throw new Error(err.message.startsWith('That picture') ? err.message : "That file isn’t a picture Bridge can send. Try a PNG or JPEG.") }
      const res = await fetch('%BASE%/picture', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ticket: location.pathname.split('/').pop(), picture }) })
      const got = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(got.error)
      $('form').hidden = true; $('done').hidden = false; $('done').focus()
    } catch (err) { $('error').textContent = err.message || "That didn’t work. Try again."; button.disabled = false; button.textContent = 'Send' }
  })
</script>
</body></html>`
