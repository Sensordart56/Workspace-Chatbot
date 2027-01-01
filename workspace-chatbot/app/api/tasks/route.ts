import { getAuthedUser, getAuthedWorkspace } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { errorResponse, UnavailableError } from '@/lib/errors';
export async function GET(request: Request) {
  try {
    const user = await getAuthedUser();
    const workspaceId = new URL(request.url).searchParams.get('workspaceId') ?? '';
    await getAuthedWorkspace(workspaceId, user.id);
    const { data, error } = await getSupabaseAdmin().from('tasks').select('id, workspace_id, title, created_at, completed_at')
      .eq('workspace_id', workspaceId).order('created_at', { ascending: false });
    if (error) throw new UnavailableError();
    return Response.json({ tasks: data ?? [] });
  } catch (error) { return errorResponse(error); }
}
