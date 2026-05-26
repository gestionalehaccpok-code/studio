
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  CalendarRange, 
  Plus, 
  Trash2, 
  ChevronRight, 
  Search, 
  Filter, 
  X, 
  CheckCircle2, 
  Clock, 
  Building2, 
  MapPin, 
  Calendar,
  History,
  Info,
  Loader2,
  ChevronUp,
  ChevronDown,
  ArrowRight,
  Briefcase,
  Check,
  Settings2,
  Eye,
  Users,
  Printer,
  FileText,
  RefreshCw,
  Banknote,
  Euro,
  FileSpreadsheet,
  Scan,
  Globe,
  Archive,
  RotateCcw,
  GripVertical,
  User,
  ListTodo
} from "lucide-react";
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { useWorkPlans } from "@/lib/contexts/WorkPlansContext";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUser } from "@/firebase";
import { useMemo, useState, useEffect, useRef } from "react";
import { format, parseISO, isValid, startOfDay, endOfDay, isWithinInterval, addMonths, parse, startOfMonth, endOfMonth } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { WorkPlan, Installment, ContractLineItem, Contract, TraineeInfo, OperationalChecklistItem, ShipmentList } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";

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

export default function WorkPlansPage() {
  const { workPlans, addWorkPlan, updateWorkPlan, deleteWorkPlan, isLoading: isPlansLoading } = useWorkPlans();
  const { jobs, updateJob, isLoading: isJobsLoading } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, categories } = useServices();
  const { user: authUser } = useUser();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [viewPlanId, setViewPlanId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [activeListTab, setActiveListTab] = useState<'active' | 'archived'>('active');

  // Filtri Principali
  const [searchQuery, setSearchQuery] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("all");

  // State per Nuovo Piano
  const [newPlan, setNewPlan] = useState({
    title: "",
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd')
  });

  // Filtri Browser Composizione
  const [browserSearch, setBrowserSearch] = useState("");
  const [browserTypeFilter, setBrowserTypeFilter] = useState("all");
  const [browserRegionFilter, setBrowserRegionFilter] = useState("all");
  const [browserProvinceFilter, setBrowserProvinceFilter] = useState("all");
  const [browserCityFilter, setBrowserCityFilter] = useState("all");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser || !users.length) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    if (!currentUserProfile) return false;
    return ['superadmin', 'ufficio'].includes(currentUserProfile.role) || currentUserProfile.email === 'vinsystem@chemichal.net';
  }, [currentUserProfile]);

  const isCapoArea = useMemo(() => currentUserProfile?.role === 'capo area', [currentUserProfile]);

  // Team IDs per Capo Area
  const teamIds = useMemo(() => {
    if (!currentUserProfile) return [];
    return [currentUserProfile.id, ...(currentUserProfile.managedConsultantIds || [])];
  }, [currentUserProfile]);

  // Piani accessibili filtrati per ruolo e gerarchia
  const accessiblePlans = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    
    let base = workPlans;
    
    if (isCapoArea) {
      base = workPlans.filter(p => teamIds.includes(p.createdBy));
    } else if (!isAdminOrOffice) {
      // Consulente semplice
      base = workPlans.filter(p => p.createdBy === currentUserProfile.id);
    }

    // Filtro per tab (Attivi vs Archiviati)
    const tabFiltered = activeListTab === 'active' 
      ? base.filter(p => p.status !== 'archived') 
      : base.filter(p => p.status === 'archived');

    // Filtri di ricerca
    return tabFiltered.filter(p => {
      const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCreator = creatorFilter === 'all' || p.createdBy === creatorFilter;
      return matchesSearch && matchesCreator;
    }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [workPlans, currentUserProfile, isCapoArea, isAdminOrOffice, teamIds, activeListTab, searchQuery, creatorFilter, isMounted]);

  // Lista utenti per il filtro consulente (limitato al team se capoarea)
  const filterableUsers = useMemo(() => {
    if (isAdminOrOffice) return users.filter(u => ['consulente', 'capo area'].includes(u.role));
    if (isCapoArea) return users.filter(u => teamIds.includes(u.id));
    return [];
  }, [users, isAdminOrOffice, isCapoArea, teamIds]);

  const activePlan = useMemo(() => activePlanId ? workPlans.find(p => p.id === activePlanId) : null, [workPlans, activePlanId]);
  const viewingPlan = useMemo(() => viewPlanId ? workPlans.find(p => p.id === viewPlanId) : null, [workPlans, viewPlanId]);

  // Logica per le scadenze disponibili nella composizione del piano
  const availableMovements = useMemo(() => {
    if (!isMounted || isJobsLoading) return [];
    const items: any[] = [];
    
    const scheduledJobs = jobs.filter(job => job.status === 'scheduled');
    scheduledJobs.forEach(job => {
      const client = clients.find(c => c.id === job.clientId);
      if (!client || client.isArchived) return;
      
      // Controllo permessi: solo i propri clienti o quelli del team
      if (!isAdminOrOffice && !teamIds.includes(job.createdBy || "")) {
        const isClientAssigned = (client.assignedUserIds || []).some(id => teamIds.includes(id));
        if (!isClientAssigned) return;
      }

      job.items?.forEach((item, index) => {
        if (!item.plannedDeadline || item.status === 'completed' || item.status === 'not_renewed') return;
        const uniqueId = `${job.id}-${index}`;
        if (activePlan?.itemIds?.includes(uniqueId)) return;

        const isSampling = ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(item.serviceId);
        
        if (browserTypeFilter === 'sampling' && !isSampling) return;
        if (browserTypeFilter === 'service' && isSampling) return;

        if (browserRegionFilter !== 'all' && (PROVINCE_TO_REGION[client.province?.toUpperCase() || ""] || "") !== browserRegionFilter) return;
        if (browserProvinceFilter !== 'all' && client.province?.toUpperCase() !== browserProvinceFilter) return;
        if (browserCityFilter !== 'all' && client.city !== browserCityFilter) return;

        if (browserSearch && !client.name.toLowerCase().includes(browserSearch.toLowerCase()) && !item.name.toLowerCase().includes(browserSearch.toLowerCase())) return;

        items.push({
          uniqueId, jobId: job.id, itemIndex: index, clientName: client.name,
          serviceName: item.name, deadline: item.plannedDeadline, status: item.status,
          city: client.city, province: client.province, isSampling, price: item.price || 0, type: 'service'
        });
      });
    });

    return items.sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, clients, isMounted, isAdminOrOffice, teamIds, activePlan, browserSearch, browserTypeFilter, browserRegionFilter, browserProvinceFilter, browserCityFilter, isJobsLoading]);

  // Risoluzione scadenze del piano in visualizzazione
  const viewingPlanItems = useMemo(() => {
    if (!viewingPlan || !viewingPlan.itemIds) return [];
    const resolvedItems: any[] = [];
    viewingPlan.itemIds.forEach(uniqueId => {
      const lastDashIndex = uniqueId.lastIndexOf('-');
      const jobId = uniqueId.substring(0, lastDashIndex);
      const itemIdx = parseInt(uniqueId.substring(lastDashIndex + 1));
      const job = jobs.find(j => j.id === jobId);
      const item = job?.items?.[itemIdx];
      if (job && item) {
        const client = clients.find(c => c.id === job.clientId);
        resolvedItems.push({
          uniqueId, jobId: job.id, itemIndex: itemIdx,
          clientName: client?.name || "N/D",
          serviceName: item.name,
          deadline: item.plannedDeadline || "",
          city: client?.city || "", province: client?.province || "",
          price: item.price || 0,
          isCompletedInPlan: viewingPlan.completedItemIds?.includes(uniqueId)
        });
      }
    });
    return resolvedItems;
  }, [viewingPlan, jobs, clients]);

  const handleCreatePlan = () => {
    if (!newPlan.title || !currentUserProfile) return;
    const plan: WorkPlan = {
      id: `PLAN-${Date.now()}`,
      title: newPlan.title,
      startDate: newPlan.startDate,
      endDate: newPlan.endDate,
      createdBy: currentUserProfile.id,
      createdAt: new Date().toISOString(),
      itemIds: [],
      completedItemIds: [],
      status: 'active'
    };
    addWorkPlan(plan);
    setIsCreateModalOpen(false);
    setNewPlan({ title: "", startDate: format(new Date(), 'yyyy-MM-dd'), endDate: format(new Date(), 'yyyy-MM-dd') });
    setActivePlanId(plan.id);
    toast({ title: "Piano creato", description: "Ora puoi aggiungere scadenze alla composizione." });
  };

  const handleArchivePlan = (id: string, archive: boolean) => {
    updateWorkPlan(id, { status: archive ? 'archived' : 'active' });
    toast({ title: archive ? "Piano archiviato" : "Piano ripristinato" });
  };

  if (!isMounted || !currentUserProfile) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
              <CalendarRange className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tighter">Piani di Lavoro</h1>
              <p className="text-muted-foreground font-medium text-sm">Organizza e monitora le scadenze sul campo.</p>
            </div>
          </div>
          <Button onClick={() => setIsCreateModalOpen(true)} className="rounded-xl shadow-lg h-11 px-8 gap-2 font-black">
            <Plus className="h-4 w-4" /> Nuovo Piano
          </Button>
        </div>

        {/* Filtri */}
        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
            <div className="space-y-1.5 md:col-span-2">
              <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Cerca Piano (Titolo)</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Inserisci il titolo del piano..." 
                  className="pl-9 h-11 border-none bg-slate-50 shadow-inner rounded-xl"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            {(isAdminOrOffice || isCapoArea) && (
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Consulente / Creatore</Label>
                <Select value={creatorFilter} onValueChange={setCreatorFilter}>
                  <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none">
                    <SelectValue placeholder="Tutti" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti i consulenti</SelectItem>
                    {filterableUsers.map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </Card>

        {/* Tabella Piani */}
        <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              Piani Attivi
            </TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              Archivio Storico
            </TabsTrigger>
          </TabsList>

          <Card className="shadow-sm border-none bg-white overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-12">
                    <TableHead className="font-bold uppercase text-[10px] pl-6 w-[120px]">Avanzamento</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Titolo del Piano</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Periodo Operativo</TableHead>
                    {(isAdminOrOffice || isCapoArea) && (
                      <TableHead className="font-bold uppercase text-[10px]">Creato Da</TableHead>
                    )}
                    <TableHead className="font-bold uppercase text-[10px] text-center">Lavorazioni</TableHead>
                    <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accessiblePlans.map(plan => {
                    const progress = plan.itemIds?.length ? Math.round(((plan.completedItemIds?.length || 0) / plan.itemIds.length) * 100) : 0;
                    const creator = users.find(u => u.id === plan.createdBy);
                    
                    return (
                      <TableRow key={plan.id} className="hover:bg-slate-50/50 transition-colors h-16 group">
                        <TableCell className="pl-6">
                          <div className="flex flex-col gap-1.5 w-20">
                            <span className="text-[10px] font-black text-primary">{progress}%</span>
                            <Progress value={progress} className="h-1.5" />
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-black text-sm text-slate-800 uppercase tracking-tight">{plan.title}</span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                            <Calendar className="h-3.5 w-3.5" />
                            {plan.startDate} — {plan.endDate}
                          </div>
                        </TableCell>
                        {(isAdminOrOffice || isCapoArea) && (
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="bg-slate-50 text-[10px] font-black uppercase border-none px-0">
                                <User className="h-3 w-3 mr-1.5 opacity-30" />
                                {creator?.name || 'Sistema'}
                              </Badge>
                            </div>
                          </TableCell>
                        )}
                        <TableCell className="text-center">
                          <span className="font-black text-xs text-slate-700">
                            {plan.completedItemIds?.length || 0} / {plan.itemIds?.length || 0}
                          </span>
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewPlanId(plan.id)} title="Esegui/Visualizza">
                              <Eye className="h-4 w-4" />
                            </Button>
                            {plan.status !== 'archived' ? (
                              <>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600" onClick={() => setActivePlanId(plan.id)} title="Componi">
                                  <Settings2 className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400" onClick={() => handleArchivePlan(plan.id, true)} title="Archivia">
                                  <Archive className="h-4 w-4" />
                                </Button>
                              </>
                            ) : (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => handleArchivePlan(plan.id, false)} title="Ripristina">
                                <RotateCcw className="h-4 w-4" />
                              </Button>
                            )}
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                <AlertDialogHeader>
                                  <AlertDialogTitle className="text-2xl font-black">Elimina Piano</AlertDialogTitle>
                                  <AlertDialogDescription>Sei sicuro di voler eliminare definitivamente il piano "{plan.title}"? Questa azione non può essere annullata.</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => deleteWorkPlan(plan.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black">Elimina</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {accessiblePlans.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={isAdminOrOffice || isCapoArea ? 6 : 5} className="h-64 text-center">
                        <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground">
                          <CalendarRange className="h-12 w-12 opacity-10" />
                          <p className="text-sm font-black uppercase tracking-widest">Nessun piano trovato</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Tabs>

        {/* Modal Creazione Piano */}
        <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[3rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-10 border-b bg-slate-50/50">
              <div className="flex items-center gap-5">
                <div className="p-4 bg-primary text-white rounded-[1.5rem] shadow-xl">
                  <Plus className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-3xl font-black tracking-tight">Nuovo Piano</DialogTitle>
                  <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mt-1">Configurazione Programma Operativo</p>
                </div>
              </div>
            </DialogHeader>
            <div className="p-10 space-y-8 bg-white">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Titolo del Programma</Label>
                <Input 
                  placeholder="es. Sopralluoghi Settimana 42" 
                  className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner font-black text-lg p-6"
                  value={newPlan.title}
                  onChange={e => setNewPlan({...newPlan, title: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Inizio</Label>
                  <Input type="date" className="h-12 rounded-2xl bg-slate-50 border-none shadow-inner font-black px-4" value={newPlan.startDate} onChange={e=>setNewPlan({...newPlan, startDate: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Fine</Label>
                  <Input type="date" className="h-12 rounded-2xl bg-slate-50 border-none shadow-inner font-black px-4" value={newPlan.endDate} onChange={e=>setNewPlan({...newPlan, endDate: e.target.value})} />
                </div>
              </div>
            </div>
            <DialogFooter className="p-10 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setIsCreateModalOpen(false)} className="font-black uppercase text-xs rounded-2xl h-12 px-8">Annulla</Button>
              <Button onClick={handleCreatePlan} disabled={!newPlan.title} className="font-black px-12 rounded-2xl h-14 bg-primary text-white shadow-2xl gap-2 transform hover:scale-105 transition-all">
                Crea Piano <ChevronRight className="h-5 w-5" />
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Composizione Piano */}
        <Dialog open={!!activePlanId} onOpenChange={(open) => !open && setActivePlanId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><Settings2 className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black">Componi Piano di Lavoro</DialogTitle><p className="text-[10px] font-black uppercase text-primary mt-1">Piano: {activePlan?.title}</p></div>
              </div>
            </DialogHeader>
            <div className="flex-1 flex flex-col bg-slate-50/30 overflow-hidden">
              <div className="p-6 bg-white border-b space-y-4 shadow-sm">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="relative col-span-2"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Cerca azienda o servizio..." className="pl-9 h-11 rounded-xl bg-slate-50 border-none shadow-inner" value={browserSearch} onChange={e=>setBrowserSearch(e.target.value)} /></div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Dal</Label><Input type="date" className="h-9 rounded-lg border-none bg-slate-50 shadow-inner" value={browserDateFrom} onChange={e=>setBrowserDateFrom(e.target.value)} /></div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Al</Label><Input type="date" className="h-9 rounded-lg border-none bg-slate-50 shadow-inner" value={browserDateTo} onChange={e=>setBrowserDateTo(e.target.value)} /></div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 pt-2">
                   <Select value={browserTypeFilter} onValueChange={setBrowserTypeFilter}><SelectTrigger className="h-9 text-[10px] font-black uppercase"><SelectValue placeholder="TIPO" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem><SelectItem value="service">Servizi</SelectItem><SelectItem value="sampling">Campioni</SelectItem></SelectContent></Select>
                   <Select value={browserRegionFilter} onValueChange={v=>{setBrowserRegionFilter(v); setBrowserProvinceFilter('all'); setBrowserCityFilter('all');}}><SelectTrigger className="h-9 text-[10px] font-black uppercase"><SelectValue placeholder="REGIONE" /></SelectTrigger><SelectContent><SelectItem value="all">Tutte</SelectItem>{REGIONS.map(r=><SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select>
                   <Select value={browserProvinceFilter} onValueChange={v=>{setBrowserProvinceFilter(v); setBrowserCityFilter('all');}} disabled={browserRegionFilter==='all'}><SelectTrigger className="h-9 text-[10px] font-black uppercase"><SelectValue placeholder="PROVINCIA" /></SelectTrigger><SelectContent><SelectItem value="all">Tutte</SelectItem>{Array.from(new Set(clients.filter(c=>browserRegionFilter==='all'||PROVINCE_TO_REGION[c.province?.toUpperCase()]===browserRegionFilter).map(c=>c.province?.toUpperCase()))).filter(Boolean).sort().map(p=><SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select>
                   <Button variant="ghost" size="sm" onClick={()=>{setBrowserSearch(""); setBrowserTypeFilter("all"); setBrowserRegionFilter("all"); setBrowserProvinceFilter("all"); setBrowserCityFilter("all");}} className="h-9 text-[9px] font-black uppercase gap-1.5"><RefreshCw className="h-3 w-3" /> Reset</Button>
                </div>
              </div>
              <ScrollArea className="flex-1 p-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {availableMovements.map(m => (
                    <Card 
                      key={m.uniqueId} 
                      className="p-5 rounded-3xl hover:border-primary cursor-pointer transition-all bg-white group flex items-center justify-between border-2 border-transparent shadow-sm" 
                      onClick={() => {
                        if (!activePlan) return;
                        const currentIds = activePlan.itemIds || [];
                        if (currentIds.includes(m.uniqueId)) return;
                        updateWorkPlan(activePlan.id, { itemIds: [...currentIds, m.uniqueId] });
                        toast({ title: "Aggiunto", description: "Scadenza inserita nel piano." });
                      }}
                    >
                      <div className="min-w-0 pr-4">
                        <p className="font-black text-[11px] uppercase text-slate-800 leading-tight truncate">{m.clientName}</p>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase truncate mt-1">{m.serviceName}</p>
                        <div className="flex items-center gap-2 mt-3">
                          <span className="text-[9px] font-black text-primary bg-primary/5 px-2 py-0.5 rounded-full">{m.deadline}</span>
                          <span className="text-[9px] font-black text-slate-400 uppercase">{m.city}</span>
                        </div>
                      </div>
                      <div className="h-9 w-9 rounded-xl bg-slate-50 border flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all shadow-sm"><Plus className="h-4 w-4" /></div>
                    </Card>
                  ))}
                  {availableMovements.length === 0 && (
                    <div className="col-span-full py-12 text-center bg-slate-50/50 rounded-[2rem] border-2 border-dashed">
                      <p className="text-[10px] font-black uppercase text-slate-300 tracking-tighter">Nessuna scadenza disponibile con i filtri attuali</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between items-center">
              <span className="text-xs font-bold text-muted-foreground uppercase">Seleziona le scadenze per comporre il tuo itinerario.</span>
              <Button onClick={()=>setActivePlanId(null)} className="font-black px-12 h-12 rounded-xl bg-primary text-white shadow-lg">Chiudi e Salva</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Vista Operativa Piano */}
        <Dialog open={!!viewPlanId} onOpenChange={(open) => !open && setViewPlanId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-primary text-white shrink-0 shadow-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white/20 text-white rounded-2xl"><Eye className="h-8 w-8" /></div>
                  <div><DialogTitle className="text-2xl font-black uppercase">{viewingPlan?.title}</DialogTitle><p className="text-[10px] font-bold uppercase opacity-70">{viewingPlan?.startDate} — {viewingPlan?.endDate}</p></div>
                </div>
                <div className="flex items-center gap-8">
                  <div className="text-right">
                    <p className="text-3xl font-black">{viewingPlan?.completedItemIds?.length || 0}<span className="text-lg opacity-40 mx-1">/</span>{viewingPlan?.itemIds?.length || 0}</p>
                    <p className="text-[9px] font-black uppercase opacity-60">Lavorazioni</p>
                  </div>
                  <Button variant="outline" className="bg-white/10 hover:bg-white/20 border-white/30 text-white font-black uppercase text-[10px] h-11 px-6 rounded-xl gap-2">
                    <Printer className="h-4 w-4" /> Stampa
                  </Button>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-50/50">
              <div className="p-8 space-y-4">
                {viewingPlanItems.map((item, idx) => (
                  <Card key={item.uniqueId} className={cn(
                    "rounded-[2rem] border-none transition-all shadow-sm overflow-hidden",
                    item.isCompletedInPlan ? "opacity-60 bg-slate-50" : "bg-white hover:shadow-md"
                  )}>
                    <div className="p-6 flex items-center gap-6">
                      <Checkbox 
                        checked={item.isCompletedInPlan} 
                        onCheckedChange={() => {
                          if (!viewingPlan) return;
                          const current = viewingPlan.completedItemIds || [];
                          const next = current.includes(item.uniqueId) ? current.filter(id => id !== item.uniqueId) : [...current, item.uniqueId];
                          updateWorkPlan(viewingPlan.id, { completedItemIds: next });
                        }} 
                        className="h-10 w-10 rounded-xl border-2" 
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className={cn("text-lg font-black uppercase text-slate-800", item.isCompletedInPlan && "line-through")}>{item.clientName}</h4>
                          <span className="text-sm font-black text-primary">€{item.price.toLocaleString('it-IT')}</span>
                        </div>
                        <p className="text-[11px] font-bold text-muted-foreground uppercase">{item.serviceName}</p>
                        <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-50">
                           <span className="text-[10px] font-black text-slate-400 flex items-center gap-1.5"><MapPin className="h-3 w-3" /> {item.city} ({item.province})</span>
                           <span className="text-[10px] font-black text-orange-600 flex items-center gap-1.5"><Clock className="h-3 w-3" /> Scadenza: {item.deadline}</span>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50">
               <Button onClick={()=>setViewPlanId(null)} className="font-black px-12 h-12 rounded-xl bg-primary text-white shadow-lg">Chiudi Vista</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}

function isValidDate(d: any) {
  return d instanceof Date && !isNaN(d.getTime());
}
