import {
  getAuthorizedSupabaseSession,
  getSupabasePublicConfig,
  type SupabasePublicConfig,
  type SupabaseWorkspaceSession,
} from '@/lib/supabaseWorkspaceSync';

export interface PodSharingSetting {
  pod_id: string;
  pod_name: string;
  member_id: string;
  display_name: string;
  share_duplicate_counts: boolean;
}
export interface PodMemberOption { id: string; display_name: string; pod_id: string }
export interface SharedDuplicate {
  pod_id: string;
  member_id: string;
  member_name: string;
  card_name: string;
  copies: number;
  updated_at: string;
}
export interface PodTrade {
  id: string;
  pod_id: string;
  from_member_id: string;
  to_member_id: string;
  card_name: string;
  set_code: string;
  quantity: number;
  price_usd: number;
  status: 'PROPOSED' | 'COMPLETED' | 'DECLINED';
  note: string;
  created_at: string;
  from_approved_at: string | null;
  to_approved_at: string | null;
  from_completed_at: string | null;
  to_completed_at: string | null;
}

const safeError = () => new Error('Private pod sharing is unavailable. Check that the reviewed schema is configured and sign in again.');
async function sessionFor(config = getSupabasePublicConfig()) {
  if (!config) throw safeError();
  return { config, session: await getAuthorizedSupabaseSession(config) };
}
async function request<T>(config: SupabasePublicConfig, session: SupabaseWorkspaceSession, path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`${config.url}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: config.anonKey,
      Authorization: `Bearer ${session.accessToken}`,
      'Content-Type': 'application/json',
      ...(method === 'GET' ? {} : { Prefer: 'return=representation' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: 'no-store',
  });
  if (!response.ok) throw safeError();
  if (response.status === 204) return undefined as T;
  return await response.json() as T;
}

export async function loadPodSharingSettings() {
  const { config, session } = await sessionFor();
  const rows = await request<PodSharingSetting[]>(config, session, 'rpc/get_my_pod_sharing_settings', 'POST', {});
  return { config, session, settings: Array.isArray(rows) ? rows : [] };
}

export async function listPodMembers(config: SupabasePublicConfig, session: SupabaseWorkspaceSession, podId: string) {
  const params = new URLSearchParams({ select: 'id,display_name,pod_id', pod_id: `eq.${podId}`, order: 'display_name.asc', limit: '50' });
  const rows = await request<PodMemberOption[]>(config, session, `pod_members?${params}`);
  return Array.isArray(rows) ? rows : [];
}

export async function refreshPodDuplicateShares(config: SupabasePublicConfig, session: SupabaseWorkspaceSession, podId: string) {
  await request<void>(config, session, 'rpc/refresh_my_pod_duplicate_shares', 'POST', { p_pod_id: podId });
}

export async function listPodDuplicateShares(config: SupabasePublicConfig, session: SupabaseWorkspaceSession, podId: string) {
  const params = new URLSearchParams({ select: 'pod_id,member_id,member_name,card_name,copies,updated_at', pod_id: `eq.${podId}`, order: 'member_name.asc,card_name.asc', limit: '2000' });
  const rows = await request<SharedDuplicate[]>(config, session, `pod_duplicate_shares?${params}`);
  return Array.isArray(rows) ? rows : [];
}

export async function savePodDuplicatePreference(config: SupabasePublicConfig, session: SupabaseWorkspaceSession, podId: string, enabled: boolean) {
  await request<void>(config, session, 'rpc/set_my_pod_duplicate_preference', 'POST', { p_pod_id: podId, p_enabled: enabled });
}

export async function listPodTrades(config: SupabasePublicConfig, session: SupabaseWorkspaceSession, podId: string) {
  const params = new URLSearchParams({
    select: 'id,pod_id,from_member_id,to_member_id,card_name,set_code,quantity,price_usd,status,note,created_at,from_approved_at,to_approved_at,from_completed_at,to_completed_at',
    pod_id: `eq.${podId}`, order: 'created_at.desc', limit: '100',
  });
  const rows = await request<PodTrade[]>(config, session, `trade_ledger?${params}`);
  return Array.isArray(rows) ? rows : [];
}

export async function createPodTrade(config: SupabasePublicConfig, session: SupabaseWorkspaceSession, setting: PodSharingSetting, toMemberId: string, cardName: string, setCode: string, quantity: number, priceUsd: number, note: string) {
  const rows = await request<PodTrade[]>(config, session, 'trade_ledger', 'POST', {
    pod_id: setting.pod_id,
    from_member_id: setting.member_id,
    to_member_id: toMemberId,
    card_name: cardName.trim(),
    set_code: setCode.trim().toUpperCase(),
    quantity,
    price_usd: priceUsd,
    status: 'PROPOSED',
    note: note.trim(),
  });
  if (!Array.isArray(rows) || rows.length !== 1) throw safeError();
  return rows[0];
}

export async function performPodTradeAction(config: SupabasePublicConfig, session: SupabaseWorkspaceSession, action: 'approve' | 'decline' | 'complete', tradeId: string) {
  const procedure = action === 'approve' ? 'approve_pod_trade' : action === 'decline' ? 'decline_pod_trade' : 'complete_pod_trade';
  await request<void>(config, session, `rpc/${procedure}`, 'POST', { p_trade_id: tradeId });
}
