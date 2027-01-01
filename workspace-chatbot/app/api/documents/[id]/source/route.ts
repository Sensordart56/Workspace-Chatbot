import { z } from 'zod';
import { getAuthedUser, getAuthedWorkspace, uuidSchema } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { errorResponse, NotFoundError, UnavailableError, ValidationError } from '@/lib/errors';
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthedUser();
    const url = new URL(request.url);
    const parsed = z.object({ workspaceId: uuidSchema, index: z.coerce.number().int().min(0).max(100000) })
      .safeParse({ workspaceId: url.searchParams.get('workspaceId'), index: url.searchParams.get('index') });
    if (!parsed.success || !url.searchParams.has('index')) throw new ValidationError();
    await getAuthedWorkspace(parsed.data.workspaceId, user.id);
    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) throw new ValidationError();
    const { data, error } = await getSupabaseAdmin().from('chunks').select('content, chunk_index, documents!inner(filename)')
      .eq('workspace_id', parsed.data.workspaceId).eq('document_id', id).eq('chunk_index', parsed.data.index).maybeSingle();
    if (error) throw new UnavailableError();
    if (!data) throw new NotFoundError();
    return Response.json(data);
  } catch (error) { return errorResponse(error); }
}
