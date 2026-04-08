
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
  ClipboardList,
  Layers,
  Beaker,
  FilterX
} from "lucide-react";
import { useWorkPlans } from "@/lib/contexts/WorkPlansContext";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUser } from "@/firebase";
import { useMemo, useState, useEffect } from "react";
import { format, parseISO, isValid, startOfDay, endOfDay } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { WorkPlan } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function WorkPlansPage() {
  const { workPlans, addWorkPlan, updateWorkPlan, deleteWorkPlan, isLoading: isPlansLoading } = useWorkPlans();
  const { jobs, isLoading: isJobsLoading } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices } = useServices();
  const { user: authUser } = useUser();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [activePlan, setActivePlan] = useState<WorkPlan | null>(null);
  
  // Creation Form
  const [newPlan, setNewPlan] = useState({
    title: "",
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd')
  });

  // Planning Browser Filters
  const [browserSearch, setBrowserSearch] = useState("");
  const [browserDateFrom, setBrowserDateFrom] = useState("");
  const [browserDateTo, setBrowserDateTo] = useState("");
  const [browserTypeFilter, setBrowserTypeFilter] = useState("all");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const safeFormatDate = (dateStr: string) => {
    if (!dateStr || !isValid(parseISO(dateStr))) return "—";
    try {
      return format(parseISO(dateStr), "dd-MM-yyyy");
    } catch (e) {
      return "—";
    }
  };

  const currentUserProfile = useMemo(() => {
    if (!authUser || !users.length) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    if (!currentUserProfile) return false;
    return currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio';
  }, [currentUserProfile]);

  const myIdentityAliases = useMemo(() => {
    if (!authUser || !users.length) return [];
    const email = authUser.email?.toLowerCase();
    return users
      .filter(u => u.email.toLowerCase() === email || u.id === authUser.uid)
      .map(u => u.id);
  }, [authUser, users]);

  const accessiblePlans = useMemo(() => {
    if (!currentUserProfile) return [];
    if (isAdminOrOffice) return workPlans;
    return workPlans.filter(p => p.createdBy === currentUserProfile.id);
  }, [workPlans, currentUserProfile, isAdminOrOffice]);

  // Set of uniqueIds present in any active work plan
  const plannedItemIdsSet = useMemo(() => {
    const set = new Set<string>();
    workPlans.filter(p => p.status !== 'completed').forEach(plan => {
      plan.itemIds?.forEach(id => set.add(id));
    });
    return set;
  }, [workPlans]);

  // Available movements from scheduled jobs with advanced filtering
  const availableMovements = useMemo(() => {
    if (!isMounted) return [];
    const items: any[] = [];
    
    const myIds = myIdentityAliases;
    const managedConsultantIds = currentUserProfile?.managedConsultantIds || [];
    const teamEmails = users.filter(u => managedConsultantIds.includes(u.id)).map(u => u.email.toLowerCase());
    const teamAliases = users.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedConsultantIds.includes(u.id)).map(u => u.id);
    const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));

    const scheduledJobs = jobs.filter(job => job.status === 'scheduled');

    scheduledJobs.forEach(job => {
      const client = clients.find(c => c.id === job.clientId);
      if (!client) return;

      const isMyPortfolio = (client.assignedUserIds || []).some(id => fullTeamIds.includes(id));
      const isMyCreation = fullTeamIds.includes(job.createdBy || "");
      const hasVisibility = isAdminOrOffice || isMyPortfolio || isMyCreation;
      
      if (!hasVisibility) return;

      if (job.items) {
        job.items.forEach((item, index) => {
          if (!item.plannedDeadline || item.status === 'completed' || item.status === 'not_renewed') return;
          
          const uniqueId = `${job.id}-${index}`;
          // Escludi se già in questo piano specifico
          if (activePlan?.itemIds?.includes(uniqueId)) return;

          const isSampling = ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(item.serviceId);

          // Apply Browser Filters
          const matchesSearch = client.name.toLowerCase().includes(browserSearch.toLowerCase()) || 
                               item.name.toLowerCase().includes(browserSearch.toLowerCase());
          
          const matchesType = browserTypeFilter === 'all' || 
                             (browserTypeFilter === 'service' && !isSampling) || 
                             (browserTypeFilter === 'sampling' && isSampling);

          let matchesDate = true;
          if (browserDateFrom || browserDateTo) {
            try {
              const itemDate = parseISO(item.plannedDeadline);
              const start = browserDateFrom ? startOfDay(parseISO(browserDateFrom)) : new Date(0);
              const end = browserDateTo ? endOfDay(parseISO(browserDateTo)) : new Date(8640000000000000);
              matchesDate = isWithinInterval(itemDate, { start, end });
            } catch (e) { matchesDate = true; }
          }

          if (matchesSearch && matchesType && matchesDate) {
            items.push({
              uniqueId,
              jobId: job.id,
              itemIndex: index,
              clientName: client.name,
              serviceName: item.name,
              deadline: item.plannedDeadline,
              status: item.status,
              city: client.city,
              isSampling
            });
          }
        });
      }
    });
    return items.sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, clients, isMounted, users, isAdminOrOffice, currentUserProfile, myIdentityAliases, activePlan, browserSearch, browserDateFrom, browserDateTo, browserTypeFilter]);

  const activePlanItems = useMemo(() => {
    if (!activePlan || !activePlan.itemIds) return [];
    const resolvedItems: any[] = [];
    
    activePlan.itemIds.forEach(uniqueId => {
      const [jobId, idxStr] = uniqueId.split('-');
      const itemIdx = parseInt(idxStr);
      const job = jobs.find(j => j.id === jobId);
      if (job && job.items && job.items[itemIdx]) {
        const item = job.items[itemIdx];
        const client = clients.find(c => c.id === job.clientId);
        resolvedItems.push({
          uniqueId,
          jobId,
          itemIndex: itemIdx,
          clientName: client?.name || "N/D",
          serviceName: item.name,
          deadline: item.plannedDeadline,
          status: item.status,
          city: client?.city || ""
        });
      }
    });
    return resolvedItems;
  }, [activePlan, jobs, clients]);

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
      status: 'active'
    };

    addWorkPlan(plan);
    setIsCreateModalOpen(false);
    setNewPlan({ title: "", startDate: format(new Date(), 'yyyy-MM-dd'), endDate: format(new Date(), 'yyyy-MM-dd') });
    setActivePlan(plan);
    toast({ title: "Piano di Lavoro creato" });
  };

  const addItemToPlan = (uniqueId: string) => {
    if (!activePlan) return;
    const nextIds = [...(activePlan.itemIds || []), uniqueId];
    updateWorkPlan(activePlan.id, { itemIds: nextIds });
    setActivePlan({ ...activePlan, itemIds: nextIds });
  };

  const removeItemFromPlan = (uniqueId: string) => {
    if (!activePlan) return;
    const nextIds = (activePlan.itemIds || []).filter(id => id !== uniqueId);
    updateWorkPlan(activePlan.id, { itemIds: nextIds });
    setActivePlan({ ...activePlan, itemIds: nextIds });
  };

  const moveItem = (index: number, direction: 'up' | 'down') => {
    if (!activePlan) return;
    const nextIds = [...(activePlan.itemIds || [])];
    if (direction === 'up' && index > 0) {
      [nextIds[index], nextIds[index - 1]] = [nextIds[index - 1], nextIds[index]];
    } else if (direction === 'down' && index < nextIds.length - 1) {
      [nextIds[index], nextIds[index + 1]] = [nextIds[index + 1], nextIds[index]];
    }
    updateWorkPlan(activePlan.id, { itemIds: nextIds });
    setActivePlan({ ...activePlan, itemIds: nextIds });
  };

  const resetBrowserFilters = () => {
    setBrowserSearch("");
    setBrowserDateFrom("");
    setBrowserDateTo("");
    setBrowserTypeFilter("all");
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8 h-[calc(100vh-8rem)] flex flex-col">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20">
              <CalendarRange className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tighter">Piani di Lavoro</h1>
              <p className="text-muted-foreground font-medium text-sm">Programma le attività attingendo dallo scadenzario.</p>
            </div>
          </div>
          <div className="flex gap-2">
            {!activePlan && (
              <Button onClick={() => setIsCreateModalOpen(true)} className="rounded-xl shadow-lg h-11 px-8 gap-2 font-black">
                <Plus className="h-4 w-4" /> Nuovo Piano
              </Button>
            )}
          </div>
        </div>

        {activePlan ? (
          <div className="flex-1 flex gap-8 overflow-hidden animate-in fade-in zoom-in-95 duration-500">
            {/* Pannello Sinistro: Attività in Piano (Ordinabili) */}
            <Card className="flex-1 flex flex-col border-none shadow-2xl rounded-[2.5rem] bg-white overflow-hidden ring-1 ring-slate-100">
              <CardHeader className="bg-slate-50/80 border-b flex flex-row items-center justify-between py-6 px-8">
                <div className="flex items-center gap-4">
                  <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl bg-white shadow-sm text-slate-400 hover:text-primary" onClick={() => setActivePlan(null)}>
                    <ArrowLeft className="h-5 w-5" />
                  </Button>
                  <div>
                    <CardTitle className="text-2xl font-black uppercase text-slate-800 leading-none">{activePlan.title}</CardTitle>
                    <CardDescription className="text-[10px] font-black uppercase text-primary tracking-[0.2em] mt-2">
                      {activePlanItems.length} ATTIVITÀ PIANIFICATE
                    </CardDescription>
                  </div>
                </div>
                <Badge variant="secondary" className="bg-primary/5 text-primary border-primary/10 font-black h-8 px-4 rounded-xl text-[10px] uppercase">
                  {activePlan.startDate} — {activePlan.endDate}
                </Badge>
              </CardHeader>
              
              <ScrollArea className="flex-1 bg-slate-50/20">
                <div className="p-8 space-y-4">
                  {activePlanItems.map((item, idx) => (
                    <div key={item.uniqueId} className="flex items-center gap-6 p-6 bg-white rounded-3xl border-2 border-transparent hover:border-primary/20 shadow-sm transition-all group relative">
                      <div className="flex flex-col gap-1 shrink-0 bg-slate-50 p-1.5 rounded-xl border border-slate-100">
                        <Button variant="ghost" size="icon" className="h-8 w-8 opacity-30 hover:opacity-100 disabled:opacity-0" disabled={idx === 0} onClick={() => moveItem(idx, 'up')}>
                          <ChevronUp className="h-5 w-5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 opacity-30 hover:opacity-100 disabled:opacity-0" disabled={idx === activePlanItems.length - 1} onClick={() => moveItem(idx, 'down')}>
                          <ChevronDown className="h-5 w-5" />
                        </Button>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-1">
                          <span className="text-[9px] font-black text-primary bg-primary/5 px-2 py-0.5 rounded uppercase tracking-widest">ORDINE #{idx + 1}</span>
                          <span className="font-black text-sm text-slate-800 uppercase truncate">{item.clientName}</span>
                        </div>
                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-tight">{item.serviceName}</p>
                        <div className="flex items-center gap-4 mt-3">
                          <div className="flex items-center gap-1.5 text-[10px] font-black text-primary uppercase">
                            <Clock className="h-3.5 w-3.5" /> 
                            {safeFormatDate(item.deadline)}
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase">
                            <MapPin className="h-3.5 w-3.5" /> 
                            {item.city}
                          </div>
                        </div>
                      </div>

                      <Button variant="ghost" size="icon" className="h-10 w-10 text-destructive opacity-0 group-hover:opacity-100 transition-opacity rounded-xl hover:bg-red-50" onClick={() => removeItemFromPlan(item.uniqueId)}>
                        <X className="h-5 w-5" />
                      </Button>
                    </div>
                  ))}
                  {activePlanItems.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-32 text-center opacity-30">
                      <div className="bg-slate-100 p-8 rounded-full mb-6">
                        <ClipboardList className="h-16 w-16" />
                      </div>
                      <p className="text-lg font-black uppercase text-slate-600">Nessun compito in piano</p>
                      <p className="text-sm font-medium">Trascina o aggiungi scadenze usando il pannello a destra.</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </Card>

            {/* Pannello Destro: Browser Scadenzario con Filtri */}
            <Card className="w-[500px] flex flex-col border-none shadow-2xl rounded-[2.5rem] bg-white overflow-hidden ring-1 ring-slate-100">
              <CardHeader className="bg-slate-50/80 border-b p-8 space-y-6">
                <div>
                  <CardTitle className="text-sm font-black uppercase tracking-[0.2em] text-slate-500">Aggiungi dallo Scadenzario</CardTitle>
                  <p className="text-[10px] text-muted-foreground font-medium uppercase mt-1">Scegli le lavorazioni da inserire nel piano</p>
                </div>
                
                <div className="space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="Cerca per cliente o servizio..." 
                      className="pl-9 h-11 border-none bg-white shadow-sm ring-1 ring-slate-200 rounded-xl text-xs font-bold"
                      value={browserSearch}
                      onChange={e => setBrowserSearch(e.target.value)}
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Periodo Dal</Label>
                      <Input type="date" className="h-9 text-[10px] rounded-lg border-none shadow-sm ring-1 ring-slate-200" value={browserDateFrom} onChange={e=>setBrowserDateFrom(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Al</Label>
                      <Input type="date" className="h-9 text-[10px] rounded-lg border-none shadow-sm ring-1 ring-slate-200" value={browserDateTo} onChange={e=>setBrowserDateTo(e.target.value)} />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Select value={browserTypeFilter} onValueChange={setBrowserTypeFilter}>
                      <SelectTrigger className="h-9 flex-1 text-[10px] font-black uppercase rounded-lg border-none shadow-sm ring-1 ring-slate-200">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all" className="text-[10px] font-bold uppercase">Tutte le prestazioni</SelectItem>
                        <SelectItem value="service" className="text-[10px] font-bold uppercase">Servizi Standard</SelectItem>
                        <SelectItem value="sampling" className="text-[10px] font-bold uppercase">Campionamenti</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:text-destructive" onClick={resetBrowserFilters} title="Resetta filtri">
                      <FilterX className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <ScrollArea className="flex-1">
                <div className="p-6 space-y-3">
                  {availableMovements.map((item) => (
                    <div 
                      key={item.uniqueId} 
                      className="p-5 rounded-[1.5rem] border-2 border-slate-50 bg-slate-50/30 hover:border-primary/30 hover:bg-white cursor-pointer transition-all flex items-center justify-between group"
                      onClick={() => addItemToPlan(item.uniqueId)}
                    >
                      <div className="min-w-0 pr-4">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-black text-[11px] text-slate-700 uppercase truncate">{item.clientName}</p>
                          {item.isSampling ? <Beaker className="h-3 w-3 text-blue-500" /> : <Layers className="h-3 w-3 text-primary" />}
                        </div>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase truncate leading-tight">{item.serviceName}</p>
                        <div className="flex items-center gap-3 mt-2 text-[9px] font-black uppercase">
                          <span className="text-primary bg-primary/5 px-1.5 rounded">{safeFormatDate(item.deadline)}</span>
                          <span className="text-slate-400">{item.city}</span>
                        </div>
                      </div>
                      <div className="h-10 w-10 rounded-2xl bg-white border shadow-sm flex items-center justify-center group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-all">
                        <Plus className="h-5 w-5" />
                      </div>
                    </div>
                  ))}
                  {availableMovements.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-20 text-center opacity-20 italic">
                      <div className="bg-slate-50 p-6 rounded-full mb-4">
                        <Search className="h-10 w-10" />
                      </div>
                      <p className="text-xs font-bold uppercase">Nessuna scadenza trovata</p>
                      <p className="text-[10px] mt-1">Prova a cambiare i filtri di ricerca.</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </Card>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
            {accessiblePlans.map(plan => {
              const creator = users.find(u => u.id === plan.createdBy);
              return (
                <Card 
                  key={plan.id} 
                  className="p-8 rounded-[3rem] bg-white border-none shadow-xl hover:shadow-2xl transition-all cursor-pointer group flex flex-col gap-8 relative overflow-hidden" 
                  onClick={() => setActivePlan(plan)}
                >
                  <div className="absolute top-0 left-0 w-full h-1.5 bg-primary/10">
                    <div className="h-full bg-primary" style={{ width: '100%' }} />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="p-4 bg-primary/10 text-primary rounded-[1.5rem] shadow-sm group-hover:bg-primary group-hover:text-white transition-colors">
                      <CalendarRange className="h-8 w-8" />
                    </div>
                    <Badge variant="outline" className="text-[9px] font-black uppercase border-primary/20 bg-primary/5 text-primary h-6 px-3">
                      {plan.status}
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-black uppercase text-xl text-slate-800 leading-tight group-hover:text-primary transition-colors line-clamp-2">{plan.title}</h3>
                    <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase">
                      <Calendar className="h-3.5 w-3.5" /> 
                      {plan.startDate} <ArrowRight className="h-3 w-3" /> {plan.endDate}
                    </div>
                  </div>

                  <div className="mt-auto pt-6 border-t border-dashed flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-2xl bg-slate-50 flex items-center justify-center border text-[9px] font-black text-slate-500 uppercase shadow-sm">
                        {creator?.name.substring(0,2)}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[9px] font-black uppercase text-slate-400 leading-none mb-0.5">Creato da</span>
                        <span className="text-[10px] font-black text-slate-600 uppercase">{creator?.name}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-3xl font-black text-primary tracking-tighter">{plan.itemIds?.length || 0}</span>
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em]">Compiti</p>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2 opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="flex-1 rounded-xl h-10 text-[10px] font-black uppercase text-destructive hover:bg-red-50" 
                      onClick={(e) => { e.stopPropagation(); deleteWorkPlan(plan.id); }}
                    >
                      <Trash2 className="h-4 w-4 mr-2" /> Elimina
                    </Button>
                    <Button size="sm" className="flex-1 rounded-xl h-10 text-[10px] font-black uppercase shadow-lg shadow-primary/20">
                      Gestisci <ChevronRight className="h-4 w-4 ml-2" />
                    </Button>
                  </div>
                </Card>
              );
            })}
            
            {accessiblePlans.length === 0 && (
              <div className="col-span-full py-32 flex flex-col items-center justify-center text-center space-y-8 bg-white/50 rounded-[4rem] border-2 border-dashed border-slate-200">
                <div className="p-10 bg-slate-100 rounded-[2.5rem] text-slate-300">
                  <CalendarRange className="h-20 w-20" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-black uppercase text-slate-600 tracking-tight">Nessun Piano di Lavoro</h3>
                  <p className="text-sm text-muted-foreground font-medium max-w-sm mx-auto">
                    Programma i tuoi interventi tecnici creando un piano e scegliendo le scadenze dallo scadenzario globale.
                  </p>
                </div>
                <Button onClick={() => setIsCreateModalOpen(true)} className="rounded-2xl h-14 px-10 font-black uppercase text-xs shadow-2xl shadow-primary/30 transform hover:scale-105 transition-all">
                  Crea Primo Piano Operativo <Plus className="h-5 w-5 ml-2" />
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Modal Creazione Piano */}
        <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[3rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-10 border-b bg-slate-50/50">
              <div className="flex items-center gap-5">
                <div className="p-4 bg-primary text-white rounded-[1.5rem] shadow-xl shadow-primary/20">
                  <Plus className="h-10 w-10" />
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
                  placeholder="es. Sopralluoghi Settimana 42 - Provincia PZ" 
                  className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner font-black text-lg p-6 focus-visible:ring-primary" 
                  value={newPlan.title} 
                  onChange={e=>setNewPlan({...newPlan, title: e.target.value})} 
                />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Data Inizio</Label>
                  <Input 
                    type="date" 
                    className="h-12 rounded-2xl bg-slate-50 border-none shadow-inner font-black px-4" 
                    value={newPlan.startDate} 
                    onChange={e=>setNewPlan({...newPlan, startDate: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Data Fine</Label>
                  <Input 
                    type="date" 
                    className="h-12 rounded-2xl bg-slate-50 border-none shadow-inner font-black px-4" 
                    value={newPlan.endDate} 
                    onChange={e=>setNewPlan({...newPlan, endDate: e.target.value})} 
                  />
                </div>
              </div>
            </div>
            <DialogFooter className="p-10 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setIsCreateModalOpen(false)} className="font-black uppercase text-xs rounded-2xl h-12 px-8">Annulla</Button>
              <Button onClick={handleCreatePlan} disabled={!newPlan.title} className="font-black px-12 rounded-2xl h-14 bg-primary text-white shadow-2xl shadow-primary/30 gap-2 transform hover:scale-105 transition-all">
                Crea Piano Lavoro <ArrowRight className="h-5 w-5" />
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
