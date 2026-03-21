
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
  LayoutGrid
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
  ChartTooltipContent 
} from "@/components/ui/chart";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, CartesianGrid, LabelList } from "recharts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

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

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isSuperadmin = currentUserProfile?.role === 'superadmin';
  const isOffice = currentUserProfile?.role === 'ufficio';
  const isConsultant = currentUserProfile?.role === 'consulente' || currentUserProfile?.role === 'capo area';

  const accessibleData = useMemo(() => {
    if (!currentUserProfile || !isMounted) return { jobs: [], clients: [] };
    const role = currentUserProfile.role; const myId = currentUserProfile.id; const managedIds = currentUserProfile.managedConsultantIds || [];
    let filteredJobs = jobs; let filteredClients = clients;
    if (role === 'superadmin' || role === 'ufficio') {
      filteredJobs = jobs;
      filteredClients = clients;
    }
    else if (role === 'capo area') {
      const myTeamIds = [myId, ...managedIds];
      filteredClients = clients.filter(c => (c.assignedUserIds || []).some(id => myTeamIds.includes(id)));
      filteredJobs = jobs.filter(j => myTeamIds.includes(j.createdBy || "") || filteredClients.some(c => c.id === j.clientId));
    } else {
      filteredClients = clients.filter(c => (c.assignedUserIds || []).includes(myId));
      filteredJobs = jobs.filter(j => j.createdBy === myId || filteredClients.some(c => c.id === j.clientId));
    }
    return { jobs: filteredJobs, clients: filteredClients };
  }, [currentUserProfile, jobs, clients, isMounted]);

  // Sezione Analisi Team per Superadmin
  const teamAnalysis = useMemo(() => {
    if (!isSuperadmin || !isMounted || !startDate || !endDate) return [];

    const start = startOfDay(parseISO(startDate));
    const end = endOfDay(parseISO(endDate));
    const now = new Date();

    return users
      .filter(u => u.role === 'consulente' || u.role === 'capo area')
      .map(user => {
        // Portafoglio totale (tutti i tempi)
        const myClients = clients.filter(c => (c.assignedUserIds || []).includes(user.id));
        
        // Nuovi Clienti nel periodo
        const newClients = myClients.filter(c => {
          if (!c.createdAt) return false;
          return isWithinInterval(parseISO(c.createdAt), { start, end });
        }).length;

        // Contratti e Fatturato nel periodo
        const myJobs = jobs.filter(j => j.createdBy === user.id || myClients.some(c => c.id === j.clientId));
        const periodJobs = myJobs.filter(j => {
          if (j.status === 'draft' || j.status === 'archived' || j.status === 'scheduled') return false;
          return isWithinInterval(parseISO(j.startDate), { start, end });
        });

        const fatturato = periodJobs.reduce((acc, j) => acc + (j.value || 0), 0);

        // Incassi e Insoluti
        let daIncassare = 0;
        let insoluti = 0;

        // Analizziamo tutti i contratti dell'utente per gli insoluti, ma solo quelli del periodo per il "da incassare"
        myJobs.forEach(j => {
          if (j.status !== 'active') return;
          const total = j.value || 0;
          const collected = (j.initialPayment || 0) + 
                            (j.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                            (j.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
          const residual = Math.max(0, total - collected);

          if (residual > 0.01) {
            const jobDate = parseISO(j.startDate);
            const daysPassed = differenceInDays(now, jobDate);
            if (daysPassed > 60) {
              insoluti += residual;
            } else if (isWithinInterval(jobDate, { start, end })) {
              daIncassare += residual;
            }
          }
        });

        // Scadenze nello scadenzario per il periodo
        let scadenzeAttesa = 0;
        let scadenzeEseguite = 0;

        jobs.filter(j => j.status === 'scheduled' && (j.createdBy === user.id || myClients.some(c => c.id === j.clientId)))
          .forEach(j => {
            j.items?.forEach(item => {
              if (!item.plannedDeadline) return;
              const d = parseISO(item.plannedDeadline);
              if (isWithinInterval(d, { start, end })) {
                if (item.status === 'completed') scadenzeEseguite++;
                else scadenzeAttesa++;
              }
            });
          });

        return {
          id: user.id,
          name: user.name,
          role: user.role,
          portafoglio: myClients.length,
          nuoviClienti: newClients,
          fatturato,
          daIncassare,
          insoluti,
          scadenzeAttesa,
          scadenzeEseguite
        };
      })
      .sort((a, b) => b.fatturato - a.fatturato);
  }, [isSuperadmin, isMounted, users, clients, jobs, startDate, endDate]);

  const officeStats = useMemo(() => {
    if (!isMounted || !currentUserProfile || (!isOffice && !isSuperadmin)) return null;

    const activeOrScheduled = jobs.filter(j => j.status !== 'draft' && j.status !== 'archived');
    
    const totalOfficeTasks = activeOrScheduled.filter(j => (j.globalAssignedToIds || []).length > 0).length;
    const myTasks = activeOrScheduled.filter(j => (j.globalAssignedToIds || []).includes(currentUserProfile.id)).length;
    const myInProgress = activeOrScheduled.filter(j => (j.globalAssignedToIds || []).includes(currentUserProfile.id) && j.globalStatus === 'in_progress').length;
    const officeSuspended = activeOrScheduled.filter(j => (j.globalAssignedToIds || []).length > 0 && (j.items || []).some(item => item.status === 'suspended')).length;

    return [
      { name: "Carico Totale Ufficio", value: totalOfficeTasks.toString(), icon: ClipboardList, color: "text-blue-600", bg: "bg-blue-100", description: "Commesse assegnate all'ufficio" },
      { name: "Le mie Lavorazioni", value: myTasks.toString(), icon: Briefcase, color: "text-primary", bg: "bg-primary/10", description: "Commesse assegnate a te" },
      { name: "In Corso (Personali)", value: myInProgress.toString(), icon: PlayCircle, color: "text-green-600", bg: "bg-green-100", description: "Tue commesse avviate" },
      { name: "Lavorazioni Sospese", value: officeSuspended.toString(), icon: PauseCircle, color: "text-amber-600", bg: "bg-amber-100", description: "Blocchi segnalati dall'ufficio" },
      { name: "Anagrafica Clienti", value: clients.length.toString(), icon: Building2, color: "text-sidebar-foreground", bg: "bg-slate-100", description: "Totale database aziendale" },
      { name: "Completate", value: activeOrScheduled.filter(j => j.globalStatus === 'completed').length.toString(), icon: CheckCircle2, color: "text-purple-600", bg: "bg-purple-100", description: "Pratiche evase" },
    ];
  }, [jobs, clients, currentUserProfile, isMounted, isOffice, isSuperadmin]);

  const stats = useMemo(() => {
    if (!isMounted || !startDate || !endDate || (!isConsultant && !isSuperadmin)) return [];
    
    const start = startOfDay(parseISO(startDate)); 
    const end = endOfDay(parseISO(endDate)); 
    const now = new Date();
    
    const jobsInPeriod = accessibleData.jobs.filter(job => {
      const jobDate = parseISO(job.startDate);
      return (job.status !== 'draft' && job.status !== 'archived' && job.status !== 'scheduled') && isWithinInterval(jobDate, { start, end });
    });

    const totalRevenue = jobsInPeriod.reduce((acc, job) => acc + (job.value || 0), 0);
    
    let daIncassareTotal = 0; 
    let insolutiTotal = 0;
    let pendingDeadlines = 0;
    let completedDeadlines = 0;

    accessibleData.jobs.forEach(job => {
      if (job.status === 'archived' || job.status === 'draft') return;
      
      // Calcolo Incassi (Solo per contratti attivi)
      if (job.status === 'active') {
        const total = job.value || 0;
        const initial = job.initialPayment || 0;
        const extraPayments = (job.payments || []).reduce((acc, p) => acc + p.amount, 0);
        const paidInstallments = (job.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
        const residual = Math.max(0, total - (initial + extraPayments + paidInstallments));

        if (residual > 0.01) {
          const jobDate = parseISO(job.startDate);
          const daysPassed = differenceInDays(now, jobDate);
          if (daysPassed > 60) {
            insolutiTotal += residual;
          } else if (isWithinInterval(jobDate, { start, end })) {
            daIncassareTotal += residual;
          }
        }
      }

      // Calcolo Scadenze (Solo per pianificazioni)
      if (job.status === 'scheduled') {
        job.items?.forEach(item => {
          if (!item.plannedDeadline) return;
          const itemDate = parseISO(item.plannedDeadline);
          if (isWithinInterval(itemDate, { start, end })) {
            if (item.status === 'completed') completedDeadlines++;
            else pendingDeadlines++;
          }
        });
      }
    });

    const newClients = accessibleData.clients.filter(client => client.createdAt && isWithinInterval(parseISO(client.createdAt), { start, end })).length;

    return [
      { name: "Fatturato Periodo", value: `€${totalRevenue.toLocaleString('it-IT')}`, icon: Euro, color: "text-green-600", bg: "bg-green-100", description: "Valore acquisito nel periodo" },
      { name: "Da Incassare", value: `€${daIncassareTotal.toLocaleString('it-IT')}`, icon: Wallet, color: "text-blue-600", bg: "bg-blue-100", description: "Residui contratti periodo" },
      { name: "Insoluti Globali", value: `€${insolutiTotal.toLocaleString('it-IT')}`, icon: AlertTriangle, color: "text-red-600", bg: "bg-red-100", description: "Oltre 60gg dalla stipula" },
      { name: "Scadenze in Attesa", value: pendingDeadlines.toString(), icon: Clock, color: "text-orange-600", bg: "bg-orange-100", description: "Pianificazioni nel periodo" },
      { name: "Scadenze Eseguite", value: completedDeadlines.toString(), icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-100", description: "Interventi chiusi nel periodo" },
      { name: "Nuovi Clienti", value: newClients.toString(), icon: UserPlus, color: "text-purple-600", bg: "bg-purple-100", description: "Acquisiti nel periodo" },
    ];
  }, [accessibleData, startDate, endDate, isMounted, isConsultant, isSuperadmin]);

  const analyticalData = useMemo(() => {
    if (!isMounted) return null;
    
    // Distribuzione servizi basata su TUTTI i contratti attivi (non bozze, non scadenzario)
    const activeJobs = jobs.filter(job => job.status === 'active');
    const serviceCount: Record<string, number> = {};
    let totalItemsCount = 0;

    activeJobs.forEach(job => {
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

    // Dati specifici per consulenti (Spender nel periodo)
    const start = startDate ? startOfDay(parseISO(startDate)) : new Date(0);
    const end = endDate ? endOfDay(parseISO(endDate)) : new Date();
    const periodJobs = accessibleData.jobs.filter(job => {
      if (job.status === 'draft' || job.status === 'archived' || job.status === 'scheduled') return false;
      const jobDate = parseISO(job.startDate);
      return isWithinInterval(jobDate, { start, end });
    });

    const clientRevenue: Record<string, number> = {};
    periodJobs.forEach(job => {
      if (job.clientId) clientRevenue[job.clientId] = (clientRevenue[job.clientId] || 0) + (job.value || 0);
    });

    const sortedClients = Object.entries(clientRevenue)
      .map(([id, total]) => ({ id, client: clients.find(c => c.id === id), total }))
      .sort((a, b) => b.total - a.total);

    return { 
      topSpenders: sortedClients.slice(0, 5), 
      topServices 
    };
  }, [accessibleData, clients, jobs, catalogServices, isMounted, startDate, endDate]);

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

        {/* Contatori Operativi per Ufficio / Superadmin */}
        {(isOffice || isSuperadmin) && officeStats && (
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

        {/* Contatori Commerciali ed Operativi per Consulenti / Superadmin */}
        {(isConsultant || isSuperadmin) && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
                <CardDescription className="text-[10px] uppercase font-bold">Incidenza dei servizi presenti nei contratti attivi</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="h-[350px] w-full">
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

        {/* Nuova Sezione ANALISI per Superadmin */}
        {isSuperadmin && teamAnalysis.length > 0 && (
          <Card className="shadow-sm border-none bg-white overflow-hidden">
            <CardHeader className="bg-slate-50/50 border-b flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-xl font-black flex items-center gap-2 uppercase tracking-tighter">
                  <Target className="h-6 w-6 text-primary" /> Analisi Performance Team
                </CardTitle>
                <CardDescription className="text-[10px] font-bold uppercase">Dati aggregati per consulente nel periodo selezionato</CardDescription>
              </div>
              <Badge className="bg-primary text-white font-black px-3 h-6 uppercase text-[10px]">Superuser Analysis</Badge>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="w-full">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/30 h-14">
                      <TableHead className="font-black uppercase text-[10px] pl-6 min-w-[180px]">Consulente</TableHead>
                      <TableHead className="font-black uppercase text-[10px] text-center"><div className="flex flex-col items-center"><Building2 className="h-3.5 w-3.5 mb-1" /><span>Portafoglio</span></div></TableHead>
                      <TableHead className="font-black uppercase text-[10px] text-center"><div className="flex flex-col items-center"><UserPlus className="h-3.5 w-3.5 mb-1 text-purple-600" /><span>Nuovi</span></div></TableHead>
                      <TableHead className="font-black uppercase text-[10px] text-right"><div className="flex flex-col items-end"><Euro className="h-3.5 w-3.5 mb-1 text-green-600" /><span>Fatturato</span></div></TableHead>
                      <TableHead className="font-black uppercase text-[10px] text-right"><div className="flex flex-col items-end"><Wallet className="h-3.5 w-3.5 mb-1 text-blue-600" /><span>Da Incassare</span></div></TableHead>
                      <TableHead className="font-black uppercase text-[10px] text-right"><div className="flex flex-col items-end"><AlertTriangle className="h-3.5 w-3.5 mb-1 text-red-600" /><span>Insoluti</span></div></TableHead>
                      <TableHead className="font-black uppercase text-[10px] text-center"><div className="flex flex-col items-center"><Clock className="h-3.5 w-3.5 mb-1 text-orange-600" /><span>Attesa</span></div></TableHead>
                      <TableHead className="font-black uppercase text-[10px] text-center pr-6"><div className="flex flex-col items-center"><CheckCircle2 className="h-3.5 w-3.5 mb-1 text-emerald-600" /><span>Eseguite</span></div></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {teamAnalysis.map((item) => (
                      <TableRow key={item.id} className="hover:bg-slate-50/50 transition-colors h-16">
                        <TableCell className="pl-6">
                          <div className="flex flex-col">
                            <span className="font-black text-sm text-slate-800 uppercase leading-tight">{item.name}</span>
                            <span className="text-[9px] font-black uppercase text-primary tracking-widest">{item.role}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-center font-bold text-slate-600">{item.portafoglio}</TableCell>
                        <TableCell className="text-center">
                          {item.nuoviClienti > 0 ? (
                            <Badge className="bg-purple-100 text-purple-700 hover:bg-purple-100 border-none font-black text-[10px] px-2.5">+{item.nuoviClienti}</Badge>
                          ) : <span className="text-slate-300">—</span>}
                        </TableCell>
                        <TableCell className="text-right font-black text-green-600">€{item.fatturato.toLocaleString('it-IT')}</TableCell>
                        <TableCell className="text-right font-black text-blue-600">€{item.daIncassare.toLocaleString('it-IT')}</TableCell>
                        <TableCell className="text-right font-black text-red-600">€{item.insoluti.toLocaleString('it-IT')}</TableCell>
                        <TableCell className="text-center font-black text-orange-600">{item.scadenzeAttesa}</TableCell>
                        <TableCell className="text-center font-black text-emerald-600 pr-6">{item.scadenzeEseguite}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
