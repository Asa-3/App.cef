const AVATAR_SIZE = 512;
const JPEG_QUALITY = 0.85;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

/** Valida, centraliza e comprime uma foto de perfil para JPEG 512×512. */
export async function compressAvatarImage(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Escolha um arquivo de imagem (foto).');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('A foto é muito grande. Escolha uma de até 15 MB.');
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, {
      imageOrientation: 'from-image',
    });
  } catch {
    throw new Error(
      'Não foi possível abrir esta imagem. Tente outra foto (JPG ou PNG).',
    );
  }

  const side = Math.min(bitmap.width, bitmap.height);
  const left = (bitmap.width - side) / 2;
  const top = (bitmap.height - side) / 2;
  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;

  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    throw new Error('Seu navegador não conseguiu processar a foto.');
  }

  context.imageSmoothingQuality = 'high';
  context.drawImage(
    bitmap,
    left,
    top,
    side,
    side,
    0,
    0,
    AVATAR_SIZE,
    AVATAR_SIZE,
  );
  bitmap.close();

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error('Não foi possível preparar a foto.')),
      'image/jpeg',
      JPEG_QUALITY,
    );
  });
}

/** Prepara a imagem quadrada usada nos avatares de pessoas e grupos. */
export const prepareAvatar = compressAvatarImage;
