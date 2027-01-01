import { getAuthedUser } from '@/lib/auth';
import { resetDemo } from '@/lib/demo';
import { errorResponse, ForbiddenError } from '@/lib/errors';
export const maxDuration = 60;
export async function POST() {
  try {
    const user = await getAuthedUser();
    if (!user.isDemo) throw new ForbiddenError();
    await resetDemo(user.id);
    return Response.json({ ok: true });
  } catch (error) { return errorResponse(error); }
}
