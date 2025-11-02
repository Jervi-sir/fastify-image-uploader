import { MultipartFile } from '@fastify/multipart';
import { pipeline } from 'node:stream/promises';
import { createWriteStream, mkdirSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { randomUUID } from 'node:crypto';
import { ALLOWED_MIMES, MIME_TO_EXT, SavedMeta } from './types';
import { env } from '../config/env';

function dateFolder() {
  const d = new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}/${m}/${day}`;
}

export async function saveOneFile(
  part: MultipartFile,
  targetRoot?: string,
  targetBaseUrl?: string
): Promise<SavedMeta> {
  if (part.fieldname !== 'files' && part.fieldname !== 'files[]') {
    throw new Error('Invalid field name; expected files[]');
  }
  if (!ALLOWED_MIMES.has(part.mimetype)) {
    throw new Error(`Unsupported mimetype: ${part.mimetype}`);
  }

  // ✅ Always use your absolute root folder
  const MEDIA_ROOT = '/home/jervi/jervi/octa_media';

  const dirRel = dateFolder();
  const absDir =  join(MEDIA_ROOT, targetRoot ?? '', dirRel);
  if (!existsSync(absDir)) mkdirSync(absDir, { recursive: true });

  const originalExt = (() => {
    const raw = (part.filename || '').toLowerCase();
    const ext = extname(raw).replace('.', '');
    if (ext && Object.values(MIME_TO_EXT).includes(ext)) return ext;
    return '';
  })();

  const safeExt = originalExt || MIME_TO_EXT[part.mimetype] || 'jpg';
  const safeName = `${randomUUID()}.${safeExt}`;
  const absPath = join(absDir, safeName);

  let written = 0;
  const out = createWriteStream(absPath, { flags: 'wx' });
  part.file.on('data', (chunk) => {
    written += chunk.length;
    if (written > env.maxFileSize) {
      try { out.destroy(); } catch {}
      part.file.destroy(new Error('File too large'));
    }
  });

  await pipeline(part.file, out);

  const publicUrl = `${targetBaseUrl}/${dirRel}/${safeName}`;
  console.log('publicUrl: ', publicUrl)
  return {
    url: publicUrl,
    directory: dirRel,
    filename: safeName,
    extension: safeExt,
    mimetype: part.mimetype,
    size_bytes: written,
    original_name: part.filename ?? null,
    object_key: `${dirRel}/${safeName}`,
  };
}
