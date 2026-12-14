// A imagem menor cabe na requisição mesmo em redes móveis.
export async function compress(file: File) {
  if (file.size > 15 * 1024 * 1024)
    throw Error('Escolha uma foto de até 15 MB.')
  const bitmap = await createImageBitmap(file).catch(() => {
    throw Error('Escolha um arquivo JPEG, PNG ou WebP válido.')
  })
  try {
    const ratio = Math.min(1, 960 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.86).split(',')[1]
  } finally {
    bitmap.close()
  }
}
