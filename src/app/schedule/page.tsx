
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
  History,
  Infinity as InfinityIcon,
  Euro,
  Users,
  UserPlus,
  Scan,
  Loader2,
  GraduationCap,
  Edit2,
  UserCheck,
  MessageSquare,
  AlertCircle,
  User,
  ListTodo,
  Calendar,
  Mail,
  Phone
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Contract, ContractLineItem, TraineeInfo } from "@/lib/types";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { useRouter } from "next/navigation";

export default function ScadenzarioPage() {
  const { jobs, addJob, updateJob, deleteJob } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, inspectionSettings } = useServices();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  
  const [isMounted, setIsMounted] = useState(false);
  const [now, setNow] = useState<Date | null>(null);

  // Filter States
  const [searchClient, setSearchClient] = useState("");
  const [searchService, setSearchService] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [consultantFilter, setConsultantFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [dateTo, setDateTo] = useState(format(addMonths(new Date(), 3), 'yyyy-MM-dd'));

  // Detail Modal State
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);

  // New Deadline State
  const [isNewDeadlineOpen, setIsNewDeadlineOpen] = useState(false);
  const [deadlineTab, setDeadlineTab] = useState<"manual" | "import">("manual");
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [deadlineSubjectId, setDeadlineSubjectId] = useState("");
  const [deadlineSubjectName, setDeadlineSubjectName] = useState("");
  const [deadlineType, setDeadlineType] = useState<"servizio" | "campionamento">("servizio");
  const [deadlineDate, setDeadlineDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [deadlinePrice, setDeadlinePrice] = useState<number>(0);
  const [repetitions, setRepetitions] = useState(2); 
  const [repeatInterval, setRepeatInterval] = useState(12);
  const [clientSearch, setClientSearch] = useState("");
  const [selectedWorkId, setSelectedWorkId] = useState<string>("");
  const [isIntervalSynced, setIsIntervalSynced] = useState(false);

  // Trainee Management States for Deadline
  const [deadlineTrainees, setDeadlineTrainees] = useState<TraineeInfo[]>([]);
  const [isAddTraineeOpen, setIsAddTraineeOpen] = useState(false);
  const [editingTraineeIdx, setEditingTraineeIdx] = useState<number | null>(null);
  const [newTrainee, setNewTrainee] = useState<TraineeInfo>({
    name: "", birthPlace: "", birthDate: "", jobRole: "", hireDate: "", phone: "", email: ""
  });
  const [isExtractingTrainees, setIsExtractingTrainees] = useState(false);
  const traineeFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsMounted(true);
    setNow(new Date());
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  // Access control
  useEffect(() => {
    if (isMounted && currentUserProfile) {
      const isAuthorized = currentUserProfile.role !== 'consulente' || !!currentUserProfile.canViewSchedule;
      if (!isAuthorized) {
        router.push('/dashboard');
        toast({ title: "Accesso negato", description: "Non hai il permesso per visualizzare lo Scadenzario Centrale.", variant: "destructive" });
      }
    }
  }, [isMounted, currentUserProfile, router, toast]);

  // Clear selection when changing type
  useEffect(() => {
    setDeadlineSubjectId("");
    setDeadlineSubjectName("");
    setDeadlinePrice(0);
    setIsIntervalSynced(false);
    setDeadlineTrainees([]);
  }, [deadlineType]);

  // Auto-update interval and price based on selected service from catalog
  useEffect(() => {
    if (deadlineSubjectId && deadlineType === 'servizio') {
      const service = catalogServices.find(s => s.id === deadlineSubjectId);
      if (service) {
        setDeadlinePrice(service.price || 0);
        if (service.duration && service.duration !== 'none') {
          const durationNum = parseInt(service.duration);
          if (!isNaN(durationNum)) {
            setRepeatInterval(durationNum);
            setIsIntervalSynced(true);
          }
        } else if (service.duration === 'none') {
          setRepetitions(1);
          setRepeatInterval(12);
          setIsIntervalSynced(true);
        }
      } else {
        setIsIntervalSynced(false);
      }
    } else {
      setIsIntervalSynced(false);
    }
  }, [deadlineSubjectId, deadlineType, catalogServices]);

  const isAdmin = currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio';

  const isTrainingSelected = useMemo(() => {
    return deadlineType === 'servizio' && catalogServices.find(s => s.id === deadlineSubjectId)?.type === 'formazione';
  }, [deadlineType, deadlineSubjectId, catalogServices]);

  const accessibleClients = useMemo(() => {
    if (!currentUserProfile) return [];
    const { role, id: myId, managedConsultantIds = [] } = currentUserProfile;
    if (['superadmin', 'ufficio'].includes(role)) return clients;
    const myTeamIds = [myId, ...managedConsultantIds];
    return clients.filter(c => (c.assignedUserIds || []).some(uid => myTeamIds.includes(uid)));
  }, [clients, currentUserProfile]);

  const teamConsultants = useMemo(() => {
    if (!currentUserProfile) return [];
    if (['superadmin', 'ufficio'].includes(currentUserProfile.role)) {
      return users.filter(u => ['consulente', 'capo area'].includes(u.role));
    }
    if (currentUserProfile.role === 'capo area') {
      const teamIds = [currentUserProfile.id, ...(currentUserProfile.managedConsultantIds || [])];
      return users.filter(u => teamIds.includes(u.id));
    }
    return [currentUserProfile];
  }, [users, currentUserProfile]);

  const allPendingItems = useMemo(() => {
    const items: any[] = [];
    const accessibleJobs = jobs.filter(job => 
      (job.status === 'active' || job.status === 'scheduled') && 
      accessibleClients.some(c => c.id === job.clientId)
    );

    accessibleJobs.forEach(job => {
      if (job.items) {
        const client = accessibleClients.find(c => c.id === job.clientId);
        job.items.forEach((item, itemIndex) => {
          const baseItem = {
            jobId: job.id, 
            itemIndex,
            jobStatus: job.status,
            clientId: job.clientId,
            clientName: client?.name || "N/D",
            serviceName: item.name, 
            deadline: job.endDate, 
            status: item.status || 'pending',
            assignedToIds: item.assignedToIds || [],
            suspensionInfo: item.suspensionInfo,
            assignmentNotes: item.assignmentNotes
          };

          if (item.trainees && item.trainees.length > 0) {
            item.trainees.forEach((trainee) => {
              items.push({ 
                ...baseItem,
                traineeName: trainee.name 
              });
            });
          } else {
            items.push(baseItem);
          }
        });
      }
    });
    return items;
  }, [jobs, accessibleClients]);

  const filteredItems = useMemo(() => {
    return allPendingItems.filter(item => {
      const client = clients.find(c => c.id === item.clientId);
      
      const matchesClient = item.clientName.toLowerCase().includes(searchClient.toLowerCase());
      const matchesService = item.serviceName.toLowerCase().includes(searchService.toLowerCase());
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;
      const matchesConsultant = consultantFilter === "all" || (client?.assignedUserIds || []).includes(consultantFilter);
      
      let matchesDate = true;
      try {
        if (!item.deadline) return false;
        const itemDate = parseISO(item.deadline);
        const start = startOfDay(parseISO(dateFrom));
        const end = endOfDay(parseISO(dateTo));
        matchesDate = isWithinInterval(itemDate, { start, end });
      } catch (e) {
        matchesDate = true;
      }

      return matchesClient && matchesService && matchesStatus && matchesDate && matchesConsultant;
    }).sort((a, b) => (a.deadline || "").localeCompare(b.deadline || ""));
  }, [allPendingItems, searchClient, searchService, statusFilter, consultantFilter, dateFrom, dateTo, clients]);

  const handleToggleComplete = (jobId: string, itemIndex: number) => {
    const job = jobs.find(j => j.id === jobId);
    if (!job || !job.items) return;
    const newItems = [...job.items];
    newItems[itemIndex] = { ...newItems[itemIndex], status: 'completed' };
    updateJob(jobId, { items: newItems });
    toast({ title: "Attività Completata", description: "L'attività è stata aggiornata nello scadenzario." });
  };

  const handleDeleteDeadline = (jobId: string) => {
    deleteJob(jobId);
    toast({ title: "Scadenza Eliminata", description: "Il record è stato rimosso definitivamente." });
  };

  const handleSaveManualDeadline = () => {
    if (!selectedClientId || !deadlineSubjectName || !deadlineDate || !currentUserProfile) {
      toast({ title: "Attenzione", description: "Compila tutti i campi obbligatori.", variant: "destructive" });
      return;
    }

    const groupId = repetitions > 1 ? `GRP-${Date.now()}` : undefined;
    const baseDate = parseISO(deadlineDate);

    for (let i = 0; i < repetitions; i++) {
      const currentDeadlineDate = format(addMonths(baseDate, i * repeatInterval), 'yyyy-MM-dd');
      
      const newJob: Contract = {
        id: `SCD-${Date.now()}-${i}`,
        clientId: selectedClientId,
        groupId: groupId,
        title: `${repetitions > 1 ? `[${i+1}/${repetitions}] ` : ''}Scadenza: ${deadlineSubjectName}`,
        status: 'scheduled',
        type: deadlineType === 'servizio' ? 'Servizio Programmato' : 'Campionamento Tecnico',
        startDate: format(new Date(), 'yyyy-MM-dd'),
        endDate: currentDeadlineDate,
        value: deadlinePrice,
        items: [{
          serviceId: deadlineSubjectId || 'manual',
          name: deadlineSubjectName,
          qty: isTrainingSelected ? (deadlineTrainees.length || 1) : 1,
          price: deadlinePrice,
          taxRate: 22,
          status: 'pending',
          trainees: isTrainingSelected ? deadlineTrainees : []
        }],
        clauses: [],
        createdBy: currentUserProfile.id
      };

      addJob(newJob);
    }

    toast({ 
      title: repetitions > 1 ? "Scadenze Generate" : "Scadenza Registrata", 
      description: repetitions > 1 ? `Creato un ciclo di ${repetitions} attività ricorrenti.` : "L'attività è stata inserita nello scadenzario." 
    });
    
    setIsNewDeadlineOpen(false);
    resetDeadlineForm();
  };

  const resetDeadlineForm = () => {
    setSelectedClientId("");
    setDeadlineSubjectId("");
    setDeadlineSubjectName("");
    setDeadlineType("servizio");
    setDeadlineDate(format(new Date(), 'yyyy-MM-dd'));
    setDeadlinePrice(0);
    setRepetitions(2); 
    setRepeatInterval(12);
    setClientSearch("");
    setSelectedWorkId("");
    setIsIntervalSynced(false);
    setDeadlineTrainees([]);
  };

  const handleAddTrainee = () => {
    if (!newTrainee.name) return;
    
    if (editingTraineeIdx !== null) {
      const updated = [...deadlineTrainees];
      updated[editingTraineeIdx] = { ...newTrainee, id: deadlineTrainees[editingTraineeIdx].id };
      setDeadlineTrainees(updated);
      setEditingTraineeIdx(null);
    } else {
      setDeadlineTrainees(prev => [...prev, { ...newTrainee, id: `TRN-SCD-${Date.now()}` }]);
    }
    
    setNewTrainee({ name: "", birthPlace: "", birthDate: "", jobRole: "", hireDate: "", phone: "", email: "" });
    setIsAddTraineeOpen(false);
  };

  const handleExtractTrainees = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsExtractingTrainees(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const { trainees } = await extractTraineeData({ imageDataUri: base64 });
        const newTrainees = trainees.map(t => ({ ...t, id: `TRN-AI-SCD-${Math.random().toString(36).substr(2, 9)}`, jobRole: "", hireDate: "", email: "", phone: "" }));
        setDeadlineTrainees(prev => [...prev, ...newTrainees]);
        toast({ title: "AI: Estrazione Completata", description: `Rilevati ${trainees.length} corsisti.` });
      } catch (err) {
        toast({ title: "Errore Estrazione", description: "L'AI non è riuscita ad analizzare il documento.", variant: "destructive" });
      } finally {
        setIsExtractingTrainees(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const availableSubjectOptions = useMemo(() => {
    if (deadlineType === 'servizio') {
      return (catalogServices || []).map(s => ({ id: s.id, name: s.name }));
    } else {
      const { tamponi = [], acqua = [], alimenti = [] } = inspectionSettings || {};
      return [
        ...tamponi.map(a => ({ id: a.id, name: `Tampone: ${a.name}` })),
        ...acqua.map(a => ({ id: a.id, name: `Acqua: ${a.name}` })),
        ...alimenti.map(a => ({ id: a.id, name: `Alimento: ${a.name}` })),
      ];
    }
  }, [deadlineType, catalogServices, inspectionSettings]);

  const availableWorksForClient = useMemo(() => {
    if (!selectedClientId) return [];
    return jobs.filter(j => j.clientId === selectedClientId && j.status === 'active');
  }, [selectedClientId, jobs]);

  const handleExportExcel = () => {
    if (filteredItems.length === 0) return;
    const headers = ["Data Scadenza", "Cliente", "Servizio", "Dettagli", "Incaricato", "Stato", "Protocollo"];
    const rows = filteredItems.map(item => {
      const client = clients.find(c => c.id === item.clientId);
      const consultants = (client?.assignedUserIds || [])
        .map(id => users.find(u => u.id === id))
        .filter(u => u?.role === 'consulente' || u?.role === 'capo area')
        .map(u => u?.name)
        .join(", ");

      return [
        formatDateSafe(item.deadline),
        item.clientName,
        item.serviceName,
        item.traineeName ? `Corsista: ${item.traineeName}` : (item.assignmentNotes || "-"),
        consultants || "N/D",
        item.status === 'pending' ? 'In attesa' : item.status === 'in_progress' ? 'In lavorazione' : item.status === 'completed' ? 'Completata' : 'Sospeso',
        item.jobId
      ];
    });
    const csvContent = [
      headers.join(";"),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(";"))
    ].join("\n");
    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `scadenzario_${format(new Date(), 'dd_MM_yyyy')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatDateSafe = (dateStr?: string) => {
    if (!dateStr || dateStr.trim() === '') return '—';
    try {
      return format(parseISO(dateStr), 'dd/MM/yyyy');
    } catch (e) {
      return '—';
    }
  };

  const resetFilters = () => {
    setSearchClient("");
    setSearchService("");
    setStatusFilter("all");
    setConsultantFilter("all");
    setDateFrom(format(new Date(), 'yyyy-MM-dd'));
    setDateTo(format(addMonths(new Date(), 3), 'yyyy-MM-dd'));
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Scadenzario Centrale</h1>
            <p className="text-muted-foreground font-medium">Monitoraggio delle scadenze operative per i clienti assegnati.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="gap-2 border-primary/20 text-primary hover:bg-primary/5 rounded-xl px-5" onClick={handleExportExcel}>
              <FileDown className="h-4 w-4" /> Esporta Excel
            </Button>
            {isAdmin && (
              <Button className="gap-2 rounded-xl shadow-lg shadow-primary/20 px-6" onClick={() => setIsNewDeadlineOpen(true)}>
                <Plus className="h-4 w-4" /> Nuova Scadenza
              </Button>
            )}
          </div>
        </div>

        {/* Improved Filters Card */}
        <Card className="shadow-sm border-none bg-white">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Filter className="h-4 w-4 text-primary" /> Filtri di Ricerca Avanzata
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Azienda Committente</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Ragione sociale o P.IVA..." 
                    className="pl-9 h-10 text-xs border-none bg-slate-50 shadow-inner rounded-xl focus-visible:ring-primary/20" 
                    value={searchClient}
                    onChange={(e) => setSearchClient(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Servizio / Oggetto</Label>
                <div className="relative">
                  <ClipboardList className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Cerca per tipo di prestazione..." 
                    className="pl-9 h-10 text-xs border-none bg-slate-50 shadow-inner rounded-xl focus-visible:ring-primary/20" 
                    value={searchService}
                    onChange={(e) => setSearchService(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Avanzamento Lavorazione</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-10 text-xs border-none bg-slate-50 shadow-inner rounded-xl">
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 opacity-50" />
                      <SelectValue placeholder="Tutti gli stati" />
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti gli stati</SelectItem>
                    <SelectItem value="pending">In attesa</SelectItem>
                    <SelectItem value="in_progress">In lavorazione</SelectItem>
                    <SelectItem value="completed">Completata</SelectItem>
                    <SelectItem value="suspended">Sospeso</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-end pt-2 border-t border-dashed">
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Referente (Consulente)</Label>
                <Select value={consultantFilter} onValueChange={setConsultantFilter}>
                  <SelectTrigger className="h-10 text-xs border-none bg-slate-50 shadow-inner rounded-xl">
                    <div className="flex items-center gap-2">
                      <User className="h-3.5 w-3.5 opacity-50" />
                      <SelectValue placeholder="Tutti i consulenti" />
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti i membri del team</SelectItem>
                    {teamConsultants.map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Periodo Dal</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input 
                      type="date" 
                      className="pl-9 h-10 text-xs border-none bg-slate-50 shadow-inner rounded-xl" 
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Periodo Al</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input 
                      type="date" 
                      className="pl-9 h-10 text-xs border-none bg-slate-50 shadow-inner rounded-xl" 
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={resetFilters} className="text-[10px] uppercase font-black gap-2 h-10 text-muted-foreground hover:text-primary transition-colors">
                  <X className="h-3.5 w-3.5" /> Azzera Filtri
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Results Table */}
        <Card className="shadow-sm border-none bg-white overflow-hidden rounded-2xl">
          <CardHeader className="bg-slate-50/50 border-b py-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-black text-slate-800">Attività Operative in Scadenza</CardTitle>
                <CardDescription className="text-xs font-medium">Pianificazione tecnica e servizi contrattuali.</CardDescription>
              </div>
              <Badge variant="secondary" className="font-black bg-white text-slate-600 border shadow-sm px-3 py-1">{filteredItems.length} Risultati</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-100/30 hover:bg-slate-100/30">
                  <TableHead className="font-black uppercase text-[10px] py-4 pl-6 text-slate-500">Data Scadenza</TableHead>
                  <TableHead className="font-black uppercase text-[10px] text-slate-500">Cliente</TableHead>
                  <TableHead className="font-black uppercase text-[10px] text-slate-500">Servizio / Oggetto</TableHead>
                  <TableHead className="font-black uppercase text-[10px] text-slate-500">Dettagli Operativi</TableHead>
                  <TableHead className="font-black uppercase text-[10px] text-slate-500">Incaricato (Consulente)</TableHead>
                  <TableHead className="font-black uppercase text-[10px] text-slate-500">Stato</TableHead>
                  <TableHead className="text-right font-black uppercase text-[10px] pr-6 text-slate-500">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item, idx) => {
                  const isOverdue = now && parseISO(item.deadline) < now && item.status !== 'completed';
                  const client = clients.find(c => c.id === item.clientId);
                  const clientConsultants = (client?.assignedUserIds || [])
                    .map(id => users.find(u => u.id === id))
                    .filter(u => u?.role === 'consulente' || u?.role === 'capo area');
                  
                  return (
                    <TableRow key={idx} className="hover:bg-primary/5 transition-all group border-b border-slate-50 last:border-0">
                      <TableCell className="py-5 pl-6">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            <CalendarDays className={cn("h-4 w-4", isOverdue ? "text-red-500" : "text-primary")} />
                            <span className={cn("font-black text-sm tracking-tight", isOverdue ? "text-red-600" : "text-slate-800")}>
                              {formatDateSafe(item.deadline)}
                            </span>
                            {isOverdue && <AlertTriangle className="h-3.5 w-3.5 text-red-500 animate-pulse" />}
                          </div>
                          <Badge variant="outline" className={cn(
                            "w-fit text-[8px] font-black uppercase px-1.5 h-4 border-none tracking-tighter",
                            item.jobStatus === 'scheduled' ? "bg-amber-100 text-orange-700" : "bg-blue-100 text-primary"
                          )}>
                            {item.jobStatus === 'scheduled' ? 'Scadenza Manuale' : 'Contratto Attivo'}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-black text-sm text-slate-800 leading-tight">{item.clientName}</span>
                          <span className="text-[10px] font-mono text-muted-foreground uppercase mt-0.5">{item.jobId}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-bold text-sm text-slate-700 tracking-tight">{item.serviceName}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1.5">
                          {item.traineeName && (
                            <Badge variant="secondary" className="w-fit text-[9px] font-black bg-blue-50 text-blue-700 border-blue-100/50 h-4.5 px-2">
                              CORSISTA: {item.traineeName}
                            </Badge>
                          )}
                          {item.assignmentNotes && (
                            <div className="flex items-center gap-1.5 text-[10px] text-primary/80 bg-primary/5 px-2 py-1 rounded-lg w-fit italic border border-primary/10">
                              <MessageSquare className="h-3 w-3" /> {item.assignmentNotes}
                            </div>
                          )}
                          {!item.traineeName && !item.assignmentNotes && <span className="text-[10px] text-slate-400 italic">—</span>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1.5">
                          {clientConsultants.map(u => (
                            <Badge key={u?.id} variant="outline" className="text-[10px] h-5 bg-white text-slate-700 border-slate-200 font-bold uppercase gap-1.5 px-2">
                              <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                              {u?.name}
                            </Badge>
                          ))}
                          {clientConsultants.length === 0 && <span className="text-[10px] text-muted-foreground italic">Non assegnato</span>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Badge 
                            variant="outline" 
                            className={cn(
                              "uppercase text-[9px] font-black px-2.5 h-5 w-fit border-2",
                              item.status === 'pending' ? "border-amber-200 text-orange-600 bg-orange-50" :
                              item.status === 'in_progress' ? "border-blue-200 text-blue-600 bg-blue-50" :
                              item.status === 'completed' ? "border-green-200 text-green-600 bg-green-50" :
                              item.status === 'suspended' ? "border-red-200 text-red-600 bg-red-50" :
                              "border-slate-200 text-slate-600"
                            )}
                          >
                            {item.status === 'pending' ? 'In attesa' : 
                             item.status === 'in_progress' ? 'In lavorazione' : 
                             item.status === 'completed' ? 'Completata' :
                             item.status === 'suspended' ? 'Sospeso' : item.status}
                          </Badge>
                          {item.status === 'suspended' && item.suspensionInfo && (
                            <div className="flex items-center gap-1 text-[9px] text-red-700 italic font-bold max-w-[150px] bg-red-50 px-1.5 py-0.5 rounded border border-red-100 mt-1">
                              <AlertCircle className="h-2.5 w-2.5" /> {item.suspensionInfo.reason}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-x-2 group-hover:translate-x-0">
                          {isAdmin && (
                            <>
                              {item.status !== 'completed' && (
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-8 w-8 text-green-600 hover:bg-green-50 rounded-lg"
                                  title="Segna come Completato"
                                  onClick={() => handleToggleComplete(item.jobId, item.itemIndex)}
                                >
                                  <CheckCircle2 className="h-4.5 w-4.5" />
                                </Button>
                              )}
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-destructive hover:bg-red-50 rounded-lg"
                                title="Elimina Scadenza"
                                onClick={() => handleDeleteDeadline(item.jobId)}
                              >
                                <Trash2 className="h-4.5 w-4.5" />
                              </Button>
                            </>
                          )}
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/5 rounded-lg" onClick={() => setViewingContractId(item.jobId)}>
                            <ChevronRight className="h-5 w-5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filteredItems.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="h-64 text-center">
                      <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground italic">
                        <div className="bg-slate-50 p-6 rounded-full mb-2">
                          <Clock className="h-12 w-12 opacity-10" />
                        </div>
                        <p className="text-sm font-bold text-slate-400">Nessuna scadenza trovata per i criteri selezionati.</p>
                        <Button variant="outline" size="sm" onClick={resetFilters} className="text-primary font-bold rounded-xl border-primary/20">
                          <X className="h-3 w-3 mr-2" /> Azzera i filtri di ricerca
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Modal Nuova Scadenza */}
        <Dialog open={isNewDeadlineOpen} onOpenChange={setIsNewDeadlineOpen}>
          <DialogContent className="w-[95vw] sm:max-w-[800px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl border-none shadow-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50 shrink-0">
              <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-3">
                <CalendarDays className="h-6 w-6 text-primary" />
                Nuova Scadenza Programmata
              </DialogTitle>
              <DialogDescription className="font-medium">Configura e pianifica le attività operative ricorrenti per il cliente.</DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-hidden">
              <ScrollArea className="h-full">
                <div className="p-6 space-y-8">
                  <Tabs value={deadlineTab} onValueChange={(v: any) => setDeadlineTab(v)} className="w-full">
                    <TabsList className="grid w-full grid-cols-2 bg-slate-100 p-1 mb-6">
                      <TabsTrigger value="manual" className="font-bold gap-2"><Plus className="h-4 w-4" /> Configurazione Libera</TabsTrigger>
                      <TabsTrigger value="import" className="font-bold gap-2"><Layers className="h-4 w-4" /> Da Contratto Attivo</TabsTrigger>
                    </TabsList>

                    <div className="space-y-8">
                      <div className="space-y-4">
                        <Label className="text-[10px] uppercase font-black text-primary tracking-widest flex items-center gap-2">
                          <Building2 className="h-3 w-3" /> 1. Selezione Azienda Committente
                        </Label>
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            placeholder="Filtra anagrafiche..." 
                            value={clientSearch} 
                            onChange={e => setClientSearch(e.target.value)} 
                            className="pl-10 h-11 rounded-xl shadow-sm" 
                          />
                        </div>
                        <div className="h-[160px] overflow-y-auto border rounded-xl p-2 bg-slate-50/50 shadow-inner">
                          {accessibleClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                            <div 
                              key={c.id} 
                              className={cn(
                                "p-3 rounded-lg cursor-pointer transition-all border mb-1.5 flex items-center justify-between",
                                selectedClientId === c.id ? "bg-primary text-white border-primary shadow-md" : "bg-white hover:bg-slate-50"
                              )} 
                              onClick={() => { setSelectedClientId(c.id); setSelectedWorkId(""); }}
                            >
                              <div className="flex items-center gap-2">
                                <Building2 className="h-4 w-4 opacity-70" />
                                <span className="font-bold text-xs">{c.name}</span>
                              </div>
                              {selectedClientId === c.id && <Check className="h-4 w-4" />}
                            </div>
                          ))}
                        </div>
                      </div>

                      <TabsContent value="manual" className="space-y-6 m-0 border-t pt-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black text-muted-foreground">Tipologia Attività</Label>
                            <Select value={deadlineType} onValueChange={(v: any) => setDeadlineType(v)}>
                              <SelectTrigger className="h-11 rounded-xl">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="servizio"><div className="flex items-center gap-2 font-bold"><Briefcase className="h-3 w-3 text-primary" /> Servizio da Catalogo</div></SelectItem>
                                <SelectItem value="campionamento"><div className="flex items-center gap-2 font-bold"><FlaskConical className="h-3 w-3 text-blue-500" /> Campionamento Tecnico</div></SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black text-muted-foreground">Oggetto della Scadenza</Label>
                            <Select value={deadlineSubjectId} onValueChange={(v) => {
                              const opt = availableSubjectOptions.find(o => o.id === v);
                              setDeadlineSubjectId(v);
                              setDeadlineSubjectName(opt?.name || "");
                            }}>
                              <SelectTrigger className="h-11 rounded-xl">
                                <SelectValue placeholder={`Scegli ${deadlineType === 'servizio' ? 'servizio' : 'campionamento'}...`} />
                              </SelectTrigger>
                              <SelectContent>
                                {availableSubjectOptions.map(opt => (
                                  <SelectItem key={opt.id} value={opt.id} className="text-xs font-medium">{opt.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        {isTrainingSelected && (
                          <div className="space-y-4 p-5 bg-primary/5 rounded-2xl border border-primary/10">
                            <div className="flex items-center justify-between">
                              <Label className="text-sm font-black uppercase text-primary flex items-center gap-2">
                                <Users className="h-4 w-4" /> Elenco Corsisti ({deadlineTrainees.length})
                              </Label>
                              <div className="flex gap-2">
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="h-8 gap-2 bg-white border-primary/20 text-primary font-bold text-[10px]"
                                  onClick={() => traineeFileInputRef.current?.click()}
                                  disabled={isExtractingTrainees}
                                >
                                  {isExtractingTrainees ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scan className="h-3 w-3" />} AI Scan
                                </Button>
                                <Button 
                                  size="sm" 
                                  className="h-8 gap-2 font-bold text-[10px]"
                                  onClick={() => {
                                    setEditingTraineeIdx(null);
                                    setNewTrainee({ name: "", birthPlace: "", birthDate: "", jobRole: "", hireDate: "", phone: "", email: "" });
                                    setIsAddTraineeOpen(true);
                                  }}
                                >
                                  <UserPlus className="h-3 w-3" /> Aggiungi
                                </Button>
                                <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*" onChange={handleExtractTrainees} />
                              </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {deadlineTrainees.map((t, idx) => (
                                <div key={t.id || idx} className="flex items-center justify-between p-3 bg-white border rounded-xl shadow-sm group hover:ring-2 ring-primary/10 transition-all">
                                  <div className="flex flex-col">
                                    <span className="text-xs font-black text-slate-700">{t.name}</span>
                                    {t.jobRole && <span className="text-[9px] text-muted-foreground font-bold uppercase">{t.jobRole}</span>}
                                  </div>
                                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Button 
                                      variant="ghost" 
                                      size="icon" 
                                      className="h-7 w-7 text-primary"
                                      onClick={() => {
                                        setNewTrainee(t);
                                        setEditingTraineeIdx(idx);
                                        setIsAddTraineeOpen(true);
                                      }}
                                    >
                                      <Edit2 className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button 
                                      variant="ghost" 
                                      size="icon" 
                                      className="h-7 w-7 text-destructive"
                                      onClick={() => setDeadlineTrainees(prev => prev.filter((_, i) => i !== idx))}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                              {deadlineTrainees.length === 0 && (
                                <div className="col-span-2 py-8 flex flex-col items-center justify-center text-muted-foreground italic border border-dashed rounded-xl bg-white/50">
                                  <Users className="h-8 w-8 mb-2 opacity-10" />
                                  <p className="text-xs">Nessun corsista associato alla pratica.</p>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </TabsContent>

                      <TabsContent value="import" className="space-y-6 m-0 border-t pt-6">
                        <div className="space-y-4">
                          <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">2. Seleziona Servizio da Contratto Attivo</Label>
                          <ScrollArea className="h-[200px] border rounded-xl p-2 bg-slate-50/50 shadow-inner">
                            {!selectedClientId && (
                              <div className="flex flex-col items-center justify-center h-full text-xs text-muted-foreground italic gap-2">
                                <Info className="h-5 w-5 opacity-20" />
                                <span>Seleziona prima un cliente per vedere i suoi contratti...</span>
                              </div>
                            )}
                            {selectedClientId && availableWorksForClient.length === 0 && (
                              <div className="flex flex-col items-center justify-center h-full text-xs text-muted-foreground italic gap-2">
                                <AlertTriangle className="h-5 w-5 opacity-20" />
                                <span>Nessuna lavorazione attiva trovata per questo cliente.</span>
                              </div>
                            )}
                            {availableWorksForClient.flatMap(job => (job.items || []).map((item, idx) => (
                              <div 
                                key={`${job.id}-${idx}`} 
                                className={cn(
                                  "p-3 rounded-lg cursor-pointer transition-all border mb-2 flex items-center justify-between group",
                                  selectedWorkId === `${job.id}-${idx}` ? "bg-primary text-white border-primary shadow-md" : "bg-white hover:bg-slate-50"
                                )} 
                                onClick={() => {
                                  setSelectedWorkId(`${job.id}-${idx}`);
                                  setDeadlineSubjectId(item.serviceId);
                                  setDeadlineSubjectName(item.name);
                                  setDeadlineDate(job.endDate);
                                  setDeadlinePrice(item.price || 0);
                                  setDeadlineTrainees(item.trainees || []);
                                }}
                              >
                                <div className="flex flex-col">
                                  <span className="font-black text-sm">{item.name}</span>
                                  <span className={cn("text-[10px] font-medium", selectedWorkId === `${job.id}-${idx}` ? "text-white/70" : "text-muted-foreground")}>
                                    Protocollo: {job.id} • Scadenza contrattuale: {formatDateSafe(job.endDate)}
                                  </span>
                                </div>
                                {selectedWorkId === `${job.id}-${idx}` && <Check className="h-4 w-4" />}
                              </div>
                            )))}
                          </ScrollArea>
                        </div>
                      </TabsContent>

                      <div className="space-y-6 pt-8 border-t border-dashed">
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
                          <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black text-muted-foreground">Prima Scadenza</Label>
                            <Input 
                              type="date" 
                              value={deadlineDate}
                              onChange={e => setDeadlineDate(e.target.value)}
                              className="h-11 rounded-xl shadow-sm"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black text-muted-foreground">Costo (€)</Label>
                            <Input 
                              type="number" 
                              value={deadlinePrice ?? 0}
                              onChange={e => setDeadlinePrice(parseFloat(e.target.value) || 0)}
                              className="h-11 rounded-xl font-bold shadow-sm"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black text-muted-foreground">N. Volte</Label>
                            <Input 
                              type="number" 
                              min={1}
                              max={24}
                              value={repetitions ?? 2}
                              onChange={e => setRepetitions(parseInt(e.target.value) || 1)}
                              className="h-11 rounded-xl font-bold shadow-sm"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className={cn("text-[10px] uppercase font-black flex items-center gap-2", isIntervalSynced ? "text-primary" : "text-muted-foreground")}>
                              Intervallo (Mesi) {isIntervalSynced && <Badge className="h-3.5 px-1 bg-primary text-white border-none text-[8px] font-black">CAT</Badge>}
                            </Label>
                            <Input 
                              type="number" 
                              min={1} 
                              max={60}
                              value={repeatInterval ?? 12}
                              onChange={e => {
                                setRepeatInterval(parseInt(e.target.value) || 1);
                                setIsIntervalSynced(false); 
                              }}
                              className="h-11 rounded-xl font-bold shadow-sm"
                            />
                          </div>
                        </div>

                        <Alert className="bg-slate-50 border-slate-200 py-4">
                          <Info className="h-5 w-5 text-primary" />
                          <AlertDescription className="text-xs font-medium text-slate-700 ml-2">
                            {repetitions > 1 
                              ? `Generazione automatica di ${repetitions} attività ricorrenti ogni ${repeatInterval} mesi. Valore totale del piano: €${(deadlinePrice * repetitions).toLocaleString('it-IT')}.` 
                              : `Attività singola pianificata per il ${formatDateSafe(deadlineDate)}.`}
                          </AlertDescription>
                        </Alert>
                      </div>
                    </div>
                  </Tabs>
                </div>
              </ScrollArea>
            </div>

            <DialogFooter className="p-6 border-t bg-slate-50/50 shrink-0 flex flex-row items-center justify-between sm:justify-between">
              <Button variant="ghost" onClick={() => setIsNewDeadlineOpen(false)} className="font-bold rounded-xl h-11 px-6">Annulla</Button>
              <Button 
                onClick={handleSaveManualDeadline} 
                disabled={!selectedClientId || !deadlineSubjectName} 
                className="font-black px-10 rounded-xl shadow-lg shadow-primary/20 h-11 transition-all hover:scale-[1.02]"
              >
                {repetitions > 1 ? `Genera Ciclo Attività` : 'Registra Scadenza'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Aggiungi Corsista */}
        <Dialog open={isAddTraineeOpen} onOpenChange={(open) => {
          setIsAddTraineeOpen(open);
          if (!open) {
            setEditingTraineeIdx(null);
            setNewTrainee({ name: "", birthPlace: "", birthDate: "", jobRole: "", hireDate: "", phone: "", email: "" });
          }
        }}>
          <DialogContent className="sm:max-w-[550px] max-h-[85vh] flex flex-col p-0 overflow-hidden rounded-2xl shadow-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <DialogTitle className="flex items-center gap-2 text-xl font-black">
                {editingTraineeIdx !== null ? <Edit2 className="h-5 w-5 text-primary" /> : <UserPlus className="h-5 w-5 text-primary" />}
                {editingTraineeIdx !== null ? 'Modifica Corsista' : 'Aggiungi Corsista'}
              </DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-hidden">
              <ScrollArea className="h-full">
                <div className="grid gap-6 p-6">
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Nominativo Completo</Label>
                    <Input value={newTrainee.name} onChange={e => setNewTrainee({...newTrainee, name: e.target.value})} placeholder="Nome e Cognome" className="h-10 rounded-xl" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground">Luogo di Nascita</Label>
                      <Input value={newTrainee.birthPlace} onChange={e => setNewTrainee({...newTrainee, birthPlace: e.target.value})} className="h-10 rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground">Data di Nascita</Label>
                      <Input type="date" value={newTrainee.birthDate} onChange={e => setNewTrainee({...newTrainee, birthDate: e.target.value})} className="h-10 rounded-xl" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground">Ruolo Aziendale</Label>
                      <Input value={newTrainee.jobRole} onChange={e => setNewTrainee({...newTrainee, jobRole: e.target.value})} placeholder="es. RSPP, Addetto..." className="h-10 rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground">Data Assunzione</Label>
                      <Input type="date" value={newTrainee.hireDate} onChange={e => setNewTrainee({...newTrainee, hireDate: e.target.value})} className="h-10 rounded-xl" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 border-t pt-4">
                    <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground">Email</Label>
                      <Input type="email" value={newTrainee.email} onChange={e => setNewTrainee({...newTrainee, email: e.target.value})} placeholder="email@esempio.it" className="h-10 rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground">Telefono</Label>
                      <Input type="tel" value={newTrainee.phone} onChange={e => setNewTrainee({...newTrainee, phone: e.target.value})} placeholder="+39 ..." className="h-10 rounded-xl" />
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="bg-slate-50 p-6 border-t">
              <Button variant="ghost" onClick={() => setIsAddTraineeOpen(false)} className="font-bold rounded-xl h-11 px-6">Annulla</Button>
              <Button onClick={handleAddTrainee} className="font-black px-8 rounded-xl shadow-lg shadow-primary/20 h-11">
                {editingTraineeIdx !== null ? 'Aggiorna Dati' : 'Salva Corsista'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Contratto / Scadenza */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl shadow-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-3">
                    <Briefcase className="h-6 w-6 text-primary" />
                    Dettaglio Contratto {jobs.find(j => j.id === viewingContractId)?.id}
                  </DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1">
                    Gestione delle attività e dei pagamenti
                  </DialogDescription>
                </div>
                <Button variant="outline" size="sm" className="gap-2 font-bold rounded-xl" onClick={() => setViewingContractId(null)}>
                  Chiudi
                </Button>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-8">
              <Alert className="bg-blue-50 border-blue-200 mb-6">
                <Info className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-xs text-blue-800 font-medium">
                  Stai visualizzando il dettaglio completo del protocollo associato a questa scadenza.
                </AlertDescription>
              </Alert>
              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <h3 className="text-sm font-black uppercase text-primary tracking-widest border-b pb-2">Dati Cliente</h3>
                    {(() => {
                      const contract = jobs.find(j => j.id === viewingContractId);
                      const client = clients.find(c => c.id === contract?.clientId);
                      return (
                        <div className="space-y-1">
                          <p className="font-black text-lg text-slate-800">{client?.name || "N/D"}</p>
                          <p className="text-sm text-slate-600">{client?.address}, {client?.city} ({client?.province})</p>
                          <p className="text-xs font-mono text-muted-foreground uppercase mt-2">P.IVA: {client?.vatNumber}</p>
                        </div>
                      );
                    })()}
                  </div>
                  <div className="space-y-4">
                    <h3 className="text-sm font-black uppercase text-primary tracking-widest border-b pb-2 text-right">Riferimenti</h3>
                    <div className="text-right space-y-1">
                      <p className="text-sm font-bold text-slate-700">Responsabile: <span className="text-primary">{users.find(u => u.id === jobs.find(j => j.id === viewingContractId)?.createdBy)?.name}</span></p>
                      <p className="text-xs text-muted-foreground">Creato il: {jobs.find(j => j.id === viewingContractId)?.startDate}</p>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-6">
                  <h3 className="text-sm font-black uppercase text-primary tracking-widest border-b pb-2">Servizi Inclusi e Dettagli Operativi</h3>
                  <div className="space-y-6">
                    {jobs.find(j => j.id === viewingContractId)?.items?.map((item, idx) => {
                      const isTraining = catalogServices.find(s => s.id === item.serviceId)?.type === 'formazione';
                      return (
                        <Card key={idx} className="border-2 border-slate-100 overflow-hidden shadow-sm">
                          <CardHeader className="bg-slate-50/50 py-3 border-b flex flex-row items-center justify-between">
                            <div className="flex items-center gap-2">
                              {isTraining ? <GraduationCap className="h-4 w-4 text-primary" /> : <Briefcase className="h-4 w-4 text-primary" />}
                              <span className="font-black text-sm text-slate-800">{item.name}</span>
                            </div>
                            <div className="flex items-center gap-4">
                              <Badge variant="outline" className="uppercase text-[9px] font-black">{item.status || 'pending'}</Badge>
                              <span className="font-black text-primary text-sm">€{(item.price * item.qty).toLocaleString('it-IT')}</span>
                            </div>
                          </CardHeader>
                          <CardContent className="p-0">
                            {isTraining && item.trainees && item.trainees.length > 0 ? (
                              <div className="p-4 space-y-4">
                                <div className="flex items-center gap-2 text-xs font-black text-primary uppercase tracking-widest">
                                  <Users className="h-3.5 w-3.5" /> Elenco Nominativo Corsisti
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {item.trainees.map((t, tIdx) => (
                                    <div key={tIdx} className="bg-white border rounded-xl p-3 flex flex-col gap-2 shadow-sm">
                                      <div className="flex items-center justify-between">
                                        <span className="font-black text-sm text-slate-800">{t.name}</span>
                                        {t.jobRole && <Badge variant="secondary" className="text-[8px] font-bold uppercase">{t.jobRole}</Badge>}
                                      </div>
                                      <div className="grid grid-cols-2 gap-2 text-[10px] text-muted-foreground border-t pt-2 mt-1">
                                        <div className="flex items-center gap-1.5"><Calendar className="h-2.5 w-2.5" /> {formatDateSafe(t.birthDate)}</div>
                                        <div className="flex items-center gap-1.5"><MapPin className="h-2.5 w-2.5" /> {t.birthPlace || '—'}</div>
                                        <div className="flex items-center gap-1.5"><Mail className="h-2.5 w-2.5" /> {t.email || '—'}</div>
                                        <div className="flex items-center gap-1.5"><Phone className="h-2.5 w-2.5" /> {t.phone || '—'}</div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ) : !isTraining && item.assignmentNotes ? (
                              <div className="p-4">
                                <p className="text-[10px] font-black text-muted-foreground uppercase mb-1">Note Operative</p>
                                <p className="text-xs text-slate-600 italic leading-relaxed bg-slate-50 p-3 rounded-lg border">"{item.assignmentNotes}"</p>
                              </div>
                            ) : (
                              <div className="p-8 text-center text-xs text-muted-foreground italic">
                                Nessun dettaglio operativo aggiuntivo registrato per questa prestazione.
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter className="p-6 border-t bg-slate-50/50 shrink-0">
              <Button onClick={() => setViewingContractId(null)} className="font-black px-10 rounded-xl shadow-lg shadow-primary/20">Torna allo Scadenzario</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
