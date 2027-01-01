import { NextRequest } from 'next/server';
import { getAuthedUser, getAuthedWorkspace, uuidSchema } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { errorResponse, ForbiddenError, NotFoundError, UnavailableError, ValidationError } from '@/lib/errors';

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthedUser();
    if (user.isDemo) throw new ForbiddenError('Document changes are disabled in demo mode.');
    const { id } = await params;
    const workspaceId = request.nextUrl.searchParams.get('workspaceId');
    if (!uuidSchema.safeParse(id).success || !workspaceId) throw new ValidationError();
    await getAuthedWorkspace(workspaceId, user.id);
    const { data, error } = await getSupabaseAdmin().from('documents').delete()
      .eq('id', id).eq('workspace_id', workspaceId).select('id').maybeSingle();
    if (error) throw new UnavailableError();
    if (!data) throw new NotFoundError();
    return Response.json({ success: true });
  } catch (error) { return errorResponse(error); }
}
