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
    const results: Array<{ id: number; url: string }> = [];
    let fileCount = 0;

    let uploaderType: string | null = null;
    let uploaderId: number | null = null;

    try {
      for await (const part of parts) {
        // @ts-ignore
        if (part.type === 'field') {
          if (part.fieldname === 'uploader_type') {
            // @ts-ignore
            uploaderType = String(part.value ?? '').trim() || null;
          } else if (part.fieldname === 'uploader_id') {
            // @ts-ignore
            const n = Number(part.value);
            uploaderId = Number.isFinite(n) ? n : null;
          } else {
            await part.toBuffer(); // drain
          }
          continue;
        }

        if (part.type !== 'file') { await part.toBuffer(); continue; }
        if (fileCount >= env.maxFiles) { await part.toBuffer(); continue; }

        const meta = await saveOneFile(part, target.root, target.baseUrl);

        const q = `
          INSERT INTO media
            (disk, bucket, object_key, url, directory, filename, extension, mimetype, size_bytes, original_name,
             uploader_type, uploader_id, created_at, updated_at)
          VALUES
            ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
             $11, $12, NOW(), NOW())
          RETURNING id, url
        `;
        const params = [
          env.diskName,
          bucket,
          meta.object_key,
          meta.url,
          meta.directory,
          meta.filename,
          meta.extension,
          meta.mimetype,
          meta.size_bytes,
          meta.original_name,
          uploaderType,
          uploaderId,
        ];

        const inserted = await pool.query(q, params);
        const row = inserted.rows[0];
        results.push({ id: row.id, url: row.url });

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
