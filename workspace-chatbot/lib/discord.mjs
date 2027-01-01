/** Send only to a Discord webhook. The transport is injectable for offline tests. */
export async function postDiscordMessage(url, content, transport = fetch) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || !['discord.com', 'discordapp.com'].includes(parsed.hostname)
    || parsed.port || parsed.username || parsed.password || !/^\/api\/webhooks\/\d+\/[A-Za-z0-9._-]+$/.test(parsed.pathname)
    || parsed.search || parsed.hash || content.length > 500) throw new Error('Invalid webhook request');
  const response = await transport(parsed.toString(), { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content, allowed_mentions: { parse: [] } }), signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('Webhook delivery failed');
}
