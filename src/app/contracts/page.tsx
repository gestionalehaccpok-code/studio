"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  Wand2, 
  Loader2, 
  FileText, 
  ChevronRight, 
  Check, 
  UserPlus, 
  Calendar,
  Trash2,
  Euro,
  PenTool,
  Smartphone,
  Wallet,
  Receipt,
  User,
  Edit2,
  Briefcase,
  MapPin,
  Mail,
  Phone,
  Eye,
  Send,
  Download,
  Share2,
  Paperclip,
  Clock,
  Upload,
  FileUp,
  X,
  Eraser,
  RefreshCw,
  CheckCircle2,
  PlusCircle
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { MOCK_SERVICES } from "@/lib/mock-data";
import { useState, useEffect, useMemo, useRef } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { suggestContractClauses } from "@/ai/flows/ai-contract-clause-suggester";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { addMonths, format } from "date-fns";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Contract, Client, PaymentStatus } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import ClientForm from "@/components/clients/ClientForm";

type Corsista = { 
  id: string; 
  nome: string; 
  cognome: string; 
  luogoNascita: string; 
  dataNascita: string; 
  mansione: string; 
  dataAssunzione: string; 
  email: string; 
  telefono: string;
};

type PaymentRecord = {
  id: string;
  date: string;
  amount: number;
  method: string;
  note: string;
};

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob } = useJobs();
  const { clients: allClients, addClient } = useClients();
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [aiContext, setAiContext] = useState("");
  const [suggestedClauses, setSuggestedClauses] = useState<string[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const { toast } = useToast();

  // Mock currentUser
  const currentUser = { id: "1", name: "Marco Rossi", role: "superadmin" };
  const canManagePayments = currentUser.role === 'superadmin' || currentUser.role === 'ufficio';

  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [clientSearch, setClientSearch] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [isAddingNewClient, setIsAddingNewClient] = useState(false);
  
  const [newClientData, setNewClientData] = useState<Partial<Client>>({
    name: "",
    legalRepresentative: "",
    vatNumber: "",
    address: "",
    city: "",
    province: "",
    isLegalSameAsOperating: true,
    legalAddress: "",
    legalCity: "",
    legalProvince: "",
    pec: "",
    sdi: "",
    email: "",
    phone: "",
    assignedUserIds: [],
  });

  const [selectedJobTypes, setSelectedJobTypes] = useState<string[]>([]);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  
  const [serviceSearch, setServiceSearch] = useState("");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [serviceConfigs, setServiceConfigs] = useState<Record<string, { qty: number, price: number, taxRate: number }>>({});
  const [serviceCorsisti, setServiceCorsisti] = useState<Record<string, Corsista[]>>({});

  const [isCorsistaModalOpen, setIsCorsistaModalOpen] = useState(false);
  const [currentServiceIdForCorsista, setCurrentServiceIdForCorsista] = useState<string | null>(null);
  const [editingCorsista, setEditingCorsista] = useState<Corsista | null>(null);

  const [officeNotes, setOfficeNotes] = useState("");
  const [attachments, setAttachments] = useState<Array<{ name: string, size: string }>>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [signatureMethod, setSignatureMethod] = useState("grafica");
  const [paymentMethod, setPaymentMethod] = useState("bonifico");
  const [acconto, setAcconto] = useState(0);

  // Pagamenti
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [newPayment, setNewPayment] = useState({
    amount: "",
    date: format(new Date(), 'yyyy-MM-dd'),
    method: "bonifico",
    note: ""
  });

  // Firma states
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isVerified, setIsVerified] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleAiSuggest = async () => {
    if (!aiContext) return;
    setIsSuggesting(true);
    try {
      const result = await suggestContractClauses({
        contractType: "Service Agreement",
        context: aiContext,
      });
      setSuggestedClauses(result.suggestedClauses);
      toast({ title: "Suggerimenti generati", description: "L'AI ha prodotto nuove clausole." });
    } catch (err) {
      toast({ title: "Errore", description: "Impossibile generare clausole.", variant: "destructive" });
    } finally {
      setIsSuggesting(false);
    }
  };

  const filteredClients = useMemo(() => {
    return allClients.filter(c => 
      c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
      c.vatNumber.includes(clientSearch)
    );
  }, [allClients, clientSearch]);

  const filteredServices = useMemo(() => {
    return MOCK_SERVICES.filter(s => 
      s.name.toLowerCase().includes(serviceSearch.toLowerCase()) &&
      s.type !== 'visita ispettiva'
    );
  }, [serviceSearch]);

  const subtotalValue = useMemo(() => {
    return selectedServiceIds.reduce((acc, id) => {
      const config = serviceConfigs[id];
      if (!config) return acc;
      return acc + (config.price * config.qty);
    }, 0);
  }, [selectedServiceIds, serviceConfigs]);

  const totalTaxValue = useMemo(() => {
    return selectedServiceIds.reduce((acc, id) => {
      const config = serviceConfigs[id];
      if (!config) return acc;
      return acc + ((config.price * config.qty) * (config.taxRate / 100));
    }, 0);
  }, [selectedServiceIds, serviceConfigs]);

  const totalValue = subtotalValue + totalTaxValue;

  const selectedJob = useMemo(() => {
    if (!selectedJobId) return null;
    return allJobs.find(c => c.id === selectedJobId);
  }, [selectedJobId, allJobs]);

  const selectedJobClient = useMemo(() => {
    if (!selectedJob) return null;
    return allClients.find(c => c.id === selectedJob.clientId);
  }, [selectedJob, allClients]);

  // Mocked payments list (in a real app this would be in the contract object)
  const jobPayments = useMemo(() => {
    if (!selectedJob) return [];
    // Simulo che ogni contratto abbia almeno l'acconto se non è 'non_saldato'
    if (selectedJob.paymentStatus === 'non_saldato') return [];
    return [
      { id: 'pay-1', date: '2024-05-15', amount: 500, method: 'bonifico', note: 'Acconto stipula' }
    ];
  }, [selectedJob]);

  const totalPaid = useMemo(() => {
    return jobPayments.reduce((acc, p) => acc + p.amount, 0);
  }, [jobPayments]);

  const handleRegisterPayment = () => {
    if (!selectedJobId || !newPayment.amount) return;

    const amount = parseFloat(newPayment.amount);
    if (isNaN(amount)) return;

    // In a real app, we would add a payment record to a subcollection
    // Here we just update the contract status based on the new total
    const currentTotalPaid = totalPaid + amount;
    const finalTotalValue = selectedJob?.value || 0;

    let newStatus: PaymentStatus = 'parziale';
    if (currentTotalPaid >= finalTotalValue) {
      newStatus = 'saldato';
    }

    updateJob(selectedJobId, { paymentStatus: newStatus });
    
    toast({
      title: "Pagamento Registrato",
      description: `Incasso di €${amount.toLocaleString()} registrato per il contratto ${selectedJobId}.`
    });

    setIsPaymentDialogOpen(false);
    setNewPayment({
      amount: "",
      date: format(new Date(), 'yyyy-MM-dd'),
      method: "bonifico",
      note: ""
    });
  };

  const resetJobModal = () => {
    setStep(1);
    setClientSearch("");
    setSelectedClientId(null);
    setIsAddingNewClient(false);
    setNewClientData({
      name: "",
      legalRepresentative: "",
      vatNumber: "",
      address: "",
      city: "",
      province: "",
      isLegalSameAsOperating: true,
      legalAddress: "",
      legalCity: "",
      legalProvince: "",
      pec: "",
      sdi: "",
      email: "",
      phone: "",
      assignedUserIds: [],
    });
    setSelectedJobTypes([]);
    setSelectedServiceIds([]);
    setServiceConfigs({});
    setServiceCorsisti({});
    setServiceSearch("");
    setOfficeNotes("");
    setAttachments([]);
    setSignatureMethod("grafica");
    setPaymentMethod("bonifico");
    setAcconto(0);
    setHasSignature(false);
    setOtpSent(false);
    setOtpCode("");
    setIsVerified(false);
  };

  const handleCreateJob = () => {
    let finalClientId = selectedClientId;
    let clientName = "";

    if (isAddingNewClient) {
      if (!newClientData.name || !newClientData.vatNumber || !newClientData.email) {
        toast({ title: "Attenzione", description: "Compila i dati obbligatori del nuovo cliente.", variant: "destructive" });
        return;
      }

      const newClientId = `CLI-${Date.now()}`;
      const assignedIds = [...(newClientData.assignedUserIds || [])];
      if ((currentUser.role === 'consulente' || currentUser.role === 'capo area') && !assignedIds.includes(currentUser.id)) {
        assignedIds.push(currentUser.id);
      }

      const clientToRegister: Client = {
        id: newClientId,
        name: newClientData.name!,
        legalRepresentative: newClientData.legalRepresentative || "",
        vatNumber: newClientData.vatNumber!,
        address: newClientData.address || "",
        city: newClientData.city || "",
        province: newClientData.province || "",
        isLegalSameAsOperating: newClientData.isLegalSameAsOperating || false,
        legalAddress: newClientData.isLegalSameAsOperating ? newClientData.address : newClientData.legalAddress,
        legalCity: newClientData.isLegalSameAsOperating ? newClientData.city : newClientData.legalCity,
        legalProvince: newClientData.isLegalSameAsOperating ? newClientData.province : newClientData.legalProvince,
        pec: newClientData.pec || "",
        sdi: newClientData.sdi || "",
        email: newClientData.email!,
        phone: newClientData.phone || "",
        contractIds: [],
        assignedUserIds: assignedIds,
      };

      addClient(clientToRegister);
      finalClientId = newClientId;
      clientName = clientToRegister.name;
    } else {
      clientName = allClients.find(c => c.id === selectedClientId)?.name || "Cliente";
    }
    
    const newJob: Contract = {
      id: `PRT-${format(new Date(), 'yyyy')}-${(allJobs.length + 1).toString().padStart(3, '0')}`,
      clientId: finalClientId || 'new-client',
      title: `Contratto per ${clientName}`,
      status: 'active',
      type: selectedJobTypes.join(' + '),
      startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: format(addMonths(new Date(), 12), 'yyyy-MM-dd'),
      value: totalValue,
      clauses: [],
      paymentStatus: 'non_saldato',
    };

    addJob(newJob);

    toast({ 
      title: "Contratto Creato", 
      description: `Il contratto per ${clientName} è stato attivato correttamente.` 
    });
    setIsNewJobOpen(false);
    resetJobModal();
  };

  const toggleService = (id: string) => {
    const isSelected = selectedServiceIds.includes(id);
    if (isSelected) {
      setSelectedServiceIds(prev => prev.filter(sId => sId !== id));
      const newConfigs = { ...serviceConfigs };
      delete newConfigs[id];
      setServiceConfigs(newConfigs);
      const newCorsisti = { ...serviceCorsisti };
      delete newCorsisti[id];
      setServiceCorsisti(newCorsisti);
    } else {
      const service = MOCK_SERVICES.find(s => s.id === id);
      setSelectedServiceIds(prev => [...prev, id]);
      setServiceConfigs(prev => ({
        ...prev,
        [id]: { qty: 1, price: service?.price || 0, taxRate: service?.taxRate || 22 }
      }));
      if (service?.type === 'formazione') {
        setServiceCorsisti(prev => ({
          ...prev,
          [id]: []
        }));
      }
    }
  };

  const updateServiceConfig = (id: string, field: 'qty' | 'price' | 'taxRate', value: number) => {
    setServiceConfigs(prev => ({
      ...prev,
      [id]: { ...prev[id], [field]: value }
    }));
  };

  const openCorsistaModal = (serviceId: string, corsista?: Corsista) => {
    setCurrentServiceIdForCorsista(serviceId);
    if (corsista) {
      setEditingCorsista({ ...corsista });
    } else {
      setEditingCorsista({
        id: Date.now().toString(),
        nome: "",
        cognome: "",
        luogoNascita: "",
        dataNascita: "",
        mansione: "",
        dataAssunzione: "",
        email: "",
        telefono: ""
      });
    }
    setIsCorsistaModalOpen(true);
  };

  const handleSaveCorsista = () => {
    if (!currentServiceIdForCorsista || !editingCorsista) return;

    const existing = serviceCorsisti[currentServiceIdForCorsista] || [];
    const index = existing.findIndex(c => c.id === editingCorsista.id);
    
    let newList: Corsista[];
    if (index > -1) {
      newList = existing.map(c => c.id === editingCorsista.id ? editingCorsista : c);
    } else {
      newList = [...existing, editingCorsista];
    }

    setServiceCorsisti(prev => ({
      ...prev,
      [currentServiceIdForCorsista]: newList
    }));

    updateServiceConfig(currentServiceIdForCorsista, 'qty', newList.length);
    setIsCorsistaModalOpen(false);
    setEditingCorsista(null);
  };

  const removeCorsista = (serviceId: string, corsistaId: string) => {
    const newList = (serviceCorsisti[serviceId] || []).filter(c => c.id !== corsistaId);
    setServiceCorsisti(prev => ({
      ...prev,
      [serviceId]: newList
    }));
    updateServiceConfig(serviceId, 'qty', Math.max(1, newList.length));
  };

  const toggleJobType = (type: string) => {
    setSelectedJobTypes(prev => {
      if (prev.includes(type)) {
        return prev.filter(t => t !== type);
      } else {
        let newTypes = [...prev, type];
        if (type === 'nuovo') {
          newTypes = newTypes.filter(t => t !== 'rinnovo');
        } else if (type === 'rinnovo') {
          newTypes = newTypes.filter(t => t !== 'nuovo');
        }
        return newTypes;
      }
    });
  };

  const getEstimatedExpiry = (duration: string) => {
    if (duration === "Una tantum") return "Senza scadenza";
    const monthsMatch = duration.match(/(\d+)/);
    if (!monthsMatch) return "Data non stimabile";
    const months = parseInt(monthsMatch[1]);
    return format(addMonths(new Date(), months), "dd/MM/yyyy");
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ('touches' in e) ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = ('touches' in e) ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ('touches' in e) ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = ('touches' in e) ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasSignature(true);
  };

  const stopDrawing = () => setIsDrawing(false);

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  const handleSendOtp = () => {
    if (!phoneNumber) {
      toast({ title: "Attenzione", description: "Inserisci un numero di cellulare.", variant: "destructive" });
      return;
    }
    setOtpSent(true);
    toast({ title: "WhatsApp Inviato", description: "Codice OTP simulato: 123456", duration: 5000 });
  };

  const handleVerifyOtp = () => {
    if (otpCode === "123456") {
      setIsVerifying(true);
      setTimeout(() => {
        setIsVerifying(false);
        setIsVerified(true);
        toast({ title: "Firma Verificata", description: "Identità confermata tramite OTP." });
      }, 1000);
    } else {
      toast({ title: "Codice Errato", description: "Il codice inserito non è valido.", variant: "destructive" });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map(f => ({
        name: f.name,
        size: (f.size / 1024).toFixed(1) + ' KB'
      }));
      setAttachments([...attachments, ...newFiles]);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(attachments.filter((_, i) => i !== index));
  };

  const maxSteps = 5;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Contratti</h1>
            <p className="text-muted-foreground">Gestione centralizzata di tutti i contratti e le commesse.</p>
          </div>
          <div className="flex items-center gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2 bg-accent/10 border-accent/20 text-primary hover:bg-accent/20">
                  <Wand2 className="h-4 w-4" /> Assistente Clausole AI
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Wand2 className="h-5 w-5 text-accent" /> Assistente AI per Clausole
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Descrivi il contesto del contratto</label>
                    <Textarea 
                      placeholder="Esempio: Accordo per fornitura servizi IT con clausole di penale per ritardo e riservatezza dati sensibili..."
                      value={aiContext}
                      onChange={(e) => setAiContext(e.target.value)}
                      className="min-h-[120px]"
                    />
                  </div>
                  {suggestedClauses.length > 0 && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Clausole Suggerite</label>
                      <div className="max-h-[250px] overflow-y-auto space-y-2 p-3 bg-muted rounded-md text-sm">
                        {suggestedClauses.map((c, i) => (
                          <div key={i} className="p-2 bg-card rounded border shadow-sm">{c}</div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <DialogFooter>
                  <Button onClick={handleAiSuggest} disabled={isSuggesting || !aiContext} className="w-full">
                    {isSuggesting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generando...</> : "Genera Suggerimenti"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={isNewJobOpen} onOpenChange={(open) => { setIsNewJobOpen(open); if (!open) resetJobModal(); }}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" /> Nuovo Contratto
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col">
                <DialogHeader>
                  <DialogTitle>Nuovo Contratto - Step {step} di {maxSteps}</DialogTitle>
                </DialogHeader>
                
                <div className="flex-1 overflow-y-auto px-1">
                  {step === 1 && (
                    <div className="space-y-4 py-4">
                      <div className="flex items-center justify-between">
                        <Label className="text-base">Seleziona Cliente</Label>
                        <Button variant="ghost" size="sm" className="text-primary gap-1" onClick={() => setIsAddingNewClient(!isAddingNewClient)}>
                          {isAddingNewClient ? <><Search className="h-3 w-3" /> Cerca Esistente</> : <><UserPlus className="h-3 w-3" /> Nuovo Cliente</>}
                        </Button>
                      </div>

                      {!isAddingNewClient ? (
                        <div className="space-y-3">
                          <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input placeholder="Cerca per nome o P.IVA..." className="pl-9" value={clientSearch} onChange={(e) => setClientSearch(e.target.value)} />
                          </div>
                          <ScrollArea className="h-[250px] border rounded-md p-2">
                            <div className="space-y-1">
                              {filteredClients.map(client => (
                                <button key={client.id} className={`w-full flex items-center justify-between p-2 text-sm rounded-sm hover:bg-accent transition-colors ${selectedClientId === client.id ? 'bg-accent text-accent-foreground' : ''}`} onClick={() => setSelectedClientId(client.id)}>
                                  <div className="flex flex-col items-start">
                                    <span className="font-medium">{client.name}</span>
                                    <span className="text-xs text-muted-foreground">{client.vatNumber}</span>
                                  </div>
                                  {selectedClientId === client.id && <Check className="h-4 w-4 text-primary" />}
                                </button>
                              ))}
                            </div>
                          </ScrollArea>
                        </div>
                      ) : (
                        <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                          <ClientForm formData={newClientData} setFormData={setNewClientData} />
                        </div>
                      )}
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-6 py-4">
                      <Label className="text-base">Tipologia di Contratto</Label>
                      <div className="grid gap-3 p-4 border rounded-lg bg-muted/20">
                        <div className="flex items-center space-x-3">
                          <Checkbox id="type-nuovo" checked={selectedJobTypes.includes('nuovo')} onCheckedChange={() => toggleJobType('nuovo')} />
                          <Label htmlFor="type-nuovo" className="cursor-pointer font-medium">Nuovo Contratto</Label>
                        </div>
                        <div className="flex items-center space-x-3">
                          <Checkbox id="type-rinnovo" checked={selectedJobTypes.includes('rinnovo')} onCheckedChange={() => toggleJobType('rinnovo')} />
                          <Label htmlFor="type-rinnovo" className="cursor-pointer font-medium">Rinnovo Contratto</Label>
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 3 && (
                    <div className="space-y-4 py-4">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Cerca servizio..." className="pl-9" value={serviceSearch} onChange={(e) => setServiceSearch(e.target.value)} />
                      </div>
                      
                      <ScrollArea className="h-[400px] border rounded-md p-4">
                        <div className="space-y-6">
                          {filteredServices.map(service => {
                            const isSelected = selectedServiceIds.includes(service.id);
                            const config = serviceConfigs[service.id];
                            const corsisti = serviceCorsisti[service.id] || [];
                            return (
                              <div key={service.id} className={`flex flex-col gap-3 p-3 rounded-lg border transition-colors ${isSelected ? 'bg-primary/5 border-primary/30' : 'hover:bg-accent/50'}`}>
                                <div className="flex items-start space-x-3">
                                  <Checkbox id={service.id} checked={isSelected} onCheckedChange={() => toggleService(service.id)} />
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                      <Label htmlFor={service.id} className="text-sm font-bold cursor-pointer">{service.name}</Label>
                                      {service.type === 'formazione' && <Badge variant="outline" className="text-[10px] h-4 bg-blue-50 text-blue-700">FORMAZIONE</Badge>}
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-1">Scadenza stimata: {getEstimatedExpiry(service.duration)}</p>
                                  </div>
                                </div>
                                {isSelected && (
                                  <div className="grid grid-cols-2 gap-4 pl-7">
                                    <div className="space-y-1.5">
                                      <Label className="text-[10px] uppercase">Quantità</Label>
                                      <Input type="number" min="1" value={config?.qty} onChange={(e) => updateServiceConfig(service.id, 'qty', parseInt(e.target.value) || 1)} className="h-8" />
                                    </div>
                                    <div className="space-y-1.5">
                                      <Label className="text-[10px] uppercase">Prezzo Unit. (€)</Label>
                                      <Input type="number" value={config?.price} onChange={(e) => updateServiceConfig(service.id, 'price', parseFloat(e.target.value) || 0)} className="h-8" />
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </ScrollArea>
                    </div>
                  )}

                  {step === 4 && (
                    <div className="space-y-8 py-4">
                      <section className="space-y-4">
                        <Label className="text-base flex items-center gap-2"><Paperclip className="h-5 w-5" /> Allegati e Documentazione</Label>
                        <div className="border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center bg-muted/5 cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                          <input type="file" multiple className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
                          <Upload className="h-6 w-6 text-primary mb-2" />
                          <p className="text-sm font-medium">Clicca per caricare documenti</p>
                        </div>
                        {attachments.map((f, i) => (
                          <div key={i} className="flex items-center justify-between p-2 bg-white rounded border text-xs">
                            <span className="font-medium">{f.name}</span>
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeAttachment(i)}><X className="h-3 w-3" /></Button>
                          </div>
                        ))}
                      </section>
                      <section className="space-y-4">
                        <Label className="text-base flex items-center gap-2"><FileText className="h-5 w-5" /> Note Interne Ufficio</Label>
                        <Textarea placeholder="..." value={officeNotes} onChange={(e) => setOfficeNotes(e.target.value)} className="min-h-[120px]" />
                      </section>
                    </div>
                  )}

                  {step === 5 && (
                    <div className="space-y-8 py-4">
                      <section className="space-y-4">
                        <h3 className="font-bold text-lg flex items-center gap-2"><Receipt className="h-5 w-5" /> Riepilogo Economico</h3>
                        <div className="border rounded-xl overflow-hidden bg-card">
                          <Table>
                            <TableHeader className="bg-muted/50">
                              <TableRow>
                                <TableHead className="text-[10px] uppercase">Servizio</TableHead>
                                <TableHead className="text-[10px] uppercase text-center">Qtà</TableHead>
                                <TableHead className="text-[10px] uppercase text-right">Tot. Parziale</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {selectedServiceIds.map(id => {
                                const s = MOCK_SERVICES.find(x => x.id === id);
                                const c = serviceConfigs[id];
                                if (!s || !c) return null;
                                return (
                                  <TableRow key={id}>
                                    <TableCell className="text-xs">{s.name}</TableCell>
                                    <TableCell className="text-xs text-center">{c.qty}</TableCell>
                                    <TableCell className="text-xs text-right font-bold">€{(c.price * c.qty).toLocaleString()}</TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                          <div className="bg-primary/5 p-4 space-y-2 border-t">
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Imponibile</span>
                              <span className="font-bold">€{subtotalValue.toLocaleString()}</span>
                            </div>
                            <Separator />
                            <div className="flex justify-between items-center pt-1">
                              <span className="text-base font-black text-primary">TOTALE CONTRATTO</span>
                              <span className="text-2xl font-black text-primary">€{totalValue.toLocaleString()}</span>
                            </div>
                          </div>
                        </div>
                      </section>

                      <section className="space-y-4">
                        <h3 className="font-bold text-lg flex items-center gap-2"><PenTool className="h-5 w-5" /> Sottoscrizione Digitale</h3>
                        <RadioGroup defaultValue={signatureMethod} onValueChange={setSignatureMethod} className="grid grid-cols-2 gap-4">
                          <Label htmlFor="sig-grafica" className="flex flex-col items-center p-4 border rounded-xl cursor-pointer hover:bg-accent/5">
                            <RadioGroupItem value="grafica" id="sig-grafica" className="sr-only" />
                            <PenTool className="mb-2 h-6 w-6" />
                            <span className="text-sm font-bold">Firma a Schermo</span>
                          </Label>
                          <Label htmlFor="sig-otp" className="flex flex-col items-center p-4 border rounded-xl cursor-pointer hover:bg-accent/5">
                            <RadioGroupItem value="otp" id="sig-otp" className="sr-only" />
                            <Smartphone className="mb-2 h-6 w-6" />
                            <span className="text-sm font-bold">OTP WhatsApp</span>
                          </Label>
                        </RadioGroup>

                        <div className="mt-4 p-4 border rounded-xl bg-muted/20 min-h-[200px]">
                          {signatureMethod === 'grafica' ? (
                            <div className="flex flex-col items-center">
                              <canvas ref={canvasRef} width={500} height={120} className="bg-white border rounded shadow-inner cursor-crosshair" onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onMouseLeave={stopDrawing} />
                              <Button variant="ghost" size="sm" className="mt-2 text-xs" onClick={clearSignature}>Pulisci firma</Button>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              <div className="flex gap-2">
                                <Input placeholder="+39 3XX XXXXXXX" value={phoneNumber} onChange={e => setPhoneNumber(e.target.value)} disabled={otpSent || isVerified} />
                                {!otpSent && <Button onClick={handleSendOtp}>Invia Codice</Button>}
                              </div>
                              {otpSent && !isVerified && (
                                <div className="flex gap-2 animate-in zoom-in-95">
                                  <Input placeholder="Codice 123456" value={otpCode} onChange={e => setOtpCode(e.target.value)} />
                                  <Button onClick={handleVerifyOtp} disabled={otpCode.length !== 6}>Verifica</Button>
                                </div>
                              )}
                              {isVerified && <div className="text-center text-green-600 font-bold">Identità Verificata</div>}
                            </div>
                          )}
                        </div>
                      </section>
                    </div>
                  )}
                </div>

                <DialogFooter className="border-t pt-4">
                  {step > 1 && <Button variant="outline" onClick={() => setStep(step - 1)}>Indietro</Button>}
                  <div className="ml-auto">
                    {step < maxSteps ? (
                      <Button onClick={() => setStep(step + 1)} disabled={(step === 1 && !selectedClientId && !newClientData.name)}>Avanti</Button>
                    ) : (
                      <Button onClick={handleCreateJob} disabled={selectedServiceIds.length === 0}>Salva Contratto</Button>
                    )}
                  </div>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b">
              <div className="flex items-center justify-between">
                <DialogTitle className="flex items-center gap-2 text-2xl">
                  <Briefcase className="h-6 w-6 text-primary" /> 
                  Dettagli Contratto {selectedJobId}
                </DialogTitle>
                <div className="flex items-center gap-2">
                  <Badge className="bg-green-100 text-green-700">IN CORSO</Badge>
                  <Badge variant="outline" className="uppercase">{selectedJob?.type}</Badge>
                </div>
              </div>
            </DialogHeader>

            <Tabs defaultValue="preview" className="flex-1 flex flex-col min-h-0">
              <div className="px-6 border-b bg-muted/20">
                <TabsList className="bg-transparent border-none h-12 gap-6">
                  <TabsTrigger value="preview" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2">
                    <FileText className="h-4 w-4" /> Anteprima
                  </TabsTrigger>
                  <TabsTrigger value="pagamenti" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2">
                    <Wallet className="h-4 w-4" /> Pagamenti
                  </TabsTrigger>
                  <TabsTrigger value="lavorazioni" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2">
                    <Briefcase className="h-4 w-4" /> Lavorazioni
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 overflow-hidden">
                <TabsContent value="preview" className="h-full m-0 p-6 bg-slate-100/50 overflow-y-auto">
                  <div className="max-w-[800px] mx-auto">
                    <Card className="p-12 min-h-[800px] bg-white shadow-lg">
                      <div className="flex justify-between items-start mb-12">
                        <div className="space-y-1">
                          <h2 className="text-3xl font-black text-primary italic">VINSYSTEM 2.0 AI</h2>
                          <p className="text-[10px] text-muted-foreground uppercase">Chemical SpA Solutions</p>
                        </div>
                        <div className="text-right text-sm">
                          <p className="font-bold">Protocollo: {selectedJobId}</p>
                          <p>Data: {isMounted ? format(new Date(), 'dd/MM/yyyy') : '...'}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-12 mb-12 text-sm">
                        <div className="space-y-1">
                          <p className="font-bold border-b mb-2 uppercase text-[10px] text-muted-foreground">Prestatore</p>
                          <p className="font-bold">Vinsystem 2.0 AI Srl</p>
                          <p>Via dell'Innovazione 12, Milano</p>
                        </div>
                        <div className="space-y-1">
                          <p className="font-bold border-b mb-2 uppercase text-[10px] text-muted-foreground">Committente</p>
                          <p className="font-bold">{selectedJobClient?.name}</p>
                          <p>{selectedJobClient?.address}, {selectedJobClient?.city}</p>
                        </div>
                      </div>
                    </Card>
                  </div>
                </TabsContent>

                <TabsContent value="pagamenti" className="h-full m-0 p-6 overflow-y-auto">
                  <div className="grid md:grid-cols-3 gap-6">
                    <Card className="col-span-2 shadow-none border">
                      <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                          <CardTitle className="text-lg">Storico Incassi</CardTitle>
                          <CardDescription>Pagamenti registrati per questa commessa.</CardDescription>
                        </div>
                        {canManagePayments && (
                          <Button size="sm" className="gap-2" onClick={() => setIsPaymentDialogOpen(true)}>
                            <PlusCircle className="h-4 w-4" /> Registra Pagamento
                          </Button>
                        )}
                      </CardHeader>
                      <CardContent>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Data</TableHead>
                              <TableHead>Metodo</TableHead>
                              <TableHead className="text-right">Importo</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {jobPayments.map(p => (
                              <TableRow key={p.id}>
                                <TableCell className="text-sm">{p.date}</TableCell>
                                <TableCell className="text-sm capitalize">{p.method}</TableCell>
                                <TableCell className="text-sm text-right font-bold">€{p.amount.toLocaleString()}</TableCell>
                              </TableRow>
                            ))}
                            {jobPayments.length === 0 && (
                              <TableRow>
                                <TableCell colSpan={3} className="text-center italic py-4 text-muted-foreground">Nessun pagamento registrato</TableCell>
                              </TableRow>
                            )}
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>
                    <div className="space-y-6">
                      <Card className="bg-primary/5 shadow-none border">
                        <CardHeader><CardTitle className="text-base">Stato Contabile</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Valore Totale</span>
                            <span className="font-bold">€{selectedJob?.value.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Incassato</span>
                            <span className="font-bold text-green-600">€{totalPaid.toLocaleString()}</span>
                          </div>
                          <Separator />
                          <div className="flex justify-between text-sm">
                            <span className="font-bold">Residuo</span>
                            <span className="font-bold text-destructive">€{(selectedJob ? (selectedJob.value - totalPaid) : 0).toLocaleString()}</span>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="lavorazioni" className="h-full m-0 p-6 overflow-y-auto">
                  <div className="border rounded-xl bg-white overflow-hidden">
                    <Table>
                      <TableHeader className="bg-muted/50">
                        <TableRow>
                          <TableHead>Servizio</TableHead>
                          <TableHead>Tipo</TableHead>
                          <TableHead className="text-right">Azioni</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow>
                          <TableCell className="font-medium">Audit Sicurezza Livello 1</TableCell>
                          <TableCell><Badge variant="outline">Ispezione</Badge></TableCell>
                          <TableCell className="text-right"><Button variant="ghost" size="sm">Verbale</Button></TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          </DialogContent>
        </Dialog>

        <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><Euro className="h-5 w-5" /> Registra Pagamento</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label>Importo Incassato (€)</Label>
                <Input type="number" placeholder="0.00" value={newPayment.amount} onChange={e => setNewPayment({...newPayment, amount: e.target.value})} />
              </div>
              <div className="space-y-1.5">
                <Label>Metodo</Label>
                <Select value={newPayment.method} onValueChange={v => setNewPayment({...newPayment, method: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bonifico">Bonifico</SelectItem>
                    <SelectItem value="assegno">Assegno</SelectItem>
                    <SelectItem value="contanti">Contanti</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Note</Label>
                <Textarea value={newPayment.note} onChange={e => setNewPayment({...newPayment, note: e.target.value})} />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleRegisterPayment} className="w-full">Conferma Pagamento</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Card className="shadow-sm border-none">
          <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <CardTitle>Elenco Contratti Acquisiti</CardTitle>
              <CardDescription>Monitoraggio completo delle commesse e dello stato dei pagamenti.</CardDescription>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-10" placeholder="Cerca protocollo o cliente..." />
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Protocollo</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Stato Pagamento</TableHead>
                  <TableHead className="text-right">Valore</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allJobs.map((contract) => {
                  const client = allClients.find(c => c.id === contract.clientId);
                  return (
                    <TableRow key={contract.id}>
                      <TableCell className="font-mono text-xs font-bold">{contract.id}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-semibold">{client?.name || 'Cliente Nuovo'}</span>
                          <span className="text-[10px] text-muted-foreground uppercase">{contract.type}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {contract.paymentStatus === 'saldato' && <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-green-200">SALDATO</Badge>}
                        {contract.paymentStatus === 'parziale' && <Badge variant="outline" className="text-orange-600 bg-orange-50 border-orange-200">PARZIALE</Badge>}
                        {contract.paymentStatus === 'non_saldato' && <Badge variant="destructive" className="bg-red-50 text-red-700 border-red-200 hover:bg-red-50">NON SALDATO</Badge>}
                      </TableCell>
                      <TableCell className="text-right font-bold">{isMounted ? `€${contract.value.toLocaleString()}` : "..."}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" className="gap-2 h-8" onClick={() => { setSelectedJobId(contract.id); setIsDetailsOpen(true); }}>
                          <Eye className="h-4 w-4" /> Dettagli
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
