# Guia de Implementação - Sistema de Sincronização no AgendaPro

## 🎯 Objetivo

Integrar o sistema de sincronização no AgendaPro existente para adicionar:
- Auto-save automático
- Sincronização em tempo real entre abas
- Suporte offline
- Resolução de conflitos
- Indicadores de status

---

## 📦 Arquivos Criados

```
client/src/
├── hooks/
│   ├── useSyncStore.ts          # Hook principal de sincronização
│   ├── useSyncBackend.ts        # Hook para sincronização com backend
│   └── useAgendaSync.ts         # Hook customizado para agenda
├── contexts/
│   └── SyncContext.tsx          # Context para acesso global
└── components/
    └── SyncStatus.tsx           # Componentes de UI para status
```

---

## 🔧 Passo 1: Integrar no App.tsx

Atualize o `App.tsx` para usar o SyncProvider:

```typescript
import { SyncProvider } from '@/contexts/SyncContext';
import { OfflineNotification } from '@/components/SyncStatus';

function App() {
  return (
    <ThemeProvider defaultTheme="light">
      <SyncProvider options={{
        key: 'agendapro_main',
        initialData: {},
      }}>
        <TooltipProvider>
          <Toaster />
          <OfflineNotification />
          <AgendaPro />
        </TooltipProvider>
      </SyncProvider>
    </ThemeProvider>
  );
}
```

---

## 🔧 Passo 2: Integrar no Dashboard

Adicione o indicador de sincronização no header:

```typescript
import { SyncStatus, UnsyncedChangesIndicator } from '@/components/SyncStatus';

export default function DashboardView() {
  return (
    <div>
      {/* Header */}
      <header className="flex justify-between items-center p-4">
        <h1>Dashboard</h1>
        <SyncStatus />
      </header>

      {/* Conteúdo */}
      <main>
        {/* Seu conteúdo aqui */}
      </main>

      {/* Indicador de alterações */}
      <UnsyncedChangesIndicator />
    </div>
  );
}
```

---

## 🔧 Passo 3: Usar useAgendaSync em Componentes

Substitua o gerenciamento de estado local por `useAgendaSync`:

### Antes (Estado Local)

```typescript
const [appointments, setAppointments] = useState([]);

const addAppointment = (apt) => {
  setAppointments([...appointments, apt]);
};
```

### Depois (Com Sincronização)

```typescript
import { useAgendaSync } from '@/hooks/useAgendaSync';

const agenda = useAgendaSync('user_123');

const addAppointment = (apt) => {
  agenda.addAppointment(apt);
  // Auto-save automático!
};

// Usar dados
const appointments = agenda.data.appointments;
```

---

## 💡 Exemplos de Integração

### Exemplo 1: Adicionar Agendamento com Auto-save

```typescript
import { useAgendaSync } from '@/hooks/useAgendaSync';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { nanoid } from 'nanoid';

export function NewAppointmentForm() {
  const agenda = useAgendaSync('user_123');
  const [clientName, setClientName] = useState('');
  const [service, setService] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    agenda.addAppointment({
      id: nanoid(),
      clientName,
      service,
      date,
      time,
      status: 'agendado',
    });

    // Limpa form
    setClientName('');
    setService('');
    setDate('');
    setTime('');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        placeholder="Nome do cliente"
        value={clientName}
        onChange={(e) => setClientName(e.target.value)}
      />
      <Input
        placeholder="Serviço"
        value={service}
        onChange={(e) => setService(e.target.value)}
      />
      <Input
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
      <Input
        type="time"
        value={time}
        onChange={(e) => setTime(e.target.value)}
      />
      
      <div className="flex gap-2">
        <Button type="submit">Agendar</Button>
        {agenda.hasLocalChanges && (
          <span className="text-sm text-yellow-600">Alterações não sincronizadas</span>
        )}
      </div>
    </form>
  );
}
```

### Exemplo 2: Lista de Agendamentos com Edição

```typescript
import { useAgendaSync } from '@/hooks/useAgendaSync';
import { Button } from '@/components/ui/button';

export function AppointmentsList() {
  const agenda = useAgendaSync('user_123');

  const handleStatusChange = (id: string, newStatus: string) => {
    agenda.updateAppointment(id, { status: newStatus as any });
  };

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza?')) {
      agenda.removeAppointment(id);
    }
  };

  return (
    <div className="space-y-4">
      {agenda.data.appointments.map((apt) => (
        <div key={apt.id} className="border p-4 rounded">
          <h3>{apt.clientName}</h3>
          <p>{apt.service} - {apt.date} {apt.time}</p>
          
          <select
            value={apt.status}
            onChange={(e) => handleStatusChange(apt.id, e.target.value)}
            className="mt-2 p-2 border rounded"
          >
            <option value="agendado">Agendado</option>
            <option value="confirmado">Confirmado</option>
            <option value="concluído">Concluído</option>
            <option value="cancelado">Cancelado</option>
          </select>

          <Button
            variant="destructive"
            size="sm"
            onClick={() => handleDelete(apt.id)}
            className="mt-2"
          >
            Deletar
          </Button>
        </div>
      ))}
    </div>
  );
}
```

### Exemplo 3: Backup e Restore

```typescript
import { useAgendaSync } from '@/hooks/useAgendaSync';
import { Button } from '@/components/ui/button';

export function BackupControls() {
  const agenda = useAgendaSync('user_123');

  const handleExport = () => {
    agenda.exportData();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      agenda.importData(file);
    }
  };

  return (
    <div className="space-y-4">
      <Button onClick={handleExport}>
        📥 Exportar Dados
      </Button>

      <label>
        <Button as="span">
          📤 Importar Dados
        </Button>
        <input
          type="file"
          accept=".json"
          onChange={handleImport}
          className="hidden"
        />
      </label>

      <div className="text-sm text-gray-600">
        <p>Última sincronização: {new Date(agenda.lastSync).toLocaleString()}</p>
        <p>Versão: {agenda.version}</p>
      </div>
    </div>
  );
}
```

---

## 🔌 Integração com Backend (Opcional)

Se você tem um backend, implemente o endpoint `/api/sync`:

### Node.js/Express

```typescript
import express from 'express';
import { verifyAuth } from './auth';

const app = express();

app.post('/api/sync', verifyAuth, async (req, res) => {
  const { userId, changes, timestamp } = req.body;

  try {
    // Salva mudanças no banco de dados
    for (const change of changes) {
      await db.collection('appointments').updateOne(
        { id: change.id, userId },
        {
          $set: {
            ...change.data,
            lastModified: new Date(change.timestamp),
            syncVersion: change.version,
          },
        },
        { upsert: true }
      );
    }

    res.json({
      success: true,
      synced: changes.map((c) => c.id),
      conflicts: [],
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
```

### Python/FastAPI

```python
from fastapi import FastAPI, Depends, HTTPException
from datetime import datetime

app = FastAPI()

@app.post("/api/sync")
async def sync_data(
    user_id: str,
    changes: list,
    timestamp: int,
    current_user = Depends(verify_auth)
):
    try:
        synced = []
        
        for change in changes:
            # Salva no banco de dados
            db.appointments.update_one(
                {"id": change["id"], "user_id": user_id},
                {
                    "$set": {
                        **change["data"],
                        "last_modified": datetime.fromtimestamp(change["timestamp"] / 1000),
                        "sync_version": change.get("version", 1),
                    }
                },
                upsert=True
            )
            synced.append(change["id"])
        
        return {
            "success": True,
            "synced": synced,
            "conflicts": []
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
```

---

## 🧪 Testando

### Teste 1: Auto-save

1. Abra o AgendaPro
2. Faça uma alteração (ex: adicione um agendamento)
3. Aguarde 2 segundos
4. Abra DevTools → Application → IndexedDB → AgendaProSync
5. Verifique se os dados foram salvos

### Teste 2: Sincronização entre Abas

1. Abra o AgendaPro em duas abas
2. Faça uma alteração na aba 1
3. Verifique se a aba 2 atualiza automaticamente

### Teste 3: Offline

1. Abra DevTools → Network
2. Marque "Offline"
3. Faça alterações no AgendaPro
4. Verifique se os dados são salvos localmente
5. Desmarque "Offline"
6. Verifique se sincroniza automaticamente

### Teste 4: Conflitos

1. Implemente sincronização com backend
2. Edite o mesmo item em dois dispositivos
3. Verifique se o conflito é resolvido corretamente

---

## 📊 Monitoramento

Adicione logs para monitorar a sincronização:

```typescript
const agenda = useAgendaSync('user_123');

// Monitore mudanças
useEffect(() => {
  console.log('Dados atualizados:', agenda.data);
  console.log('Alterações não sincronizadas:', agenda.hasLocalChanges);
  console.log('Última sincronização:', new Date(agenda.lastSync));
}, [agenda.data, agenda.hasLocalChanges, agenda.lastSync]);
```

---

## 🚀 Deploy

Quando estiver pronto para produção:

1. **Teste offline** — Use DevTools para simular desconexão
2. **Teste em múltiplos dispositivos** — Celular, tablet, desktop
3. **Implemente backend** — Se precisar de sincronização entre dispositivos
4. **Configure CORS** — Se backend está em domínio diferente
5. **Implemente autenticação** — Use JWT ou OAuth
6. **Configure HTTPS** — Necessário para Service Workers
7. **Implemente rate limiting** — No backend, para evitar spam

---

## 🔒 Segurança

1. **Valide dados no backend** — Nunca confie apenas no cliente
2. **Use HTTPS** — Sempre criptografe dados em trânsito
3. **Implemente autenticação** — Verifique identidade do usuário
4. **Implemente autorização** — Verifique se usuário pode acessar dados
5. **Sanitize dados** — Evite XSS e SQL injection
6. **Implemente rate limiting** — Evite DDoS
7. **Criptografe dados sensíveis** — No IndexedDB e em trânsito

---

## 📚 Próximos Passos

1. ✅ Implementar auto-save básico
2. ✅ Implementar sincronização entre abas
3. ⏳ Implementar sincronização com backend
4. ⏳ Implementar WebSocket para tempo real
5. ⏳ Implementar CRDT para merge automático
6. ⏳ Implementar compressão de dados
7. ⏳ Implementar versionamento de schema

---

**Versão:** 1.0.0  
**Última atualização:** Março 2026
