import { z } from 'zod';
import { getAuthedUser, getAuthedWorkspace } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { errorResponse, ForbiddenError, UnavailableError, ValidationError } from '@/lib/errors';
type Context = { params: Promise<{ id: string }> };
const schema = z.object({ name: z.string().trim().min(1).max(100) }).strict();

export async function PATCH(request: Request, { params }: Context) {
  try {
    const user = await getAuthedUser(); const { id } = await params;
    await getAuthedWorkspace(id, user.id);
    if (user.isDemo) throw new ForbiddenError('Workspace changes are disabled in demo mode.');
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new ValidationError('Use a workspace name of 1–100 characters.');
    const { data, error } = await getSupabaseAdmin().from('workspaces').update({ name: parsed.data.name })
      .eq('id', id).eq('owner_id', user.id).select('id, name, owner_id, created_at').single();
    if (error) throw new UnavailableError();
    return Response.json({ workspace: data });
  } catch (error) { return errorResponse(error); }
}
export async function DELETE(_request: Request, { params }: Context) {
  try {
    const user = await getAuthedUser(); const { id } = await params;
    await getAuthedWorkspace(id, user.id);
    if (user.isDemo) throw new ForbiddenError('Workspace changes are disabled in demo mode.');
    const { error } = await getSupabaseAdmin().from('workspaces').delete().eq('id', id).eq('owner_id', user.id);
    if (error) throw new UnavailableError();
    return Response.json({ ok: true });
  } catch (error) { return errorResponse(error); }
}
