import { useEffect, useRef, useReducer } from 'react';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Home, Maximize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getAppById } from '@/lib/appRegistry';
import { AppRuntimeBadge } from '@/components/AppRuntimeBadge';
import { markRuntimeStatus, trackRuntimeEvent } from '@/lib/runtimeInfo';

/**
 * Wrapper untuk HTML apps dengan header Back & Home.
 * HTML app ditampilkan dalam iframe dengan header di atas.
 * Jika ?standalone=true, tampil full tanpa header.
 */

type IframeState = { isLoading: boolean; isFailed: boolean };
type IframeAction =
  | { type: 'RESET' }
  | { type: 'LOADED' }
  | { type: 'FAILED' };

function iframeReducer(_state: IframeState, action: IframeAction): IframeState {
  switch (action.type) {
    case 'RESET': return { isLoading: true, isFailed: false };
    case 'LOADED': return { isLoading: false, isFailed: false };
    case 'FAILED': return { isLoading: false, isFailed: true };
  }
}

const HtmlAppWrapper = () => {
  const { appId } = useParams<{ appId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const loadTimeoutRef = useRef<number | null>(null);
  const [{ isLoading: isIframeLoading, isFailed: iframeFailed }, dispatch] = useReducer(
    iframeReducer,
    { isLoading: true, isFailed: false }
  );
  
  // Check if opened in standalone mode (new tab tanpa header)
  const searchParams = new URLSearchParams(location.search);
  const isStandalone = searchParams.get('standalone') === 'true';
  
  const app = getAppById(`html-${appId}`);

  useEffect(() => {
    if (!app) return;

    dispatch({ type: 'RESET' });

    loadTimeoutRef.current = window.setTimeout(() => {
      dispatch({ type: 'FAILED' });
      trackRuntimeEvent('html_app_timeout', { appId: app.id });
    }, 12000);

    return () => {
      if (loadTimeoutRef.current) {
        window.clearTimeout(loadTimeoutRef.current);
      }
    };
  }, [app]);
  
  if (!app) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-6xl mb-4">🔍</p>
          <h1 className="text-2xl font-bold mb-2">App Not Found</h1>
          <p className="text-muted-foreground mb-4">HTML app "{appId}" tidak ditemukan</p>
          <Link to="/">
            <Button>
              <Home className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const iframeSrc = `/justhtml/${app.path}`;

  const handleOpenInNewTab = () => {
    // Open dengan ?standalone=true agar tanpa header (full app)
    window.open(`${location.pathname}?standalone=true`, '_blank');
  };

  const handleIframeLoad = () => {
    if (loadTimeoutRef.current) {
      window.clearTimeout(loadTimeoutRef.current);
      loadTimeoutRef.current = null;
    }

    const iframeDocument = iframeRef.current?.contentDocument;
    const title = iframeDocument?.title?.toLowerCase() ?? '';
    const bodyText = iframeDocument?.body?.innerText?.slice(0, 300).toLowerCase() ?? '';

    if (title.includes('404') || bodyText.includes('not found') || bodyText.includes('404')) {
      dispatch({ type: 'FAILED' });
      trackRuntimeEvent('html_app_error', { appId: app.id, reason: 'missing-document' });
      return;
    }

    dispatch({ type: 'LOADED' });
    markRuntimeStatus('lastOpenedHtmlApp', app.id);
    trackRuntimeEvent('html_app_loaded', { appId: app.id });
  };

  const handleIframeError = () => {
    if (loadTimeoutRef.current) {
      window.clearTimeout(loadTimeoutRef.current);
      loadTimeoutRef.current = null;
    }

    dispatch({ type: 'FAILED' });
    trackRuntimeEvent('html_app_error', { appId: app.id, reason: 'iframe-error' });
  };

  // Jika standalone mode, render iframe full screen tanpa header
  if (isStandalone) {
    return (
      <div className="h-screen w-screen">
        <iframe
          ref={iframeRef}
          src={iframeSrc}
          className="w-full h-full border-0"
          title={app.name}
          sandbox="allow-scripts allow-forms allow-popups"
          onLoad={handleIframeLoad}
          onError={handleIframeError}
        />
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="flex-shrink-0 flex items-center justify-between px-3 sm:px-4 py-2.5 sm:py-3 bg-background/95 backdrop-blur-xl border-b border-border/50 z-50">
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Back Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(-1)}
            className="h-8 sm:h-9 px-2.5 sm:px-3 gap-1.5 text-xs sm:text-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Back</span>
          </Button>

          {/* Title */}
          <div className="flex items-center gap-2">
            <span className="text-lg sm:text-xl">{app.icon}</span>
            <h1 className="text-sm sm:text-base font-semibold truncate max-w-[120px] sm:max-w-none">
              {app.name}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <AppRuntimeBadge compact />
          {/* Open in new tab */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleOpenInNewTab}
            className="h-8 sm:h-9 px-2 sm:px-2.5 text-muted-foreground hover:text-foreground"
            title="Open in new tab"
          >
            <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </Button>

          {/* Home Button */}
          <Link to="/">
            <Button 
              variant="default" 
              size="sm"
              className="h-8 sm:h-9 px-2.5 sm:px-3 gap-1.5 text-xs sm:text-sm"
            >
              <Home className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Home</span>
            </Button>
          </Link>
        </div>
      </header>

      {/* Iframe Container */}
      <div className="flex-1 relative">
        {isIframeLoading && !iframeFailed && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/85 backdrop-blur-sm">
            <div className="rounded-2xl border border-border bg-card px-4 py-3 text-center shadow-lg">
              <div className="mx-auto mb-2 h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              <p className="text-sm font-medium">Memuat HTML app…</p>
              <p className="text-xs text-muted-foreground">Menyiapkan konten {app.name}</p>
            </div>
          </div>
        )}
        {iframeFailed && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/95 px-4">
            <div className="max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-xl">
              <p className="mb-2 text-4xl">🧱</p>
              <h2 className="text-lg font-semibold">HTML app gagal dimuat</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Konten iframe tidak merespons normal. Coba buka ulang atau kembali ke beranda.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button size="sm" onClick={() => window.location.reload()}>
                  Muat ulang
                </Button>
                <Button size="sm" variant="outline" onClick={handleOpenInNewTab}>
                  Buka tab baru
                </Button>
              </div>
            </div>
          </div>
        )}
        <iframe
          ref={iframeRef}
          src={iframeSrc}
          className="absolute inset-0 w-full h-full border-0"
          title={app.name}
          sandbox="allow-scripts allow-forms allow-popups"
          onLoad={handleIframeLoad}
          onError={handleIframeError}
        />
      </div>
    </div>
  );
};

export default HtmlAppWrapper;
