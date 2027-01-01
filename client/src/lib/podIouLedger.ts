const STORAGE_KEY = 'mtgtracker-pod-iou-ledger-v1';

export interface PodIouEntry {
  id: string;
  fromMemberId: string;
  toMemberId: string;
  cardName: string;
  quantity: number;
  credit: number; // friendly credits, not money
  createdAt: string;
  status: 'queued' | 'settled';
}

function storage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadPodIouLedger(): PodIouEntry[] {
  const s = storage();
  if (!s) return [];
  try {
    const raw = s.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePodIouLedger(entries: PodIouEntry[]): void {
  const s = storage();
  if (!s) return;
  try {
    s.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // ignore storage errors
  }
}

export function queueIou(entry: Omit<PodIouEntry, 'id' | 'createdAt' | 'status'>): PodIouEntry {
  const next: PodIouEntry = {
    ...entry,
    id: `iou-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    status: 'queued',
  };
  const current = loadPodIouLedger();
  savePodIouLedger([next, ...current]);
  return next;
}

export function settleIou(id: string): PodIouEntry[] {
  const current = loadPodIouLedger();
  const next = current.map((entry) => (entry.id === id ? { ...entry, status: 'settled' as const } : entry));
  savePodIouLedger(next);
  return next;
}

export function clearPodIouLedger(): void {
  const s = storage();
  if (!s) return;
  try {
    s.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
