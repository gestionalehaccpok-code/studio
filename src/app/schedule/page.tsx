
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
import { useNotifications } from "@/lib/contexts/NotificationsContext";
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
  ClipboardList
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Contract, ContractLineItem } from "@/lib/types";
import { useRouter } from "next/navigation";

export default function ScadenzarioPage() {
  const { jobs, addJob, updateJob } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices } = useServices();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  
  const [isMounted, setIsMounted] = useState(false);

  // Filter States
  const [searchClient, setSearchClient] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Modal Wizard State
  const [isNewDeadlineOpen, setIsNewDeadlineOpen] = useState(false);
  const [wizardStep, setStep] = useState(1);
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [clientSearch, setClientSearch] = useState("");
  const [schedulingMode, setSchedulingMode] = useState<"manual" | "import" | null>(null);
  
  // Manual Entry State
  const [manualTask, setManualTask] = useState({
    name: "",
    date: format(new Date(), 'yyyy-MM-dd'),
    category: "Generale"
  });

  // Import Entry State
  const [selectedContractId, setSelectedContractId] = useState<string>("");
  const [importDeadlines, setImportDeadlines] = useState<Record<number, string>>({});
  const [selectedItems, setSelectedItems] = useState<number[]>([]);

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
      const client = accessibleClients.find(c => c.id === job.clientId);
      if (!client) return;

      if (job.items) {
        job.items.forEach((item, index) => {
          if (!item.plannedDeadline) return; // Se non ha scadenza, non va nello scadenzario
          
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
  }, [jobs, accessibleClients, currentUserProfile, isMounted]);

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

  const clientContracts = useMemo(() => {
    if (!selectedClientId) return [];
    return jobs.filter(j => j.clientId === selectedClientId && j.status !== 'scheduled' && j.status !== 'archived');
  }, [jobs, selectedClientId]);

  const resetWizard = () => {
    setStep(1);
    setSelectedClientId("");
    setClientSearch("");
    setSchedulingMode(null);
    setManualTask({ name: "", date: format(new Date(), 'yyyy-MM-dd'), category: "Generale" });
    setSelectedContractId("");
    setImportDeadlines({});
    setSelectedItems([]);
  };

  const handleSaveManual = () => {
    if (!selectedClientId || !manualTask.name || !currentUserProfile) return;

    const newJob: Contract = {
      id: `SCD-${Date.now()}`,
      clientId: selectedClientId,
      title: `Scadenza: ${manualTask.name}`,
      status: 'scheduled',
      type: 'manutenzione',
      startDate: format(new Date(), 'yyyy-MM-dd'),
      value: 0,
      clauses: [],
      createdBy: currentUserProfile.id,
      items: [{
        serviceId: 'MANUAL',
        name: manualTask.name,
        qty: 1,
        price: 0,
        taxRate: 22,
        status: 'pending',
        plannedDeadline: manualTask.date
      }]
    };

    addJob(newJob);
    toast({ title: "Scadenza Salvata", description: "L'attività è stata inserita nello scadenzario." });
    setIsNewDeadlineOpen(false);
    resetWizard();
  };

  const handleSaveImport = () => {
    if (!selectedClientId || !selectedContractId || selectedItems.length === 0 || !currentUserProfile) return;

    const sourceContract = jobs.find(j => j.id === selectedContractId);
    if (!sourceContract || !sourceContract.items) return;

    const itemsToSchedule: ContractLineItem[] = selectedItems.map(idx => {
      const item = sourceContract.items![idx];
      return {
        ...item,
        status: 'pending',
        plannedDeadline: importDeadlines[idx]
      };
    }).filter(i => i.plannedDeadline); // Solo quelli con scadenza impostata

    if (itemsToSchedule.length === 0) {
      toast({ title: "Attenzione", description: "Imposta almeno una data di scadenza.", variant: "destructive" });
      return;
    }

    const newJob: Contract = {
      id: `SCD-IMP-${Date.now()}`,
      clientId: selectedClientId,
      title: `Programmazione da ${sourceContract.id}`,
      status: 'scheduled',
      type: sourceContract.type,
      startDate: format(new Date(), 'yyyy-MM-dd'),
      value: 0,
      clauses: [],
      createdBy: currentUserProfile.id,
      items: itemsToSchedule
    };

    addJob(newJob);
    toast({ title: "Pianificazione Completata", description: `Importati ${selectedItems.length} servizi dal contratto.` });
    setIsNewDeadlineOpen(false);
    resetWizard();
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Scadenzario Centrale</h1><p className="text-muted-foreground font-medium">Monitoraggio delle scadenze operative per i clienti assegnati.</p></div>
          {isAdminOrOffice && (
            <Button className="rounded-xl shadow-lg h-11 px-6 gap-2" onClick={() => setIsNewDeadlineOpen(true)}>
              <PlusCircle className="h-5 w-5" /> Nuova Scadenza
            </Button>
          )}
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 items-end">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Ragione Sociale</Label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Filtra Cliente..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" value={searchClient} onChange={e=>setSearchClient(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Andamento</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutti" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le scadenze</SelectItem>
                  <SelectItem value="pending">In Attesa</SelectItem>
                  <SelectItem value="in_progress">In Corso</SelectItem>
                  <SelectItem value="completed">Eseguito</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Dal</Label>
              <Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Al</Label>
              <Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" />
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
                <TableRow className="bg-slate-50/50">
                  <TableHead className="font-bold uppercase text-[10px] pl-6">Scadenza</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Stato</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Prestazione</TableHead>
                  <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item) => (
                  <TableRow key={item.uniqueId} className="hover:bg-slate-50/50 group">
                    <TableCell className="pl-6">
                      <div className="flex flex-col">
                        <span className="font-black text-sm text-primary">{format(parseISO(item.deadline), 'dd/MM/yyyy')}</span>
                        <span className="text-[9px] uppercase font-bold text-slate-400">Rif. {item.jobId}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {item.status === 'completed' ? <Badge className="bg-green-600 uppercase text-[9px] font-black">Eseguito</Badge> : 
                       item.status === 'in_progress' ? <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50 uppercase text-[9px] font-black">In Corso</Badge> : 
                       <Badge variant="outline" className="text-slate-500 uppercase text-[9px] font-black">In Attesa</Badge>}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-bold text-sm text-slate-700">{item.clientName}</span>
                        <span className="text-[9px] font-black text-muted-foreground uppercase">{item.clientCity} ({item.clientProvince})</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-bold text-slate-600">{item.serviceName}</TableCell>
                    <TableCell className="text-right pr-6">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => router.push(`/contracts?id=${item.jobId}`)} title="Vai al contratto">
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredItems.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-48 text-center text-muted-foreground italic">Nessuna scadenza trovata per i criteri selezionati.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        
        {/* Modal Nuova Scadenza (Wizard) */}
        <Dialog open={isNewDeadlineOpen} onOpenChange={(o) => { setIsNewDeadlineOpen(o); if(!o) resetWizard(); }}>
          <DialogContent className="sm:max-w-[800px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl"><Calendar className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Pianificazione Attività</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-primary tracking-widest">Step {wizardStep} di 3</p>
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto p-10 bg-slate-50/30">
              {wizardStep === 1 && (
                <div className="space-y-6">
                  <Label className="text-[11px] uppercase font-black text-slate-500">1. Identificazione Committente</Label>
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                      placeholder="Cerca tra i tuoi clienti..." 
                      className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" 
                      value={clientSearch} 
                      onChange={e => setClientSearch(e.target.value)} 
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {accessibleClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                      <div 
                        key={c.id} 
                        className={cn(
                          "p-6 rounded-3xl border-2 transition-all flex items-center justify-between bg-white cursor-pointer", 
                          selectedClientId === c.id ? "border-primary shadow-xl ring-2 ring-primary/10" : "border-transparent shadow-sm hover:border-slate-200"
                        )} 
                        onClick={() => { setSelectedClientId(c.id); setStep(2); }}
                      >
                        <div className="flex items-center gap-4">
                          <Building2 className="h-6 w-6 text-slate-400" />
                          <div>
                            <p className="font-black text-slate-800 uppercase tracking-tight">{c.name}</p>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase">{c.city}</p>
                          </div>
                        </div>
                        {selectedClientId === c.id && <Check className="h-5 w-5 text-primary" />}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {wizardStep === 2 && (
                <div className="space-y-10 py-10">
                  <div className="text-center space-y-2">
                    <h3 className="text-2xl font-black">Come vuoi procedere?</h3>
                    <p className="text-muted-foreground font-medium">Scegli la modalità di inserimento per {clients.find(c=>c.id===selectedClientId)?.name}</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <Card 
                      className={cn(
                        "p-10 rounded-[2.5rem] border-4 cursor-pointer transition-all hover:scale-105 shadow-xl",
                        schedulingMode === 'manual' ? "border-primary bg-primary/5" : "border-transparent bg-white"
                      )}
                      onClick={() => { setSchedulingMode('manual'); setStep(3); }}
                    >
                      <div className="flex flex-col items-center text-center space-y-4">
                        <div className="p-5 bg-blue-100 text-blue-600 rounded-3xl"><ListChecks className="h-10 w-10" /></div>
                        <h4 className="text-xl font-black uppercase">Inserimento Manuale</h4>
                        <p className="text-xs text-muted-foreground font-medium leading-relaxed">Crea una singola scadenza specifica o un'attività spot.</p>
                      </div>
                    </Card>
                    <Card 
                      className={cn(
                        "p-10 rounded-[2.5rem] border-4 cursor-pointer transition-all hover:scale-105 shadow-xl",
                        schedulingMode === 'import' ? "border-primary bg-primary/5" : "border-transparent bg-white"
                      )}
                      onClick={() => { setSchedulingMode('import'); setStep(3); }}
                    >
                      <div className="flex flex-col items-center text-center space-y-4">
                        <div className="p-5 bg-purple-100 text-purple-600 rounded-3xl"><FileText className="h-10 w-10" /></div>
                        <h4 className="text-xl font-black uppercase">Importa da Contratto</h4>
                        <p className="text-xs text-muted-foreground font-medium leading-relaxed">Pianifica le scadenze partendo dai servizi già acquistati.</p>
                      </div>
                    </Card>
                  </div>
                </div>
              )}

              {wizardStep === 3 && schedulingMode === 'manual' && (
                <div className="space-y-8 max-w-xl mx-auto">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Descrizione Attività</Label>
                    <Input 
                      placeholder="es. Verifica semestrale antincendio..." 
                      className="h-12 rounded-xl bg-white border-none shadow-lg text-lg font-bold"
                      value={manualTask.name}
                      onChange={e => setManualTask({...manualTask, name: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Data Scadenza</Label>
                    <Input 
                      type="date" 
                      className="h-12 rounded-xl bg-white border-none shadow-lg font-bold"
                      value={manualTask.date}
                      onChange={e => setManualTask({...manualTask, date: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Categoria</Label>
                    <Select value={manualTask.category} onValueChange={v => setManualTask({...manualTask, category: v})}>
                      <SelectTrigger className="h-12 rounded-xl bg-white border-none shadow-lg font-bold">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {['HACCP', 'Sicurezza', 'Formazione', 'Generale'].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {wizardStep === 3 && schedulingMode === 'import' && (
                <div className="space-y-8">
                  {!selectedContractId ? (
                    <div className="space-y-4">
                      <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Seleziona Contratto Sorgente</Label>
                      <div className="grid gap-4">
                        {clientContracts.map(contract => (
                          <Card 
                            key={contract.id} 
                            className="p-6 cursor-pointer hover:ring-2 ring-primary/20 transition-all shadow-sm border-none bg-white flex items-center justify-between"
                            onClick={() => setSelectedContractId(contract.id)}
                          >
                            <div className="flex items-center gap-4">
                              <div className="p-3 bg-slate-100 rounded-xl"><Briefcase className="h-6 w-6 text-slate-500" /></div>
                              <div>
                                <p className="font-black text-slate-800 uppercase tracking-tight">{contract.id}</p>
                                <p className="text-[10px] font-bold text-muted-foreground uppercase">{contract.title} • {contract.items?.length || 0} Servizi</p>
                              </div>
                            </div>
                            <ArrowRight className="h-5 w-5 text-slate-300" />
                          </Card>
                        ))}
                        {clientContracts.length === 0 && (
                          <div className="p-10 text-center bg-slate-100 rounded-3xl border-2 border-dashed">
                            <p className="text-sm font-bold text-slate-400">Nessun contratto attivo trovato per questo cliente.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border">
                        <div className="flex items-center gap-3">
                          <Button variant="ghost" size="icon" onClick={() => setSelectedContractId("")} className="h-8 w-8"><X className="h-4 w-4" /></Button>
                          <span className="font-black text-sm uppercase">Pianificazione da: {selectedContractId}</span>
                        </div>
                        <Badge variant="outline" className="font-bold">{selectedItems.length} Selezionati</Badge>
                      </div>

                      <div className="grid gap-4">
                        {jobs.find(j=>j.id===selectedContractId)?.items?.map((item, idx) => (
                          <Card key={idx} className={cn(
                            "p-5 border-2 transition-all bg-white",
                            selectedItems.includes(idx) ? "border-primary shadow-md" : "border-transparent shadow-sm"
                          )}>
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                              <div className="flex items-center gap-4">
                                <Checkbox 
                                  id={`item-${idx}`} 
                                  checked={selectedItems.includes(idx)} 
                                  onCheckedChange={(checked) => {
                                    if(checked) setSelectedItems([...selectedItems, idx]);
                                    else setSelectedItems(selectedItems.filter(i => i !== idx));
                                  }} 
                                />
                                <div>
                                  <Label htmlFor={`item-${idx}`} className="font-black text-sm uppercase cursor-pointer text-slate-700">{item.name}</Label>
                                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Quantità: {item.qty}</p>
                                </div>
                              </div>
                              {selectedItems.includes(idx) && (
                                <div className="flex flex-col gap-1.5 animate-in slide-in-from-right-2">
                                  <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Imposta Data Scadenza</Label>
                                  <Input 
                                    type="date" 
                                    className="h-10 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-xs" 
                                    value={importDeadlines[idx] || ""}
                                    onChange={e => setImportDeadlines({...importDeadlines, [idx]: e.target.value})}
                                  />
                                </div>
                              )}
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-xl px-8" onClick={() => { if(wizardStep > 1) setStep(wizardStep - 1); else setIsNewDeadlineOpen(false); }}>
                {wizardStep === 1 ? "Annulla" : "Indietro"}
              </Button>
              {wizardStep === 3 && (
                <Button 
                  onClick={schedulingMode === 'manual' ? handleSaveManual : handleSaveImport}
                  disabled={schedulingMode === 'import' && (!selectedContractId || selectedItems.length === 0)}
                  className="font-black px-12 rounded-xl h-12 shadow-lg shadow-primary/20 bg-primary text-white hover:bg-primary/90"
                >
                  Salva Programmazione
                </Button>
              )}
              {wizardStep < 3 && selectedClientId && wizardStep !== 2 && (
                <Button onClick={() => setStep(wizardStep + 1)} className="font-black px-12 rounded-xl h-12 gap-2">
                  Prosegui <ArrowRight className="h-4 w-4" />
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
