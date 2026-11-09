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

const CHAT_IMAGE_MAX_SIDE = 1600; // pixels no lado maior
const CHAT_IMAGE_QUALITY = 0.82;

export type PreparedImage = { blob: Blob; width: number; height: number };

/**
 * Reduz a foto da conversa para no máximo 1600 px no lado maior (JPEG).
 * Uma foto de celular de 4 MB vira algo em torno de 250 KB, sem perder a nitidez na tela.
 */
export async function prepareChatImage(file: File): Promise<PreparedImage> {
  if (!file.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem (foto).');
  if (file.size > AVATAR_MAX_INPUT_BYTES) throw new Error('A foto é muito grande. Escolha uma de até 15 MB.');

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('Não foi possível abrir esta imagem. Tente outra foto (JPG ou PNG).');
  }

  const scale = Math.min(1, CHAT_IMAGE_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Seu navegador não conseguiu processar a foto.');
  // Fundo branco para imagens com transparência (PNG) não ficarem pretas no JPEG
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error('Não foi possível preparar a foto.'))),
      'image/jpeg',
      CHAT_IMAGE_QUALITY,
    );
  });
  return { blob, width, height };
}
