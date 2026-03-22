import { useEffect, useRef, useCallback, useState } from 'react';

/**
 * Tipos para o sistema de sincronização
 */
export interface SyncMetadata {
  id: string;
  timestamp: number;
  deviceId: string;
  version: number;
  isDeleted?: boolean;
}

export interface SyncedData<T> extends SyncMetadata {
  data: T;
}

export interface ConflictResolution {
  strategy: 'last-write-wins' | 'local-wins' | 'remote-wins' | 'manual';
  onConflict?: (local: SyncedData<any>, remote: SyncedData<any>) => SyncedData<any>;
}

export interface SyncStoreOptions<T> {
  key: string;
  initialData: T;
  autoSaveDelay?: number; // ms, default 2000
  conflictResolution?: ConflictResolution;
  onSyncStart?: () => void;
  onSyncEnd?: () => void;
  onConflict?: (local: SyncedData<T>, remote: SyncedData<T>) => void;
  onError?: (error: Error) => void;
}

/**
 * Gera um ID único para o dispositivo (persiste no localStorage)
 */
function getDeviceId(): string {
  let deviceId = localStorage.getItem('__sync_device_id__');
  if (!deviceId) {
    deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem('__sync_device_id__', deviceId);
  }
  return deviceId;
}

/**
 * Gerencia IndexedDB para armazenamento local
 */
class IndexedDBStore {
  private dbName = 'AgendaProSync';
  private storeName = 'syncData';
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, 1);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName, { keyPath: 'id' });
        }
      };
    });
  }

  async set<T>(key: string, data: SyncedData<T>): Promise<void> {
    if (!this.db) throw new Error('IndexedDB not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.put({ ...data, key });

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  async get<T>(key: string): Promise<SyncedData<T> | null> {
    if (!this.db) throw new Error('IndexedDB not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.get(key);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result || null);
    });
  }

  async delete(key: string): Promise<void> {
    if (!this.db) throw new Error('IndexedDB not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.delete(key);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  async clear(): Promise<void> {
    if (!this.db) throw new Error('IndexedDB not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.clear();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }
}

/**
 * Hook principal para sincronização com auto-save
 */
export function useSyncStore<T>(options: SyncStoreOptions<T>) {
  const {
    key,
    initialData,
    autoSaveDelay = 2000,
    conflictResolution = { strategy: 'last-write-wins' },
    onSyncStart,
    onSyncEnd,
    onConflict,
    onError,
  } = options;

  const [data, setData] = useState<T>(initialData);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<number>(0);
  const [hasLocalChanges, setHasLocalChanges] = useState(false);

  const dbRef = useRef<IndexedDBStore | null>(null);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);
  const versionRef = useRef<number>(0);

  /**
   * Inicializa o IndexedDB e Broadcast Channel
   */
  useEffect(() => {
    const init = async () => {
      try {
        dbRef.current = new IndexedDBStore();
        await dbRef.current.init();

        // Carrega dados do IndexedDB
        const stored = await dbRef.current.get<T>(key);
        if (stored && stored.data) {
          setData(stored.data);
          versionRef.current = stored.version;
        }

        // Inicializa Broadcast Channel para sincronização entre abas
        if (typeof BroadcastChannel !== 'undefined') {
          broadcastChannelRef.current = new BroadcastChannel(`sync_${key}`);
          broadcastChannelRef.current.onmessage = (event) => {
            const { type, payload } = event.data;
            if (type === 'data-updated') {
              setData(payload.data);
              versionRef.current = payload.version;
            }
          };
        }
      } catch (error) {
        onError?.(error instanceof Error ? error : new Error(String(error)));
      }
    };

    init();

    return () => {
      broadcastChannelRef.current?.close();
    };
  }, [key, onError]);

  /**
   * Salva dados no IndexedDB e sincroniza entre abas
   */
  const saveData = useCallback(
    async (newData: T, isAutoSave = false) => {
      try {
        if (!dbRef.current) return;

        versionRef.current += 1;
        const syncedData: SyncedData<T> = {
          id: key,
          data: newData,
          timestamp: Date.now(),
          deviceId: getDeviceId(),
          version: versionRef.current,
        };

        await dbRef.current.set(key, syncedData);
        setLastSync(Date.now());
        setHasLocalChanges(!isAutoSave);

        // Notifica outras abas
        broadcastChannelRef.current?.postMessage({
          type: 'data-updated',
          payload: syncedData,
        });
      } catch (error) {
        onError?.(error instanceof Error ? error : new Error(String(error)));
      }
    },
    [key, onError]
  );

  /**
   * Atualiza dados com auto-save
   */
  const updateData = useCallback(
    (updater: T | ((prev: T) => T)) => {
      setData((prev) => {
        const newData = typeof updater === 'function' ? (updater as (prev: T) => T)(prev) : updater;
        setHasLocalChanges(true);

        // Cancela timer anterior
        if (autoSaveTimerRef.current) {
          clearTimeout(autoSaveTimerRef.current);
        }

        // Agenda novo auto-save
        autoSaveTimerRef.current = setTimeout(() => {
          saveData(newData, true);
        }, autoSaveDelay);

        return newData;
      });
    },
    [autoSaveDelay, saveData]
  );

  /**
   * Força sincronização imediata
   */
  const forceSync = useCallback(async () => {
    setIsSyncing(true);
    onSyncStart?.();

    try {
      // Aqui você integraria com um backend real
      // Por enquanto, apenas simula a sincronização
      await new Promise((resolve) => setTimeout(resolve, 500));
      await saveData(data, false);
      setHasLocalChanges(false);
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setIsSyncing(false);
      onSyncEnd?.();
    }
  }, [data, saveData, onSyncStart, onSyncEnd, onError]);

  /**
   * Resolve conflitos entre versões
   */
  const resolveConflict = useCallback(
    (local: SyncedData<T>, remote: SyncedData<T>): SyncedData<T> => {
      if (conflictResolution.strategy === 'last-write-wins') {
        return local.timestamp > remote.timestamp ? local : remote;
      } else if (conflictResolution.strategy === 'local-wins') {
        return local;
      } else if (conflictResolution.strategy === 'remote-wins') {
        return remote;
      } else if (conflictResolution.onConflict) {
        return conflictResolution.onConflict(local, remote);
      }
      return local;
    },
    [conflictResolution]
  );

  /**
   * Sincroniza com dados remotos (para integração com backend)
   */
  const syncWithRemote = useCallback(
    async (remoteData: SyncedData<T>) => {
      try {
        if (!dbRef.current) return;

        const local = await dbRef.current.get<T>(key);
        if (!local) {
          await dbRef.current.set(key, remoteData);
          setData(remoteData.data);
          versionRef.current = remoteData.version;
          return;
        }

        // Detecta conflito
        if (local.version !== remoteData.version && local.timestamp !== remoteData.timestamp) {
          onConflict?.(local, remoteData);
          const resolved = resolveConflict(local, remoteData);
          await dbRef.current.set(key, resolved);
          setData(resolved.data);
          versionRef.current = resolved.version;
        } else if (remoteData.timestamp > local.timestamp) {
          await dbRef.current.set(key, remoteData);
          setData(remoteData.data);
          versionRef.current = remoteData.version;
        }
      } catch (error) {
        onError?.(error instanceof Error ? error : new Error(String(error)));
      }
    },
    [key, onConflict, resolveConflict, onError]
  );

  /**
   * Limpa dados sincronizados (logout)
   */
  const clearSync = useCallback(async () => {
    try {
      if (dbRef.current) {
        await dbRef.current.delete(key);
      }
      setData(initialData);
      versionRef.current = 0;
      setHasLocalChanges(false);
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error(String(error)));
    }
  }, [key, initialData, onError]);

  // Limpa auto-save timer ao desmontar
  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  return {
    data,
    updateData,
    saveData,
    forceSync,
    syncWithRemote,
    clearSync,
    isSyncing,
    lastSync,
    hasLocalChanges,
    version: versionRef.current,
  };
}
