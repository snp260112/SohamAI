import { Router } from 'express';
import multer from 'multer';
import { and, desc, eq, ilike } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../src/db/index.ts';
import {
  documentChunks,
  knowledgeDocuments,
  organizationSettings,
  usageLogs,
} from '../../src/db/schema.ts';
import { requireAuth, type AuthRequest } from '../../src/middleware/auth.ts';
import { isValidIndustryId } from '../../src/shared/industries.ts';
import { attachWorkspace } from '../middleware/organizationMiddleware.ts';
import {
  chunkText,
  extractDocumentText,
  isSupportedFile,
  MAX_FILE_SIZE_BYTES,
  sanitizeFileName,
} from '../services/documentService.ts';
import { invalidateKnowledgeCache } from '../services/retrievalService.ts';

const router = Router();
const uuidSchema = z.string().uuid();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

router.get('/', requireAuth, attachWorkspace, async (req: AuthRequest, res) => {
  const orgId = req.organizationId!;
  const industryId = typeof req.query.industryId === 'string' ? req.query.industryId.trim() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  try {
    const conditions = [eq(knowledgeDocuments.organizationId, orgId)];
    if (industryId && industryId !== 'all') {
      if (!isValidIndustryId(industryId)) {
        res.status(400).json({ error: 'Invalid industry filter.' });
        return;
      }
      conditions.push(eq(knowledgeDocuments.industryId, industryId));
    }
    if (search) {
      conditions.push(ilike(knowledgeDocuments.fileName, `%${search}%`));
    }

    const docs = await db
      .select()
      .from(knowledgeDocuments)
      .where(and(...conditions))
      .orderBy(desc(knowledgeDocuments.createdAt))
      .limit(150);

    res.json({ documents: docs });
  } catch (error) {
    console.error('List documents failed:', error);
    res.status(500).json({ error: 'Failed to load knowledge base documents.' });
  }
});

router.post(
  '/upload',
  requireAuth,
  attachWorkspace,
  (req, res, next) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          res.status(413).json({ error: 'File exceeds the 10 MB upload limit.' });
          return;
        }
        res.status(400).json({ error: 'Upload failed. Please check the selected file.' });
        return;
      }
      next();
    });
  },
  async (req: AuthRequest, res) => {
    const orgId = req.organizationId!;
    const profileId = req.profileId!;
    const role = req.orgRole!;
    const file = req.file;
    const industryId = typeof req.body?.industryId === 'string' ? req.body.industryId.trim() : '';

    if (!file) {
      res.status(400).json({ error: 'Please select a document to upload (PDF, DOCX, TXT, or CSV).' });
      return;
    }

    if (!isValidIndustryId(industryId)) {
      res.status(400).json({ error: 'Please choose a valid industry workspace for this document.' });
      return;
    }

    const settingsRows = await db
      .select({ allowMemberUploads: organizationSettings.allowMemberUploads })
      .from(organizationSettings)
      .where(eq(organizationSettings.organizationId, orgId))
      .limit(1);

    if (
      role === 'member' &&
      settingsRows[0] &&
      settingsRows[0].allowMemberUploads === false
    ) {
      res.status(403).json({
        error: 'Document uploads are currently restricted to organization administrators.',
      });
      return;
    }

    const safeName = sanitizeFileName(file.originalname);
    if (!isSupportedFile(safeName, file.mimetype)) {
      res.status(400).json({
        error: 'Unsupported format. Please upload a PDF, DOCX, TXT, or CSV file.',
      });
      return;
    }

    try {
      // Insert with honest 'processing' status first
      const inserted = await db
        .insert(knowledgeDocuments)
        .values({
          organizationId: orgId,
          industryId,
          uploadedBy: profileId,
          fileName: safeName,
          mimeType: file.mimetype || 'application/octet-stream',
          fileSizeBytes: file.size,
          status: 'processing',
          chunkCount: 0,
        })
        .returning();

      const doc = inserted[0];

      try {
        const extracted = await extractDocumentText(file.buffer, safeName);
        if (!extracted || extracted.trim().length < 5) {
          const failedRows = await db
            .update(knowledgeDocuments)
            .set({
              status: 'failed',
              errorMessage: 'No readable text could be extracted from this file.',
              updatedAt: new Date(),
            })
            .where(eq(knowledgeDocuments.id, doc.id))
            .returning();

          res.status(422).json({
            error: 'No readable text could be extracted from this file (it may be scanned or empty).',
            document: failedRows[0],
          });
          return;
        }

        const chunks = chunkText(extracted);
        if (chunks.length === 0) {
          throw new Error('Document produced zero indexable chunks.');
        }

        const limitedChunks = chunks.slice(0, 250);
        await db.insert(documentChunks).values(
          limitedChunks.map((c) => ({
            documentId: doc.id,
            organizationId: orgId,
            industryId,
            chunkIndex: c.chunkIndex,
            content: c.content,
            tokenEstimate: c.tokenEstimate,
          })),
        );

        const updatedRows = await db
          .update(knowledgeDocuments)
          .set({
            status: 'indexed',
            chunkCount: limitedChunks.length,
            errorMessage: null,
            updatedAt: new Date(),
          })
          .where(eq(knowledgeDocuments.id, doc.id))
          .returning();

        await db.insert(usageLogs).values({
          organizationId: orgId,
          profileId,
          industryId,
          eventType: 'document_upload',
          promptChars: extracted.length,
          isDemo: false,
        });

        invalidateKnowledgeCache(orgId, industryId);

        res.status(201).json({ document: updatedRows[0] });
      } catch (extractionErr) {
        console.error('Document extraction failed:', extractionErr);
        const failedRows = await db
          .update(knowledgeDocuments)
          .set({
            status: 'failed',
            errorMessage: 'Document parsing failed. Please verify the file is not corrupted or encrypted.',
            updatedAt: new Date(),
          })
          .where(eq(knowledgeDocuments.id, doc.id))
          .returning();

        res.status(422).json({
          error: 'Could not extract text from this document.',
          document: failedRows[0],
        });
      }
    } catch (error) {
      console.error('Upload knowledge document failed:', error);
      res.status(500).json({ error: 'Failed to save uploaded document.' });
    }
  },
);

router.delete('/:id', requireAuth, attachWorkspace, async (req: AuthRequest, res) => {
  const idCheck = uuidSchema.safeParse(req.params.id);
  if (!idCheck.success) {
    res.status(400).json({ error: 'Invalid document ID.' });
    return;
  }

  const orgId = req.organizationId!;
  const profileId = req.profileId!;
  const isAdmin = req.orgRole === 'owner' || req.orgRole === 'admin';

  try {
    const existing = await db
      .select()
      .from(knowledgeDocuments)
      .where(
        and(
          eq(knowledgeDocuments.id, idCheck.data),
          eq(knowledgeDocuments.organizationId, orgId),
        ),
      )
      .limit(1);

    if (existing.length === 0) {
      res.status(404).json({ error: 'Document not found in your organization.' });
      return;
    }

    if (!isAdmin && existing[0].uploadedBy !== profileId) {
      res.status(403).json({ error: 'Only admins or the uploader can delete this document.' });
      return;
    }

    await db
      .delete(knowledgeDocuments)
      .where(
        and(
          eq(knowledgeDocuments.id, idCheck.data),
          eq(knowledgeDocuments.organizationId, orgId),
        ),
      );

    await db.insert(usageLogs).values({
      organizationId: orgId,
      profileId,
      industryId: existing[0].industryId,
      eventType: 'document_delete',
      isDemo: false,
    });

    invalidateKnowledgeCache(orgId, existing[0].industryId);

    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete document failed:', error);
    res.status(500).json({ error: 'Failed to delete document.' });
  }
});

export default router;
