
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
  Receipt,
  Banknote,
  Upload,
  Loader2,
  FileText as FileIcon,
  Trash2
} from "lucide-react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser, useStorage } from "@/firebase";
import { useMemo, useState, useEffect, useRef } from "react";
import { format, isWithinInterval, parseISO, startOfMonth, endOfMonth, differenceInDays, endOfDay, startOfDay, parse } from "date-fns";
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
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, CartesianGrid, LabelList, Cell } from "recharts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Contract, ResolutionEntry } from "@/lib/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { uploadFileToStorage } from "@/lib/storage-utils";
import { cn } from "@/lib/utils";

const chartConfig = {
  count: {
    label: "Prestazioni",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig;

export default function DashboardPage() {
  const { jobs, updateJob } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Modal states
  const [isSuspendedModalOpen, setIsSuspendedModalOpen] = useState(false);
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [resolutionContractId, setResolutionContractId] = useState<string | null>(null);
  const [resolutionMessage, setResolutionMessage] = useState("");
  const [resolutionFiles, setResolutionFiles] = useState<Array<{ name: string, size: string, file: File }>>([]);
  const [isResolving, setIsResolving] = useState(false);
  const resolutionFileInputRef = useRef<HTMLInputElement>(null);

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

  const suspendedContractsList = useMemo(() => {
    return accessibleData.jobs.filter(j => (j.status === 'active' || j.status === 'scheduled') && j.items?.some(it => it.status === 'suspended'));
  }, [accessibleData.jobs]);

  const stats = useMemo(() => {
    if (!isMounted || !startDate || !endDate || !currentUserProfile) return [];
    
    const start = startOfDay(parseISO(startDate)); 
    const end = endOfDay(parseISO(endDate)); 
    const now = startOfDay(new Date());
    
    // Fatturato Periodo
    const jobsInPeriod = accessibleData.jobs.filter(job => {
      const jobDate = parseISO(job.startDate);
      return (job.status !== 'draft' && job.status !== 'scheduled') && isWithinInterval(jobDate, { start, end });
    });

    const totalRevenue = jobsInPeriod.reduce((acc, job) => acc + calculateTotalLordoForContract(job), 0);

    // Incassi Ricevuti nel periodo
    let totalCollectedInPeriod = 0;
    accessibleData.jobs.forEach(job => {
      if (job.status === 'draft' || job.status === 'scheduled') return;

      // 1. Acconto iniziale
      if (job.initialPayment && job.initialPayment > 0) {
        const jDate = parseISO(job.startDate);
        if (isWithinInterval(jDate, { start, end })) {
          totalCollectedInPeriod += job.initialPayment;
        }
      }

      // 2. Pagamenti diretti
      job.payments?.forEach(p => {
        try {
          const pDate = parseISO(p.date);
          if (isWithinInterval(pDate, { start, end })) {
            totalCollectedInPeriod += p.amount;
          }
        } catch(e) {}
      });

      // 3. Rate saldate
      job.installments?.forEach(inst => {
        if (inst.paid && inst.paidDate) {
          try {
            const pDate = parse(inst.paidDate, 'dd-MM-yyyy', new Date());
            if (isWithinInterval(pDate, { start, end })) {
              totalCollectedInPeriod += inst.amount;
            }
          } catch(e) {}
        }
      });
    });
    
    // Contatori Incassi (Globali)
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

          if (hasPlan) residuoRateale += residual;
          else if (isOverdue) totaleInsoluti += residual;
          else residuiDiretti += residual;
        }
      }
    });

    const pendingDeadlinesCount = accessibleData.jobs.filter(j => j.status === 'scheduled').reduce((acc, job) => 
      acc + (job.items?.filter(it => it.plannedDeadline && it.status !== 'completed' && it.status !== 'not_renewed' && isWithinInterval(parseISO(it.plannedDeadline), { start, end })).length || 0)
    , 0);

    const completedDeadlinesCount = accessibleData.jobs.filter(j => j.status === 'scheduled').reduce((acc, job) => 
      acc + (job.items?.filter(it => it.plannedDeadline && it.status === 'completed' && isWithinInterval(parseISO(it.plannedDeadline), { start, end })).length || 0)
    , 0);

    const suspendedCount = suspendedContractsList.length;

    const baseStats = [
      { id: 'fatturato', name: "Fatturato Periodo", value: `€${totalRevenue.toLocaleString('it-IT')}`, icon: Euro, color: "text-green-600", bg: "bg-green-100", description: "Contratti stipulati" },
    ];

    if (isSuperadmin) {
      baseStats.push({ id: 'incassi', name: "Incassi Ricevuti", value: `€${totalCollectedInPeriod.toLocaleString('it-IT')}`, icon: Banknote, color: "text-emerald-600", bg: "bg-emerald-100", description: "Effettivamente incassati" });
    }

    baseStats.push(
      { id: 'residui', name: "Residui Diretti", value: `€${residuiDiretti.toLocaleString('it-IT')}`, icon: Wallet, color: "text-blue-600", bg: "bg-blue-100", description: "Entro 60gg" },
      { id: 'rateale', name: "Residuo Rateale", value: `€${residuoRateale.toLocaleString('it-IT')}`, icon: Receipt, color: "text-purple-600", bg: "bg-purple-100", description: "Piani ammortamento" },
      { id: 'insoluti', name: "Totale Insoluti", value: `€${totaleInsoluti.toLocaleString('it-IT')}`, icon: AlertTriangle, color: "text-red-600", bg: "bg-red-100", description: "Oltre 60gg" }
    );

    // Show suspensions for everyone (Superadmin sees global, Consultants see theirs)
    baseStats.push({ 
      id: 'sospese', 
      name: "Lavorazioni Sospese", 
      value: suspendedCount.toString(), 
      icon: PauseCircle, 
      color: "text-orange-600", 
      bg: "bg-orange-100", 
      description: isAdminOrOffice ? "Blocchi globali sistema" : "Blocchi tuoi clienti",
      onClick: () => setIsSuspendedModalOpen(true)
    });

    baseStats.push(
      { id: 'scadenze', name: "Scadenze in Attesa", value: pendingDeadlinesCount.toString(), icon: Clock, color: "text-orange-600", bg: "bg-orange-100", description: "Periodo selezionato" },
      { id: 'completate', name: "Scadenze Completate", value: completedDeadlinesCount.toString(), icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-100", description: "Periodo selezionato" }
    );

    return baseStats;
  }, [accessibleData, startDate, endDate, isMounted, currentUserProfile, isSuperadmin, isAdminOrOffice, suspendedContractsList]);

  const officeStats = useMemo(() => {
    if (!isMounted || !currentUserProfile || !isAdminOrOffice) return null;

    const activeOrScheduled = jobs.filter(j => j.status === 'active' || j.status === 'scheduled');
    const allNonDraft = jobs.filter(j => j.status !== 'draft');
    
    const totalOfficeTasks = activeOrScheduled.filter(j => (j.globalAssignedToIds || []).length > 0).length;
    const myTasks = activeOrScheduled.filter(j => (j.globalAssignedToIds || []).some(id => myIdentityAliases.includes(id))).length;
    const myInProgress = activeOrScheduled.filter(j => (j.globalAssignedToIds || []).some(id => myIdentityAliases.includes(id)) && j.globalStatus === 'in_progress').length;
    const officeSuspended = activeOrScheduled.filter(j => (j.globalAssignedToIds || []).length > 0 && (j.items || []).some(item => item.status === 'suspended')).length;
    const totalCompleted = allNonDraft.filter(j => j.globalStatus === 'completed').length;

    return [
      { name: "Carico Totale Ufficio", value: totalOfficeTasks.toString(), icon: ClipboardList, color: "text-blue-600", bg: "bg-blue-100", description: "Commesse attive ufficio" },
      { name: "Le mie Lavorazioni", value: myTasks.toString(), icon: Briefcase, color: "text-primary", bg: "bg-primary/10", description: "Commesse assegnate a te" },
      { name: "In Corso (Personali)", value: myInProgress.toString(), icon: PlayCircle, color: "text-green-600", bg: "bg-green-100", description: "Tue commesse avviate" },
      { name: "Lavorazioni Sospese", value: officeSuspended.toString(), icon: PauseCircle, color: "text-amber-600", bg: "bg-amber-100", description: "Blocchi segnalati", onClick: () => setIsSuspendedModalOpen(true) },
      { name: "Anagrafica Clienti", value: clients.length.toString(), icon: Building2, color: "text-sidebar-foreground", bg: "bg-slate-100", description: "Database aziendale" },
      { name: "Completate", value: totalCompleted.toString(), icon: CheckCircle2, color: "text-purple-600", bg: "bg-purple-100", description: "Totale pratiche evase" },
    ];
  }, [jobs, clients, currentUserProfile, myIdentityAliases, isMounted, isAdminOrOffice]);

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
      name, count, percentage: totalItemsCount > 0 ? ((count / totalItemsCount) * 100).toFixed(1) : "0" 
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

    return { topSpenders: sortedClients.slice(0, 5), topServices };
  }, [accessibleData, clients, catalogServices, isMounted, startDate, endDate]);

  const handleResolveSuspension = async () => {
    if (!resolutionContractId || !resolutionMessage.trim() || !currentUserProfile) return;
    
    setIsResolving(true);
    try {
      const job = jobs.find(j => j.id === resolutionContractId);
      if (!job) throw new Error("Contratto non trovato");

      const uploadedFiles = [];
      for (const item of resolutionFiles) {
        const path = `resolutions/${resolutionContractId}/${Date.now()}_${item.name}`;
        const url = await uploadFileToStorage(storage, item.file, path);
        uploadedFiles.push({ name: item.name, size: item.size, url });
      }

      const resolution: ResolutionEntry = {
        id: `RES-${Date.now()}`,
        message: resolutionMessage.trim(),
        files: uploadedFiles,
        authorId: currentUserProfile.id,
        authorName: currentUserProfile.name,
        createdAt: format(new Date(), 'dd-MM-yyyy HH:mm')
      };

      const nextItems = (job.items || []).map(it => {
        if (it.status === 'suspended') return { ...it, status: 'in_progress' as const };
        return it;
      });

      const nextResolutions = [...(job.resolutions || []), resolution];

      updateJob(resolutionContractId, { 
        items: nextItems, 
        resolutions: nextResolutions,
        globalStatus: job.globalStatus === 'pending' ? 'in_progress' : job.globalStatus
      });

      const client = clients.find(c => c.id === job.clientId);
      addNotification({
        title: "Sospensione Risolta",
        message: `La sospensione sulla pratica ${job.id} (Cliente: ${client?.name}) è stata risolta. I lavori sono stati riportati in corso.\n\nNota: ${resolutionMessage.trim()}`,
        type: 'status_change',
        metadata: { contractId: job.id, clientId: job.clientId, clientName: client?.name, authorId: currentUserProfile.id, authorName: currentUserProfile.name }
      });

      toast({ title: "Sospensione Risolta", description: "La pratica è stata riportata in lavorazione." });
      setIsResolveModalOpen(false);
      setResolutionMessage("");
      setResolutionFiles([]);
      setResolutionContractId(null);
    } catch (err) {
      toast({ title: "Errore", description: "Impossibile risolvere la sospensione.", variant: "destructive" });
    } finally {
      setIsResolving(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newList = [...resolutionFiles];
    for (let i = 0; i < files.length; i++) {
      newList.push({ name: files[i].name, size: (files[i].size / 1024).toFixed(1) + " KB", file: files[i] });
    }
    setResolutionFiles(newList);
  };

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
              <Label className="text-[10px] font-black uppercase text-muted-foreground flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Periodo Dal</Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-9 font-bold bg-slate-50 border-none shadow-inner" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase text-muted-foreground flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Al</Label>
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
              <Card 
                key={stat.name} 
                className={cn(
                  "shadow-sm border-none bg-white hover:ring-2 ring-primary/10 transition-all overflow-hidden",
                  stat.onClick && "cursor-pointer active:scale-95"
                )}
                onClick={stat.onClick}
              >
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-[9px] uppercase tracking-widest font-black text-muted-foreground">{stat.name}</CardTitle>
                  <div className={`${stat.bg} ${stat.color} p-2 rounded-lg`}><stat.icon className="h-4 w-4" /></div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-black tracking-tight">{stat.value}</div>
                  <p className="text-[9px] font-bold text-muted-foreground uppercase mt-1">{stat.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {stats.map((stat: any) => (
            <Card 
              key={stat.id} 
              className={cn(
                "shadow-sm border-none bg-card hover:ring-2 ring-primary/10 transition-all overflow-hidden",
                stat.onClick ? "cursor-pointer active:scale-95" : "cursor-default"
              )}
              onClick={stat.onClick}
            >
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

        {analyticalData && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
            <Card className="col-span-4 shadow-sm border-none bg-white overflow-hidden">
              <CardHeader className="bg-slate-50/50 border-b">
                <CardTitle className="text-lg font-black flex items-center gap-2">
                  <Layers className="h-5 w-5 text-primary" /> Distribuzione Servizi Contrattualizzati
                </CardTitle>
                <CardDescription className="text-[10px] uppercase font-bold">Incidenza dei servizi ({isAdminOrOffice ? 'Dato Globale' : 'Tuoi Dati'})</CardDescription>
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
            <div className="col-span-3">
              <Card className="shadow-sm border-none bg-white overflow-hidden h-full">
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
                          <div className="text-right"><span className="text-sm font-black text-green-600">€{item.total.toLocaleString('it-IT')}</span></div>
                        </div>
                      ))}
                    </div>
                  ) : <p className="p-6 text-sm text-muted-foreground italic text-center">Nessun dato nel periodo.</p>}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>

      {/* Modal Lavorazioni Sospese */}
      <Dialog open={isSuspendedModalOpen} onOpenChange={setIsSuspendedModalOpen}>
        <DialogContent className="sm:max-w-[800px] h-[70vh] rounded-[2.5rem] p-0 border-none shadow-2xl overflow-hidden flex flex-col">
          <DialogHeader className="p-8 border-b bg-orange-50/50 shrink-0">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-orange-600 text-white rounded-2xl shadow-lg"><AlertTriangle className="h-8 w-8" /></div>
              <div><DialogTitle className="text-2xl font-black">Lavorazioni Sospese</DialogTitle><p className="text-[10px] font-black uppercase text-orange-600 mt-1">Monitoraggio blocchi tecnici portafoglio</p></div>
            </div>
          </DialogHeader>
          <ScrollArea className="flex-1 bg-white">
            <div className="p-8 space-y-4">
              {suspendedContractsList.length > 0 ? (
                suspendedContractsList.map(j => {
                  const client = clients.find(c => c.id === j.clientId);
                  const suspendedItems = j.items?.filter(it => it.status === 'suspended') || [];
                  return (
                    <Card key={j.id} className="p-5 border-none shadow-sm bg-slate-50/50 hover:bg-slate-50 transition-all flex items-center justify-between group rounded-3xl">
                      <div className="flex-1 min-w-0 pr-4">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-black text-orange-600 uppercase text-[10px]">{j.id}</span>
                          <Badge className="bg-orange-100 text-orange-700 text-[8px] h-4">{suspendedItems.length} RIGHE BLOCCATE</Badge>
                        </div>
                        <p className="font-black text-sm uppercase text-slate-800 truncate">{client?.name}</p>
                        <p className="text-[10px] font-bold text-muted-foreground italic truncate">"{suspendedItems[0]?.suspensionInfo?.reason}"</p>
                      </div>
                      <Button 
                        size="sm" 
                        className="bg-green-600 hover:bg-green-700 text-white font-black text-[10px] uppercase h-10 px-6 rounded-xl gap-2 shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => { setResolutionContractId(j.id); setIsResolveModalOpen(true); }}
                      >
                        <PlayCircle className="h-4 w-4" /> Risolvi
                      </Button>
                    </Card>
                  );
                })
              ) : (
                <div className="py-20 text-center text-slate-400 italic font-medium uppercase text-xs">Nessuna sospensione attiva nel tuo portafoglio.</div>
              )}
            </div>
          </ScrollArea>
          <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0"><Button variant="outline" onClick={() => setIsSuspendedModalOpen(false)} className="rounded-xl font-bold">Chiudi</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Wizard Risoluzione Sospensione */}
      <Dialog open={isResolveModalOpen} onOpenChange={setIsResolveModalOpen}>
        <DialogContent className="sm:max-w-[650px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
          <DialogHeader className="p-8 border-b bg-green-50/50 shrink-0">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg"><PlayCircle className="h-8 w-8" /></div>
              <div><DialogTitle className="text-2xl font-black">Risolvi Sospensione</DialogTitle><p className="text-[10px] font-black uppercase text-green-600 mt-1">Sblocco Pratica {resolutionContractId}</p></div>
            </div>
          </DialogHeader>
          <div className="p-8 space-y-6 bg-white">
            <div className="space-y-3">
              <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Relazione di Sblocco e Note Operative *</Label>
              <Textarea 
                placeholder="Descrivi come è stata risolta la sospensione..."
                className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner p-4 font-medium"
                value={resolutionMessage}
                onChange={e => setResolutionMessage(e.target.value)}
              />
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Allegati Integrativi</Label>
                <Button variant="outline" size="sm" className="h-8 rounded-lg font-black text-[9px] uppercase border-primary text-primary gap-2" onClick={() => resolutionFileInputRef.current?.click()}><Upload className="h-3 w-3" /> Aggiungi File</Button>
                <input type="file" multiple className="hidden" ref={resolutionFileInputRef} onChange={handleFileChange} />
              </div>
              <div className="grid grid-cols-1 gap-2">
                {resolutionFiles.map((f, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border">
                    <div className="flex items-center gap-3"><FileIcon className="h-4 w-4 text-primary" /><div className="flex flex-col"><span className="text-xs font-bold text-slate-700 truncate max-w-[200px]">{f.name}</span><span className="text-[9px] font-black text-slate-400 uppercase">{f.size}</span></div></div>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setResolutionFiles(prev => prev.filter((_, idx) => idx !== i))}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
            <Button variant="ghost" onClick={() => setIsResolveModalOpen(false)} className="font-bold rounded-xl h-12 px-8">Annulla</Button>
            <Button onClick={handleResolveSuspension} disabled={!resolutionMessage.trim() || isResolving} className="font-black px-12 rounded-xl h-14 bg-green-600 text-white shadow-lg shadow-green-200 gap-2">{isResolving ? <Loader2 className="h-5 w-5 animate-spin" /> : <PlayCircle className="h-5 w-5" />} Conferma Sblocco</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
