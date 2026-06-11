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
  Trash2,
  MapPin,
  ArrowRight,
  RotateCcw,
  User,
  MessageSquare,
  Trophy,
  ChartBarIncreasing
} from "lucide-react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser, useStorage } from "@/firebase";
import { useMemo, useState, useEffect, useRef } from "react";
import { format, isWithinInterval, parseISO, startOfMonth, endOfMonth, differenceInDays, endOfDay, startOfDay, parse, isValid, getYear, getMonth } from "date-fns";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  ChartContainer, 
  ChartTooltip, 
  ChartTooltipContent,
  type ChartConfig
} from "@/components/ui/chart";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, CartesianGrid, LabelList, Cell, Area, AreaChart, Tooltip } from "recharts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Contract, ResolutionEntry, Client } from "@/lib/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { uploadFileToStorage } from "@/lib/storage-utils";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const chartConfig = {
  count: {
    label: "Prestazioni",
    color: "hsl(var(--primary))",
  },
  revenue: {
    label: "Fatturato Lordo (€)",
    color: "#10b981",
  },
  pending: {
    label: "Residui (€)",
    color: "#3b82f6",
  },
  overdue: {
    label: "Insoluti (€)",
    color: "#ef4444",
  }
} satisfies ChartConfig;

const MONTHS_IT = ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu", "Lug", "Ago", "Set", "Ott", "Nov", "Dic"];

export default function DashboardPage() {
  const { jobs, updateJob } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());

  // Modal states
  const [isSuspendedModalOpen, setIsSuspendedModalOpen] = useState(false);
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [isDeadlinesModalOpen, setIsDeadlinesModalOpen] = useState(false);
  const [isClientsModalOpen, setIsClientsModalOpen] = useState(false);
  const [isMyTasksModalOpen, setIsMyTasksModalOpen] = useState(false);
  const [isCompletedPracticesModalOpen, setIsCompletedPracticesModalOpen] = useState(false);
  
  const [deadlineModalType, setDeadlineModalType] = useState<'pending' | 'completed'>('pending');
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

    let totalTaxableAdjusted = (contract.value || 0);
    let totalVat = 0;

    items.forEach(item => {
      const billableCount = (item.trainees && item.trainees.length > 0) 
        ? item.trainees.filter(t => !t.isFree).length 
        : (item.qty || 1);
      const itemTaxableAdjusted = (item.price * billableCount) * adjFactor;
      totalVat += itemTaxableAdjusted * ((item.taxRate ?? 22) / 100);
    });

    return totalTaxableAdjusted + totalVat;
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

  const accessibleData = useMemo(() => {
    if (!currentUserProfile || !isMounted) return { jobs: [], clients: [] };
    
    if (isAdminOrOffice) {
      return { jobs, clients };
    }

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
    const list: any[] = [];
    accessibleData.jobs.forEach(j => {
      if (j.status !== 'active' && j.status !== 'scheduled') return;
      const client = clients.find(c => c.id === j.clientId);
      if (!client || client.isArchived) return;

      j.items?.forEach((item, index) => {
        if (item.status === 'suspended') {
          const consultant = users.find(u => u.id === j.createdBy);
          list.push({
            id: j.id,
            jobId: j.id,
            clientId: j.clientId,
            clientName: client?.name || "N/D",
            serviceName: item.name,
            reason: item.suspensionInfo?.reason || "Nessuna motivazione inserita",
            date: item.suspensionInfo?.date || "Data N/D",
            consultantName: consultant?.name || "N/D",
            itemIndex: index
          });
        }
      });
    });
    return list;
  }, [accessibleData.jobs, clients, users]);

  const myInProgressJobs = useMemo(() => {
    if (!currentUserProfile) return [];
    return accessibleData.jobs.filter(j => {
      const client = clients.find(c => c.id === j.clientId);
      if (!client || client.isArchived) return false;
      
      return (j.status === 'active' || j.status === 'scheduled') && 
      (j.globalAssignedToIds || []).some(id => myIdentityAliases.includes(id)) &&
      j.globalStatus !== 'completed' &&
      !j.items?.some(it => it.status === 'suspended');
    });
  }, [accessibleData.jobs, clients, currentUserProfile, myIdentityAliases]);

  const completedPracticesList = useMemo(() => {
    return accessibleData.jobs.filter(j => {
      const client = clients.find(c => c.id === j.clientId);
      if (!client || client.isArchived) return false;
      return (j.status === 'active' || j.status === 'archived') && j.globalStatus === 'completed';
    });
  }, [accessibleData.jobs, clients]);

  const newClientsInPeriod = useMemo(() => {
    if (!isMounted || !startDate || !endDate) return [];
    const start = startOfDay(parseISO(startDate));
    const end = endOfDay(parseISO(endDate));

    return accessibleData.clients.filter(c => {
      if (!c.createdAt || c.isArchived) return false;
      const cDate = parseISO(c.createdAt);
      return isWithinInterval(cDate, { start, end });
    });
  }, [accessibleData.clients, startDate, endDate, isMounted]);

  const deadlinesInPeriod = useMemo(() => {
    if (!isMounted || !startDate || !endDate) return { pending: [], completed: [] };
    const start = startOfDay(parseISO(startDate));
    const end = endOfDay(parseISO(endDate));

    const pending: any[] = [];
    const completed: any[] = [];

    accessibleData.jobs.filter(j => j.status === 'scheduled').forEach(job => {
      const client = clients.find(c => c.id === job.clientId);
      if (!client || client.isArchived) return;

      job.items?.forEach((item, index) => {
        if (!item.plannedDeadline) return;
        const d = parseISO(item.plannedDeadline);
        if (isWithinInterval(d, { start, end })) {
          const entry = {
            ...item,
            uniqueId: `${job.id}-${index}`,
            clientName: client?.name || "N/D",
            clientCity: client?.city || "",
            clientProvince: client?.province || "",
            clientId: job.clientId,
            jobId: job.id,
            deadline: item.plannedDeadline
          };
          if (item.status === 'completed') completed.push(entry);
          else if (item.status === 'pending' || item.status === 'in_progress') pending.push(entry);
        }
      });
    });

    return { pending, completed };
  }, [accessibleData.jobs, clients, startDate, endDate, isMounted]);

  const stats = useMemo(() => {
    if (!isMounted || !startDate || !endDate || !currentUserProfile) return [];
    
    const start = startOfDay(parseISO(startDate)); 
    const end = endOfDay(parseISO(endDate)); 
    const now = startOfDay(new Date());
    
    const jobsInPeriod = accessibleData.jobs.filter(job => {
      if (job.status === 'draft' || job.status === 'scheduled') return false;
      const client = clients.find(c => c.id === job.clientId);
      if (!client || client.isArchived) return false;
      
      const jobDate = parseISO(job.startDate);
      return isWithinInterval(jobDate, { start, end });
    });

    const totalRevenue = jobsInPeriod.reduce((acc, job) => acc + calculateTotalLordoForContract(job), 0);

    let totalCollectedInPeriod = 0;
    accessibleData.jobs.forEach(job => {
      if (job.status === 'draft' || job.status === 'scheduled') return;
      const client = clients.find(c => c.id === job.clientId);
      if (!client || client.isArchived) return;

      if (job.initialPayment && job.initialPayment > 0) {
        const jDate = parseISO(job.startDate);
        if (isWithinInterval(jDate, { start, end })) totalCollectedInPeriod += job.initialPayment;
      }
      job.payments?.forEach(p => {
        try {
          const pDate = parseISO(p.date);
          if (isWithinInterval(pDate, { start, end })) totalCollectedInPeriod += p.amount;
        } catch(e) {}
      });
      job.installments?.forEach(inst => {
        if (inst.paid && inst.paidDate) {
          try {
            const pDate = parse(inst.paidDate, 'dd-MM-yyyy', new Date());
            if (isWithinInterval(pDate, { start, end })) totalCollectedInPeriod += inst.amount;
          } catch(e) {}
        }
      });
    });
    
    let residuiDiretti = 0;
    let residuoRateale = 0;
    let totaleInsoluti = 0;

    accessibleData.jobs.forEach(job => {
      if (job.status === 'draft' || job.status === 'scheduled') return;
      const client = clients.find(c => c.id === job.clientId);
      if (!client || client.isArchived) return;

      if (job.status === 'active' || job.status === 'archived') {
        const totalLordo = calculateTotalLordoForContract(job);
        const initial = job.initialPayment || 0;
        const extraPayments = (job.payments || []).reduce((acc, p) => acc + p.amount, 0);
        const paidInstallments = (job.installments || []).filter(i => i.paid).reduce((iAcc, inst) => iAcc + inst.amount, 0);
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

    const totalActiveClients = accessibleData.clients.filter(c => !c.isArchived).length;

    const baseStats = [
      { id: 'anagrafica', name: "Anagrafica Clienti", value: totalActiveClients.toString(), icon: Users, color: "text-slate-600", bg: "bg-slate-100", description: isAdminOrOffice ? "Database attivo globale" : "Mio Portafoglio / Area", onClick: () => router.push('/clients') },
      { id: 'fatturato', name: "Fatturato Periodo", value: `€${totalRevenue.toLocaleString('it-IT')}`, icon: Euro, color: "text-green-600", bg: "bg-green-100", description: "Contratti stipulati" },
      { id: 'incassi', name: "Incassi Ricevuti", value: `€${totalCollectedInPeriod.toLocaleString('it-IT')}`, icon: Banknote, color: "text-emerald-600", bg: "bg-emerald-100", description: "Somme incassate" },
      { id: 'nuovi_clienti', name: "Nuovi Clienti", value: newClientsInPeriod.length.toString(), icon: UserPlus, color: "text-indigo-600", bg: "bg-indigo-100", description: "Periodo selezionato", onClick: () => setIsClientsModalOpen(true) },
      { id: 'residui', name: "Residui Diretti", value: `€${residuiDiretti.toLocaleString('it-IT')}`, icon: Wallet, color: "text-blue-600", bg: "bg-blue-100", description: "Entro 60gg" },
      { id: 'rateale', name: "Residuo Rateale", value: `€${residuoRateale.toLocaleString('it-IT')}`, icon: Receipt, color: "text-purple-600", bg: "bg-purple-100", description: "Piani ammortamento" },
      { id: 'insoluti', name: "Totale Insoluti", value: `€${totaleInsoluti.toLocaleString('it-IT')}`, icon: AlertTriangle, color: "text-red-600", bg: "bg-red-100", description: "Oltre 60gg" },
      { id: 'sospese', name: "Lavorazioni Sospese", value: suspendedContractsList.length.toString(), icon: PauseCircle, color: "text-orange-600", bg: "bg-orange-100", description: "Blocchi tecnici", onClick: () => setIsSuspendedModalOpen(true) },
      { id: 'scadenze', name: "Scadenze in Attesa", value: deadlinesInPeriod.pending.length.toString(), icon: Clock, color: "text-orange-600", bg: "bg-orange-100", description: "Periodo selezionato", onClick: () => { setDeadlineModalType('pending'); setIsDeadlinesModalOpen(true); } },
      { id: 'scadenze_completate', name: "Scadenze Completate", value: deadlinesInPeriod.completed.length.toString(), icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-100", description: "Periodo selezionato", onClick: () => { setDeadlineModalType('completed'); setIsDeadlinesModalOpen(true); } }
    ];

    return baseStats;
  }, [accessibleData, startDate, endDate, isMounted, currentUserProfile, isAdminOrOffice, suspendedContractsList, newClientsInPeriod, deadlinesInPeriod, myInProgressJobs, myIdentityAliases, router, clients]);

  const officeStats = useMemo(() => {
    if (!isMounted || !currentUserProfile || !isAdminOrOffice) return null;
    const activeOrScheduled = jobs.filter(j => j.status === 'active' || j.status === 'scheduled');
    
    // Filter out jobs for archived clients
    const validJobs = activeOrScheduled.filter(j => {
      const client = clients.find(c => c.id === j.clientId);
      return client && !client.isArchived;
    });

    const totalOfficeTasks = validJobs.filter(j => (j.globalAssignedToIds || []).length > 0).length;
    const myTasks = validJobs.filter(j => (j.globalAssignedToIds || []).some(id => myIdentityAliases.includes(id))).length;
    
    return [
      { id: 'office_total', name: "Carico Totale Ufficio", value: totalOfficeTasks.toString(), icon: ClipboardList, color: "text-blue-600", bg: "bg-blue-100", description: "Commesse attive ufficio", onClick: () => router.push('/office-tasks') },
      { id: 'office_mine', name: "Le mie Lavorazioni", value: myTasks.toString(), icon: Briefcase, color: "text-primary", bg: "bg-primary/10", description: "Commesse assegnate a te", onClick: () => setIsMyTasksModalOpen(true) },
      { id: 'in_corso_personali', name: "In Corso (Personali)", value: myInProgressJobs.length.toString(), icon: PlayCircle, color: "text-indigo-600", bg: "bg-indigo-100", description: "Mie lavorazioni attive", onClick: () => setIsMyTasksModalOpen(true) },
      { id: 'completate_totale', name: "Completate (Pratiche)", value: completedPracticesList.length.toString(), icon: Trophy, color: "text-emerald-600", bg: "bg-emerald-100", description: "Storico totale (incl. archivio)", onClick: () => setIsCompletedPracticesModalOpen(true) },
    ];
  }, [jobs, currentUserProfile, myIdentityAliases, isMounted, isAdminOrOffice, myInProgressJobs, completedPracticesList, router, clients]);

  const analyticalData = useMemo(() => {
    if (!isMounted) return null;
    
    const activeAndArchived = accessibleData.jobs.filter(job => {
      if (job.status !== 'active' && job.status !== 'archived') return false;
      const client = clients.find(c => c.id === job.clientId);
      return client && !client.isArchived;
    });

    const categoryStats: Record<string, { count: number, revenue: number }> = {};
    let totalItemsCount = 0;

    activeAndArchived.forEach(job => {
      const adjType = job.adjustmentType || 'none';
      const adjPerc = job.adjustmentPercentage || 0;
      const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);

      job.items?.forEach(item => {
        const service = catalogServices.find(s => s.id === item.serviceId);
        const catName = service?.category || "Altro";
        
        const billableCount = (item.trainees && item.trainees.length > 0)
          ? item.trainees.filter(t => !t.isFree).length
          : (item.qty || 1);
        
        const itemLordo = (item.price * billableCount) * adjFactor * (1 + (item.taxRate ?? 22) / 100); 

        if (!categoryStats[catName]) categoryStats[catName] = { count: 0, revenue: 0 };
        categoryStats[catName].count += 1;
        categoryStats[catName].revenue += itemLordo;
        totalItemsCount++;
      });
    });

    const topServices = Object.entries(categoryStats).map(([name, data]) => ({ 
      name, 
      count: data.count,
      revenue: data.revenue,
      percentage: totalItemsCount > 0 ? ((data.count / totalItemsCount) * 100).toFixed(1) : "0" 
    })).sort((a, b) => b.revenue - a.revenue);

    const start = startDate ? startOfDay(parseISO(startDate)) : new Date(0);
    const end = endDate ? endOfDay(parseISO(endDate)) : new Date();
    const periodJobs = accessibleData.jobs.filter(job => {
      if (job.status === 'draft' || job.status === 'scheduled') return false;
      const client = clients.find(c => c.id === job.clientId);
      if (!client || client.isArchived) return false;
      
      const jobDate = parseISO(job.startDate);
      return isWithinInterval(jobDate, { start, end });
    });

    const clientRevenue: Record<string, number> = {};
    periodJobs.forEach(job => {
      if (job.clientId) clientRevenue[job.clientId] = (clientRevenue[job.clientId] || 0) + calculateTotalLordoForContract(job);
    });

    const sortedClients = Object.entries(clientRevenue)
      .map(([id, total]) => ({ id, client: clients.find(c => c.id === id), total }))
      .sort((a, b) => b.total - a.total);

    const topSpenders = sortedClients.slice(0, 8);
    const lowSpenders = [...sortedClients].reverse().slice(0, 8);

    return { topSpenders, lowSpenders, topServices };
  }, [accessibleData, clients, catalogServices, isMounted, startDate, endDate]);

  const monthlyRevenueData = useMemo(() => {
    if (!isMounted || !selectedYear) return [];
    
    const yearNum = parseInt(selectedYear);
    const yearData = Array.from({ length: 12 }, (_, i) => ({
      month: MONTHS_IT[i],
      revenue: 0,
      pending: 0,
      overdue: 0,
      monthIndex: i
    }));

    const now = startOfDay(new Date());

    accessibleData.jobs.forEach(job => {
      if (job.status === 'draft' || job.status === 'scheduled') return;
      const client = clients.find(c => c.id === job.clientId);
      if (!client || client.isArchived) return;

      const jDate = parseISO(job.startDate);
      if (getYear(jDate) === yearNum) {
        const mIdx = getMonth(jDate);
        const totalLordo = calculateTotalLordoForContract(job);
        yearData[mIdx].revenue += totalLordo;

        // Calcolo residui e insoluti per il grafico mensile in modo analitico
        const initial = job.initialPayment || 0;
        const extraPayments = (job.payments || []).reduce((acc, p) => acc + p.amount, 0);
        const paidInstallments = (job.installments || []).filter(i => i.paid).reduce((iAcc, inst) => iAcc + inst.amount, 0);
        const collected = initial + extraPayments + paidInstallments;
        const residual = Math.max(0, totalLordo - collected);

        if (residual > 0.01) {
          const daysPassed = differenceInDays(now, jDate);
          const hasPlan = job.installments && job.installments.length > 0;
          if (daysPassed > 60 && !hasPlan) {
            yearData[mIdx].overdue += residual;
          } else {
            yearData[mIdx].pending += residual;
          }
        }
      }
    });

    return yearData;
  }, [accessibleData.jobs, selectedYear, isMounted, clients]);

  const availableYears = useMemo(() => {
    const years = new Set<number>();
    years.add(new Date().getFullYear());
    accessibleData.jobs.forEach(j => {
      const y = getYear(parseISO(j.startDate));
      if (!isNaN(y)) years.add(y);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [accessibleData.jobs]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newList = [...resolutionFiles];
    for (let i = 0; i < files.length; i++) {
      newList.push({
        name: files[i].name,
        size: (files[i].size / 1024).toFixed(1) + " KB",
        file: files[i]
      });
    }
    setResolutionFiles(newList);
  };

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
      const resolution: ResolutionEntry = { id: `RES-${Date.now()}`, message: resolutionMessage.trim(), files: uploadedFiles, authorId: currentUserProfile.id, authorName: currentUserProfile.name, createdAt: format(new Date(), 'dd-MM-yyyy HH:mm') };
      const nextItems = (job.items || []).map(it => it.status === 'suspended' ? { ...it, status: 'in_progress' as const } : it);
      const nextResolutions = [...(job.resolutions || []), resolution];
      updateJob(resolutionContractId, { items: nextItems, resolutions: nextResolutions, globalStatus: job.globalStatus === 'pending' ? 'in_progress' : job.globalStatus });
      toast({ title: "Sospensione Risolta" });
      setIsResolveModalOpen(false); setResolutionMessage(""); setResolutionFiles([]); setResolutionContractId(null);
    } catch (err) { toast({ title: "Errore", variant: "destructive" }); }
    finally { setIsResolving(false); }
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8 pb-20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Dashboard {currentUserProfile?.role || 'Utente'}</h1><p className="text-muted-foreground font-medium">Monitoraggio flussi e andamento commerciale.</p></div>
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

        {/* RIGA 1: KPI OPERATIVI UFFICIO */}
        {isAdminOrOffice && officeStats && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 animate-in fade-in slide-in-from-top-4">
            {officeStats.map((stat) => (
              <Card key={stat.id} className={cn("shadow-sm border-none bg-white overflow-hidden transition-all hover:ring-2 ring-primary/5", stat.onClick && "cursor-pointer active:scale-95")} onClick={stat.onClick}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-[9px] uppercase tracking-widest font-black text-muted-foreground">{stat.name}</CardTitle>
                  <div className={`${stat.bg} ${stat.color} p-2 rounded-lg`}><stat.icon className="h-4 w-4" /></div>
                </CardHeader>
                <CardContent><div className="text-2xl font-black tracking-tight">{stat.value}</div><p className="text-[9px] font-bold text-muted-foreground uppercase mt-1 flex items-center gap-1">{stat.description} {stat.onClick && <ArrowUpRight className="h-2 w-2 opacity-30" />}</p></CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* RIGA 2: ANAGRAFICA E NUOVI CLIENTI */}
        <div className="grid gap-4 md:grid-cols-2 animate-in fade-in slide-in-from-top-4">
          {stats.filter(s => s.id === 'anagrafica' || s.id === 'nuovi_clienti').map((stat: any) => (
            <Card key={stat.id} className={cn("shadow-sm border-none bg-card hover:ring-2 ring-primary/10 transition-all overflow-hidden", stat.onClick ? "cursor-pointer active:scale-95" : "cursor-default")} onClick={stat.onClick}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs uppercase tracking-widest font-black text-muted-foreground">{stat.name}</CardTitle>
                <div className={`${stat.bg} ${stat.color} p-2.5 rounded-xl shadow-sm`}><stat.icon className="h-5 w-5" /></div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-black tracking-tight mb-1">{stat.value}</div>
                <p className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">{stat.description} {stat.onClick && <ArrowUpRight className="h-2 w-2 opacity-30" />}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* RIGA 3: KPI FINANZIARI E TECNICI */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {stats.filter(s => s.id !== 'anagrafica' && s.id !== 'nuovi_clienti').map((stat: any) => (
            <Card key={stat.id} className={cn("shadow-sm border-none bg-card hover:ring-2 ring-primary/10 transition-all overflow-hidden", stat.onClick ? "cursor-pointer active:scale-95" : "cursor-default")} onClick={stat.onClick}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs uppercase tracking-widest font-black text-muted-foreground">{stat.name}</CardTitle>
                <div className={`${stat.bg} ${stat.color} p-2.5 rounded-xl shadow-sm`}><stat.icon className="h-5 w-5" /></div>
              </CardHeader>
              <CardContent><div className="text-2xl font-black tracking-tight mb-1">{stat.value}</div><p className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">{stat.description} {stat.onClick && <ArrowUpRight className="h-2 w-2 opacity-30" />}</p></CardContent>
            </Card>
          ))}
        </div>

        {/* RIGA 4: DISTRIBUZIONE SERVIZI (FULL WIDTH) */}
        {analyticalData && (
          <Card className="shadow-sm border-none bg-white overflow-hidden">
            <CardHeader className="bg-slate-50/50 border-b flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-xl font-black flex items-center gap-2 uppercase tracking-tighter"><Layers className="h-6 w-6 text-primary" /> Distribuzione Portfolio Servizi</CardTitle>
                <CardDescription className="text-[10px] uppercase font-bold">Volume prestazioni e fatturato lordo per categoria di servizio</CardDescription>
              </div>
              <Badge variant="outline" className="bg-white text-primary border-primary/20 font-black uppercase text-[10px] h-6">Analitica Portfolio</Badge>
            </CardHeader>
            <CardContent className="pt-10 flex justify-center items-center">
              <div className="h-[500px] w-full max-w-5xl">
                <ChartContainer config={chartConfig}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart 
                      data={analyticalData.topServices} 
                      margin={{ left: 10, right: 10, top: 40, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis 
                        dataKey="name" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={false}
                      />
                      <YAxis hide domain={[0, 'dataMax + 2']} />
                      <Tooltip 
                        cursor={{ fill: 'rgba(0,0,0,0.02)' }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-white p-4 border rounded-2xl shadow-xl space-y-1">
                                <p className="text-[10px] font-black uppercase text-primary tracking-widest">{data.name}</p>
                                <p className="text-sm font-black text-slate-800">Fatturato: €{data.revenue.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</p>
                                <p className="text-xs font-bold text-slate-500 uppercase">N. Servizi: {data.count}</p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar dataKey="count" radius={[8, 8, 0, 0]} barSize={40}>
                        <LabelList 
                          dataKey="count" 
                          position="top" 
                          style={{ fontSize: '11px', fontWeight: '900', fill: '#456BB8' }} 
                          offset={10}
                        />
                        {analyticalData.topServices.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#456BB8' : '#61B9ED'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </div>
            </CardContent>
          </Card>
        )}

        {/* RIGA 5: TOP & LOW SPENDER (TWO COLUMNS) */}
        {analyticalData && (
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="shadow-sm border-none bg-white overflow-hidden group">
              <CardHeader className="bg-green-50/50 border-b border-green-100 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-black uppercase tracking-widest text-green-700 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" /> Top Spender
                  </CardTitle>
                  <CardDescription className="text-[9px] uppercase font-bold text-green-600/70">Clienti a maggior valore nel periodo</CardDescription>
                </div>
                <Trophy className="h-6 w-6 text-green-600 opacity-20 group-hover:opacity-100 transition-opacity" />
              </CardHeader>
              <CardContent className="p-0">
                {analyticalData.topSpenders.length > 0 ? (
                  <div className="divide-y divide-green-50">
                    {analyticalData.topSpenders.map((item) => (
                      <div key={item.id} className="p-5 flex items-center justify-between hover:bg-green-50/30 transition-colors cursor-pointer" onClick={() => router.push(`/clients/${item.id}`)}>
                        <div className="flex flex-col min-w-0 pr-4">
                          <span className="text-sm font-black text-slate-800 uppercase truncate">{item.client?.name}</span>
                          <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1.5 mt-0.5">
                            <MapPin className="h-2.5 w-2.5" /> {item.client?.city} ({item.client?.province})
                          </span>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[9px] font-black text-slate-400 uppercase leading-none mb-1">Fatturato Lordo</p>
                          <span className="text-base font-black text-green-600">€{item.total.toLocaleString('it-IT')}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <div className="p-10 text-center text-slate-300 font-bold uppercase text-xs italic">Nessun dato finanziario nel periodo</div>}
              </CardContent>
            </Card>

            <Card className="shadow-sm border-none bg-white overflow-hidden group">
              <CardHeader className="bg-slate-50 border-b border-slate-100 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-600 flex items-center gap-2">
                    <TrendingDown className="h-4 w-4" /> Low Spender
                  </CardTitle>
                  <CardDescription className="text-[9px] uppercase font-bold text-slate-400">Clienti con minor fatturato nel periodo</CardDescription>
                </div>
                <ChartBarIncreasing className="h-6 w-6 text-slate-400 opacity-20 group-hover:opacity-100 transition-opacity" />
              </CardHeader>
              <CardContent className="p-0">
                {analyticalData.lowSpenders.length > 0 ? (
                  <div className="divide-y divide-slate-50">
                    {analyticalData.lowSpenders.map((item) => (
                      <div key={item.id} className="p-5 flex items-center justify-between hover:bg-slate-50/50 transition-colors cursor-pointer" onClick={() => router.push(`/clients/${item.id}`)}>
                        <div className="flex flex-col min-w-0 pr-4">
                          <span className="text-sm font-black text-slate-800 uppercase truncate">{item.client?.name}</span>
                          <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1.5 mt-0.5">
                            <MapPin className="h-2.5 w-2.5" /> {item.client?.city}
                          </span>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[9px] font-black text-slate-400 uppercase leading-none mb-1">Fatturato Lordo</p>
                          <span className="text-base font-black text-slate-700">€{item.total.toLocaleString('it-IT')}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <div className="p-10 text-center text-slate-300 font-bold uppercase text-xs italic">Nessun dato finanziario nel periodo</div>}
              </CardContent>
            </Card>
          </div>
        )}

        {/* RIGA 6: ANDAMENTO FATTURATO MENSILE (FULL WIDTH) */}
        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardHeader className="bg-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-6 p-8">
            <div className="space-y-1">
              <CardTitle className="text-xl font-black flex items-center gap-3 uppercase tracking-tighter">
                <BarChart3 className="h-7 w-7 text-primary-foreground/80" /> Andamento Fatturato Mensile
              </CardTitle>
              <CardDescription className="text-[10px] font-bold uppercase text-slate-400">Analisi comparativa del fatturato lordo, residui e insoluti (IVA reale per riga)</CardDescription>
            </div>
            
            <div className="flex items-center gap-4 bg-white/10 p-2 rounded-2xl border border-white/10">
              <Label className="text-[10px] font-black uppercase text-white/60 ml-2">Anno Analisi</Label>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="w-[120px] h-9 bg-white border-none text-slate-900 font-black text-xs rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availableYears.map(y => (
                    <SelectItem key={y} value={y.toString()} className="font-bold">{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="p-8">
            <div className="flex flex-col space-y-16">
              {/* Grafico Area */}
              <div className="h-[450px] w-full relative">
                <ChartContainer config={chartConfig}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyRevenueData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                      <defs>
                        <linearGradient id="colorRev" x1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorPending" x1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorOverdue" x1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis 
                        dataKey="month" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 11, fontWeights: 900, fill: '#64748b' }} 
                        dy={10}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 10, fontWeights: 700, fill: '#94a3b8' }}
                        tickFormatter={(value) => `€${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`}
                      />
                      <Tooltip content={<ChartTooltipContent indicator="line" />} />
                      <Area 
                        type="monotone" 
                        dataKey="revenue" 
                        name="Fatturato Lordo"
                        stroke="#10b981" 
                        strokeWidth={4}
                        fillOpacity={1} 
                        fill="url(#colorRev)" 
                        animationDuration={1500}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="pending" 
                        name="Residuo"
                        stroke="#3b82f6" 
                        strokeWidth={2}
                        fillOpacity={1} 
                        fill="url(#colorPending)" 
                        animationDuration={1500}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="overdue" 
                        name="Insoluto"
                        stroke="#ef4444" 
                        strokeWidth={2}
                        fillOpacity={1} 
                        fill="url(#colorOverdue)" 
                        animationDuration={1500}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </div>
              
              {/* Griglia Card Mensili - Garantita separazione fisica */}
              <div className="pt-10 border-t border-slate-100">
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {monthlyRevenueData.map((m, i) => (
                    <div key={i} className={cn(
                      "p-4 rounded-2xl border transition-all",
                      m.revenue > 0 ? "bg-white border-slate-100 shadow-sm" : "bg-slate-50 border-slate-100 opacity-40"
                    )}>
                      <p className="text-[10px] font-black uppercase text-slate-400 mb-1">{m.month}</p>
                      <div className="space-y-1">
                        <p className="text-xs font-black text-slate-800">Tot: €{m.revenue.toLocaleString('it-IT')}</p>
                        {m.pending > 0 && <p className="text-[9px] font-bold text-blue-600">Res: €{m.pending.toLocaleString('it-IT')}</p>}
                        {m.overdue > 0 && <p className="text-[9px] font-bold text-red-600">Ins: €{m.overdue.toLocaleString('it-IT')}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* MODALE SOSPESE */}
        <Dialog open={isSuspendedModalOpen} onOpenChange={isSuspendedModalOpen}>
          <DialogContent className="sm:max-w-[850px] h-[75vh] rounded-[2.5rem] p-0 border-none shadow-2xl overflow-hidden flex flex-col">
            <DialogHeader className="p-8 border-b bg-orange-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-orange-600 text-white rounded-2xl shadow-lg">
                  <AlertTriangle className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black uppercase tracking-tight">Lavorazioni Sospese</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-orange-600 mt-1 tracking-widest">Dettaglio blocchi tecnici e motivazioni</p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-white">
              <div className="p-8 space-y-6">
                {suspendedContractsList.length > 0 ? (
                  suspendedContractsList.map((s, idx) => (
                    <Card key={`${s.jobId}-${s.itemIndex}-${idx}`} className="p-6 border-none shadow-sm bg-slate-50/50 hover:bg-slate-50 transition-all flex flex-col gap-5 rounded-[2rem] group relative">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-black text-orange-600 uppercase text-[10px] tracking-widest">{s.jobId}</span>
                            <Badge className="bg-orange-500 text-white text-[8px] h-4 border-none font-black uppercase">Sospeso</Badge>
                          </div>
                          <p className="font-black text-lg uppercase text-slate-800 truncate leading-tight">{s.clientName}</p>
                          <p className="text-[11px] font-black text-primary uppercase tracking-tight flex items-center gap-1.5">
                            <Briefcase className="h-3 w-3" /> {s.serviceName}
                          </p>
                        </div>
                        <Button 
                          size="sm" 
                          className="bg-green-600 hover:bg-green-700 text-white font-black text-[10px] uppercase h-10 px-6 rounded-xl gap-2 shadow-lg opacity-0 group-hover:opacity-100 transition-all active:scale-95" 
                          onClick={() => { setResolutionContractId(s.jobId); setIsResolveModalOpen(true); }}
                        >
                          <PlayCircle className="h-4 w-4" /> Risolvi Blocco
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-200/60">
                        <div className="space-y-1">
                          <p className="text-[9px] font-black uppercase text-slate-400 flex items-center gap-1.5 tracking-widest">
                            <User className="h-3 w-3" /> Consulente Emittente
                          </p>
                          <p className="text-xs font-bold text-slate-700 uppercase">{s.consultantName}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-[9px] font-black uppercase text-slate-400 flex items-center gap-1.5 tracking-widest">
                            <Clock className="h-3 w-3" /> Data Sospensione
                          </p>
                          <p className="text-xs font-bold text-slate-700">{s.date}</p>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-[1.5rem] border border-orange-100 shadow-inner relative">
                        <div className="absolute top-3 right-4 opacity-10">
                          <MessageSquare className="h-8 w-8 text-orange-600" />
                        </div>
                        <p className="text-[9px] font-black uppercase text-orange-600 mb-2 flex items-center gap-1.5 tracking-widest">
                          <AlertCircle className="h-3 w-3" /> Motivazione del Blocco Tecnico
                        </p>
                        <p className="text-sm font-medium text-slate-600 italic leading-relaxed">
                          "{s.reason}"
                        </p>
                      </div>
                    </Card>
                  ))
                ) : (
                  <div className="py-24 text-center bg-slate-50/50 rounded-[3rem] border-2 border-dashed">
                    <div className="p-6 bg-white rounded-full w-fit mx-auto mb-4 shadow-sm">
                      <CheckCircle2 className="h-12 w-12 text-slate-200" />
                    </div>
                    <p className="text-sm font-black uppercase text-slate-400 tracking-widest">Nessuna sospensione rilevata</p>
                    <p className="text-xs text-muted-foreground mt-1">Il workflow operativo è fluido.</p>
                  </div>
                )}
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0">
              <Button variant="outline" onClick={() => setIsSuspendedModalOpen(false)} className="rounded-xl font-black uppercase text-[10px] h-10 px-8">Chiudi Vista</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODALE NUOVI CLIENTI */}
        <Dialog open={isClientsModalOpen} onOpenChange={setIsClientsModalOpen}>
          <DialogContent className="sm:max-w-[950px] h-[70vh] rounded-[2.5rem] p-0 border-none shadow-2xl overflow-hidden flex flex-col">
            <DialogHeader className="p-8 border-b bg-indigo-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-600 text-white rounded-2xl shadow-lg"><UserPlus className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Nuovi Clienti Registrati</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-indigo-600 mt-1">Periodo: {startDate} — {endDate}</p>
                </div>
              </div>
            </Header>
            <ScrollArea className="flex-1 bg-white">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-12">
                    <TableHead className="pl-8 font-black uppercase text-[10px]">Data Ins.</TableHead>
                    <TableHead className="font-black uppercase text-[10px]">Ragione Sociale</TableHead>
                    <TableHead className="font-black uppercase text-[10px]">Città</TableHead>
                    <TableHead className="font-black uppercase text-[10px]">Consulente</TableHead>
                    <TableHead className="text-right pr-8 font-black uppercase text-[10px]">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {newClientsInPeriod.map(c => {
                    const consultant = users.filter(u => (c.assignedUserIds || []).includes(u.id))
                      .filter(u => u.role === 'consulente' || u.role === 'capo area')
                      .map(u => u.name)
                      .join(', ');
                    return (
                      <TableRow key={c.id} className="hover:bg-slate-50/50 h-16 group">
                        <TableCell className="pl-8 text-xs font-bold">{c.createdAt ? format(parseISO(c.createdAt), 'dd-MM-yyyy') : '—'}</TableCell>
                        <TableCell className="font-black text-slate-800 uppercase text-xs">{c.name}</TableCell>
                        <TableCell className="text-xs font-medium uppercase">{c.city} ({c.province})</TableCell>
                        <TableCell><span className="text-[10px] font-black text-slate-600 uppercase">{consultant || 'N/D'}</span></TableCell>
                        <TableCell className="text-right pr-8"><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={()=>router.push(`/clients/${c.id}`)}><ChevronRight className="h-5 w-5" /></Button></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" onClick={() => setIsClientsModalOpen(false)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isResolveModalOpen} onOpenChange={setIsResolveModalOpen}>
          <DialogContent className="sm:max-w-[650px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-green-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg"><PlayCircle className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black">Risolvi Sospensione</DialogTitle><p className="text-[10px] font-black uppercase text-green-600 mt-1">Sblocco Pratica {resolutionContractId}</p></div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3"><Label className="text-[10px] font-black uppercase">Relazione di Sblocco *</Label><Textarea placeholder="Descrivi la risoluzione..." className="min-h-[150px] rounded-2xl bg-slate-50 border-none shadow-inner p-4 font-medium" value={resolutionMessage} onChange={e => setResolutionMessage(e.target.value)} /></div>
              <div className="space-y-4">
                <div className="flex items-center justify-between"><Label className="text-[10px] font-black uppercase">Allegati</Label><Button variant="outline" size="sm" className="h-8 rounded-lg font-black text-[9px] uppercase gap-2" onClick={() => resolutionFileInputRef.current?.click()}><Upload className="h-3 w-3" /> Aggiungi File</Button><input type="file" multiple className="hidden" ref={resolutionFileInputRef} onChange={handleFileChange} /></div>
                <div className="grid grid-cols-1 gap-2">
                  {resolutionFiles.map((f, i) => (<div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border"><div className="flex items-center gap-3"><FileIcon className="h-4 w-4 text-primary" /><div className="flex flex-col"><span className="text-xs font-bold truncate max-w-[200px]">{f.name}</span><span className="text-[9px] font-black text-slate-400">{f.size}</span></div></div><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setResolutionFiles(prev => prev.filter((_, idx) => idx !== i))}><Trash2 className="h-3.5 w-3.5" /></Button></div>))}
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-green-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" className="font-bold h-12 px-8" onClick={() => setIsResolveModalOpen(false)}>Annulla</Button><Button onClick={handleResolveSuspension} disabled={!resolutionMessage.trim() || isResolving} className="font-black px-12 h-14 bg-green-600 text-white shadow-lg gap-2">{isResolving ? <Loader2 className="h-5 w-5 animate-spin" /> : <PlayCircle className="h-5 w-5" />} Conferma Sblocco</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isDeadlinesModalOpen} onOpenChange={setIsDeadlinesModalOpen}>
          <DialogContent className="sm:max-w-[950px] h-[80vh] rounded-[2.5rem] p-0 border-none shadow-2xl overflow-hidden flex flex-col">
            <DialogHeader className={cn("p-8 border-b shrink-0", deadlineModalType === 'pending' ? "bg-orange-50/50" : "bg-emerald-50/50")}>
              <div className="flex items-center gap-4">
                <div className={cn("p-3 text-white rounded-2xl shadow-lg", deadlineModalType === 'pending' ? "bg-orange-500" : "bg-emerald-500")}><Clock className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black">Scadenze {deadlineModalType === 'pending' ? 'in Attesa' : 'Completate'}</DialogTitle><p className={cn("text-[10px] font-black uppercase mt-1", deadlineModalType === 'pending' ? "text-orange-600" : "text-emerald-600")}>Periodo: {startDate} — {endDate}</p></div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-white">
              <Table>
                <TableHeader><TableRow className="bg-slate-50/50 h-12"><TableHead className="pl-8 font-black uppercase text-[10px]">Scadenza</TableHead><TableHead className="font-black uppercase text-[10px]">Committente</TableHead><TableHead className="font-black uppercase text-[10px]">Prestazione</TableHead><TableHead className="font-black uppercase text-[10px]">Valore</TableHead><TableHead className="text-right pr-8 font-black uppercase text-[10px]">Azioni</TableHead></TableRow></TableHeader>
                <TableBody>
                  {deadlinesInPeriod[deadlineModalType].map((item: any) => (
                    <TableRow key={item.uniqueId} className="hover:bg-slate-50/50 transition-colors h-20">
                      <TableCell className="pl-8 font-black text-primary text-xs">{item.deadline ? format(parseISO(item.deadline), 'dd-MM-yyyy') : '—'}</TableCell>
                      <TableCell><div className="flex flex-col"><span className="font-bold text-xs uppercase">{item.clientName}</span><span className="text-[9px] font-black text-slate-400 uppercase">{item.clientCity}</span></div></TableCell>
                      <TableCell><span className="text-[10px] font-bold text-slate-600 uppercase">{item.name}</span></TableCell>
                      <TableCell><span className="font-black text-xs">€{item.price.toLocaleString('it-IT')}</span></TableCell>
                      <TableCell className="text-right pr-8"><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={()=>router.push(`/clients/${item.clientId}?tab=scadenzario`)}><ArrowRight className="h-4 w-4" /></Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" onClick={() => setIsDeadlinesModalOpen(false)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}

function isValidDate(d: any) {
  return d instanceof Date && !isNaN(d.getTime());
}
