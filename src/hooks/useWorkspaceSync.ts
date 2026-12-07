import { useEffect, useRef } from 'react';
import { api, ApiError, type WorkspaceResponse } from '@/lib/api';

interface SyncSnapshot {
  pins: string[];
  watchlist: { symbol: string; type: 'index' | 'stock' }[];
  fundPins: number[];
  customFunds: WorkspaceResponse['customFunds'];
  preferences: WorkspaceResponse['preferences'];
}

export function useWorkspaceSync(
  enabled: boolean,
  snapshot: SyncSnapshot,
  onRemote: (workspace: WorkspaceResponse) => void
) {
  const ready = useRef(false);
  const applying = useRef(false);
  const baseUpdatedAt = useRef<string | null>(null);
  const snapshotRef = useRef(snapshot);
  const onRemoteRef = useRef(onRemote);
  snapshotRef.current = snapshot;
  onRemoteRef.current = onRemote;
  const serialized = JSON.stringify(snapshot);

  useEffect(() => {
    if (!enabled) {
      ready.current = false;
      baseUpdatedAt.current = null;
      return;
    }

    let cancelled = false;
    ready.current = false;

    const pull = async () => {
      const result = await api<{ workspace: WorkspaceResponse }>('/api/workspace');
      if (cancelled) return;
      if (result.workspace.saved) {
        baseUpdatedAt.current = result.workspace.updatedAt;
        applying.current = true;
        onRemoteRef.current(result.workspace);
        window.setTimeout(() => {
          if (cancelled) return;
          applying.current = false;
          ready.current = true;
        }, 0);
        return;
      }

      const saved = await api<{ workspace: WorkspaceResponse }>('/api/workspace', {
        method: 'PUT',
        body: JSON.stringify({ ...snapshotRef.current, baseUpdatedAt: null }),
      });
      if (cancelled) return;
      baseUpdatedAt.current = saved.workspace.updatedAt;
      ready.current = true;
    };

    pull().catch((error) => {
      console.error('Workspace sync failed', error);
    });

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const handle = window.setTimeout(() => {
      if (!ready.current || applying.current) return;
      api<{ workspace: WorkspaceResponse }>('/api/workspace', {
        method: 'PUT',
        body: JSON.stringify({ ...JSON.parse(serialized), baseUpdatedAt: baseUpdatedAt.current }),
      })
        .then((result) => {
          baseUpdatedAt.current = result.workspace.updatedAt;
        })
        .catch((error) => {
          if (error instanceof ApiError && error.status === 409 && error.payload.workspace) {
            baseUpdatedAt.current = error.payload.workspace.updatedAt;
            applying.current = true;
            onRemoteRef.current(error.payload.workspace);
            window.setTimeout(() => {
              applying.current = false;
            }, 0);
          }
        });
    }, 800);
    return () => window.clearTimeout(handle);
  }, [enabled, serialized]);
}
