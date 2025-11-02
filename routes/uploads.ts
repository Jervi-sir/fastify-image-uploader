import { FastifyInstance } from 'fastify';
import { env } from '../config/env';
import { BUCKETS, isValidBucket } from '../config/buckets';
import { saveOneFile } from '../utils/save-file';
import { pool } from '../db/pool';

export async function uploadsRoutes(app: FastifyInstance) {
  app.post<{ Params: { bucket: string } }>('/uploads/:bucket', async (req, reply) => {
    const bucket = String(req.params.bucket || '').toLowerCase();

    if (!isValidBucket(bucket)) {
      return reply.status(400).send({
        success: false,
        message: `Invalid bucket. Allowed: ${Object.keys(BUCKETS).join(', ')}`,
      });
    }

    const target = BUCKETS[bucket];
    const parts = req.files();
    const results: Array<{ id?: number; url: string }> = [];
    let fileCount = 0;

    let uploaderType: string | null = null;
    let uploaderId: number | null = null;
    let saveToDb = false; // default: don't save to DB

    try {
      for await (const part of parts) {
        // Handle normal fields
        // @ts-ignore
        if (part.type === 'field') {
          // @ts-ignore
          const value = String(part.value ?? '').trim();

          if (part.fieldname === 'uploader_type') uploaderType = value || null;
          else if (part.fieldname === 'uploader_id') {
            const n = Number(value);
            uploaderId = Number.isFinite(n) ? n : null;
          } else if (part.fieldname === 'save_in_db') {
            saveToDb = value === 'true' || value === '1';
          } else {
            await part.toBuffer(); // drain unknown fields
          }
          continue;
        }

        // Skip non-files or over limit
        if (part.type !== 'file') { await part.toBuffer(); continue; }
        if (fileCount >= env.maxFiles) { await part.toBuffer(); continue; }

        const meta = await saveOneFile(part, target.root, target.baseUrl);

        // Optionally store url in the database for tracking purposes
        if (saveToDb) {
          // const q = `
          //   INSERT INTO media
          //     (disk, bucket, object_key, url, directory, filename, extension, mimetype, size_bytes, original_name,
          //      uploader_type, uploader_id, created_at, updated_at)
          //   VALUES
          //     ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
          //      $11, $12, NOW(), NOW())
          //   RETURNING id, url
          // `;
          // const params = [
          //   env.diskName,
          //   bucket,
          //   meta.object_key,
          //   meta.url,
          //   meta.directory,
          //   meta.filename,
          //   meta.extension,
          //   meta.mimetype,
          //   meta.size_bytes,
          //   meta.original_name,
          //   uploaderType,
          //   uploaderId,
          // ];

          // const inserted = await pool.query(q, params);
          // const row = inserted.rows[0];
          // results.push({ id: row.id, url: row.url });
        } else {
          // just return the URL (no DB entry)
          results.push({ url: meta.url });
        }

        fileCount++;
      }

      if (results.length === 0) {
        return reply.status(422).send({
          success: false,
          message: 'No valid files received.',
          errors: { files: ['At least one valid image is required.'] },
        });
      }

      return reply.code(201).send({ success: true, items: results });
    } catch (err: any) {
      req.log.error({ err }, 'Upload failed');
      return reply.status(422).send({
        success: false,
        message: err?.message || 'Failed to store one of the files.',
        errors: { files: [err?.message || 'Failed to store one of the files.'] },
      });
    }
  });
}
