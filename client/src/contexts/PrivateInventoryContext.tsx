import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { loadPrivatePrimaryInventory, type PrivateInventorySnapshot } from '@/lib/privateInventory';
import {
  getSupabasePublicConfig,
  isSupabaseSyncOptedIn,
  loadSupabaseWorkspaceSession,
} from '@/lib/supabaseWorkspaceSync';

export const PRIVATE_INVENTORY_CHANGED_EVENT = 'mtgtracker:private-inventory-changed';

export function notifyPrivateInventoryChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(PRIVATE_INVENTORY_CHANGED_EVENT));
  }
}

interface PrivateInventoryContextValue {
  snapshot: PrivateInventorySnapshot | null;
  loading: boolean;
  refresh: () => Promise<PrivateInventorySnapshot | null>;
}

const PrivateInventoryContext = createContext<PrivateInventoryContextValue>({
  snapshot: null,
  loading: false,
  refresh: async () => null,
});

export function PrivateInventoryProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<PrivateInventorySnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);

  const refresh = useCallback(async (): Promise<PrivateInventorySnapshot | null> => {
    const currentRequest = ++requestId.current;
    const config = getSupabasePublicConfig();
    if (!config || !isSupabaseSyncOptedIn() || !loadSupabaseWorkspaceSession()) {
      setSnapshot(null);
      setLoading(false);
      return null;
    }

    setLoading(true);
    try {
      const nextSnapshot = await loadPrivatePrimaryInventory(config);
      if (currentRequest === requestId.current) setSnapshot(nextSnapshot);
      return nextSnapshot;
    } catch {
      if (currentRequest === requestId.current) setSnapshot(null);
      return null;
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    window.addEventListener(PRIVATE_INVENTORY_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(PRIVATE_INVENTORY_CHANGED_EVENT, refresh);
  }, [refresh]);

  return (
    <PrivateInventoryContext.Provider value={{ snapshot, loading, refresh }}>
      {children}
    </PrivateInventoryContext.Provider>
  );
}

export function usePrivateInventory(): PrivateInventoryContextValue {
  return useContext(PrivateInventoryContext);
}
