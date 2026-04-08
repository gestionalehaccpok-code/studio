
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
  FilterX,
  Settings2
} from "lucide-react";
import { useWorkPlans } from "@/lib/contexts/WorkPlansContext";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUser } from "@/firebase";
import { useMemo, useState, useEffect } from "react";
import { format, parseISO, isValid, startOfDay, endOfDay, isWithinInterval } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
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
  const { user: authUser } = useUser();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  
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

  // Il piano attualmente in fase di gestione
  const activePlan = useMemo(() => {
    if (!activePlanId) return null;
    return workPlans.find(p => p.id === activePlanId);
  }, [workPlans, activePlanId]);

  const accessiblePlans = useMemo(() => {
    if (!currentUserProfile) return [];
    if (isAdminOrOffice) return workPlans;
    return workPlans.filter(p => p.createdBy === currentUserProfile.id);
  }, [workPlans, currentUserProfile, isAdminOrOffice]);

  // Lista di tutte le scadenze filtrabili per il browser di aggiunta
  const availableMovements = useMemo(() => {
    if (!isMounted || isJobsLoading) return [];
    const items: any[] = [];
    
    const myIds = myIdentityAliases;
    const managedConsultantIds = currentUserProfile?.managedConsultantIds || [];
    const teamEmails = users.filter(u => managedConsultantIds.includes(u.id)).map(u => u.email.toLowerCase());
    const teamAliases = users.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedConsultantIds.includes(u.id)).map(u => u.id);
    const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));

    // Solo contratti di tipo "scheduled" (scadenzario)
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
          // Escludi voci già completate, non rinnovate o senza data
          if (!item.plannedDeadline || item.status === 'completed' || item.status === 'not_renewed') return;
          
          const uniqueId = `${job.id}-${index}`;
          
          // Se stiamo gestendo un piano, escludi le voci già inserite in quel piano
          if (activePlan?.itemIds?.includes(uniqueId)) return;

          const isSampling = ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(item.serviceId);

          // Applicazione Filtri Browser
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
  }, [jobs, clients, isMounted, users, isAdminOrOffice, currentUserProfile, myIdentityAliases, activePlan, browserSearch, browserDateFrom, browserDateTo, browserTypeFilter, isJobsLoading]);

  // Risoluzione dei dettagli per i compiti inseriti nel piano attivo
  const activePlanItems = useMemo(() => {
    if (!activePlan || !activePlan.itemIds || activePlan.itemIds.length === 0) return [];
    
    const resolvedItems: any[] = [];
    
    activePlan.itemIds.forEach(uniqueId => {
      const parts = uniqueId.split('-');
      const jobId = parts[0];
      const itemIdx = parseInt(parts[1]);
      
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
          deadline: item.plannedDeadline || "",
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
    setActivePlanId(plan.id);
    toast({ title: "Piano di Lavoro creato" });
  };

  const addItemToPlan = (uniqueId: string) => {
    if (!activePlan) return;
    const currentIds = activePlan.itemIds || [];
    if (currentIds.includes(uniqueId)) return;
    
    const nextIds = [...currentIds, uniqueId];
    updateWorkPlan(activePlan.id, { itemIds: nextIds });
  };

  const removeItemFromPlan = (uniqueId: string) => {
    if (!activePlan) return;
    const nextIds = (activePlan.itemIds || []).filter(id => id !== uniqueId);
    updateWorkPlan(activePlan.id, { itemIds: nextIds });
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
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20">
              <CalendarRange className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tighter">Piani di Lavoro</h1>
              <p className="text-muted-foreground font-medium text-sm">Programma le attività attingendo dallo scadenzario.</p>
            </div>
          </div>
          <Button onClick={() => setIsCreateModalOpen(true)} className="rounded-xl shadow-lg h-11 px-8 gap-2 font-black">
            <Plus className="h-4 w-4" /> Nuovo Piano
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
          {accessiblePlans.map(plan => {
            const creator = users.find(u => u.id === plan.createdBy);
            return (
              <Card 
                key={plan.id} 
                className="p-8 rounded-[3rem] bg-white border-none shadow-xl hover:shadow-2xl transition-all cursor-pointer group flex flex-col gap-8 relative overflow-hidden" 
                onClick={() => setActivePlanId(plan.id)}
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

                <div className="flex gap-2 pt-2">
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
          
          {accessiblePlans.length === 0 && !isPlansLoading && (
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

        {/* Modal Gestione Dettaglio Piano */}
        <Dialog open={!!activePlanId} onOpenChange={(open) => !open && setActivePlanId(null)}>
          <DialogContent className="sm:max-w-[1200px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm">
                    <Settings2 className="h-8 w-8" />
                  </div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight uppercase leading-none">{activePlan?.title}</DialogTitle>
                    <p className="text-[10px] font-black uppercase text-primary mt-2 tracking-widest">
                      {activePlan?.startDate} — {activePlan?.endDate} • {activePlanItems.length} ATTIVITÀ IN SEQUENZA
                    </p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl" onClick={() => setActivePlanId(null)}>
                  <X className="h-6 w-6" />
                </Button>
              </div>
            </DialogHeader>

            <div className="flex-1 flex overflow-hidden bg-slate-100/30">
              {/* Colonna Sinistra: Sequenza Attività */}
              <div className="flex-1 flex flex-col border-r bg-white">
                <div className="p-6 border-b bg-white flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase text-slate-500 flex items-center gap-2">
                    <ClipboardList className="h-4 w-4 text-primary" /> Sequenza Lavorazioni
                  </h4>
                  <Badge variant="secondary" className="bg-primary/5 text-primary border-none h-5 font-black text-[9px]">{activePlanItems.length}</Badge>
                </div>
                <ScrollArea className="flex-1">
                  <div className="p-6 space-y-3">
                    {activePlanItems.map((item, idx) => (
                      <div key={item.uniqueId} className="flex items-center gap-4 p-4 bg-white rounded-2xl border-2 border-slate-100 hover:border-primary/20 shadow-sm transition-all group">
                        <div className="flex flex-col gap-0.5 shrink-0 bg-slate-50 p-1 rounded-lg border border-slate-100">
                          <Button variant="ghost" size="icon" className="h-6 w-6" disabled={idx === 0} onClick={() => moveItem(idx, 'up')}><ChevronUp className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-6 w-6" disabled={idx === activePlanItems.length - 1} onClick={() => moveItem(idx, 'down')}><ChevronDown className="h-4 w-4" /></Button>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-[8px] font-black text-white bg-primary px-1.5 py-0.5 rounded uppercase">STEP {idx + 1}</span>
                            <p className="font-black text-xs text-slate-800 uppercase truncate">{item.clientName}</p>
                          </div>
                          <p className="text-[10px] font-bold text-slate-500 uppercase truncate">{item.serviceName}</p>
                          <div className="flex items-center gap-3 mt-1.5">
                            <span className="text-[9px] font-black text-primary uppercase flex items-center gap-1"><Clock className="h-2.5 w-2.5" /> {safeFormatDate(item.deadline)}</span>
                            <span className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1"><MapPin className="h-2.5 w-2.5" /> {item.city}</span>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => removeItemFromPlan(item.uniqueId)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    {activePlanItems.length === 0 && (
                      <div className="py-20 text-center space-y-4 opacity-30">
                        <ClipboardList className="h-12 w-12 mx-auto" />
                        <p className="text-xs font-black uppercase">Nessuna attività in sequenza</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </div>

              {/* Colonna Destra: Browser Scadenzario */}
              <div className="w-[450px] flex flex-col bg-slate-50/50">
                <div className="p-6 border-b bg-white space-y-4 shadow-sm">
                  <h4 className="text-xs font-black uppercase text-slate-500 flex items-center gap-2">
                    <Plus className="h-4 w-4 text-primary" /> Aggiungi dallo Scadenzario
                  </h4>
                  <div className="space-y-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        placeholder="Filtra cliente o servizio..." 
                        className="pl-9 h-10 border-none bg-slate-100/50 shadow-inner text-xs font-bold"
                        value={browserSearch}
                        onChange={e => setBrowserSearch(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-[8px] font-black uppercase text-slate-400 ml-1">Periodo Dal</Label>
                        <Input type="date" className="h-8 text-[9px] rounded-lg" value={browserDateFrom} onChange={e=>setBrowserDateFrom(e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[8px] font-black uppercase text-slate-400 ml-1">Al</Label>
                        <Input type="date" className="h-8 text-[9px] rounded-lg" value={browserDateTo} onChange={e=>setBrowserDateTo(e.target.value)} />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Select value={browserTypeFilter} onValueChange={setBrowserTypeFilter}>
                        <SelectTrigger className="h-8 flex-1 text-[9px] font-black uppercase">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all" className="text-[9px] font-bold uppercase">Tutte le tipologie</SelectItem>
                          <SelectItem value="service" className="text-[9px] font-bold uppercase">Servizi Standard</SelectItem>
                          <SelectItem value="sampling" className="text-[9px] font-bold uppercase">Campionamenti</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={resetBrowserFilters}><FilterX className="h-4 w-4" /></Button>
                    </div>
                  </div>
                </div>

                <ScrollArea className="flex-1">
                  <div className="p-6 space-y-2">
                    {availableMovements.map((item) => (
                      <div 
                        key={item.uniqueId} 
                        className="p-4 rounded-xl border bg-white hover:border-primary cursor-pointer transition-all flex items-center justify-between group"
                        onClick={() => addItemToPlan(item.uniqueId)}
                      >
                        <div className="min-w-0 pr-4">
                          <p className="font-black text-[10px] text-slate-700 uppercase truncate leading-none mb-1">{item.clientName}</p>
                          <p className="text-[9px] font-bold text-muted-foreground uppercase truncate">{item.serviceName}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-[8px] font-black text-primary bg-primary/5 px-1 rounded uppercase">{safeFormatDate(item.deadline)}</span>
                            <span className="text-[8px] font-black text-slate-400 uppercase">{item.city}</span>
                          </div>
                        </div>
                        <div className="h-8 w-8 rounded-lg bg-slate-50 border flex items-center justify-center group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-all">
                          <Plus className="h-4 w-4" />
                        </div>
                      </div>
                    ))}
                    {availableMovements.length === 0 && (
                      <div className="py-20 text-center opacity-20 italic">
                        <Search className="h-10 w-10 mx-auto mb-2" />
                        <p className="text-[10px] font-black uppercase">Nessuna scadenza trovata</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </div>
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50 shrink-0">
              <Button onClick={() => setActivePlanId(null)} className="font-black px-12 rounded-xl h-12 uppercase text-xs">Chiudi Gestione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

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
                  placeholder="es. Sopralluoghi Settimana 42" 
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
