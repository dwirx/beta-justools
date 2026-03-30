import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Register PWA service worker
import { registerSW } from 'virtual:pwa-register';
import { toast } from '@/hooks/use-toast';
import { markRuntimeStatus, trackRuntimeEvent } from '@/lib/runtimeInfo';

const UPDATE_CHECK_INTERVAL_MS = 5 * 60 * 1000;

let updateIntervalId: number | undefined;
let isRefreshing = false;

const checkForServiceWorkerUpdate = async (
  swUrl: string,
  registration: ServiceWorkerRegistration,
) => {
  if (registration.installing || document.visibilityState !== 'visible') return;
  if ('onLine' in navigator && !navigator.onLine) return;

  try {
    const checkedAt = new Date().toISOString();
    markRuntimeStatus('lastUpdateCheckAt', checkedAt);
    trackRuntimeEvent('sw_update_check', { swUrl });

    const response = await fetch(swUrl, {
      cache: 'no-store',
      headers: {
        cache: 'no-store',
        'cache-control': 'no-cache, no-store, must-revalidate',
        pragma: 'no-cache',
      },
    });

    if (response.ok) {
      await registration.update();
    }
  } catch (error) {
    console.warn('Failed to check for service worker updates:', error);
  }
};

const updateServiceWorker = registerSW({
  immediate: true,
  onNeedRefresh() {
    if (isRefreshing) return;

    isRefreshing = true;
    const detectedAt = new Date().toISOString();
    markRuntimeStatus('lastUpdateFoundAt', detectedAt);
    trackRuntimeEvent('sw_update_found');
    toast({
      title: 'Versi baru ditemukan',
      description: 'Aplikasi sedang memuat ulang untuk memakai versi terbaru.',
    });
    markRuntimeStatus('lastReloadAt', detectedAt);
    void updateServiceWorker(true);
  },
  onRegisteredSW(swUrl, registration) {
    console.log('SW registered:', swUrl);
    trackRuntimeEvent('sw_registered', { swUrl });

    if (!registration) return;

    void checkForServiceWorkerUpdate(swUrl, registration);

    if (updateIntervalId) {
      window.clearInterval(updateIntervalId);
    }

    updateIntervalId = window.setInterval(() => {
      void checkForServiceWorkerUpdate(swUrl, registration);
    }, UPDATE_CHECK_INTERVAL_MS);
  },
  onOfflineReady() {
    console.log('App ready to work offline');
    const offlineReadyAt = new Date().toISOString();
    markRuntimeStatus('lastOfflineReadyAt', offlineReadyAt);
    trackRuntimeEvent('sw_offline_ready');
  },
  onRegisterError(error) {
    console.error('SW registration error:', error);
    trackRuntimeEvent('sw_register_error', { message: error.message });
    toast({
      title: 'Service worker bermasalah',
      description: 'Pemeriksaan update otomatis gagal. Aplikasi tetap bisa dipakai.',
      variant: 'destructive',
    });
  },
});

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    if (updateIntervalId) {
      window.clearInterval(updateIntervalId);
    }
  });
}

createRoot(document.getElementById("root")!).render(<App />);
