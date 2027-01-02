export type BadgeId =
  | 'two-faced-card'
  | 'deal-7-run'
  | 'share-decklist'
  | 'play-notes'
  | 'friend-share-link'
  | 'submit-brew'
  | 'playtested-built-bonus'
  | 'approved-collab'
  | 'crate-digger'
  | 'card-sleeve-check'
  | 'mulligan-maniac'
  | 'roadie-tested'
  | 'proxy-shop-regular'
  | 'trade-pod-broker'
  | 'radar-watcher'
  | 'screen-saver'
  | 'cranked-to-11'
  | 'soundcheck'
  | 'bug-squasher'
  | 'zine-editor'
  | 'road-crew'
  | 'all-access-pass';

export type AchievementBadge = {
  id: BadgeId;
  title: string;
  points: number;
  description: string;
  iconObsidian?: string;
  iconZine?: string;
};

export const FEEDBACK_BADGE_IDS: BadgeId[] = [
  'bug-squasher',
  'zine-editor',
  'road-crew',
  'soundcheck',
  'approved-collab',
];

export const ACHIEVEMENT_BADGES: AchievementBadge[] = [
  { id: 'two-faced-card', title: 'Two-Faced Card', points: 10, description: 'Try both the Obsidian and Zine themes.' },
  { id: 'deal-7-run', title: 'Deal 7', points: 10, description: 'Run a 7-card opening hand for a deck once per day.' },
  { id: 'share-decklist', title: 'Share Decklist', points: 15, description: 'Share a public decklist link.' },
  { id: 'play-notes', title: 'Play Notes', points: 15, description: 'Save private playtest notes for a deck.' },
  { id: 'friend-share-link', title: 'Friend Share Link', points: 25, description: 'Share a DeckTune link with your local ref code.' },
  { id: 'submit-brew', title: 'Submit Brew', points: 40, description: 'Send a build or brew for review.' },
  { id: 'playtested-built-bonus', title: 'Playtested / Built Bonus', points: 20, description: 'Submit a brew marked playtested or built in paper.' },
  { id: 'approved-collab', title: 'Approved Collab', points: 50, description: 'Get a collaboration pitch approved.' },
  { id: 'crate-digger', title: 'Crate Digger', points: 15, description: 'Open the deck archive and dig through public lists.', iconObsidian: '/badges/obsidian/crate-digger.png', iconZine: '/badges/zine/crate-digger.png' },
  { id: 'card-sleeve-check', title: 'Card Sleeve Check', points: 10, description: 'Check card condition or sleeve notes.' },
  { id: 'mulligan-maniac', title: 'Mulligan Maniac', points: 15, description: 'Take a mulligan in a Deal 7 test.', iconObsidian: '/badges/obsidian/mulligan-maniac.png', iconZine: '/badges/zine/mulligan-maniac.png' },
  { id: 'roadie-tested', title: 'Roadie Tested', points: 20, description: 'Launch a playtest tool from the workbench (one award per tool).' },
  { id: 'proxy-shop-regular', title: 'Proxy Shop Regular', points: 15, description: 'Use a proxy printing tool once per day.' },
  { id: 'trade-pod-broker', title: 'Trade Pod Broker', points: 25, description: 'Complete a pod trade action once per day.', iconObsidian: '/badges/obsidian/trade-pod-broker.png', iconZine: '/badges/zine/trade-pod-broker.png' },
  { id: 'radar-watcher', title: 'Radar Watcher', points: 15, description: 'Visit the release or spoiler radar once per day.' },
  { id: 'screen-saver', title: 'Screen Saver', points: 10, description: 'Download a DeckTune phone wallpaper.' },
  { id: 'cranked-to-11', title: 'Cranked to 11', points: 25, description: 'Secret: see both theme easter eggs and visit /404.', iconObsidian: '/badges/obsidian/cranked-to-11.png' },
  { id: 'soundcheck', title: 'Soundcheck', points: 20, description: 'Send quick feedback once per week.' },
  { id: 'bug-squasher', title: 'Bug Squasher', points: 35, description: 'Report a bug. Confirmed bugs add 25 more points.', iconObsidian: '/badges/obsidian/bug-squasher.png', iconZine: '/badges/zine/bug-squasher.png' },
  { id: 'zine-editor', title: 'Zine Editor', points: 30, description: 'Get an edit approved. One award per approved edit.' },
  { id: 'road-crew', title: 'Road Crew', points: 30, description: 'Pitch a tool idea. One award per idea.' },
  { id: 'all-access-pass', title: 'All-Access Pass', points: 100, description: 'Earn all five feedback badges.', iconZine: '/badges/zine/all-access-pass.png' },
];

export const BADGE_BY_ID = Object.fromEntries(ACHIEVEMENT_BADGES.map((badge) => [badge.id, badge])) as Record<BadgeId, AchievementBadge>;

export type RankTier = { name: string; min: number; max: number | null };
export const RANK_TIERS: RankTier[] = [
  { name: 'Kitchen Table Rookie', min: 0, max: 49 },
  { name: 'Sleeve Shuffler', min: 50, max: 149 },
  { name: 'Brewmaster', min: 150, max: 349 },
  { name: 'Headliner — Cranked to 11', min: 350, max: null },
];

export function rankForPoints(points: number): RankTier {
  return [...RANK_TIERS].reverse().find((tier) => points >= tier.min) ?? RANK_TIERS[0];
}

const STORAGE_KEY = 'mtgtracker-achievement-engine-v1';
const REF_KEY = 'decktune-ref-code';
const THEME_FLAGS_KEY = 'mtgtracker-theme-easter-eggs';

type EngineState = {
  points: number;
  badges: Partial<Record<BadgeId, number>>;
  awards: Record<string, string>;
};

const EMPTY_STATE: EngineState = { points: 0, badges: {}, awards: {} };

function canUseStorage() {
  return typeof window !== 'undefined' && Boolean(window.localStorage);
}

export function readAchievementState(): EngineState {
  if (!canUseStorage()) return { ...EMPTY_STATE, badges: {}, awards: {} };
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null') as Partial<EngineState> | null;
    if (!parsed || typeof parsed !== 'object') return { points: 0, badges: {}, awards: {} };
    return {
      points: Number.isFinite(parsed.points) ? Number(parsed.points) : 0,
      badges: parsed.badges && typeof parsed.badges === 'object' ? parsed.badges : {},
      awards: parsed.awards && typeof parsed.awards === 'object' ? parsed.awards : {},
    };
  } catch {
    return { points: 0, badges: {}, awards: {} };
  }
}

function writeState(state: EngineState) {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent('decktune-achievements-changed'));
  } catch {
    // Storage can be unavailable in restricted browser contexts.
  }
}

function dayKey(now: Date) {
  return now.toISOString().slice(0, 10);
}

function weekKey(now: Date) {
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export type AwardOptions = {
  /** Unique key for repeatable per-item awards (tool name, deck, idea title). */
  uniqueKey?: string;
  /** Force a specific dedupe bucket; otherwise uses the badge default. */
  period?: 'once' | 'day' | 'week' | 'item';
  /** Confirmed bug reports add the extra +25 confirmed bonus. */
  confirmed?: boolean;
  now?: Date;
};

const DEFAULT_PERIOD: Partial<Record<BadgeId, AwardOptions['period']>> = {
  'deal-7-run': 'day',
  'trade-pod-broker': 'day',
  'radar-watcher': 'day',
  'proxy-shop-regular': 'day',
  soundcheck: 'week',
  'roadie-tested': 'item',
  'zine-editor': 'item',
  'road-crew': 'item',
  'mulligan-maniac': 'day',
};

export function awardAchievement(badgeId: BadgeId, options: AwardOptions = {}): { awarded: boolean; points: number; total: number; badge?: AchievementBadge } {
  const badge = BADGE_BY_ID[badgeId];
  if (!badge) return { awarded: false, points: 0, total: readAchievementState().points };
  const state = readAchievementState();
  const now = options.now ?? new Date();
  const period = options.period ?? DEFAULT_PERIOD[badgeId] ?? 'once';
  const itemKey = options.uniqueKey || 'default';
  const dedupeKey = period === 'day'
    ? `${badgeId}:${itemKey}:${dayKey(now)}`
    : period === 'week'
      ? `${badgeId}:${itemKey}:${weekKey(now)}`
      : period === 'item'
        ? `${badgeId}:${itemKey}`
        : badgeId;
  if (state.awards[dedupeKey]) {
    return { awarded: false, points: 0, total: state.points, badge };
  }
  state.awards[dedupeKey] = now.toISOString();
  state.badges[badgeId] = (state.badges[badgeId] ?? 0) + 1;
  state.points += badge.points;
  let extraConfirmed = false;
  if (badgeId === 'bug-squasher' && options.confirmed) {
    const confirmedKey = 'bug-squasher:confirmed';
    if (!state.awards[confirmedKey]) {
      state.awards[confirmedKey] = now.toISOString();
      state.points += 25;
      extraConfirmed = true;
    }
  }
  // All-Access Pass unlocks when all five feedback badges are earned.
  if (badgeId !== 'all-access-pass' && FEEDBACK_BADGE_IDS.every((id) => (state.badges[id] ?? 0) > 0)) {
    if (!state.awards['all-access-pass']) {
      state.awards['all-access-pass'] = now.toISOString();
      state.badges['all-access-pass'] = 1;
      state.points += BADGE_BY_ID['all-access-pass'].points;
    }
  }
  writeState(state);
  return { awarded: true, points: badge.points + (extraConfirmed ? 25 : 0), total: state.points, badge };
}

/** Award the confirmed bug bonus separately after a report is confirmed. */
export function confirmBugReport(uniqueKey = 'default') {
  const state = readAchievementState();
  const key = `bug-squasher:confirmed:${uniqueKey}`;
  if (state.awards[key]) return { awarded: false, total: state.points };
  state.awards[key] = new Date().toISOString();
  state.points += 25;
  writeState(state);
  return { awarded: true, total: state.points };
}

export function getLocalRefCode(): string {
  if (!canUseStorage()) return 'dt-local';
  try {
    const existing = window.localStorage.getItem(REF_KEY);
    if (existing && /^dt-[a-z0-9]{4}$/.test(existing)) return existing;
    const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
    const bytes = new Uint8Array(4);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    const code = `dt-${Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('')}`;
    window.localStorage.setItem(REF_KEY, code);
    return code;
  } catch {
    return 'dt-local';
  }
}

export function appendRefParam(url: string, refCode = getLocalRefCode()): string {
  try {
    const parsed = new URL(url, 'https://mtg-tracker-manus-current.vercel.app');
    if (!/^dt-[a-z0-9]+$/.test(refCode)) return parsed.toString();
    parsed.searchParams.set('ref', refCode);
    return parsed.toString();
  } catch {
    return url;
  }
}

function readSecretFlags(): Record<string, boolean> {
  if (!canUseStorage()) return {};
  try {
    return JSON.parse(window.localStorage.getItem(THEME_FLAGS_KEY) || '{}') as Record<string, boolean>;
  } catch {
    return {};
  }
}

function writeSecretFlags(flags: Record<string, boolean>) {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(THEME_FLAGS_KEY, JSON.stringify(flags));
    if (flags.obsidian && flags.zine && flags.visit404) {
      awardAchievement('cranked-to-11');
    }
  } catch {
    // ignore storage errors
  }
}

export function recordThemeSeen(theme: 'obsidian' | 'zine') {
  const flags = readSecretFlags();
  if (flags[theme]) return;
  flags[theme] = true;
  writeSecretFlags(flags);
}

export function record404Visit() {
  const flags = readSecretFlags();
  if (flags.visit404) return;
  flags.visit404 = true;
  writeSecretFlags(flags);
}

export function getAchievementSnapshot() {
  const state = readAchievementState();
  const rank = rankForPoints(state.points);
  const nextRank = RANK_TIERS.find((tier) => tier.min > state.points) ?? null;
  return {
    points: state.points,
    badges: ACHIEVEMENT_BADGES.map((badge) => ({ ...badge, earned: (state.badges[badge.id] ?? 0) > 0, count: state.badges[badge.id] ?? 0 })),
    earnedCount: ACHIEVEMENT_BADGES.filter((badge) => (state.badges[badge.id] ?? 0) > 0).length,
    rank,
    nextRank,
    refCode: getLocalRefCode(),
  };
}
