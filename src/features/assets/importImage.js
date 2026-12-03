export function parseSvgDimensions(source) {
  const root = source.match(/<svg\b([^>]*)>/i)?.[1]
  if (!root) throw new Error('This SVG file has no <svg> element.')
  const attr = (name) => root.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, 'i'))?.[1]
  const number = (value) => value == null ? null : Number.parseFloat(value)
  const width = number(attr('width'))
  const height = number(attr('height'))
  const viewBox = attr('viewBox')?.trim().split(/[\s,]+/).map(Number)
  const widthPx = width || (viewBox?.length === 4 ? viewBox[2] : null)
  const heightPx = height || (viewBox?.length === 4 ? viewBox[3] : null)
  if (!(widthPx > 0 && heightPx > 0)) throw new Error('Add pixel width and height or a valid viewBox to this SVG.')
  return { widthPx, heightPx }
}

export async function inspectImageFile(file) {
  const src = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('The selected file could not be read.'))
    reader.readAsDataURL(file)
  })
  if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
    const text = await file.text()
    return { src, ...parseSvgDimensions(text), format: 'SVG' }
  }
  if (file.type !== 'image/png' && !file.name.toLowerCase().endsWith('.png')) throw new Error('Choose an SVG or PNG file.')
  const dimensions = await new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve({ widthPx: image.naturalWidth, heightPx: image.naturalHeight })
    image.onerror = () => reject(new Error('This PNG could not be opened.'))
    image.src = src
  })
  return { src, ...dimensions, format: 'PNG' }
}
