// Cards that Claude shows inside a chat (MCP Apps), where the app supports them: one to choose and send a picture,
// one to show a received picture. Each is a small page that Claude runs in a locked-down frame.
import { pictureCode } from './picture-code.js'
import { appKit } from './appkit.js'

export const SEND_VIEW = 'ui://bridge/send-picture'
export const SHOW_VIEW = 'ui://bridge/picture'
export const ALERTS_VIEW = 'ui://bridge/alerts'
export const VIEW_TYPE = 'text/html;profile=mcp-app'

const style = `<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 14px; font: 15px/1.4 Arial, Helvetica, sans-serif; color: CanvasText; background: transparent; }
  p { margin: 0 0 10px; }
  #zone { border: 1px dashed color-mix(in srgb, CanvasText 45%, transparent); border-radius: 14px; padding: 14px; margin-bottom: 10px; }
  #zone:focus-visible, #zone:focus-within { outline: 2px solid Highlight; outline-offset: 2px; }
  input[type=url], input[type=password] { display: block; width: 100%; min-height: 44px; margin: 4px 0 10px; padding: 0 12px; font: inherit; color: inherit; background: transparent; border: 1px solid color-mix(in srgb, CanvasText 45%, transparent); border-radius: 10px; }
  ol { margin: 0 0 12px; padding-left: 22px; } li { margin-bottom: 4px; } .small { font-size: 13px; opacity: .75; }
  input[type=file] { font: inherit; max-width: 100%; min-height: 44px; }
  button { min-height: 44px; border: 0; border-radius: 44px; padding: 0 20px; background: CanvasText; color: Canvas; font: inherit; cursor: pointer; }
  button:disabled { opacity: .5; cursor: default; }
  img { display: block; max-width: 100%; max-height: 420px; border-radius: 14px; margin-bottom: 10px; }
  #status:empty { display: none; } #status { margin: 0; }
  [hidden] { display: none !important; }
</style>`

// The card for send_picture. It reads the one-time link from the tool's reply and sends the chosen picture there.
const sendView = (origin) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="color-scheme" content="light dark"><title>Send a picture</title>
${style}</head>
<body>
<p id="title">Getting ready…</p>
<div id="pick" hidden>
  <div id="zone" tabindex="0">
    <p id="hint">Click here and paste a picture, drop one in, or choose a file.</p>
    <input id="file" type="file" accept="image/*" aria-label="Picture">
  </div>
  <img id="preview" alt="The picture you chose" hidden>
  <button id="send" type="button" disabled>Send</button>
</div>
<p id="status" role="status"></p>
<script>${appKit}</script>
<script type="module">
  const { App } = BridgeKit
  const $ = (id) => document.getElementById(id)
${pictureCode}
  const app = new App({ name: 'Bridge picture', version: '1.0.0' })
  let to = 'your teammate', ticket = null, picture = null
  app.ontoolinput = ({ arguments: args }) => { if (args?.to) to = String(args.to) }
  app.ontoolresult = (result) => {
    const said = result.content?.find((c) => c.type === 'text')?.text ?? ''
    ticket = result.isError ? null : said.match(/\\/picture\\/send\\/([0-9a-f]{64})/)?.[1] ?? null
    $('title').textContent = ticket ? 'Choose the picture to send to ' + to + '.' : 'This picture can’t be sent.'
    $('pick').hidden = !ticket
    if (!ticket) $('status').textContent = said.slice(0, 300)
  }
  // The picture is made ready as soon as it is chosen, so the preview shows exactly what will be sent.
  takeFrom($('file'))
  $('file').addEventListener('change', async () => {
    const file = $('file').files[0]
    picture = null; $('preview').hidden = true; $('send').disabled = true; $('status').textContent = ''
    if (!file) return
    try {
      const made = await ready(file), data = await base64(made)
      if ($('file').files[0] !== file) return
      $('preview').src = 'data:' + made.type + ';base64,' + data
      await $('preview').decode(); $('preview').hidden = false
      picture = data; $('send').disabled = false
    } catch (err) {
      $('status').textContent = err.message.startsWith('That picture') ? err.message : 'That file isn’t a picture Bridge can send. Try a PNG or JPEG.'
    }
  })
  $('send').addEventListener('click', async () => {
    $('send').disabled = true; $('send').textContent = 'Sending'; $('status').textContent = ''
    try {
      // Straight to the site first. If Claude's frame doesn't allow that, the picture goes through Claude instead.
      const direct = await fetch("${origin}/picture", { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ticket, picture }) }).catch(() => null)
      if (direct) { const got = await direct.json().catch(() => ({})); if (!direct.ok) throw new Error(got.error) }
      else {
        const via = await app.callServerTool({ name: 'upload_picture', arguments: { ticket, picture } })
        if (via.isError) throw new Error(via.content?.[0]?.text)
      }
      $('pick').hidden = true; $('title').textContent = 'Sent to ' + to + '.'
      app.updateModelContext({ content: [{ type: 'text', text: 'The user chose a picture in the card, and it was sent to ' + to + '.' }] }).catch(() => {})
    } catch (err) {
      $('status').textContent = err.message || 'That didn’t work. Try again.'
      $('send').disabled = false; $('send').textContent = 'Send'
    }
  })
  await app.connect()
</script>
</body></html>`

// The card for show_picture. It shows the picture at the link Claude passes, if that link is one of this site's pictures.
const showView = (origin) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="color-scheme" content="light dark"><title>Picture</title>
${style}</head>
<body>
<img id="picture" alt="Picture sent through Bridge" hidden>
<p id="status" role="status"></p>
<script>${appKit}</script>
<script type="module">
  const { App } = BridgeKit
  const $ = (id) => document.getElementById(id)
  const app = new App({ name: 'Bridge picture', version: '1.0.0' })
  const show = (link) => {
    if (typeof link !== 'string' || !/^\\/picture\\/[0-9a-f-]{36}$/.test(link.replace("${origin}", '').replace(/^\\/bridge/, ''))) return
    const here = "${origin}" + link.replace("${origin}", '').replace(/^\\/bridge/, '')
    const gone = () => { $('picture').hidden = true; $('status').textContent = 'This picture is no longer available. Pictures are kept for a week.' }
    // Straight from the site first. If Claude's frame doesn't allow that, the picture comes through Claude instead.
    $('picture').onerror = async () => {
      $('picture').onerror = gone
      const via = await app.callServerTool({ name: 'picture_data', arguments: { link: here } }).catch(() => null)
      const image = via?.content?.find((c) => c.type === 'image')
      if (image) $('picture').src = 'data:' + image.mimeType + ';base64,' + image.data; else gone()
    }
    $('picture').src = here; $('picture').hidden = false
  }
  app.ontoolinput = ({ arguments: args }) => show(args?.link)
  await app.connect()
</script>
</body></html>`

// Script shared by the alerts page and the alerts card: whatever is pasted into either box goes to the box it belongs in.
export const sortCode = `
  const fireUrl = /https:\\/\\/api\\.anthropic\\.com\\/v1\\/claude_code\\/routines\\/trig_[A-Za-z0-9]+\\/fire/, taskToken = /sk-ant-[A-Za-z0-9_-]{20,}/
  function sortPasted(urlBox, keyBox) {
    for (const box of [urlBox, keyBox]) box.addEventListener('input', () => {
      const url = box.value.match(fireUrl)?.[0], key = box.value.match(taskToken)?.[0]
      if (box === keyBox && url && !urlBox.hidden) { urlBox.value = url; keyBox.value = key ?? '' }
      if (box === urlBox && key) { keyBox.value = key; urlBox.value = url ?? '' }
    })
  }`

// The card for set_up_instant_alerts. The token goes straight from the card to this site, never through Claude.
const alertsView = (origin) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="color-scheme" content="light dark"><title>Turn on instant alerts</title>
${style}</head>
<body>
<p id="title">Getting ready…</p>
<div id="form" hidden>
  <ol>
    <li>Open <a id="tasks" href="https://claude.ai/code/routines" target="_blank" rel="noopener">your scheduled tasks</a> in a web browser and edit Bridge messages.</li>
    <li>In the Trigger row, choose +, then API.<span id="copyurl"> Copy the Fire URL.</span> Choose “Generate token” and copy the token.</li>
    <li>Paste here.</li>
  </ol>
  <div id="urlrow"><label for="url">Fire URL</label><input id="url" type="url" autocomplete="off"></div>
  <label for="key">Token</label><input id="key" type="password" autocomplete="off" required>
  <button id="on" type="button">Turn on alerts</button>
  <p class="small" style="margin-top:10px">The token can only start this one task. It goes straight to Bridge, not to Claude.</p>
</div>
<p id="status" role="status"></p>
<script>${appKit}</script>
<script type="module">
  const { App } = BridgeKit
  const $ = (id) => document.getElementById(id)
${sortCode}
  const app = new App({ name: 'Bridge alerts', version: '1.0.0' })
  let ticket = null, task = null
  app.ontoolinput = ({ arguments: args }) => { if (/^trig_[A-Za-z0-9]{10,60}$/.test(args?.task_id ?? '')) task = args.task_id }
  app.ontoolresult = (result) => {
    const said = result.content?.find((c) => c.type === 'text')?.text ?? ''
    ticket = result.isError ? null : said.match(/\\/alerts\\/([0-9a-f]{64})/)?.[1] ?? null
    $('title').textContent = ticket ? 'Turn on instant alerts' : 'Instant alerts can’t be set up from here.'
    $('form').hidden = !ticket; $('urlrow').hidden = $('copyurl').hidden = $('url').hidden = !!task; $('url').required = !task
    if (!ticket) $('status').textContent = said.slice(0, 300)
  }
  sortPasted($('url'), $('key'))
  $('tasks').addEventListener('click', (e) => { e.preventDefault(); app.openLink({ url: 'https://claude.ai/code/routines' }).catch(() => window.open('https://claude.ai/code/routines', '_blank')) })
  // A button and the Enter key, not a form, because Claude's frame may not allow forms to be sent.
  $('key').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('on').click() })
  $('on').addEventListener('click', async () => {
    const button = $('on')
    if (!$('key').value.trim() || (!task && !$('url').value.trim())) { $('status').textContent = task ? 'Paste the token first.' : 'Paste the Fire URL and the token first.'; return }
    button.disabled = true; $('status').textContent = ''
    try {
      const url = task ? 'https://api.anthropic.com/v1/claude_code/routines/' + task + '/fire' : $('url').value
      const res = await fetch("${origin}/alerts", { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ticket, url, key: $('key').value }) })
        .catch(() => { throw new Error('This card couldn’t reach Bridge. Ask Claude for the link instead.') })
      const got = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(got.error)
      $('form').hidden = true; $('key').value = ''; $('title').textContent = 'Alerts are on. A test message should show up within a minute or so.'
      app.updateModelContext({ content: [{ type: 'text', text: 'The user turned on instant alerts in the card. Bridge setup is finished.' }] }).catch(() => {})
    } catch (err) { $('status').textContent = err.message || 'That didn’t work. Try again.'; button.disabled = false }
  })
  await app.connect()
</script>
</body></html>`

// What the frame may load and reach: only this site.
const meta = (origin) => ({ ui: { csp: { resourceDomains: [origin], connectDomains: [origin] } } })

export const views = [
  { uri: SEND_VIEW, name: 'Send a picture', description: 'A card for choosing a picture to send', html: sendView },
  { uri: SHOW_VIEW, name: 'Picture', description: 'A card that shows a received picture', html: showView },
  { uri: ALERTS_VIEW, name: 'Turn on instant alerts', description: 'A card for pasting the alert task\'s token', html: alertsView },
]
export const listViews = () => views.map(({ uri, name, description }) => ({ uri, name, description, mimeType: VIEW_TYPE }))
export const readView = (uri, origin) => {
  const view = views.find((v) => v.uri === uri)
  return view && { contents: [{ uri, mimeType: VIEW_TYPE, text: view.html(origin), _meta: meta(origin) }] }
}
