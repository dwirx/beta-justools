const RUNTIME_EVENTS_KEY = 'devtools_runtime_events';
const RUNTIME_STATUS_KEY = 'devtools_runtime_status';
const RUNTIME_SYNC_EVENT = 'devtools-runtime-sync';
const MAX_RUNTIME_EVENTS = 25;

type RuntimePrimitive = string | number | boolean | null;
type RuntimeDetails = Record<string, RuntimePrimitive | undefined>;

export interface RuntimeEvent {
  type: string;
  at: string;
  details?: RuntimeDetails;
}

export interface RuntimeStatus {
  lastUpdateCheckAt?: string;
  lastUpdateFoundAt?: string;
  lastReloadAt?: string;
  lastOfflineReadyAt?: string;
  lastOpenedHtmlApp?: string;
}

export const runtimeInfo = {
  version: __APP_VERSION__,
  buildTime: __BUILD_TIME__,
};

const canUseBrowserStorage = () =>
  typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

const readJson = <T>(key: string, fallback: T): T => {
  if (!canUseBrowserStorage()) return fallback;

  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key: string, value: unknown) => {
  if (!canUseBrowserStorage()) return;

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(RUNTIME_SYNC_EVENT));
  } catch (error) {
    console.warn('Failed to persist runtime diagnostics:', error);
  }
};

export const getRuntimeStatus = (): RuntimeStatus => readJson<RuntimeStatus>(RUNTIME_STATUS_KEY, {});

export const getRecentRuntimeEvents = (limit = 6): RuntimeEvent[] =>
  readJson<RuntimeEvent[]>(RUNTIME_EVENTS_KEY, []).slice(0, limit);

export const markRuntimeStatus = (key: keyof RuntimeStatus, value: string) => {
  writeJson(RUNTIME_STATUS_KEY, {
    ...getRuntimeStatus(),
    [key]: value,
  });
};

export const trackRuntimeEvent = (type: string, details?: RuntimeDetails) => {
  const nextEvent: RuntimeEvent = {
    type,
    at: new Date().toISOString(),
    details,
  };

  const existing = readJson<RuntimeEvent[]>(RUNTIME_EVENTS_KEY, []);
  writeJson(RUNTIME_EVENTS_KEY, [nextEvent, ...existing].slice(0, MAX_RUNTIME_EVENTS));
};

export const getRuntimeSyncEventName = () => RUNTIME_SYNC_EVENT;

export const formatRuntimeTime = (value?: string) => {
  if (!value) return 'belum ada';

  try {
    return new Date(value).toLocaleString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      day: '2-digit',
      month: 'short',
    });
  } catch {
    return value;
  }
};
