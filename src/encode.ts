// Some browsers defer a large canvas.toBlob until the main thread is idle.
// Keep one static, dependency-free encoder per export. Never interpolate
// lesson content, file names or a URL into the worker program.
const encoder = `
self.onmessage = async ({data: bitmap}) => {
  try {
    const image = new OffscreenCanvas(bitmap.width, bitmap.height)
    image.getContext('bitmaprenderer').transferFromImageBitmap(bitmap)
    self.postMessage(await image.convertToBlob({type: 'image/png'}))
  } catch {
    self.postMessage(null)
  }
}`

async function background(canvas: HTMLCanvasElement) {
  const src = URL.createObjectURL(new Blob([encoder], { type: 'text/javascript' }))
  let worker: Worker | undefined
  let bitmap: ImageBitmap | undefined
  let timeout: number | undefined
  try {
    bitmap = await createImageBitmap(canvas)
    const job = (worker = new Worker(src))
    return await new Promise<Blob | null>(resolve => {
      job.onmessage = event =>
        resolve(
          event.data instanceof Blob && event.data.type === 'image/png' && event.data.size
            ? event.data
            : null,
        )
      job.onerror = job.onmessageerror = () => resolve(null)
      timeout = window.setTimeout(() => resolve(null), 2600)
      job.postMessage(bitmap!, [bitmap!])
    })
  } finally {
    if (timeout !== undefined) window.clearTimeout(timeout)
    worker?.terminate()
    bitmap?.close()
    URL.revokeObjectURL(src)
  }
}

export async function png(canvas: HTMLCanvasElement) {
  if (
    typeof OffscreenCanvas === 'function' &&
    typeof OffscreenCanvas.prototype.convertToBlob === 'function' &&
    typeof createImageBitmap === 'function' &&
    typeof Worker === 'function'
  ) {
    const blob = await background(canvas).catch(() => null)
    if (blob) return blob
  }
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('encode'))), 'image/png'),
  )
}
