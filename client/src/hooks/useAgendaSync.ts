import { useState, useEffect, useCallback } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { toast } from 'sonner';

export interface AgendaData {
  appointments: Array<{
    id: string;
    clientName: string;
    service: string;
    date: string;
    time: string;
    status: 'agendado' | 'confirmado' | 'cancelado' | 'concluído';
    paymentStatus?: string;
    value?: number;
    notes?: string;
  }>;
  clients: Array<{
    id: string;
    name: string;
    email: string;
    phone: string;
    observations?: string;
  }>;
  payments: Array<{
    id: string;
    appointmentId: string;
    amount: number;
    status: 'pendente' | 'confirmado' | 'cancelado';
    date: string;
  }>;
  // 👇 AQUI ESTÁ A GAVETA NOVA DO PERFIL!
  profile: {
    name: string;
    businessName: string;
    email: string;
    phone: string;
    avatar: string | null;
  };
  lastUpdated: number;
}

const initialData: AgendaData = {
  appointments: [],
  clients: [],
  payments: [],
  profile: {
    name: 'Giovani',
    businessName: 'Meu Negócio',
    email: '',
    phone: '',
    avatar: null
  },
  lastUpdated: Date.now(),
};

export function useAgendaSync(userId: string) {
  const [data, setData] = useState<AgendaData>(initialData);
  const [isSyncing, setIsSyncing] = useState(true);

  const docRef = doc(db, 'agendas', 'agenda_principal');

  useEffect(() => {
    setIsSyncing(true);
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        setData(docSnap.data() as AgendaData);
      } else {
        setDoc(docRef, initialData);
      }
      setIsSyncing(false);
    }, (error) => {
      console.error("Erro no Firebase:", error);
      toast.error("Erro ao conectar com o banco de dados");
      setIsSyncing(false);
    });

    return () => unsubscribe();
  }, []);

  const updateFirebase = async (newData: AgendaData) => {
    try {
      await setDoc(docRef, { ...newData, lastUpdated: Date.now() });
    } catch (error) {
      console.error("Erro ao salvar:", error);
      toast.error('Erro ao salvar no banco de dados');
    }
  };

  const addAppointment = useCallback((appointment: AgendaData['appointments'][0]) => {
    const newData = { ...data, appointments: [...data.appointments, appointment] };
    updateFirebase(newData);
    toast.success('Agendamento adicionado');
  }, [data]);

  const updateAppointment = useCallback((id: string, updates: Partial<AgendaData['appointments'][0]>) => {
    const newData = {
      ...data,
      appointments: data.appointments.map((apt) => apt.id === id ? { ...apt, ...updates } : apt)
    };
    updateFirebase(newData);
    toast.success('Agendamento atualizado');
  }, [data]);

  const removeAppointment = useCallback((id: string) => {
    const newData = { ...data, appointments: data.appointments.filter((apt) => apt.id !== id) };
    updateFirebase(newData);
    toast.success('Agendamento removido');
  }, [data]);

  const addClient = useCallback((client: AgendaData['clients'][0]) => {
    const newData = { ...data, clients: [...data.clients, client] };
    updateFirebase(newData);
    toast.success('Cliente adicionado');
  }, [data]);

  const updateClient = useCallback((id: string, updates: Partial<AgendaData['clients'][0]>) => {
    const newData = {
      ...data,
      clients: data.clients.map((c) => c.id === id ? { ...c, ...updates } : c)
    };
    updateFirebase(newData);
    toast.success('Cliente atualizado');
  }, [data]);

  const removeClient = useCallback((id: string) => {
    const newData = { ...data, clients: data.clients.filter((c) => c.id !== id) };
    updateFirebase(newData);
    toast.success('Cliente removido');
  }, [data]);

  const addPayment = useCallback((payment: AgendaData['payments'][0]) => {
    const newData = { ...data, payments: [...data.payments, payment] };
    updateFirebase(newData);
    toast.success('Pagamento registrado');
  }, [data]);

  const updatePayment = useCallback((id: string, updates: Partial<AgendaData['payments'][0]>) => {
    const newData = {
      ...data,
      payments: data.payments.map((p) => p.id === id ? { ...p, ...updates } : p)
    };
    updateFirebase(newData);
    toast.success('Pagamento atualizado');
  }, [data]);

  const removePayment = useCallback((id: string) => {
    const newData = { ...data, payments: data.payments.filter((p) => p.id !== id) };
    updateFirebase(newData);
    toast.success('Pagamento removido');
  }, [data]);

  // 👇 NOVA FUNÇÃO PARA SALVAR O PERFIL
  const updateProfile = useCallback((newProfile: AgendaData['profile']) => {
    const newData = { ...data, profile: newProfile };
    updateFirebase(newData);
    toast.success('Perfil atualizado com sucesso!');
  }, [data]);

  const forceSync = async () => {};
  const clearSync = async () => {};

  return {
    data,
    isSyncing,
    hasLocalChanges: false,
    lastSync: data.lastUpdated,
    version: 1,
    addAppointment, updateAppointment, removeAppointment,
    addClient, updateClient, removeClient,
    addPayment, updatePayment, removePayment,
    updateProfile, // Liberando a função para o site usar
    forceSync, clearSync
  };
}