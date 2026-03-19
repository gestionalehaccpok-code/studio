
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow, TableHead } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUser } from "@/firebase";
import { useMemo, useState, useEffect } from "react";
import { format, isWithinInterval, parseISO, addMonths, startOfDay, endOfDay } from "date-fns";
import { 
  Building2, 
  Search, 
  X, 
  PlusCircle, 
  ChevronRight, 
  Check, 
  Calendar, 
  Briefcase, 
  ListChecks, 
  FileText, 
  Loader2, 
  ArrowRight,
  ClipboardList,
  FlaskConical,
  Droplets,
  Pizza,
  Plus,
  Trash2,
  CalendarRange,
  Zap,
  GraduationCap,
  Users,
  UserPlus,
  Mail,
  Phone
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Contract, ContractLineItem, Service, Category, TraineeInfo } from "@/lib/types";
import { useRouter } from "next/navigation";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface PlannedItem {
  id: string;
  name: string;
  serviceId: string;
  type: 'service' | 'sampling';
  category?: string;
  duration: number; // in months
  startDate: string;
  repetitions: number;
  trainees?: TraineeInfo[];
}

export default function ScadenzarioPage() {
  const { jobs, addJob, updateJob } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, categories } = useServices();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  
  const [isMounted, setIsMounted] = useState(false);

  // Filter States
  const [searchClient, setSearchClient] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Wizard State
  const [isNewDeadlineOpen, setIsNewDeadlineOpen] = useState(false);
  const [wizardStep, setStep] = useState(1);
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [clientSearch, setClientSearch] = useState("");
  
  // Selection State
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>("all");
  const [plannedItems, setPlannedItems] = useState<PlannedItem[]>([]);

  // Trainee Form State
  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({
    name: "",
    birthPlace: "",
    birthDate: "",
    jobRole: "",
    email: "",
    phone: ""
  });

  useEffect(() => {
    setIsMounted(true);
    setDateFrom(format(new Date(), 'yyyy-MM-dd'));
    setDateTo(format(addMonths(new Date(), 3), 'yyyy-MM-dd'));
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio', [currentUserProfile]);

  const accessibleClients = useMemo(() => {
    if (!currentUserProfile) return [];
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    if (role === 'superadmin' || role === 'ufficio') return clients;
    if (role === 'capo area') {
      const myTeamIds = [myId, ...managedIds];
      return clients.filter(c => (c.assignedUserIds || []).some(id => myTeamIds.includes(id)));
    }
    return clients.filter(c => (c.assignedUserIds || []).includes(myId));
  }, [clients, currentUserProfile]);

  const allPendingItems = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    const items: any[] = [];
    const scheduledJobs = jobs.filter(job => job.status === 'scheduled');

    scheduledJobs.forEach(job => {
      const client = clients.find(c => c.id === job.clientId);
      if (!client) return;

      if (job.items) {
        job.items.forEach((item, index) => {
          if (!item.plannedDeadline) return;
          
          items.push({
            uniqueId: `${job.id}-${index}`,
            jobId: job.id, 
            itemIndex: index,
            clientId: job.clientId,
            clientName: client?.name || "N/D",
            clientProvince: client?.province || "",
            clientCity: client?.city || "",
            serviceName: item.name, 
            serviceId: item.serviceId,
            deadline: item.plannedDeadline, 
            status: item.status || 'pending',
            createdBy: job.createdBy
          });
        });
      }
    });
    return items;
  }, [jobs, clients, currentUserProfile, isMounted]);

  const filteredItems = useMemo(() => {
    return allPendingItems.filter(item => {
      const matchesClient = item.clientName.toLowerCase().includes(searchClient.toLowerCase());
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;
      let matchesDate = true;
      try {
        const itemDate = parseISO(item.deadline);
        const start = startOfDay(parseISO(dateFrom || "1970-01-01"));
        const end = endOfDay(parseISO(dateTo || "2100-01-01"));
        matchesDate = isWithinInterval(itemDate, { start, end });
      } catch (e) { matchesDate = true; }
      return matchesClient && matchesStatus && matchesDate;
    }).sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [allPendingItems, searchClient, statusFilter, dateFrom, dateTo]);

  const resetWizard = () => {
    setStep(1);
    setSelectedClientId("");
    setClientSearch("");
    setPlannedItems([]);
    setSelectedCategory("all");
    setSelectedSubcategory("all");
    setTraineeForm({ name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "" });
  };

  const handleAddService = (service: Service) => {
    const duration = service.duration && service.duration !== 'none' ? parseInt(service.duration) : 12;
    const newItem: PlannedItem = {
      id: `ITEM-${Date.now()}`,
      name: service.name,
      serviceId: service.id,
      type: 'service',
      category: service.category,
      duration: duration,
      startDate: format(new Date(), 'yyyy-MM-dd'),
      repetitions: 2,
      trainees: []
    };
    setPlannedItems([...plannedItems, newItem]);
    toast({ title: "Servizio Aggiunto", description: `"${service.name}" aggiunto alla pianificazione.` });
  };

  const handleAddSampling = (type: 'tampone' | 'acqua' | 'alimento') => {
    const labels = { tampone: 'Campionamento Tampone', acqua: 'Campionamento Acqua', alimento: 'Campionamento Alimento' };
    const newItem: PlannedItem = {
      id: `SAMP-${Date.now()}`,
      name: labels[type],
      serviceId: type.toUpperCase(),
      type: 'sampling',
      category: 'Tecnico',
      duration: 12,
      startDate: format(new Date(), 'yyyy-MM-dd'),
      repetitions: 2,
      trainees: []
    };
    setPlannedItems([...plannedItems, newItem]);
    toast({ title: "Campionamento Aggiunto", description: `Pianificazione ${type} aggiunta.` });
  };

  const handleUpdatePlannedItem = (id: string, updates: Partial<PlannedItem>) => {
    setPlannedItems(plannedItems.map(item => item.id === id ? { ...item, ...updates } : item));
  };

  const handleRemovePlannedItem = (id: string) => {
    setPlannedItems(plannedItems.filter(item => item.id !== id));
  };

  const handleAddTrainee = (itemId: string) => {
    if (!traineeForm.name) return;
    const item = plannedItems.find(i => i.id === itemId);
    if (!item) return;

    const newTrainee = { ...traineeForm, id: `TRN-${Date.now()}` };
    const updatedTrainees = [...(item.trainees || []), newTrainee];
    handleUpdatePlannedItem(itemId, { trainees: updatedTrainees });
    setTraineeForm({ name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "" });
  };

  const handleRemoveTrainee = (itemId: string, traineeId: string) => {
    const item = plannedItems.find(i => i.id === itemId);
    if (!item) return;
    handleUpdatePlannedItem(itemId, { trainees: item.trainees?.filter(t => t.id !== traineeId) });
  };

  const handleFinalizeSchedule = () => {
    if (!selectedClientId || plannedItems.length === 0 || !currentUserProfile) return;

    const allMovements: ContractLineItem[] = [];

    plannedItems.forEach(item => {
      let currentDeadline = parseISO(item.startDate);
      for (let i = 0; i < item.repetitions; i++) {
        allMovements.push({
          serviceId: item.serviceId,
          name: item.name,
          qty: item.trainees && item.trainees.length > 0 ? item.trainees.length : 1,
          price: 0,
          taxRate: 22,
          status: 'pending',
          plannedDeadline: format(currentDeadline, 'yyyy-MM-dd'),
          trainees: item.trainees || []
        });
        currentDeadline = addMonths(currentDeadline, item.duration);
      }
    });

    const newJob: Contract = {
      id: `SCD-${Date.now()}`,
      clientId: selectedClientId,
      title: `Pianificazione Ricorrente`,
      status: 'scheduled',
      type: 'manutenzione',
      startDate: format(new Date(), 'yyyy-MM-dd'),
      value: 0,
      clauses: [],
      createdBy: currentUserProfile.id,
      items: allMovements
    };

    addJob(JSON.parse(JSON.stringify(newJob)));
    toast({ title: "Scadenze Salvate", description: `Inseriti ${allMovements.length} movimenti nello scadenzario.` });
    setIsNewDeadlineOpen(false);
    resetWizard();
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Scadenzario Centrale</h1><p className="text-muted-foreground font-medium text-sm">Monitoraggio delle scadenze operative per i clienti assegnati.</p></div>
          {isAdminOrOffice && (
            <Button className="rounded-xl shadow-lg h-11 px-6 gap-2" onClick={() => setIsNewDeadlineOpen(true)}>
              <PlusCircle className="h-5 w-5" /> Nuova Scadenza
            </Button>
          )}
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 items-end">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Ragione Sociale</Label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Filtra Cliente..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs font-bold" value={searchClient} onChange={e=>setSearchClient(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Andamento</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold"><SelectValue placeholder="Tutti" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le scadenze</SelectItem>
                  <SelectItem value="pending">In Attesa</SelectItem>
                  <SelectItem value="in_progress">In Corso</SelectItem>
                  <SelectItem value="completed">Eseguito</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Dal</Label>
              <Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Al</Label>
              <Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold" />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => { setSearchClient(""); setStatusFilter("all"); setDateFrom(format(new Date(), 'yyyy-MM-dd')); setDateTo(format(addMonths(new Date(), 3), 'yyyy-MM-dd')); }} className="text-[10px] font-black uppercase gap-2 h-10 px-4">
                <X className="h-3 w-3" /> Reset
              </Button>
            </div>
          </div>
        </Card>

        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50 h-12">
                  <TableHead className="font-bold uppercase text-[10px] pl-6">Scadenza</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Stato</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Prestazione</TableHead>
                  <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item) => (
                  <TableRow key={item.uniqueId} className="hover:bg-slate-50/50 transition-colors group">
                    <TableCell className="pl-6">
                      <div className="flex flex-col">
                        <span className="font-black text-sm text-primary">{format(parseISO(item.deadline), 'dd/MM/yyyy')}</span>
                        <span className="text-[9px] uppercase font-bold text-slate-400">Protocollo {item.jobId}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {item.status === 'completed' ? <Badge className="bg-green-600 uppercase text-[9px] font-black">Eseguito</Badge> : 
                       item.status === 'in_progress' ? <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50 uppercase text-[9px] font-black">In Corso</Badge> : 
                       <Badge variant="outline" className="text-slate-500 uppercase text-[9px] font-black">In Attesa</Badge>}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-bold text-sm text-slate-700 uppercase">{item.clientName}</span>
                        <span className="text-[9px] font-black text-muted-foreground uppercase">{item.clientCity} ({item.clientProvince})</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-bold text-slate-600 uppercase">{item.serviceName}</TableCell>
                    <TableCell className="text-right pr-6">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => router.push(`/contracts?id=${item.jobId}`)}>
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredItems.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-48 text-center text-muted-foreground italic">Nessuna scadenza trovata.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        
        {/* Nuova Modale Scadenza */}
        <Dialog open={isNewDeadlineOpen} onOpenChange={(o) => { setIsNewDeadlineOpen(o); if(!o) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><CalendarRange className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Pianificazione Scadenze</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Configurazione ricorrenze e campionamenti</DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-hidden flex flex-col bg-slate-50/30">
              {wizardStep === 1 && (
                <div className="flex-1 overflow-y-auto p-10 space-y-8">
                  <div className="space-y-4">
                    <Label className="text-[11px] uppercase font-black text-slate-500 ml-1">1. Seleziona Committente</Label>
                    <div className="relative">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      <Input 
                        placeholder="Cerca cliente..." 
                        className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" 
                        value={clientSearch} 
                        onChange={e => setClientSearch(e.target.value)} 
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {accessibleClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                        <Card 
                          key={c.id} 
                          className={cn(
                            "p-6 border-2 cursor-pointer transition-all hover:shadow-md",
                            selectedClientId === c.id ? "border-primary bg-primary/5 ring-2 ring-primary/5" : "border-transparent bg-white"
                          )}
                          onClick={() => setSelectedClientId(c.id)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className={cn("p-3 rounded-2xl", selectedClientId === c.id ? "bg-primary text-white" : "bg-slate-100")}>
                                <Building2 className="h-6 w-6" />
                              </div>
                              <div>
                                <p className="font-black text-slate-800 uppercase tracking-tight">{c.name}</p>
                                <p className="text-[10px] font-bold text-muted-foreground uppercase">{c.address}, {c.city} ({c.province})</p>
                              </div>
                            </div>
                            {selectedClientId === c.id && <div className="h-6 w-6 bg-primary rounded-full flex items-center justify-center text-white"><Check className="h-4 w-4" /></div>}
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {wizardStep === 2 && (
                <div className="flex-1 flex overflow-hidden">
                  <div className="w-72 shrink-0 border-r bg-white flex flex-col">
                    <div className="p-4 border-b bg-slate-50/50">
                      <h4 className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Sorgente Dati</h4>
                    </div>
                    <ScrollArea className="flex-1">
                      <div className="p-3 space-y-1">
                        <Button 
                          variant={selectedCategory === 'all' ? 'default' : 'ghost'} 
                          className="w-full justify-start font-bold uppercase text-[10px] h-10 rounded-xl"
                          onClick={() => {setSelectedCategory('all'); setSelectedSubcategory('all');}}
                        >
                          Tutte le Categorie
                        </Button>
                        {categories.map(cat => (
                          <Button 
                            key={cat.id}
                            variant={selectedCategory === cat.name ? 'default' : 'ghost'} 
                            className="w-full justify-start font-bold uppercase text-[10px] h-10 rounded-xl"
                            onClick={() => {setSelectedCategory(cat.name); setSelectedSubcategory('all');}}
                          >
                            {cat.name}
                          </Button>
                        ))}
                        <Separator className="my-2" />
                        <p className="px-3 text-[9px] font-black text-slate-400 uppercase tracking-tighter mb-2">Campionamenti Tecnici</p>
                        <Button variant="ghost" className="w-full justify-start font-bold uppercase text-[10px] h-10 rounded-xl text-blue-600 hover:bg-blue-50" onClick={() => handleAddSampling('tampone')}>
                          <FlaskConical className="h-4 w-4 mr-2" /> Tampone
                        </Button>
                        <Button variant="ghost" className="w-full justify-start font-bold uppercase text-[10px] h-10 rounded-xl text-cyan-600 hover:bg-cyan-50" onClick={() => handleAddSampling('acqua')}>
                          <Droplets className="h-4 w-4 mr-2" /> Acqua
                        </Button>
                        <Button variant="ghost" className="w-full justify-start font-bold uppercase text-[10px] h-10 rounded-xl text-orange-600 hover:bg-orange-50" onClick={() => handleAddSampling('alimento')}>
                          <Pizza className="h-4 w-4 mr-2" /> Alimento
                        </Button>
                      </div>
                    </ScrollArea>
                  </div>
                  <div className="flex-1 flex flex-col bg-slate-50/50">
                    <div className="p-4 bg-white border-b flex flex-wrap gap-2">
                      <Button variant={selectedSubcategory === 'all' ? 'secondary' : 'outline'} size="sm" onClick={() => setSelectedSubcategory('all')} className="h-8 text-[9px] font-black uppercase rounded-full">Tutte le Sottocategorie</Button>
                      {categories.find(c=>c.name===selectedCategory)?.subcategories.map(sub => (
                        <Button key={sub} variant={selectedSubcategory === sub ? 'secondary' : 'outline'} size="sm" onClick={() => setSelectedSubcategory(sub)} className="h-8 text-[9px] font-black uppercase rounded-full">{sub}</Button>
                      ))}
                    </div>
                    <ScrollArea className="flex-1 p-6">
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {catalogServices.filter(s => (selectedCategory === 'all' || s.category === selectedCategory) && (selectedSubcategory === 'all' || s.subcategory === selectedSubcategory)).map(service => (
                          <Card key={service.id} className="p-4 border-none shadow-sm bg-white hover:ring-2 ring-primary/10 transition-all group flex items-center justify-between">
                            <div className="min-w-0">
                              <p className="font-black text-[11px] uppercase truncate text-slate-800">{service.name}</p>
                              <p className="text-[9px] font-bold text-muted-foreground uppercase">{service.category} • {service.subcategory}</p>
                            </div>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-primary opacity-0 group-hover:opacity-100 transition-all" onClick={() => handleAddService(service)}>
                              <Plus className="h-4 w-4" />
                            </Button>
                          </Card>
                        ))}
                      </div>
                    </ScrollArea>
                    <div className="p-6 bg-white border-t flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-primary text-white font-black">{plannedItems.length}</Badge>
                        <span className="text-[10px] font-black uppercase text-slate-500">Servizi pronti per la pianificazione</span>
                      </div>
                      <Button onClick={() => setStep(3)} disabled={plannedItems.length === 0} className="gap-2 px-8 rounded-xl font-black">
                        Configura Scadenze <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {wizardStep === 3 && (
                <div className="flex-1 overflow-y-auto p-10 space-y-6">
                  <div className="max-w-4xl mx-auto space-y-6">
                    <div className="bg-blue-50 p-6 rounded-3xl border border-blue-100 flex items-center gap-4">
                      <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><Zap className="h-6 w-6" /></div>
                      <div>
                        <h4 className="font-black text-sm uppercase text-blue-900">Configura Ricorrenze</h4>
                        <p className="text-xs text-blue-700 font-medium">Imposta la data di inizio, la frequenza e i dettagli dei partecipanti se necessario.</p>
                      </div>
                    </div>

                    {plannedItems.map((item) => {
                      const isFormazione = item.category?.toLowerCase().includes('formazione');
                      return (
                        <Card key={item.id} className="p-8 rounded-[2rem] border-none shadow-lg bg-white space-y-6 relative overflow-hidden group">
                          <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
                          <div className="flex items-start justify-between gap-6">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-3 mb-1">
                                <p className="text-[10px] font-black uppercase text-primary tracking-widest">{item.type === 'service' ? 'Catalogo' : 'Tecnico'}</p>
                                <Badge variant="outline" className="text-[8px] font-black uppercase bg-slate-50">{item.category}</Badge>
                              </div>
                              <h4 className="text-lg font-black uppercase text-slate-800 leading-tight">{item.name}</h4>
                            </div>
                            <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-red-50 rounded-xl" onClick={() => handleRemovePlannedItem(item.id)}>
                              <Trash2 className="h-4.5 w-4.5" />
                            </Button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-dashed">
                            <div className="space-y-2">
                              <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Data Primo Inserimento</Label>
                              <Input 
                                type="date" 
                                className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"
                                value={item.startDate}
                                onChange={e => handleUpdatePlannedItem(item.id, { startDate: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Frequenza (Mesi)</Label>
                              <Select 
                                value={item.duration.toString()} 
                                onValueChange={v => handleUpdatePlannedItem(item.id, { duration: parseInt(v) })}
                              >
                                <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {[1, 2, 3, 4, 6, 12, 24, 36, 48, 60].map(m => (
                                    <SelectItem key={m} value={m.toString()}>{m} Mesi</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">N. Ripetizioni</Label>
                              <Input 
                                type="number" 
                                min={1}
                                max={12}
                                className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-center"
                                value={item.repetitions}
                                onChange={e => handleUpdatePlannedItem(item.id, { repetitions: parseInt(e.target.value) || 1 })}
                              />
                            </div>
                          </div>

                          {isFormazione && (
                            <div className="pt-6 border-t border-dashed space-y-4">
                              <div className="flex items-center justify-between">
                                <h5 className="text-[10px] font-black uppercase text-primary flex items-center gap-2">
                                  <Users className="h-4 w-4" /> Gestione Corsisti ({item.trainees?.length || 0})
                                </h5>
                              </div>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                {item.trainees?.map((t, idx) => (
                                  <div key={t.id} className="p-3 bg-slate-50 rounded-xl flex items-center justify-between border border-slate-100">
                                    <div className="min-w-0">
                                      <p className="text-xs font-black uppercase truncate">{t.name}</p>
                                      <p className="text-[9px] text-muted-foreground font-bold truncate">{t.jobRole}</p>
                                    </div>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveTrainee(item.id, t.id!)}>
                                      <X className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                ))}
                              </div>

                              <div className="p-6 bg-slate-50/50 rounded-2xl border border-dashed space-y-4">
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Nominativo</Label><Input value={traineeForm.name} onChange={e=>setTraineeForm({...traineeForm, name:e.target.value})} className="h-9 text-xs" placeholder="Nome e Cognome" /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Luogo Nascita</Label><Input value={traineeForm.birthPlace} onChange={e=>setTraineeForm({...traineeForm, birthPlace:e.target.value})} className="h-9 text-xs" /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Data Nascita</Label><Input type="date" value={traineeForm.birthDate} onChange={e=>setTraineeForm({...traineeForm, birthDate:e.target.value})} className="h-9 text-xs" /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Mansione</Label><Input value={traineeForm.jobRole} onChange={e=>setTraineeForm({...traineeForm, jobRole:e.target.value})} className="h-9 text-xs" /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Email</Label><Input value={traineeForm.email} onChange={e=>setTraineeForm({...traineeForm, email:e.target.value})} className="h-9 text-xs" /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Telefono</Label><Input value={traineeForm.phone} onChange={e=>setTraineeForm({...traineeForm, phone:e.target.value})} className="h-9 text-xs" /></div>
                                </div>
                                <Button size="sm" variant="outline" className="w-full h-10 rounded-xl font-bold gap-2" onClick={() => handleAddTrainee(item.id)}>
                                  <UserPlus className="h-4 w-4" /> Aggiungi Corsista
                                </Button>
                              </div>
                            </div>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => wizardStep > 1 ? setStep(wizardStep - 1) : setIsNewDeadlineOpen(false)}>
                {wizardStep === 1 ? "Annulla" : "Indietro"}
              </Button>
              <div className="flex gap-3">
                {wizardStep === 3 && (
                  <Button onClick={handleFinalizeSchedule} className="font-black px-12 rounded-2xl h-14 shadow-lg shadow-primary/20 bg-primary text-white hover:bg-primary/90">
                    Conferma Pianificazione
                  </Button>
                )}
                {wizardStep < 3 && (
                  <Button 
                    onClick={() => setStep(wizardStep + 1)} 
                    disabled={(wizardStep === 1 && !selectedClientId) || (wizardStep === 2 && plannedItems.length === 0)}
                    className="font-black px-12 rounded-2xl h-14 gap-2"
                  >
                    Prosegui <ArrowRight className="h-5 w-5" />
                  </Button>
                )}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
