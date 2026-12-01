export const CHAT_PDF_MAX_BYTES = 50 * 1024 * 1024; // teto global do Supabase Free
export const CHAT_JPEG_MAX_BYTES = 20 * 1024 * 1024;
export const CHAT_FILE_MAX_BYTES = CHAT_PDF_MAX_BYTES; // maior limite; a validação abaixo é por tipo
export const CHAT_FILE_NAME_MAX_LENGTH = 120;

/**
 * Seletores separados: com foto e PDF juntos, o Android abre direto a galeria e o PDF some.
 * Só PDF abre os arquivos do celular; só JPG abre a galeria/câmera.
 */
export const CHAT_PDF_ACCEPT = 'application/pdf,.pdf';
export const CHAT_JPG_ACCEPT = 'image/jpeg,.jpg,.jpeg';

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
  if (type === 'image/jpeg' || type === 'image/jpg' || type === 'image/pjpeg') return 'image/jpeg';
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
  let name = base.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim();
  const ext = mime === 'application/pdf' ? 'pdf' : 'jpg';
  if (!name || name.startsWith('.')) name = `arquivo.${ext}`;
  if (name.length > CHAT_FILE_NAME_MAX_LENGTH) {
    const currentExt = extensionOf(name);
    const suffix = currentExt && currentExt.length <= 5 ? `.${currentExt}` : '';
    name = `${name.slice(0, CHAT_FILE_NAME_MAX_LENGTH - suffix.length - 1).trimEnd()}…${suffix}`;
  }
  return name;
}

/** Confere tipo e limite por formato: PDF 50 MiB (teto atual do Storage Free) e JPEG 20 MiB. */
export function prepareChatFile(file: File): PreparedFile {
  const mime = detectMime(file);
  if (!mime) throw new Error('Só é possível enviar arquivos JPG ou PDF.');
  if (file.size === 0) throw new Error('Este arquivo está vazio. Escolha outro.');
  const maxBytes = mime === 'application/pdf' ? CHAT_PDF_MAX_BYTES : CHAT_JPEG_MAX_BYTES;
  if (file.size > maxBytes) {
    throw new Error(mime === 'application/pdf'
      ? 'O PDF deve ter até 50 MiB no armazenamento atual.'
      : 'A imagem JPEG deve ter até 20 MiB.');
  }
  return { blob: file, mime, name: cleanName(file.name, mime), size: file.size };
}

export function fileKindOf(mime: string | null, name: string | null): ChatFileKind {
  if (mime === 'application/pdf') return 'pdf';
  if (mime === 'image/jpeg') return 'jpg';
  return name && extensionOf(name) === 'pdf' ? 'pdf' : 'jpg';
}

/** 532 B, 48 KB, 1,2 MB */
export function formatFileSize(bytes: number | null): string {
  if (bytes == null || bytes < 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}
