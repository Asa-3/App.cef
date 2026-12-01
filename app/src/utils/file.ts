export const CHAT_FILE_MAX_BYTES = 15 * 1024 * 1024; // mesmo limite do espaço chat-media no Supabase
export const CHAT_FILE_NAME_MAX_LENGTH = 120;

/** Tipos aceitos pelo seletor de arquivo (o celular mostra só JPG e PDF). */
export const CHAT_FILE_ACCEPT = 'image/jpeg,application/pdf,.jpg,.jpeg,.pdf';

export type ChatFileKind = 'pdf' | 'jpg';

export type PreparedFile = {
  blob: Blob;
  mime: 'image/jpeg' | 'application/pdf';
  name: string;
  size: number;
};

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : '';
}

/** Descobre se é JPG ou PDF pelo tipo informado pelo celular; se vier vazio, usa a extensão. */
function detectMime(file: File): PreparedFile['mime'] | null {
  const type = file.type.toLowerCase();
  if (type === 'application/pdf') return 'application/pdf';
  if (
    type === 'image/jpeg' ||
    type === 'image/jpg' ||
    type === 'image/pjpeg'
  ) {
    return 'image/jpeg';
  }
  if (type && type !== 'application/octet-stream') return null;

  const ext = extensionOf(file.name);
  if (ext === 'pdf') return 'application/pdf';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  return null;
}

/** Limpa o nome (sem pastas nem caracteres invisíveis) e encurta mantendo a extensão. */
function cleanName(raw: string, mime: PreparedFile['mime']): string {
  const base = raw.split(/[\\/]/).pop() ?? '';
  // eslint-disable-next-line no-control-regex
  let name = base
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const extension = mime === 'application/pdf' ? 'pdf' : 'jpg';

  if (!name || name.startsWith('.')) name = `arquivo.${extension}`;
  if (name.length > CHAT_FILE_NAME_MAX_LENGTH) {
    const ext = extensionOf(name);
    const suffix = ext && ext.length <= 5 ? `.${ext}` : '';
    name = `${name.slice(0, CHAT_FILE_NAME_MAX_LENGTH - suffix.length - 1).trimEnd()}…${suffix}`;
  }
  return name;
}

/** Valida e prepara um arquivo JPG ou PDF para envio. */
export function prepareChatFile(file: File): PreparedFile {
  const mime = detectMime(file);
  if (!mime) {
    throw new Error('Só é possível enviar arquivos JPG ou PDF.');
  }
  if (file.size === 0) {
    throw new Error('Este arquivo está vazio. Escolha outro.');
  }
  if (file.size > CHAT_FILE_MAX_BYTES) {
    throw new Error('O arquivo é muito grande. O limite é 15 MB.');
  }
  return {
    blob: file,
    mime,
    name: cleanName(file.name, mime),
    size: file.size,
  };
}

export function fileKindOf(
  mimeOrFile: string | PreparedFile | File,
  name?: string,
): ChatFileKind {
  const mime =
    typeof mimeOrFile === 'string'
      ? mimeOrFile
      : 'mime' in mimeOrFile
        ? mimeOrFile.mime
        : mimeOrFile.type;
  const fileName =
    typeof mimeOrFile === 'string'
      ? name
      : mimeOrFile.name;
  return mime === 'application/pdf'
    ? 'pdf'
    : mime === 'image/jpeg'
      ? 'jpg'
      : fileName && extensionOf(fileName) === 'pdf'
        ? 'pdf'
        : 'jpg';
}

export function formatFileSize(size: number | null | undefined): string {
  if (size == null || size < 0) return '';
  if (size < 1024) return `${size} B`;
  if (size < 1048576) return `${Math.round(size / 1024)} KB`;
  return `${(size / 1048576).toFixed(1).replace('.', ',')} MB`;
}
