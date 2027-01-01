import { getAuthedUser, getAuthedWorkspace, uuidSchema } from '@/lib/auth';
import { errorResponse, ForbiddenError, ValidationError } from '@/lib/errors';
import { ingestDocument, ALLOWED_EXTENSIONS } from '@/lib/ingest';
import { consumeAccountUsage } from '@/lib/limits';
export const runtime = 'nodejs';
export const maxDuration = 120;
export async function POST(request: Request) {
  try {
    const user = await getAuthedUser();
    if (user.isDemo) throw new ForbiddenError('Uploads are disabled in demo mode.');
    const form = await request.formData().catch(() => null);
    const workspaceId = form?.get('workspaceId');
    if (!uuidSchema.safeParse(workspaceId).success || typeof workspaceId !== 'string') throw new ValidationError('Invalid workspace.');
    await getAuthedWorkspace(workspaceId, user.id);
    const file = form?.get('file');
    if (!(file instanceof File) || file.size < 1 || file.size > 5 * 1024 * 1024) throw new ValidationError('Choose a file under 5 MB.');
    const filename = file.name.replace(/[\u0000-\u001f/\\]/g, '_').slice(0, 180);
    const ext = filename.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) throw new ValidationError('Choose a PDF, TXT or Markdown file.');
    await consumeAccountUsage(user.id, 'upload');
    const result = await ingestDocument({ workspaceId, filename, bytes: Buffer.from(await file.arrayBuffer()), ext });
    return Response.json(result, { status: result.duplicate ? 200 : 201 });
  } catch (error) { return errorResponse(error); }
}
