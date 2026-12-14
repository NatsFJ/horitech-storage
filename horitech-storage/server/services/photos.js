const sharp = require('sharp')
async function thumbnail(encoded) {
  if (!encoded) return
  try {
    const input = Buffer.from(encoded, 'base64')
    if (input[0] !== 255 || input[1] !== 216) throw Error()
    return await sharp(input, { limitInputPixels: 1200000 })
      .rotate()
      .resize(720, 720, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer()
  } catch {
    throw Object.assign(Error('Imagem inválida'), { status: 400 })
  }
}
module.exports = { thumbnail }
