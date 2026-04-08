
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
  ClipboardList
} from "lucide-react";
import { useWorkPlans } from "@/lib/contexts/WorkPlansContext";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUser } from "@/firebase";
import { useMemo, useState, useEffect } from "react";
import { format, parseISO, isValid } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { WorkPlan } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";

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

  // Planning View State
  const [searchScadenzario, setSearchScadenzario] = useState("");

  useEffect(() => {
    setIsMounted(true);
  }, []);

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

  // All available pending movements from scheduled jobs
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
          
          // Exclude if already in the active plan
          if (activePlan?.itemIds?.includes(uniqueId)) return;

          items.push({
            uniqueId,
            jobId: job.id,
            itemIndex: index,
            clientName: client.name,
            serviceName: item.name,
            deadline: item.plannedDeadline,
            status: item.status,
            city: client.city
          });
        });
      }
    });
    return items.filter(item => 
      item.clientName.toLowerCase().includes(searchScadenzario.toLowerCase()) ||
      item.serviceName.toLowerCase().includes(searchScadenzario.toLowerCase())
    ).sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, clients, isMounted, users, isAdminOrOffice, currentUserProfile, myIdentityAliases, activePlan, searchScadenzario]);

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

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8 h-[calc(100vh-10rem)] flex flex-col">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Piano di Lavoro</h1>
            <p className="text-muted-foreground font-medium text-sm">Programma le tue attività quotidiane attingendo dallo scadenzario.</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setIsCreateModalOpen(true)} className="rounded-xl shadow-lg h-11 px-6 gap-2">
              <Plus className="h-4 w-4" /> Nuovo Piano
            </Button>
          </div>
        </div>

        {activePlan ? (
          <div className="flex-1 flex gap-6 overflow-hidden animate-in fade-in zoom-in-95 duration-500">
            {/* Pannello Sinistro: Elementi Pianificati (Riordinabili) */}
            <Card className="flex-1 flex flex-col border-none shadow-xl rounded-[2.5rem] bg-white overflow-hidden">
              <CardHeader className="bg-slate-50 border-b flex flex-row items-center justify-between py-6">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8 -ml-2 text-slate-400 hover:text-primary" onClick={() => setActivePlan(null)}><ArrowLeft className="h-5 w-5" /></Button>
                    <CardTitle className="text-xl font-black uppercase text-slate-800">{activePlan.title}</CardTitle>
                  </div>
                  <CardDescription className="text-[10px] font-bold uppercase text-primary tracking-widest px-8">
                    Periodo: {activePlan.startDate} al {activePlan.endDate} • {activePlanItems.length} compiti
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="rounded-lg h-8 px-3 font-bold text-[10px] uppercase gap-2">
                    <History className="h-3 w-3" /> Storico
                  </Button>
                </div>
              </CardHeader>
              <ScrollArea className="flex-1 bg-slate-50/30">
                <div className="p-6 space-y-3">
                  {activePlanItems.map((item, idx) => (
                    <div key={item.uniqueId} className="flex items-center gap-4 p-4 bg-white rounded-2xl border-2 border-transparent hover:border-primary/20 shadow-sm transition-all group">
                      <div className="flex flex-col gap-1 shrink-0">
                        <Button variant="ghost" size="icon" className="h-6 w-6 opacity-20 hover:opacity-100 disabled:opacity-0" disabled={idx === 0} onClick={() => moveItem(idx, 'up')}><ChevronUp className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6 opacity-20 hover:opacity-100 disabled:opacity-0" disabled={idx === activePlanItems.length - 1} onClick={() => moveItem(idx, 'down')}><ChevronDown className="h-4 w-4" /></Button>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-black text-xs text-slate-800 uppercase truncate leading-tight">{item.clientName}</p>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase">{item.serviceName}</p>
                        <div className="flex items-center gap-3 mt-1 text-[9px] font-black uppercase text-slate-400">
                          <span className="flex items-center gap-1 text-primary"><Clock className="h-2.5 w-2.5" /> Scadenza: {format(parseISO(item.deadline), 'dd-MM-yyyy')}</span>
                          <span className="flex items-center gap-1"><MapPin className="h-2.5 w-2.5" /> {item.city}</span>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive opacity-0 group-hover:opacity-100 transition-opacity rounded-xl hover:bg-red-50" onClick={() => removeItemFromPlan(item.uniqueId)}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  {activePlanItems.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-20 text-center opacity-30">
                      <ClipboardList className="h-16 w-12 mb-4" />
                      <p className="text-sm font-black uppercase">Nessun compito aggiunto</p>
                      <p className="text-xs font-medium">Usa il pannello a destra per inserire scadenze.</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </Card>

            {/* Pannello Destro: Scadenzario Disponibile */}
            <Card className="w-[450px] flex flex-col border-none shadow-xl rounded-[2.5rem] bg-white overflow-hidden">
              <CardHeader className="bg-slate-50 border-b py-6">
                <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-500">Aggiungi dallo Scadenzario</CardTitle>
                <div className="relative mt-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Cerca per cliente o servizio..." 
                    className="pl-9 h-10 border-none bg-white shadow-inner rounded-xl text-xs font-bold"
                    value={searchScadenzario}
                    onChange={e => setSearchScadenzario(e.target.value)}
                  />
                </div>
              </CardHeader>
              <ScrollArea className="flex-1">
                <div className="p-4 space-y-3">
                  {availableMovements.map((item) => (
                    <div key={item.uniqueId} className="p-4 rounded-2xl border-2 border-slate-100 hover:border-primary/30 cursor-pointer transition-all flex items-center justify-between group" onClick={() => addItemToPlan(item.uniqueId)}>
                      <div className="min-w-0 pr-4">
                        <p className="font-black text-[11px] text-slate-700 uppercase truncate">{item.clientName}</p>
                        <p className="text-[9px] font-bold text-muted-foreground uppercase truncate">{item.serviceName}</p>
                        <div className="flex items-center gap-3 mt-1.5 text-[8px] font-black uppercase">
                          <span className="text-primary">{format(parseISO(item.deadline), 'dd-MM-yyyy')}</span>
                          <span className="text-slate-400">{item.city}</span>
                        </div>
                      </div>
                      <div className="h-8 w-8 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors">
                        <Plus className="h-4 w-4" />
                      </div>
                    </div>
                  ))}
                  {availableMovements.length === 0 && (
                    <div className="text-center py-10 opacity-20 italic text-xs">
                      Nessuna scadenza trovata per i filtri attivi.
                    </div>
                  )}
                </div>
              </ScrollArea>
            </Card>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {accessiblePlans.map(plan => {
              const creator = users.find(u => u.id === plan.createdBy);
              return (
                <Card key={plan.id} className="p-6 rounded-[2.5rem] bg-white border-none shadow-lg hover:shadow-2xl transition-all cursor-pointer group" onClick={() => setActivePlan(plan)}>
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><CalendarRange className="h-6 w-6" /></div>
                      <Badge variant="outline" className="text-[8px] font-black uppercase border-primary/20 bg-primary/5 text-primary">{plan.status}</Badge>
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-black uppercase text-lg text-slate-800 leading-tight group-hover:text-primary transition-colors">{plan.title}</h3>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1.5"><Calendar className="h-3 w-3" /> {plan.startDate} al {plan.endDate}</p>
                    </div>
                    <div className="flex items-center justify-between pt-4 border-t border-dashed">
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-full bg-slate-100 flex items-center justify-center border text-[8px] font-black text-slate-500 uppercase">{creator?.name.substring(0,2)}</div>
                        <span className="text-[9px] font-black text-slate-400 uppercase">{creator?.name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-xl font-black text-primary">{plan.itemIds?.length || 0}</span>
                        <p className="text-[8px] font-bold text-slate-400 uppercase">scadenze</p>
                      </div>
                    </div>
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity pt-2">
                      <Button variant="ghost" size="sm" className="flex-1 rounded-xl h-9 text-[10px] font-black uppercase text-destructive hover:bg-red-50" onClick={(e) => { e.stopPropagation(); deleteWorkPlan(plan.id); }}><Trash2 className="h-3.5 w-3.5 mr-1.5" /> Elimina</Button>
                      <Button size="sm" className="flex-1 rounded-xl h-9 text-[10px] font-black uppercase">Gestisci <ChevronRight className="h-3.5 w-3.5 ml-1.5" /></Button>
                    </div>
                  </div>
                </Card>
              );
            })}
            {accessiblePlans.length === 0 && (
              <div className="col-span-full py-32 flex flex-col items-center justify-center text-center space-y-6 bg-white/50 rounded-[3rem] border-2 border-dashed">
                <div className="p-8 bg-slate-100 rounded-full text-slate-300"><CalendarRange className="h-16 w-16" /></div>
                <div className="space-y-2">
                  <h3 className="text-xl font-black uppercase text-slate-600">Nessun Piano di Lavoro</h3>
                  <p className="text-sm text-muted-foreground font-medium max-w-sm">Inizia creando un nuovo piano per raggruppare e organizzare le scadenze dello scadenzario.</p>
                </div>
                <Button onClick={() => setIsCreateModalOpen(true)} className="rounded-xl h-12 px-8 font-black uppercase text-xs shadow-lg">Crea Primo Piano <Plus className="h-4 w-4 ml-2" /></Button>
              </div>
            )}
          </div>
        )}

        <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><Plus className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black">Nuovo Piano Lavoro</DialogTitle><p className="text-[10px] font-bold text-primary uppercase mt-1">Definisci i parametri base</p></div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Titolo Programma</Label>
                <Input placeholder="es. Sopralluoghi Settimana 42" className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={newPlan.title} onChange={e=>setNewPlan({...newPlan, title: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Data Inizio</Label><Input type="date" className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={newPlan.startDate} onChange={e=>setNewPlan({...newPlan, startDate: e.target.value})} /></div>
                <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Data Fine</Label><Input type="date" className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={newPlan.endDate} onChange={e=>setNewPlan({...newPlan, endDate: e.target.value})} /></div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" onClick={() => setIsCreateModalOpen(false)} className="font-bold rounded-xl h-12 px-8">Annulla</Button>
              <Button onClick={handleCreatePlan} disabled={!newPlan.title} className="font-black px-12 rounded-xl h-14 bg-primary text-white shadow-lg shadow-primary/20">Crea Piano <ArrowRight className="h-4 w-4 ml-2" /></Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
