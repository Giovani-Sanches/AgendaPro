import React from 'react';
import { useSync } from '@/contexts/SyncContext';
import { Cloud, CloudOff, Loader2, CheckCircle2 } from 'lucide-react';

/**
 * Componente que exibe status de sincronização
 */
export function SyncStatus() {
  const { isSyncing, hasLocalChanges, lastSync } = useSync();
  const isOnline = navigator.onLine;

  const getStatusIcon = () => {
    if (!isOnline) {
      return <CloudOff className="w-4 h-4 text-orange-500" />;
    }
    if (isSyncing) {
      return <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />;
    }
    if (hasLocalChanges) {
      return <Cloud className="w-4 h-4 text-yellow-500" />;
    }
    return <CheckCircle2 className="w-4 h-4 text-green-500" />;
  };

  const getStatusText = () => {
    if (!isOnline) {
      return 'Modo offline';
    }
    if (isSyncing) {
      return 'Sincronizando...';
    }
    if (hasLocalChanges) {
      return 'Alterações locais';
    }
    if (lastSync) {
      const minutes = Math.floor((Date.now() - lastSync) / 60000);
      if (minutes === 0) return 'Sincronizado agora';
      if (minutes === 1) return 'Sincronizado há 1 minuto';
      return `Sincronizado há ${minutes} minutos`;
    }
    return 'Sincronizado';
  };

  return (
    <div className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
      {getStatusIcon()}
      <span>{getStatusText()}</span>
    </div>
  );
}

/**
 * Componente que exibe notificação quando offline
 */
export function OfflineNotification() {
  const [isOnline, setIsOnline] = React.useState(navigator.onLine);

  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 bg-orange-50 border border-orange-200 rounded-lg p-4 shadow-lg flex items-start gap-3">
      <CloudOff className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
      <div>
        <h3 className="font-semibold text-orange-900">Você está offline</h3>
        <p className="text-sm text-orange-800 mt-1">
          Suas alterações serão sincronizadas automaticamente quando a conexão voltar.
        </p>
      </div>
    </div>
  );
}

/**
 * Componente que exibe indicador de alterações não sincronizadas
 */
export function UnsyncedChangesIndicator() {
  const { hasLocalChanges, isSyncing } = useSync();

  if (!hasLocalChanges && !isSyncing) return null;

  return (
    <div className="fixed top-4 right-4 bg-yellow-50 border border-yellow-200 rounded-lg p-3 shadow-md flex items-center gap-2">
      {isSyncing ? (
        <>
          <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
          <span className="text-sm font-medium text-blue-900">Sincronizando alterações...</span>
        </>
      ) : (
        <>
          <Cloud className="w-4 h-4 text-yellow-600" />
          <span className="text-sm font-medium text-yellow-900">Alterações não sincronizadas</span>
        </>
      )}
    </div>
  );
}
