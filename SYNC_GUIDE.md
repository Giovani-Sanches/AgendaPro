# Guia de Sincronização - AgendaPro

## 📋 Visão Geral

O AgendaPro implementa um sistema robusto de sincronização de dados com as seguintes características:

- **Auto-save automático** — Salva alterações após 2 segundos de inatividade
- **Sincronização em tempo real** — Entre abas do mesmo navegador via Broadcast Channel API
- **Suporte offline** — Funciona completamente offline e sincroniza quando a conexão volta
- **Resolução de conflitos** — Last-Write-Wins (LWW) configurável
- **IndexedDB local** — Armazenamento persistente no navegador
- **Retry automático** — Tenta novamente em caso de falha de sincronização
- **Backup/Restore** — Exportar e importar dados em JSON

---

## 🚀 Como Usar

### 1. Hook Principal: `useSyncStore`

O hook `useSyncStore` é a base do sistema de sincronização. Ele gerencia:
- Estado local dos dados
- Auto-save com debounce
- Sincronização com IndexedDB
- Resolução de conflitos

**Exemplo básico:**

```typescript
import { useSyncStore } from '@/hooks/useSyncStore';

function MyComponent() {
  const sync = useSyncStore({
    key: 'my_data',
    initialData: { count: 0 },
    autoSaveDelay: 2000, // 2 segundos
    conflictResolution: { strategy: 'last-write-wins' },
  });

  return (
    <div>
      <p>Count: {sync.data.count}</p>
      <button onClick={() => sync.updateData(prev => ({ count: prev.count + 1 }))}>
        Increment
      </button>
      <p>Sincronizado há: {new Date(sync.lastSync).toLocaleString()}</p>
    </div>
  );
}
```

### 2. Hook Customizado: `useAgendaSync`

Para a agenda, use o hook `useAgendaSync` que já vem pré-configurado:

```typescript
import { useAgendaSync } from '@/hooks/useAgendaSync';

function AgendaDashboard() {
  const agenda = useAgendaSync('user_123');

  const handleAddAppointment = () => {
    agenda.addAppointment({
      id: 'apt_1',
      clientName: 'João Silva',
      service: 'Corte',
      date: '2026-03-15',
      time: '10:00',
      status: 'agendado',
    });
  };

  return (
    <div>
      <button onClick={handleAddAppointment}>Novo Agendamento</button>
      <p>Alterações não sincronizadas: {agenda.hasLocalChanges ? 'Sim' : 'Não'}</p>
    </div>
  );
}
```

### 3. Componentes de UI: `SyncStatus`

Use os componentes prontos para exibir o status de sincronização:

```typescript
import { SyncStatus, OfflineNotification, UnsyncedChangesIndicator } from '@/components/SyncStatus';

function App() {
  return (
    <div>
      <SyncStatus />
      <OfflineNotification />
      <UnsyncedChangesIndicator />
      {/* Seu conteúdo aqui */}
    </div>
  );
}
```

---

## 🔄 Fluxo de Sincronização

### Online (Conexão Ativa)

```
Usuário edita dados
    ↓
updateData() chamado
    ↓
Debounce de 2 segundos
    ↓
Auto-save em IndexedDB
    ↓
Broadcast para outras abas
    ↓
Sincronização com backend (opcional)
```

### Offline (Sem Conexão)

```
Usuário edita dados
    ↓
updateData() chamado
    ↓
Debounce de 2 segundos
    ↓
Auto-save em IndexedDB (local)
    ↓
Broadcast para outras abas
    ↓
Fila de sincronização cresce
    ↓
Conexão volta
    ↓
Sincronização automática com backend
```

---

## ⚙️ Configuração

### Opções de `useSyncStore`

```typescript
interface SyncStoreOptions<T> {
  key: string;                           // Chave única para armazenamento
  initialData: T;                         // Dados iniciais
  autoSaveDelay?: number;                 // Delay em ms (default: 2000)
  conflictResolution?: {
    strategy: 'last-write-wins' | 'local-wins' | 'remote-wins' | 'manual';
    onConflict?: (local, remote) => SyncedData<T>;
  };
  onSyncStart?: () => void;               // Callback ao iniciar sync
  onSyncEnd?: () => void;                 // Callback ao terminar sync
  onConflict?: (local, remote) => void;   // Callback quando conflito é detectado
  onError?: (error: Error) => void;       // Callback de erro
}
```

### Estratégias de Resolução de Conflitos

| Estratégia | Descrição |
|-----------|-----------|
| `last-write-wins` | Quem salvou por último vence (padrão) |
| `local-wins` | Dados locais sempre vencem |
| `remote-wins` | Dados remotos sempre vencem |
| `manual` | Você define a lógica via `onConflict` |

**Exemplo customizado:**

```typescript
const sync = useSyncStore({
  key: 'my_data',
  initialData: {},
  conflictResolution: {
    strategy: 'manual',
    onConflict: (local, remote) => {
      // Merge customizado
      return {
        ...local,
        data: { ...local.data, ...remote.data },
        timestamp: Math.max(local.timestamp, remote.timestamp),
      };
    },
  },
});
```

---

## 🔌 Integração com Backend

### Passo 1: Configurar `useSyncBackend`

```typescript
import { useSyncBackend } from '@/hooks/useSyncBackend';

const backendSync = useSyncBackend({
  apiUrl: 'https://seu-backend.com/api',
  userId: 'user_123',
  syncInterval: 30000, // A cada 30 segundos
  retryAttempts: 3,
  retryDelay: 1000,
});
```

### Passo 2: Implementar Endpoint Backend

Seu backend deve ter um endpoint `/sync` que aceita:

```typescript
POST /api/sync
Content-Type: application/json
Authorization: Bearer {userId}

{
  "userId": "user_123",
  "changes": [
    {
      "id": "apt_1",
      "data": { /* dados atualizados */ },
      "timestamp": 1678000000000
    }
  ],
  "timestamp": 1678000000000
}
```

Resposta esperada:

```json
{
  "success": true,
  "synced": ["apt_1", "apt_2"],
  "conflicts": []
}
```

### Passo 3: Integrar no Hook

```typescript
function useAgendaSync(userId: string) {
  const sync = useSyncStore({
    key: `agenda_${userId}`,
    initialData: {},
  });

  const backendSync = useSyncBackend({
    apiUrl: process.env.VITE_API_URL,
    userId,
  });

  // Quando dados locais mudam, adiciona à fila de sync
  useEffect(() => {
    if (sync.hasLocalChanges) {
      backendSync.addToSyncQueue(`agenda_${userId}`, sync.data);
    }
  }, [sync.data, sync.hasLocalChanges]);

  return { ...sync, backendSync };
}
```

---

## 📱 Sincronização Entre Dispositivos

Para sincronizar entre dispositivos diferentes (celular, tablet, desktop), você precisa:

1. **Backend com WebSocket ou polling** — Para notificar mudanças em tempo real
2. **Identificação de dispositivo** — Cada dispositivo tem um `deviceId` único
3. **Versionamento** — Cada mudança tem um `version` para rastrear ordem

**Exemplo com WebSocket:**

```typescript
useEffect(() => {
  const ws = new WebSocket(`wss://seu-backend.com/sync/${userId}`);

  ws.onmessage = (event) => {
    const { type, payload } = JSON.parse(event.data);
    
    if (type === 'data-updated') {
      sync.syncWithRemote(payload);
    }
  };

  return () => ws.close();
}, [userId]);
```

---

## 🛡️ Tratamento de Erros

O sistema trata automaticamente:

- **Conexão perdida** — Dados são salvos localmente
- **Falha de sincronização** — Retry automático com backoff exponencial
- **Conflitos** — Resolvidos automaticamente ou via callback
- **Corrupção de dados** — Validação de schema

**Exemplo com tratamento customizado:**

```typescript
const sync = useSyncStore({
  key: 'my_data',
  initialData: {},
  onError: (error) => {
    console.error('Erro:', error);
    toast.error(`Erro de sincronização: ${error.message}`);
    
    // Enviar para serviço de logging
    logErrorToService(error);
  },
});
```

---

## 💾 Backup e Restore

### Exportar Dados

```typescript
const agenda = useAgendaSync('user_123');

// Exporta para arquivo JSON
agenda.exportData();
```

### Importar Dados

```typescript
const handleImport = (file: File) => {
  agenda.importData(file);
};

return (
  <input 
    type="file" 
    accept=".json" 
    onChange={(e) => handleImport(e.target.files?.[0]!)}
  />
);
```

---

## 🔍 Debugging

### Ver dados armazenados

```typescript
// No console do navegador
const db = await new Promise(resolve => {
  const req = indexedDB.open('AgendaProSync');
  req.onsuccess = () => resolve(req.result);
});

const tx = db.transaction('syncData', 'readonly');
const store = tx.objectStore('syncData');
store.getAll().onsuccess = (e) => console.log(e.target.result);
```

### Limpar dados locais

```typescript
const agenda = useAgendaSync('user_123');
await agenda.clearSync(); // Remove tudo do IndexedDB
```

### Monitorar sincronização

```typescript
const sync = useSyncStore({
  key: 'my_data',
  initialData: {},
  onSyncStart: () => console.log('🔄 Iniciando sync'),
  onSyncEnd: () => console.log('✅ Sync concluído'),
  onConflict: (local, remote) => console.log('⚠️ Conflito:', { local, remote }),
});
```

---

## 📊 Métricas

O sistema rastreia automaticamente:

- `lastSync` — Timestamp da última sincronização bem-sucedida
- `isSyncing` — Se está sincronizando no momento
- `hasLocalChanges` — Se há alterações não sincronizadas
- `version` — Número de versão dos dados

```typescript
const sync = useSyncStore({...});

console.log({
  lastSync: new Date(sync.lastSync),
  isSyncing: sync.isSyncing,
  hasLocalChanges: sync.hasLocalChanges,
  version: sync.version,
});
```

---

## 🎯 Melhores Práticas

1. **Use debounce apropriado** — 2 segundos é bom para a maioria dos casos
2. **Implemente retry no backend** — Idempotência é crucial
3. **Valide dados no backend** — Nunca confie apenas no cliente
4. **Monitore conflitos** — Se houver muitos, revise sua estratégia
5. **Faça backup regularmente** — Use `exportData()` periodicamente
6. **Teste offline** — Use DevTools para simular desconexão
7. **Implemente rate limiting** — No backend, para evitar spam de sync
8. **Use versionamento** — Cada mudança deve ter um número de versão

---

## 🐛 Troubleshooting

### Dados não sincronizam

1. Verifique se o IndexedDB está habilitado
2. Verifique a conexão com o backend
3. Veja os logs no console do navegador
4. Verifique se o `userId` está correto

### Conflitos frequentes

1. Aumentar `autoSaveDelay` para evitar múltiplas versões
2. Implementar lock pessimista no backend
3. Usar estratégia `remote-wins` se dados remotos são fonte de verdade

### Performance lenta

1. Reduzir tamanho dos dados sincronizados
2. Usar paginação para grandes listas
3. Implementar compressão no backend
4. Aumentar `syncInterval` se não precisa de tempo real

---

## 📚 Referências

- [IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
- [Broadcast Channel API](https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API)
- [Service Workers](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)
- [Operational Transformation](https://en.wikipedia.org/wiki/Operational_transformation)
- [CRDT - Conflict-free Replicated Data Types](https://crdt.tech/)

---

**Versão:** 1.0.0  
**Última atualização:** Março 2026
