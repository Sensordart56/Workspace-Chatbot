import 'server-only';
import { geminiClient } from './gemini';
import { UnavailableError } from './errors';
import { consumeAiRequest } from './limits';

export const EMBEDDING_MODEL = 'gemini-embedding-001';
export const EMBEDDING_DIMENSIONS = 768;

export function l2normalize(values: number[]) {
  if (values.length !== EMBEDDING_DIMENSIONS || values.some(v => !Number.isFinite(v))) {
    throw new UnavailableError('The embedding service returned an invalid vector.');
  }
  const norm = Math.sqrt(values.reduce((sum, v) => sum + v * v, 0));
  if (!norm) throw new UnavailableError('The embedding service returned an empty vector.');
  return values.map(v => v / norm);
}
async function embed(text: string, taskType: 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY') {
  for (let attempt = 0; attempt < 3; attempt++) {
    await consumeAiRequest();
    try {
      const response = await geminiClient().models.embedContent({
        model: EMBEDDING_MODEL, contents: text,
        config: { taskType, outputDimensionality: EMBEDDING_DIMENSIONS, abortSignal: AbortSignal.timeout(25000) },
      });
      return l2normalize(response.embeddings?.[0]?.values ?? []);
    } catch (error) {
      const status = (error as { status?: number; code?: number })?.status ?? (error as { code?: number })?.code;
      console.warn('ai_request_failed', { operation: 'embedding', status: typeof status === 'number' ? status : null,
        kind: error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name) ? 'timeout' : 'provider' });
      if (status === 429 && attempt < 2) {
        await new Promise(resolve => setTimeout(resolve, 1000 * 2 ** attempt));
        continue;
      }
      throw new UnavailableError('Document embeddings are temporarily unavailable.');
    }
  }
  throw new UnavailableError();
}
export async function embedDocument(chunks: string[]) {
  const vectors: number[][] = [];
  for (const chunk of chunks) vectors.push(await embed(chunk, 'RETRIEVAL_DOCUMENT'));
  return vectors;
}
export async function embedQuery(text: string) { return embed(text, 'RETRIEVAL_QUERY'); }
