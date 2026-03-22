import React, { createContext, useContext, ReactNode } from 'react';
import { useSyncStore, SyncStoreOptions, SyncedData } from '@/hooks/useSyncStore';

interface SyncContextType<T> {
  data: T;
  updateData: (updater: T | ((prev: T) => T)) => void;
  saveData: (data: T, isAutoSave?: boolean) => Promise<void>;
  forceSync: () => Promise<void>;
  syncWithRemote: (remoteData: SyncedData<T>) => Promise<void>;
  clearSync: () => Promise<void>;
  isSyncing: boolean;
  lastSync: number;
  hasLocalChanges: boolean;
  version: number;
}

const SyncContext = createContext<SyncContextType<any> | null>(null);

interface SyncProviderProps<T> {
  children: ReactNode;
  options: SyncStoreOptions<T>;
}

/**
 * Provider para sincronização global
 */
export function SyncProvider<T>({ children, options }: SyncProviderProps<T>) {
  const syncStore = useSyncStore(options);

  return (
    <SyncContext.Provider value={syncStore}>
      {children}
    </SyncContext.Provider>
  );
}

/**
 * Hook para acessar contexto de sincronização
 */
export function useSync<T = any>(): SyncContextType<T> {
  const context = useContext(SyncContext);
  if (!context) {
    throw new Error('useSync deve ser usado dentro de um SyncProvider');
  }
  return context as SyncContextType<T>;
}
