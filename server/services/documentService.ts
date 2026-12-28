import mammoth from 'mammoth';
import { extractText } from 'unpdf';

export const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.txt', '.csv']);
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface TextChunk {
  chunkIndex: number;
  content: string;
  tokenEstimate: number;
}

export function sanitizeFileName(rawName: string): string {
  const base = rawName.split(/[/\\]/).pop() || 'document.txt';
  return base.replace(/[^\w.\- ()]/g, '_').slice(0, 180);
}

export function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx >= 0 ? fileName.slice(idx).toLowerCase() : '';
}

export function isSupportedFile(fileName: string, mimeType: string): boolean {
  const ext = getExtension(fileName);
  if (!ALLOWED_EXTENSIONS.has(ext)) return false;

  const allowedMimes = new Set([
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'text/csv',
    'application/csv',
    'application/octet-stream',
  ]);
  return !mimeType || allowedMimes.has(mimeType);
}

export async function extractDocumentText(
  buffer: Buffer,
  fileName: string,
): Promise<string> {
  const ext = getExtension(fileName);

  if (ext === '.txt' || ext === '.csv') {
    return buffer.toString('utf-8').replace(/\0/g, '').trim();
  }

  if (ext === '.docx') {
    const result = await mammoth.extractRawText({ buffer });
    return (result.value || '').replace(/\0/g, '').trim();
  }

  if (ext === '.pdf') {
    const uint8 = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    const { text } = await extractText(uint8, { mergePages: true });
    return (Array.isArray(text) ? text.join('\n\n') : String(text || ''))
      .replace(/\0/g, '')
      .trim();
  }

  throw new Error('Unsupported document type. Upload PDF, DOCX, TXT, or CSV.');
}

export function chunkText(rawText: string, chunkSize = 900, overlap = 160): TextChunk[] {
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (!normalized) return [];

  const chunks: TextChunk[] = [];
  let cursor = 0;
  let index = 0;

  while (cursor < normalized.length) {
    let end = Math.min(cursor + chunkSize, normalized.length);
    if (end < normalized.length) {
      const breakPoint = Math.max(
        normalized.lastIndexOf('\n\n', end),
        normalized.lastIndexOf('. ', end),
        normalized.lastIndexOf(' ', end),
      );
      if (breakPoint > cursor + Math.floor(chunkSize * 0.45)) {
        end = breakPoint + 1;
      }
    }

    const slice = normalized.slice(cursor, end).trim();
    if (slice.length > 0) {
      chunks.push({
        chunkIndex: index++,
        content: slice,
        tokenEstimate: Math.ceil(slice.length / 4),
      });
    }

    if (end >= normalized.length) break;
    cursor = Math.max(end - overlap, cursor + 1);
  }

  return chunks;
}
