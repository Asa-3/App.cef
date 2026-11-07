const AVATAR_SIZE = 512; // pixels (quadrado)
const AVATAR_QUALITY = 0.85;
export const AVATAR_MAX_INPUT_BYTES = 15 * 1024 * 1024; // fotos maiores que isso são recusadas

/**
 * Recorta a foto no centro em formato quadrado e reduz para 512x512 JPEG.
 * Uma foto de celular de 5 MB vira algo em torno de 60 KB.
 */
export async function prepareAvatar(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem (foto).');
  if (file.size > AVATAR_MAX_INPUT_BYTES) throw new Error('A foto é muito grande. Escolha uma de até 15 MB.');

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('Não foi possível abrir esta imagem. Tente outra foto (JPG ou PNG).');
  }

  const side = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - side) / 2;
  const sy = (bitmap.height - side) / 2;

  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Seu navegador não conseguiu processar a foto.');
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
  bitmap.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Não foi possível preparar a foto.'))),
      'image/jpeg',
      AVATAR_QUALITY,
    );
  });
}
