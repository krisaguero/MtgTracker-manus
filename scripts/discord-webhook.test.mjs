import { describe, expect, it, vi } from 'vitest';
import {
  BUILD_WORKFLOW_NOTE,
  WEBHOOK_CHANNELS,
  WEBHOOK_TEST_LABEL,
  buildWebhookPayload,
  classifyHttpStatus,
  deliverWebhookTests,
  redactSecrets,
  resolveTargets,
  sendDiscordWebhook,
} from './discord-webhook.mjs';

const SAMPLE_URL = 'https://discord.com/api/webhooks/123456789012345678/abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_abcd';

describe('Discord webhook payload builder', () => {
  it('builds a clearly labeled [WEBHOOK TEST] embed for each target secret', () => {
    for (const channel of Object.values(WEBHOOK_CHANNELS)) {
      const payload = buildWebhookPayload({ targetKey: channel.key, timestamp: '2027-01-01T00:00:00.000Z' });
      expect(payload.embeds).toHaveLength(1);
      const embed = payload.embeds[0];
      expect(embed.title.startsWith(WEBHOOK_TEST_LABEL)).toBe(true);
      expect(embed.title).toContain(channel.channel);
      expect(embed.fields.some((field) => field.value === channel.secretName)).toBe(true);
      expect(payload.allowed_mentions).toEqual({ parse: [] });
      expect(JSON.stringify(payload)).not.toMatch(/discord\.com\/api\/webhooks/);
    }
  });

  it('includes the GitHub → Freebuff (browser mode) → Draft PR + Vercel Preview note in the builds embed', () => {
    const payload = buildWebhookPayload({ targetKey: 'builds' });
    const embed = payload.embeds[0];
    expect(embed.description).toContain(BUILD_WORKFLOW_NOTE);
    expect(embed.fields).toContainEqual(expect.objectContaining({ name: 'Build workflow', value: BUILD_WORKFLOW_NOTE }));
    expect(buildWebhookPayload({ targetKey: 'radar' }).embeds[0].description).not.toContain(BUILD_WORKFLOW_NOTE);
  });

  it('resolves target choices safely', () => {
    expect(resolveTargets('all').map((channel) => channel.key)).toEqual(['builds', 'radar', 'updates']);
    expect(resolveTargets('radar').map((channel) => channel.secretName)).toEqual(['DISCORD_WEBHOOK_RADAR']);
    expect(() => resolveTargets('nope')).toThrow(/Unknown webhook target/);
  });
});

describe('Discord webhook redaction and status handling', () => {
  it('redacts webhook URLs and tokens from log strings', () => {
    const sample = `${SAMPLE_URL} access_token=abc`;
    const redacted = redactSecrets(sample);
    expect(redacted).not.toContain('123456789012345678');
    expect(redacted).not.toContain('abcdefghijklmnop');
    expect(redacted).not.toContain('discord.com/api/webhooks');
    expect(redacted).toContain('[REDACTED');
  });

  it('classifies 200/204 as success and gives clear 4xx/5xx reasons', () => {
    expect(classifyHttpStatus(200).ok).toBe(true);
    expect(classifyHttpStatus(204).ok).toBe(true);
    expect(classifyHttpStatus(400)).toMatchObject({ ok: false });
    expect(classifyHttpStatus(401).reason).toContain('authorization failed');
    expect(classifyHttpStatus(404).reason).toContain('webhook not found');
    expect(classifyHttpStatus(429)).toMatchObject({ ok: false, rateLimited: true });
    expect(classifyHttpStatus(503).reason).toContain('Discord server error');
  });

  it('refuses to send to a non-Discord URL without leaking it', async () => {
    const fetchImpl = vi.fn();
    const result = await sendDiscordWebhook({ url: 'https://example.com/api/webhooks/1/abc', payload: {}, fetchImpl });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.reason).not.toContain('example.com');
  });

  it('retries 429 responses after retry_after backoff and then succeeds', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce({ status: 429, headers: new Headers({ 'retry-after': '0.01' }), text: async () => '{"retry_after":0.01}' })
      .mockResolvedValueOnce({ status: 204, headers: new Headers(), text: async () => '' });
    const sleep = vi.fn().mockResolvedValue(undefined);
    const result = await sendDiscordWebhook({ url: SAMPLE_URL, payload: { ok: true }, fetchImpl, sleep });
    expect(result).toMatchObject({ ok: true, status: 204, attempts: 2 });
    expect(sleep).toHaveBeenCalledWith(10);
  });

  it('reports a 401 failure without exposing the webhook URL', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ status: 401, headers: new Headers(), text: async () => `bad ${SAMPLE_URL}` });
    const result = await sendDiscordWebhook({ url: SAMPLE_URL, payload: {}, fetchImpl });
    expect(result.ok).toBe(false);
    expect(result.reason).toContain('authorization failed');
    expect(result.reason).not.toContain('123456789012345678');
    expect(JSON.stringify(result)).not.toContain('discord.com/api/webhooks');
  });

  it('skips empty secrets with a warning instead of failing', async () => {
    const messages = [];
    const fetchImpl = vi.fn();
    const results = await deliverWebhookTests({
      target: 'all',
      env: {},
      fetchImpl,
      log: (message) => messages.push(message),
    });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(results).toHaveLength(3);
    expect(results.every((result) => result.ok && result.skipped)).toBe(true);
    expect(messages.join('\n')).toContain('SKIPPED');
    expect(messages.join('\n')).not.toContain('discord.com/api/webhooks');
  });
});
