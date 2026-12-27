// Cards that Claude shows inside a chat (MCP Apps), where the app supports them: one to choose and send a picture,
// one to show a received picture. Each is a small page that Claude runs in a locked-down frame.
import { pictureCode } from './picture-code.js'
import { appKit } from './appkit.js'

export const SEND_VIEW = 'ui://bridge/send-picture'
export const SHOW_VIEW = 'ui://bridge/picture'
export const VIEW_TYPE = 'text/html;profile=mcp-app'

const style = `<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 14px; font: 15px/1.4 Arial, Helvetica, sans-serif; color: CanvasText; background: transparent; }
  p { margin: 0 0 10px; }
  #zone { border: 1px dashed color-mix(in srgb, CanvasText 45%, transparent); border-radius: 14px; padding: 14px; margin-bottom: 10px; }
  #zone:focus-visible, #zone:focus-within { outline: 2px solid Highlight; outline-offset: 2px; }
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

// What the frame may load and reach: only this site.
const meta = (origin) => ({ ui: { csp: { resourceDomains: [origin], connectDomains: [origin] } } })

export const views = [
  { uri: SEND_VIEW, name: 'Send a picture', description: 'A card for choosing a picture to send', html: sendView },
  { uri: SHOW_VIEW, name: 'Picture', description: 'A card that shows a received picture', html: showView },
]
export const listViews = () => views.map(({ uri, name, description }) => ({ uri, name, description, mimeType: VIEW_TYPE }))
export const readView = (uri, origin) => {
  const view = views.find((v) => v.uri === uri)
  return view && { contents: [{ uri, mimeType: VIEW_TYPE, text: view.html(origin), _meta: meta(origin) }] }
}
