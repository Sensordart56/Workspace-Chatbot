import { z } from 'zod';
import { getAuthedUser, getAuthedWorkspace, uuidSchema } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { errorResponse, NotFoundError, ValidationError, UnavailableError } from '@/lib/errors';
type Context = { params: Promise<{ id: string }> };
const schema = z.object({ workspaceId: uuidSchema, completed: z.boolean() }).strict();

export async function PATCH(request: Request, { params }: Context) {
  try {
    const user = await getAuthedUser();
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new ValidationError();
    await getAuthedWorkspace(parsed.data.workspaceId, user.id);
    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) throw new ValidationError();
    const { data, error } = await getSupabaseAdmin().from('tasks')
      .update({ completed_at: parsed.data.completed ? new Date().toISOString() : null })
      .eq('id', id).eq('workspace_id', parsed.data.workspaceId).select('id').maybeSingle();
    if (error) throw new UnavailableError();
    if (!data) throw new NotFoundError();
    return Response.json({ ok: true });
  } catch (error) { return errorResponse(error); }
}
export async function DELETE(request: Request, { params }: Context) {
  try {
    const user = await getAuthedUser();
    const workspaceId = new URL(request.url).searchParams.get('workspaceId') ?? '';
    await getAuthedWorkspace(workspaceId, user.id);
    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) throw new ValidationError();
    const { data, error } = await getSupabaseAdmin().from('tasks').delete()
      .eq('id', id).eq('workspace_id', workspaceId).select('id').maybeSingle();
    if (error) throw new UnavailableError();
    if (!data) throw new NotFoundError();
    return Response.json({ ok: true });
  } catch (error) { return errorResponse(error); }
}
