
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Plus, Search, Wand2, Check, Trash2, Euro, PenTool, Wallet, Receipt, Eye, Upload, PlusCircle, FileCheck, MessageSquare, Send, Building2, History, Briefcase, Filter, X, Archive, ArchiveRestore, Loader2, FileDown, FileText, AlertCircle, Info, Paperclip, GraduationCap, Calendar, Fingerprint, UserPlus, Users, ArrowLeft, LayoutGrid, ShieldCheck, ClipboardList, Scan, AlertTriangle, Layers, Settings2, ExternalLink, Mail, Phone, UserCheck, HandCoins, User, GraduationCap as GraduateIcon } from "lucide-react";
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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
  
  // New: Proposed services from schedule for "Rinnovo"
  const [proposedDeadlines, setProposedDeadlines] = useState<any[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("all");

  // Trainee Management States
  const [isAddTraineeOpen, setIsAddTraineeOpen] = useState(false);
  const [activeServiceForTrainee, setActiveServiceForTrainee] = useState<string | null>(null);
  const [newTrainee, setNewTrainee] = useState<TraineeInfo>({
    name: "",
    birthPlace: "",
    birthDate: "",
    jobRole: "",
    hireDate: "",
    phone: "",
    email: ""
  });
  const [isExtractingTrainees, setIsExtractingTrainees] = useState(false);
  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const attachmentFileInputRef = useRef<HTMLInputElement>(null);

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

  // Viewing state
  const [viewingContract, setViewingContract] = useState<Contract | null>(null);

  const [isMounted, setIsMounted] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Propose deadlines logic when "Rinnovo" is selected
  useEffect(() => {
    if (selectedJobTypes.includes('rinnovo') && selectedClientId) {
      const pending = allJobs.filter(j => 
        j.clientId === selectedClientId && 
        j.status === 'active' &&
        (j.items || []).some(i => i.status !== 'completed')
      ).flatMap(j => (j.items || []).filter(i => i.status !== 'completed').map(i => ({...i, jobId: j.id})));
      
      setProposedDeadlines(pending);
    } else {
      setProposedDeadlines([]);
    }
  }, [selectedJobTypes, selectedClientId, allJobs]);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdmin = useMemo(() => {
    return currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio';
  }, [currentUserProfile]);

  const officeUsers = useMemo(() => {
    return users.filter(u => u.role === 'ufficio' || u.role === 'superadmin');
  }, [users]);

  const calculateJobProgress = (items?: ContractLineItem[]) => {
    if (!items || items.length === 0) return 0;
    const points = items.reduce((acc, item) => {
      if (item.status === 'completed') return acc + 1;
      if (item.status === 'in_progress') return acc + 0.5;
      return acc;
    }, 0);
    return Math.round((points / items.length) * 100);
  };

  const filteredAcquisitiJobs = useMemo(() => {
    if (!currentUserProfile) return [];
    
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    return allJobs.filter(job => {
      if (job.status !== 'active') return false;
      
      let hasAccess = false;
      if (role === 'superadmin' || role === 'ufficio') hasAccess = true;
      else if (role === 'capo area') hasAccess = [myId, ...managedIds].includes(job.createdBy || "");
      else hasAccess = job.createdBy === myId;

      if (!hasAccess) return false;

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
        trainees: c.trainees,
        assignedToIds: []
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
      installments: isInstallmentPlan ? installments.map(i => ({ ...i, paid: false })) : [],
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
    setOfficeNotes(""); setAttachments([]); setHasSignature(false); setActiveCategory("all");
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

  // Trainee Actions
  const handleAddTrainee = () => {
    if (!activeServiceForTrainee || !newTrainee.name) return;
    
    const currentConfig = serviceConfigs[activeServiceForTrainee];
    const updatedTrainees = [...currentConfig.trainees, { ...newTrainee, id: `TRN-${Date.now()}` }];
    
    setServiceConfigs(prev => ({
      ...prev,
      [activeServiceForTrainee]: {
        ...currentConfig,
        trainees: updatedTrainees,
        qty: updatedTrainees.length // Auto-update quantity
      }
    }));

    setNewTrainee({ name: "", birthPlace: "", birthDate: "", jobRole: "", hireDate: "", phone: "", email: "" });
    setIsAddTraineeOpen(false);
    toast({ title: "Corsista Aggiunto", description: `${newTrainee.name} è stato inserito nell'elenco.` });
  };

  const handleRemoveTrainee = (serviceId: string, traineeId: string) => {
    const currentConfig = serviceConfigs[serviceId];
    const updatedTrainees = currentConfig.trainees.filter(t => t.id !== traineeId);
    
    setServiceConfigs(prev => ({
      ...prev,
      [serviceId]: {
        ...currentConfig,
        trainees: updatedTrainees,
        qty: Math.max(1, updatedTrainees.length) // Update qty but keep at least 1 if desired, or let it be 0
      }
    }));
  };

  const handleExtractTrainees = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeServiceForTrainee) return;

    setIsExtractingTrainees(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const { trainees } = await extractTraineeData({ imageDataUri: base64 });
        
        const currentConfig = serviceConfigs[activeServiceForTrainee];
        const newTrainees = trainees.map(t => ({
          ...t,
          id: `TRN-AI-${Math.random().toString(36).substr(2, 9)}`,
          jobRole: "",
          hireDate: ""
        }));
        
        const updatedList = [...currentConfig.trainees, ...newTrainees];
        
        setServiceConfigs(prev => ({
          ...prev,
          [activeServiceForTrainee]: {
            ...currentConfig,
            trainees: updatedList,
            qty: updatedList.length
          }
        }));
        
        toast({ title: "AI: Estrazione Completata", description: `Rilevati ${trainees.length} corsisti dalla scansione.` });
      } catch (err) {
        toast({ title: "Errore Estrazione", description: "L'AI non è riuscita a leggere il documento.", variant: "destructive" });
      } finally {
        setIsExtractingTrainees(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAttachmentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map(f => ({
        name: f.name,
        size: (f.size / 1024).toFixed(1) + ' KB'
      }));
      setAttachments(prev => [...prev, ...newFiles]);
      toast({ title: "Documento Caricato", description: `Aggiunti ${newFiles.length} file agli allegati.` });
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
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

  const handleDownloadPdf = async () => {
    if (!viewingContract) return;
    setIsExporting(true);
    await downloadPdf('viewing-contract-export-container', `Contratto_${viewingContract.id}.pdf`);
    setIsExporting(false);
  };

  const handleToggleAssignItem = (itemIndex: number, userId: string) => {
    if (!viewingContract) return;
    const newItems = [...(viewingContract.items || [])];
    const currentIds = newItems[itemIndex].assignedToIds || [];
    
    let nextIds;
    if (currentIds.includes(userId)) {
      nextIds = currentIds.filter(id => id !== userId);
    } else {
      nextIds = [...currentIds, userId];
    }
    
    newItems[itemIndex] = { ...newItems[itemIndex], assignedToIds: nextIds };
    
    updateJob(viewingContract.id, { items: newItems });
    setViewingContract({ ...viewingContract, items: newItems });
    
    const assignedUser = users.find(u => u.id === userId);
    toast({ 
      title: "Assegnazione Aggiornata", 
      description: `Il servizio è stato ${currentIds.includes(userId) ? 'rimosso da' : 'assegnato a'} ${assignedUser?.name}.` 
    });
  };

  const handleUpdateItemStatus = (itemIndex: number, newStatus: string) => {
    if (!viewingContract) return;
    const newItems = [...(viewingContract.items || [])];
    newItems[itemIndex] = { ...newItems[itemIndex], status: newStatus as any };
    
    updateJob(viewingContract.id, { items: newItems });
    setViewingContract({ ...viewingContract, items: newItems });
    
    toast({ 
      title: "Stato Lavorazione Aggiornato", 
      description: `La prestazione è stata segnata come ${newStatus.replace('_', ' ')}.` 
    });
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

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
                  const isRateale = contract.paymentStatus === 'pagamento_rateale';
                  return (
                    <TableRow key={contract.id} className={cn("hover:bg-slate-50/50 transition-colors", isRateale && "bg-amber-50/30")}>
                      <TableCell className="font-mono text-xs font-black text-primary uppercase">
                        <div className="flex items-center gap-2">
                          {isRateale && <AlertTriangle className="h-3 w-3 text-amber-600" />}
                          {contract.id}
                        </div>
                      </TableCell>
                      <TableCell className="font-bold text-sm text-slate-700">{client?.name || 'N/D'}</TableCell>
                      <TableCell>
                        <Badge variant={contract.paymentStatus === 'saldato' ? 'default' : isRateale ? 'outline' : 'secondary'} className={cn("uppercase text-[9px] font-black", isRateale && "border-amber-200 text-amber-700 bg-amber-50")}>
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
              
              {step === 2 && (
                <div className="space-y-8">
                  <div className="grid grid-cols-2 gap-6">
                    {['nuovo', 'rinnovo'].map(type => (
                      <button key={type} className={cn("p-8 rounded-2xl border-2 text-left transition-all group relative overflow-hidden", selectedJobTypes.includes(type) ? "border-primary bg-primary/5 shadow-inner" : "hover:border-slate-300 bg-white")} onClick={() => setSelectedJobTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type])}>
                        <div className={cn("p-3 rounded-xl w-fit mb-4 transition-colors", selectedJobTypes.includes(type) ? "bg-primary text-white" : "bg-slate-100 text-slate-500 group-hover:bg-slate-200")}>
                          {type === 'nuovo' ? <PlusCircle className="h-6 w-6" /> : <History className="h-6 w-6" />}
                        </div>
                        <p className="font-black uppercase text-xs tracking-widest mb-1">{type}</p>
                        <p className="text-xs text-muted-foreground leading-snug">
                          {type === 'nuovo' ? 'Prima acquisizione di un servizio per il cliente.' : 'Rinnovo di un contratto esistente in scadenza.'}
                        </p>
                        {selectedJobTypes.includes(type) && <div className="absolute top-4 right-4 bg-primary text-white p-1 rounded-full"><Check className="h-3 w-3" /></div>}
                      </button>
                    ))}
                  </div>

                  {selectedJobTypes.includes('rinnovo') && proposedDeadlines.length > 0 && (
                    <div className="p-6 bg-amber-50 border border-amber-200 rounded-2xl animate-in fade-in slide-in-from-top-4">
                      <div className="flex items-center gap-2 mb-4 text-amber-800">
                        <AlertCircle className="h-5 w-5" />
                        <h4 className="font-bold">Scadenze Pendenti Rilevate</h4>
                      </div>
                      <p className="text-sm text-amber-700 mb-4 font-medium">Abbiamo trovato delle attività non ancora completate per questo cliente. Vuoi includerle nel rinnovo?</p>
                      <div className="space-y-2">
                        {proposedDeadlines.map((ps, idx) => (
                          <div key={idx} className="flex items-center justify-between p-3 bg-white rounded-xl border border-amber-100 shadow-sm">
                            <div className="flex flex-col">
                              <span className="text-sm font-bold text-slate-700">{ps.name}</span>
                              <span className="text-[10px] text-muted-foreground uppercase font-black">Protocollo Rif: {ps.jobId}</span>
                            </div>
                            <Button 
                              size="sm" 
                              variant={selectedServiceIds.includes(ps.serviceId) ? "secondary" : "outline"}
                              className={cn("h-8 font-bold text-[10px] uppercase", selectedServiceIds.includes(ps.serviceId) && "bg-green-50 text-green-700 border-green-200 hover:bg-green-100")}
                              onClick={() => toggleService(ps.serviceId)}
                            >
                              {selectedServiceIds.includes(ps.serviceId) ? <><Check className="h-3 w-3 mr-1" /> Incluso</> : "Includi nel rinnovo"}
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="flex gap-6 h-[500px]">
                  {/* Sidebar Categorie */}
                  <div className="w-64 flex flex-col gap-2 pr-4 border-r overflow-y-auto">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground mb-2 px-2 tracking-widest">Categorie Servizi</Label>
                    <button 
                      className={cn(
                        "text-left px-4 py-3 rounded-xl text-xs font-bold transition-all border",
                        activeCategory === 'all' 
                          ? "bg-primary text-white border-primary shadow-md" 
                          : "bg-white hover:bg-slate-50 border-transparent"
                      )}
                      onClick={() => setActiveCategory('all')}
                    >
                      Tutti i Servizi
                    </button>
                    {catalogCategories.map(cat => (
                      <button 
                        key={cat.id} 
                        className={cn(
                          "text-left px-4 py-3 rounded-xl text-xs font-bold transition-all border",
                          activeCategory === cat.name 
                            ? "bg-primary text-white border-primary shadow-md" 
                            : "bg-white hover:bg-slate-50 border-transparent"
                        )}
                        onClick={() => setActiveCategory(cat.name)}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>

                  {/* Lista Servizi Filtrata */}
                  <ScrollArea className="flex-1 pr-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {catalogServices
                        .filter(s => activeCategory === 'all' || s.category === activeCategory)
                        .map(service => (
                          <div 
                            key={service.id} 
                            className={cn(
                              "p-4 border rounded-xl cursor-pointer transition-all flex items-center justify-between group",
                              selectedServiceIds.includes(service.id) ? "border-primary bg-primary/5 shadow-sm" : "bg-white hover:border-slate-300"
                            )} 
                            onClick={() => toggleService(service.id)}
                          >
                            <div className="flex items-center gap-3">
                              <div className={cn("p-2 rounded-lg transition-colors", selectedServiceIds.includes(service.id) ? "bg-primary text-white" : "bg-slate-100 group-hover:bg-slate-200")}>
                                <ShieldCheck className="h-4 w-4" />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-slate-700 leading-tight">{service.name}</p>
                                <p className="text-[10px] font-black text-primary mt-0.5">€{service.price.toLocaleString('it-IT')}</p>
                              </div>
                            </div>
                            <Checkbox checked={selectedServiceIds.includes(service.id)} className="rounded-full h-5 w-5" />
                          </div>
                        ))
                      }
                      {catalogServices.filter(s => activeCategory === 'all' || s.category === activeCategory).length === 0 && (
                        <div className="col-span-2 py-20 text-center text-muted-foreground italic">
                          Nessun servizio trovato in questa categoria.
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-10">
                  <div className="space-y-6">
                    {selectedServiceIds.map(id => {
                      const s = catalogServices.find(x => x.id === id);
                      const config = serviceConfigs[id];
                      const isTraining = s?.type === 'formazione';

                      return (
                        <Card key={id} className="border-none shadow-sm bg-slate-50/50 overflow-hidden">
                          <CardHeader className="bg-white border-b py-3 px-4 flex flex-row items-center justify-between">
                            <div className="flex items-center gap-2">
                              {isTraining ? <GraduateIcon className="h-4 w-4 text-primary" /> : <Briefcase className="h-4 w-4 text-primary" />}
                              <CardTitle className="text-sm font-bold">{s?.name}</CardTitle>
                            </div>
                            {isTraining && (
                              <Badge variant="outline" className="text-[9px] uppercase font-black bg-primary/5 text-primary border-primary/20">
                                Servizio Formativo
                              </Badge>
                            )}
                          </CardHeader>
                          <CardContent className="p-4 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div className="space-y-1.5">
                                <Label className="text-[10px] uppercase font-black text-muted-foreground">Quantità</Label>
                                <Input 
                                  type="number" 
                                  min={1} 
                                  value={config.qty} 
                                  onChange={e => setServiceConfigs(prev => ({ ...prev, [id]: { ...prev[id], qty: parseInt(e.target.value) } }))} 
                                  className="bg-white h-9" 
                                  disabled={isTraining} 
                                />
                                {isTraining && <p className="text-[9px] text-muted-foreground italic">Sync con elenco corsisti</p>}
                              </div>
                              <div className="space-y-1.5">
                                <Label className="text-[10px] uppercase font-black text-muted-foreground">Prezzo Unitario (€)</Label>
                                <Input type="number" value={config.price} onChange={e => setServiceConfigs(prev => ({ ...prev, [id]: { ...prev[id], price: parseFloat(e.target.value) } }))} className="bg-white h-9" />
                              </div>
                              <div className="space-y-1.5">
                                <Label className="text-[10px] uppercase font-black text-muted-foreground">Aliquota IVA (%)</Label>
                                <Select value={config.taxRate.toString()} onValueChange={v => setServiceConfigs(prev => ({ ...prev, [id]: { ...prev[id], taxRate: parseInt(v) } }))}>
                                  <SelectTrigger className="bg-white h-9"><SelectValue /></SelectTrigger>
                                  <SelectContent><SelectItem value="22">22%</SelectItem><SelectItem value="10">10%</SelectItem></SelectContent>
                                </Select>
                              </div>
                            </div>

                            {/* Gestione Corsisti per Formazione */}
                            {isTraining && (
                              <div className="space-y-4 pt-4 border-t">
                                <div className="flex items-center justify-between">
                                  <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Elenco Partecipanti ({config.trainees.length})</h4>
                                  <div className="flex gap-2">
                                    <Button 
                                      variant="outline" 
                                      size="sm" 
                                      className="h-8 text-[10px] font-bold gap-2 rounded-lg"
                                      onClick={() => traineeFileInputRef.current?.click()}
                                      disabled={isExtractingTrainees}
                                    >
                                      {isExtractingTrainees ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />} Scansiona Elenco AI
                                    </Button>
                                    <Button 
                                      size="sm" 
                                      className="h-8 text-[10px] font-bold gap-2 rounded-lg"
                                      onClick={() => {
                                        setActiveServiceForTrainee(id);
                                        setIsAddTraineeOpen(true);
                                      }}
                                    >
                                      <Plus className="h-3 w-3" /> Aggiungi Corsista
                                    </Button>
                                    <input 
                                      type="file" 
                                      className="hidden" 
                                      ref={traineeFileInputRef} 
                                      accept="image/*" 
                                      onChange={handleExtractTrainees} 
                                    />
                                  </div>
                                </div>

                                {config.trainees.length > 0 ? (
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                    {config.trainees.map((t) => (
                                      <div key={t.id} className="bg-white p-3 rounded-xl border flex items-center justify-between group">
                                        <div className="flex items-center gap-3">
                                          <div className="bg-slate-100 p-2 rounded-lg">
                                            <User className="h-4 w-4 text-slate-500" />
                                          </div>
                                          <div>
                                            <p className="text-xs font-bold text-slate-700 leading-none mb-1">{t.name}</p>
                                            <p className="text-[10px] text-muted-foreground uppercase font-medium">{t.jobRole || 'Mansione non spec.'}</p>
                                          </div>
                                        </div>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemoveTrainee(id, t.id!)}>
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="bg-white/50 border border-dashed rounded-xl py-8 flex flex-col items-center justify-center text-muted-foreground">
                                    <GraduateIcon className="h-8 w-8 mb-2 opacity-20" />
                                    <p className="text-[10px] font-bold uppercase tracking-widest">Nessun corsista inserito</p>
                                    <p className="text-[9px] mt-1 italic">La quantità verrà incrementata automaticamente all'inserimento</p>
                                  </div>
                                )}
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>

                  <div className="mt-10 space-y-6 pt-6 border-t">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="p-2 bg-primary/10 rounded-lg text-primary">
                        <Paperclip className="h-5 w-5" />
                      </div>
                      <h3 className="text-lg font-black tracking-tight">Note e Allegati per l'Ufficio</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-3">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Comunicazioni per la lavorazione</Label>
                        <Textarea 
                          placeholder="Inserisci qui eventuali note o istruzioni per l'ufficio..." 
                          className="min-h-[150px] bg-white rounded-xl shadow-sm border-slate-200"
                          value={officeNotes}
                          onChange={e => setOfficeNotes(e.target.value)}
                        />
                      </div>
                      
                      <div className="space-y-3">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Documenti e Allegati Contratto</Label>
                        <div 
                          className="border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center bg-white hover:bg-slate-50 transition-colors cursor-pointer group border-slate-200"
                          onClick={() => attachmentFileInputRef.current?.click()}
                        >
                          <Upload className="h-10 w-10 text-muted-foreground mb-3 group-hover:text-primary transition-colors" />
                          <p className="text-sm font-bold text-slate-600 text-center">Trascina o clicca per caricare i file</p>
                          <p className="text-[10px] text-muted-foreground uppercase font-black mt-2 tracking-wider">PDF, Immagini, Word (Max 10MB)</p>
                          <input 
                            type="file" 
                            multiple 
                            className="hidden" 
                            ref={attachmentFileInputRef} 
                            onChange={handleAttachmentUpload} 
                          />
                        </div>
                        
                        {attachments.length > 0 && (
                          <div className="grid grid-cols-1 gap-2 mt-4">
                            {attachments.map((file, idx) => (
                              <div key={idx} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl shadow-sm animate-in fade-in slide-in-from-bottom-1">
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-slate-50 rounded-lg">
                                    <FileText className="h-4 w-4 text-primary" />
                                  </div>
                                  <div className="flex flex-col">
                                    <span className="text-xs font-bold truncate max-w-[180px]">{file.name}</span>
                                    <span className="text-[9px] text-muted-foreground uppercase font-black">{file.size}</span>
                                  </div>
                                </div>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-red-50 rounded-full" onClick={() => removeAttachment(idx)}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 h-full min-h-[500px]">
                  <div className="space-y-8">
                    {/* Acconto e Metodo */}
                    <div className="space-y-4">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest flex items-center gap-2">
                        <HandCoins className="h-3 w-3" /> Acconto e Modalità di Incasso
                      </Label>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-bold">Importo Acconto (€)</Label>
                          <Input 
                            type="number" 
                            value={initialPayment} 
                            onChange={e => setInitialPayment(parseFloat(e.target.value) || 0)}
                            className="h-10 rounded-xl"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-bold">Metodo Incasso</Label>
                          <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                            <SelectTrigger className="h-10 rounded-xl">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="bonifico">Bonifico Bancario</SelectItem>
                              <SelectItem value="contanti">Contanti</SelectItem>
                              <SelectItem value="assegno">Assegno</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>

                    {/* Tipologia Pagamento */}
                    <div className="space-y-4 pt-4 border-t">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Pianificazione Saldo</Label>
                      <RadioGroup 
                        value={isInstallmentPlan ? 'rateale' : 'unica'} 
                        onValueChange={(v) => setIsInstallmentPlan(v === 'rateale')}
                        className="grid grid-cols-2 gap-4"
                      >
                        <div className={cn("p-4 border rounded-2xl cursor-pointer flex items-center space-x-3 transition-all", !isInstallmentPlan ? "border-primary bg-primary/5 shadow-sm" : "bg-white hover:bg-slate-50")} onClick={() => setIsInstallmentPlan(false)}>
                          <RadioGroupItem value="unica" id="unica" />
                          <Label htmlFor="unica" className="font-bold cursor-pointer">Soluzione Unica</Label>
                        </div>
                        <div className={cn("p-4 border rounded-2xl cursor-pointer flex items-center space-x-3 transition-all", isInstallmentPlan ? "border-primary bg-primary/5 shadow-sm" : "bg-white hover:bg-slate-50")} onClick={() => setIsInstallmentPlan(true)}>
                          <RadioGroupItem value="rateale" id="rateale" />
                          <Label htmlFor="rateale" className="font-bold cursor-pointer">Pagamento Rateale</Label>
                        </div>
                      </RadioGroup>
                    </div>

                    {/* Piano Rateale */}
                    {isInstallmentPlan && (
                      <div className="space-y-4 pt-4 animate-in fade-in slide-in-from-top-2">
                        <Alert className="bg-amber-50 border-amber-200 text-amber-800 rounded-2xl border-2">
                          <AlertTriangle className="h-4 w-4" />
                          <AlertTitle className="text-xs font-black uppercase tracking-widest">Autorizzazione Necessaria</AlertTitle>
                          <AlertDescription className="text-[11px] leading-relaxed font-medium">
                            Le lavorazioni con pagamento rateale verranno evidenziate all'ufficio per l'autorizzazione e la definizione del piano finanziario prima dell'avvio tecnico.
                          </AlertDescription>
                        </Alert>

                        <div className="flex items-center justify-between">
                          <Label className="text-[10px] font-black uppercase tracking-wider text-slate-500">Definizione Rate Proposte</Label>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="h-8 text-[10px] font-bold gap-2 rounded-lg border-primary/20 text-primary"
                            onClick={() => setInstallments([...installments, { date: format(new Date(), 'yyyy-MM-dd'), amount: 0, paid: false }])}
                          >
                            <Plus className="h-3 w-3" /> Aggiungi Rata
                          </Button>
                        </div>

                        <div className="space-y-2">
                          {installments.map((inst, idx) => (
                            <div key={idx} className="flex gap-3 items-end bg-white p-4 rounded-2xl border shadow-sm group">
                              <div className="flex-1 space-y-1.5">
                                <Label className="text-[9px] uppercase font-black text-muted-foreground">Scadenza Rata</Label>
                                <Input type="date" value={inst.date} onChange={e => {
                                  const ni = [...installments];
                                  ni[idx].date = e.target.value;
                                  setInstallments(ni);
                                }} className="h-9 rounded-lg" />
                              </div>
                              <div className="flex-1 space-y-1.5">
                                <Label className="text-[9px] uppercase font-black text-muted-foreground">Importo (€)</Label>
                                <Input type="number" value={inst.amount} onChange={e => {
                                  const ni = [...installments];
                                  ni[idx].amount = parseFloat(e.target.value) || 0;
                                  setInstallments(ni);
                                }} className="h-9 rounded-lg font-bold" />
                              </div>
                              <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setInstallments(installments.filter((_, i) => i !== idx))}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                          {installments.length === 0 && (
                            <div className="text-center py-10 bg-slate-50 border border-dashed rounded-2xl text-muted-foreground italic text-xs">
                              Clicca su "Aggiungi Rata" per iniziare a definire il piano.
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-6">
                    <div className="bg-slate-50 p-8 rounded-[2rem] border-2 shadow-inner sticky top-0">
                      <h3 className="font-black text-sm uppercase mb-8 border-b pb-4 text-slate-700 tracking-[0.2em] flex items-center gap-2">
                        <Receipt className="h-4 w-4 text-primary" /> Riepilogo Finanziario
                      </h3>
                      
                      {(() => {
                        const subtotal = selectedServiceIds.reduce((acc, id) => acc + (serviceConfigs[id].price * serviceConfigs[id].qty), 0);
                        const tax = selectedServiceIds.reduce((acc, id) => acc + ((serviceConfigs[id].price * serviceConfigs[id].qty) * (serviceConfigs[id].taxRate / 100)), 0);
                        const total = subtotal + tax - discount;
                        const installmentsSum = installments.reduce((acc, i) => acc + i.amount, 0);
                        const remaining = total - initialPayment - installmentsSum;

                        return (
                          <div className="space-y-6">
                            <div className="space-y-3 pb-6 border-b border-slate-200">
                              <div className="flex justify-between text-xs font-bold text-slate-500 uppercase">
                                <span>Valore Contratto:</span>
                                <span className="text-slate-800">€{total.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                              </div>
                              <div className="flex justify-between text-xs font-black text-green-600 uppercase">
                                <span>Acconto:</span>
                                <span>- €{initialPayment.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                              </div>
                              {isInstallmentPlan && (
                                <div className="flex justify-between text-xs font-black text-blue-600 uppercase">
                                  <span>Pianificato in Rate:</span>
                                  <span>- €{installmentsSum.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                                </div>
                              )}
                            </div>

                            <div className={cn(
                              "p-6 rounded-2xl border-2 flex flex-col items-center gap-1 transition-all",
                              remaining === 0 ? "bg-green-50 border-green-200" : "bg-white border-slate-200 shadow-md"
                            )}>
                              <span className="text-[10px] font-black uppercase text-muted-foreground tracking-[0.2em]">Residuo a Saldo</span>
                              <span className={cn("text-3xl font-black tabular-nums tracking-tighter", remaining === 0 ? "text-green-600" : "text-primary")}>
                                €{remaining.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                              </span>
                              {remaining === 0 && <Badge className="bg-green-600 text-white mt-2 font-black uppercase text-[8px]">Copertura 100%</Badge>}
                            </div>

                            {remaining !== 0 && (
                              <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3">
                                <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
                                <p className="text-[10px] font-black text-red-600 uppercase leading-tight">
                                  {remaining > 0 
                                    ? `Mancano €${remaining.toLocaleString('it-IT')} per bilanciare il piano.` 
                                    : `Eccesso di €${Math.abs(remaining).toLocaleString('it-IT')} rispetto al totale.`}
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              )}

              {step === 6 && (
                <div className="space-y-8">
                  <div className="pt-4">
                    <Label className="text-lg font-black tracking-tight flex items-center gap-3"><PenTool className="h-6 w-6 text-primary" /> Firma del Committente</Label>
                    <p className="text-sm text-muted-foreground mt-1 mb-6">Acquisisci la firma grafica del rappresentante legale per validare il contratto.</p>
                    <div className="flex flex-col items-center">
                      <div className="bg-white border-2 rounded-2xl w-full max-w-[600px] h-[300px] relative overflow-hidden shadow-inner border-slate-200">
                        <canvas ref={canvasRef} width={600} height={300} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={() => setIsDrawing(false)} onMouseLeave={() => setIsDrawing(false)} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={() => setIsDrawing(false)} className="w-full cursor-crosshair touch-none" />
                        {!hasSignature && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 flex-col gap-2">
                            <PenTool className="h-16 w-16" />
                            <p className="text-sm font-black uppercase tracking-widest">Sottoscrivi qui</p>
                          </div>
                        )}
                      </div>
                      <div className="flex gap-4 mt-4">
                        <Button variant="outline" size="sm" className="text-destructive font-bold uppercase text-[10px] border-destructive/20 hover:bg-red-50" onClick={clearCanvas}>
                          <X className="h-3 w-3 mr-1" /> Cancella Firma
                        </Button>
                      </div>
                    </div>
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
                  <Button className="rounded-xl px-8 font-bold h-11" onClick={() => {
                    if (step === 1 && !selectedClientId) return;
                    if (step === 2 && selectedJobTypes.length === 0) return;
                    setStep(step + 1);
                  }}>Prosegui</Button>
                ) : (
                  <Button className="rounded-xl px-10 font-black h-11 shadow-lg shadow-primary/20" onClick={handleCreateJob} disabled={!hasSignature}>Finalizza Contratto</Button>
                )}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Aggiungi Corsista */}
        <Dialog open={isAddTraineeOpen} onOpenChange={setIsAddTraineeOpen}>
          <DialogContent className="sm:max-w-[600px] rounded-2xl overflow-hidden p-0">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <DialogTitle className="text-xl font-black flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-primary" /> Anagrafica Corsista
              </DialogTitle>
              <DialogDescription>Inserisci i dati per la registrazione al corso di formazione.</DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh]">
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2 space-y-1.5">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Nome e Cognome</Label>
                  <Input value={newTrainee.name} onChange={e => setNewTrainee({...newTrainee, name: e.target.value})} placeholder="es. Mario Rossi" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Luogo di Nascita</Label>
                  <Input value={newTrainee.birthPlace} onChange={e => setNewTrainee({...newTrainee, birthPlace: e.target.value})} placeholder="es. Potenza" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Data di Nascita</Label>
                  <Input type="date" value={newTrainee.birthDate} onChange={e => setNewTrainee({...newTrainee, birthDate: e.target.value})} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Mansione / Ruolo</Label>
                  <Input value={newTrainee.jobRole} onChange={e => setNewTrainee({...newTrainee, jobRole: e.target.value})} placeholder="es. Operatore, Addetto..." />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Data Assunzione</Label>
                  <Input type="date" value={newTrainee.hireDate} onChange={e => setNewTrainee({...newTrainee, hireDate: e.target.value})} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Cellulare</Label>
                  <Input value={newTrainee.phone} onChange={e => setNewTrainee({...newTrainee, phone: e.target.value})} placeholder="+39 ..." />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Email</Label>
                  <Input type="email" value={newTrainee.email} onChange={e => setNewTrainee({...newTrainee, email: e.target.value})} placeholder="mario.rossi@email.it" />
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-6 border-t bg-slate-50/50">
              <Button variant="ghost" onClick={() => setIsAddTraineeOpen(false)} className="font-bold">Annulla</Button>
              <Button onClick={handleAddTrainee} className="px-8 font-bold rounded-xl" disabled={!newTrainee.name}>Aggiungi Corsista</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Visualizzazione Contratto Evoluta */}
        <Dialog open={!!viewingContract} onOpenChange={(open) => !open && setViewingContract(null)}>
          <DialogContent className="sm:max-w-[1000px] max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-3">
                    <Briefcase className="h-6 w-6 text-primary" />
                    Gestione Contratto {viewingContract?.id}
                  </DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1">
                    {allClients.find(c => c.id === viewingContract?.clientId)?.name}
                  </DialogDescription>
                </div>
                <div className="flex items-center gap-3">
                  {isAdmin && (
                    <Button variant="outline" size="sm" className="gap-2 font-bold" onClick={handleDownloadPdf} disabled={isExporting}>
                      {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Scarica PDF
                    </Button>
                  )}
                </div>
              </div>
            </DialogHeader>
            
            <Tabs defaultValue="anteprima" className="flex-1 flex flex-col overflow-hidden">
              <div className="px-6 bg-slate-100/50 border-b">
                <TabsList className="bg-transparent h-12 p-0 gap-6">
                  <TabsTrigger value="anteprima" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-bold gap-2">
                    <Eye className="h-4 w-4" /> Anteprima
                  </TabsTrigger>
                  <TabsTrigger value="lavorazioni" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-bold gap-2">
                    <ClipboardList className="h-4 w-4" /> Lavorazioni
                  </TabsTrigger>
                  <TabsTrigger value="pagamenti" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-bold gap-2">
                    <Wallet className="h-4 w-4" /> Pagamenti
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 overflow-hidden">
                <TabsContent value="anteprima" className="h-full m-0 p-0 overflow-y-auto bg-slate-200/30">
                  <div className="p-8">
                    <div id="viewing-contract-preview" className="bg-white shadow-xl mx-auto p-12 min-h-[1000px] border max-w-[800px] text-slate-800 flex flex-col">
                      <div className="flex justify-between items-start border-b-2 border-primary pb-6 mb-8">
                        <div className="space-y-1">
                          {logo && <Image src={logo.imageUrl} alt="Logo" width={180} height={60} className="mb-2 object-contain" />}
                          <h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2>
                          <p className="text-[10px] leading-relaxed italic">Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)</p>
                        </div>
                        <div className="text-right">
                          <h1 className="text-3xl font-black tracking-tighter uppercase">Contratto</h1>
                          <p className="text-sm font-bold text-muted-foreground">ID: {viewingContract?.id}</p>
                        </div>
                      </div>
                      {/* Placeholder per tabella e dettagli - Espandere se necessario */}
                      <p className="text-center text-muted-foreground italic py-20">Contenuto dell'anteprima del contratto...</p>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="lavorazioni" className="h-full m-0 p-8 overflow-y-auto">
                  <div className="space-y-6">
                    <div className="flex items-center justify-between border-b pb-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-primary/10 rounded-lg text-primary">
                          <UserCheck className="h-5 w-5" />
                        </div>
                        <h3 className="font-bold text-lg">Pianificazione Servizi</h3>
                      </div>
                    </div>

                    <div className="border rounded-xl overflow-hidden bg-white shadow-sm">
                      <Table>
                        <TableHeader className="bg-slate-50">
                          <TableRow>
                            <TableHead className="font-black text-[10px] uppercase">Servizio</TableHead>
                            <TableHead className="font-black text-[10px] uppercase">Assegnazione Operatori</TableHead>
                            <TableHead className="font-black text-[10px] uppercase">Stato Lavorazione</TableHead>
                            <TableHead className="font-black text-[10px] uppercase text-center">Quantità</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {viewingContract?.items?.map((item, idx) => (
                            <TableRow key={idx} className="hover:bg-slate-50/50">
                              <TableCell className="font-bold text-sm text-slate-700">{item.name}</TableCell>
                              <TableCell>
                                <Popover>
                                  <PopoverTrigger asChild>
                                    <Button variant="outline" size="sm" className="h-9 w-[220px] justify-between text-xs font-bold">
                                      <span className="truncate">
                                        {item.assignedToIds && item.assignedToIds.length > 0 
                                          ? `${item.assignedToIds.length} Assegnati` 
                                          : "Seleziona operatori..."}
                                      </span>
                                      <Plus className="h-3 w-3 ml-2 opacity-50" />
                                    </Button>
                                  </PopoverTrigger>
                                  <PopoverContent className="w-[250px] p-2" align="start">
                                    <div className="space-y-1">
                                      <p className="text-[10px] font-black uppercase text-muted-foreground px-2 py-1 border-b mb-1">Incaricati Ufficio</p>
                                      <ScrollArea className="h-[200px]">
                                        {officeUsers.map(u => (
                                          <div key={u.id} className="flex items-center space-x-2 p-2 hover:bg-slate-50 rounded-md cursor-pointer" onClick={() => handleToggleAssignItem(idx, u.id)}>
                                            <Checkbox checked={item.assignedToIds?.includes(u.id)} onCheckedChange={() => handleToggleAssignItem(idx, u.id)} />
                                            <Label className="text-xs font-medium cursor-pointer flex-1">{u.name}</Label>
                                          </div>
                                        ))}
                                      </ScrollArea>
                                    </div>
                                  </PopoverContent>
                                </Popover>
                              </TableCell>
                              <TableCell>
                                <Select 
                                  value={item.status || 'pending'} 
                                  onValueChange={(v) => handleUpdateItemStatus(idx, v)}
                                >
                                  <SelectTrigger className={cn(
                                    "h-8 text-[9px] font-black uppercase px-3 w-[140px]",
                                    item.status === 'completed' ? "border-green-200 text-green-700 bg-green-50" :
                                    item.status === 'suspended' ? "border-red-200 text-red-700 bg-red-50" :
                                    item.status === 'in_progress' ? "border-blue-200 text-blue-700 bg-blue-50" :
                                    "border-slate-200 text-slate-600 bg-slate-50"
                                  )}>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="pending" className="text-[10px] font-bold">IN ATTESA</SelectItem>
                                    <SelectItem value="in_progress" className="text-[10px] font-bold">IN CORSO</SelectItem>
                                    <SelectItem value="suspended" className="text-[10px] font-bold text-red-600">SOSPESA</SelectItem>
                                    <SelectItem value="completed" className="text-[10px] font-bold text-green-600">COMPLETATA</SelectItem>
                                  </SelectContent>
                                </Select>
                              </TableCell>
                              <TableCell className="text-center font-bold text-xs">{item.qty}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="pagamenti" className="h-full m-0 p-8 overflow-y-auto">
                  {/* Riepilogo pagamenti... */}
                  <div className="h-full flex items-center justify-center text-muted-foreground italic">
                    Dati finanziari del contratto...
                  </div>
                </TabsContent>
              </div>
            </Tabs>
            
            <DialogFooter className="p-6 border-t bg-slate-50/50">
              <Button variant="outline" className="font-bold rounded-xl px-8" onClick={() => setViewingContract(null)}>Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Hidden Export Container per PDF */}
        <div className="fixed -left-[2000px] top-0 pointer-events-none">
          <div id="viewing-contract-export-container" className="bg-white p-12 min-h-[1000px] border max-w-[800px] text-slate-800 flex flex-col">
            {/* Template per esportazione PDF */}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
