"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Plus, Search, Wand2, Check, Trash2, Euro, PenTool, Wallet, Receipt, Eye, Upload, PlusCircle, FileCheck, MessageSquare, Send, Building2, History, Briefcase, Filter, X, Archive, ArchiveRestore, Loader2, FileDown, FileText, AlertCircle, Info, Paperclip, GraduationCap, Calendar, Fingerprint, UserPlus, Users, ArrowLeft, LayoutGrid, ShieldCheck, ClipboardList, Scan, AlertTriangle, Layers, Settings2 } from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { suggestContractClauses } from "@/ai/flows/ai-contract-clause-suggester";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { addMonths, format, parseISO, isBefore } from "date-fns";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Contract, Client, PaymentStatus, Installment, PaymentEntry, ContractLineItem, SuspensionInfo, TraineeInfo } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients as useClientsV2 } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import ClientForm from "@/components/clients/ClientForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { downloadPdf } from "@/lib/pdf-export";
import { cn } from "@/lib/utils";

interface ServiceConfig {
  qty: number;
  price: number;
  taxRate: number;
  trainees: TraineeInfo[];
}

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob, deleteJob } = useJobs();
  const { clients: allClients, addClient } = useClientsV2();
  const { services: catalogServices, categories: catalogCategories } = useServices();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const { addNotification } = useNotifications();

  // Filters state
  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [workFilter, setWorkFilter] = useState<string>("all");

  // Viewing state
  const [viewingContract, setViewingContract] = useState<Contract | null>(null);

  const [isSuggesting, setIsSuggesting] = useState(false);
  const [aiContext, setAiContext] = useState("");
  const [isMounted, setIsMounted] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const calculateJobProgress = (items?: ContractLineItem[]) => {
    if (!items || items.length === 0) return 0;
    const points = items.reduce((acc, item) => {
      if (item.status === 'completed') return acc + 1;
      if (item.status === 'in_progress') return acc + 0.5;
      return acc;
    }, 0);
    return Math.round((points / items.length) * 100);
  };

  // Filtro Contratti per Competenza
  const filteredAcquisitiJobs = useMemo(() => {
    if (!currentUserProfile) return [];
    
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    return allJobs.filter(job => {
      if (job.status !== 'active') return false;
      
      // Controllo permessi di visualizzazione
      let hasAccess = false;
      if (role === 'superadmin' || role === 'ufficio') hasAccess = true;
      else if (role === 'capo area') hasAccess = [myId, ...managedIds].includes(job.createdBy || "");
      else hasAccess = job.createdBy === myId;

      if (!hasAccess) return false;

      // Filtri testuali/stato
      const client = allClients.find(c => c.id === job.clientId);
      const matchesProtocol = job.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const matchesClient = client?.name.toLowerCase().includes(clientFilter.toLowerCase());
      const matchesPayment = paymentFilter === "all" || job.paymentStatus === paymentFilter;
      const progress = calculateJobProgress(job.items);
      let matchesWork = true;
      if (workFilter === "completed") matchesWork = progress === 100;
      else if (workFilter === "in_progress") matchesWork = progress > 0 && progress < 100;
      else if (workFilter === "pending") matchesWork = progress === 0;

      return matchesProtocol && matchesClient && matchesPayment && matchesWork;
    });
  }, [allJobs, currentUserProfile, allClients, protocolFilter, clientFilter, paymentFilter, workFilter]);

  const accessibleClients = useMemo(() => {
    if (!currentUserProfile) return [];
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    if (role === 'superadmin' || role === 'ufficio') return allClients;
    if (role === 'capo area') {
      const myTeamIds = [myId, ...managedIds];
      return allClients.filter(c => (c.assignedUserIds || []).some(id => myTeamIds.includes(id)));
    }
    return allClients.filter(c => (c.assignedUserIds || []).includes(myId));
  }, [allClients, currentUserProfile]);

  // Wizard States
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [clientSearch, setClientSearch] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [isAddingNewClient, setIsAddingNewClient] = useState(false);
  const [selectedJobTypes, setSelectedJobTypes] = useState<string[]>([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [serviceConfigs, setServiceConfigs] = useState<Record<string, ServiceConfig>>({});
  const [officeNotes, setOfficeNotes] = useState("");
  const [attachments, setAttachments] = useState<Array<{ name: string, size: string }>>([]);
  
  // Economic States
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("bonifico");
  const [initialPayment, setInitialPayment] = useState(0);
  const [isInstallmentPlan, setIsInstallmentPlan] = useState(false);
  const [installments, setInstallments] = useState<Installment[]>([]);

  // Signature States
  const [signatureMethod, setSignatureMethod] = useState("grafica");
  const [hasSignature, setHasSignature] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // New Client Form Data
  const [newClientData, setNewClientData] = useState<Partial<Client>>({
    name: "",
    legalRepresentative: "",
    vatNumber: "",
    address: "",
    city: "",
    province: "",
    isLegalSameAsOperating: true,
    email: "",
    phone: "",
    assignedUserIds: [],
  });

  const handleCreateJob = () => {
    if (!currentUserProfile) return;
    let finalClientId = selectedClientId;
    let clientName = "";

    if (isAddingNewClient) {
      const newId = `CLI-${Date.now()}`;
      const clientToRegister: Client = {
        id: newId,
        name: newClientData.name!,
        legalRepresentative: newClientData.legalRepresentative || "",
        vatNumber: newClientData.vatNumber!,
        address: newClientData.address || "",
        city: newClientData.city || "",
        province: newClientData.province || "",
        isLegalSameAsOperating: newClientData.isLegalSameAsOperating || false,
        pec: "", sdi: "",
        email: newClientData.email!,
        phone: newClientData.phone || "",
        contractIds: [],
        assignedUserIds: [currentUserProfile.id],
        createdAt: format(new Date(), 'yyyy-MM-dd'),
      };
      addClient(clientToRegister);
      finalClientId = newId;
      clientName = clientToRegister.name;
    } else {
      clientName = allClients.find(c => c.id === selectedClientId)?.name || "Cliente";
    }

    const items: ContractLineItem[] = selectedServiceIds.map(id => {
      const s = catalogServices.find(x => x.id === id);
      const c = serviceConfigs[id];
      return {
        serviceId: id,
        name: s?.name || "Servizio",
        qty: c.qty,
        price: c.price,
        taxRate: c.taxRate,
        status: 'pending',
        trainees: c.trainees
      };
    });

    const subtotal = selectedServiceIds.reduce((acc, id) => acc + (serviceConfigs[id].price * serviceConfigs[id].qty), 0);
    const tax = selectedServiceIds.reduce((acc, id) => acc + ((serviceConfigs[id].price * serviceConfigs[id].qty) * (serviceConfigs[id].taxRate / 100)), 0);
    const finalValue = Math.max(0, (subtotal + tax) - discount);

    let pStatus: PaymentStatus = isInstallmentPlan ? 'pagamento_rateale' : (initialPayment === 0 ? 'non_saldato' : (initialPayment < finalValue ? 'parziale' : 'saldato'));

    const newJob: Contract = {
      id: `PRT-${format(new Date(), 'yyyy')}-${(allJobs.length + 1).toString().padStart(3, '0')}`,
      clientId: finalClientId!,
      title: `Contratto per ${clientName}`,
      status: 'active',
      type: selectedJobTypes.join(' + '),
      startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: format(addMonths(new Date(), 12), 'yyyy-MM-dd'),
      value: finalValue,
      originalValue: subtotal + tax,
      discount: discount,
      initialPayment: initialPayment,
      paymentMethod: paymentMethod,
      installments: isInstallmentPlan ? installments : [],
      payments: [],
      items: items,
      clauses: [],
      paymentStatus: pStatus,
      createdBy: currentUserProfile.id,
      officeNotes: officeNotes,
      attachments: attachments,
      signature: signatureMethod === 'grafica' ? { method: 'grafica', data: canvasRef.current?.toDataURL() } : undefined
    };

    addJob(newJob);
    toast({ title: "Contratto Creato", description: `Protocollo ${newJob.id} attivato con successo.` });
    setIsNewJobOpen(false);
    resetWizard();
  };

  const resetWizard = () => {
    setStep(1); setClientSearch(""); setSelectedClientId(null); setIsAddingNewClient(false);
    setSelectedJobTypes([]); setSelectedServiceIds([]); setServiceConfigs({});
    setDiscount(0); setInitialPayment(0); setIsInstallmentPlan(false); setInstallments([]);
    setOfficeNotes(""); setAttachments([]); setHasSignature(false);
  };

  const toggleService = (id: string) => {
    if (selectedServiceIds.includes(id)) {
      setSelectedServiceIds(prev => prev.filter(sId => sId !== id));
      const newConfigs = { ...serviceConfigs };
      delete newConfigs[id];
      setServiceConfigs(newConfigs);
    } else {
      const s = catalogServices.find(x => x.id === id);
      setSelectedServiceIds(prev => [...prev, id]);
      setServiceConfigs(prev => ({ ...prev, [id]: { qty: 1, price: s?.price || 0, taxRate: s?.taxRate || 22, trainees: [] } }));
    }
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    draw(e);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = ('touches' in e ? e.touches[0].clientX : e.clientX) - rect.left;
    const y = ('touches' in e ? e.touches[0].clientY : e.clientY) - rect.top;

    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000';
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
    setHasSignature(true);
  };

  const clearCanvas = () => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    setHasSignature(false);
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Contratti Acquisiti</h1>
            <p className="text-muted-foreground font-medium">Gestione delle commesse e dei flussi di lavoro.</p>
          </div>
          <Button className="gap-2 rounded-xl shadow-lg" onClick={() => setIsNewJobOpen(true)}>
            <Plus className="h-4 w-4" /> Nuovo Contratto
          </Button>
        </div>

        {/* Elenco Contratti */}
        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b">
            <CardTitle>Lavorazioni in Corso</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50">
                  <TableHead className="font-bold">Protocollo</TableHead>
                  <TableHead className="font-bold">Cliente</TableHead>
                  <TableHead className="font-bold">Stato Pagamento</TableHead>
                  <TableHead className="font-bold">Avanzamento</TableHead>
                  <TableHead className="text-right font-bold">Importo</TableHead>
                  <TableHead className="text-right font-bold">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAcquisitiJobs.map((contract) => {
                  const client = allClients.find(c => c.id === contract.clientId);
                  const progressValue = calculateJobProgress(contract.items);
                  return (
                    <TableRow key={contract.id} className="hover:bg-slate-50/50 transition-colors">
                      <TableCell className="font-mono text-xs font-black text-primary uppercase">{contract.id}</TableCell>
                      <TableCell className="font-bold text-sm text-slate-700">{client?.name || 'N/D'}</TableCell>
                      <TableCell>
                        <Badge variant={contract.paymentStatus === 'saldato' ? 'default' : 'secondary'} className="uppercase text-[9px] font-black">
                          {contract.paymentStatus?.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Progress value={progressValue} className="h-1.5 w-24" />
                          <span className="text-[10px] font-bold text-muted-foreground">{progressValue}%</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-black text-primary">
                        €{contract.value.toLocaleString('it-IT')}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-primary"
                          onClick={() => setViewingContract(contract)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filteredAcquisitiJobs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center text-muted-foreground italic">
                      Nessun contratto attivo trovato per i tuoi permessi.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Wizard Nuovo Contratto */}
        <Dialog open={isNewJobOpen} onOpenChange={setIsNewJobOpen}>
          <DialogContent className="sm:max-w-[900px] max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Nuovo Contratto</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest">Step {step} di 6</DialogDescription>
                </div>
                <div className="flex gap-1">
                  {[1,2,3,4,5,6].map(s => (
                    <div key={s} className={cn("h-1.5 w-8 rounded-full transition-all", s <= step ? "bg-primary" : "bg-slate-200")} />
                  ))}
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto p-8">
              {/* Step 1: Cliente */}
              {step === 1 && (
                <div className="space-y-6">
                  <div className="flex gap-4">
                    <Button variant={isAddingNewClient ? "outline" : "default"} className="flex-1 h-12 gap-2" onClick={() => setIsAddingNewClient(false)}>
                      <Search className="h-4 w-4" /> Cliente Esistente
                    </Button>
                    <Button variant={isAddingNewClient ? "default" : "outline"} className="flex-1 h-12 gap-2" onClick={() => setIsAddingNewClient(true)}>
                      <UserPlus className="h-4 w-4" /> Nuovo Cliente
                    </Button>
                  </div>

                  {!isAddingNewClient ? (
                    <div className="space-y-4">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Cerca azienda per nome o P.IVA..." value={clientSearch} onChange={e => setClientSearch(e.target.value)} className="pl-10 h-11" />
                      </div>
                      <ScrollArea className="h-[300px] border rounded-xl p-2 bg-slate-50/50">
                        {accessibleClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                          <div key={c.id} className={cn("p-4 rounded-lg cursor-pointer transition-all border mb-2 flex items-center justify-between group", selectedClientId === c.id ? "bg-primary text-white border-primary shadow-md" : "bg-white hover:bg-slate-50")} onClick={() => setSelectedClientId(c.id)}>
                            <div className="flex items-center gap-3">
                              <div className={cn("p-2 rounded-lg", selectedClientId === c.id ? "bg-white/20" : "bg-slate-100")}>
                                <Building2 className="h-5 w-5" />
                              </div>
                              <div>
                                <p className="font-bold text-sm leading-none mb-1">{c.name}</p>
                                <p className={cn("text-[10px] font-mono", selectedClientId === c.id ? "text-white/70" : "text-muted-foreground")}>{c.vatNumber}</p>
                              </div>
                            </div>
                            {selectedClientId === c.id && <Check className="h-5 w-5" />}
                          </div>
                        ))}
                      </ScrollArea>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <ClientForm formData={newClientData} setFormData={setNewClientData} />
                    </div>
                  )}
                </div>
              )}

              {/* Step 2: Tipo Lavorazione */}
              {step === 2 && (
                <div className="grid grid-cols-2 gap-6">
                  {['nuovo', 'rinnovo', 'integrazione', 'manutenzione'].map(type => (
                    <button key={type} className={cn("p-8 rounded-2xl border-2 text-left transition-all group relative overflow-hidden", selectedJobTypes.includes(type) ? "border-primary bg-primary/5 shadow-inner" : "hover:border-slate-300 bg-white")} onClick={() => setSelectedJobTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type])}>
                      <div className={cn("p-3 rounded-xl w-fit mb-4 transition-colors", selectedJobTypes.includes(type) ? "bg-primary text-white" : "bg-slate-100 text-slate-500 group-hover:bg-slate-200")}>
                        {type === 'nuovo' ? <PlusCircle className="h-6 w-6" /> : type === 'rinnovo' ? <History className="h-6 w-6" /> : type === 'integrazione' ? <Layers className="h-6 w-6" /> : <Settings2 className="h-6 w-6" />}
                      </div>
                      <p className="font-black uppercase text-xs tracking-widest mb-1">{type}</p>
                      <p className="text-xs text-muted-foreground leading-snug">
                        {type === 'nuovo' ? 'Prima acquisizione di un servizio per il cliente.' : type === 'rinnovo' ? 'Rinnovo di un contratto esistente in scadenza.' : type === 'integrazione' ? 'Aggiunta di prestazioni ad un contratto attivo.' : 'Servizi ricorrenti di verifica e controllo.'}
                      </p>
                      {selectedJobTypes.includes(type) && <div className="absolute top-4 right-4 bg-primary text-white p-1 rounded-full"><Check className="h-3 w-3" /></div>}
                    </button>
                  ))}
                </div>
              )}

              {/* Step 3: Selezione Servizi */}
              {step === 3 && (
                <div className="space-y-6">
                  <Tabs defaultValue="all" className="w-full">
                    <div className="flex items-center justify-between mb-4">
                      <TabsList className="bg-slate-100 p-1">
                        <TabsTrigger value="all" className="text-xs font-bold">Tutti</TabsTrigger>
                        {catalogCategories.map(cat => <TabsTrigger key={cat.id} value={cat.id} className="text-xs font-bold">{cat.name}</TabsTrigger>)}
                      </TabsList>
                      <div className="relative w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                        <Input placeholder="Filtra catalogo..." className="pl-8 h-8 text-xs rounded-lg" />
                      </div>
                    </div>
                    <TabsContent value="all" className="mt-0">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {catalogServices.map(service => (
                          <div key={service.id} className={cn("p-4 border rounded-xl cursor-pointer transition-all flex items-center justify-between group", selectedServiceIds.includes(service.id) ? "border-primary bg-primary/5" : "bg-white hover:border-slate-300")} onClick={() => toggleService(service.id)}>
                            <div className="flex items-center gap-3">
                              <div className={cn("p-2 rounded-lg", selectedServiceIds.includes(service.id) ? "bg-primary text-white" : "bg-slate-100 group-hover:bg-slate-200")}>
                                <ShieldCheck className="h-4 w-4" />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-slate-700 leading-tight">{service.name}</p>
                                <p className="text-[10px] font-black text-primary mt-0.5">€{service.price.toLocaleString('it-IT')}</p>
                              </div>
                            </div>
                            <Checkbox checked={selectedServiceIds.includes(service.id)} className="rounded-full h-5 w-5" />
                          </div>
                        ))}
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              )}

              {/* Step 4: Configurazione Tecnica e Corsisti */}
              {step === 4 && (
                <div className="space-y-6">
                  {selectedServiceIds.map(id => {
                    const s = catalogServices.find(x => x.id === id);
                    const config = serviceConfigs[id];
                    return (
                      <Card key={id} className="border-none shadow-sm bg-slate-50/50 overflow-hidden">
                        <CardHeader className="bg-white border-b py-3 px-4 flex flex-row items-center justify-between">
                          <CardTitle className="text-sm font-bold">{s?.name}</CardTitle>
                          <Badge variant="outline" className="font-mono text-[10px]">PREZZO BASE: €{s?.price}</Badge>
                        </CardHeader>
                        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-black text-muted-foreground">Quantità</Label>
                            <Input type="number" min={1} value={config.qty} onChange={e => setServiceConfigs(prev => ({ ...prev, [id]: { ...prev[id], qty: parseInt(e.target.value) } }))} className="bg-white h-9" />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-black text-muted-foreground">Prezzo Unitario (€)</Label>
                            <Input type="number" value={config.price} onChange={e => setServiceConfigs(prev => ({ ...prev, [id]: { ...prev[id], price: parseFloat(e.target.value) } }))} className="bg-white h-9" />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-black text-muted-foreground">Aliquota IVA (%)</Label>
                            <Select value={config.taxRate.toString()} onValueChange={v => setServiceConfigs(prev => ({ ...prev, [id]: { ...prev[id], taxRate: parseInt(v) } }))}>
                              <SelectTrigger className="bg-white h-9"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="22">22% (Standard)</SelectItem>
                                <SelectItem value="10">10% (Ridotta)</SelectItem>
                                <SelectItem value="4">4% (Minima)</SelectItem>
                                <SelectItem value="0">Esente</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          
                          {s?.type === 'formazione' && (
                            <div className="col-span-full pt-2">
                              <div className="flex items-center justify-between mb-3">
                                <Label className="text-[10px] uppercase font-black text-primary flex items-center gap-2">
                                  <Users className="h-3 w-3" /> Corsisti Associati ({config.trainees.length})
                                </Label>
                                <Button variant="outline" size="sm" className="h-7 text-[10px] font-bold gap-1.5 border-primary/20 text-primary hover:bg-primary/5" onClick={() => {
                                  // Logica aggiunta corsista AI...
                                }}>
                                  <Scan className="h-3 w-3" /> Scansiona Documento
                                </Button>
                              </div>
                              {/* Elenco corsisti... */}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}

              {/* Step 5: Pagamenti */}
              {step === 5 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Modalità di Pagamento</Label>
                      <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="grid grid-cols-2 gap-3">
                        {['bonifico', 'rid', 'contanti', 'assegno'].map(m => (
                          <div key={m} className={cn("flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer", paymentMethod === m ? "bg-primary/5 border-primary" : "bg-white")} onClick={() => setPaymentMethod(m)}>
                            <RadioGroupItem value={m} id={m} />
                            <Label htmlFor={m} className="capitalize font-bold text-sm cursor-pointer">{m}</Label>
                          </div>
                        ))}
                      </RadioGroup>
                    </div>

                    <div className="space-y-4 pt-4 border-t">
                      <div className="flex items-center justify-between">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Pagamento Rateale</Label>
                        <Switch checked={isInstallmentPlan} onCheckedChange={setIsInstallmentPlan} />
                      </div>
                      {isInstallmentPlan && (
                        <div className="space-y-3 animate-in fade-in zoom-in-95">
                          <Button variant="outline" size="sm" className="w-full border-dashed" onClick={() => setInstallments([...installments, { date: format(new Date(), 'yyyy-MM-dd'), amount: 0 }])}>
                            <Plus className="h-3 w-3 mr-2" /> Aggiungi Rata
                          </Button>
                          {installments.map((inst, idx) => (
                            <div key={idx} className="flex gap-2 items-center">
                              <Input type="date" value={inst.date} onChange={e => {
                                const newInst = [...installments];
                                newInst[idx].date = e.target.value;
                                setInstallments(newInst);
                              }} className="h-9 text-xs" />
                              <Input type="number" value={inst.amount} onChange={e => {
                                const newInst = [...installments];
                                newInst[idx].amount = parseFloat(e.target.value);
                                setInstallments(newInst);
                              }} placeholder="Importo €" className="h-9 text-xs" />
                              <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive" onClick={() => setInstallments(installments.filter((_, i) => i !== idx))}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-6 border shadow-inner space-y-6">
                    <h3 className="font-black text-sm uppercase tracking-widest text-slate-700 border-b pb-3">Riepilogo Economico</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between text-xs font-medium">
                        <span>Imponibile Lordo</span>
                        <span>€{selectedServiceIds.reduce((acc, id) => acc + (serviceConfigs[id].price * serviceConfigs[id].qty), 0).toLocaleString('it-IT')}</span>
                      </div>
                      <div className="flex justify-between text-xs font-medium">
                        <span>IVA Totale</span>
                        <span>€{selectedServiceIds.reduce((acc, id) => acc + ((serviceConfigs[id].price * serviceConfigs[id].qty) * (serviceConfigs[id].taxRate / 100)), 0).toLocaleString('it-IT')}</span>
                      </div>
                      <div className="flex items-center gap-4 py-2 border-y border-slate-200">
                        <Label className="text-[10px] uppercase font-black shrink-0">Sconto (€)</Label>
                        <Input type="number" value={discount} onChange={e => setDiscount(parseFloat(e.target.value))} className="h-8 text-right font-bold text-green-600" />
                      </div>
                      <div className="flex justify-between items-center pt-2">
                        <span className="text-sm font-black uppercase">Totale Contratto</span>
                        <span className="text-2xl font-black text-primary">€{(selectedServiceIds.reduce((acc, id) => acc + (serviceConfigs[id].price * serviceConfigs[id].qty * (1 + serviceConfigs[id].taxRate / 100)), 0) - discount).toLocaleString('it-IT')}</span>
                      </div>
                    </div>
                    <div className="pt-4 border-t space-y-3">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground">Acconto Versato alla Firma (€)</Label>
                      <Input type="number" value={initialPayment} onChange={e => setInitialPayment(parseFloat(e.target.value))} className="h-11 font-black text-xl text-primary" />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 6: Chiusura e Firma */}
              {step === 6 && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest flex items-center gap-2">
                        <PenTool className="h-3 w-3" /> Note Interne Ufficio
                      </Label>
                      <Textarea placeholder="Inserisci indicazioni per l'ufficio, scadenze particolari o accordi verbali..." value={officeNotes} onChange={e => setOfficeNotes(e.target.value)} className="min-h-[150px] bg-slate-50 border-none shadow-inner" />
                    </div>
                    
                    <div className="space-y-4">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest flex items-center gap-2">
                        <Paperclip className="h-3 w-3" /> Allegati Contratto
                      </Label>
                      <div className="border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer group">
                        <Upload className="h-10 w-10 text-muted-foreground mb-3 group-hover:text-primary transition-colors" />
                        <p className="text-xs font-bold">Trascina qui i file o clicca per caricare</p>
                        <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-widest mt-1">PDF, Foto, Documenti Firmati</p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-8 border-t space-y-6">
                    <div className="flex items-center justify-between">
                      <Label className="text-lg font-black tracking-tight flex items-center gap-3">
                        <PenTool className="h-6 w-6 text-primary" /> Firma del Committente
                      </Label>
                      <Tabs value={signatureMethod} onValueChange={setSignatureMethod} className="w-auto">
                        <TabsList className="bg-slate-100">
                          <TabsTrigger value="grafica" className="text-xs font-bold gap-2"><PenTool className="h-3.5 w-3.5" /> Grafica</TabsTrigger>
                          <TabsTrigger value="otp" className="text-xs font-bold gap-2"><MessageSquare className="h-3.5 w-3.5" /> SMS OTP</TabsTrigger>
                        </TabsList>
                      </Tabs>
                    </div>

                    {signatureMethod === 'grafica' ? (
                      <div className="space-y-4 flex flex-col items-center">
                        <div className="relative bg-white border-2 rounded-2xl shadow-inner w-full max-w-[600px] overflow-hidden">
                          <canvas ref={canvasRef} width={600} height={250} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={() => setIsDrawing(false)} onMouseLeave={() => setIsDrawing(false)} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={() => setIsDrawing(false)} className="w-full cursor-crosshair touch-none" />
                          {!hasSignature && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 flex-col gap-2">
                              <PenTool className="h-12 w-12" />
                              <p className="text-sm font-black uppercase tracking-widest">Firma qui</p>
                            </div>
                          )}
                        </div>
                        <Button variant="ghost" size="sm" className="text-destructive font-bold uppercase text-[10px]" onClick={clearCanvas}>
                          <Trash2 className="h-3 w-3 mr-2" /> Cancella Firma
                        </Button>
                      </div>
                    ) : (
                      <div className="max-w-md mx-auto p-8 bg-blue-50/50 border border-blue-100 rounded-3xl space-y-6 text-center">
                        <div className="p-4 bg-white rounded-2xl shadow-sm border border-blue-100 w-fit mx-auto">
                          <MessageSquare className="h-8 w-8 text-blue-600" />
                        </div>
                        <div className="space-y-2">
                          <h4 className="font-bold text-slate-800">Firma tramite OTP</h4>
                          <p className="text-xs text-muted-foreground leading-relaxed">Verrà inviato un codice di sicurezza al numero registrato del cliente per validare legalmente il documento.</p>
                        </div>
                        <Button className="w-full bg-blue-600 hover:bg-blue-700 h-11 font-bold">Invia Codice SMS</Button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="p-6 border-t bg-slate-50/50 flex flex-row items-center justify-between sm:justify-between">
              <Button variant="ghost" className="font-bold text-slate-500 rounded-xl px-6" onClick={() => step > 1 ? setStep(step - 1) : setIsNewJobOpen(false)}>
                {step === 1 ? "Annulla" : "Indietro"}
              </Button>
              <div className="flex gap-3">
                {step < 6 ? (
                  <Button className="rounded-xl px-8 font-bold h-11 shadow-lg shadow-primary/20" onClick={() => {
                    if (step === 1 && !selectedClientId && !isAddingNewClient) return;
                    setStep(step + 1);
                  }}>
                    Prosegui <ArrowLeft className="h-4 w-4 ml-2 rotate-180" />
                  </Button>
                ) : (
                  <Button className="rounded-xl px-10 font-black h-11 shadow-lg shadow-primary/20" onClick={handleCreateJob} disabled={!hasSignature && signatureMethod === 'grafica'}>
                    Finalizza Contratto <Check className="h-4 w-4 ml-2" />
                  </Button>
                )}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Visualizzazione Contratto */}
        <Dialog open={!!viewingContract} onOpenChange={(open) => !open && setViewingContract(null)}>
          <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-3">
                    <Briefcase className="h-6 w-6 text-primary" />
                    Dettagli Contratto {viewingContract?.id}
                  </DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">
                    {allClients.find(c => c.id === viewingContract?.clientId)?.name}
                  </DialogDescription>
                </div>
                <Badge variant="outline" className="bg-white px-3 py-1 font-bold text-xs">ATTIVO</Badge>
              </div>
            </DialogHeader>
            
            <ScrollArea className="flex-1 p-8">
              {viewingContract && (
                <div className="space-y-10">
                  {/* Sezione Info Generali */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground">Protocollo</Label>
                      <p className="font-mono font-bold text-sm text-primary">{viewingContract.id}</p>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground">Tipo Lavorazione</Label>
                      <p className="font-bold text-sm capitalize">{viewingContract.type}</p>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground">Data Stipula</Label>
                      <p className="font-bold text-sm">{viewingContract.startDate}</p>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground">Scadenza</Label>
                      <p className="font-bold text-sm">{viewingContract.endDate}</p>
                    </div>
                  </div>

                  <Separator />

                  {/* Sezione Finanziaria */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-black uppercase tracking-widest text-slate-700 flex items-center gap-2">
                      <Euro className="h-4 w-4 text-green-600" /> Riepilogo Economico
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-4 bg-slate-50 rounded-xl border">
                        <Label className="text-[9px] uppercase font-black text-muted-foreground">Valore Totale (Lordo)</Label>
                        <p className="text-xl font-black text-primary">€{viewingContract.value.toLocaleString('it-IT')}</p>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-xl border">
                        <Label className="text-[9px] uppercase font-black text-muted-foreground">Sconto Applicato</Label>
                        <p className="text-xl font-black text-green-600">€{(viewingContract.discount || 0).toLocaleString('it-IT')}</p>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-xl border">
                        <Label className="text-[9px] uppercase font-black text-muted-foreground">Stato Pagamento</Label>
                        <div className="mt-1">
                          <Badge className="uppercase text-[10px] font-black">{viewingContract.paymentStatus?.replace('_', ' ')}</Badge>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Sezione Servizi */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-black uppercase tracking-widest text-slate-700 flex items-center gap-2">
                      <Layers className="h-4 w-4 text-blue-600" /> Prestazioni Incluse
                    </h3>
                    <div className="border rounded-xl overflow-hidden shadow-sm">
                      <Table>
                        <TableHeader className="bg-slate-50">
                          <TableRow>
                            <TableHead className="font-black text-[10px] uppercase">Servizio</TableHead>
                            <TableHead className="font-black text-[10px] uppercase text-center">Qtà</TableHead>
                            <TableHead className="font-black text-[10px] uppercase text-right">Prezzo Unit.</TableHead>
                            <TableHead className="font-black text-[10px] uppercase text-right">IVA</TableHead>
                            <TableHead className="font-black text-[10px] uppercase text-right">Totale</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {viewingContract.items?.map((item, idx) => (
                            <TableRow key={idx}>
                              <TableCell className="font-bold text-xs">{item.name}</TableCell>
                              <TableCell className="text-center font-medium text-xs">{item.qty}</TableCell>
                              <TableCell className="text-right font-medium text-xs">€{item.price.toLocaleString('it-IT')}</TableCell>
                              <TableCell className="text-right font-medium text-[10px] text-muted-foreground">{item.taxRate}%</TableCell>
                              <TableCell className="text-right font-black text-xs text-primary">
                                €{(item.price * item.qty * (1 + item.taxRate / 100)).toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>

                  {/* Note e Firma */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                    <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground">Note Interne</Label>
                      <div className="p-4 bg-slate-50 rounded-xl text-xs text-slate-600 leading-relaxed border min-h-[80px]">
                        {viewingContract.officeNotes || <span className="italic text-muted-foreground opacity-50">Nessuna nota aggiuntiva.</span>}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground">Firma Committente</Label>
                      <div className="p-4 bg-slate-50 rounded-xl border flex items-center justify-center min-h-[80px]">
                        {viewingContract.signature ? (
                          <div className="flex items-center gap-2 text-green-600 font-bold">
                            <FileCheck className="h-5 w-5" /> 
                            <span className="text-xs uppercase tracking-tight">Documento Firmato ({viewingContract.signature.method})</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-orange-500 font-bold">
                            <AlertTriangle className="h-5 w-5" /> 
                            <span className="text-xs uppercase tracking-tight">In attesa di firma</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </ScrollArea>
            
            <DialogFooter className="p-6 border-t bg-slate-50/50 flex flex-row items-center justify-end">
              <Button variant="outline" className="font-bold rounded-xl px-8" onClick={() => setViewingContract(null)}>
                Chiudi
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
