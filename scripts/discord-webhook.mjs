import { pathToFileURL } from 'node:url';

export const WEBHOOK_CHANNELS = {
  builds: {
    key: 'builds',
    secretName: 'DISCORD_WEBHOOK_BUILDS',
    channel: '#mtg-deploys',
    accent: 0x2ea6a6,
  },
  radar: {
    key: 'radar',
    secretName: 'DISCORD_WEBHOOK_RADAR',
    channel: '#mtg-radar',
    accent: 0xeab537,
  },
  updates: {
    key: 'updates',
    secretName: 'DISCORD_WEBHOOK_UPDATES',
    channel: '#decktune-updates',
    accent: 0xe26a45,
  },
};

export const WEBHOOK_TEST_LABEL = '[WEBHOOK TEST]';
export const BUILD_WORKFLOW_NOTE = 'GitHub → Freebuff (browser mode) → Draft PR + Vercel Preview';

export function resolveTargets(target = 'all') {
  const key = String(target || 'all').trim().toLowerCase();
  if (key === 'all') return Object.values(WEBHOOK_CHANNELS);
  if (Object.prototype.hasOwnProperty.call(WEBHOOK_CHANNELS, key)) return [WEBHOOK_CHANNELS[key]];
  throw new Error(`Unknown webhook target "${target}". Use one of: all, builds, radar, updates.`);
}

export function isDiscordWebhookUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const url = new URL(value.trim());
    const allowedHost = ['discord.com', 'discordapp.com', 'ptb.discord.com', 'canary.discord.com'].includes(url.hostname);
    return /^https?:$/.test(url.protocol) && allowedHost && /^\/api\/webhooks\/\d+\/[\w-]+/.test(url.pathname);
  } catch {
    return false;
  }
}

/** Remove anything that looks like a Discord webhook URL or token before logging. */
export function redactSecrets(value) {
  return String(value ?? '')
    .replace(/https?:\/\/[^\s"'<>]*(?:discord(?:app)?\.com)[^\s"'<>]*/gi, '[REDACTED_WEBHOOK_URL]')
    .replace(/api\/webhooks\/\d+\/[\w-]+/gi, 'api/webhooks/[REDACTED]')
    .replace(/\b\d{15,25}\/[\w-]{50,}\b/g, '[REDACTED_WEBHOOK_TOKEN]');
}

export function classifyHttpStatus(status) {
  if (status === 200 || status === 204) return { ok: true, reason: 'success' };
  if (status === 429) return { ok: false, rateLimited: true, reason: 'rate limited (429)' };
  if (status === 400) return { ok: false, reason: 'bad request (400): payload rejected' };
  if (status === 401 || status === 403) return { ok: false, reason: `authorization failed (${status}): check the repository secret` };
  if (status === 404) return { ok: false, reason: 'webhook not found (404): check the repository secret' };
  if (status >= 500) return { ok: false, reason: `Discord server error (${status})` };
  return { ok: false, reason: `unexpected HTTP status (${status})` };
}

export function buildWebhookPayload({ targetKey, runUrl, timestamp = new Date().toISOString(), branch } = {}) {
  const channel = WEBHOOK_CHANNELS[targetKey];
  if (!channel) throw new Error(`Unknown webhook target "${targetKey}"`);
  const fields = [
    { name: 'Target channel', value: channel.channel, inline: true },
    { name: 'Secret name', value: channel.secretName, inline: true },
    { name: 'Source', value: 'GitHub Actions manual workflow_dispatch test', inline: false },
  ];
  if (branch) fields.push({ name: 'Ref', value: String(branch).slice(0, 200), inline: true });
  if (targetKey === 'builds') {
    fields.push({ name: 'Build workflow', value: BUILD_WORKFLOW_NOTE, inline: false });
  }
  const description =
    targetKey === 'builds'
      ? `This is a safe manual test message for ${channel.channel}. It confirms the Discord webhook secret is reachable. Our build flow is ${BUILD_WORKFLOW_NOTE}. No secret value is shown.`
      : `This is a safe manual test message for ${channel.channel}. It confirms the Discord webhook secret is reachable. No secret value is shown.`;
  return {
    username: 'DeckTune Webhook Test',
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: `${WEBHOOK_TEST_LABEL} ${channel.channel}`,
        description,
        color: channel.accent,
        fields,
        footer: { text: 'DeckTune · safe manual webhook test (no secret values)' },
        timestamp,
        ...(runUrl ? { url: runUrl } : {}),
      },
    ],
  };
}

function parseRetryAfterMs(response, bodyText) {
  const header = response?.headers?.get?.('retry-after');
  const headerSeconds = header ? Number(header) : NaN;
  if (Number.isFinite(headerSeconds) && headerSeconds >= 0) return Math.min(headerSeconds * 1000, 60_000);
  try {
    const parsed = JSON.parse(bodyText || '{}');
    const seconds = Number(parsed?.retry_after);
    if (Number.isFinite(seconds) && seconds >= 0) return Math.min(seconds * 1000, 60_000);
  } catch {
    // ignore malformed body
  }
  return 1_000;
}

export async function sendDiscordWebhook({
  url,
  payload,
  fetchImpl = globalThis.fetch,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  maxRateLimitRetries = 2,
} = {}) {
  if (!isDiscordWebhookUrl(url)) {
    return { ok: false, status: 0, reason: 'webhook secret is not a valid Discord webhook URL', attempts: 0 };
  }
  let attempts = 0;
  for (let retry = 0; retry <= maxRateLimitRetries; retry += 1) {
    attempts += 1;
    let response;
    let bodyText = '';
    try {
      response = await fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      bodyText = await response.text().catch(() => '');
    } catch (error) {
      return { ok: false, status: 0, reason: `network error: ${redactSecrets(error?.message ?? 'request failed').slice(0, 160)}`, attempts };
    }
    const status = Number(response?.status ?? 0);
    const classified = classifyHttpStatus(status);
    if (classified.ok) return { ok: true, status, reason: 'success', attempts };
    if (classified.rateLimited && retry < maxRateLimitRetries) {
      const waitMs = parseRetryAfterMs(response, bodyText);
      await sleep(waitMs);
      continue;
    }
    const detail = bodyText ? ` · ${redactSecrets(bodyText).replace(/\s+/g, ' ').slice(0, 160)}` : '';
    return { ok: false, status, reason: `${classified.reason}${detail}`, attempts };
  }
  return { ok: false, status: 429, reason: 'rate limited (429): retries exhausted', attempts };
}

export async function deliverWebhookTests({
  target = 'all',
  env = process.env,
  fetchImpl,
  sleep,
  runUrl,
  branch,
  now,
  log = console.log,
} = {}) {
  const channels = resolveTargets(target);
  const results = [];
  for (const channel of channels) {
    const raw = String(env[channel.secretName] ?? '').trim();
    if (!raw) {
      const result = { target: channel.key, channel: channel.channel, secretName: channel.secretName, ok: true, skipped: true, reason: 'secret is empty; skipped' };
      results.push(result);
      log(`[${channel.key}] ${channel.channel}: SKIPPED (${channel.secretName} is empty)`);
      continue;
    }
    const payload = buildWebhookPayload({ targetKey: channel.key, runUrl, branch, timestamp: new Date(now ?? Date.now()).toISOString() });
    const outcome = await sendDiscordWebhook({ url: raw, payload, fetchImpl, sleep });
    const result = {
      target: channel.key,
      channel: channel.channel,
      secretName: channel.secretName,
      ok: outcome.ok,
      status: outcome.status,
      reason: redactSecrets(outcome.reason),
      attempts: outcome.attempts,
    };
    results.push(result);
    if (result.ok) log(`[${channel.key}] ${channel.channel}: OK (HTTP ${result.status})`);
    else log(`[${channel.key}] ${channel.channel}: FAILED (${result.reason})`);
  }
  return results;
}

async function main() {
  const target = process.env.WEBHOOK_TARGET || process.argv[2] || 'all';
  const results = await deliverWebhookTests({
    target,
    env: process.env,
    runUrl: process.env.RUN_URL,
    branch: process.env.GITHUB_REF_NAME,
  });
  if (results.some((result) => !result.ok)) process.exitCode = 1;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch((error) => {
    console.error(`Webhook test failed: ${redactSecrets(error?.message ?? error)}`);
    process.exitCode = 1;
  });
}
