import { z } from 'zod';
import { getAuthedUser, getAuthedWorkspace, uuidSchema } from '@/lib/auth';
import { sendConfirmedSummary } from '@/lib/tools';
import { errorResponse, ValidationError } from '@/lib/errors';
const schema = z.object({ workspaceId: uuidSchema, summary: z.string().trim().min(1).max(500), confirm: z.literal(true) }).strict();
export async function POST(request: Request) {
  try {
    const user = await getAuthedUser();
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new ValidationError();
    const ws = await getAuthedWorkspace(parsed.data.workspaceId, user.id);
    const prefix = '[' + ws.name + '] ';
    const summary = parsed.data.summary.startsWith(prefix) ? parsed.data.summary.slice(prefix.length) : parsed.data.summary;
    const result = await sendConfirmedSummary({ workspaceId: ws.id, workspaceName: ws.name, userId: user.id,
      demoSessionId: user.demoSessionId }, summary);
    return Response.json(result);
  } catch (error) { return errorResponse(error); }
}
