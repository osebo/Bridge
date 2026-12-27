// Script shared by the picture page and the picture card: gets a chosen picture ready to send.
export const pictureCode = `
  const kinds = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']
  // Small pictures go as they are. Large ones, and kinds Bridge doesn't take, are redrawn as a JPEG under 1 MB,
  // which is small enough for the Claude that receives it to look at.
  async function ready(file) {
    if (kinds.includes(file.type) && file.size <= 1000000) return file
    const img = await createImageBitmap(file)
    for (const [side, quality] of [[2000, .85], [1400, .75], [1000, .7]]) {
      const scale = Math.min(1, side / Math.max(img.width, img.height))
      const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * scale), height: Math.round(img.height * scale) })
      const pen = canvas.getContext('2d')
      pen.fillStyle = '#fff'; pen.fillRect(0, 0, canvas.width, canvas.height); pen.drawImage(img, 0, 0, canvas.width, canvas.height)
      const made = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', quality))
      if (made && made.size <= 1000000) return made
    }
    throw new Error('That picture is too large to send.')
  }
  const base64 = (blob) => new Promise((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(reader.result.slice(reader.result.indexOf(',') + 1)); reader.onerror = () => fail(new Error("That picture couldn’t be read."))
    reader.readAsDataURL(blob)
  })
  // A picture that is pasted or dropped anywhere goes into the file box, as if it had been chosen there.
  function takeFrom(box) {
    const put = (files) => {
      const file = [...(files ?? [])].find((f) => f.type.startsWith('image/'))
      if (!file) return false
      const held = new DataTransfer(); held.items.add(file); box.files = held.files
      box.dispatchEvent(new Event('change', { bubbles: true })); return true
    }
    document.addEventListener('paste', (e) => { if (put(e.clipboardData?.files)) e.preventDefault() })
    document.addEventListener('dragover', (e) => e.preventDefault())
    document.addEventListener('drop', (e) => { e.preventDefault(); put(e.dataTransfer?.files) })
  }
  // Returns the picture as base64, or throws an error worth showing.
  async function coded(file) {
    try { return await base64(await ready(file)) }
    catch (err) { throw new Error(err.message.startsWith('That picture') ? err.message : "That file isn’t a picture Bridge can send. Try a PNG or JPEG.") }
  }`
