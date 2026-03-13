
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
  MapPin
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
import { Contract, TraineeInfo } from "@/lib/types";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { useRouter } from "next/navigation";

export default function ScadenzarioPage() {
  const { jobs, addJob, updateJob, deleteJob, isLoading: isLoadingJobs } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, inspectionSettings } = useServices();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  
  const [isMounted, setIsMounted] = useState(false);
  const [now, setNow] = useState<Date | null>(null);

  const [searchClient, setSearchClient] = useState("");
  const [searchService, setSearchService] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [consultantFilter, setConsultantFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [dateTo, setDateTo] = useState(format(addMonths(new Date(), 3), 'yyyy-MM-dd'));

  const [viewingContractId, setViewingContractId] = useState<string | null>(null);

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

  const [deadlineTrainees, setDeadlineTrainees] = useState<TraineeInfo[]>([]);
  const [traineePool, setTraineePool] = useState<TraineeInfo[]>([]); // Pool per riuso anagrafiche
  const [isAddTraineeOpen, setIsAddTraineeOpen] = useState(false);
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
        matchesDate = isWithinInterval(itemDate, { start, end });
      } catch (e) { matchesDate = true; }

      return matchesClient && matchesService && matchesStatus && matchesDate;
    }).sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [allPendingItems, searchClient, searchService, statusFilter, dateFrom, dateTo]);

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
        toast({ title: "AI: Estrazione Completata", description: `Rilevati ${trainees.length} corsisti.` });
      } catch (err) {
        toast({ title: "Errore Estrazione", description: "L'AI non è riuscita ad analizzare il documento.", variant: "destructive" });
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
        items: [{ serviceId: deadlineSubjectId || 'manual', name: deadlineSubjectName, qty: 1, price: deadlinePrice, taxRate: 22, status: 'pending', trainees: deadlineTrainees }],
        clauses: [],
        createdBy: currentUserProfile.id
      };
      addJob(newJob);
    }
    setIsNewDeadlineOpen(false);
    resetDeadlineForm();
    toast({ title: "Scadenze Registrate" });
  };

  const resetDeadlineForm = () => {
    setSelectedClientId(""); setDeadlineSubjectId(""); setDeadlineSubjectName(""); setDeadlineType("servizio");
    setDeadlineDate(format(new Date(), 'yyyy-MM-dd')); setDeadlinePrice(0); setRepetitions(2); setRepeatInterval(12);
    setDeadlineTrainees([]); setTraineePool([]);
  };

  const formatDateSafe = (dateStr?: string) => {
    if (!dateStr) return '—';
    try { return format(parseISO(dateStr), 'dd/MM/yyyy'); } catch (e) { return '—'; }
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Scadenzario Centrale</h1>
            <p className="text-muted-foreground font-medium">Monitoraggio delle scadenze operative per i clienti assegnati.</p>
          </div>
          <Button className="rounded-xl shadow-lg" onClick={() => setIsNewDeadlineOpen(true)}><Plus className="h-4 w-4" /> Nuova Scadenza</Button>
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
              <TableHeader><TableRow className="bg-slate-50"><TableHead className="font-black uppercase text-[10px] pl-6">Data</TableHead><TableHead className="font-black uppercase text-[10px]">Cliente</TableHead><TableHead className="font-black uppercase text-[10px]">Servizio</TableHead><TableHead className="font-black uppercase text-[10px]">Stato</TableHead><TableHead className="text-right font-black uppercase text-[10px] pr-6">Azioni</TableHead></TableRow></TableHeader>
              <TableBody>
                {isLoadingJobs ? <TableRow><TableCell colSpan={5} className="h-32 text-center">Caricamento...</TableCell></TableRow> : filteredItems.map((item, idx) => (
                  <TableRow key={idx} className="hover:bg-slate-50 transition-colors group">
                    <TableCell className="pl-6 font-black text-sm text-slate-800">{formatDateSafe(item.deadline)}</TableCell>
                    <TableCell className="font-bold text-sm text-slate-700">{item.clientName}</TableCell>
                    <TableCell className="font-medium text-xs text-slate-600">{item.serviceName}</TableCell>
                    <TableCell><Badge variant="outline" className="uppercase text-[9px] font-black">{item.status}</Badge></TableCell>
                    <TableCell className="text-right pr-6"><Button variant="ghost" size="icon" onClick={()=>setViewingContractId(item.jobId)}><ChevronRight className="h-4 w-4" /></Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Modal Nuova Scadenza */}
        <Dialog open={isNewDeadlineOpen} onOpenChange={setIsNewDeadlineOpen}>
          <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col p-0">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <DialogTitle className="text-xl font-black">Programma Nuova Scadenza</DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-8 space-y-8">
              <div className="space-y-4">
                <Label className="text-[10px] uppercase font-black">1. Cliente</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Cerca cliente..." value={clientSearch} onChange={e=>setClientSearch(e.target.value)} className="pl-10" />
                </div>
                <ScrollArea className="h-40 border rounded-xl p-2 bg-white">
                  {clients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                    <div key={c.id} className={cn("p-2 rounded-lg cursor-pointer mb-1 text-sm font-bold flex justify-between items-center", selectedClientId === c.id ? "bg-primary text-white" : "hover:bg-slate-50")} onClick={()=>setSelectedClientId(c.id)}>
                      {c.name} {selectedClientId === c.id && <Check className="h-4 w-4" />}
                    </div>
                  ))}
                </ScrollArea>
              </div>

              <div className="grid grid-cols-2 gap-6 pt-4 border-t">
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black">2. Tipologia</Label>
                  <Select value={deadlineType} onValueChange={(v:any)=>setDeadlineType(v)}>
                    <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="servizio">Servizio Catalogo</SelectItem><SelectItem value="campionamento">Campionamento Tecnico</SelectItem></SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black">3. Prestazione</Label>
                  <Select value={deadlineSubjectId} onValueChange={(v)=>{setDeadlineSubjectId(v); setDeadlineSubjectName(catalogServices.find(s=>s.id===v)?.name || ""); setDeadlinePrice(catalogServices.find(s=>s.id===v)?.price || 0)}}>
                    <SelectTrigger className="rounded-xl"><SelectValue placeholder="Scegli..." /></SelectTrigger>
                    <SelectContent>
                      {catalogServices.filter(s => (deadlineType === 'servizio' ? s.type !== 'visita ispettiva' : s.type === 'visita ispettiva')).map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 pt-4 border-t">
                <div className="space-y-2"><Label className="text-[10px] uppercase font-black">4. Prima Scadenza</Label><Input type="date" value={deadlineDate} onChange={e=>setDeadlineDate(e.target.value)} className="rounded-xl" /></div>
                <div className="space-y-2"><Label className="text-[10px] uppercase font-black">5. Prezzo Prestazione (€)</Label><Input type="number" value={deadlinePrice} onChange={e=>setDeadlinePrice(parseFloat(e.target.value))} className="rounded-xl" /></div>
              </div>

              <div className="grid grid-cols-2 gap-6 pt-4 border-t">
                <div className="space-y-2"><Label className="text-[10px] uppercase font-black">6. Ripetizioni (N. Volte)</Label><Input type="number" value={repetitions} onChange={e=>setRepetitions(parseInt(e.target.value))} className="rounded-xl" /></div>
                <div className="space-y-2"><Label className="text-[10px] uppercase font-black">7. Intervallo (Mesi)</Label><Input type="number" value={repeatInterval} onChange={e=>setRepeatInterval(parseInt(e.target.value))} className="rounded-xl" /></div>
              </div>

              {deadlineSubjectId && catalogServices.find(s=>s.id===deadlineSubjectId)?.type === 'formazione' && (
                <div className="pt-6 border-t space-y-4">
                  <div className="flex justify-between items-center">
                    <Label className="text-[10px] uppercase font-black text-primary">8. Gestione Corsisti</Label>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="h-8 text-[10px] font-bold" onClick={() => traineeFileInputRef.current?.click()} disabled={isExtractingTrainees}>
                        {isExtractingTrainees ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />} AI Scan
                      </Button>
                      <Button size="sm" className="h-8 text-[10px] font-bold" onClick={() => setIsAddTraineeOpen(true)}>Aggiungi</Button>
                      <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*" onChange={handleExtractTrainees} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {deadlineTrainees.map((t, idx) => (
                      <div key={idx} className="bg-slate-50 p-2 rounded-lg border text-xs flex justify-between items-center font-medium">
                        {t.name} <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={()=>setDeadlineTrainees(deadlineTrainees.filter((_, i)=>i!==idx))}><Trash2 className="h-3 w-3" /></Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <DialogFooter className="p-6 border-t bg-slate-50/50">
              <Button variant="ghost" onClick={()=>setIsNewDeadlineOpen(false)}>Annulla</Button>
              <Button onClick={handleSaveManualDeadline} className="font-black px-8 rounded-xl" disabled={!selectedClientId || !deadlineSubjectId}>Conferma Pianificazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Aggiungi Partecipante Corso (Schedule) */}
        <Dialog open={isAddTraineeOpen} onOpenChange={setIsAddTraineeOpen}>
          <DialogContent className="sm:max-w-[550px] rounded-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl font-black"><UserPlus className="h-5 w-5 text-primary" /> Aggiungi Partecipante Corso</DialogTitle>
            </DialogHeader>
            <div className="grid gap-6 py-4">
              {traineePool.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Nominativi già inseriti</Label>
                  <div className="flex flex-wrap gap-2 p-3 bg-slate-50 rounded-xl border border-dashed">
                    {traineePool.map((t, idx) => (
                      <Badge 
                        key={idx} 
                        variant="outline" 
                        className="cursor-pointer hover:bg-primary hover:text-white transition-colors bg-white font-bold py-1 px-3"
                        onClick={() => setNewTrainee({...t})}
                      >
                        {t.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Nominativo Completo</Label>
                <Input value={newTrainee.name} onChange={e => setNewTrainee({...newTrainee, name: e.target.value})} placeholder="Nome e Cognome" className="h-10 rounded-xl" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Luogo di Nascita</Label>
                  <Input value={newTrainee.birthPlace} onChange={e => setNewTrainee({...newTrainee, birthPlace: e.target.value})} placeholder="Comune" className="h-10 rounded-xl" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Data di Nascita</Label>
                  <Input type="date" value={newTrainee.birthDate} onChange={e => setNewTrainee({...newTrainee, birthDate: e.target.value})} className="h-10 rounded-xl" />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Ruolo Aziendale</Label>
                <Input value={newTrainee.jobRole} onChange={e => setNewTrainee({...newTrainee, jobRole: e.target.value})} placeholder="es. Operaio, Impiegato, RSPP..." className="h-10 rounded-xl" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Email</Label>
                  <Input type="email" value={newTrainee.email} onChange={e => setNewTrainee({...newTrainee, email: e.target.value})} placeholder="nome@mail.it" className="h-10 rounded-xl" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Recapito Telefonico</Label>
                  <Input value={newTrainee.phone} onChange={e => setNewTrainee({...newTrainee, phone: e.target.value})} placeholder="Cellulare" className="h-10 rounded-xl" />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsAddTraineeOpen(false)}>Annulla</Button>
              <Button 
                onClick={() => { 
                  if(newTrainee.name) { 
                    const traineeWithId = {...newTrainee, id: `TRN-${Date.now()}`};
                    setDeadlineTrainees([...deadlineTrainees, traineeWithId]); 
                    if (!traineePool.some(t => t.name.toLowerCase() === newTrainee.name.toLowerCase())) {
                      setTraineePool(prev => [...prev, traineeWithId]);
                    }
                    setNewTrainee({name:"", birthPlace:"", birthDate:"", jobRole:"", hireDate:"", phone:"", email:""}); 
                    setIsAddTraineeOpen(false); 
                  } 
                }} 
                className="font-black px-8 rounded-xl"
              >
                Registra Corsista
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Scadenza */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[900px] h-[85vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <DialogTitle className="text-xl font-black">Dettaglio Attività Programmata</DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-8">
              {(() => {
                const contract = jobs.find(j => j.id === viewingContractId);
                const client = clients.find(c => c.id === contract?.clientId);
                return (
                  <div className="space-y-8">
                    <div className="grid grid-cols-2 gap-8 border-b pb-6">
                      <div className="space-y-1">
                        <Label className="text-[10px] uppercase font-black text-primary">Committente</Label>
                        <p className="text-lg font-black text-slate-800">{client?.name}</p>
                        <p className="text-xs text-slate-500">{client?.address}, {client?.city}</p>
                      </div>
                      <div className="text-right space-y-1">
                        <Label className="text-[10px] uppercase font-black text-primary">Protocollo Rif.</Label>
                        <p className="font-mono text-sm font-bold">{contract?.id}</p>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <h3 className="font-black text-sm uppercase text-slate-500 tracking-widest">Dettaglio Prestazioni</h3>
                      {contract?.items?.map((item, idx) => {
                        const isTraining = catalogServices.find(s => s.id === item.serviceId)?.type === 'formazione';
                        return (
                          <div key={idx} className="p-6 border rounded-2xl bg-white shadow-sm space-y-6">
                            <div className="flex justify-between items-center">
                              <div className="flex items-center gap-3">
                                {isTraining ? <GraduationCap className="h-6 w-6 text-primary" /> : <Briefcase className="h-6 w-6 text-primary" />}
                                <span className="text-lg font-black text-slate-800">{item.name}</span>
                              </div>
                              <Badge className="uppercase text-[10px] font-black">{item.status || 'pendente'}</Badge>
                            </div>

                            {isTraining && item.trainees && item.trainees.length > 0 ? (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                                {item.trainees.map((t, tIdx) => (
                                  <div key={tIdx} className="p-4 bg-slate-50 rounded-xl border flex flex-col gap-2">
                                    <div className="flex items-center justify-between">
                                      <span className="font-black text-sm text-slate-700">{t.name}</span>
                                      {t.jobRole && <Badge variant="secondary" className="text-[8px] font-bold uppercase">{t.jobRole}</Badge>}
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-[10px] text-muted-foreground border-t pt-2">
                                      <div className="flex items-center gap-1.5"><Calendar className="h-2.5 w-2.5" /> {formatDateSafe(t.birthDate)}</div>
                                      <div className="flex items-center gap-1.5"><MapPin className="h-2.5 w-2.5" /> {t.birthPlace || '—'}</div>
                                      <div className="flex items-center gap-1.5"><Mail className="h-2.5 w-2.5" /> {t.email || '—'}</div>
                                      <div className="flex items-center gap-1.5"><Phone className="h-2.5 w-2.5" /> {t.phone || '—'}</div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="p-4 bg-slate-50 rounded-xl border italic text-xs text-slate-600">
                                {item.assignmentNotes || "Nessun dettaglio operativo aggiuntivo."}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
            <DialogFooter className="p-6 border-t bg-slate-50/50">
              <Button onClick={()=>setViewingContractId(null)} className="px-8 font-black rounded-xl">Torna allo Scadenzario</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
