import { timingSafeEqual } from 'node:crypto';
import { cleanupExpiredDemos } from '@/lib/demo';
import { errorResponse, UnauthorizedError } from '@/lib/errors';
export const maxDuration = 120;
export async function GET(request: Request) {
  try {
    const secret = process.env.CRON_SECRET;
    const supplied = request.headers.get('authorization') ?? '';
    const expected = secret ? 'Bearer ' + secret : '';
    if (!expected || Buffer.byteLength(supplied) !== Buffer.byteLength(expected)
      || !timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))) throw new UnauthorizedError();
    return Response.json({ removed: await cleanupExpiredDemos() });
  } catch (error) { return errorResponse(error); }
}
