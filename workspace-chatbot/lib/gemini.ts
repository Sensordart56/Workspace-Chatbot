import 'server-only';
import { GoogleGenAI, ThinkingLevel, type Content, type FunctionDeclaration } from '@google/genai';
import { UnavailableError } from './errors';
import { consumeAiRequest } from './limits';

export const CHAT_MODEL = process.env.GEMINI_CHAT_MODEL || 'gemini-3.5-flash-lite';
let client: GoogleGenAI | undefined;
export function geminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new UnavailableError('AI is not configured. The guided walkthrough is still available.');
  return client ??= new GoogleGenAI({ apiKey });
}

export async function generate(options: {
  systemInstruction: string; contents: Content[]; tools?: FunctionDeclaration[]; deadline?: number;
}) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const remaining = Math.min(55000, (options.deadline ?? Date.now() + 55000) - Date.now());
    if (remaining <= 0) throw new UnavailableError('The AI request timed out. Please try again.');
    await consumeAiRequest();
    try {
      return await geminiClient().models.generateContent({
        model: CHAT_MODEL, contents: options.contents,
        config: {
          systemInstruction: options.systemInstruction,
          abortSignal: AbortSignal.timeout(remaining),
          maxOutputTokens: 2048,
          ...(['gemini-3.6-flash', 'gemini-3.5-flash-lite'].includes(CHAT_MODEL) ? { thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL } } : {}),
          ...(options.tools?.length ? { tools: [{ functionDeclarations: options.tools }] } : {}),
        },
      });
    } catch (error) {
      const rawStatus = (error as { status?: number; code?: number })?.status ?? (error as { code?: number })?.code;
      const status = typeof rawStatus === 'number' && rawStatus >= 400 && rawStatus <= 599 ? rawStatus : undefined;
      const kind = error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name) ? 'timeout' : 'provider';
      console.warn('ai_request_failed', { operation: 'generate', status: typeof status === 'number' ? status : null, kind });
      if (status === 429 && attempt === 0) {
        await new Promise(resolve => setTimeout(resolve, 1200));
        continue;
      }
      const message = status === 429 ? 'The AI quota has been reached. Try again later or view the guided walkthrough.'
        : status === 404 ? 'The configured AI model is unavailable. View the guided walkthrough or try again later.'
        : status === 401 || status === 403 ? 'The AI service could not authenticate. View the guided walkthrough or try again later.'
        : kind === 'timeout' ? 'The AI service timed out. Please try again.'
        : 'The AI service is temporarily unavailable. Please try again later.';
      throw new UnavailableError(message);
    }
  }
  throw new UnavailableError();
}
