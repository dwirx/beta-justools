import { memo } from 'react';
import { runtimeInfo } from '@/lib/runtimeInfo';

interface AppRuntimeBadgeProps {
  compact?: boolean;
}

export const AppRuntimeBadge = memo(({ compact = false }: AppRuntimeBadgeProps) => {
  const buildDate = new Date(runtimeInfo.buildTime).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
  });

  return (
    <span
      className="inline-flex items-center rounded-full border border-border/60 bg-secondary/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
      title={`Version ${runtimeInfo.version} • Build ${runtimeInfo.buildTime}`}
    >
      {compact ? `v${runtimeInfo.version}` : `v${runtimeInfo.version} • ${buildDate}`}
    </span>
  );
});

AppRuntimeBadge.displayName = 'AppRuntimeBadge';
