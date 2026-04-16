
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  FileText, 
  Users, 
  Briefcase, 
  Euro,
  UserPlus,
  ArrowUpRight,
  History,
  Calendar,
  BarChart3,
  CreditCard,
  Target,
  ClipboardList,
  Clock,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  Star,
  Wallet,
  AlertTriangle,
  Building2,
  PauseCircle,
  PlayCircle,
  CheckCircle2,
  Layers,
  CalendarClock,
  Search,
  Filter,
  ChevronRight,
  LayoutGrid,
  Receipt
} from "lucide-react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUser } from "@/firebase";
import { useMemo, useState, useEffect } from "react";
import { format, isWithinInterval, parseISO, startOfMonth, endOfMonth, differenceInDays, endOfDay, startOfDay } from "date-fns";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  ChartContainer, 
  ChartTooltip, 
  ChartTooltipContent,
  type ChartConfig
} from "@/components/ui/chart";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, CartesianGrid, LabelList } from "recharts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Contract } from "@/lib/types";

const chartConfig = {
  count: {
    label: "Prestazioni",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig;

export default function DashboardPage() {
  const { jobs } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices } = useServices();
  const { user: authUser } = useUser();
  const [isMounted, setIsMounted] = useState(false);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    setIsMounted(true);
    const now = new Date();
    setStartDate(format(startOfMonth(now), 'yyyy-MM-dd'));
    setEndDate(format(endOfMonth(now), 'yyyy-MM-dd'));
  }, []);

  const calculateTotalLordoForContract = (contract: Contract) => {
    const items = contract.items || [];
    const adjType = contract.adjustmentType || 'none';
    const adjPerc = contract.adjustmentPercentage || 0;
    const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);

    let totalVat = 0;
    items.forEach(item => {
      const billableCount = (item.trainees && item.trainees.length > 0) 
        ? item.trainees.filter(t => !t.isFree).length 
        : item.qty;
      const itemAdjustedTaxable = (item.price * billableCount) * adjFactor;
      totalVat += itemAdjustedTaxable * ((item.taxRate ?? 22) / 100);
    });

    return (contract.value || 0) + totalVat;
  };

  const currentUserProfile = useMemo(() => {
    if (!authUser || !users.length) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  // Alias System: Tutti gli ID associati alla mail dell'utente loggato
  const myIdentityAliases = useMemo(() => {
    if (!authUser || !users.length) return [];
    const email = authUser.email?.toLowerCase();
    return users
      .filter(u => u.email.toLowerCase() === email || u.id === authUser.uid)
      .map(u => u.id);
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    if (!currentUserProfile) return false;
    return currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio' || currentUserProfile.email === 'vinsystem@chemichal.net';
  }, [currentUserProfile]);

  const isSuperadmin = useMemo(() => currentUserProfile?.role === 'superadmin', [currentUserProfile]);

  const accessibleData = useMemo(() => {
    if (!currentUserProfile || !isMounted) return { jobs: [], clients: [] };
    
    if (isAdminOrOffice) {
      return { jobs, clients };
    }

    const role = currentUserProfile.role;
    const myIds = myIdentityAliases;
    const managedConsultantIds = currentUserProfile.managedConsultantIds || [];
    const teamEmails = users.filter(u => managedConsultantIds.includes(u.id)).map(u => u.email.toLowerCase());
    const teamAliases = users.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedConsultantIds.includes(u.id)).map(u => u.id);
    const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));

    let filteredClients = clients.filter(c => (c.assignedUserIds || []).some(id => fullTeamIds.includes(id)));
    let filteredJobs = jobs.filter(j => 
      fullTeamIds.includes(j.createdBy || "") || 
      filteredClients.some(c => c.id === j.clientId)
    );

    return { jobs: filteredJobs, clients: filteredClients };
  }, [currentUserProfile, isAdminOrOffice, myIdentityAliases, users, jobs, clients, isMounted]);

  const officeStats = useMemo(() => {
    if (!isMounted || !currentUserProfile || !isAdminOrOffice) return null;

    // Lavorazioni operative (non bozze e non archiviate)
    const activeOrScheduled = jobs.filter(j => j.status === 'active' || j.status === 'scheduled');
    
    // Tutte le lavorazioni tranne le bozze per il conteggio storico delle completate
    const allNonDraft = jobs.filter(j => j.status !== 'draft');
    
    const totalOfficeTasks = activeOrScheduled.filter(j => (j.globalAssignedToIds || []).length > 0).length;
    const myTasks = activeOrScheduled.filter(j => (j.globalAssignedToIds || []).some(id => myIdentityAliases.includes(id))).length;
    const myInProgress = activeOrScheduled.filter(j => (j.globalAssignedToIds || []).some(id => myIdentityAliases.includes(id)) && j.globalStatus === 'in_progress').length;
    const officeSuspended = activeOrScheduled.filter(j => (j.globalAssignedToIds || []).length > 0 && (j.items || []).some(item => item.status === 'suspended')).length;

    // Conteggio completate: include anche l'archivio (status archived)
    const totalCompleted = allNonDraft.filter(j => j.globalStatus === 'completed').length;

    return [
      { name: "Carico Totale Ufficio", value: totalOfficeTasks.toString(), icon: ClipboardList, color: "text-blue-600", bg: "bg-blue-100", description: "Commesse attive ufficio" },
      { name: "Le mie Lavorazioni", value: myTasks.toString(), icon: Briefcase, color: "text-primary", bg: "bg-primary/10", description: "Commesse assegnate a te" },
      { name: "In Corso (Personali)", value: myInProgress.toString(), icon: PlayCircle, color: "text-green-600", bg: "bg-green-100", description: "Tue commesse avviate" },
      { name: "Lavorazioni Sospese", value: officeSuspended.toString(), icon: PauseCircle, color: "text-amber-600", bg: "bg-amber-100", description: "Blocchi segnalati" },
      { name: "Anagrafica Clienti", value: clients.length.toString(), icon: Building2, color: "text-sidebar-foreground", bg: "bg-slate-100", description: "Database aziendale" },
      { name: "Completate", value: totalCompleted.toString(), icon: CheckCircle2, color: "text-purple-600", bg: "bg-purple-100", description: "Totale pratiche evase (incl. archivio)" },
    ];
  }, [jobs, clients, currentUserProfile, myIdentityAliases, isMounted, isAdminOrOffice]);

  const stats = useMemo(() => {
    if (!isMounted || !startDate || !endDate || !currentUserProfile) return [];
    
    const start = startOfDay(parseISO(startDate)); 
    const end = endOfDay(parseISO(endDate)); 
    const now = startOfDay(new Date());
    
    // Fatturato Periodo: Solo contratti stipulati nell'intervallo
    const jobsInPeriod = accessibleData.jobs.filter(job => {
      const jobDate = parseISO(job.startDate);
      return (job.status !== 'draft' && job.status !== 'scheduled') && isWithinInterval(jobDate, { start, end });
    });

    const totalRevenue = jobsInPeriod.reduce((acc, job) => {
      return acc + calculateTotalLordoForContract(job);
    }, 0);
    
    // Contatori Incassi (Globali sul portafoglio accessibile)
    let residuiDiretti = 0;
    let residuoRateale = 0;
    let totaleInsoluti = 0;

    accessibleData.jobs.forEach(job => {
      if (job.status === 'draft' || job.status === 'scheduled') return;
      
      if (job.status === 'active' || job.status === 'archived') {
        const totalLordo = calculateTotalLordoForContract(job);
        const initial = job.initialPayment || 0;
        const extraPayments = (job.payments || []).reduce((acc, p) => acc + p.amount, 0);
        const paidInstallments = (job.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
        const residual = Math.max(0, totalLordo - (initial + extraPayments + paidInstallments));

        if (residual > 0.01) {
          const hasPlan = job.installments && job.installments.length > 0;
          const jobDate = parseISO(job.startDate);
          const daysPassed = differenceInDays(now, jobDate);
          const isOverdue = daysPassed > 60;

          if (hasPlan) {
            residuoRateale += residual;
          } else if (isOverdue) {
            totaleInsoluti += residual;
          } else {
            residuiDiretti += residual;
          }
        }
      }
    });

    // Scadenze Tecniche (Pianificate nel periodo)
    let pendingDeadlinesCount = 0;
    let completedDeadlinesCount = 0;

    accessibleData.jobs.filter(j => j.status === 'scheduled').forEach(job => {
      job.items?.forEach(item => {
        if (!item.plannedDeadline) return;
        const itemDate = parseISO(item.plannedDeadline);
        if (isWithinInterval(itemDate, { start, end })) {
          if (item.status === 'completed') completedDeadlinesCount++;
          else pendingDeadlinesCount++;
        }
      });
    });

    const newClients = accessibleData.clients.filter(client => client.createdAt && isWithinInterval(parseISO(client.createdAt), { start, end })).length;

    return [
      { name: "Fatturato Periodo", value: `€${totalRevenue.toLocaleString('it-IT')}`, icon: Euro, color: "text-green-600", bg: "bg-green-100", description: "Imponibile + IVA del periodo" },
      { name: "Residui Diretti", value: `€${residuiDiretti.toLocaleString('it-IT')}`, icon: Wallet, color: "text-blue-600", bg: "bg-blue-100", description: "Da acquisire (entro 60gg)" },
      { name: "Residuo Rateale", value: `€${residuoRateale.toLocaleString('it-IT')}`, icon: Receipt, color: "text-purple-600", bg: "bg-purple-100", description: "Totale piani di ammortamento" },
      { name: "Totale Insoluti", value: `€${totaleInsoluti.toLocaleString('it-IT')}`, icon: AlertTriangle, color: "text-red-600", bg: "bg-red-100", description: "Oltre 60gg senza piano" },
      { name: "Scadenze in Attesa", value: pendingDeadlinesCount.toString(), icon: Clock, color: "text-orange-600", bg: "bg-orange-100", description: "Pianificate da eseguire" },
      { name: "Scadenze Eseguite", value: completedDeadlinesCount.toString(), icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-100", description: "Attività completate" },
      { name: "Nuovi Clienti", value: newClients.toString(), icon: UserPlus, color: "text-slate-600", bg: "bg-slate-100", description: "Acquisiti nel periodo" },
    ];
  }, [accessibleData, startDate, endDate, isMounted, currentUserProfile]);

  const analyticalData = useMemo(() => {
    if (!isMounted) return null;
    
    const activeAndArchived = accessibleData.jobs.filter(job => job.status === 'active' || job.status === 'archived');
    const serviceCount: Record<string, number> = {};
    let totalItemsCount = 0;

    activeAndArchived.forEach(job => {
      job.items?.forEach(item => {
        const service = catalogServices.find(s => s.id === item.serviceId);
        const catName = service?.category || "Altro";
        serviceCount[catName] = (serviceCount[catName] || 0) + 1;
        totalItemsCount++;
      });
    });

    const topServices = Object.entries(serviceCount).map(([name, count]) => ({ 
      name, 
      count, 
      percentage: totalItemsCount > 0 ? ((count / totalItemsCount) * 100).toFixed(1) : "0" 
    })).sort((a, b) => b.count - a.count).slice(0, 10).reverse();

    const start = startDate ? startOfDay(parseISO(startDate)) : new Date(0);
    const end = endDate ? endOfDay(parseISO(endDate)) : new Date();
    const periodJobs = accessibleData.jobs.filter(job => {
      if (job.status === 'draft' || job.status === 'scheduled') return false;
      const jobDate = parseISO(job.startDate);
      return isWithinInterval(jobDate, { start, end });
    });

    const clientRevenue: Record<string, number> = {};
    periodJobs.forEach(job => {
      if (job.clientId) {
        clientRevenue[job.clientId] = (clientRevenue[job.clientId] || 0) + calculateTotalLordoForContract(job);
      }
    });

    const sortedClients = Object.entries(clientRevenue)
      .map(([id, total]) => ({ id, client: clients.find(c => c.id === id), total }))
      .sort((a, b) => b.total - a.total);

    return { 
      topSpenders: sortedClients.slice(0, 5), 
      topServices 
    };
  }, [accessibleData, clients, catalogServices, isMounted, startDate, endDate]);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Dashboard {currentUserProfile?.role || 'Utente'}</h1>
            <p className="text-muted-foreground font-medium">Monitoraggio performance e flussi operativi.</p>
          </div>
          <Card className="p-4 shadow-sm border-none bg-white flex flex-col md:flex-row items-end gap-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5">
                <Calendar className="h-3 w-3" /> Filtro Periodo Dal
              </Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-9 font-bold bg-slate-50 border-none shadow-inner" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5">
                <Calendar className="h-3 w-3" /> Al
              </Label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-9 font-bold bg-slate-50 border-none shadow-inner" />
            </div>
            <Button variant="ghost" size="sm" onClick={() => { 
              const now = new Date();
              setStartDate(format(startOfMonth(now), 'yyyy-MM-dd')); 
              setEndDate(format(endOfMonth(now), 'yyyy-MM-dd')); 
            }} className="text-[10px] uppercase font-bold h-9">Reset</Button>
          </Card>
        </div>

        {isAdminOrOffice && officeStats && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {officeStats.map((stat) => (
              <Card key={stat.name} className="shadow-sm border-none bg-white hover:ring-2 ring-primary/10 transition-all overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-[9px] uppercase tracking-widest font-black text-muted-foreground">{stat.name}</CardTitle>
                  <div className={`${stat.bg} ${stat.color} p-2 rounded-lg`}>
                    <stat.icon className="h-4 w-4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-black tracking-tight">{stat.value}</div>
                  <p className="text-[9px] font-bold text-muted-foreground uppercase mt-1">{stat.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {(currentUserProfile?.role === 'consulente' || currentUserProfile?.role === 'capo area' || isSuperadmin) && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {stats.map((stat) => (
              <Card key={stat.name} className="shadow-sm border-none bg-card hover:ring-2 ring-primary/10 transition-all cursor-default overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs uppercase tracking-widest font-black text-muted-foreground">{stat.name}</CardTitle>
                  <div className={`${stat.bg} ${stat.color} p-2.5 rounded-xl shadow-sm`}><stat.icon className="h-5 w-5" /></div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-black tracking-tight mb-1">{stat.value}</div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">{stat.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {analyticalData && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
            <Card className="col-span-4 shadow-sm border-none bg-white overflow-hidden">
              <CardHeader className="bg-slate-50/50 border-b">
                <CardTitle className="text-lg font-black flex items-center gap-2">
                  <Layers className="h-5 w-5 text-primary" /> Distribuzione Servizi Contrattualizzati
                </CardTitle>
                <CardDescription className="text-[10px] uppercase font-bold">Incidenza dei servizi presenti nei contratti attivi e archiviati ({isAdminOrOffice ? 'Dato Globale' : 'Tuoi Dati'})</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="h-[350px] w-full">
                  <ChartContainer config={chartConfig}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analyticalData.topServices} layout="vertical" margin={{ left: 40, right: 60 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                        <XAxis type="number" hide />
                        <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={120} style={{ fontSize: '10px', fontWeight: 'bold' }} />
                        <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={20}>
                          <LabelList dataKey="percentage" position="right" formatter={(val: any) => `${val}%`} style={{ fontSize: '10px', fontWeight: 'bold', fill: 'hsl(var(--muted-foreground))' }} />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </div>
              </CardContent>
            </Card>

            <div className="col-span-3 space-y-6">
              <Card className="shadow-sm border-none bg-white overflow-hidden">
                <CardHeader className="bg-green-50/50 border-b border-green-100">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-green-100 text-green-600 rounded-lg"><TrendingUp className="h-4 w-4" /></div>
                    <CardTitle className="text-sm font-black uppercase tracking-widest text-green-700">Top 5 Spender (Periodo)</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {analyticalData.topSpenders.length > 0 ? (
                    <div className="divide-y divide-green-50">
                      {analyticalData.topSpenders.map((item, i) => (
                        <div key={item.id} className="p-4 flex items-center justify-between hover:bg-green-50/30 transition-colors">
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-black text-slate-800 uppercase truncate">{item.client?.name}</span>
                            <span className="text-[9px] font-mono text-muted-foreground uppercase">{item.client?.city}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-sm font-black text-green-600">€{item.total.toLocaleString('it-IT')}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="p-6 text-sm text-muted-foreground italic text-center">Nessun dato di fatturato nel periodo.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
