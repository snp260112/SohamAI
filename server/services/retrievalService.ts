import { and, eq } from 'drizzle-orm';
import { db } from '../../src/db/index.ts';
import {
  documentChunks,
  knowledgeDocuments,
  type MessageSourceRef,
} from '../../src/db/schema.ts';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'your', 'about', 'what',
  'when', 'where', 'which', 'how', 'can', 'will', 'would', 'should', 'could',
  'have', 'has', 'had', 'are', 'was', 'were', 'been', 'into', 'our', 'you',
  'they', 'their', 'not', 'but', 'all', 'any', 'more', 'some', 'such', 'than',
  'then', 'them', 'also', 'just', 'help', 'tell', 'give', 'please', 'need',
  'does', 'did', 'why', 'who', 'yes', 'too', 'very', 'here', 'there', 'only',
]);

interface CachedChunk {
  documentId: string;
  fileName: string;
  lowerFile: string;
  chunkIndex: number;
  content: string;
  lowerContent: string;
  termFreq: Map<string, number>;
  length: number;
}

interface CacheEntry {
  expiresAt: number;
  chunks: CachedChunk[];
  docFreq: Map<string, number>;
  avgDocLen: number;
}

const CACHE_TTL_MS = 60_000;
const MAX_CACHE_KEYS = 200;
const MAX_TOTAL_EXCERPT_CHARS = 2400;
const MIN_RELEVANCE_SCORE = 1.1;

const knowledgeCache = new Map<string, CacheEntry>();

function cacheKey(organizationId: string, industryId: string): string {
  return `${organizationId}:${industryId}`;
}

export function invalidateKnowledgeCache(organizationId: string, industryId?: string): void {
  if (industryId) {
    knowledgeCache.delete(cacheKey(organizationId, industryId));
    return;
  }
  const prefix = `${organizationId}:`;
  for (const key of knowledgeCache.keys()) {
    if (key.startsWith(prefix)) {
      knowledgeCache.delete(key);
    }
  }
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));
}

function buildCacheEntry(
  rows: Array<{
    documentId: string;
    chunkIndex: number;
    content: string;
    fileName: string;
  }>,
): CacheEntry {
  const docFreq = new Map<string, number>();
  let totalLen = 0;

  const chunks: CachedChunk[] = rows.map((row) => {
    const tokens = tokenize(row.content);
    const termFreq = new Map<string, number>();
    for (const token of tokens) {
      termFreq.set(token, (termFreq.get(token) || 0) + 1);
    }
    for (const uniqueToken of termFreq.keys()) {
      docFreq.set(uniqueToken, (docFreq.get(uniqueToken) || 0) + 1);
    }
    totalLen += tokens.length || 1;

    return {
      documentId: row.documentId,
      fileName: row.fileName,
      lowerFile: row.fileName.toLowerCase(),
      chunkIndex: row.chunkIndex,
      content: row.content,
      lowerContent: row.content.toLowerCase(),
      termFreq,
      length: tokens.length || 1,
    };
  });

  return {
    expiresAt: Date.now() + CACHE_TTL_MS,
    chunks,
    docFreq,
    avgDocLen: chunks.length > 0 ? totalLen / chunks.length : 1,
  };
}

async function getIndexedChunks(
  organizationId: string,
  industryId: string,
): Promise<CacheEntry> {
  const key = cacheKey(organizationId, industryId);
  const cached = knowledgeCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached;
  }

  const rows = await db
    .select({
      documentId: documentChunks.documentId,
      chunkIndex: documentChunks.chunkIndex,
      content: documentChunks.content,
      fileName: knowledgeDocuments.fileName,
    })
    .from(documentChunks)
    .innerJoin(
      knowledgeDocuments,
      eq(documentChunks.documentId, knowledgeDocuments.id),
    )
    .where(
      and(
        eq(documentChunks.organizationId, organizationId),
        eq(documentChunks.industryId, industryId),
        eq(knowledgeDocuments.organizationId, organizationId),
        eq(knowledgeDocuments.status, 'indexed'),
      ),
    )
    .limit(350);

  const entry = buildCacheEntry(rows);

  if (knowledgeCache.size >= MAX_CACHE_KEYS) {
    const oldestKey = knowledgeCache.keys().next().value;
    if (oldestKey) knowledgeCache.delete(oldestKey);
  }
  knowledgeCache.set(key, entry);
  return entry;
}

export async function retrieveOrgKnowledge(params: {
  organizationId: string;
  industryId: string;
  query: string;
  limit?: number;
}): Promise<MessageSourceRef[]> {
  const { organizationId, industryId, query, limit = 4 } = params;
  const queryTokens = Array.from(new Set(tokenize(query)));
  if (queryTokens.length === 0) return [];

  try {
    const index = await getIndexedChunks(organizationId, industryId);
    const totalDocs = index.chunks.length;
    if (totalDocs === 0) return [];

    const phrase = query.trim().toLowerCase();
    const k1 = 1.4;
    const b = 0.72;

    const scored = index.chunks
      .map((chunk) => {
        let score = 0;

        for (const token of queryTokens) {
          const tf = chunk.termFreq.get(token) || 0;
          if (tf > 0) {
            const df = index.docFreq.get(token) || 1;
            const idf = Math.log(1 + (totalDocs - df + 0.5) / (df + 0.5));
            const tfNorm =
              (tf * (k1 + 1)) /
              (tf + k1 * (1 - b + (b * chunk.length) / index.avgDocLen));
            score += idf * tfNorm;
          } else if (token.length >= 4 && chunk.lowerContent.includes(token)) {
            score += 0.35;
          }

          if (chunk.lowerFile.includes(token)) {
            score += 1.25;
          }
        }

        if (phrase.length >= 6 && chunk.lowerContent.includes(phrase)) {
          score += 3.5;
        }

        return { chunk, score };
      })
      .filter((entry) => entry.score >= MIN_RELEVANCE_SCORE)
      .sort((a, b) => b.score - a.score);

    const results: MessageSourceRef[] = [];
    let usedChars = 0;

    for (const { chunk } of scored) {
      if (results.length >= limit) break;
      const maxExcerpt = Math.min(540, MAX_TOTAL_EXCERPT_CHARS - usedChars);
      if (maxExcerpt < 120) break;

      const excerpt =
        chunk.content.length > maxExcerpt
          ? `${chunk.content.slice(0, maxExcerpt).trim()}...`
          : chunk.content;

      results.push({
        documentId: chunk.documentId,
        fileName: chunk.fileName,
        chunkIndex: chunk.chunkIndex,
        excerpt,
      });
      usedChars += excerpt.length;
    }

    return results;
  } catch (error) {
    console.error('Knowledge retrieval failed:', error);
    return [];
  }
}
