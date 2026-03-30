import { memo, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  formatRuntimeTime,
  getRecentRuntimeEvents,
  getRuntimeStatus,
  getRuntimeSyncEventName,
  runtimeInfo,
} from '@/lib/runtimeInfo';
import { useNetworkStatus } from '@/hooks/usePerformance';

const DEBUG_STORAGE_KEY = 'devtools_runtime_debug';

const readDebugPreference = () =>
  typeof window !== 'undefined' && window.localStorage.getItem(DEBUG_STORAGE_KEY) === 'true';

export const RuntimeDebugPanel = memo(() => {
  const location = useLocation();
  const { isOnline } = useNetworkStatus();
  const [status, setStatus] = useState(() => getRuntimeStatus());
  const [events, setEvents] = useState(() => getRecentRuntimeEvents());

  const isEnabled = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return params.get('debug') === 'true' || readDebugPreference();
  }, [location.search]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const queryValue = params.get('debug');

    if (queryValue === 'true') {
      window.localStorage.setItem(DEBUG_STORAGE_KEY, 'true');
    }

    if (queryValue === 'false') {
      window.localStorage.removeItem(DEBUG_STORAGE_KEY);
    }
  }, [location.search]);

  useEffect(() => {
    if (!isEnabled) return;

    const sync = () => {
      setStatus(getRuntimeStatus());
      setEvents(getRecentRuntimeEvents());
    };

    sync();

    const eventName = getRuntimeSyncEventName();
    window.addEventListener(eventName, sync);
    window.addEventListener('storage', sync);

    return () => {
      window.removeEventListener(eventName, sync);
      window.removeEventListener('storage', sync);
    };
  }, [isEnabled]);

  if (!isEnabled) return null;

  return (
    <aside className="fixed bottom-4 left-4 z-[120] w-[min(92vw,360px)] rounded-2xl border border-border bg-background/95 p-4 shadow-2xl backdrop-blur-xl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Runtime Debug</h3>
          <p className="text-[11px] text-muted-foreground">
            v{runtimeInfo.version} • {formatRuntimeTime(runtimeInfo.buildTime)}
          </p>
        </div>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${isOnline ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}`}>
          {isOnline ? 'online' : 'offline'}
        </span>
      </div>

      <div className="mt-3 space-y-1 text-[11px] text-muted-foreground">
        <p>Route: <span className="text-foreground">{location.pathname}</span></p>
        <p>Last check: <span className="text-foreground">{formatRuntimeTime(status.lastUpdateCheckAt)}</span></p>
        <p>Last update: <span className="text-foreground">{formatRuntimeTime(status.lastUpdateFoundAt)}</span></p>
        <p>Last reload: <span className="text-foreground">{formatRuntimeTime(status.lastReloadAt)}</span></p>
        <p>Last HTML app: <span className="text-foreground">{status.lastOpenedHtmlApp ?? 'belum ada'}</span></p>
      </div>

      <div className="mt-3 border-t border-border/60 pt-3">
        <p className="text-[11px] font-medium text-foreground">Recent events</p>
        <div className="mt-2 space-y-2">
          {events.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">Belum ada event runtime.</p>
          ) : (
            events.map((event) => (
              <div key={`${event.type}-${event.at}`} className="rounded-lg bg-muted/60 px-2 py-1.5 text-[11px]">
                <p className="font-medium text-foreground">{event.type}</p>
                <p className="text-muted-foreground">{formatRuntimeTime(event.at)}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
});

RuntimeDebugPanel.displayName = 'RuntimeDebugPanel';
