import { z } from 'zod';
import { getAuthedUser, provisionDefaultWorkspace } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { errorResponse, ForbiddenError, UnavailableError, ValidationError } from '@/lib/errors';
const schema = z.object({ name: z.string().trim().min(1).max(100) }).strict();

export async function GET() {
  try {
    const user = await getAuthedUser();
    await provisionDefaultWorkspace(user);
    const { data, error } = await getSupabaseAdmin().from('workspaces').select('id, name, owner_id, created_at')
      .eq('owner_id', user.id).order('created_at', { ascending: true });
    if (error) throw new UnavailableError();
    return Response.json({ workspaces: data ?? [], isDemo: user.isDemo });
  } catch (error) { return errorResponse(error); }
}
export async function POST(request: Request) {
  try {
    const user = await getAuthedUser();
    if (user.isDemo) throw new ForbiddenError('Workspace creation is disabled in demo mode.');
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new ValidationError('Use a workspace name of 1–100 characters.');
    const { data, error } = await getSupabaseAdmin().from('workspaces')
      .insert({ name: parsed.data.name, owner_id: user.id }).select('id, name, owner_id, created_at').single();
    if (error) throw new UnavailableError();
    return Response.json({ workspace: data }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}
