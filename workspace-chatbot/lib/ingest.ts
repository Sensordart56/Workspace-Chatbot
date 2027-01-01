import 'server-only';
import { getSupabaseAdmin } from './supabase';
import { sha256Hex } from './hash';
import { chunkText } from './chunking';
import { embedDocument } from './embeddings';
import { ValidationError, UnavailableError } from './errors';

export const ALLOWED_EXTENSIONS = ['txt', 'md', 'pdf'];
export async function ingestDocument(input: {
  workspaceId: string; filename: string; bytes: Buffer; ext: string;
}) {
  const { workspaceId, filename, bytes, ext } = input;
  if (!ALLOWED_EXTENSIONS.includes(ext)) throw new ValidationError('Use a PDF, TXT or Markdown file.');
  if (!bytes.length || bytes.length > 5 * 1024 * 1024) throw new ValidationError('Files must be between 1 byte and 5 MB.');
  if (ext === 'pdf' && bytes.subarray(0, 5).toString() !== '%PDF-') throw new ValidationError('The file is not a valid PDF.');
  if (ext !== 'pdf' && bytes.includes(0)) throw new ValidationError('The file must contain text.');
  const admin = getSupabaseAdmin();
  const hash = sha256Hex(bytes);
  const existing = await admin.from('documents').select('*').eq('workspace_id', workspaceId).eq('content_hash', hash).maybeSingle();
  if (existing.error) throw new UnavailableError();
  if (existing.data) return { document: existing.data, duplicate: true, chunkCount: 0 };
  let text: string;
  try {
    if (ext === 'pdf') {
      const { default: parsePdf } = await import('pdf-parse');
      text = (await parsePdf(bytes)).text ?? '';
    } else text = bytes.toString('utf8');
  } catch { throw new ValidationError('This file could not be read. Try a text-based PDF or a text file.'); }
  const chunks = chunkText(text);
  if (!chunks.length) throw new ValidationError('No text was found. Scanned PDFs require OCR before upload.');
  if (chunks.length > 40) throw new ValidationError('This document exceeds the 40-chunk limit. Split it into smaller files.');
  const { data: document, error } = await admin.from('documents').insert({
    workspace_id: workspaceId, filename, content_hash: hash,
  }).select('*').single();
  if (error?.code === '23505') {
    const duplicate = await admin.from('documents').select('*').eq('workspace_id', workspaceId).eq('content_hash', hash).single();
    if (duplicate.data) return { document: duplicate.data, duplicate: true, chunkCount: 0 };
  }
  if (error || !document) throw new UnavailableError();
  try {
    const vectors = await embedDocument(chunks);
    const { error: chunkError } = await admin.from('chunks').insert(chunks.map((content, i) => ({
      workspace_id: workspaceId, document_id: document.id, chunk_index: i, content,
      embedding: JSON.stringify(vectors[i]),
    })));
    if (chunkError) throw new UnavailableError();
    return { document, duplicate: false, chunkCount: chunks.length };
  } catch (error) {
    await admin.from('documents').delete().eq('id', document.id).eq('workspace_id', workspaceId);
    throw error;
  }
}
