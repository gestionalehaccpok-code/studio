"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useMemo, useState, useEffect, useRef } from "react";
import { format, isAfter, isBefore, addDays, parseISO, addMonths, startOfDay } from "date-fns";
import { 
  CalendarDays, 
  Wallet, 
  Briefcase, 
  FileWarning, 
  Clock, 
  User, 
  Plus, 
  Search, 
  Check, 
  Info, 
  FileText, 
  MousePointer2, 
  ArrowLeft, 
  Layers, 
  Trash2, 
  AlertTriangle, 
  Building2, 
  Tag, 
  Edit2, 
  UserCheck, 
  GraduationCap, 
  Fingerprint, 
  Mail, 
  Phone, 
  MapPin, 
  UserPlus, 
  Filter, 
  X,
  Scan,
  PlusCircle,
  Loader2,
  MessageSquare
} from "lucide-react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter, 
  DialogDescription, 
  DialogTrigger 
} from "@/components/ui/dialog";
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle 
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Contract, ContractLineItem, TraineeInfo } from "@/lib/types";
import { Separator } from "@/components/ui/separator";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";

export default function ScadenzarioPage() {
  const { jobs, addJob, updateJob, deleteJob, deleteJobs } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices } = useServices();
  const { addNotification } = useNotifications();
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);

  // New Deadline State
  const [isNewDeadlineOpen, setIsNewDeadlineOpen] = useState(false);
  const [clientSearch, setClientSearch] = useState("");
  const [serviceSearch, setServiceSearch] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [deadlineDate, setDeadlineDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [repetitions, setRepetitions] = useState(1);
  
  // Trainee Management States
  const [trainees, setTrainees] = useState<TraineeInfo[]>([]);
  const [isTraineeModalOpen, setIsTraineeModalOpen] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isImportTraineeOpen, setIsImportTraineeOpen] = useState(false);
  const scanInputRef = useRef<HTMLInputElement>(null);

  // Trainee Database (deduced from existing jobs)
  const knownTrainees = useMemo(() => {
    const list: TraineeInfo[] = [];
    const seen = new Set();
    jobs.forEach(j => {
      j.items?.forEach(item => {
        item.trainees?.forEach(t => {
          if (t.name && !seen.has(t.name)) {
            seen.add(t.name);
            list.push(t);
          }
        });
      });
    });
    return list;
  }, [jobs]);
  
  // Import Flow State
  const [creationMode, setCreationMode] = useState<'manual' | 'import' | null>(null);
  const [selectedContractId, setSelectedContractId] = useState<string | null>(null);

  // Deletion State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ id: string, groupId?: string, endDate: string } | null>(null);

  // Edit State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<{ jobId: string, serviceId: string, traineeIdx?: number, name: string, isFormation: boolean } | null>(null);
  const [editFormData, setEditFormData] = useState({
    deadline: "",
    status: "pending" as any,
    assignedTo: "",
    trainee: { name: "", jobRole: "", trainingType: 'nuova', birthPlace: "", birthDate: "", hireDate: "", email: "", phone: "" } as TraineeInfo
  });

  // Filters State
  const [filterService, setFilterService] = useState("");
  const [filterClient, setFilterClient] = useState("");
  const [filterConsultant, setFilterConsultant] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Controllo scadenze critiche all'avvio per generare notifiche
  useEffect(() => {
    if (!isMounted) return;

    const checkCriticalDeadlines = () => {
      const today = startOfDay(new Date());
      const currentUserId = "1"; // Marco Rossi (Superadmin)

      jobs.forEach(job => {
        if (job.status !== 'active') return;
        const endDate = parseISO(job.endDate);
        const client = clients.find(c => c.id === job.clientId);
        
        // Verifica se il cliente è assegnato all'utente o se l'utente è superadmin
        const isManagedByUser = client?.assignedUserIds?.includes(currentUserId) || currentUserId === "1";

        if (isManagedByUser && isBefore(endDate, today)) {
          addNotification({
            userId: currentUserId,
            title: "SCADENZA SUPERATA",
            message: `L'attività "${job.title}" per il cliente ${client?.name} è scaduta il ${format(endDate, 'dd/MM/yyyy')}.`,
            type: 'deadline',
            link: `/schedule`
          });
        }
      });
    };

    // Esegui il check dopo un breve ritardo per non appesantire il mount
    const timeout = setTimeout(checkCriticalDeadlines, 2000);
    return () => clearTimeout(timeout);
  }, [isMounted, jobs, clients, addNotification]);

  const filteredClients = useMemo(() => {
    return clients.filter(c => 
      c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
      c.vatNumber.includes(clientSearch)
    );
  }, [clients, clientSearch]);

  const filteredCatalogServices = useMemo(() => {
    return catalogServices.filter(s => 
      s.name.toLowerCase().includes(serviceSearch.toLowerCase()) ||
      s.category?.toLowerCase().includes(serviceSearch.toLowerCase())
    );
  }, [catalogServices, serviceSearch]);

  const clientContracts = useMemo(() => {
    if (!selectedClientId) return [];
    return jobs.filter(j => j.clientId === selectedClientId && j.status === 'active');
  }, [selectedClientId, jobs]);

  const selectedContract = useMemo(() => {
    return jobs.find(j => j.id === selectedContractId);
  }, [selectedContractId, jobs]);

  const selectedService = useMemo(() => {
    if (!selectedServiceId) return null;
    return catalogServices.find(s => s.id === selectedServiceId);
  }, [selectedServiceId, catalogServices]);

  const isFormationSelected = useMemo(() => {
    return selectedService?.type === 'formazione';
  }, [selectedService]);

  const selectedServiceDuration = useMemo(() => {
    return selectedService?.duration || "N/D";
  }, [selectedService]);

  const parseDurationToMonths = (duration?: string): number => {
    if (!duration || duration === "Una tantum") return 0;
    const match = duration.match(/(\d+)/);
    return match ? parseInt(match[1]) : 0;
  };

  const handleCreateDeadline = () => {
    if (!selectedClientId || !selectedServiceId || !deadlineDate) {
      toast({ title: "Attenzione", description: "Compila tutti i campi obbligatori.", variant: "destructive" });
      return;
    }

    if (isFormationSelected && trainees.length === 0) {
      toast({ title: "Dati Mancanti", description: "Inserisci almeno un corsista per i servizi di formazione.", variant: "destructive" });
      return;
    }

    const client = clients.find(c => c.id === selectedClientId);
    
    let serviceName = selectedService?.name || "Servizio";
    let servicePrice = selectedService?.price || 0;
    let serviceTax = selectedService?.taxRate || 22;
    let durationMonths = parseDurationToMonths(selectedService?.duration);

    if (creationMode === 'import') {
      const item = selectedContract?.items?.find(i => i.serviceId === selectedServiceId);
      if (item) {
        serviceName = item.name;
        servicePrice = item.price;
        serviceTax = item.taxRate;
      }
    }

    const baseDate = parseISO(deadlineDate);
    const sharedGroupId = `GRP-${Date.now()}`;
    
    // Auto-assignment based on client's assigned users
    const autoAssignedTo = client?.assignedUserIds && client.assignedUserIds.length > 0 
      ? client.assignedUserIds[0] 
      : undefined;
    
    for (let i = 0; i < repetitions; i++) {
      const currentDeadlineDate = durationMonths > 0 
        ? format(addMonths(baseDate, i * durationMonths), 'yyyy-MM-dd')
        : deadlineDate;

      const newJob: Contract = {
        id: `SCH-${Date.now()}-${i}`,
        clientId: selectedClientId,
        groupId: repetitions > 1 ? sharedGroupId : undefined,
        title: `Scadenza: ${serviceName} (${i + 1}/${repetitions})`,
        status: 'active',
        type: 'manutenzione/scadenza',
        startDate: format(new Date(), 'yyyy-MM-dd'),
        endDate: currentDeadlineDate,
        value: servicePrice * (isFormationSelected ? trainees.length : 1),
        items: [{
          serviceId: selectedServiceId,
          name: serviceName,
          qty: isFormationSelected ? trainees.length : 1,
          price: servicePrice,
          taxRate: serviceTax,
          status: 'pending',
          assignedTo: autoAssignedTo,
          trainees: isFormationSelected ? trainees : undefined
        }],
        clauses: [],
        paymentStatus: 'non_saldato',
        createdBy: "1" 
      };

      addJob(newJob);
    }

    toast({ 
      title: repetitions > 1 ? "Scadenze Create" : "Scadenza Creata", 
      description: `${repetitions} attività programmate per ${client?.name}` 
    });
    setIsNewDeadlineOpen(false);
    resetModal();
  };

  const resetModal = () => {
    setSelectedClientId(null);
    setSelectedServiceId(null);
    setClientSearch("");
    setServiceSearch("");
    setDeadlineDate(format(new Date(), 'yyyy-MM-dd'));
    setCreationMode(null);
    setSelectedContractId(null);
    setRepetitions(1);
    setTrainees([]);
  };

  // Trainee Modal Functions
  const addTraineeToCurrentList = () => {
    setTrainees([...trainees, { name: "", jobRole: "", trainingType: 'nuova', birthPlace: "", birthDate: "", hireDate: "", email: "", phone: "" }]);
  };

  const updateTraineeInList = (index: number, field: keyof TraineeInfo, value: string) => {
    const newList = [...trainees];
    newList[index] = { ...newList[index], [field]: value };
    setTrainees(newList);
  };

  const removeTraineeFromList = (index: number) => {
    setTrainees(trainees.filter((_, i) => i !== index));
  };

  const handleScanDocument = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsExtracting(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        const result = await extractTraineeData({ imageDataUri: base64 });
        if (result.trainees && result.trainees.length > 0) {
          const newTrainees = result.trainees.map(t => ({
            name: t.name,
            birthPlace: t.birthPlace || "",
            birthDate: t.birthDate || "",
            email: t.email || "",
            phone: t.phone || "",
            hireDate: "",
            jobRole: "",
            trainingType: 'nuova' as const
          }));
          setTrainees([...trainees, ...newTrainees]);
          toast({ title: "Dati Estratti", description: `Acquisiti ${newTrainees.length} nuovi partecipanti tramite AI.` });
        } else {
          toast({ title: "Nessun dato", description: "L'AI non ha rilevato informazioni leggibili nell'immagine.", variant: "destructive" });
        }
      } catch (err) {
        toast({ title: "Errore Scansione", description: "Impossibile elaborare l'immagine con l'AI.", variant: "destructive" });
      } finally {
        setIsExtracting(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const importTrainee = (trainee: TraineeInfo) => {
    setTrainees([...trainees, { ...trainee }]);
    setIsImportTraineeOpen(false);
    toast({ title: "Corsista Importato", description: `${trainee.name} aggiunto all'elenco.` });
  };

  const handleOpenEdit = (item: any) => {
    const job = jobs.find(j => j.id === item.id);
    if (!job) return;

    const itemDetails = job.items?.find(i => i.serviceId === item.serviceId);
    const serviceType = catalogServices.find(s => s.id === item.serviceId)?.type;

    setItemToEdit({ 
      jobId: item.id, 
      serviceId: item.serviceId, 
      traineeIdx: item.traineeIdx,
      name: item.name,
      isFormation: serviceType === 'formazione'
    });

    const traineeData = item.traineeIdx !== undefined && itemDetails?.trainees 
      ? itemDetails.trainees[item.traineeIdx] 
      : { name: "", jobRole: "", trainingType: 'nuova', birthPlace: "", birthDate: "", hireDate: "", email: "", phone: "" };

    setEditFormData({
      deadline: job.endDate,
      status: item.status,
      assignedTo: item.assignedTo || "",
      trainee: traineeData
    });
    setEditModalOpen(true);
  };

  const handleUpdateDeadline = () => {
    if (!itemToEdit) return;
    const { jobId, serviceId, traineeIdx, isFormation } = itemToEdit;
    const job = jobs.find(j => j.id === jobId);
    if (!job) return;

    const updatedItems = job.items?.map(item => {
      if (item.serviceId === serviceId) {
        let updatedTrainees = item.trainees;
        if (isFormation && updatedTrainees && traineeIdx !== undefined) {
          updatedTrainees = [...updatedTrainees];
          updatedTrainees[traineeIdx] = { ...editFormData.trainee };
        }
        return { 
          ...item, 
          status: editFormData.status, 
          assignedTo: editFormData.assignedTo || undefined,
          trainees: updatedTrainees
        };
      }
      return item;
    });

    updateJob(jobId, {
      endDate: editFormData.deadline,
      items: updatedItems
    });

    toast({ title: "Scadenza Aggiornata", description: "Le modifiche sono state salvate correttamente." });
    setEditModalOpen(false);
    setItemToEdit(null);
  };

  const handleDeleteSingle = () => {
    if (itemToDelete) {
      deleteJob(itemToDelete.id);
      toast({ title: "Movimento eliminato", description: "La singola scadenza è stata rimossa." });
      setDeleteModalOpen(false);
      setItemToDelete(null);
    }
  };

  const handleDeleteFuture = () => {
    if (itemToDelete && itemToDelete.groupId) {
      const jobsToDelete = jobs.filter(j => 
        j.groupId === itemToDelete.groupId && 
        (j.endDate === itemToDelete.endDate || isAfter(parseISO(j.endDate), parseISO(itemToDelete.endDate)))
      );
      
      const idsToRemove = jobsToDelete.map(j => j.id);
      deleteJobs(idsToRemove);
      
      toast({ 
        title: "Movimenti eliminati", 
        description: `Rimosse ${idsToRemove.length} scadenze collegate (corrente e future).` 
      });
      setDeleteModalOpen(false);
      setItemToDelete(null);
    }
  };

  const paymentDeadlines = useMemo(() => {
    const deadlines: Array<{ date: string; amount: number; client: string; contractId: string; status: 'overdue' | 'upcoming' }> = [];
    
    jobs.forEach(job => {
      if (job.installments && job.installments.length > 0) {
        const client = clients.find(c => c.id === job.clientId);
        job.installments.forEach(inst => {
          const instDate = parseISO(inst.date);
          const now = startOfDay(new Date());
          
          if (job.paymentStatus !== 'saldato') {
            deadlines.push({
              date: inst.date,
              amount: inst.amount,
              client: client?.name || "Cliente Sconosciuto",
              contractId: job.id,
              status: isBefore(instDate, now) ? 'overdue' : 'upcoming'
            });
          }
        });
      }
    });

    return deadlines.sort((a, b) => a.date.localeCompare(b.date));
  }, [jobs, clients]);

  const contractExpirations = useMemo(() => {
    const now = new Date();
    const threshold = addDays(now, 60);

    return jobs
      .filter(job => job.status === 'active' && !job.id.startsWith('SCH-'))
      .map(job => {
        const client = clients.find(c => c.id === job.clientId);
        const endDate = parseISO(job.endDate);
        return {
          id: job.id,
          client: client?.name || "Cliente Sconosciuto",
          endDate: job.endDate,
          isUrgent: isBefore(endDate, threshold)
        };
      })
      .filter(item => isAfter(parseISO(item.endDate), now))
      .sort((a, b) => a.endDate.localeCompare(b.endDate));
  }, [jobs, clients]);

  const pendingWorkItems = useMemo(() => {
    const items: any[] = [];
    
    jobs.forEach(job => {
      if (job.status === 'active' && job.items) {
        const client = clients.find(c => c.id === job.clientId);
        job.items.forEach(item => {
          if (item.status !== 'completed') {
            // Se è formazione ed ha corsisti, "esplodo" le righe
            if (item.trainees && item.trainees.length > 0) {
              item.trainees.forEach((trainee, tIdx) => {
                items.push({
                  id: job.id,
                  serviceId: item.serviceId,
                  traineeIdx: tIdx,
                  groupId: job.groupId,
                  name: item.name,
                  clientId: job.clientId,
                  client: client?.name || "Cliente Sconosciuto",
                  contractId: job.id,
                  status: item.status || 'pending',
                  deadline: job.endDate, 
                  assignedTo: item.assignedTo,
                  traineeName: trainee.name
                });
              });
            } else {
              items.push({
                id: job.id,
                serviceId: item.serviceId,
                groupId: job.groupId,
                name: item.name,
                clientId: job.clientId,
                client: client?.name || "Cliente Sconosciuto",
                contractId: job.id,
                status: item.status || 'pending',
                deadline: job.endDate, 
                assignedTo: item.assignedTo
              });
            }
          }
        });
      }
    });

    return items.sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, clients]);

  const filteredWorkItems = useMemo(() => {
    return pendingWorkItems.filter(item => {
      const matchesService = item.name.toLowerCase().includes(filterService.toLowerCase()) || 
                            (item.traineeName?.toLowerCase() || "").includes(filterService.toLowerCase());
      const matchesClient = item.client.toLowerCase().includes(filterClient.toLowerCase());
      
      const clientData = clients.find(c => c.id === item.clientId);
      const matchesConsultant = filterConsultant === "all" || (clientData?.assignedUserIds || []).includes(filterConsultant);
      const matchesStatus = filterStatus === "all" || item.status === filterStatus;

      return matchesService && matchesClient && matchesConsultant && matchesStatus;
    });
  }, [pendingWorkItems, filterService, filterClient, filterConsultant, filterStatus, clients]);

  const staffMembers = users.filter(u => u.role !== 'ufficio');
  const consultants = users.filter(u => u.role === 'consulente' || u.role === 'capo area');

  const resetFilters = () => {
    setFilterService("");
    setFilterClient("");
    setFilterConsultant("all");
    setFilterStatus("all");
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Scadenzario Centrale</h1>
            <p className="text-muted-foreground">Monitoraggio integrato di servizi, contratti e flussi finanziari.</p>
          </div>
          <div className="flex items-center gap-2">
            <Dialog open={isNewDeadlineOpen} onOpenChange={(open) => { setIsNewDeadlineOpen(open); if(!open) resetModal(); }}>
              <DialogTrigger asChild>
                <Button className="gap-2 bg-primary font-bold shadow-lg">
                  <Plus className="h-4 w-4" /> Crea Scadenza
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[700px] max-h-[95vh] flex flex-col p-0 overflow-hidden">
                <DialogHeader className="p-6 border-b">
                  <DialogTitle className="flex items-center gap-2">
                    <CalendarDays className="h-5 w-5 text-primary" /> Nuova Scadenza Programmata
                  </DialogTitle>
                  <DialogDescription>Configura l'attività periodica o singola per un cliente.</DialogDescription>
                </DialogHeader>
                
                <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
                  {!selectedClientId ? (
                    <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="p-2 bg-primary/10 rounded-lg">
                          <Building2 className="h-4 w-4 text-primary" />
                        </div>
                        <Label className="font-black text-lg">Associa Cliente</Label>
                      </div>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                          placeholder="Cerca cliente per ragione sociale o P.IVA..." 
                          className="pl-9 bg-white h-11 shadow-sm"
                          value={clientSearch}
                          onChange={(e) => setClientSearch(e.target.value)}
                        />
                      </div>
                      <ScrollArea className="h-[350px] border rounded-xl p-2 bg-white shadow-sm">
                        <div className="space-y-1">
                          {filteredClients.map(client => (
                            <button 
                              key={client.id} 
                              onClick={() => setSelectedClientId(client.id)}
                              className="w-full flex items-center justify-between p-4 text-sm rounded-lg hover:bg-primary/5 hover:text-primary transition-all text-left border border-transparent hover:border-primary/20"
                            >
                              <div className="flex flex-col">
                                <span className="font-bold text-base">{client.name}</span>
                                <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">{client.vatNumber}</span>
                              </div>
                              <Check className="h-5 w-5 opacity-0 group-hover:opacity-100" />
                            </button>
                          ))}
                          {filteredClients.length === 0 && (
                            <p className="text-center py-10 text-muted-foreground italic text-sm">Nessun cliente trovato.</p>
                          )}
                        </div>
                      </ScrollArea>
                    </div>
                  ) : !creationMode ? (
                    <div className="space-y-6 animate-in fade-in slide-in-from-top-2">
                      <div className="flex items-center justify-between">
                        <Label className="font-bold text-lg">Modalità di Inserimento</Label>
                        <Button variant="ghost" size="sm" onClick={() => setSelectedClientId(null)} className="h-7 text-[10px] uppercase font-bold hover:bg-primary/10 hover:text-primary">
                          <ArrowLeft className="h-3 w-3 mr-1" /> Cambia Cliente
                        </Button>
                      </div>
                      <div className="bg-white p-5 rounded-2xl border border-primary/10 shadow-sm mb-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-primary/5 rounded-full">
                            <Building2 className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <p className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Cliente Selezionato</p>
                            <p className="font-black text-primary text-lg">{clients.find(c => c.id === selectedClientId)?.name}</p>
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <button 
                          onClick={() => setCreationMode('manual')}
                          className="p-8 border-2 border-dashed rounded-3xl flex flex-col items-center gap-4 hover:border-primary hover:bg-primary/5 transition-all group bg-white shadow-sm"
                        >
                          <div className="p-4 bg-slate-100 rounded-2xl group-hover:bg-primary/20 group-hover:text-primary transition-colors">
                            <MousePointer2 className="h-8 w-8" />
                          </div>
                          <div className="text-center">
                            <span className="font-black block text-base">Inserimento Manuale</span>
                            <span className="text-[11px] text-muted-foreground">Scegli un servizio dal catalogo generale</span>
                          </div>
                        </button>
                        <button 
                          onClick={() => setCreationMode('import')}
                          className="p-8 border-2 border-dashed rounded-3xl flex flex-col items-center gap-4 hover:border-primary hover:bg-primary/5 transition-all group bg-white shadow-sm"
                        >
                          <div className="p-4 bg-slate-100 rounded-2xl group-hover:bg-primary/20 group-hover:text-primary transition-colors">
                            <FileText className="h-8 w-8" />
                          </div>
                          <div className="text-center">
                            <span className="font-black block text-base">Importa da Contratti</span>
                            <span className="text-[11px] text-muted-foreground">Recupera dati da lavori esistenti</span>
                          </div>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6 animate-in fade-in slide-in-from-top-2">
                      <div className="flex items-center justify-between">
                        <Label className="font-black text-lg">Dettagli Scadenza</Label>
                        <Button variant="ghost" size="sm" onClick={() => { setCreationMode(null); setSelectedContractId(null); setSelectedServiceId(null); setServiceSearch(""); }} className="h-7 text-[10px] uppercase font-bold hover:bg-primary/10 hover:text-primary">
                          <ArrowLeft className="h-3 w-3 mr-1" /> Torna alla scelta
                        </Button>
                      </div>

                      {creationMode === 'import' ? (
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label className="text-xs uppercase font-bold text-muted-foreground">1. Seleziona Contratto Attivo</Label>
                            <Select value={selectedContractId || ""} onValueChange={setSelectedContractId}>
                              <SelectTrigger className="bg-white h-11">
                                <SelectValue placeholder="Scegli un protocollo..." />
                              </SelectTrigger>
                              <SelectContent>
                                {clientContracts.map(c => (
                                  <SelectItem key={c.id} value={c.id}>{c.id} - {c.type}</SelectItem>
                                ))}
                                {clientContracts.length === 0 && <p className="p-2 text-xs text-muted-foreground italic">Nessun contratto attivo trovato.</p>}
                              </SelectContent>
                            </Select>
                          </div>

                          {selectedContractId && (
                            <div className="space-y-2 animate-in fade-in">
                              <Label className="text-xs uppercase font-bold text-muted-foreground">2. Servizio da Importare</Label>
                              <Select value={selectedServiceId || ""} onValueChange={(val) => {
                                setSelectedServiceId(val);
                                if (selectedContract) setDeadlineDate(selectedContract.endDate);
                              }}>
                                <SelectTrigger className="bg-white h-11">
                                  <SelectValue placeholder="Scegli servizio dal contratto..." />
                                </SelectTrigger>
                                <SelectContent>
                                  {selectedContract?.items?.map(item => (
                                    <SelectItem key={item.serviceId} value={item.serviceId}>{item.name}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="flex items-center gap-2 mb-1">
                            <div className="p-1.5 bg-primary/10 rounded-md">
                              <Tag className="h-3.5 w-3.5 text-primary" />
                            </div>
                            <Label className="text-xs uppercase font-bold text-muted-foreground">Ricerca Servizio a Catalogo</Label>
                          </div>
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input 
                              placeholder="Filtra per nome servizio o categoria..." 
                              className="pl-9 bg-white h-11 shadow-sm"
                              value={serviceSearch}
                              onChange={(e) => setServiceSearch(e.target.value)}
                            />
                          </div>
                          <ScrollArea className="h-[250px] border rounded-xl p-2 bg-white shadow-sm">
                            <div className="space-y-1">
                              {filteredCatalogServices.map(service => (
                                <button 
                                  key={service.id} 
                                  onClick={() => setSelectedServiceId(service.id)}
                                  className={`w-full flex items-center justify-between p-3 text-sm rounded-lg transition-all text-left border ${selectedServiceId === service.id ? 'bg-primary/10 text-primary border-primary' : 'hover:bg-muted border-transparent'}`}
                                >
                                  <div className="flex flex-col">
                                    <span className="font-bold text-sm">{service.name}</span>
                                    <div className="flex items-center gap-2 mt-0.5">
                                      <span className="text-[9px] text-muted-foreground uppercase font-black">{service.category}</span>
                                      <span className="text-[9px] text-primary font-bold">Val: {service.duration}</span>
                                    </div>
                                  </div>
                                  {selectedServiceId === service.id && <Check className="h-4 w-4" />}
                                </button>
                              ))}
                              {filteredCatalogServices.length === 0 && (
                                <p className="text-center py-6 text-muted-foreground italic text-xs">Nessun servizio corrispondente.</p>
                              )}
                            </div>
                          </ScrollArea>
                        </div>
                      )}

                      {selectedServiceId && (
                        <div className="space-y-6 pt-2 animate-in slide-in-from-bottom-2">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label className="text-xs uppercase font-bold text-muted-foreground">Data Scadenza (Inizio)</Label>
                              <input type="date" value={deadlineDate} onChange={(e) => setDeadlineDate(e.target.value)} className="flex h-11 w-full rounded-xl border border-input bg-white px-3 py-2 text-sm font-bold shadow-sm" />
                            </div>
                            <div className="space-y-2">
                              <Label className="text-xs uppercase font-bold text-muted-foreground">Validità Servizio</Label>
                              <div className="h-11 px-4 py-2 bg-muted/50 rounded-xl border text-sm flex items-center gap-2 font-black text-primary">
                                <Clock className="h-4 w-4" />
                                {selectedServiceDuration || "N/D"}
                              </div>
                            </div>
                          </div>

                          {/* Unified Trainee Management Section */}
                          {isFormationSelected && (
                            <div className="space-y-4 bg-white/50 p-4 rounded-2xl border border-primary/5 shadow-sm">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 text-primary font-black text-[11px] uppercase tracking-widest">
                                  <GraduationCap className="h-4 w-4 text-primary" /> Elenco Corsisti
                                </div>
                                <Button 
                                  variant="default" 
                                  size="sm" 
                                  className="h-8 text-[10px] font-black uppercase tracking-widest shadow-md gap-2" 
                                  onClick={() => setIsTraineeModalOpen(true)}
                                >
                                  <UserPlus className="h-4 w-4" /> Gestisci Partecipanti
                                </Button>
                              </div>

                              <div className="space-y-2">
                                {trainees.map((trainee, idx) => (
                                  <div key={idx} className="flex items-center justify-between px-3 py-2 bg-white rounded-lg border text-xs shadow-sm">
                                    <div className="flex flex-col">
                                      <span className="font-bold">{trainee.name}</span>
                                      <span className="text-[9px] text-muted-foreground uppercase font-black italic">{trainee.jobRole || 'N/D'}</span>
                                    </div>
                                    <Badge variant="secondary" className="h-5 text-[9px] uppercase font-black">{trainee.trainingType || 'Nuova'}</Badge>
                                  </div>
                                ))}
                                {trainees.length === 0 && (
                                  <div className="py-6 text-center text-muted-foreground italic text-[10px] border-2 border-dashed rounded-xl bg-white/50 border-primary/10">
                                    Nessun corsista inserito.
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {selectedServiceId && (
                        <div className="space-y-3 p-5 bg-primary/5 rounded-2xl border border-primary/10 shadow-inner">
                          <div className="flex items-center justify-between">
                            <Label className="text-xs uppercase font-black text-primary flex items-center gap-2">
                              <Layers className="h-4 w-4" /> Numero di Ripetizioni
                            </Label>
                            <Badge className="bg-primary text-white font-black">{repetitions} record</Badge>
                          </div>
                          <Input 
                            type="number" 
                            min="1" 
                            max="24"
                            value={repetitions} 
                            onChange={e => setRepetitions(parseInt(e.target.value) || 1)} 
                            className="bg-white h-11 text-lg font-black text-center" 
                          />
                          <p className="text-[10px] text-muted-foreground italic leading-tight">
                            Il sistema genererà automaticamente {repetitions} movimenti futuri basati sulla validità del servizio ({selectedServiceDuration}).
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <DialogFooter className="p-6 border-t bg-white">
                  <Button variant="ghost" onClick={() => setIsNewDeadlineOpen(false)} className="font-bold">Annulla</Button>
                  <Button 
                    className="px-12 font-black text-base shadow-lg" 
                    onClick={handleCreateDeadline} 
                    disabled={!selectedClientId || !selectedServiceId || !deadlineDate || (isFormationSelected && trainees.length === 0)}
                  >
                    Genera Scadenza
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <div className="p-3 bg-primary/10 rounded-2xl hidden md:block">
              <CalendarDays className="h-8 w-8 text-primary" />
            </div>
          </div>
        </div>

        {/* Unified Trainee Management Modal */}
        <Dialog open={isTraineeModalOpen} onOpenChange={setIsTraineeModalOpen}>
          <DialogContent className="sm:max-w-[800px] h-[85vh] flex flex-col p-0">
            <DialogHeader className="p-6 border-b bg-slate-50">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-xl font-black flex items-center gap-2">
                    <GraduationCap className="h-6 w-6 text-primary" /> Elenco Partecipanti Formazione
                  </DialogTitle>
                  <DialogDescription>Inserisci manualmente o scansiona un documento/elenco.</DialogDescription>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-9 gap-2 border-primary/20 text-primary bg-primary/5 hover:bg-primary/10"
                    onClick={() => setIsImportTraineeOpen(true)}
                  >
                    <PlusCircle className="h-4 w-4" /> Importa da Database
                  </Button>
                  <Button 
                    variant="default" 
                    size="sm" 
                    className="h-9 gap-2 bg-accent hover:bg-accent/90 text-white font-bold"
                    onClick={() => scanInputRef.current?.click()}
                    disabled={isExtracting}
                  >
                    {isExtracting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scan className="h-4 w-4" />}
                    Scansione AI (Foto/PDF)
                  </Button>
                  <input type="file" ref={scanInputRef} className="hidden" accept="image/*,application/pdf" onChange={handleScanDocument} />
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto p-6 bg-slate-50/30">
              <div className="grid grid-cols-1 gap-4">
                {trainees.map((trainee, idx) => (
                  <Card key={idx} className="relative group overflow-hidden border-primary/5 hover:border-primary/20 transition-all shadow-sm">
                    <div className="absolute top-0 left-0 w-1 h-full bg-primary/20 group-hover:bg-primary transition-colors" />
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="absolute top-2 right-2 h-7 w-7 text-destructive hover:bg-destructive/10"
                      onClick={() => removeTraineeFromList(idx)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
                      <div className="space-y-1.5">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground">Nome e Cognome</Label>
                        <Input 
                          placeholder="Mario Rossi" 
                          className="h-9 bg-white font-bold" 
                          value={trainee.name} 
                          onChange={e => updateTraineeInList(idx, 'name', e.target.value)} 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground">Mansione</Label>
                        <Input 
                          placeholder="es. Magazziniere" 
                          className="h-9 bg-white" 
                          value={trainee.jobRole} 
                          onChange={e => updateTraineeInList(idx, 'jobRole', e.target.value)} 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground">Tipologia Formazione</Label>
                        <Select value={trainee.trainingType} onValueChange={v => updateTraineeInList(idx, 'trainingType', v as any)}>
                          <SelectTrigger className="h-9 bg-white font-bold">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="nuova">Nuova Formazione</SelectItem>
                            <SelectItem value="rinnovo">Rinnovo Formazione</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground">Luogo Nascita</Label>
                        <Input 
                          placeholder="Citta..." 
                          className="h-9 bg-white" 
                          value={trainee.birthPlace} 
                          onChange={e => updateTraineeInList(idx, 'birthPlace', e.target.value)} 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground">Data Nascita</Label>
                        <Input 
                          type="date" 
                          className="h-9 bg-white" 
                          value={trainee.birthDate} 
                          onChange={e => updateTraineeInList(idx, 'birthDate', e.target.value)} 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground">Data Assunzione</Label>
                        <Input 
                          type="date" 
                          className="h-9 bg-white" 
                          value={trainee.hireDate} 
                          onChange={e => updateTraineeInList(idx, 'hireDate', e.target.value)} 
                        />
                      </div>
                      <div className="space-y-1.5 lg:col-span-3">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground">Contatti</Label>
                        <div className="flex gap-2">
                          <Input placeholder="Email" className="h-9 bg-white" value={trainee.email} onChange={e => updateTraineeInList(idx, 'email', e.target.value)} />
                          <Input placeholder="Tel" className="h-9 bg-white" value={trainee.phone} onChange={e => updateTraineeInList(idx, 'phone', e.target.value)} />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                
                <Button 
                  variant="outline" 
                  className="h-20 border-2 border-dashed border-primary/20 bg-white hover:bg-primary/5 hover:border-primary transition-all flex flex-col gap-1 rounded-xl"
                  onClick={addTraineeToCurrentList}
                >
                  <PlusCircle className="h-6 w-6 text-primary" />
                  <span className="text-xs font-black uppercase text-primary">Aggiungi Corsista Manualmente</span>
                </Button>
              </div>
            </div>

            <DialogFooter className="p-6 border-t bg-white">
              <div className="flex items-center justify-between w-full">
                <Badge variant="outline" className="h-8 px-4 font-black bg-slate-50 border-primary/10">
                  {trainees.length} Partecipanti Totali
                </Badge>
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => setIsTraineeModalOpen(false)}>Annulla</Button>
                  <Button className="px-10 font-black shadow-lg" onClick={() => setIsTraineeModalOpen(false)}>Conferma ed Esci</Button>
                </div>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Trainee Import Modal */}
        <Dialog open={isImportTraineeOpen} onOpenChange={setIsImportTraineeOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Importa Anagrafica Corsista</DialogTitle>
              <DialogDescription>Seleziona un corsista già presente nel database aziendale.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <ScrollArea className="h-[300px] border rounded-lg p-2">
                <div className="space-y-1">
                  {knownTrainees.map((trainee, idx) => (
                    <button 
                      key={idx} 
                      className="w-full text-left p-3 hover:bg-muted rounded-lg transition-colors border border-transparent hover:border-border"
                      onClick={() => importTrainee(trainee)}
                    >
                      <div className="flex flex-col">
                        <span className="font-bold">{trainee.name}</span>
                        <span className="text-[10px] text-muted-foreground uppercase font-black italic">{trainee.jobRole || 'N/D'}</span>
                      </div>
                    </button>
                  ))}
                  {knownTrainees.length === 0 && (
                    <p className="text-center py-12 text-muted-foreground italic text-sm">Nessun corsista in anagrafica.</p>
                  )}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsImportTraineeOpen(false)}>Annulla</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Search Filters Section */}
        <Card className="shadow-sm border-none bg-white">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Filter className="h-4 w-4" /> Filtri Ricerca Scadenzario
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Descrizione / Corsista</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Cerca attività..." 
                    className="pl-9 h-9 text-xs" 
                    value={filterService}
                    onChange={(e) => setFilterService(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Ragione Sociale Cliente</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Filtra cliente..." 
                    className="pl-9 h-9 text-xs" 
                    value={filterClient}
                    onChange={(e) => setFilterClient(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Consulente Gestore</Label>
                <Select value={filterConsultant} onValueChange={setFilterConsultant}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Tutti i consulenti" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti gli utenti</SelectItem>
                    {consultants.map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Stato Avanzamento</Label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Tutti gli stati" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti gli stati</SelectItem>
                    <SelectItem value="pending">Pendente</SelectItem>
                    <SelectItem value="in_progress">In Corso</SelectItem>
                    <SelectItem value="suspended">Sospeso</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs gap-2 h-8">
                <X className="h-3 w-3" /> Resetta Filtri
              </Button>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="operativo" className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm gap-2">
            <TabsTrigger value="operativo" className="gap-2 px-6 data-[state=active]:bg-primary data-[state=active]:text-white font-bold">
              <Briefcase className="h-4 w-4" /> Scadenze Servizi
            </TabsTrigger>
            <TabsTrigger value="pagamenti" className="gap-2 px-6 data-[state=active]:bg-primary data-[state=active]:text-white font-bold">
              <Wallet className="h-4 w-4" /> Scadenzario Incassi
            </TabsTrigger>
            <TabsTrigger value="contratti" className="gap-2 px-6 data-[state=active]:bg-primary data-[state=active]:text-white font-bold">
              <FileWarning className="h-4 w-4" /> Fine Rapporti
            </TabsTrigger>
          </TabsList>

          <TabsContent value="operativo">
            <Card className="border-none shadow-sm overflow-hidden bg-white">
              <CardHeader className="bg-blue-50/30 border-b">
                <CardTitle className="text-lg flex items-center gap-2 font-black">
                  <Clock className="h-5 w-5 text-blue-600" /> Pipeline Servizi e Lavorazioni
                </CardTitle>
                <CardDescription>Visualizzazione dei servizi in attesa di completamento ordinati per priorità di scadenza.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50">
                      <TableHead className="font-bold h-12">Scadenza</TableHead>
                      <TableHead className="font-bold h-12">Descrizione Servizio</TableHead>
                      <TableHead className="font-bold h-12">Cliente</TableHead>
                      <TableHead className="font-bold h-12">Consulente</TableHead>
                      <TableHead className="font-bold h-12">Protocollo</TableHead>
                      <TableHead className="font-bold h-12 text-center">Stato</TableHead>
                      <TableHead className="text-right font-bold h-12">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredWorkItems.map((item, idx) => {
                      const clientData = clients.find(c => c.id === item.clientId);
                      const isExpired = isBefore(parseISO(item.deadline), startOfDay(new Date()));
                      
                      return (
                        <TableRow key={idx} className="hover:bg-slate-50/30 group">
                          <TableCell className={`font-black text-sm ${isExpired ? 'text-destructive' : 'text-primary'}`}>
                            {format(parseISO(item.deadline), 'dd/MM/yyyy')}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-bold text-sm">{item.name}</span>
                              {item.traineeName && (
                                <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-semibold mt-0.5">
                                  <User className="h-2.5 w-2.5 text-primary" />
                                  Corsista: <span className="text-primary uppercase">{item.traineeName}</span>
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs font-medium">{item.client}</TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-0.5 text-[11px]">
                              {clientData?.assignedUserIds?.map(userId => {
                                const u = users.find(user => user.id === userId);
                                return u ? (
                                  <div key={userId} className="flex items-center gap-1.5">
                                    <User className="h-2.5 w-2.5 text-muted-foreground" />
                                    <span className="font-bold text-slate-700">{u.name}</span>
                                  </div>
                                ) : null;
                              })}
                              {(!clientData?.assignedUserIds || clientData.assignedUserIds.length === 0) && (
                                <span className="italic text-muted-foreground font-normal">Non assegnato</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-[10px] text-muted-foreground font-bold">{item.contractId}</TableCell>
                          <TableCell className="text-center">
                            <Badge variant={item.status === 'in_progress' ? 'default' : item.status === 'suspended' ? 'destructive' : 'outline'} className="uppercase text-[9px] font-black tracking-tighter">
                              {item.status.replace('_', ' ')}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-primary hover:bg-primary/10"
                                onClick={() => handleOpenEdit(item)}
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/10"
                                onClick={() => {
                                  setItemToDelete({ id: item.id, groupId: item.groupId, endDate: item.deadline });
                                  setDeleteModalOpen(true);
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {filteredWorkItems.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} className="h-48 text-center">
                          <div className="flex flex-col items-center gap-2 text-muted-foreground">
                            <Briefcase className="h-8 w-8 opacity-20" />
                            <p className="italic text-sm">Nessuna lavorazione operativa pendente trovata con i filtri attuali.</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pagamenti">
            <Card className="border-none shadow-sm overflow-hidden bg-white">
              <CardHeader className="bg-slate-50/50 border-b">
                <CardTitle className="text-lg flex items-center gap-2 font-black">
                  <Wallet className="h-5 w-5 text-green-600" /> Prossime Rate in Incasso
                </CardTitle>
                <CardDescription>Pianificazione dei pagamenti rateali attivi e monitoraggio dei ritardi.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50">
                      <TableHead className="font-bold h-12">Data Scadenza</TableHead>
                      <TableHead className="font-bold h-12">Cliente</TableHead>
                      <TableHead className="font-bold h-12 text-right">Importo Rata</TableHead>
                      <TableHead className="font-bold h-12">Protocollo Rif.</TableHead>
                      <TableHead className="text-right font-bold h-12">Stato</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paymentDeadlines.map((p, idx) => (
                      <TableRow key={idx} className="hover:bg-slate-50/30">
                        <TableCell className={`font-black ${p.status === 'overdue' ? 'text-destructive' : 'text-slate-700'}`}>
                          {format(parseISO(p.date), 'dd/MM/yyyy')}
                        </TableCell>
                        <TableCell className="text-sm font-bold">{p.client}</TableCell>
                        <TableCell className="text-right font-black text-primary text-base">€{p.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                        <TableCell className="font-mono text-[10px] text-muted-foreground font-bold">{p.contractId}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant={p.status === 'overdue' ? 'destructive' : 'secondary'} className="uppercase text-[9px] font-black">
                            {p.status === 'overdue' ? 'Scaduta' : 'In Arrivo'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                    {paymentDeadlines.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="h-48 text-center text-muted-foreground italic">
                          Nessuna rata di pagamento programmata.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="contratti">
            <Card className="border-none shadow-sm overflow-hidden bg-white">
              <CardHeader className="bg-orange-50/30 border-b">
                <CardTitle className="text-lg flex items-center gap-2 font-black">
                  <FileWarning className="h-5 w-5 text-orange-600" /> Fine Validità Contrattuale
                </CardTitle>
                <CardDescription>Monitoraggio dei contratti prossimi alla scadenza per la pianificazione dei rinnovi.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50">
                      <TableHead className="font-bold h-12">Fine Rapporto</TableHead>
                      <TableHead className="font-bold h-12">Cliente</TableHead>
                      <TableHead className="font-bold h-12">Protocollo</TableHead>
                      <TableHead className="text-right font-bold h-12">Urgenza</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contractExpirations.map((exp) => (
                      <TableRow key={exp.id} className="hover:bg-slate-50/30">
                        <TableCell className="font-black text-orange-600">{format(parseISO(exp.endDate), 'dd/MM/yyyy')}</TableCell>
                        <TableCell className="text-sm font-bold">{exp.client}</TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground font-black">{exp.id}</TableCell>
                        <TableCell className="text-right">
                          {exp.isUrgent ? (
                            <Badge className="bg-orange-600 text-white animate-pulse font-black text-[9px]">RINNOVO URGENTE</Badge>
                          ) : (
                            <Badge variant="outline" className="font-black text-[9px] border-orange-200 text-orange-700 bg-orange-50">STANDARD</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {contractExpirations.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="h-48 text-center text-muted-foreground italic">
                          Nessun contratto in scadenza nei prossimi 60 giorni.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Modal Modifica Scadenza */}
        <Dialog open={editModalOpen} onOpenChange={editModalOpen => { setEditModalOpen(editModalOpen); if(!editModalOpen) setItemToEdit(null); }}>
          <DialogContent className="sm:max-w-[450px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Edit2 className="h-5 w-5 text-primary" /> Modifica Scadenza
              </DialogTitle>
              <DialogDescription>
                Stai modificando il servizio: <span className="font-bold text-slate-900">{itemToEdit?.name}</span>
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase font-bold text-muted-foreground">Data di Scadenza</Label>
                <Input 
                  type="date" 
                  value={editFormData.deadline} 
                  onChange={e => setEditFormData({...editFormData, deadline: e.target.value})} 
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase font-bold text-muted-foreground">Consulente Incaricato</Label>
                <Select value={editFormData.assignedTo} onValueChange={v => setEditFormData({...editFormData, assignedTo: v})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleziona utente..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">Non assegnato</SelectItem>
                    {staffMembers.map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase font-bold text-muted-foreground">Stato Avanzamento</Label>
                <Select value={editFormData.status} onValueChange={v => setEditFormData({...editFormData, status: v as any})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pendente</SelectItem>
                    <SelectItem value="in_progress">In Corso</SelectItem>
                    <SelectItem value="completed">Completata</SelectItem>
                    <SelectItem value="suspended">Sospesa</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {itemToEdit?.isFormation && (
                <div className="pt-4 border-t space-y-4">
                  <Label className="text-xs uppercase font-black text-primary">Anagrafica Corsista</Label>
                  <div className="grid grid-cols-1 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-[10px] uppercase font-bold">Nome e Cognome</Label>
                      <Input 
                        value={editFormData.trainee.name} 
                        onChange={e => setEditFormData({...editFormData, trainee: {...editFormData.trainee, name: e.target.value}})}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[10px] uppercase font-bold">Mansione</Label>
                      <Input 
                        value={editFormData.trainee.jobRole} 
                        onChange={e => setEditFormData({...editFormData, trainee: {...editFormData.trainee, jobRole: e.target.value}})}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[10px] uppercase font-bold">Tipologia Formazione</Label>
                      <Select value={editFormData.trainee.trainingType} onValueChange={v => setEditFormData({...editFormData, trainee: {...editFormData.trainee, trainingType: v as any}})}>
                        <SelectTrigger className="h-9">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="nuova">Nuova Formazione</SelectItem>
                          <SelectItem value="rinnovo">Rinnovo Formazione</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-[10px] uppercase font-bold">Luogo Nascita</Label>
                        <Input 
                          value={editFormData.trainee.birthPlace || ""} 
                          onChange={e => setEditFormData({...editFormData, trainee: {...editFormData.trainee, birthPlace: e.target.value}})}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[10px] uppercase font-bold">Data Nascita</Label>
                        <Input 
                          type="date"
                          value={editFormData.trainee.birthDate || ""} 
                          onChange={e => setEditFormData({...editFormData, trainee: {...editFormData.trainee, birthDate: e.target.value}})}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setEditModalOpen(false)}>Annulla</Button>
              <Button onClick={handleUpdateDeadline} className="font-bold">Salva Modifiche</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Eliminazione Intelligente */}
        <AlertDialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
          <AlertDialogContent className="sm:max-w-[500px]">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2 text-destructive font-black">
                <AlertTriangle className="h-5 w-5" /> Gestione Eliminazione Scadenze
              </AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-4 pt-2 text-slate-700 text-sm">
                  <p>Hai selezionato una scadenza programmata. Scegli come desideri procedere con l'eliminazione:</p>
                  {itemToDelete?.groupId && (
                    <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 text-[11px] text-amber-800 leading-relaxed shadow-sm">
                      <strong>Nota Informativa:</strong> Questo movimento fa parte di una serie di ripetizioni generate automaticamente. L'eliminazione a catena pulirà lo scadenzario futuro per questo servizio.
                    </div>
                  )}
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            
            <div className="grid grid-cols-1 gap-3 mt-4">
              <Button 
                variant="outline" 
                className="justify-start h-auto py-4 px-5 flex flex-col items-start gap-1 rounded-xl hover:bg-slate-50 transition-all"
                onClick={handleDeleteSingle}
              >
                <span className="font-black text-sm">Elimina Solo Questo Movimento</span>
                <span className="text-[10px] text-muted-foreground">Rimuove esclusivamente la data selezionata dello scadenzario.</span>
              </Button>

              {itemToDelete?.groupId && (
                <Button 
                  variant="destructive" 
                  className="justify-start h-auto py-4 px-5 flex flex-col items-start gap-1 rounded-xl shadow-md transition-all"
                  onClick={handleDeleteFuture}
                >
                  <span className="font-black text-sm">Elimina Questo e Tutti i Futuri</span>
                  <span className="text-[10px] text-white/80">Rimuove l'intera catena di scadenze a partire da questa data.</span>
                </Button>
              )}
            </div>

            <AlertDialogFooter className="mt-6 border-t pt-4">
              <AlertDialogCancel onClick={() => setDeleteModalOpen(false)} className="font-bold">Annulla Operazione</AlertDialogCancel>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
