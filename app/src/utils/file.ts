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
  let name = base.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  name = name.replace(/\s+/g, ' ').replace(/[. ]+$/g, '');
  const extension = mime === 'application/pdf' ? '.pdf' : '.jpg';
  const stem = name.replace(/\.[^.]*$/, '') || 'arquivo';
  return `${stem.slice(0, CHAT_FILE_NAME_MAX_LENGTH - extension.length)}${extension}`;
}

export function fileKindOf(
  input: PreparedFile | File | string,
): ChatFileKind {
  const mime =
    typeof input === 'string'
      ? input
      : 'mime' in input
        ? input.mime
        : input.type;
  return mime === 'application/pdf' ? 'pdf' : 'jpg';
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

/** Valida e prepara o arquivo para o bucket privado de anexos. */
export async function prepareChatFile(file: File): Promise<PreparedFile> {
  if (file.size > CHAT_FILE_MAX_BYTES) {
    throw new Error('O arquivo deve ter no máximo 15 MB.');
  }

  const mime = detectMime(file);
  if (!mime) {
    throw new Error('Formato não permitido. Envie uma imagem JPG ou um PDF.');
  }

  const name = cleanName(file.name, mime);
  return {
    blob: file,
    mime,
    name,
    size: file.size,
  };
}
