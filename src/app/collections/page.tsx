"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Banknote, 
  Search, 
  Calendar, 
  Building2, 
  AlertTriangle, 
  Clock, 
  Eye, 
  Wallet, 
  CheckCircle2, 
  CheckCircle,
  ArrowRight,
  Filter,
  X,
  History,
  TrendingUp,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  CreditCard,
  User,
  Plus,
  Trash2,
  Check,
  CalendarDays,
  Loader2,
  MapPin,
  Globe,
  Receipt
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, differenceInDays, startOfDay, endOfDay, isWithinInterval, parse } from "date-fns";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Installment, PaymentEntry, PaymentStatus, Contract } from "@/lib/types";

const PROVINCE_TO_REGION: Record<string, string> = {
  'CH': 'Abruzzo', 'AQ': 'Abruzzo', 'PE': 'Abruzzo', 'TE': 'Abruzzo',
  'MT': 'Basilicata', 'PZ': 'Basilicata',
  'CZ': 'Calabria', 'CS': 'Calabria', 'KR': 'Calabria', 'RC': 'Calabria', 'VV': 'Calabria',
  'AV': 'Campania', 'BN': 'Campania', 'CE': 'Campania', 'NA': 'Campania', 'SA': 'Campania',
  'BO': 'Emilia-Romagna', 'FE': 'Emilia-Romagna', 'FC': 'Emilia-Romagna', 'MO': 'Emilia-Romagna', 'PR': 'Emilia-Romagna', 'PC': 'Emilia-Romagna', 'RA': 'Emilia-Romagna', 'RE': 'Emilia-Romagna', 'RN': 'Emilia-Romagna',
  'GO': 'Friuli-Venezia Giulia', 'PN': 'Friuli-Venezia Giulia', 'TS': 'Friuli-Venezia Giulia', 'UD': 'Friuli-Venezia Giulia',
  'FR': 'Lazio', 'LT': 'Lazio', 'RI': 'Lazio', 'RM': 'Lazio', 'VT': 'Lazio',
  'GE': 'Liguria', 'IM': 'Liguria', 'SP': 'Liguria', 'SV': 'Liguria',
  'BG': 'Lombardia', 'BS': 'Lombardia', 'CO': 'Lombardia', 'CR': 'Lombardia', 'LC': 'Lombardia', 'LO': 'Lombardia', 'MN': 'Lombardia', 'MI': 'Lombardia', 'MB': 'Lombardia', 'PV': 'Lombardia', 'SO': 'Lombardia', 'VA': 'Lombardia',
  'AN': 'Marche', 'AP': 'Marche', 'FM': 'Marche', 'MC': 'Marche', 'PU': 'Marche',
  'CB': 'Molise', 'IS': 'Molise',
  'AL': 'Piemonte', 'AT': 'Piemonte', 'BI': 'Piemonte', 'CN': 'Piemonte', 'NO': 'Piemonte', 'TO': 'Piemonte', 'VB': 'Piemonte', 'VC': 'Piemonte',
  'BA': 'Puglia', 'BT': 'Puglia', 'BR': 'Puglia', 'FG': 'Puglia', 'LE': 'Puglia', 'TA': 'Puglia',
  'CA': 'Sardegna', 'NU': 'Sardegna', 'OR': 'Sardegna', 'SS': 'Sardegna', 'SU': 'Sardegna',
  'AG': 'Sicilia', 'CL': 'Sicilia', 'CT': 'Sicilia', 'EN': 'Sicilia', 'ME': 'Sicilia', 'PA': 'Sicilia', 'RG': 'Sicilia', 'SR': 'Sicilia', 'TP': 'Sicilia',
  'AR': 'Toscana', 'FI': 'Toscana', 'GR': 'Toscana', 'LI': 'Toscana', 'LU': 'Toscana', 'MS': 'Toscana', 'PI': 'Toscana', 'PT': 'Toscana', 'PO': 'Toscana', 'SI': 'Toscana',
  'BZ': 'Trentino-Alto Adige', 'TN': 'Trentino-Alto Adige',
  'PG': 'Umbria', 'TR': 'Umbria',
  'AO': 'Valle d\'Aosta',
  'BL': 'Veneto', 'PD': 'Veneto', 'RO': 'Veneto', 'TV': 'Veneto', 'VE': 'Veneto', 'VR': 'Veneto', 'VI': 'Veneto',
};

const REGIONS = Object.values(PROVINCE_TO_REGION).filter((v, i, a) => a.indexOf(v) === i).sort();

export default function CollectionsPage() {
  const { jobs, updateJob, isLoading: isJobsLoading } = useJobs();
  const { clients, isLoading: isClientsLoading } = useClients();
  const { users, isLoading: isUsersLoading } = useUsers();
  const { user: authUser } = useUser();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<"pending" | "overdue" | "installments">("pending");
  
  // Filtri State
  const [searchQuery, setSearchQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState("all");
  const [provinceFilter, setProvinceFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("all");
  const [userFilter, setUserFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Paginazione
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  
  // Financial Modal State
  const [viewingPaymentsId, setViewingPaymentsId] = useState<string | null>(null);
  
  // Registration States (for modal)
  const [newPaymentAmount, setNewPaymentAmount] = useState<string>("");
  const [newPaymentDate, setNewPaymentDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [newPaymentMethod, setNewPaymentMethod] = useState<string>("bonifico");
  const [newPaymentNote, setNewPaymentNote] = useState<string>("");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const calculateTotalLordoForJob = (job: Contract) => {
    const items = job.items || [];
    const adjType = job.adjustmentType || 'none';
    const adjPerc = job.adjustmentPercentage || 0;
    const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);

    let totalVat = 0;
    items.forEach(item => {
      const billableCount = (item.trainees && item.trainees.length > 0) 
        ? item.trainees.filter(t => !t.isFree).length 
        : item.qty;
      const itemAdjustedTaxable = (item.price * billableCount) * adjFactor;
      totalVat += itemAdjustedTaxable * ((item.taxRate ?? 22) / 100);
    });

    return (job.value || 0) + totalVat;
  };

  const currentUserProfile = useMemo(() => {
    if (!authUser || !users.length) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    if (!currentUserProfile) return false;
    return currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio' || currentUserProfile.email === 'vinsystem@chemichal.net';
  }, [currentUserProfile]);

  const myIdentityAliases = useMemo(() => {
    if (!authUser || !users.length) return [];
    const email = authUser.email?.toLowerCase();
    return users
      .filter(u => u.email.toLowerCase() === email || u.id === authUser.uid)
      .map(u => u.id);
  }, [authUser, users]);

  const accessibleCollections = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    
    let baseJobs = jobs.filter(j => j.status === 'active' || j.status === 'archived');
    
    // Visibility Filtering basata su Ruolo
    if (!isAdminOrOffice) {
      const myIds = myIdentityAliases;
      const managedIds = currentUserProfile.managedConsultantIds || [];
      const teamEmails = users.filter(u => managedIds.includes(u.id)).map(u => u.email.toLowerCase());
      const teamAliases = users.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedIds.includes(u.id)).map(u => u.id);
      const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));

      baseJobs = baseJobs.filter(j => {
        const client = clients.find(c => c.id === j.clientId);
        const isCreator = fullTeamIds.includes(j.createdBy || "");
        const isClientOwner = (client?.assignedUserIds || []).some(uid => fullTeamIds.includes(uid));
        return isCreator || isClientOwner;
      });
    }

    const now = startOfDay(new Date());

    return baseJobs.map(j => {
      const client = clients.find(c => c.id === j.clientId);
      const totalLordo = calculateTotalLordoForJob(j);
      const collected = (j.initialPayment || 0) + 
                        (j.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                        (j.installments || []).filter(i => i.paid).reduce((iAcc, i) => iAcc + i.amount, 0);
      const residual = Math.max(0, totalLordo - collected);
      
      const jobDate = parseISO(j.startDate);
      const daysPassed = differenceInDays(now, jobDate);
      const isOverdue = daysPassed > 60;

      return {
        ...j,
        clientName: client?.name || "N/D",
        clientCity: client?.city || "",
        clientProvince: client?.province?.toUpperCase() || "",
        totalLordo,
        collected,
        residual,
        isOverdue
      };
    }).filter(j => j.residual > 0.01);
  }, [jobs, clients, isMounted, currentUserProfile, myIdentityAliases, users, isAdminOrOffice]);

  // Logica filtri geografici collegati con protezione contro valori vuoti
  const availableProvinces = useMemo(() => {
    let filtered = accessibleCollections;
    if (regionFilter !== "all") {
      filtered = filtered.filter(c => PROVINCE_TO_REGION[c.clientProvince] === regionFilter);
    }
    return Array.from(new Set(filtered.map(c => c.clientProvince).filter(p => p && p.trim() !== ""))).sort();
  }, [accessibleCollections, regionFilter]);

  const availableCities = useMemo(() => {
    let filtered = accessibleCollections;
    if (regionFilter !== "all") {
      filtered = filtered.filter(c => PROVINCE_TO_REGION[c.clientProvince] === regionFilter);
    }
    if (provinceFilter !== "all") {
      filtered = filtered.filter(c => c.clientProvince === provinceFilter);
    }
    return Array.from(new Set(filtered.map(c => c.clientCity).filter(p => p && p.trim() !== ""))).sort();
  }, [accessibleCollections, regionFilter, provinceFilter]);

  const filteredCollections = useMemo(() => {
    return accessibleCollections.filter(c => {
      let matchesTab = false;
      const hasPlan = c.installments && c.installments.length > 0;

      if (activeTab === 'pending') {
        matchesTab = !c.isOverdue && !hasPlan;
      } else if (activeTab === 'overdue') {
        matchesTab = c.isOverdue && !hasPlan;
      } else if (activeTab === 'installments') {
        matchesTab = hasPlan;
      }

      const matchesSearch = c.id.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           c.clientName.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesRegion = regionFilter === "all" || PROVINCE_TO_REGION[c.clientProvince] === regionFilter;
      const matchesProvince = provinceFilter === "all" || c.clientProvince === provinceFilter;
      const matchesCity = cityFilter === "all" || c.clientCity === cityFilter;
      const matchesUser = userFilter === "all" || c.createdBy === userFilter;

      let matchesDate = true;
      if (dateFrom || dateTo) {
        try {
          const jDate = parseISO(c.startDate);
          const start = dateFrom ? startOfDay(parseISO(dateFrom)) : new Date(0);
          const end = dateTo ? endOfDay(parseISO(dateTo)) : new Date(8640000000000000);
          matchesDate = isWithinInterval(jDate, { start, end });
        } catch (e) {
          matchesDate = true;
        }
      }

      return matchesTab && matchesSearch && matchesRegion && matchesProvince && matchesCity && matchesUser && matchesDate;
    }).sort((a, b) => b.startDate.localeCompare(a.startDate));
  }, [accessibleCollections, activeTab, searchQuery, regionFilter, provinceFilter, cityFilter, userFilter, dateFrom, dateTo]);

  // Paginazione logica
  const totalPages = Math.ceil(filteredCollections.length / pageSize);

  const paginatedCollections = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredCollections.slice(startIndex, startIndex + pageSize);
  }, [filteredCollections, currentPage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, regionFilter, provinceFilter, cityFilter, userFilter, activeTab, pageSize, dateFrom, dateTo]);

  const stats = useMemo(() => {
    return {
      pending: accessibleCollections.filter(c => !c.isOverdue && (!c.installments || c.installments.length === 0)).reduce((acc, c) => acc + c.residual, 0),
      overdue: accessibleCollections.filter(c => c.isOverdue && (!c.installments || c.installments.length === 0)).reduce((acc, c) => acc + c.residual, 0),
      installments: accessibleCollections.filter(c => c.installments && c.installments.length > 0).reduce((acc, c) => acc + c.residual, 0),
    };
  }, [accessibleCollections]);

  const selectedPaymentContract = useMemo(() => jobs.find(j => j.id === viewingPaymentsId), [jobs, viewingPaymentsId]);
  
  const paymentStats = useMemo(() => {
    if (!selectedPaymentContract) return { total: 0, paid: 0, residual: 0 };
    const total = calculateTotalLordoForJob(selectedPaymentContract);
    const initial = selectedPaymentContract.initialPayment || 0;
    const directPayments = (selectedPaymentContract.payments || []).reduce((acc, p) => acc + p.amount, 0);
    const installmentsPaid = (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((iAcc, i) => iAcc + i.amount, 0);
    const paid = initial + directPayments + installmentsPaid;
    const residual = Math.max(0, total - paid);
    return { total, paid, residual };
  }, [selectedPaymentContract]);

  const handleAddPaymentEntry = () => {
    if (!selectedPaymentContract || !newPaymentAmount) return;
    const amount = parseFloat(newPaymentAmount);
    if (isNaN(amount) || amount <= 0) return;

    const newEntry: PaymentEntry = {
      id: `PAY-${Date.now()}`,
      date: newPaymentDate,
      amount: amount,
      method: newPaymentMethod,
      note: newPaymentNote
    };

    const nextPayments = [...(selectedPaymentContract.payments || []), newEntry];
    const totalPaid = (selectedPaymentContract.initialPayment || 0) + 
                      nextPayments.reduce((acc, p) => acc + p.amount, 0) + 
                      (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((iAcc, i) => iAcc + i.amount, 0);
    
    const currentGrandTotal = calculateTotalLordoForJob(selectedPaymentContract);
    const newStatus = totalPaid >= currentGrandTotal - 0.01 ? 'saldato' : 'parziale';

    updateJob(selectedPaymentContract.id, { 
      payments: nextPayments,
      paymentStatus: newStatus as PaymentStatus
    });

    setNewPaymentAmount("");
    setNewPaymentNote("");
    toast({ title: "Pagamento Registrato" });
  };

  const handleToggleInstallmentPaid = (instIdx: number) => {
    if (!selectedPaymentContract) return;
    const nextInst = [...(selectedPaymentContract.installments || [])];
    const current = nextInst[instIdx];
    const isDone = !current.paid;
    
    nextInst[instIdx] = { 
      ...current, 
      paid: isDone, 
      paidDate: isDone ? format(new Date(), 'dd-MM-yyyy') : undefined 
    };

    const totalPaid = (selectedPaymentContract.initialPayment || 0) + 
                      (selectedPaymentContract.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                      nextInst.filter(i => i.paid).reduce((iAcc, i) => iAcc + i.amount, 0);
    
    const currentGrandTotal = calculateTotalLordoForJob(selectedPaymentContract);
    const newStatus = totalPaid >= currentGrandTotal - 0.01 ? 'saldato' : 'parziale';

    updateJob(selectedPaymentContract.id, { 
      installments: nextInst,
      paymentStatus: newStatus as PaymentStatus
    });
    toast({ title: isDone ? "Rata Saldata" : "Stato Rata Ripristinato" });
  };

  const handleRemovePaymentEntry = (payId: string) => {
    if (!selectedPaymentContract) return;
    const nextPayments = (selectedPaymentContract.payments || []).filter(p => p.id !== payId);
    
    const totalPaid = (selectedPaymentContract.initialPayment || 0) + 
                      nextPayments.reduce((acc, p) => acc + p.amount, 0) + 
                      (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((acc, i) => i.amount + acc, 0);
    
    const currentGrandTotal = calculateTotalLordoForJob(selectedPaymentContract);
    const newStatus = totalPaid >= currentGrandTotal - 0.01 ? 'saldato' : totalPaid > 0 ? 'parziale' : 'da_incassare';

    updateJob(selectedPaymentContract.id, { 
      payments: nextPayments,
      paymentStatus: newStatus as PaymentStatus
    });
    toast({ title: "Movimento rimosso" });
  };

  const handleRemoveInstallment = (idx: number) => {
    if (!selectedPaymentContract) return;
    const nextInst = [...(selectedPaymentContract.installments || [])];
    nextInst.splice(idx, 1);
    updateJob(selectedPaymentContract.id, { installments: nextInst });
    toast({ title: "Rata rimosso dal piano" });
  };

  const handleAddInstallment = () => {
    if (!selectedPaymentContract) return;
    const nextInst = [...(selectedPaymentContract.installments || []), { date: format(new Date(), 'dd-MM-yyyy'), amount: 0, paid: false }];
    updateJob(selectedPaymentContract.id, { installments: nextInst });
    toast({ title: "Nuova rata aggiunta" });
  };

  const handleUpdateInstallment = (idx: number, updates: Partial<Installment>) => {
    if (!selectedPaymentContract) return;
    const nextInst = [...(selectedPaymentContract.installments || [])];
    nextInst[idx] = { ...nextInst[idx], ...updates };
    updateJob(selectedPaymentContract.id, { installments: nextInst });
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Gestione Incassi</h1>
            <p className="text-muted-foreground font-medium text-sm">Monitoraggio finanziario e gestione insoluti.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-white border-none shadow-sm overflow-hidden group">
            <div className="p-6 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase text-blue-600 tracking-widest">Residui Diretti</p>
                <p className="text-3xl font-black text-slate-800">€{stats.pending.toLocaleString('it-IT')}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Da acquisire (entro 60gg)</p>
              </div>
              <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl shadow-sm"><Wallet className="h-8 w-8" /></div>
            </div>
          </Card>
          <Card className="bg-white border-none shadow-sm overflow-hidden group">
            <div className="p-6 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase text-purple-600 tracking-widest">Residuo Rateale</p>
                <p className="text-3xl font-black text-slate-800">€{stats.installments.toLocaleString('it-IT')}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Totale piani attivi</p>
              </div>
              <div className="p-4 bg-purple-50 text-purple-600 rounded-2xl shadow-sm"><Receipt className="h-8 w-8" /></div>
            </div>
          </Card>
          <Card className="bg-white border-none shadow-sm overflow-hidden group">
            <div className="p-6 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase text-red-600 tracking-widest">Totale Insoluti</p>
                <p className="text-3xl font-black text-slate-800">€{stats.overdue.toLocaleString('it-IT')}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Oltre 60gg dalla stipula</p>
              </div>
              <div className="p-4 bg-red-50 text-red-600 rounded-2xl shadow-sm"><AlertTriangle className="h-8 w-8" /></div>
            </div>
          </Card>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="space-y-6">
            {/* RIGA 1: Ricerca e Geografia */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
              <div className="space-y-1.5 lg:col-span-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Search className="h-3 w-3" /> Cerca</Label>
                <Input 
                  placeholder="Protocollo o cliente..." 
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs font-bold"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Globe className="h-3 w-3" /> Regione</Label>
                <Select value={regionFilter} onValueChange={(v) => { setRegionFilter(v); setProvinceFilter("all"); setCityFilter("all"); }}>
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none text-xs font-bold"><SelectValue placeholder="Tutte" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutte</SelectItem>
                    {REGIONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><MapPin className="h-3 w-3" /> Provincia</Label>
                <Select value={provinceFilter} onValueChange={(v) => { setProvinceFilter(v); setCityFilter("all"); }} disabled={regionFilter === 'all'}>
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none text-xs font-bold"><SelectValue placeholder="Tutte" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutte</SelectItem>
                    {availableProvinces.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* RIGA 2: Consulente e Date */}
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 items-end">
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><User className="h-3 w-3" /> Consulente</Label>
                <Select value={userFilter} onValueChange={setUserFilter} disabled={!isAdminOrOffice}>
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold"><SelectValue placeholder="Tutti" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti</SelectItem>
                    {users.filter(u => u.role !== 'ufficio').map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Stipula Dal</Label>
                <Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none text-xs font-bold" />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Al</Label>
                <Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none text-xs font-bold" />
              </div>

              <div className="flex justify-end h-10">
                <Button variant="ghost" size="sm" onClick={() => { setRegionFilter("all"); setProvinceFilter("all"); setCityFilter("all"); setSearchQuery(""); setUserFilter("all"); setDateFrom(""); setDateTo(""); }} className="text-[10px] font-black uppercase gap-2">
                  <X className="h-3 w-3" /> Resetta Filtri
                </Button>
              </div>
            </div>
          </div>
        </Card>

        <Tabs value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="pending" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Clock className="h-4 w-4" /> Da Acquisire
            </TabsTrigger>
            <TabsTrigger value="installments" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-purple-600 data-[state=active]:text-white">
              <Receipt className="h-4 w-4" /> Piani Rateali
            </TabsTrigger>
            <TabsTrigger value="overdue" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-red-600 data-[state=active]:text-white">
              <AlertTriangle className="h-4 w-4" /> Insoluti
            </TabsTrigger>
          </TabsList>

          <Card className="shadow-sm border-none bg-white overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-12">
                    <TableHead className="pl-6 uppercase text-[10px]">Data Stipula</TableHead>
                    <TableHead className="uppercase text-[10px]">Protocollo</TableHead>
                    <TableHead className="uppercase text-[10px]">Committente</TableHead>
                    <TableHead className="uppercase text-[10px]">Località</TableHead>
                    <TableHead className="uppercase text-[10px]">Valore Lordo</TableHead>
                    <TableHead className="uppercase text-[10px]">Residuo</TableHead>
                    <TableHead className="text-right pr-6 uppercase text-[10px]">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedCollections.map((c) => (
                    <TableRow key={c.id} className="hover:bg-slate-50/50 transition-colors h-16 group">
                      <TableCell className="pl-6 text-xs font-bold text-slate-500">
                        {format(parseISO(c.startDate), 'dd-MM-yyyy')}
                      </TableCell>
                      <TableCell className="font-black text-primary uppercase text-sm">
                        <div className="flex items-center gap-2">
                          {c.id}
                          {c.installments && c.installments.length > 0 && <Badge variant="secondary" className="bg-purple-50 text-purple-700 text-[8px] h-4">PLAN</Badge>}
                        </div>
                      </TableCell>
                      <TableCell className="font-bold text-xs uppercase text-slate-700">{c.clientName}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="text-[10px] font-black text-slate-500 uppercase">{c.clientCity}</span>
                          <span className="text-[9px] font-bold text-slate-400">({c.clientProvince})</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-black text-slate-400 text-xs">€{c.totalLordo.toLocaleString('it-IT')}</TableCell>
                      <TableCell>
                        <span className={cn(
                          "font-black text-sm", 
                          activeTab === 'overdue' ? "text-red-600" : 
                          activeTab === 'installments' ? "text-purple-600" : 
                          "text-slate-800"
                        )}>
                          €{c.residual.toLocaleString('it-IT')}
                        </span>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-10 w-10 text-green-600 rounded-xl hover:bg-green-50" 
                          onClick={() => setViewingPaymentsId(c.id)}
                          title="Gestisci Incassi"
                        >
                          <Banknote className="h-5 w-5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredCollections.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="h-48 text-center text-muted-foreground italic">
                        Nessun incasso trovato in questa sezione.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>

              <div className="p-6 border-t bg-slate-50/30 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="text-xs font-bold text-slate-500">
                    Mostrati {paginatedCollections.length} di {filteredCollections.length} elementi
                  </div>
                  <div className="flex items-center gap-2">
                    <Label className="text-[10px] uppercase font-black text-slate-400">Righe:</Label>
                    <Select value={pageSize.toString()} onValueChange={(v) => { setPageSize(parseInt(v)); setCurrentPage(1); }}>
                      <SelectTrigger className="h-8 w-20 bg-white border-none shadow-sm font-bold text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="20">20</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                        <SelectItem value="100">100</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}><ChevronsLeft className="h-4 w-4" /></Button>
                  <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4" /></Button>
                  <div className="flex items-center gap-1 mx-2"><span className="text-xs font-black text-primary">{currentPage}</span><span className="text-xs font-bold text-slate-400">/</span><span className="text-xs font-bold text-slate-400">{totalPages || 1}</span></div>
                  <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages || totalPages === 0}><ChevronRight className="h-4 w-4" /></Button>
                  <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || totalPages === 0}><ChevronsRight className="h-4 w-4" /></Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </Tabs>

        {/* FINANCIAL MODAL */}
        <Dialog open={!!viewingPaymentsId} onOpenChange={(open) => !open && setViewingPaymentsId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-green-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg">
                  <Banknote className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Gestione Finanziaria {selectedPaymentContract?.id}</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-green-600 mt-1">Monitoraggio incassi e piano rateale</p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-50/30">
              <div className="p-10 space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card className="p-6 bg-white border-none shadow-sm rounded-3xl">
                    <p className="text-[10px] font-black uppercase text-slate-400 mb-1">Totale Contratto (Lordo)</p>
                    <p className="text-2xl font-black text-slate-800">€{paymentStats.total.toLocaleString('it-IT')}</p>
                  </Card>
                  <Card className="p-6 bg-green-50 border-none shadow-sm rounded-3xl">
                    <p className="text-[10px] font-black uppercase text-green-600 mb-1">Totale Incassato</p>
                    <p className="text-2xl font-black text-green-700">€{paymentStats.paid.toLocaleString('it-IT')}</p>
                  </Card>
                  <Card className="p-6 bg-primary/5 border-none shadow-sm rounded-3xl">
                    <p className="text-[10px] font-black uppercase text-primary mb-1">Residuo da Incassare</p>
                    <p className="text-2xl font-black text-primary">€{paymentStats.residual.toLocaleString('it-IT')}</p>
                  </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                  <div className="space-y-6">
                    <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 border-b pb-3">
                      <Wallet className="h-5 w-5 text-green-600" /> Storico Incassi e Registrazione
                    </h4>
                    
                    {isAdminOrOffice && (
                      <Card className="p-6 rounded-[2rem] bg-white border-none shadow-md space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase ml-1">Importo (€)</Label>
                            <Input type="number" step="0.01" value={newPaymentAmount} onChange={e=>setNewPaymentAmount(e.target.value)} className="h-11 rounded-xl bg-slate-50 font-black text-green-600" />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase ml-1">Data</Label>
                            <Input type="date" value={newPaymentDate} onChange={e=>setNewPaymentDate(e.target.value)} className="h-11 rounded-xl bg-slate-50" />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase ml-1">Metodo</Label>
                          <Select value={newPaymentMethod} onValueChange={setNewPaymentMethod}>
                            <SelectTrigger className="h-11 rounded-xl font-bold uppercase text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="contanti">Contanti</SelectItem>
                              <SelectItem value="assegno">Assegno</SelectItem>
                              <SelectItem value="bonifico">Bonifico</SelectItem>
                              <SelectItem value="woocommerce">Woocommerce</SelectItem>
                              <SelectItem value="stripe">Stripe</SelectItem>
                              <SelectItem value="ts_pay">TS Pay</SelectItem>
                              <SelectItem value="pagamento_rateale">Pagamento Rateale</SelectItem>
                              <SelectItem value="incassato_consulente">Incassato Consulente</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase ml-1">Note Incasso</Label>
                          <Input value={newPaymentNote} onChange={e=>setNewPaymentNote(e.target.value)} placeholder="es. Saldo fattura..." className="h-11 rounded-xl bg-slate-50" />
                        </div>
                        <Button onClick={handleAddPaymentEntry} disabled={!newPaymentAmount} className="w-full h-12 bg-green-600 hover:bg-green-700 text-white font-black rounded-xl gap-2 shadow-lg">
                          <Plus className="h-5 w-5" /> Registra Pagamento
                        </Button>
                      </Card>
                    )}

                    <div className="space-y-3">
                      <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Storico Movimenti</h5>
                      <div className="space-y-2">
                        {selectedPaymentContract?.initialPayment && selectedPaymentContract.initialPayment > 0 && (
                          <div className="flex items-center justify-between p-4 bg-green-50/50 rounded-2xl border border-green-100 shadow-sm">
                            <div>
                              <p className="text-xs font-black text-green-700 uppercase">€{selectedPaymentContract.initialPayment.toLocaleString('it-IT')} - Acconto alla stipula</p>
                              <p className="text-[9px] font-bold text-slate-400">{selectedPaymentContract.startDate}</p>
                            </div>
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          </div>
                        )}
                        {selectedPaymentContract?.payments?.map(p => (
                          <div key={p.id} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm group">
                            <div>
                              <p className="text-xs font-black text-slate-700 uppercase">€{p.amount.toLocaleString('it-IT')} - {p.method}</p>
                              <p className="text-[9px] font-bold text-slate-400">{p.date} {p.note && `• ${p.note}`}</p>
                            </div>
                            {isAdminOrOffice && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemovePaymentEntry(p.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between border-b pb-3">
                      <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2">
                        <CalendarDays className="h-5 w-5 text-green-600" /> Piano di Ammortamento
                      </h4>
                      {isAdminOrOffice && (
                        <Button variant="ghost" size="sm" className="h-8 text-[10px] font-black uppercase text-green-600 hover:bg-green-50" onClick={handleAddInstallment}>
                          <Plus className="h-3.5 w-3.5 mr-1.5" /> Aggiungi Rata
                        </Button>
                      )}
                    </div>
                    <div className="space-y-4">
                      {selectedPaymentContract?.installments?.map((inst, idx) => (
                        <Card key={idx} className={cn("p-5 rounded-[1.5rem] border-2 transition-all group", inst.paid ? "bg-green-50/50 border-green-200" : "bg-white border-transparent shadow-sm")}>
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                              <Checkbox checked={inst.paid} onCheckedChange={() => isAdminOrOffice && handleToggleInstallmentPaid(idx)} disabled={!isAdminOrOffice} />
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                  <Label className="text-[8px] font-black uppercase text-slate-400">Scadenza</Label>
                                  <Input type="text" value={inst.date} onChange={e => handleUpdateInstallment(idx, { date: e.target.value })} disabled={!isAdminOrOffice} className="h-8 w-28 text-[10px] font-bold p-2 bg-slate-50 border-none" />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-[8px] font-black uppercase text-slate-400">Importo (€)</Label>
                                  <Input type="number" step="0.01" value={inst.amount} onChange={e => handleUpdateInstallment(idx, { amount: parseFloat(e.target.value)||0 })} disabled={!isAdminOrOffice} className="h-8 w-24 text-[10px] font-black p-2 bg-slate-50 border-none text-green-600" />
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              {inst.paid && (
                                <div className="text-right">
                                  <p className="text-[8px] font-black text-green-600 uppercase">Incassata il</p>
                                  <p className="text-[10px] font-bold text-slate-600">{inst.paidDate}</p>
                                </div>
                              )}
                              {isAdminOrOffice && (
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemoveInstallment(idx)}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0">
              <Button variant="outline" onClick={() => setViewingPaymentsId(null)} className="font-bold rounded-2xl h-12 px-10">Chiudi Gestione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
