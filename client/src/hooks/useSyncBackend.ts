import { useEffect, useCallback, useRef } from 'react';
import { SyncedData } from './useSyncStore';

/**
 * Configuração para sincronização com backend
 */
export interface SyncBackendConfig {
  apiUrl: string;
  userId: string;
  batchSize?: number;
  syncInterval?: number; // ms, default 30000
  retryAttempts?: number;
  retryDelay?: number;
}

/**
 * Fila de sincronização para armazenar mudanças offline
 */
class SyncQueue {
  private queue: Array<{ id: string; data: any; timestamp: number }> = [];
  private syncing = false;

  add(id: string, data: any): void {
    const existing = this.queue.findIndex((item) => item.id === id);
    if (existing >= 0) {
      this.queue[existing] = { id, data, timestamp: Date.now() };
    } else {
      this.queue.push({ id, data, timestamp: Date.now() });
    }
  }

  getAll() {
    return [...this.queue];
  }

  clear(): void {
    this.queue = [];
  }

  setSyncing(value: boolean): void {
    this.syncing = value;
  }

  isSyncing(): boolean {
    return this.syncing;
  }
}

/**
 * Hook para sincronização com backend
 */
export function useSyncBackend(config: SyncBackendConfig) {
  const {
    apiUrl,
    userId,
    batchSize = 10,
    syncInterval = 30000,
    retryAttempts = 3,
    retryDelay = 1000,
  } = config;

  const queueRef = useRef(new SyncQueue());
  const syncTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isOnlineRef = useRef(navigator.onLine);

  /**
   * Detecta mudanças de conexão
   */
  useEffect(() => {
    const handleOnline = () => {
      isOnlineRef.current = true;
      // Força sincronização imediata quando volta online
      performSync();
    };

    const handleOffline = () => {
      isOnlineRef.current = false;
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  /**
   * Sincroniza com retry automático
   */
  const syncWithRetry = useCallback(
    async (data: any[], attempt = 1): Promise<boolean> => {
      try {
        const response = await fetch(`${apiUrl}/sync`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userId}`,
          },
          body: JSON.stringify({
            userId,
            changes: data,
            timestamp: Date.now(),
          }),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const result = await response.json();
        return result.success || false;
      } catch (error) {
        if (attempt < retryAttempts) {
          await new Promise((resolve) => setTimeout(resolve, retryDelay * attempt));
          return syncWithRetry(data, attempt + 1);
        }
        console.error('Sync failed after retries:', error);
        return false;
      }
    },
    [apiUrl, userId, retryAttempts, retryDelay]
  );

  /**
   * Executa sincronização
   */
  const performSync = useCallback(async () => {
    if (!isOnlineRef.current || queueRef.current.isSyncing()) {
      return;
    }

    const items = queueRef.current.getAll();
    if (items.length === 0) {
      return;
    }

    queueRef.current.setSyncing(true);

    try {
      // Processa em lotes
      for (let i = 0; i < items.length; i += batchSize) {
        const batch = items.slice(i, i + batchSize);
        const success = await syncWithRetry(batch);

        if (success) {
          // Remove itens sincronizados da fila
          batch.forEach((item) => {
            const index = queueRef.current.getAll().findIndex((q) => q.id === item.id);
            if (index >= 0) {
              queueRef.current.getAll().splice(index, 1);
            }
          });
        }
      }
    } finally {
      queueRef.current.setSyncing(false);
    }
  }, [batchSize, syncWithRetry]);

  /**
   * Inicia sincronização periódica
   */
  useEffect(() => {
    if (syncTimerRef.current) {
      clearInterval(syncTimerRef.current);
    }

    syncTimerRef.current = setInterval(() => {
      performSync();
    }, syncInterval);

    return () => {
      if (syncTimerRef.current) {
        clearInterval(syncTimerRef.current);
      }
    };
  }, [syncInterval, performSync]);

  /**
   * Adiciona item à fila de sincronização
   */
  const addToSyncQueue = useCallback((id: string, data: any) => {
    queueRef.current.add(id, data);
    // Tenta sincronizar imediatamente se online
    if (isOnlineRef.current) {
      performSync();
    }
  }, [performSync]);

  /**
   * Retorna status de sincronização
   */
  const getSyncStatus = useCallback(() => {
    return {
      isOnline: isOnlineRef.current,
      isSyncing: queueRef.current.isSyncing(),
      pendingItems: queueRef.current.getAll().length,
    };
  }, []);

  return {
    addToSyncQueue,
    performSync,
    getSyncStatus,
  };
}
