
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
import { useMemo, useState, useEffect, useRef } from "react";
import { format, isWithinInterval, parseISO, addMonths, startOfDay, endOfDay } from "date-fns";
import { 
  CalendarDays, 
  Search, 
  Filter, 
  X, 
  Building2, 
  ClipboardList,
  Clock,
  AlertTriangle,
  FileDown,
  Plus,
  Check,
  Briefcase,
  FlaskConical,
  Layers,
  Trash2,
  CheckCircle2,
  ChevronRight,
  Info,
  Euro,
  Users,
  UserPlus,
  Scan,
  Loader2,
  GraduationCap,
  Edit2,
  MessageSquare,
  AlertCircle,
  User,
  Calendar,
  Mail,
  Phone,
  MapPin,
  PlusCircle,
  Droplets,
  Pizza,
  Beaker,
  Thermometer,
  Tag,
  FileText,
  Copy,
  ShieldCheck
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Contract, TraineeInfo, InspectionData, Service } from "@/lib/types";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { useRouter } from "next/navigation";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import React from "react";

export default function ScadenzarioPage() {
  const { jobs, addJob, updateJob, deleteJob, isLoading: isLoadingJobs } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, categories: catalogCategories, inspectionSettings } = useServices();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  
  const [isMounted, setIsMounted] = useState(false);
  const [now, setNow] = useState<Date | null>(null);

  const [searchClient, setSearchClient] = useState("");
  const [searchService, setSearchService] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [dateTo, setDateTo] = useState(format(addMonths(new Date(), 3), 'yyyy-MM-dd'));

  const [viewingContractId, setViewingContractId] = useState<string | null>(null);

  const [isNewDeadlineOpen, setIsNewDeadlineOpen] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [deadlineSubjectId, setDeadlineSubjectId] = useState("");
  const [deadlineSubjectName, setDeadlineSubjectName] = useState("");
  const [deadlineType, setDeadlineType] = useState<"servizio" | "campionamento">("servizio");
  const [deadlineDate, setDeadlineDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [deadlinePrice, setDeadlinePrice] = useState<number>(0);
  const [repetitions, setRepetitions] = useState(2); 
  const [repeatInterval, setRepeatInterval] = useState(12);
  const [clientSearch, setClientSearch] = useState("");

  // Category Filtering for Modal
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [activeSubcategory, setActiveSubcategory] = useState<string>("all");

  const [deadlineTrainees, setDeadlineTrainees] = useState<TraineeInfo[]>([]);
  const [traineePool, setTraineePool] = useState<TraineeInfo[]>([]); 
  const [isAddTraineeOpen, setIsAddTraineeOpen] = useState(false);
  const [newTrainee, setNewTrainee] = useState<TraineeInfo>({
    name: "", birthPlace: "", birthDate: "", jobRole: "", hireDate: "", phone: "", email: ""
  });
  const [isExtractingTrainees, setIsExtractingTrainees] = useState(false);
  const traineeFileInputRef = useRef<HTMLInputElement>(null);

  const [inspectionData, setInspectionData] = useState<InspectionData>({
    tamponi: [],
    prelieviAcqua: [],
    prelieviAlimenti: [],
    checklist: []
  });

  // Import from Contract State
  const [isImportSelectorOpen, setIsImportModalOpen] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    setNow(new Date());
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  useEffect(() => {
    if (isMounted && currentUserProfile) {
      const isAuthorized = currentUserProfile.role !== 'consulente' || !!currentUserProfile.canViewSchedule;
      if (!isAuthorized) {
        router.push('/dashboard');
      }
    }
  }, [isMounted, currentUserProfile, router]);

  const allPendingItems = useMemo(() => {
    const items: any[] = [];
    const accessibleJobs = jobs.filter(job => job.status === 'active' || job.status === 'scheduled');

    accessibleJobs.forEach(job => {
      if (job.items) {
        const client = clients.find(c => c.id === job.clientId);
        job.items.forEach((item, itemIndex) => {
          items.push({
            jobId: job.id, 
            itemIndex,
            jobStatus: job.status,
            clientId: job.clientId,
            clientName: client?.name || "N/D",
            serviceName: item.name, 
            deadline: job.endDate, 
            status: item.status || 'pending',
            assignedToIds: item.assignedToIds || [],
            trainees: item.trainees || [],
            assignmentNotes: item.assignmentNotes
          });
        });
      }
    });
    return items;
  }, [jobs, clients]);

  const filteredItems = useMemo(() => {
    return allPendingItems.filter(item => {
      const matchesClient = item.clientName.toLowerCase().includes(searchClient.toLowerCase());
      const matchesService = item.serviceName.toLowerCase().includes(searchService.toLowerCase());
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;
      
      let matchesDate = true;
      try {
        const itemDate = parseISO(item.deadline);
        const start = startOfDay(parseISO(dateFrom));
        const end = endOfDay(parseISO(dateTo));
        matchesDate = isWithinInterval(itemDate, { start: startOfDay(start), end: endOfDay(end) });
      } catch (e) { matchesDate = true; }

      return matchesClient && matchesService && matchesStatus && matchesDate;
    }).sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [allPendingItems, searchClient, searchService, statusFilter, dateFrom, dateTo]);

  // Modal Service Filtering Logic
  const filteredCatalogServices = useMemo(() => {
    return catalogServices.filter(s => {
      const matchesType = (deadlineType === 'servizio' ? s.type !== 'visita ispettiva' : s.type === 'visita ispettiva');
      const matchesCategory = activeCategory === 'all' || s.category === activeCategory;
      const matchesSubcategory = activeSubcategory === 'all' || s.subcategory === activeSubcategory;
      return matchesType && matchesCategory && matchesSubcategory;
    });
  }, [catalogServices, deadlineType, activeCategory, activeSubcategory]);

  const subcategoriesForActiveCategory = useMemo(() => {
    if (activeCategory === 'all') return [];
    return catalogCategories.find(c => c.name === activeCategory)?.subcategories || [];
  }, [activeCategory, catalogCategories]);

  // Contracts for Selected Client
  const contractsOfSelectedClient = useMemo(() => {
    if (!selectedClientId) return [];
    return jobs.filter(j => j.clientId === selectedClientId && (j.status === 'active' || j.status === 'terminated'));
  }, [selectedClientId, jobs]);

  // Occurrences preview logic
  const generatedOccurrences = useMemo(() => {
    if (!deadlineDate || repetitions <= 0) return [];
    const list = [];
    try {
      const baseDate = parseISO(deadlineDate);
      for (let i = 0; i < repetitions; i++) {
        const date = addMonths(baseDate, i * (repeatInterval || 1));
        list.push({
          date: format(date, 'yyyy-MM-dd'),
          price: deadlinePrice || 0
        });
      }
    } catch (e) { return []; }
    return list;
  }, [deadlineDate, repetitions, repeatInterval, deadlinePrice]);

  const handleExtractTrainees = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsExtractingTrainees(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const { trainees } = await extractTraineeData({ imageDataUri: base64 });
        const newTrainees = trainees.map(t => ({ 
          ...t, 
          id: `TRN-AI-${Math.random().toString(36).substr(2, 9)}`, 
          jobRole: "" 
        }));
        setDeadlineTrainees([...deadlineTrainees, ...newTrainees]);
        setTraineePool(prev => {
          const next = [...prev];
          newTrainees.forEach(nt => {
            if (!next.some(t => t.name.toLowerCase() === nt.name.toLowerCase())) next.push(nt);
          });
          return next;
        });
        toast({ title: "AI Scan Completato", description: `Estratti ${trainees.length} partecipanti.` });
      } catch (err) {
        toast({ title: "Errore Scansione", description: "Impossibile analizzare l'immagine.", variant: "destructive" });
      } finally {
        setIsExtractingTrainees(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveManualDeadline = () => {
    if (!selectedClientId || !deadlineSubjectName || !currentUserProfile) return;
    const baseDate = parseISO(deadlineDate);
    for (let i = 0; i < repetitions; i++) {
      const currentDeadlineDate = format(addMonths(baseDate, i * repeatInterval), 'yyyy-MM-dd');
      const newJob: Contract = {
        id: `SCD-${Date.now()}-${i}`,
        clientId: selectedClientId,
        title: `Scadenza: ${deadlineSubjectName}`,
        status: 'scheduled',
        type: deadlineType === 'servizio' ? 'Servizio Programmato' : 'Campionamento Tecnico',
        startDate: format(new Date(), 'yyyy-MM-dd'),
        endDate: currentDeadlineDate,
        value: deadlinePrice,
        items: [{ 
          serviceId: deadlineSubjectId || 'manual', 
          name: deadlineSubjectName, 
          qty: deadlineTrainees.length > 0 ? deadlineTrainees.length : 1, 
          price: deadlinePrice, 
          taxRate: 22, 
          status: 'pending', 
          trainees: deadlineTrainees 
        }],
        clauses: [],
        createdBy: currentUserProfile.id,
        inspectionData: deadlineType === 'campionamento' ? inspectionData : undefined
      };
      addJob(newJob);
    }
    setIsNewDeadlineOpen(false);
    resetDeadlineForm();
    toast({ title: "Scadenze Programmate", description: `Inserite ${repetitions} ricorrenze nello scadenzario.` });
  };

  const resetDeadlineForm = () => {
    setSelectedClientId(""); setDeadlineSubjectId(""); setDeadlineSubjectName(""); setDeadlineType("servizio");
    setDeadlineDate(format(new Date(), 'yyyy-MM-dd')); setDeadlinePrice(0); setRepetitions(2); setRepeatInterval(12);
    setDeadlineTrainees([]); setTraineePool([]); setClientSearch("");
    setActiveCategory("all"); setActiveSubcategory("all");
    setInspectionData({ tamponi: [], prelieviAcqua: [], prelieviAlimenti: [], checklist: [] });
  };

  const handleImportFromContract = (contractId: string, itemIdx: number) => {
    const contract = jobs.find(j => j.id === contractId);
    const item = contract?.items?.[itemIdx];
    if (!item) return;

    const catalogService = catalogServices.find(s => s.id === item.serviceId);
    
    setDeadlineSubjectId(item.serviceId);
    setDeadlineSubjectName(item.name);
    setDeadlinePrice(item.price);
    setDeadlineType(catalogService?.type === 'visita ispettiva' ? 'campionamento' : 'servizio');
    
    // Auto-populate repeat interval based on service duration
    if (catalogService?.duration && catalogService.duration !== 'none') {
      const durationInt = parseInt(catalogService.duration);
      if (!isNaN(durationInt)) {
        setRepeatInterval(durationInt);
      }
    }

    if (item.trainees) {
      setDeadlineTrainees(item.trainees);
    }

    if (contract?.inspectionData) {
      setInspectionData(contract.inspectionData);
    }

    if (catalogService?.category) {
      setActiveCategory(catalogService.category);
      if (catalogService.subcategory) {
        setActiveSubcategory(catalogService.subcategory);
      }
    }

    setIsImportModalOpen(false);
    toast({ title: "Dati Importati", description: `Configurazione caricata dal contratto ${contractId}.` });
  };

  const formatDateSafe = (dateStr?: string) => {
    if (!dateStr || dateStr.trim() === '') return '—';
    try { return format(parseISO(dateStr), 'dd/MM/yyyy'); } catch (e) { return '—'; }
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Scadenzario Centrale</h1>
            <p className="text-muted-foreground font-medium">Monitoraggio delle scadenze operative per i clienti assegnati.</p>
          </div>
          <Button className="rounded-xl shadow-lg h-11 px-6 gap-2" onClick={() => { resetDeadlineForm(); setIsNewDeadlineOpen(true); }}>
            <PlusCircle className="h-5 w-5" /> Nuova Scadenza
          </Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground">Cliente</Label><Input placeholder="Ragione sociale..." value={searchClient} onChange={e=>setSearchClient(e.target.value)} className="h-9 text-xs" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground">Servizio</Label><Input placeholder="Cerca prestazione..." value={searchService} onChange={e=>setSearchService(e.target.value)} className="h-9 text-xs" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground">Periodo Dal</Label><Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-9 text-xs" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground">Periodo Al</Label><Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-9 text-xs" /></div>
          </div>
        </Card>

        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50 h-12">
                  <TableHead className="font-black uppercase text-[10px] pl-6">Scadenza</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Cliente</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Servizio / Prestazione</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Stato</TableHead>
                  <TableHead className="text-right font-black uppercase text-[10px] pr-6">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingJobs ? (
                  <TableRow><TableCell colSpan={5} className="h-32 text-center text-muted-foreground">Caricamento dati...</TableCell></TableRow>
                ) : filteredItems.map((item, idx) => (
                  <TableRow key={idx} className="hover:bg-slate-50/50 transition-colors group">
                    <TableCell className="pl-6">
                      <div className="flex flex-col">
                        <span className="font-black text-sm text-slate-800">{format(parseISO(item.deadline), 'dd/MM/yyyy')}</span>
                        <span className="text-[9px] text-muted-foreground uppercase font-bold">Rif. {item.jobId}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-bold text-sm text-slate-700">{item.clientName}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-primary/10 rounded-lg text-primary">
                          {item.serviceName.toLowerCase().includes('formazione') ? <GraduationCap className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                        </div>
                        <span className="font-medium text-xs text-slate-600">{item.serviceName}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn(
                        "uppercase text-[9px] font-black px-2 py-0.5",
                        item.status === 'completed' ? "bg-green-50 text-green-700 border-green-200" :
                        item.status === 'in_progress' ? "bg-blue-50 text-blue-700 border-blue-200" :
                        "bg-slate-100 text-slate-500 border-slate-200"
                      )}>
                        {item.status === 'pending' ? 'In Attesa' : item.status.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-primary opacity-0 group-hover:opacity-100" onClick={()=>setViewingContractId(item.jobId)}>
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {!isLoadingJobs && filteredItems.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-48 text-center text-muted-foreground italic">
                      Nessuna scadenza trovata nel periodo selezionato.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Modal Nuova Scadenza */}
        <Dialog open={isNewDeadlineOpen} onOpenChange={(open) => { setIsNewDeadlineOpen(open); if(!open) resetDeadlineForm(); }}>
          <DialogContent className="sm:max-w-[950px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 relative">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20">
                    <CalendarDays className="h-8 w-8" />
                  </div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">Programmazione Scadenza</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">
                      Inserimento ricorrenza tecnica nello scadenzario centrale
                    </DialogDescription>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  {[1,2,3,4,5].map(s => (
                    <div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= 1 ? "bg-primary shadow-sm" : "bg-slate-200")} />
                  ))}
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto p-10 bg-slate-50/30 space-y-10">
              {/* Sezione 1: Cliente */}
              <div className="space-y-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-full bg-primary text-white flex items-center justify-center text-[10px] font-black">1</div>
                    <Label className="text-[11px] uppercase font-black text-slate-500 tracking-wider">Identificazione Committente</Label>
                  </div>
                </div>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input 
                    placeholder="Cerca per Ragione Sociale o P.IVA..." 
                    className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold"
                    value={clientSearch}
                    onChange={e => setClientSearch(e.target.value)}
                  />
                </div>
                <ScrollArea className="h-64 rounded-[2rem] border-none bg-transparent">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {clients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase()) || c.vatNumber.includes(clientSearch)).map(c => (
                      <div 
                        key={c.id} 
                        className={cn(
                          "p-6 rounded-3xl border-2 transition-all flex items-center justify-between bg-white group hover:ring-4 ring-primary/5 cursor-pointer",
                          selectedClientId === c.id ? "border-primary shadow-xl scale-[1.02]" : "border-transparent shadow-sm"
                        )}
                        onClick={() => setSelectedClientId(c.id)}
                      >
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "p-3 rounded-2xl shadow-sm transition-colors",
                            selectedClientId === c.id ? "bg-primary text-white" : "bg-slate-50 text-slate-400 group-hover:bg-slate-100"
                          )}>
                            <Building2 className="h-6 w-6" />
                          </div>
                          <div className="space-y-0.5">
                            <p className="font-black text-slate-800 leading-tight">{c.name}</p>
                            <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">{c.city} • {c.address}</p>
                          </div>
                        </div>
                        {selectedClientId === c.id && (
                          <div className="bg-primary text-white p-1 rounded-full"><Check className="h-4 w-4" /></div>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>

              {/* Sezione 2: Dati Servizio */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-6 w-6 rounded-full bg-primary text-white flex items-center justify-center text-[10px] font-black">2</div>
                  <Label className="text-[11px] uppercase font-black text-slate-500 tracking-wider">Configurazione Prestazione</Label>
                </div>

                {selectedClientId && contractsOfSelectedClient.length > 0 && (
                  <div className="animate-in fade-in slide-in-from-top-2 mb-4">
                    <Alert className="bg-primary/5 border-primary/20 rounded-2xl py-4 flex items-center gap-4">
                      <Briefcase className="h-5 w-5 text-primary shrink-0" />
                      <AlertDescription className="text-xs font-bold text-slate-700 flex items-center justify-between w-full">
                        <span>Sono presenti {contractsOfSelectedClient.length} contratti attivi per questo cliente.</span>
                        <Button 
                          variant="link" 
                          className="h-auto p-0 text-primary font-black uppercase text-[10px] gap-1 hover:no-underline hover:opacity-70"
                          onClick={() => setIsImportModalOpen(true)}
                        >
                          Sfoglia prestazioni a contratto <ChevronRight className="h-3 w-3" />
                        </Button>
                      </AlertDescription>
                    </Alert>
                  </div>
                )}

                <Card className="border-none shadow-sm bg-white p-8 rounded-3xl">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-black ml-1">Tipologia Attività</Label>
                      <Select value={deadlineType} onValueChange={(v:any)=>{setDeadlineType(v); setActiveCategory("all"); setActiveSubcategory("all"); setDeadlineSubjectId("");}}>
                        <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="servizio">Prestazione Standard</SelectItem>
                          <SelectItem value="campionamento">Ispezione / Campionamento</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-black ml-1">Categoria</Label>
                      <Select value={activeCategory} onValueChange={(v)=>{setActiveCategory(v); setActiveSubcategory("all"); setDeadlineSubjectId("");}}>
                        <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner">
                          <SelectValue placeholder="Tutte le aree" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Tutte le categorie</SelectItem>
                          {catalogCategories.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-black ml-1">Sottocategoria</Label>
                      <Select 
                        value={activeSubcategory} 
                        onValueChange={(v)=>{setActiveSubcategory(v); setDeadlineSubjectId("");}}
                        disabled={activeCategory === 'all'}
                      >
                        <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner">
                          <SelectValue placeholder="Scegli..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Tutte le sottocategorie</SelectItem>
                          {subcategoriesForActiveCategory.map((sub, i) => <SelectItem key={i} value={sub}>{sub}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-black ml-1">Servizio Finale</Label>
                      <Select value={deadlineSubjectId} onValueChange={(v)=>{
                        const s = catalogServices.find(x=>x.id===v);
                        setDeadlineSubjectId(v); 
                        setDeadlineSubjectName(s?.name || ""); 
                        setDeadlinePrice(s?.price || 0);
                        // Auto-populate repeat interval from catalog duration
                        if (s?.duration && s.duration !== 'none') {
                          const durationInt = parseInt(s.duration);
                          if (!isNaN(durationInt)) setRepeatInterval(durationInt);
                        }
                      }}>
                        <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner">
                          <SelectValue placeholder="Seleziona..." />
                        </SelectTrigger>
                        <SelectContent>
                          {filteredCatalogServices.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </Card>
              </div>

              {/* SEZIONE DINAMICA: CONFIGURAZIONE VERBALI */}
              {deadlineType === 'campionamento' && (
                <div className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-500 bg-white p-8 rounded-[2rem] border-2 border-primary/10 shadow-xl">
                  <div className="flex items-center justify-between border-b pb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 text-primary rounded-xl">
                        <FlaskConical className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="text-lg font-black tracking-tight text-slate-800">Configurazione Tecnica Campionamenti</h3>
                        <p className="text-[10px] text-muted-foreground font-bold uppercase">Specifica le matrici e i parametri per l'ispezione</p>
                      </div>
                    </div>
                  </div>

                  {/* Matrice Tamponi */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label className="text-[10px] font-black uppercase text-primary flex items-center gap-2">
                        <FlaskConical className="h-3.5 w-3.5" /> Tamponi Superficie
                      </Label>
                      <Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[9px] uppercase border-primary/20" onClick={() => {
                        setInspectionData({ ...inspectionData, tamponi: [...inspectionData.tamponi, { id: `T-${Date.now()}`, analysisId: "", analysisName: "", time: "09:00", description: "", pointDescription: "" }] });
                      }}><Plus className="h-3 w-3 mr-1" /> Add</Button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {inspectionData.tamponi.map((t, i) => (
                        <div key={t.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 grid grid-cols-2 gap-3 relative group">
                          <div className="space-y-1">
                            <Label className="text-[8px] font-black uppercase text-slate-400">Analisi</Label>
                            <Select value={t.analysisId} onValueChange={(v) => {
                              const name = inspectionSettings.tamponi.find(x => x.id === v)?.name || "";
                              const nl = [...inspectionData.tamponi]; nl[i] = { ...nl[i], analysisId: v, analysisName: name };
                              setInspectionData({ ...inspectionData, tamponi: nl });
                            }}>
                              <SelectTrigger className="h-8 text-[10px] bg-white border-none shadow-sm"><SelectValue placeholder="..." /></SelectTrigger>
                              <SelectContent>{inspectionSettings.tamponi.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[8px] font-black uppercase text-slate-400">Punto Prelievo</Label>
                            <Input value={t.pointDescription} onChange={(e) => {
                              const nl = [...inspectionData.tamponi]; nl[i].pointDescription = e.target.value;
                              setInspectionData({ ...inspectionData, tamponi: nl });
                            }} className="h-8 text-[10px] bg-white border-none shadow-sm" placeholder="es. Tagliere" />
                          </div>
                          <Button variant="ghost" size="icon" className="absolute -top-2 -right-2 h-6 w-6 bg-white border shadow-sm text-destructive opacity-0 group-hover:opacity-100 transition-opacity rounded-full" onClick={() => setInspectionData({ ...inspectionData, tamponi: inspectionData.tamponi.filter((_, idx) => idx !== i) })}>
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Matrice Acqua */}
                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <Label className="text-[10px] font-black uppercase text-blue-600 flex items-center gap-2">
                        <Droplets className="h-3.5 w-3.5" /> Acqua Consumo
                      </Label>
                      <Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[9px] uppercase border-blue-200 text-blue-600" onClick={() => {
                        setInspectionData({ ...inspectionData, prelieviAcqua: [...inspectionData.prelieviAcqua, { id: `W-${Date.now()}`, analysisId: "", analysisName: "", time: "09:00", temperature: "15", description: "", pointDescription: "" }] });
                      }}><Plus className="h-3 w-3 mr-1" /> Add</Button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {inspectionData.prelieviAcqua.map((w, i) => (
                        <div key={w.id} className="p-4 bg-blue-50/30 rounded-2xl border border-blue-100 grid grid-cols-2 gap-3 relative group">
                          <div className="space-y-1">
                            <Label className="text-[8px] font-black uppercase text-slate-400">Analisi</Label>
                            <Select value={w.analysisId} onValueChange={(v) => {
                              const name = inspectionSettings.acqua.find(x => x.id === v)?.name || "";
                              const nl = [...inspectionData.prelieviAcqua]; nl[i] = { ...nl[i], analysisId: v, analysisName: name };
                              setInspectionData({ ...inspectionData, prelieviAcqua: nl });
                            }}>
                              <SelectTrigger className="h-8 text-[10px] bg-white border-none shadow-sm"><SelectValue placeholder="..." /></SelectTrigger>
                              <SelectContent>{inspectionSettings.acqua.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[8px] font-black uppercase text-slate-400">Punto / Comune</Label>
                            <Input value={w.pointDescription} onChange={(e) => {
                              const nl = [...inspectionData.prelieviAcqua]; nl[i].pointDescription = e.target.value;
                              setInspectionData({ ...inspectionData, prelieviAcqua: nl });
                            }} className="h-8 text-[10px] bg-white border-none shadow-sm" placeholder="es. Rubinetto" />
                          </div>
                          <Button variant="ghost" size="icon" className="absolute -top-2 -right-2 h-6 w-6 bg-white border shadow-sm text-destructive opacity-0 group-hover:opacity-100 transition-opacity rounded-full" onClick={() => setInspectionData({ ...inspectionData, prelieviAcqua: inspectionData.prelieviAcqua.filter((_, idx) => idx !== i) })}>
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Matrice Alimenti */}
                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <Label className="text-[10px] font-black uppercase text-orange-600 flex items-center gap-2">
                        <Pizza className="h-3.5 w-3.5" /> Matrice Alimentare
                      </Label>
                      <Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[9px] uppercase border-orange-200 text-orange-600" onClick={() => {
                        setInspectionData({ ...inspectionData, prelieviAlimenti: [...inspectionData.prelieviAlimenti, { id: `A-${Date.now()}`, analysisId: "", analysisName: "", time: "09:00", description: "", pointDescription: "" }] });
                      }}><Plus className="h-3 w-3 mr-1" /> Add</Button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {inspectionData.prelieviAlimenti.map((a, i) => (
                        <div key={a.id} className="p-4 bg-orange-50/30 rounded-2xl border border-orange-100 grid grid-cols-2 gap-3 relative group">
                          <div className="space-y-1">
                            <Label className="text-[8px] font-black uppercase text-slate-400">Analisi</Label>
                            <Select value={a.analysisId} onValueChange={(v) => {
                              const name = inspectionSettings.alimenti.find(x => x.id === v)?.name || "";
                              const nl = [...inspectionData.prelieviAlimenti]; nl[i] = { ...nl[i], analysisId: v, analysisName: name };
                              setInspectionData({ ...inspectionData, prelieviAlimenti: nl });
                            }}>
                              <SelectTrigger className="h-8 text-[10px] bg-white border-none shadow-sm"><SelectValue placeholder="..." /></SelectTrigger>
                              <SelectContent>{inspectionSettings.alimenti.map(opt => <SelectItem key={opt.id} value={opt.id}>{opt.name}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[8px] font-black uppercase text-slate-400">Descrizione Alimento</Label>
                            <Input value={a.pointDescription} onChange={(e) => {
                              const nl = [...inspectionData.prelieviAlimenti]; nl[i].pointDescription = e.target.value;
                              setInspectionData({ ...inspectionData, prelieviAlimenti: nl });
                            }} className="h-8 text-[10px] bg-white border-none shadow-sm" placeholder="es. Mozzarella" />
                          </div>
                          <Button variant="ghost" size="icon" className="absolute -top-2 -right-2 h-6 w-6 bg-white border shadow-sm text-destructive opacity-0 group-hover:opacity-100 transition-opacity rounded-full" onClick={() => setInspectionData({ ...inspectionData, prelieviAlimenti: inspectionData.prelieviAlimenti.filter((_, idx) => idx !== i) })}>
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Sezione 3: Pianificazione Temporale */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-6 w-6 rounded-full bg-primary text-white flex items-center justify-center text-[10px] font-black">3</div>
                  <Label className="text-[11px] uppercase font-black text-slate-500 tracking-wider">Pianificazione Temporale e Costi</Label>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-black ml-1">Prima Scadenza</Label>
                    <Input type="date" value={deadlineDate} onChange={e=>setDeadlineDate(e.target.value)} className="h-11 rounded-xl bg-white border-none shadow-sm" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-black ml-1">Prezzo (€)</Label>
                    <Input type="number" value={deadlinePrice} onChange={e=>setDeadlinePrice(parseFloat(e.target.value))} className="h-11 rounded-xl bg-white border-none shadow-sm font-bold" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-black ml-1">Ricorrenze (N.)</Label>
                    <Input type="number" value={repetitions} onChange={e=>setRepetitions(parseInt(e.target.value))} className="h-11 rounded-xl bg-white border-none shadow-sm" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-black ml-1">Intervallo (Mesi)</Label>
                    <Input type="number" value={repeatInterval} onChange={e=>setRepeatInterval(parseInt(e.target.value))} className="h-11 rounded-xl bg-white border-none shadow-sm" />
                  </div>
                </div>

                {/* Prospetto Scadenze */}
                {generatedOccurrences.length > 0 && (
                  <div className="mt-8 space-y-4 animate-in fade-in duration-500">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-slate-400" />
                      <Label className="text-[10px] uppercase font-black text-slate-400 tracking-widest">Prospetto Scadenze e Costi nel Tempo</Label>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                      {generatedOccurrences.map((occ, i) => (
                        <div key={i} className="bg-white border rounded-2xl p-4 shadow-sm flex flex-col gap-2 relative overflow-hidden group hover:ring-2 ring-primary/10 transition-all">
                          <div className="absolute top-0 left-0 w-1 h-full bg-primary/20 group-hover:bg-primary transition-colors" />
                          <div className="flex justify-between items-center">
                            <Badge variant="secondary" className="text-[8px] font-black h-4 px-1.5 bg-slate-100 text-slate-500 border-none">SCADENZA #{i+1}</Badge>
                            <span className="text-[10px] font-black text-primary">€{occ.price.toLocaleString('it-IT')}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            <span className="text-xs font-bold text-slate-700">{formatDateSafe(occ.date)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="bg-primary/5 p-4 rounded-2xl flex justify-between items-center border border-primary/10">
                      <div className="flex items-center gap-2">
                        <Euro className="h-4 w-4 text-primary" />
                        <span className="text-[10px] font-black uppercase text-primary">Impegno Economico Totale Programmato</span>
                      </div>
                      <span className="text-lg font-black text-primary">€{(deadlinePrice * repetitions).toLocaleString('it-IT')}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Sezione 4: Corsisti */}
              {deadlineSubjectId && catalogServices.find(s=>s.id===deadlineSubjectId)?.type === 'formazione' && (
                <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-primary text-white flex items-center justify-center text-[10px] font-black">4</div>
                      <Label className="text-[11px] uppercase font-black text-primary tracking-wider flex items-center gap-2">
                        <GraduationCap className="h-4 w-4" /> Gestione Corsisti
                      </Label>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="h-8 rounded-lg font-black text-[9px] uppercase border-primary/20 text-primary hover:bg-primary/5 gap-1.5" onClick={() => traineeFileInputRef.current?.click()} disabled={isExtractingTrainees}>
                        {isExtractingTrainees ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />} Scanner AI
                      </Button>
                      <Button size="sm" className="h-8 rounded-lg font-black text-[9px] uppercase gap-1.5" onClick={() => setIsAddTraineeOpen(true)}>
                        <Plus className="h-3 w-3" /> Aggiungi
                      </Button>
                      <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*" onChange={handleExtractTrainees} />
                    </div>
                  </div>
                  
                  <Card className="border-none shadow-md bg-white overflow-hidden">
                    <CardContent className="p-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {deadlineTrainees.map((t, idx) => (
                          <div key={idx} className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between group">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-white rounded-lg shadow-sm text-primary">
                                <Users className="h-4 w-4" />
                              </div>
                              <div className="flex flex-col">
                                <span className="text-xs font-black text-slate-700 uppercase tracking-tight">{t.name}</span>
                                <span className="text-[9px] text-muted-foreground font-bold uppercase">{t.jobRole || 'Corsista'}</span>
                              </div>
                            </div>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={()=>setDeadlineTrainees(deadlineTrainees.filter((_, i)=>i!==idx))}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                        {deadlineTrainees.length === 0 && (
                          <div className="col-span-full py-8 flex flex-col items-center justify-center text-muted-foreground italic bg-slate-50/50 border border-dashed rounded-xl">
                            <GraduationCap className="h-8 w-8 mb-2 opacity-10" />
                            <p className="text-[10px] font-bold uppercase tracking-widest opacity-40">Nessun partecipante registrato.</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-10" onClick={()=>setIsNewDeadlineOpen(false)}>Annulla</Button>
              <Button 
                onClick={handleSaveManualDeadline} 
                className="bg-primary hover:bg-primary/90 text-white font-black px-12 rounded-2xl shadow-xl shadow-primary/20 h-14" 
                disabled={!selectedClientId || !deadlineSubjectId}
              >
                Conferma Pianificazione <ChevronRight className="h-5 w-5 ml-2" />
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Importa da Contratto (Sub-dialog) */}
        <Dialog open={isImportSelectorOpen} onOpenChange={setIsImportModalOpen}>
          <DialogContent className="sm:max-w-[700px] h-[70vh] flex flex-col p-0 overflow-hidden rounded-[2rem] border-none shadow-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary text-white rounded-xl shadow-sm">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-black">Importa Dati da Contratto</DialogTitle>
                  <DialogDescription className="text-[10px] font-bold uppercase text-muted-foreground">Seleziona una prestazione già contrattualizzata</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden">
              <ScrollArea className="h-full p-6">
                <div className="space-y-6">
                  {contractsOfSelectedClient.map(contract => (
                    <div key={contract.id} className="space-y-3">
                      <div className="flex items-center gap-2 border-b pb-1">
                        <Badge variant="outline" className="font-mono text-[9px] uppercase bg-slate-50">{contract.id}</Badge>
                        <span className="text-[10px] font-black text-muted-foreground uppercase">{contract.startDate}</span>
                      </div>
                      <div className="grid gap-2">
                        {contract.items?.map((item, idx) => (
                          <div 
                            key={`${contract.id}-${idx}`} 
                            className="p-4 bg-white border rounded-2xl flex items-center justify-between hover:ring-2 ring-primary/20 cursor-pointer transition-all shadow-sm"
                            onClick={() => handleImportFromContract(contract.id, idx)}
                          >
                            <div className="flex items-center gap-4">
                              <div className="p-2 bg-slate-50 rounded-xl text-primary border shadow-sm">
                                {catalogServices.find(s=>s.id===item.serviceId)?.type === 'formazione' ? <GraduationCap className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
                              </div>
                              <div className="flex flex-col">
                                <span className="font-bold text-sm text-slate-700">{item.name}</span>
                                <span className="text-[9px] font-black text-primary uppercase">€{item.price.toLocaleString('it-IT')}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {item.trainees && item.trainees.length > 0 && (
                                <Badge variant="secondary" className="text-[8px] font-black h-4 px-1.5">{item.trainees.length} CORSISTI</Badge>
                              )}
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-primary">
                                <Plus className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  {contractsOfSelectedClient.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-16 text-muted-foreground italic">
                      <Info className="h-10 w-10 opacity-10 mb-2" />
                      <p className="text-sm">Nessun contratto attivo trovato per questo cliente.</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-4 border-t bg-slate-50/50">
              <Button variant="ghost" className="rounded-xl font-bold" onClick={() => setIsImportModalOpen(false)}>Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Aggiungi Partecipante Corso */}
        <Dialog open={isAddTraineeOpen} onOpenChange={setIsAddTraineeOpen}>
          <DialogContent className="sm:max-w-[550px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-primary text-white rounded-xl shadow-sm">
                  <UserPlus className="h-6 w-6" />
                </div>
                <DialogTitle className="text-xl font-black">Nuova Anagrafica Partecipante</DialogTitle>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Nominativo Completo</Label>
                <Input value={newTrainee.name} onChange={e => setNewTrainee({...newTrainee, name: e.target.value})} placeholder="Nome e Cognome" className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Luogo di Nascita</Label>
                  <Input value={newTrainee.birthPlace} onChange={e => setNewTrainee({...newTrainee, birthPlace: e.target.value})} placeholder="Comune" className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Data di Nascita</Label>
                  <Input type="date" value={newTrainee.birthDate} onChange={e => setNewTrainee({...newTrainee, birthDate: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Ruolo Aziendale</Label>
                <Input value={newTrainee.jobRole} onChange={e => setNewTrainee({...newTrainee, jobRole: e.target.value})} placeholder="es. Operaio, Impiegato, RSPP..." className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Email</Label>
                  <Input type="email" value={newTrainee.email} onChange={e => setNewTrainee({...newTrainee, email: e.target.value})} placeholder="nome@mail.it" className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Recapito Telefonico</Label>
                  <Input value={newTrainee.phone} onChange={e => setNewTrainee({...newTrainee, phone: e.target.value})} placeholder="Cellulare" className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
                </div>
              </div>
            </div>
            <DialogFooter className="p-6 border-t bg-slate-50/50">
              <Button variant="ghost" onClick={() => setIsAddTraineeOpen(false)} className="font-bold">Annulla</Button>
              <Button 
                onClick={() => { 
                  if(newTrainee.name) { 
                    const traineeWithId = {...newTrainee, id: `TRN-${Date.now()}`};
                    setDeadlineTrainees([...deadlineTrainees, traineeWithId]); 
                    setNewTrainee({name:"", birthPlace:"", birthDate:"", jobRole:"", hireDate:"", phone:"", email:""}); 
                    setIsAddTraineeOpen(false); 
                  } 
                }} 
                className="font-black px-10 rounded-xl h-12 shadow-lg"
              >
                Salva Corsista
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Scadenza */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[900px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 text-primary rounded-2xl">
                  <Info className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black">Dettaglio Attività Programmata</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Informazioni complete sulla scadenza</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 bg-slate-100/30">
              {(() => {
                const contract = jobs.find(j => j.id === viewingContractId);
                const client = clients.find(c => c.id === contract?.clientId);
                return (
                  <div className="space-y-10">
                    <Card className="border-none shadow-sm bg-white overflow-hidden">
                      <div className="p-8 flex flex-col md:flex-row md:items-center justify-between gap-8">
                        <div className="space-y-2">
                          <Label className="text-[10px] uppercase font-black text-primary tracking-widest">Committente</Label>
                          <p className="text-2xl font-black text-slate-800 tracking-tight">{client?.name}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
                            <MapPin className="h-3.5 w-3.5" /> {client?.address}, {client?.city}
                          </div>
                        </div>
                        <div className="text-right p-4 bg-slate-50 rounded-2xl border">
                          <Label className="text-[10px] uppercase font-black text-muted-foreground">Protocollo Sistema</Label>
                          <p className="font-mono text-sm font-black text-slate-700 uppercase mt-1">{contract?.id}</p>
                        </div>
                      </div>
                    </Card>

                    <div className="space-y-6">
                      <h3 className="font-black text-xs uppercase text-slate-400 tracking-widest px-2">Dettaglio Prestazioni Incluse</h3>
                      {contract?.items?.map((item, idx) => {
                        const isTraining = catalogServices.find(s => s.id === item.serviceId)?.type === 'formazione';
                        return (
                          <Card key={idx} className="border-none shadow-md bg-white overflow-hidden">
                            <div className="p-8 space-y-8">
                              <div className="flex justify-between items-start">
                                <div className="flex items-center gap-4">
                                  <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                                    {isTraining ? <GraduationCap className="h-6 w-6" /> : <Briefcase className="h-6 w-6" />}
                                  </div>
                                  <div>
                                    <h4 className="text-xl font-black text-slate-800 leading-tight uppercase tracking-tighter">{item.name}</h4>
                                    <Badge variant="outline" className="mt-2 uppercase text-[9px] font-black border-primary/20 text-primary bg-primary/5">
                                      Stato: {item.status || 'pendente'}
                                    </Badge>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <p className="text-[10px] font-black uppercase text-slate-400 mb-1">Scadenza Attesa</p>
                                  <p className="text-lg font-black text-slate-700">{formatDateSafe(contract.endDate)}</p>
                                </div>
                              </div>

                              {contract.inspectionData && (
                                <div className="space-y-4 pt-6 border-t">
                                  <Label className="text-[10px] uppercase font-black text-primary flex items-center gap-2">
                                    <FlaskConical className="h-3.5 w-3.5" /> Parametri Tecnici Pre-configurati
                                  </Label>
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {contract.inspectionData.tamponi.length > 0 && (
                                      <div className="p-4 bg-slate-50 rounded-xl border">
                                        <p className="text-[9px] font-black uppercase text-slate-400 mb-2">Tamponi ({contract.inspectionData.tamponi.length})</p>
                                        <ul className="text-[10px] space-y-1 font-bold">
                                          {contract.inspectionData.tamponi.map((t, i) => <li key={i}>• {t.analysisName} ({t.pointDescription})</li>)}
                                        </ul>
                                      </div>
                                    )}
                                    {contract.inspectionData.prelieviAcqua.length > 0 && (
                                      <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-100">
                                        <p className="text-[9px] font-black uppercase text-blue-600 mb-2">Acque ({contract.inspectionData.prelieviAcqua.length})</p>
                                        <ul className="text-[10px] space-y-1 font-bold">
                                          {contract.inspectionData.prelieviAcqua.map((w, i) => <li key={i}>• {w.analysisName} ({w.pointDescription})</li>)}
                                        </ul>
                                      </div>
                                    )}
                                    {contract.inspectionData.prelieviAlimenti.length > 0 && (
                                      <div className="p-4 bg-orange-50/50 rounded-xl border border-orange-100">
                                        <p className="text-[9px] font-black uppercase text-orange-600 mb-2">Alimenti ({contract.inspectionData.prelieviAlimenti.length})</p>
                                        <ul className="text-[10px] space-y-1 font-bold">
                                          {contract.inspectionData.prelieviAlimenti.map((a, i) => <li key={i}>• {a.analysisName} ({a.pointDescription})</li>)}
                                        </ul>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}

                              {isTraining && item.trainees && item.trainees.length > 0 && (
                                <div className="space-y-4 pt-6 border-t">
                                  <Label className="text-[10px] uppercase font-black text-primary flex items-center gap-2">
                                    <Users className="h-3.5 w-3.5" /> Partecipanti Registrati ({item.trainees.length})
                                  </Label>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {item.trainees.map((t, tIdx) => (
                                      <div key={tIdx} className="p-4 bg-slate-50/50 rounded-2xl border border-slate-100 flex flex-col gap-3 group hover:bg-white hover:ring-2 ring-primary/5 transition-all">
                                        <div className="flex items-center justify-between">
                                          <span className="font-black text-sm text-slate-700 uppercase tracking-tight">{t.name}</span>
                                          {t.jobRole && <Badge variant="secondary" className="text-[8px] font-bold uppercase">{t.jobRole}</Badge>}
                                        </div>
                                        <div className="grid grid-cols-2 gap-3 text-[10px] text-muted-foreground border-t pt-3 font-medium">
                                          <div className="flex items-center gap-1.5"><Calendar className="h-3 w-3 text-primary" /> {formatDateSafe(t.birthDate)}</div>
                                          <div className="flex items-center gap-1.5"><MapPin className="h-3 w-3 text-primary" /> {t.birthPlace || '—'}</div>
                                          {t.email && <div className="flex items-center gap-1.5 truncate"><Mail className="h-3 w-3 text-primary" /> {t.email}</div>}
                                          {t.phone && <div className="flex items-center gap-1.5 truncate"><Phone className="h-3 w-3 text-primary" /> {t.phone}</div>}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50">
              <Button onClick={()=>setViewingContractId(null)} className="px-12 font-black rounded-2xl h-12 uppercase text-xs tracking-widest">Chiudi Dettaglio</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
