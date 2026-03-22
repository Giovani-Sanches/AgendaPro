// AgendaPro - Sistema de Agenda Profissional
// Design: Soft Pink Elegance & Dark Mode Ready

import { useAgendaSync } from '../hooks/useAgendaSync';
import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  LayoutDashboard, Calendar as CalendarIcon, Users, DollarSign,
  Settings, LogOut, Bell, User, Plus, Clock, Search,
  ChevronLeft, ChevronRight, ArrowUpRight, CheckCircle2, X, Edit2, Trash2, Smartphone,
  CalendarDays, MoreVertical, Filter, Menu, Moon, Sun
} from 'lucide-react';
import { toast } from 'sonner';

// --- DADOS INICIAIS ---
const TODAY = new Date().toISOString().split('T')[0];

// --- HELPERS ---
function getInitials(name: string) {
  return name ? name.charAt(0).toUpperCase() : 'U';
}

function formatDate(dateStr: string) {
  if (!dateStr) return '';
  return dateStr.split('-').reverse().join('/');
}

function formatCurrency(value: number) {
  if (value === undefined || value === null) return '0,00';
  return value.toFixed(2).replace('.', ',');
}

// --- STATUS BADGE ---
function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    'Confirmado': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
    'Concluído': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
    'Cancelado': 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300',
    'Agendado': 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
  };
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold ${styles[status] || 'bg-blue-100 text-blue-700'}`}>
      {status}
    </span>
  );
}

function PaymentBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    'Pago': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
    'Pendente': 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
    'Cancelado': 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300',
  };
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider mt-1 ${styles[status] || 'bg-slate-100 text-slate-500'}`}>
      {status}
    </span>
  );
}

// --- MODAL OVERLAY ---
const ModalOverlay = ({ children, onClose }: { children: React.ReactNode; onClose?: () => void }) => (
  <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
    <div className="bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden relative max-h-[90vh] flex flex-col border dark:border-slate-800">
      {onClose && (
        <button onClick={onClose} className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors z-10">
          <X className="w-5 h-5" />
        </button>
      )}
      {children}
    </div>
  </div>
);

// --- NAV ITEM ---
function NavItem({ icon, label, active, onClick }: { icon: React.ReactNode; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center w-full px-6 py-3.5 rounded-2xl transition-all duration-200 text-sm font-bold ${
        active
          ? 'bg-[#c882a4] text-white shadow-md shadow-pink-200 dark:shadow-none'
          : 'text-slate-500 dark:text-slate-400 hover:bg-[#fbcfe8]/40 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
      }`}
    >
      <span className="mr-3">{icon}</span>
      {label}
    </button>
  );
}

// --- KPI CARD ---
function KPICard({ title, value, icon, color, textValueColor = 'text-slate-800 dark:text-white' }: {
  title: string; value: string | number; icon: React.ReactNode; color: string; textValueColor?: string;
}) {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-pink-100 dark:border-slate-700 flex items-center justify-between">
      <div>
        <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">{title}</p>
        <p className={`text-2xl font-black ${textValueColor}`}>{value}</p>
      </div>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color} dark:bg-opacity-20`}>
        {icon}
      </div>
    </div>
  );
}

// --- DASHBOARD VIEW ---
function DashboardView({ appointments, clients, onNewAppt, onNewClient }: {
  appointments: any[]; clients: any[]; onNewAppt: (data?: any)=> void; onNewClient: () => void;
}) {
  const totalReceita = appointments.filter(a => a.status?.toLowerCase() !== 'cancelado').reduce((acc, curr) => acc + curr.value, 0);
  const todayAppts = appointments.filter(a => a.date === TODAY && a.status?.toLowerCase() !== 'cancelado');

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-300">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard title="TOTAL CLIENTES" value={clients.length} icon={<Users className="w-5 h-5 text-[#c882a4] dark:text-pink-400" />} color="bg-pink-100/50" />
        <KPICard title="AGENDAMENTOS" value={appointments.length} icon={<CalendarIcon className="w-5 h-5 text-[#c882a4] dark:text-pink-400" />} color="bg-pink-100/50" />
        <KPICard title="RECEITA TOTAL" value={`R$ ${formatCurrency(totalReceita)}`} icon={<DollarSign className="w-5 h-5 text-emerald-500" />} color="bg-emerald-50" />
        <KPICard title="PARA HOJE" value={`${todayAppts.length} sessões`} icon={<Clock className="w-5 h-5 text-purple-500" />} color="bg-purple-50" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm border border-pink-100 dark:border-slate-700">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold flex items-center text-slate-800 dark:text-white">
              <CalendarIcon className="w-5 h-5 mr-2 text-[#c882a4]" /> Próximos da Agenda
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-700 text-xs font-bold text-slate-400 uppercase tracking-wider">
                  <th className="pb-4 font-semibold">Cliente</th>
                  <th className="pb-4 font-semibold">Serviço</th>
                  <th className="pb-4 font-semibold">Data</th>
                  <th className="pb-4 font-semibold">Horário</th>
                  <th className="pb-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
                {appointments.slice().reverse().map((appt) => (
                  <tr key={appt.id} className="hover:bg-pink-50/30 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="py-4 font-bold text-slate-700 dark:text-slate-200">{appt.clientName}</td>
                    <td className="py-4 text-sm text-slate-500 dark:text-slate-400">{appt.service}</td>
                    <td className="py-4 text-sm text-slate-500 dark:text-slate-400">{formatDate(appt.date)}</td>
                    <td className="py-4 text-sm font-bold text-slate-700 dark:text-slate-200">{appt.time}</td>
                    <td className="py-4"><StatusBadge status={appt.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm border border-pink-100 dark:border-slate-700 h-fit">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-6">Acesso Rápido</h2>
          <div className="space-y-4">
            <button onClick={() => onNewAppt()} className="w-full bg-[#ebd5e2] hover:bg-[#dfc4d3] dark:bg-[#c882a4]/20 dark:hover:bg-[#c882a4]/30 text-[#864b6b] dark:text-[#f4aecf] font-bold py-3.5 rounded-xl flex items-center justify-center transition-colors">
              <Plus className="w-5 h-5 mr-2" /> Novo Agendamento
            </button>
            <button onClick={onNewClient} className="w-full bg-white dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 hover:border-pink-200 dark:hover:border-slate-600 hover:bg-pink-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold py-3.5 rounded-xl flex items-center justify-center transition-colors">
              <Users className="w-5 h-5 mr-2" /> Novo Cliente
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- AGENDA VIEW ---
function AgendaView({ appointments, onNewAppt, onApptClick }: {
  appointments: any[]; onNewAppt: (data?: any) => void; onApptClick: (appt: any) => void;
}) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };
  const goToday = () => { setViewMonth(now.getMonth()); setViewYear(now.getFullYear()); };

  const monthStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;

  const cells: (number | null)[] = [...Array(firstDayOfMonth).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="max-w-6xl mx-auto animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-8 gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-white mb-1">{monthNames[viewMonth]} de {viewYear}</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Controle total dos seus horários.</p>
        </div>
        <div className="flex flex-wrap gap-3 items-center w-full sm:w-auto">
          <div className="flex bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-pink-100 dark:border-slate-700 p-1">
            <button onClick={prevMonth} className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-pink-50 dark:hover:bg-slate-700 transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={goToday} className="px-4 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors">
              Hoje
            </button>
            <button onClick={nextMonth} className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-pink-50 dark:hover:bg-slate-700 transition-colors">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <button onClick={() => onNewAppt()} className="flex-1 sm:flex-none bg-[#c882a4] hover:bg-[#b56e90] text-white px-6 py-2.5 rounded-xl font-bold flex items-center justify-center transition-colors shadow-sm text-sm">
            <Plus className="w-4 h-4 mr-2" /> Agendar
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-pink-100 dark:border-slate-700 overflow-hidden overflow-x-auto">
        <div className="min-w-[600px]">
          <div className="grid grid-cols-7 border-b border-pink-50 dark:border-slate-700 bg-[#fff5f8] dark:bg-slate-800/50">
            {['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'].map(d => (
              <div key={d} className="py-4 text-center text-xs font-black text-[#b56e90] dark:text-[#f4aecf] uppercase tracking-widest">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7" style={{ gridTemplateRows: `repeat(${cells.length / 7}, minmax(100px, auto))` }}>
            {cells.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="border-r border-b border-pink-50 dark:border-slate-700 bg-slate-50/30 dark:bg-slate-800/20" />;
              }
              const dateStr = `${monthStr}-${String(day).padStart(2, '0')}`;
              const dayAppts = appointments.filter(a => a.date === dateStr && a.status?.toLowerCase() !== 'cancelado');
              const isToday = dateStr === TODAY;
              return (
                <div
                  key={day}
                  onClick={() => onNewAppt(dateStr)}
                  className={`min-h-[100px] sm:min-h-[120px] p-1 sm:p-2 border-r border-b border-pink-50 dark:border-slate-700 relative cursor-pointer hover:bg-pink-50/50 dark:hover:bg-slate-700/50 transition-colors ${isToday ? 'bg-[#fff5f8] dark:bg-slate-700/30' : ''}`}
                >
                  <span className={`text-xs sm:text-sm font-bold w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center rounded-full mt-1 ml-1 ${isToday ? 'bg-[#c882a4] text-white shadow-md' : 'text-slate-400 dark:text-slate-500'}`}>
                    {day}
                  </span>
                  <div className="mt-1 sm:mt-2 space-y-1 sm:space-y-1.5 px-1">
                    {dayAppts.map(appt => (
                      <div
                        key={appt.id}
                        onClick={(e) => { e.stopPropagation(); onApptClick(appt); }}
                        className="bg-[#fce7f3] dark:bg-[#9d174d]/20 border border-[#fbcfe8] dark:border-[#9d174d]/30 text-[#9d174d] dark:text-[#fbcfe8] text-[10px] sm:text-xs py-1 sm:py-1.5 px-1 sm:px-2 rounded-md sm:rounded-lg truncate hover:bg-[#fbcfe8] dark:hover:bg-[#9d174d]/40 transition-colors font-medium shadow-sm"
                      >
                        <span className="font-bold opacity-70 mr-1">{appt.time}</span>
                        <span className="hidden sm:inline">{appt.clientName}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// --- CLIENTES VIEW ---
function ClientesView({ clients, onNewClient, onClientClick }: {
  clients: any[]; onNewClient: () => void; onClientClick: (c: any) => void;
}) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.phone.includes(searchTerm)
  );

  return (
    <div className="max-w-6xl mx-auto animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-8 gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-white mb-1">Meus Clientes</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Gerencie sua base de contatos.</p>
        </div>
        <button onClick={onNewClient} className="w-full sm:w-auto bg-[#c882a4] hover:bg-[#b56e90] text-white px-6 py-2.5 rounded-xl font-bold flex items-center justify-center transition-colors shadow-sm text-sm">
          <Plus className="w-4 h-4 mr-2" /> Novo Cliente
        </button>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-pink-100 dark:border-slate-700 p-2 flex items-center mb-8">
        <Search className="w-5 h-5 text-slate-300 dark:text-slate-500 ml-3" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Buscar cliente por nome, email ou telefone..."
          className="w-full p-3 outline-none text-slate-700 dark:text-slate-200 bg-transparent text-sm font-medium placeholder:text-slate-300 dark:placeholder:text-slate-600"
        />
      </div>

      {filteredClients.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-3xl border border-pink-50 dark:border-slate-700">
          <p className="text-slate-400 dark:text-slate-500 font-medium">Nenhum cliente encontrado com esse termo.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClients.slice().reverse().map(client => (
            <div key={client.id} className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-pink-100 dark:border-slate-700 hover:shadow-md transition-shadow relative">
              <div className="flex items-start">
                <div className="w-14 h-14 bg-[#fdebf3] dark:bg-pink-900/30 text-[#c882a4] dark:text-pink-400 font-black text-xl flex items-center justify-center rounded-2xl mr-4 shrink-0">
                  {client.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <h3 className="text-base font-bold text-slate-800 dark:text-white truncate pr-2">{client.name}</h3>
                    <button onClick={() => onClientClick(client)} className="text-slate-300 dark:text-slate-600 hover:text-slate-500 shrink-0">
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{client.email}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center mt-2">
                    <Smartphone className="w-3.5 h-3.5 mr-1.5 text-slate-400" /> {client.phone}
                  </p>
                </div>
              </div>
              <div className="flex justify-between items-center mt-6 pt-4 border-t border-slate-50 dark:border-slate-700/50">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">DESDE {client.since}</span>
                <button onClick={() => onClientClick(client)} className="text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-[#c882a4] dark:hover:text-pink-400 transition-colors">
                  Ver Perfil
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- FINANCEIRO VIEW ---
function FinanceiroView({ appointments, onExport, onConfirmPayment, onAdjustPayment, onRevertPayment }: {
  appointments: any[];
  onExport: (data: any[]) => void;
  onConfirmPayment: (id: number) => void;
  onAdjustPayment: (appt: any) => void;
  onRevertPayment: (id: number) => void;
}) {
  const [filter, setFilter] = useState('todos');
  const [customDate, setCustomDate] = useState('');

  const filteredAppointments = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfToday.getDate() - now.getDay());
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);

    return appointments.filter(a => {
      if (filter === 'todos') return true;
      
      const [year, month, day] = a.date.split('-').map(Number);
      const apptDate = new Date(year, month - 1, day);
      
      if (filter === 'dia') return apptDate.getTime() === startOfToday.getTime();
      if (filter === 'semana') return apptDate >= startOfWeek && apptDate <= endOfWeek;
      if (filter === 'mes') return apptDate.getMonth() === now.getMonth() && apptDate.getFullYear() === now.getFullYear();
      if (filter === 'ano') return apptDate.getFullYear() === now.getFullYear();
      if (filter === 'dataEspecifica' && customDate) {
        return a.date === customDate;
      }
      return true;
    });
  }, [appointments, filter, customDate]);

  const totalRecebido = filteredAppointments.filter(a => a.paymentStatus === 'Pago' && a.status?.toLowerCase() !== 'cancelado').reduce((acc, curr) => acc + curr.value, 0);
  const aReceber = filteredAppointments.filter(a => a.paymentStatus === 'Pendente' && a.status?.toLowerCase() !== 'cancelado').reduce((acc, curr) => acc + curr.value, 0);
  const pagosQtd = filteredAppointments.filter(a => a.paymentStatus === 'Pago' && a.status?.toLowerCase() !== 'cancelado').length;

  return (
    <div className="max-w-6xl mx-auto animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-white mb-1">Fluxo Financeiro</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Acompanhe as suas receitas e pagamentos.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Filter className="w-4 h-4 text-[#c882a4] absolute left-3 top-3" />
            <select
              value={filter}
              onChange={e => setFilter(e.target.value)}
              className="w-full bg-white dark:bg-slate-800 border border-pink-100 dark:border-slate-700 text-slate-600 dark:text-slate-200 pl-9 pr-8 py-2.5 rounded-xl outline-none focus:border-[#d98cb3] text-sm font-bold shadow-sm appearance-none cursor-pointer"
            >
              <option value="todos">Todo o período</option>
              <option value="dia">Hoje</option>
              <option value="semana">Esta Semana</option>
              <option value="mes">Este Mês</option>
              <option value="ano">Este Ano</option>
              <option value="dataEspecifica">Data Específica</option>
            </select>
          </div>
          
          {filter === 'dataEspecifica' && (
            <input 
              type="date" 
              value={customDate} 
              onChange={e => setCustomDate(e.target.value)}
              className="bg-white dark:bg-slate-800 border border-pink-100 dark:border-slate-700 text-slate-600 dark:text-slate-200 px-3 py-2.5 rounded-xl outline-none text-sm shadow-sm"
            />
          )}

          <button onClick={() => onExport(filteredAppointments)} className="w-full sm:w-auto bg-[#ebd5e2] dark:bg-[#c882a4]/20 hover:bg-[#dfc4d3] text-[#864b6b] dark:text-[#f4aecf] px-6 py-2.5 rounded-xl font-bold transition-colors shadow-sm text-sm">
            Exportar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-emerald-100 dark:border-emerald-900/50 flex items-center justify-between border-l-4 border-l-emerald-400">
          <div>
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">TOTAL RECEBIDO</p>
            <p className="text-2xl font-black text-slate-800 dark:text-white">R$ {formatCurrency(totalRecebido)}</p>
          </div>
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-emerald-50 dark:bg-emerald-500/10">
            <ArrowUpRight className="w-5 h-5 text-emerald-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-amber-100 dark:border-amber-900/50 flex items-center justify-between border-l-4 border-l-amber-400">
          <div>
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">A RECEBER</p>
            <p className="text-2xl font-black text-slate-800 dark:text-white">R$ {formatCurrency(aReceber)}</p>
          </div>
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-amber-50 dark:bg-amber-500/10">
            <Clock className="w-5 h-5 text-amber-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-pink-100 dark:border-pink-900/50 flex items-center justify-between border-l-4 border-l-pink-400">
          <div>
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">SERVIÇOS PAGOS</p>
            <p className="text-2xl font-black text-slate-800 dark:text-white">{pagosQtd}</p>
          </div>
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-pink-50 dark:bg-pink-500/10">
            <CheckCircle2 className="w-5 h-5 text-[#c882a4]" />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm border border-pink-100 dark:border-slate-700 overflow-hidden">
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-6">Histórico de Transações</h2>
        <div className="space-y-4 overflow-x-auto min-w-full">
          {filteredAppointments.length === 0 ? (
            <p className="py-8 text-center text-slate-400 dark:text-slate-500 font-medium text-sm">
              Nenhuma transação encontrada para este período.
            </p>
          ) : (
            <div className="min-w-[600px]">
              {filteredAppointments.slice().reverse().map((appt) => (
                <div key={appt.id} className="flex items-center justify-between py-4 border-b border-slate-100 dark:border-slate-700/50 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors px-2 rounded-xl gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-[#c882a4] text-white flex items-center justify-center font-bold text-lg shrink-0 shadow-sm">
                      {appt.clientName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-200 text-base">{appt.clientName}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{appt.service} &bull; {formatDate(appt.date)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6 sm:gap-8">
                    <div className="text-right">
                      <p className="font-bold text-slate-800 dark:text-slate-200 text-base">R$ {formatCurrency(appt.value)}</p>
                      <PaymentBadge status={appt.paymentStatus} />
                    </div>
                    <div className="flex gap-2 justify-end w-40">
                      {appt.paymentStatus === 'Pendente' && appt.status?.toLowerCase() !== 'cancelado' && (
                        <button onClick={() => onConfirmPayment(appt.id)} className="bg-[#1ea446] hover:bg-[#146c2e] text-white text-xs px-4 py-2.5 rounded-lg font-bold transition-colors">
                          Confirmar
                        </button>
                      )}
                      {appt.paymentStatus === 'Pago' && (
                        <>
                          <button onClick={() => onAdjustPayment(appt)} className="bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-200 text-xs px-3 py-2.5 rounded-lg font-bold transition-colors">
                            Ajustar
                          </button>
                          <button onClick={() => onRevertPayment(appt.id)} className="bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/30 hover:bg-orange-100 dark:hover:bg-orange-500/20 text-orange-600 dark:text-orange-400 text-xs px-3 py-2.5 rounded-lg font-bold transition-colors">
                            Reverter
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// --- CONFIGURAÇÕES VIEW ---
function ConfiguracoesView({ profile, onSave }: { profile: any; onSave: (p: any) => void }) {
  const [formData, setFormData] = useState(profile);

  useEffect(() => { setFormData(profile); }, [profile]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev: any) => ({ ...prev, avatar: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="max-w-3xl mx-auto animate-in fade-in duration-300">
      <div className="mb-8">
        <h2 className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-white mb-1">Configurações</h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm">Gerencie o seu perfil profissional.</p>
      </div>
      
      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-pink-100 dark:border-slate-700 p-6 sm:p-8">
        <h3 className="text-base font-bold text-slate-800 dark:text-white mb-6 border-b border-slate-50 dark:border-slate-700/50 pb-4 flex items-center">
          <User className="w-4 h-4 mr-2 text-slate-400 dark:text-slate-500" /> Detalhes do Perfil
        </h3>
        <div className="flex flex-col sm:flex-row items-center sm:items-start mb-8 gap-6">
          <div className="w-24 h-24 sm:w-20 sm:h-20 bg-[#a66a87] rounded-full flex items-center justify-center text-white text-3xl sm:text-2xl font-black shadow-md overflow-hidden shrink-0">
            {formData.avatar ? (
              <img src={formData.avatar} alt="Perfil" className="w-full h-full object-cover" />
            ) : (
              formData.name ? formData.name.charAt(0).toUpperCase() : 'U'
            )}
          </div>
          <div className="text-center sm:text-left">
            <label className="bg-[#ebd5e2] hover:bg-[#dfc4d3] dark:bg-[#c882a4]/20 dark:hover:bg-[#c882a4]/30 text-[#864b6b] dark:text-[#f4aecf] px-4 py-2 rounded-xl font-bold transition-colors text-xs mb-2 cursor-pointer inline-block">
              Alterar Foto
              <input type="file" accept="image/png, image/jpeg, image/gif" className="hidden" onChange={handleImageUpload} />
            </label>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider mt-1">JPG, GIF ou PNG. Máx. 2MB.</p>
          </div>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onSave(formData); toast.success('Perfil salvo com sucesso!'); }}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Nome Completo</label>
              <input type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full bg-transparent border border-slate-200 dark:border-slate-600 rounded-xl p-3 outline-none focus:border-[#d98cb3] dark:focus:border-pink-400 focus:ring-1 focus:ring-[#d98cb3] transition-all text-sm text-slate-700 dark:text-slate-200" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Nome do Estabelecimento</label>
              <input type="text" value={formData.businessName} onChange={e => setFormData({ ...formData, businessName: e.target.value })} className="w-full bg-transparent border border-slate-200 dark:border-slate-600 rounded-xl p-3 outline-none focus:border-[#d98cb3] dark:focus:border-pink-400 focus:ring-1 focus:ring-[#d98cb3] transition-all text-sm text-slate-700 dark:text-slate-200" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">E-mail Profissional</label>
              <input type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} className="w-full bg-transparent border border-slate-200 dark:border-slate-600 rounded-xl p-3 outline-none focus:border-[#d98cb3] dark:focus:border-pink-400 focus:ring-1 focus:ring-[#d98cb3] transition-all text-sm text-slate-700 dark:text-slate-200" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Telefone / WhatsApp</label>
              <input type="text" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="w-full bg-transparent border border-slate-200 dark:border-slate-600 rounded-xl p-3 outline-none focus:border-[#d98cb3] dark:focus:border-pink-400 focus:ring-1 focus:ring-[#d98cb3] transition-all text-sm text-slate-700 dark:text-slate-200" />
            </div>
          </div>
          <div className="flex justify-end pt-4 border-t border-slate-50 dark:border-slate-700/50">
            <button type="submit" className="w-full sm:w-auto bg-[#a66a87] hover:bg-[#864b6b] text-white px-8 py-3 rounded-xl font-bold transition-colors shadow-md text-sm mt-4 sm:mt-0">
              Salvar Alterações
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// --- MODALS ---

function NewAppointmentModal({ onClose, onSave, initialDate, clients }: { onClose: () => void; onSave: any; initialDate?: string; clients: any[] }) {
  const [clientSearch, setClientSearch] = useState('');
  
  const [formData, setFormData] = useState({
    client: '',
    service: '',
    date: initialDate || '',
    time: '',
    value: ''
  });
  
  const [clientError, setClientError] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const filteredClients = clients.filter(c =>
    c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
    c.phone.includes(clientSearch)
  );

  const handleSelectClient = (c: any) => {
    setFormData({ ...formData, client: c.id });
    setClientSearch(c.name);
    setIsDropdownOpen(false);
    setClientError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.client) {
      setClientError('Por favor, procure e selecione um cliente da lista.');
      return;
    }
    onSave({
      clientId: formData.client,
      clientName: clients.find(c => c.id == formData.client)?.name || 'Desconhecido',
      service: formData.service,
      date: formData.date,
      time: formData.time,
      value: parseFloat(formData.value)
    });
  };

  return (
    <ModalOverlay onClose={onClose}>
      <div className="p-6 sm:p-8 pb-4 sm:pb-6 border-b border-slate-50 dark:border-slate-800 shrink-0">
        <h2 className="text-xl font-black text-slate-800 dark:text-white">Novo Agendamento</h2>
      </div>
      <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
        <div className="p-6 sm:p-8 py-6 space-y-5">
          <div className="relative">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Buscar Cliente</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-slate-400" />
              </div>
              <input
                type="text"
                placeholder="Digite o nome ou telefone..."
                className={`w-full bg-transparent pl-9 pr-3 py-3 border ${clientError ? 'border-red-400' : 'border-slate-200 dark:border-slate-700 focus:border-[#d98cb3]'} rounded-xl outline-none focus:ring-1 focus:ring-[#d98cb3] text-sm text-slate-700 dark:text-slate-200`}
                value={clientSearch}
                onChange={(e) => {
                  setClientSearch(e.target.value);
                  setIsDropdownOpen(true);
                  if (formData.client) setFormData({ ...formData, client: '' });
                  setClientError('');
                }}
                onFocus={() => setIsDropdownOpen(true)}
                onBlur={() => setTimeout(() => setIsDropdownOpen(false), 150)}
              />
            </div>
            {clientError && <p className="text-xs text-red-500 mt-1 font-medium">{clientError}</p>}
            {isDropdownOpen && (
              <div className="absolute z-20 w-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg max-h-48 overflow-auto">
                {filteredClients.length > 0 ? (
                  filteredClients.map(c => (
                    <div
                      key={c.id}
                      className="px-4 py-3 hover:bg-pink-50 dark:hover:bg-slate-700 cursor-pointer flex justify-between items-center border-b border-slate-50 dark:border-slate-700/50 last:border-0"
                      onMouseDown={() => handleSelectClient(c)}
                    >
                      <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{c.name}</span>
                      <span className="text-xs text-slate-400">{c.phone}</span>
                    </div>
                  ))
                ) : (
                  <div className="px-4 py-3 text-sm text-slate-400 text-center">Nenhum cliente encontrado</div>
                )}
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Serviço</label>
            <input required type="text" placeholder="Ex: Limpeza de Pele"
              className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-[#d98cb3] focus:ring-1 focus:ring-[#d98cb3] text-sm dark:text-slate-200"
              value={formData.service} onChange={e => setFormData({ ...formData, service: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Data</label>
              <input required type="date"
                className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-[#d98cb3] focus:ring-1 focus:ring-[#d98cb3] text-sm text-slate-700 dark:text-slate-200"
                value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Horário</label>
              <input required type="time"
                className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-[#d98cb3] focus:ring-1 focus:ring-[#d98cb3] text-sm text-slate-700 dark:text-slate-200"
                value={formData.time} onChange={e => setFormData({ ...formData, time: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Valor (R$)</label>
            <input required type="number" step="0.01" placeholder="150.00"
              className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-[#d98cb3] focus:ring-1 focus:ring-[#d98cb3] text-sm dark:text-slate-200"
              value={formData.value} onChange={e => setFormData({ ...formData, value: e.target.value })} />
          </div>
        </div>
        <div className="p-6 bg-slate-50 dark:bg-slate-800/50 flex space-x-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border border-slate-200 dark:border-slate-600 text-sm w-1/2">
            Cancelar
          </button>
          <button type="submit" className="bg-[#c882a4] hover:bg-[#b56e90] text-white px-6 py-3 rounded-xl font-bold transition-colors shadow-md text-sm w-1/2">
            Confirmar
          </button>
        </div>
      </form>
    </ModalOverlay>
  );
}

function NewClientModal({ onClose, onSave }: { onClose: () => void; onSave: (c: any) => void }) {
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', birthDate: '', notes: '' });

  return (
    <ModalOverlay onClose={onClose}>
      <div className="p-6 sm:p-8 pb-4 sm:pb-6 border-b border-slate-50 dark:border-slate-800 shrink-0">
        <h2 className="text-xl font-black text-slate-800 dark:text-white">Novo Cliente</h2>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); onSave(formData); }} className="overflow-y-auto flex-1">
        <div className="p-6 sm:p-8 py-6 space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Nome Completo</label>
            <input required type="text" placeholder="Ex: Maria Oliveira"
              className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-[#d98cb3] focus:ring-1 focus:ring-[#d98cb3] text-sm dark:text-slate-200"
              value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">E-mail</label>
            <input type="email" placeholder="maria@email.com"
              className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-[#d98cb3] focus:ring-1 focus:ring-[#d98cb3] text-sm dark:text-slate-200"
              value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Telefone</label>
              <input required type="text" placeholder="(11) 90000-0000"
                className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-[#d98cb3] focus:ring-1 focus:ring-[#d98cb3] text-sm dark:text-slate-200"
                value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Nascimento (Opcional)</label>
              <input type="date"
                className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-[#d98cb3] focus:ring-1 focus:ring-[#d98cb3] text-sm text-slate-700 dark:text-slate-200"
                value={formData.birthDate} onChange={e => setFormData({ ...formData, birthDate: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Observações (Opcional)</label>
            <input type="text" placeholder="Alergias, preferências..."
              className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-[#d98cb3] focus:ring-1 focus:ring-[#d98cb3] text-sm dark:text-slate-200"
              value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} />
          </div>
        </div>
        <div className="p-6 bg-slate-50 dark:bg-slate-800/50 flex space-x-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border border-slate-200 dark:border-slate-600 text-sm w-1/2">
            Cancelar
          </button>
          <button type="submit" className="bg-[#c882a4] hover:bg-[#b56e90] text-white px-6 py-3 rounded-xl font-bold transition-colors shadow-md text-sm w-1/2">
            Salvar Cliente
          </button>
        </div>
      </form>
    </ModalOverlay>
  );
}

function ClientModal({ client, appointments, onClose, onDelete, onUpdate }: {
  client: any; appointments: any[]; onClose: () => void; onDelete: () => void; onUpdate: (c: any) => void;
}) {
  const clientAppointments = appointments.filter(a => a.clientId === client.id);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ ...client, birthDate: client.birthDate || '' });

  if (isEditing) {
    return (
      <ModalOverlay onClose={onClose}>
        <div className="p-6 sm:p-8 pb-4 sm:pb-6 border-b border-slate-50 dark:border-slate-800 shrink-0">
          <h2 className="text-xl font-black text-slate-800 dark:text-white">Editar Cliente</h2>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onUpdate(formData); setIsEditing(false); toast.success('Cliente atualizado!'); }} className="overflow-y-auto flex-1">
          <div className="p-6 sm:p-8 py-6 space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Nome Completo</label>
              <input required type="text"
                className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-[#d98cb3] focus:ring-1 focus:ring-[#d98cb3] text-sm dark:text-slate-200"
                value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">E-mail</label>
              <input type="email"
                className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-[#d98cb3] focus:ring-1 focus:ring-[#d98cb3] text-sm dark:text-slate-200"
                value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Telefone</label>
                <input required type="text"
                  className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-[#d98cb3] focus:ring-1 focus:ring-[#d98cb3] text-sm dark:text-slate-200"
                  value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Nascimento</label>
                <input type="date"
                  className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-[#d98cb3] focus:ring-1 focus:ring-[#d98cb3] text-sm text-slate-700 dark:text-slate-200"
                  value={formData.birthDate} onChange={e => setFormData({ ...formData, birthDate: e.target.value })} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Observações (Opcional)</label>
              <input type="text"
                className="w-full bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-[#d98cb3] focus:ring-1 focus:ring-[#d98cb3] text-sm dark:text-slate-200"
                value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} />
            </div>
          </div>
          <div className="p-6 bg-slate-50 dark:bg-slate-800/50 flex space-x-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
            <button type="button" onClick={() => setIsEditing(false)} className="px-6 py-3 rounded-xl font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border border-slate-200 dark:border-slate-600 text-sm w-1/2">
              Cancelar
            </button>
            <button type="submit" className="bg-[#c882a4] hover:bg-[#b56e90] text-white px-6 py-3 rounded-xl font-bold transition-colors shadow-md text-sm w-1/2">
              Salvar Alterações
            </button>
          </div>
        </form>
      </ModalOverlay>
    );
  }

  return (
    <ModalOverlay onClose={onClose}>
      <div className="p-6 sm:p-8 overflow-y-auto flex-1">
        <div className="flex items-center mb-8">
          <div className="w-16 h-16 bg-[#fdebf3] dark:bg-pink-900/30 text-[#c882a4] dark:text-pink-400 font-black text-2xl flex items-center justify-center rounded-2xl mr-4">
            {client.name.charAt(0)}
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-800 dark:text-white flex items-center">
              {client.name}
              <Edit2 onClick={() => setIsEditing(true)} className="w-4 h-4 text-pink-300 ml-2 cursor-pointer hover:text-pink-500 transition-colors" />
            </h2>
            <p className="text-xs text-slate-400 dark:text-slate-500 font-medium mt-1">Cliente desde {client.since}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div>
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Telefone</p>
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200 truncate">{client.phone}</p>
          </div>
          <div className="col-span-2">
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">E-mail</p>
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200 truncate">{client.email || '—'}</p>
          </div>
          <div className="col-span-3">
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Data de Nascimento</p>
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200 truncate">{client.birthDate ? formatDate(client.birthDate) : 'Não informada'}</p>
          </div>
        </div>
        <div className="mb-8">
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Observações</p>
          <div className="bg-[#fcfafb] dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-300 min-h-[60px]">
            {client.notes || 'Nenhuma observação registrada.'}
          </div>
        </div>
        <div>
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Histórico Recente</p>
          <div className="space-y-3 max-h-[150px] overflow-y-auto pr-2">
            {clientAppointments.length > 0 ? clientAppointments.slice().reverse().map(appt => (
              <div key={appt.id} className="p-4 border border-pink-100 dark:border-slate-700 rounded-2xl bg-white dark:bg-slate-800 flex justify-between items-center shadow-sm">
                <div>
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-1">{appt.service}</p>
                  <p className="text-xs font-medium text-slate-400 dark:text-slate-500">{formatDate(appt.date)} às {appt.time}</p>
                </div>
                <StatusBadge status={appt.status} />
              </div>
            )) : (
              <p className="text-sm text-slate-400 italic">Nenhum agendamento encontrado.</p>
            )}
          </div>
        </div>
      </div>
      <div className="p-6 bg-slate-50 dark:bg-slate-800/50 flex space-x-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
        <button onClick={() => { if (window.confirm('Excluir este cliente?')) onDelete(); }} className="px-6 py-3 rounded-xl font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors flex items-center justify-center text-sm w-1/2">
          <Trash2 className="w-4 h-4 mr-2" /> Excluir
        </button>
        <button onClick={onClose} className="bg-[#ebd5e2] dark:bg-[#c882a4]/20 hover:bg-[#dfc4d3] dark:hover:bg-[#c882a4]/30 text-[#864b6b] dark:text-[#f4aecf] px-6 py-3 rounded-xl font-bold transition-colors text-sm w-1/2">
          Fechar
        </button>
      </div>
    </ModalOverlay>
  );
}

function AppointmentDetailsModal({ appointment, onClose, onCancel, onConfirmStatus, onWhatsApp }: { appointment: any; onClose: () => void; onCancel: () => void; onConfirmStatus: () => void; onWhatsApp: any }) {
  return (
    <ModalOverlay onClose={onClose}>
      <div className="p-6 sm:p-8 pb-4 sm:pb-6 border-b border-slate-50 dark:border-slate-800 shrink-0 flex justify-between items-center">
        <h2 className="text-xl font-black text-slate-800 dark:text-white">Detalhes da Sessão</h2>
        <StatusBadge status={appointment.status} />
      </div>
      <div className="p-6 sm:p-8 py-6 space-y-6 overflow-y-auto flex-1">
        <div>
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Cliente</p>
          <p className="text-base font-bold text-slate-700 dark:text-slate-200">{appointment.clientName}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Serviço</p>
          <p className="text-base font-medium text-slate-600 dark:text-slate-300">{appointment.service}</p>
        </div>
        <div className="grid grid-cols-2 gap-6">
          <div>
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Data</p>
            <p className="text-base font-medium text-slate-600 dark:text-slate-300">{formatDate(appointment.date)}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Horário</p>
            <p className="text-base font-medium text-slate-600 dark:text-slate-300">{appointment.time}</p>
          </div>
        </div>
        <div>
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Valor Combinado</p>
          <p className="text-base font-bold text-slate-800 dark:text-white">R$ {formatCurrency(appointment.value)}</p>
        </div>
      </div>
      
      {/* AREA DE AÇÕES NO RODAPÉ */}
      <div className="p-6 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 shrink-0 space-y-3 sm:space-y-4">
        
        {/* BOTÃO NOVO DE CONFIRMAR SESSÃO */}
        {appointment.status === 'Agendado' && (
          <button
            onClick={onConfirmStatus}
            className="w-full px-6 py-3.5 rounded-xl font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-500/10 transition-colors flex items-center justify-center border border-blue-200 dark:border-blue-500/30 text-sm bg-blue-50 dark:bg-transparent"
          >
            <CheckCircle2 className="w-4 h-4 mr-2" /> Confirmar Horário
          </button>
        )}

        {appointment.status?.toLowerCase() !== 'cancelado' && (
          <button
            onClick={() => { if (window.confirm('Cancelar esta sessão?')) onCancel(); }}
            className="w-full px-6 py-3.5 rounded-xl font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors flex items-center justify-center border border-red-100 dark:border-red-500/30 text-sm"
          >
            <Trash2 className="w-4 h-4 mr-2" /> Cancelar Sessão
          </button>
        )}

        {/* BOTÕES DO WHATSAPP */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            onClick={() => onWhatsApp('confirmacao', appointment)}
            className="flex-1 bg-[#25D366] text-white py-3 rounded-xl hover:bg-[#1EBE5D] transition-colors font-bold text-sm shadow-sm flex justify-center items-center"
          >
            Confirmar (Whats)
          </button>
          
          <button
            onClick={() => onWhatsApp('lembrete', appointment)}
            className="flex-1 bg-[#128C7E] text-white py-3 rounded-xl hover:bg-[#0E7165] transition-colors font-bold text-sm shadow-sm flex justify-center items-center"
          >
            Lembrete 2h
          </button>
        </div>
      </div>
    </ModalOverlay>
  );
}

function EditPaymentModal({ appointment, onClose, onSave }: { appointment: any; onClose: () => void; onSave: (v: number) => void }) {
  const [newValue, setNewValue] = useState(appointment.value);

  return (
    <ModalOverlay onClose={onClose}>
      <div className="p-6 pb-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
        <h2 className="text-xl font-bold text-slate-800 dark:text-white">Corrigir Pagamento</h2>
      </div>
      <div className="p-6 space-y-5 overflow-y-auto flex-1">
        <div>
          <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">Cliente</label>
          <input type="text" readOnly value={appointment.clientName} className="w-full border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm outline-none cursor-not-allowed" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">Serviço</label>
          <input type="text" readOnly value={appointment.service} className="w-full border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm outline-none cursor-not-allowed" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">Data</label>
            <input type="text" readOnly value={formatDate(appointment.date)} className="w-full border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm outline-none cursor-not-allowed" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">Horário</label>
            <input type="text" readOnly value={appointment.time} className="w-full border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm outline-none cursor-not-allowed" />
          </div>
        </div>
        <div className="bg-[#fffbeb] dark:bg-amber-900/20 border border-[#fde68a] dark:border-amber-700/50 rounded-xl p-4">
          <p className="text-xs font-bold text-[#b45309] dark:text-amber-500 mb-1">Valor Confirmado</p>
          <p className="text-2xl font-bold text-[#059669] dark:text-emerald-400">R$ {formatCurrency(appointment.value)}</p>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Corrigir para (R$)</label>
          <input
            type="number" step="0.01"
            value={newValue}
            onChange={e => setNewValue(e.target.value)}
            className="w-full bg-transparent border border-slate-200 dark:border-slate-600 rounded-xl p-3 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-sm text-slate-800 dark:text-slate-200"
          />
        </div>
      </div>
      <div className="p-6 bg-slate-50 dark:bg-slate-800/50 flex space-x-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
        <button onClick={() => onSave(parseFloat(newValue))} className="w-1/2 bg-[#3b82f6] hover:bg-[#2563eb] text-white px-6 py-3.5 rounded-xl font-bold transition-colors text-sm shadow-sm">
          Atualizar
        </button>
        <button type="button" onClick={onClose} className="w-1/2 px-6 py-3.5 rounded-xl font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border border-slate-200 dark:border-slate-600 text-sm">
          Cancelar
        </button>
      </div>
    </ModalOverlay>
  );
}

// --- TELA DE LOGIN / CADASTRO ---
function AuthScreen({ onAuth }: { onAuth: (name: string, email: string) => void }) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const nome = (form.elements.namedItem('nome') as HTMLInputElement)?.value || '';
    const email = (form.elements.namedItem('email') as HTMLInputElement)?.value || '';
    onAuth(nome, email);
  };

  return (
    <div className="min-h-screen bg-[#fdf2f8] dark:bg-slate-900 flex items-center justify-center p-4 font-sans text-slate-800">
      <div className="bg-white dark:bg-slate-800 max-w-md w-full rounded-3xl shadow-xl p-8 border border-pink-100 dark:border-slate-700">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-[#e7aebb] dark:bg-pink-700/50 rounded-2xl flex items-center justify-center mb-4 shadow-sm">
            <CalendarDays className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-black text-slate-800 dark:text-white">Agenda<span className="text-[#c27692] dark:text-pink-400">Pro</span></h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 text-center text-sm">
            {authMode === 'register' ? 'Crie a sua conta e organize a sua agenda.' : 'Elevando o seu negócio ao próximo nível.'}
          </p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          {authMode === 'register' && (
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Nome Completo</label>
              <input name="nome" type="text" placeholder="Ex: Dra. Juliana Silva"
                className="w-full bg-transparent border-2 border-pink-100 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-[#d98cb3] dark:focus:border-pink-500 focus:ring-2 focus:ring-pink-50 dark:focus:ring-pink-900/20 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-600 dark:text-white"
                required />
            </div>
          )}
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">E-mail Profissional</label>
            <input name="email" type="email" placeholder="seu@email.com"
              className="w-full bg-transparent border-2 border-pink-100 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-[#d98cb3] dark:focus:border-pink-500 focus:ring-2 focus:ring-pink-50 dark:focus:ring-pink-900/20 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-600 dark:text-white"
              required />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Sua Senha</label>
            <input name="senha" type="password" placeholder="••••••••"
              className="w-full bg-transparent border-2 border-pink-100 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-[#d98cb3] dark:focus:border-pink-500 focus:ring-2 focus:ring-pink-50 dark:focus:ring-pink-900/20 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-600 dark:text-white"
              required />
          </div>
          <button type="submit" className="w-full bg-[#c882a4] hover:bg-[#b56e90] text-white font-bold py-3.5 rounded-xl transition-colors shadow-md shadow-pink-200 dark:shadow-none mt-4">
            {authMode === 'login' ? 'Acessar Minha Agenda' : 'Criar Conta Agora'}
          </button>
        </form>

        <div className="relative my-8">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100 dark:border-slate-700"></div></div>
          <div className="relative flex justify-center text-sm"><span className="bg-white dark:bg-slate-800 px-2 text-slate-400 dark:text-slate-500 text-[10px] font-bold tracking-widest uppercase">Ou entre com</span></div>
        </div>

        <button
          type="button"
          onClick={() => onAuth('Giovani', 'gigiosanches1@gmail.com')}
          className="w-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold py-3 rounded-xl transition-colors flex items-center justify-center"
        >
          <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
          </svg>
          Google
        </button>

        <div className="mt-8 text-center text-sm font-medium text-slate-500">
          {authMode === 'login' ? (
            <p>Ainda não tem conta? <button onClick={() => setAuthMode('register')} className="text-[#c882a4] hover:text-[#9e5d79] font-bold border-b border-[#c882a4]">Comece Grátis</button></p>
          ) : (
            <p>Já possui uma conta? <button onClick={() => setAuthMode('login')} className="text-[#c882a4] hover:text-[#9e5d79] font-bold border-b border-[#c882a4]">Fazer Login</button></p>
          )}
        </div>
      </div>
    </div>
  );
}

// --- APP PRINCIPAL ---
export default function AgendaPro() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Gerencia a classe dark no HTML
  useEffect(() => {
    if (isDarkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [isDarkMode]);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setIsFadingOut(true), 3000);
    const removeTimer = setTimeout(() => setIsAuthenticated(true), 3500);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  const [activeTab, setActiveTab] = useState('dashboard');

  const { data, addClient, removeClient, updateClient, addAppointment, updateAppointment, removeAppointment, updateProfile } = useAgendaSync('usuario_mestre');
  const clients = data.clients;
  const appointments = data.appointments.filter(app => app.status?.toLowerCase() !== 'cancelado');
  
  const userProfile = data.profile || { name: 'Giovani', businessName: 'Meu Negócio', email: '', phone: '', avatar: null };

  const enviarWhatsApp = (tipo: 'confirmacao' | 'lembrete', appt: any) => {
    const clienteEncontrado = clients.find((c: any) => c.name === appt.clientName);
    
    if (!clienteEncontrado || !clienteEncontrado.phone) {
      toast.error('Cliente sem telefone cadastrado!');
      return;
    }

    let fone = clienteEncontrado.phone.replace(/\D/g, '');
    if (!fone.startsWith('55')) {
      fone = '55' + fone;
    }

    let mensagem = '';
    if (tipo === 'confirmacao') {
      mensagem = `Olá, ${appt.clientName}! Tudo bem? Passando para confirmar seu agendamento de *${appt.service}* no dia *${formatDate(appt.date)}* às *${appt.time}*. Atenciosamente, ${userProfile.businessName}.`;
    } else {
      mensagem = `Olá, ${appt.clientName}! Passando para lembrar que nosso horário de *${appt.service}* é daqui a pouco, às *${appt.time}*! Te aguardamos aqui no ${userProfile.businessName}.`;
    }

    const url = `https://wa.me/${fone}?text=${encodeURIComponent(mensagem)}`;
    window.open(url, '_blank');
  };

  const [notificacoesLidas, setNotificacoesLidas] = useState<string[]>([]);

  const notificacoes = useMemo(() => {
    const novasNotificacoes: any[] = [];
    const agora = new Date();
    const horaAtualMinutos = agora.getHours() * 60 + agora.getMinutes();

    // 1. Verifica agendamentos próximos
    appointments.forEach(appt => {
      if (appt.status?.toLowerCase() !== 'cancelado' && appt.date === TODAY) {
        const [h, m] = appt.time.split(':').map(Number);
        const apptMinutos = h * 60 + m;
        const diferenca = apptMinutos - horaAtualMinutos;

        if (diferenca > 0 && diferenca <= 120) {
          novasNotificacoes.push({
            id: `lembrete-2h-${appt.id}`,
            titulo: 'Sessão em Breve! ⏰',
            texto: `Faltam menos de 2h para ${appt.clientName}. Não esqueça de confirmar o agendamento!`,
            tempo: 'Agora'
          });
        } 
        else if (diferenca > 120) {
          novasNotificacoes.push({
            id: `hoje-${appt.id}`,
            titulo: 'Agendamento Hoje 📅',
            texto: `${appt.clientName} está marcado(a) para às ${appt.time}.`,
            tempo: 'Para hoje'
          });
        }
      }
    });

    // 2. Verifica aniversariantes do dia
    const hojeMesDia = TODAY.substring(5); // Pega apenas "MM-DD" da data atual
    clients.forEach((client: any) => {
      if (client.birthDate && client.birthDate.substring(5) === hojeMesDia) {
        novasNotificacoes.push({
          id: `niver-${client.id}-${TODAY}`,
          titulo: 'Aniversariante do Dia! 🎂',
          texto: `Hoje é o aniversário de ${client.name}! Mande uma mensagem para fidelizar.`,
          tempo: 'Hoje'
        });
      }
    });

    return novasNotificacoes.filter(n => !notificacoesLidas.includes(n.id));
  }, [appointments, clients, notificacoesLidas]);

  const [isNewAppointmentOpen, setIsNewAppointmentOpen] = useState(false);
  const [dataClicada, setDataClicada] = useState<string>('');
  const [isNewClientOpen, setIsNewClientOpen] = useState(false);
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [isAppointmentDetailsOpen, setIsAppointmentDetailsOpen] = useState(false);
  const [isEditPaymentOpen, setIsEditPaymentOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const [selectedClient, setSelectedClient] = useState<any>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const [paymentToEdit, setPaymentToEdit] = useState<any>(null);

  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const exportFinancialReport = (filteredData: any[]) => {
    const dataToExport = Array.isArray(filteredData) ? filteredData : appointments;
    const headers = ['Data', 'Cliente', 'Serviço', 'Valor (R$)', 'Status Pagamento'];
    const rows = dataToExport.map(app => [
      formatDate(app.date), app.clientName, app.service,
      formatCurrency(app.value), app.paymentStatus
    ]);
    const csvContent = [headers.join(';'), ...rows.map(e => e.join(';'))].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'Relatorio_Financeiro_Agenda.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Relatório exportado com sucesso!');
  };

  const handleConfirmAppointmentStatus = (id: number) => {
    updateAppointment(id.toString(), { status: 'Confirmado' } as any);
    setIsAppointmentDetailsOpen(false);
    toast.success('Horário confirmado com o cliente!');
  };

  const handleConfirmPayment = (id: number) => {
    updateAppointment(id.toString(), { paymentStatus: 'Pago', status: 'Concluído' } as any);
    toast.success('Pagamento confirmado!');
  };

  const handleRevertPayment = (id: number) => {
    updateAppointment(id.toString(), { paymentStatus: 'Pendente', status: 'Confirmado' } as any);
    toast.info('Pagamento revertido para pendente.');
  };

  const handleUpdatePaymentValue = (id: number, newValue: number) => {
    updateAppointment(id.toString(), { value: newValue } as any);
    setIsEditPaymentOpen(false);
    toast.success('Valor atualizado!');
  };

  const handleCancelAppointment = (id: number) => {
    updateAppointment(id.toString(), { status: 'Cancelado', paymentStatus: 'Cancelado' } as any);
    setIsAppointmentDetailsOpen(false);
    toast.warning('Sessão cancelada.');
  };

  const handleDeleteClient = (clientId: number) => {
    removeClient(clientId.toString());
    setIsClientModalOpen(false);
    toast.success('Cliente excluído.');
  };

  const handleUpdateClient = (updatedClient: any) => {
    updateClient(updatedClient.id, updatedClient);    
    setSelectedClient(updatedClient);
  };

  if (!isAuthenticated) {
    return (
      <div 
        id="preloader" 
        style={{ 
          opacity: isFadingOut ? 0 : 1, 
          transition: 'opacity 0.5s ease' 
        }}
      >
        <div className="loader">
          <div className="calendar">
            <div className="rings"></div>
            <div className="rings r2"></div>
          </div>
          <h1 className="brand">
            <span className="agenda">Agenda</span><span className="pro">Pro</span>
          </h1>
          <p className="dev">developed by Giovani Sanches</p>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'agenda', label: 'Agenda', icon: <CalendarIcon className="w-5 h-5" /> },
    { id: 'clientes', label: 'Meus Clientes', icon: <Users className="w-5 h-5" /> },
    { id: 'financeiro', label: 'Financeiro', icon: <DollarSign className="w-5 h-5" /> },
    { id: 'configuracoes', label: 'Configurações', icon: <Settings className="w-5 h-5" /> },
  ];

  const SidebarContent = () => (
    <>
      <div>
        <div className="h-20 flex items-center px-6 border-b border-pink-100 dark:border-slate-700/50">
          <div className="w-8 h-8 bg-white dark:bg-slate-800 rounded-lg flex items-center justify-center mr-3 shadow-sm border border-slate-100 dark:border-slate-700">
            <CalendarDays className="w-5 h-5 text-[#c882a4]" />
          </div>
          <h1 className="text-xl font-black text-slate-800 dark:text-white tracking-wide">Agenda<span className="text-[#c882a4] dark:text-pink-400">Pro</span></h1>
        </div>
        <nav className="p-4 space-y-2 mt-4">
          {navItems.map(item => (
            <NavItem
              key={item.id}
              icon={item.icon}
              label={item.label}
              active={activeTab === item.id}
              onClick={() => { setActiveTab(item.id); setIsMobileSidebarOpen(false); }}
            />
          ))}
        </nav>
      </div>
      <div className="p-4 border-t border-pink-200/50 dark:border-slate-700/50">
        <button
          onClick={() => { setIsAuthenticated(false); }}
          className="flex items-center justify-center w-full px-4 py-3 text-red-500 font-bold hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-colors"
        >
          <LogOut className="w-5 h-5 mr-2" /> Sair
        </button>
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-[#fff0f5] dark:bg-slate-900 font-sans text-slate-800 dark:text-slate-100 overflow-hidden transition-colors duration-300">

      {/* SIDEBAR DESKTOP */}
      <aside className="hidden md:flex w-64 bg-[#fdebf3] dark:bg-slate-900 border-r border-pink-200/50 dark:border-slate-800 flex-col justify-between shrink-0">
        <SidebarContent />
      </aside>

      {/* SIDEBAR MOBILE OVERLAY */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsMobileSidebarOpen(false)} />
          <aside className="relative w-64 bg-[#fdebf3] dark:bg-slate-900 flex flex-col justify-between h-full shadow-xl z-50">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* ÁREA PRINCIPAL */}
      <main className="flex-1 flex flex-col overflow-hidden bg-[#fff0f5] dark:bg-slate-900 transition-colors duration-300">

        {/* CABEÇALHO */}
        <header className="h-20 bg-[#fff0f5] dark:bg-slate-900 border-b border-pink-100 dark:border-slate-800 flex items-center justify-between px-4 md:px-8 z-10 shrink-0 relative transition-colors duration-300">
          <div className="flex items-center gap-3">
            <button className="md:hidden p-2 text-slate-500 dark:text-slate-400 hover:bg-pink-100 dark:hover:bg-slate-800 rounded-xl" onClick={() => setIsMobileSidebarOpen(true)}>
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest hidden sm:block">
              INÍCIO / <span className="text-[#c882a4] dark:text-pink-400">{activeTab}</span>
            </div>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-4" ref={notifRef}>
            
            {/* BOTÃO MODO ESCURO */}
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2 text-slate-400 hover:text-[#c882a4] dark:hover:text-pink-400 hover:bg-pink-50 dark:hover:bg-slate-800 rounded-full transition-colors focus:outline-none"
              title="Alternar Modo Escuro"
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* SINO DE NOTIFICAÇÕES */}
            <button
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              className="relative p-2 text-slate-400 hover:text-[#c882a4] dark:hover:text-pink-400 hover:bg-pink-50 dark:hover:bg-slate-800 rounded-full transition-colors focus:outline-none"
            >
              <Bell className="w-6 h-6" />
              {notificacoes.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-[#fff0f5] dark:border-slate-900 animate-pulse"></span>
              )}
            </button>

            {isNotificationsOpen && (
              <div className="absolute top-20 right-4 md:right-28 w-80 max-w-[90vw] bg-white dark:bg-slate-800 rounded-3xl shadow-xl border border-pink-100 dark:border-slate-700 z-50 overflow-hidden animate-in fade-in slide-in-from-top-4 duration-200">
                <div className="p-4 border-b border-slate-50 dark:border-slate-700 flex justify-between items-center bg-[#fdf2f8] dark:bg-slate-800/50">
                  <h3 className="font-bold text-slate-800 dark:text-white text-sm">Notificações Recentes</h3>
                  <button onClick={() => setIsNotificationsOpen(false)} className="text-slate-400 hover:text-[#c882a4]"><X className="w-4 h-4" /></button>
                </div>
                
                <div className="p-2 max-h-64 overflow-y-auto">
                  {notificacoes.length === 0 ? (
                    <p className="p-6 text-center text-sm text-slate-400 dark:text-slate-500 font-medium">Você não tem novas notificações no momento. ✨</p>
                  ) : (
                    notificacoes.map(notif => (
                      <div key={notif.id} className="p-3 hover:bg-pink-50/50 dark:hover:bg-slate-700 rounded-2xl transition-colors cursor-pointer mb-1 border border-transparent hover:border-pink-100 dark:hover:border-slate-600">
                        <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{notif.titulo}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{notif.texto}</p>
                        <p className="text-[10px] font-bold text-[#c882a4] dark:text-pink-400 mt-2 uppercase tracking-wider">{notif.tempo}</p>
                      </div>
                    ))
                  )}
                </div>
                
                {notificacoes.length > 0 && (
                  <div 
                    className="p-3 border-t border-slate-50 dark:border-slate-700 text-center bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer" 
                    onClick={() => {
                      setNotificacoesLidas([...notificacoesLidas, ...notificacoes.map(n => n.id)]);
                      setIsNotificationsOpen(false);
                    }}
                  >
                    <span className="text-xs font-bold text-[#c882a4] dark:text-pink-400">Marcar todas como lidas</span>
                  </div>
                )}
              </div>
            )}

            <div
              onClick={() => setActiveTab('configuracoes')}
              className="flex items-center pl-2 sm:pl-4 border-l border-pink-200 dark:border-slate-700 cursor-pointer hover:bg-pink-50 dark:hover:bg-slate-800 p-2 rounded-2xl transition-colors"
            >
              <div className="text-right mr-3 hidden sm:block">
                <p className="text-sm font-bold text-slate-800 dark:text-white">{userProfile.name}</p>
                <p className="text-[10px] font-bold text-[#c882a4] dark:text-pink-400 uppercase tracking-wider">{userProfile.businessName}</p>
              </div>
              <div className="w-10 h-10 bg-[#a66a87] rounded-full flex items-center justify-center text-white font-bold text-lg shadow-sm overflow-hidden shrink-0">
                {userProfile.avatar ? (
                  <img src={userProfile.avatar} alt="Perfil" className="w-full h-full object-cover" />
                ) : (
                  getInitials(userProfile.name)
                )}
              </div>
            </div>
          </div>
        </header>

        {/* CONTEÚDO */}
        <div className="flex-1 overflow-auto p-4 md:p-8">
          {activeTab === 'dashboard' && (
            <DashboardView
              appointments={appointments}
              clients={clients}
              onNewAppt={(data) => { 
                setDataClicada(typeof data === 'string' ? data : ''); 
                setIsNewAppointmentOpen(true); 
              }}
              onNewClient={() => setIsNewClientOpen(true)}
            />
          )}
          {activeTab === 'agenda' && (
            <AgendaView
              appointments={appointments}
              onNewAppt={(data) => { 
                setDataClicada(typeof data === 'string' ? data : ''); 
                setIsNewAppointmentOpen(true); 
              }}
              onApptClick={(appt) => { setSelectedAppointment(appt); setIsAppointmentDetailsOpen(true); }}
            />
          )}
          {activeTab === 'clientes' && (
            <ClientesView
              clients={clients}
              onNewClient={() => setIsNewClientOpen(true)}
              onClientClick={(c) => { setSelectedClient(c); setIsClientModalOpen(true); }}
            />
          )}
          {activeTab === 'financeiro' && (
            <FinanceiroView
              appointments={appointments}
              onExport={exportFinancialReport}
              onConfirmPayment={handleConfirmPayment}
              onAdjustPayment={(appt) => { setPaymentToEdit(appt); setIsEditPaymentOpen(true); }}
              onRevertPayment={handleRevertPayment}
            />
          )}
          {activeTab === 'configuracoes' && (
            <ConfiguracoesView profile={userProfile} onSave={(p) => { updateProfile(p); }} />
          )}
        </div>
      </main>

      {/* MODALS */}
      {isNewAppointmentOpen && (
        <NewAppointmentModal
          initialDate={dataClicada}
          clients={clients}
          onClose={() => setIsNewAppointmentOpen(false)}
          onSave={(appt: any) => {
            addAppointment({ ...appt, id: Date.now().toString(), paymentStatus: 'Pendente', status: 'Agendado' });
            setIsNewAppointmentOpen(false);
          }}        
        />
      )}

      {isNewClientOpen && (
        <NewClientModal
          onClose={() => setIsNewClientOpen(false)}
          onSave={(client) => {
            addClient({ ...client, id: Date.now().toString(), since: new Date().toLocaleDateString('pt-BR') });
            setIsNewClientOpen(false);
          }}
        />
      )}

      {isClientModalOpen && selectedClient && (
        <ClientModal
          client={selectedClient}
          appointments={appointments}
          onClose={() => setIsClientModalOpen(false)}
          onDelete={() => handleDeleteClient(selectedClient.id)}
          onUpdate={handleUpdateClient}
        />
      )}

      {isAppointmentDetailsOpen && selectedAppointment && (
        <AppointmentDetailsModal
          appointment={selectedAppointment}
          onClose={() => setIsAppointmentDetailsOpen(false)}
          onCancel={() => handleCancelAppointment(selectedAppointment.id)}
          onConfirmStatus={() => handleConfirmAppointmentStatus(selectedAppointment.id)}
          onWhatsApp={enviarWhatsApp}
        />
      )}

      {isEditPaymentOpen && paymentToEdit && (
        <EditPaymentModal
          appointment={paymentToEdit}
          onClose={() => setIsEditPaymentOpen(false)}
          onSave={(newValue) => handleUpdatePaymentValue(paymentToEdit.id, newValue)}
        />
      )}
    </div>
  );
}