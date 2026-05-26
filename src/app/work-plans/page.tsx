
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  CalendarRange, 
  Plus, 
  Trash2, 
  ChevronRight, 
  ChevronLeft, 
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
  ArrowLeft,
  Briefcase,
  Check,
  UserCheck,
  ClipboardCheck,
  Layers,
  Beaker,
  Settings2,
  Eye,
  CheckCircle,
  Mail,
  Phone,
  ArrowUpRight,
  Users,
  Printer,
  FileText,
  EyeOff,
  RefreshCw,
  Banknote,
  Euro,
  Receipt,
  Scan,
  FileSpreadsheet,
  Globe,
  Archive,
  RotateCcw,
  GripVertical,
  User,
  ListTodo,
  Pencil,
  ChevronsLeft,
  ChevronsRight
} from "lucide-react";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { WorkPlan, Installment, ContractLineItem, Contract, TraineeInfo, OperationalChecklistItem, ChecklistTemplate } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useRouter } from "next/navigation";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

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

function FilterX(props: any) { return (<svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16l-6.58 6.58a2 2 0 0 0-.58 1.42V17L9 21v-8a2 2 0 0 0-.58-1.42L2 4z"/><line x1="18" y1="13" x2="22" y2="17"/><line x1="22" y1="13" x2="18" y2="17"/></svg>); }

const safeFormatDate = (dateStr?: string) => {
  if (!dateStr) return "—";
  try {
    if (dateStr.includes('-')) {
      const parts = dateStr.split('-');
      if (parts[0].length === 4) {
        const d = parseISO(dateStr);
        if (isValid(d)) return format(d, "dd-MM-yyyy");
      }
    }
    return dateStr;
  } catch (e) { return dateStr; }
};

export default function WorkPlansPage() {
  const { workPlans, addWorkPlan, updateWorkPlan, deleteWorkPlan, isLoading: isPlansLoading } = useWorkPlans();
  const { jobs, updateJob, isLoading: isJobsLoading } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, categories, companySettings } = useServices();
  const { user: authUser } = useUser();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [viewPlanId, setViewPlanId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [activeListTab, setActiveListTab] = useState<'active' | 'archived'>('active');
  
  const [newPlan, setNewPlan] = useState({
    title: "",
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd')
  });

  const [planSearchQuery, setPlanSearchQuery] = useState("");
  const [planConsultantFilter, setPlanConsultantFilter] = useState("all");

  const [browserSearch, setBrowserSearch] = useState("");
  const [browserDateFrom, setBrowserDateFrom] = useState("");
  const [browserDateTo, setBrowserDateTo] = useState("");
  const [browserTypeFilter, setBrowserTypeFilter] = useState("all");
  const [browserRegionFilter, setBrowserRegionFilter] = useState("all");
  const [browserProvinceFilter, setBrowserProvinceFilter] = useState("all");
  const [browserCityFilter, setBrowserCityFilter] = useState("all");
  const [browserCategoryFilter, setBrowserCategoryFilter] = useState("all");

  useEffect(() => {
    setIsMounted(true);
  }, []);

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

  const activePlan = useMemo(() => {
    if (!activePlanId) return null;
    return workPlans.find(p => p.id === activePlanId);
  }, [workPlans, activePlanId]);

  const viewingPlan = useMemo(() => {
    if (!viewPlanId) return null;
    return workPlans.find(p => p.id === viewPlanId);
  }, [workPlans, viewPlanId]);

  const accessiblePlans = useMemo(() => {
    if (!currentUserProfile) return [];
    let base = workPlans;
    if (!isAdminOrOffice) base = workPlans.filter(p => p.createdBy === currentUserProfile.id);
    const currentTabPlans = activeListTab === 'active' ? base.filter(p => p.status !== 'archived') : base.filter(p => p.status === 'archived');
    return currentTabPlans.filter(p => {
      const matchesSearch = p.title.toLowerCase().includes(planSearchQuery.toLowerCase());
      const matchesConsultant = planConsultantFilter === "all" || p.createdBy === planConsultantFilter;
      return matchesSearch && matchesConsultant;
    }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [workPlans, currentUserProfile, isAdminOrOffice, activeListTab, planSearchQuery, planConsultantFilter]);

  const availableMovements = useMemo(() => {
    if (!isMounted || isJobsLoading) return [];
    const items: any[] = [];
    const myIds = myIdentityAliases;
    const managedConsultantIds = currentUserProfile?.managedConsultantIds || [];
    const teamEmails = users.filter(u => managedConsultantIds.includes(u.id)).map(u => u.email.toLowerCase());
    const teamAliases = users.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedConsultantIds.includes(u.id)).map(u => u.id);
    const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));

    jobs.filter(job => job.status === 'scheduled').forEach(job => {
      const client = clients.find(c => c.id === job.clientId);
      if (!client || client.isArchived) return;
      const isMyPortfolio = (client.assignedUserIds || []).some(id => fullTeamIds.includes(id));
      if (!isAdminOrOffice && !isMyPortfolio) return;
      job.items?.forEach((item, index) => {
        if (!item.plannedDeadline || item.status === 'completed' || item.status === 'not_renewed') return;
        const uniqueId = `${job.id}-${index}`;
        if (activePlan?.itemIds?.includes(uniqueId)) return;
        const isSampling = ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(item.serviceId);
        if (browserTypeFilter === 'sampling' && !isSampling) return;
        if (browserTypeFilter === 'service' && isSampling) return;
        if (browserSearch && !client.name.toLowerCase().includes(browserSearch.toLowerCase())) return;
        items.push({ uniqueId, jobId: job.id, itemIndex: index, clientName: client.name, serviceName: item.name, deadline: item.plannedDeadline, city: client.city, province: client.province, price: item.price || 0, type: 'service' });
      });
    });
    return items.sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, clients, isMounted, users, isAdminOrOffice, currentUserProfile, myIdentityAliases, activePlan, browserSearch, browserTypeFilter, isJobsLoading]);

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
        resolvedItems.push({ uniqueId, jobId: job.id, itemIndex: itemIdx, clientName: client?.name || "N/D", serviceName: item.name, deadline: item.plannedDeadline || "", status: item.status, city: client?.city || "", address: client?.address || "", province: client?.province || "", price: item.price || 0, type: 'service', isCompletedInPlan: viewingPlan.completedItemIds?.includes(uniqueId) });
      }
    });
    return resolvedItems;
  }, [viewingPlan, jobs, clients]);

  const handleCreatePlan = () => {
    if (!newPlan.title || !currentUserProfile) return;
    const plan: WorkPlan = { id: `PLAN-${Date.now()}`, title: newPlan.title, startDate: newPlan.startDate, endDate: newPlan.endDate, createdBy: currentUserProfile.id, createdAt: new Date().toISOString(), itemIds: [], completedItemIds: [], status: 'active' };
    addWorkPlan(plan);
    setIsCreateModalOpen(false);
    setActivePlanId(plan.id);
    toast({ title: "Piano creato" });
  };

  const addItemToPlan = (uniqueId: string) => {
    if (!activePlan) return;
    const currentIds = activePlan.itemIds || [];
    if (currentIds.includes(uniqueId)) return;
    updateWorkPlan(activePlan.id, { itemIds: [...currentIds, uniqueId] });
  };

  const removeItemFromPlan = (uniqueId: string) => {
    const planId = activePlanId || viewPlanId;
    if (!planId) return;
    const plan = workPlans.find(p => p.id === planId);
    if (!plan) return;
    updateWorkPlan(plan.id, { itemIds: (plan.itemIds || []).filter(id => id !== uniqueId), completedItemIds: (plan.completedItemIds || []).filter(id => id !== uniqueId) });
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20"><CalendarRange className="h-6 w-6" /></div>
            <div><h1 className="text-3xl font-black tracking-tighter">Piani di Lavoro</h1><p className="text-muted-foreground font-medium text-sm">Organizza i tuoi compiti tecnici sul campo.</p></div>
          </div>
          <Button onClick={() => setIsCreateModalOpen(true)} className="rounded-xl shadow-lg h-11 px-8 gap-2 font-black"><Plus className="h-4 w-4" /> Nuovo Piano</Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div className="space-y-1.5 lg:col-span-2"><Label className="text-[10px] uppercase font-black">Cerca Piano</Label><Input placeholder="Nome del piano..." className="h-11 rounded-xl bg-slate-50" value={planSearchQuery} onChange={e=>setPlanSearchQuery(e.target.value)} /></div>
            {isAdminOrOffice && (
              <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Consulente</Label><Select value={planConsultantFilter} onValueChange={setPlanConsultantFilter}><SelectTrigger className="h-11"><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem>{users.filter(u=>u.role!=='ufficio').map(u=>(<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}</SelectContent></Select></div>
            )}
            <Button variant="ghost" onClick={()=>{setPlanSearchQuery("");setPlanConsultantFilter("all");}} className="h-11 font-black text-[10px] uppercase"><X className="h-3 w-3 mr-2" /> Reset</Button>
          </div>
        </Card>

        <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">Piani Attivi</TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">Archivio</TabsTrigger>
          </TabsList>

          <Card className="shadow-sm border-none bg-white overflow-hidden rounded-[2rem]">
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow className="bg-slate-50/50 h-14"><TableHead className="pl-8 font-black uppercase text-[10px]">Progress</TableHead><TableHead className="font-black uppercase text-[10px]">Titolo Piano</TableHead><TableHead className="font-black uppercase text-[10px]">Periodo</TableHead><TableHead className="font-black uppercase text-[10px]">Creato Da</TableHead><TableHead className="text-right pr-8 font-black uppercase text-[10px]">Azioni</TableHead></TableRow></TableHeader>
                <TableBody>
                  {accessiblePlans.map(plan => {
                    const total = plan.itemIds?.length || 0;
                    const completed = plan.completedItemIds?.length || 0;
                    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
                    return (
                      <TableRow key={plan.id} className="hover:bg-slate-50/50 h-20 transition-colors group">
                        <TableCell className="pl-8"><div className="w-24 space-y-1"><p className="text-[9px] font-black">{progress}%</p><Progress value={progress} className="h-1" /></div></TableCell>
                        <TableCell><span className="font-black text-sm uppercase text-slate-800">{plan.title}</span></TableCell>
                        <TableCell className="text-xs font-bold text-slate-500">{plan.startDate} — {plan.endDate}</TableCell>
                        <TableCell><span className="text-[10px] font-black uppercase text-slate-500">{users.find(u=>u.id===plan.createdBy)?.name}</span></TableCell>
                        <TableCell className="text-right pr-8">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-9 w-9 text-primary" onClick={()=>setViewPlanId(plan.id)}><Eye className="h-5 w-5" /></Button>
                            <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-600" onClick={()=>setActivePlanId(plan.id)}><Settings2 className="h-5 w-5" /></Button>
                            <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive" onClick={()=>{deleteWorkPlan(plan.id); toast({title:"Piano eliminato"});}}><Trash2 className="h-5 w-5" /></Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Tabs>

        {/* Modal Composizione Piano */}
        <Dialog open={!!activePlanId} onOpenChange={v=>!v&&setActivePlanId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 rounded-[2.5rem] border-none shadow-2xl overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0"><DialogTitle className="text-2xl font-black">Componi Piano di Lavoro</DialogTitle></DialogHeader>
            <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/30">
               <div className="p-6 bg-white border-b space-y-4">
                 <div className="flex gap-4"><Input placeholder="Cerca azienda..." className="h-11" value={browserSearch} onChange={e=>setBrowserSearch(e.target.value)} /><Button variant="ghost" onClick={()=>{setBrowserSearch("");setBrowserTypeFilter("all");}} className="h-11"><FilterX className="h-4 w-4" /></Button></div>
               </div>
               <ScrollArea className="flex-1 p-8"><div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                 {availableMovements.map(m => (<Card key={m.uniqueId} className="p-5 rounded-3xl hover:border-primary cursor-pointer transition-all bg-white group shadow-sm flex items-center justify-between" onClick={()=>addItemToPlan(m.uniqueId)}><div><p className="font-black text-xs uppercase">{m.clientName}</p><p className="text-[9px] font-bold text-muted-foreground uppercase">{m.serviceName}</p><p className="text-[10px] font-black text-primary mt-2">{safeFormatDate(m.deadline)}</p></div><Plus className="h-5 w-5 text-slate-300 group-hover:text-primary"/></Card>))}
               </div></ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button onClick={()=>setActivePlanId(null)} className="font-black px-12 h-12 rounded-xl bg-primary text-white shadow-lg">Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Vista Operativa Piano */}
        <Dialog open={!!viewPlanId} onOpenChange={v=>!v&&setViewPlanId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 rounded-[2.5rem] border-none shadow-2xl overflow-hidden">
            <DialogHeader className="p-8 border-b bg-primary text-white shrink-0"><DialogTitle className="text-2xl font-black uppercase">{viewingPlan?.title}</DialogTitle></DialogHeader>
            <ScrollArea className="flex-1 bg-slate-50/50 p-8"><div className="space-y-6">
              {viewingPlanItems.map((item, idx)=>(<Card key={item.uniqueId} className="rounded-[2rem] border-none shadow-sm overflow-hidden bg-white"><div className="p-8 flex gap-8 items-start"><Checkbox checked={item.isCompletedInPlan} onCheckedChange={()=>{
                const cur = viewingPlan!.completedItemIds || []; const next = cur.includes(item.uniqueId) ? cur.filter(id=>id!==item.uniqueId) : [...cur, item.uniqueId]; updateWorkPlan(viewingPlan!.id, {completedItemIds: next});
              }} className="h-10 w-10 rounded-xl" /><div className="flex-1 space-y-4"><div><h4 className="text-xl font-black uppercase">{item.clientName}</h4><Badge variant="outline" className="font-black text-[10px] mt-1">{item.serviceName}</Badge></div><div className="grid grid-cols-2 gap-4 text-xs font-bold text-slate-500 uppercase"><div><MapPin className="h-3 w-3 inline mr-2 text-primary" />{item.city}</div><div><Calendar className="h-3 w-3 inline mr-2 text-primary" />{safeFormatDate(item.deadline)}</div></div></div><Button variant="ghost" size="icon" className="text-destructive" onClick={()=>removeItemFromPlan(item.uniqueId)}><Trash2 className="h-4 w-4" /></Button></div></Card>))}
            </div></ScrollArea>
          </DialogContent>
        </Dialog>

        {/* Modal Creazione Piano */}
        <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[3rem] p-0 border-none shadow-2xl overflow-hidden">
            <DialogHeader className="p-10 border-b bg-slate-50/50"><DialogTitle className="text-3xl font-black">Nuovo Piano</DialogTitle></DialogHeader>
            <div className="p-10 space-y-8 bg-white"><div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Titolo del Programma</Label><Input placeholder="es. Settimana 12" className="h-14 rounded-2xl bg-slate-50 border-none font-black text-lg p-6" value={newPlan.title} onChange={e=>setNewPlan({...newPlan, title: e.target.value})} /></div><div className="grid grid-cols-2 gap-6"><div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Inizio</Label><Input type="date" className="h-12 rounded-xl bg-slate-50 border-none px-4" value={newPlan.startDate} onChange={e=>setNewPlan({...newPlan, startDate: e.target.value})} /></div><div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Fine</Label><Input type="date" className="h-12 rounded-xl bg-slate-50 border-none px-4" value={newPlan.endDate} onChange={e=>setNewPlan({...newPlan, endDate: e.target.value})} /></div></div></div>
            <DialogFooter className="p-10 border-t bg-slate-50/50"><Button onClick={handleCreatePlan} disabled={!newPlan.title} className="font-black px-12 h-14 bg-primary text-white shadow-2xl rounded-2xl w-full">Crea Ora</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}

