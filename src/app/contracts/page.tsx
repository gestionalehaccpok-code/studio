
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
  CreditCard,
  Banknote,
  Receipt,
  User,
  Edit2,
  Briefcase,
  MapPin,
  Mail,
  Phone,
  Eye,
  MessageSquare,
  Send,
  Download,
  Share2,
  Paperclip,
  Clock,
  Printer,
  Upload,
  FileUp,
  X,
  Eraser,
  RefreshCw,
  CheckCircle2
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { MOCK_CLIENTS, MOCK_SERVICES } from "@/lib/mock-data";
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
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Contract } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";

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

export default function ContrattiPage() {
  const { jobs: allJobs, addJob } = useJobs();
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [aiContext, setAiContext] = useState("");
  const [suggestedClauses, setSuggestedClauses] = useState<string[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const { toast } = useToast();

  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [clientSearch, setClientSearch] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [isAddingNewClient, setIsAddingNewClient] = useState(false);
  const [newClientName, setNewClientName] = useState("");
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
  const [giustificativo, setGiustificativo] = useState("");
  const [isRateale, setIsRateale] = useState(false);
  const [numRate, setNumRate] = useState(1);
  const [dataRate, setDataRate] = useState("");
  const [sommaRate, setSommaRate] = useState(0);

  // Firma states
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  
  // OTP states
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isVerified, setIsVerified] = useState(false);

  const [chatMessage, setChatMessage] = useState("");
  const [messages, setMessages] = useState([
    { id: 1, sender: "Marco Rossi", text: "Buongiorno, ho inserito il nuovo contratto per Tech Solutions.", time: "10:30" },
    { id: 2, sender: "Sistema", text: "Contratto PRT-2024-001 creato correttamente.", time: "10:31" },
  ]);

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
    return MOCK_CLIENTS.filter(c => 
      c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
      c.vatNumber.includes(clientSearch)
    );
  }, [clientSearch]);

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

  const paymentStatus = useMemo(() => {
    if (acconto === 0) return "non_saldato";
    if (acconto >= totalValue) return "saldato";
    return "parziale";
  }, [acconto, totalValue]);

  const selectedJob = useMemo(() => {
    if (!selectedJobId) return null;
    return allJobs.find(c => c.id === selectedJobId);
  }, [selectedJobId, allJobs]);

  const selectedJobClient = useMemo(() => {
    if (!selectedJob) return null;
    return MOCK_CLIENTS.find(c => c.id === selectedJob.clientId);
  }, [selectedJob]);

  const resetJobModal = () => {
    setStep(1);
    setClientSearch("");
    setSelectedClientId(null);
    setIsAddingNewClient(false);
    setNewClientName("");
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
    setGiustificativo("");
    setIsRateale(false);
    setNumRate(1);
    setDataRate("");
    setSommaRate(0);
    setHasSignature(false);
    setOtpSent(false);
    setOtpCode("");
    setIsVerified(false);
  };

  const handleCreateJob = () => {
    const clientName = isAddingNewClient ? newClientName : MOCK_CLIENTS.find(c => c.id === selectedClientId)?.name;
    
    const newJob: Contract = {
      id: `PRT-${format(new Date(), 'yyyy')}-${(allJobs.length + 1).toString().padStart(3, '0')}`,
      clientId: selectedClientId || 'new-client',
      title: `Contratto per ${clientName}`,
      status: 'active',
      type: selectedJobTypes.join(' + '),
      startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: format(addMonths(new Date(), 12), 'yyyy-MM-dd'),
      value: totalValue,
      clauses: [],
      paymentStatus: paymentStatus as any,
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

  // Signature drawing logic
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

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  // OTP Logic Simulation
  const handleSendOtp = () => {
    if (!phoneNumber) {
      toast({ title: "Attenzione", description: "Inserisci un numero di cellulare.", variant: "destructive" });
      return;
    }
    setOtpSent(true);
    toast({ 
      title: "WhatsApp Inviato", 
      description: "Codice OTP simulato: 123456", 
      duration: 5000 
    });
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

  const maxSteps = 5;

  const getStepLabel = (currentStep: number) => {
    if (currentStep === 1) return "Selezione Cliente";
    if (currentStep === 2) return "Tipologia Contratto";
    if (currentStep === 3) return "Configurazione Servizi";
    if (currentStep === 4) return "Allegati e Note";
    if (currentStep === 5) return "Riepilogo e Firma";
    return "";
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

  const handleSendMessage = () => {
    if (!chatMessage.trim()) return;
    setMessages([...messages, { 
      id: messages.length + 1, 
      sender: "Tu", 
      text: chatMessage, 
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
    }]);
    setChatMessage("");
  };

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
                  <Button 
                    onClick={handleAiSuggest} 
                    disabled={isSuggesting || !aiContext}
                    className="w-full"
                  >
                    {isSuggesting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generando...</> : "Genera Suggerimenti"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={isNewJobOpen} onOpenChange={(open) => {
              setIsNewJobOpen(open);
              if (!open) resetJobModal();
            }}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" /> Nuovo Contratto
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col">
                <DialogHeader>
                  <DialogTitle>Nuovo Contratto - {getStepLabel(step)} ({step}/{maxSteps})</DialogTitle>
                </DialogHeader>
                
                <div className="flex-1 overflow-y-auto px-1">
                  {step === 1 && (
                    <div className="space-y-4 py-4">
                      <div className="flex items-center justify-between">
                        <Label className="text-base">Seleziona Cliente</Label>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-primary gap-1"
                          onClick={() => setIsAddingNewClient(!isAddingNewClient)}
                        >
                          {isAddingNewClient ? <><Search className="h-3 w-3" /> Cerca Esistente</> : <><UserPlus className="h-3 w-3" /> Nuovo Cliente</>}
                        </Button>
                      </div>

                      {!isAddingNewClient ? (
                        <div className="space-y-3">
                          <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input 
                              placeholder="Cerca per nome o P.IVA..." 
                              className="pl-9"
                              value={clientSearch}
                              onChange={(e) => setClientSearch(e.target.value)}
                            />
                          </div>
                          <ScrollArea className="h-[200px] border rounded-md p-2">
                            <div className="space-y-1">
                              {filteredClients.map(client => (
                                <button
                                  key={client.id}
                                  className={`w-full flex items-center justify-between p-2 text-sm rounded-sm hover:bg-accent transition-colors ${selectedClientId === client.id ? 'bg-accent text-accent-foreground' : ''}`}
                                  onClick={() => setSelectedClientId(client.id)}
                                >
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
                          <div className="space-y-2">
                            <Label>Nome Azienda / Cliente</Label>
                            <Input 
                              placeholder="Inserisci ragione sociale" 
                              value={newClientName}
                              onChange={(e) => setNewClientName(e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Partita IVA</Label>
                            <Input placeholder="Es: IT00000000000" />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-6 py-4">
                      <div className="space-y-4">
                        <Label className="text-base">Tipologia di Contratto</Label>
                        <div className="grid gap-3 p-4 border rounded-lg bg-muted/20">
                          <div className="flex items-center space-x-3">
                            <Checkbox 
                              id="type-nuovo" 
                              checked={selectedJobTypes.includes('nuovo')}
                              onCheckedChange={() => toggleJobType('nuovo')}
                            />
                            <Label htmlFor="type-nuovo" className="cursor-pointer font-medium">Nuovo Contratto</Label>
                          </div>
                          <div className="flex items-center space-x-3">
                            <Checkbox 
                              id="type-rinnovo" 
                              checked={selectedJobTypes.includes('rinnovo')}
                              onCheckedChange={() => toggleJobType('rinnovo')}
                            />
                            <Label htmlFor="type-rinnovo" className="cursor-pointer font-medium">Rinnovo Contratto</Label>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 bg-primary/5 rounded-lg border border-dashed text-xs text-muted-foreground space-y-1">
                        <p className="font-semibold text-primary/80">Nota:</p>
                        <p>• "Nuovo Contratto" e "Rinnovo Contratto" sono alternativi tra loro.</p>
                      </div>
                    </div>
                  )}

                  {step === 3 && (
                    <div className="space-y-4 py-4">
                      <div className="flex flex-col gap-4">
                        <Label className="text-base">Configura Servizi a Catalogo</Label>
                        <div className="relative">
                          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                          <Input 
                            placeholder="Cerca servizio..." 
                            className="pl-9"
                            value={serviceSearch}
                            onChange={(e) => setServiceSearch(e.target.value)}
                          />
                        </div>
                      </div>
                      
                      <ScrollArea className="h-[450px] border rounded-md p-4">
                        <div className="space-y-6">
                          {filteredServices.map(service => {
                            const isSelected = selectedServiceIds.includes(service.id);
                            const config = serviceConfigs[service.id];
                            const corsisti = serviceCorsisti[service.id] || [];
                            
                            return (
                              <div key={service.id} className={`flex flex-col gap-3 p-3 rounded-lg border transition-colors ${isSelected ? 'bg-primary/5 border-primary/30' : 'hover:bg-accent/50'}`}>
                                <div className="flex items-start space-x-3">
                                  <Checkbox 
                                    id={service.id} 
                                    checked={isSelected}
                                    onCheckedChange={() => toggleService(service.id)}
                                  />
                                  <div className="flex-1 grid gap-1">
                                    <div className="flex items-center gap-2">
                                      <label
                                        htmlFor={service.id}
                                        className="text-sm font-bold leading-none cursor-pointer"
                                      >
                                        {service.name}
                                      </label>
                                      {service.type === 'formazione' && (
                                        <Badge variant="outline" className="text-[10px] h-4 bg-blue-50 text-blue-700 border-blue-200">FORMAZIONE</Badge>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                      <Calendar className="h-3 w-3" />
                                      Scadenza stimata: <span className="font-medium text-foreground">{getEstimatedExpiry(service.duration)}</span>
                                    </div>
                                  </div>
                                </div>

                                {isSelected && (
                                  <div className="space-y-4 pl-7 animate-in fade-in slide-in-from-top-1">
                                    <div className="grid grid-cols-2 gap-4">
                                      <div className="space-y-1.5">
                                        <Label className="text-[10px] uppercase text-muted-foreground">Quantità</Label>
                                        <Input 
                                          type="number" 
                                          min="1"
                                          value={config?.qty}
                                          onChange={(e) => updateServiceConfig(service.id, 'qty', parseInt(e.target.value) || 1)}
                                          className="h-8 text-xs"
                                        />
                                      </div>
                                      <div className="space-y-1.5">
                                        <Label className="text-[10px] uppercase text-muted-foreground">Prezzo Unit. (€)</Label>
                                        <Input 
                                          type="number" 
                                          value={config?.price}
                                          onChange={(e) => updateServiceConfig(service.id, 'price', parseFloat(e.target.value) || 0)}
                                          className="h-8 text-xs"
                                        />
                                      </div>
                                    </div>

                                    {service.type === 'formazione' && (
                                      <div className="space-y-3 bg-white p-3 rounded border border-dashed border-blue-200">
                                        <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                                          <div className="flex items-center gap-1.5 text-xs font-bold text-blue-800 uppercase tracking-tight">
                                            <User className="h-3.5 w-3.5" /> Elenco Corsisti
                                          </div>
                                          <Button 
                                            variant="ghost" 
                                            size="sm" 
                                            onClick={() => openCorsistaModal(service.id)}
                                            className="h-6 text-[10px] gap-1 hover:bg-blue-50 text-blue-700"
                                          >
                                            <Plus className="h-3 w-3" /> Aggiungi
                                          </Button>
                                        </div>
                                        <div className="space-y-2">
                                          {corsisti.map((c) => (
                                            <div key={c.id} className="flex items-center justify-between p-2 rounded bg-muted/20 text-xs border">
                                              <div className="flex flex-col">
                                                <span className="font-bold">{c.nome} {c.cognome}</span>
                                                <span className="text-[10px] text-muted-foreground">{c.mansione}</span>
                                              </div>
                                              <div className="flex items-center gap-1">
                                                <Button 
                                                  variant="ghost" 
                                                  size="icon" 
                                                  onClick={() => openCorsistaModal(service.id, c)}
                                                  className="h-7 w-7 text-primary/70 hover:text-primary"
                                                >
                                                  <Edit2 className="h-3 w-3" />
                                                </Button>
                                                <Button 
                                                  variant="ghost" 
                                                  size="icon" 
                                                  onClick={() => removeCorsista(service.id, c.id)}
                                                  className="h-7 w-7 text-destructive/70 hover:text-destructive"
                                                >
                                                  <Trash2 className="h-3 w-3" />
                                                </Button>
                                              </div>
                                            </div>
                                          ))}
                                          {corsisti.length === 0 && (
                                            <p className="text-[10px] text-center text-muted-foreground italic py-2">Nessun corsista inserito</p>
                                          )}
                                        </div>
                                      </div>
                                    )}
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
                    <div className="space-y-8 py-4 animate-in fade-in slide-in-from-bottom-4">
                      <section className="space-y-4">
                        <Label className="text-base flex items-center gap-2">
                          <Paperclip className="h-5 w-5 text-primary" /> Allegati e Documentazione
                        </Label>
                        <div 
                          className="border-2 border-dashed border-muted-foreground/25 rounded-xl p-8 flex flex-col items-center justify-center bg-muted/5 hover:bg-muted/10 transition-colors cursor-pointer group"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <input 
                            type="file" 
                            multiple 
                            className="hidden" 
                            ref={fileInputRef}
                            onChange={handleFileUpload}
                          />
                          <div className="bg-primary/10 p-3 rounded-full mb-4 group-hover:scale-110 transition-transform">
                            <Upload className="h-6 w-6 text-primary" />
                          </div>
                          <p className="text-sm font-medium">Trascina qui i file o clicca per caricare</p>
                          <p className="text-xs text-muted-foreground mt-1">PDF, JPG, PNG (max 10MB per file)</p>
                        </div>

                        {attachments.length > 0 && (
                          <div className="space-y-2">
                            {attachments.map((file, idx) => (
                              <div key={idx} className="flex items-center justify-between p-2 bg-white rounded border text-xs">
                                <div className="flex items-center gap-2">
                                  <FileUp className="h-3 w-3 text-primary" />
                                  <span className="font-medium">{file.name}</span>
                                  <span className="text-muted-foreground">({file.size})</span>
                                </div>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => removeAttachment(idx)}>
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>

                      <section className="space-y-4">
                        <Label className="text-base flex items-center gap-2">
                          <FileText className="h-5 w-5 text-primary" /> Note Interne Ufficio
                        </Label>
                        <Textarea 
                          placeholder="Inserisci eventuali indicazioni per l'amministrazione o l'ufficio tecnico..."
                          value={officeNotes}
                          onChange={(e) => setOfficeNotes(e.target.value)}
                          className="min-h-[120px]"
                        />
                      </section>
                    </div>
                  )}

                  {step === 5 && (
                    <div className="space-y-8 py-4 animate-in fade-in slide-in-from-bottom-4">
                      <section className="space-y-4">
                        <div className="flex items-center gap-2 border-b pb-2">
                          <Receipt className="h-5 w-5 text-primary" />
                          <h3 className="font-bold text-lg">Riepilogo Economico</h3>
                        </div>
                        
                        <div className="border rounded-xl bg-card overflow-hidden">
                          <Table>
                            <TableHeader className="bg-muted/50">
                              <TableRow>
                                <TableHead className="h-9 text-[10px] uppercase">Servizio</TableHead>
                                <TableHead className="h-9 text-[10px] uppercase text-center">Qtà</TableHead>
                                <TableHead className="h-9 text-[10px] uppercase text-right">Tot. Parziale</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {selectedServiceIds.map(id => {
                                const service = MOCK_SERVICES.find(s => s.id === id);
                                const config = serviceConfigs[id];
                                if (!service || !config) return null;
                                return (
                                  <TableRow key={id} className="h-10">
                                    <TableCell className="text-xs font-medium py-2">{service.name}</TableCell>
                                    <TableCell className="text-xs text-center py-2">{config.qty}</TableCell>
                                    <TableCell className="text-xs text-right py-2 font-bold">
                                      €{(config.price * config.qty).toLocaleString()}
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                          
                          <div className="bg-primary/5 p-4 space-y-3 border-t">
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground font-medium">Imponibile Totale</span>
                              <span className="font-bold">€{subtotalValue.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground font-medium">IVA Totale (media)</span>
                              <span className="font-bold">€{totalTaxValue.toLocaleString()}</span>
                            </div>
                            <Separator className="bg-primary/10" />
                            <div className="flex justify-between items-center pt-1">
                              <span className="text-base font-black uppercase tracking-tight text-primary">Totale Contratto</span>
                              <span className="text-2xl font-black text-primary">€{totalValue.toLocaleString()}</span>
                            </div>
                          </div>
                        </div>
                      </section>

                      <section className="space-y-4">
                        <div className="flex items-center gap-2 border-b pb-2">
                          <PenTool className="h-5 w-5 text-primary" />
                          <h3 className="font-bold text-lg">Sottoscrizione Digitale</h3>
                        </div>
                        
                        <RadioGroup 
                          defaultValue={signatureMethod} 
                          onValueChange={setSignatureMethod}
                          className="grid grid-cols-2 gap-4"
                        >
                          <div>
                            <RadioGroupItem value="grafica" id="sig-grafica" className="peer sr-only" />
                            <Label 
                              htmlFor="sig-grafica" 
                              className="flex flex-col items-center justify-between rounded-xl border-2 border-muted bg-popover p-4 hover:bg-accent/5 hover:border-primary/50 peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 cursor-pointer transition-all h-full"
                            >
                              <PenTool className={`mb-2 h-6 w-6 ${signatureMethod === 'grafica' ? 'text-primary' : 'text-muted-foreground'}`} />
                              <span className="text-sm font-bold">Firma a Schermo</span>
                              <p className="text-[10px] text-muted-foreground text-center mt-1">Apponi la firma grafometrica</p>
                            </Label>
                          </div>
                          <div>
                            <RadioGroupItem value="otp" id="sig-otp" className="peer sr-only" />
                            <Label 
                              htmlFor="sig-otp" 
                              className="flex flex-col items-center justify-between rounded-xl border-2 border-muted bg-popover p-4 hover:bg-accent/5 hover:border-primary/50 peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 cursor-pointer transition-all h-full"
                            >
                              <Smartphone className={`mb-2 h-6 w-6 ${signatureMethod === 'otp' ? 'text-primary' : 'text-muted-foreground'}`} />
                              <span className="text-sm font-bold">OTP WhatsApp</span>
                              <p className="text-[10px] text-muted-foreground text-center mt-1">Convalida con codice via messaggio</p>
                            </Label>
                          </div>
                        </RadioGroup>

                        <div className="mt-4 p-4 border rounded-xl bg-muted/20 min-h-[220px]">
                          {signatureMethod === 'grafica' ? (
                            <div className="space-y-4 flex flex-col items-center">
                              <div className="flex items-center justify-between w-full mb-1">
                                <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                                  <PenTool className="h-3 w-3" /> Area di Firma
                                </span>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="h-7 text-[10px] gap-1 text-destructive"
                                  onClick={clearSignature}
                                >
                                  <Eraser className="h-3 w-3" /> Pulisci
                                </Button>
                              </div>
                              <canvas 
                                ref={canvasRef}
                                width={500}
                                height={150}
                                className="bg-white border-2 border-dashed border-primary/20 rounded-lg cursor-crosshair touch-none shadow-inner"
                                onMouseDown={startDrawing}
                                onMouseMove={draw}
                                onMouseUp={stopDrawing}
                                onMouseLeave={stopDrawing}
                                onTouchStart={startDrawing}
                                onTouchMove={draw}
                                onTouchEnd={stopDrawing}
                              />
                              <p className="text-[10px] text-muted-foreground italic">La firma apposta ha valore legale ai sensi del regolamento EIDAS per le firme elettroniche semplici.</p>
                            </div>
                          ) : (
                            <div className="space-y-6">
                              <div className="space-y-4">
                                <Label className="text-xs uppercase font-bold text-muted-foreground">Verifica Identità via Cellulare</Label>
                                <div className="flex gap-2">
                                  <div className="relative flex-1">
                                    <Smartphone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input 
                                      placeholder="+39 3XX XXXXXXX" 
                                      className="pl-9 h-11"
                                      value={phoneNumber}
                                      onChange={(e) => setPhoneNumber(e.target.value)}
                                      disabled={otpSent || isVerified}
                                    />
                                  </div>
                                  {!otpSent && (
                                    <Button 
                                      className="h-11 px-6 gap-2" 
                                      onClick={handleSendOtp}
                                      disabled={!phoneNumber}
                                    >
                                      <Send className="h-4 w-4" /> Invia Codice
                                    </Button>
                                  )}
                                  {otpSent && !isVerified && (
                                    <Button 
                                      variant="outline" 
                                      className="h-11 gap-2" 
                                      onClick={() => setOtpSent(false)}
                                    >
                                      <RefreshCw className="h-4 w-4" /> Reinvia
                                    </Button>
                                  )}
                                </div>
                              </div>

                              {otpSent && !isVerified && (
                                <div className="space-y-4 animate-in zoom-in-95 duration-300">
                                  <Label className="text-xs uppercase font-bold text-muted-foreground">Inserisci il Codice di 6 cifre</Label>
                                  <div className="flex gap-4">
                                    <Input 
                                      placeholder="000000" 
                                      className="h-11 text-center text-lg font-black tracking-[0.5em]" 
                                      maxLength={6}
                                      value={otpCode}
                                      onChange={(e) => setOtpCode(e.target.value)}
                                    />
                                    <Button 
                                      className="h-11 px-8 font-bold" 
                                      onClick={handleVerifyOtp}
                                      disabled={otpCode.length !== 6 || isVerifying}
                                    >
                                      {isVerifying ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verifica e Firma"}
                                    </Button>
                                  </div>
                                </div>
                              )}

                              {isVerified && (
                                <div className="flex flex-col items-center justify-center py-6 animate-in fade-in zoom-in-95">
                                  <div className="bg-green-100 p-3 rounded-full mb-3">
                                    <CheckCircle2 className="h-8 w-8 text-green-600" />
                                  </div>
                                  <h4 className="font-bold text-green-800">Identità Verificata</h4>
                                  <p className="text-xs text-green-600">Il contratto è stato firmato digitalmente con successo.</p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </section>
                    </div>
                  )}
                </div>

                <DialogFooter className="flex flex-row justify-between sm:justify-between w-full pt-4 border-t mt-4">
                  {step > 1 && (
                    <Button variant="outline" onClick={() => setStep(step - 1)}>
                      Indietro
                    </Button>
                  )}
                  <div className="flex gap-2 ml-auto">
                    {step < maxSteps ? (
                      <Button 
                        disabled={(step === 1 && !selectedClientId && !newClientName) || (step === 2 && selectedJobTypes.length === 0)}
                        onClick={() => setStep(step + 1)}
                      >
                        Avanti <ChevronRight className="ml-2 h-4 w-4" />
                      </Button>
                    ) : (
                      <Button 
                        disabled={selectedServiceIds.length === 0 || (signatureMethod === 'grafica' && !hasSignature) || (signatureMethod === 'otp' && !isVerified)}
                        onClick={handleCreateJob}
                        className="font-bold bg-primary px-8"
                      >
                        Concludi e Salva Contratto
                      </Button>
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
                  <Badge className="bg-green-100 text-green-700 border-green-200">IN CORSO</Badge>
                  <Badge variant="outline" className="border-primary/20 text-primary uppercase">{selectedJob?.type}</Badge>
                </div>
              </div>
            </DialogHeader>

            <Tabs defaultValue="preview" className="flex-1 flex flex-col min-h-0">
              <div className="px-6 border-b bg-muted/20">
                <TabsList className="bg-transparent border-none p-0 h-12 gap-6">
                  <TabsTrigger value="preview" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2">
                    <FileText className="h-4 w-4" /> Anteprima Contratto
                  </TabsTrigger>
                  <TabsTrigger value="pagamenti" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2">
                    <Wallet className="h-4 w-4" /> Pagamenti
                  </TabsTrigger>
                  <TabsTrigger value="lavorazioni" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2">
                    <Briefcase className="h-4 w-4" /> Lavorazioni
                  </TabsTrigger>
                  <TabsTrigger value="chat" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2">
                    <MessageSquare className="h-4 w-4" /> Chat Team
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 overflow-hidden">
                <TabsContent value="preview" className="h-full m-0 p-6 bg-slate-100/50 overflow-y-auto">
                  <div className="max-w-[800px] mx-auto space-y-6">
                    <div className="flex justify-end gap-2 mb-4">
                      <Button size="sm" variant="outline" className="gap-2 bg-white">
                        <Download className="h-4 w-4" /> Scarica PDF
                      </Button>
                      <Button size="sm" className="gap-2 bg-green-600 hover:bg-green-700">
                        <Share2 className="h-4 w-4" /> Invia WhatsApp
                      </Button>
                    </div>

                    <Card className="border shadow-lg bg-white min-h-[800px] p-12">
                      <div className="flex justify-between items-start mb-12">
                        <div className="space-y-1">
                          <h2 className="text-3xl font-black text-primary tracking-tighter italic">VINSYSTEM 2.0 AI</h2>
                          <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Chemical SpA Solutions</p>
                        </div>
                        <div className="text-right space-y-1">
                          <p className="font-bold">Protocollo Contratto: {selectedJobId}</p>
                          <p className="text-sm text-muted-foreground">Data: {format(new Date(), 'dd/MM/yyyy')}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-12 mb-12">
                        <div className="space-y-4">
                          <h4 className="text-xs font-bold uppercase text-muted-foreground border-b pb-1">Prestatore</h4>
                          <div className="text-sm space-y-1">
                            <p className="font-bold">Vinsystem 2.0 AI Srl</p>
                            <p>Via dell'Innovazione 12</p>
                            <p>20100 Milano (MI)</p>
                            <p>P.IVA: IT0987654321</p>
                          </div>
                        </div>
                        <div className="space-y-4">
                          <h4 className="text-xs font-bold uppercase text-muted-foreground border-b pb-1">Committente</h4>
                          <div className="text-sm space-y-1">
                            <p className="font-bold">{selectedJobClient?.name}</p>
                            <p>{selectedJobClient?.address}</p>
                            <p>P.IVA: {selectedJobClient?.vatNumber}</p>
                            <p>Email: {selectedJobClient?.email}</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-6 mb-12">
                        <h4 className="text-xs font-bold uppercase text-muted-foreground border-b pb-1">Oggetto del Contratto</h4>
                        <p className="text-sm">Si conviene l'erogazione dei seguenti servizi specialistici di consulenza e formazione presso le sedi del Committente o in modalità remota secondo disponibilità.</p>
                      </div>

                      <div className="flex justify-end mb-12">
                        <div className="w-64 space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Totale Imponibile:</span>
                            <span className="font-bold">€{selectedJob?.value.toLocaleString()}</span>
                          </div>
                          <Separator />
                          <div className="flex justify-between text-lg font-black text-primary">
                            <span>TOTALE:</span>
                            <span>€{selectedJob?.value.toLocaleString()}</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-auto pt-12 grid grid-cols-2 gap-12 border-t">
                        <div className="space-y-4">
                          <p className="text-[10px] uppercase font-bold text-muted-foreground">Firma Digitale Committente</p>
                          <div className="h-24 border-2 border-dashed rounded-lg bg-slate-50 flex items-center justify-center text-xs text-muted-foreground italic">
                            Firmato digitalmente tramite OTP WhatsApp
                          </div>
                        </div>
                        <div className="space-y-4">
                          <p className="text-[10px] uppercase font-bold text-muted-foreground">Timbro e Firma Prestatore</p>
                          <div className="h-24 flex items-end justify-center">
                            <Briefcase className="h-12 w-12 text-primary/20" />
                          </div>
                        </div>
                      </div>
                    </Card>
                  </div>
                </TabsContent>

                <TabsContent value="pagamenti" className="h-full m-0 p-6 overflow-y-auto">
                  <div className="grid md:grid-cols-3 gap-6">
                    <Card className="col-span-2 shadow-none border">
                      <CardHeader>
                        <CardTitle className="text-lg">Cronologia Transazioni</CardTitle>
                        <CardDescription>Storico degli acconti e dei saldi registrati.</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Data</TableHead>
                              <TableHead>Descrizione</TableHead>
                              <TableHead>Metodo</TableHead>
                              <TableHead className="text-right">Importo</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            <TableRow>
                              <TableCell className="text-sm">15/05/2024</TableCell>
                              <TableCell className="text-sm font-medium">Acconto in fase di stipula</TableCell>
                              <TableCell className="text-sm"><Badge variant="outline">Bonifico</Badge></TableCell>
                              <TableCell className="text-sm text-right font-bold">€500,00</TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>

                    <div className="space-y-6">
                      <Card className="shadow-none border bg-primary/5">
                        <CardHeader>
                          <CardTitle className="text-base">Stato Contabile</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Totale Contratto</span>
                            <span className="text-lg font-bold">€{selectedJob?.value.toLocaleString()}</span>
                          </div>
                          <Separator />
                          <Button className="w-full mt-4 gap-2">
                            <Euro className="h-4 w-4" /> Registra Pagamento
                          </Button>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="lavorazioni" className="h-full m-0 p-6 overflow-y-auto">
                  <div className="space-y-6">
                    <Card className="shadow-none border">
                      <CardHeader className="pb-3 border-b">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <Briefcase className="h-5 w-5 text-primary" /> Servizi Contrattualizzati
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-muted/30">
                              <TableHead>Servizio</TableHead>
                              <TableHead>Tipo</TableHead>
                              <TableHead>Scadenza</TableHead>
                              <TableHead className="text-right">Azioni</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            <TableRow>
                              <TableCell className="font-medium">Audit Sicurezza Livello 1</TableCell>
                              <TableCell><Badge variant="outline">Consulenza</Badge></TableCell>
                              <TableCell className="text-sm">31/12/2024</TableCell>
                              <TableCell className="text-right">
                                <Button variant="ghost" size="sm">Verbale</Button>
                              </TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                <TabsContent value="chat" className="h-full m-0 flex flex-col bg-slate-50">
                  <ScrollArea className="flex-1 p-6">
                    <div className="space-y-6 max-w-[700px] mx-auto">
                      {messages.map((msg) => (
                        <div key={msg.id} className={`flex gap-3 ${msg.sender === "Tu" ? "flex-row-reverse" : ""}`}>
                          <Avatar className="h-8 w-8 border">
                            <AvatarFallback>{msg.sender[0]}</AvatarFallback>
                          </Avatar>
                          <div className={`space-y-1 max-w-[80%] ${msg.sender === "Tu" ? "items-end flex flex-col" : ""}`}>
                            <div className="flex items-center gap-2 px-1">
                              <span className="text-[10px] font-bold uppercase tracking-tight">{msg.sender}</span>
                              <span className="text-[10px] text-muted-foreground">{msg.time}</span>
                            </div>
                            <div className={`p-3 rounded-2xl text-sm shadow-sm ${msg.sender === "Tu" ? "bg-primary text-primary-foreground rounded-tr-none" : "bg-white border rounded-tl-none"}`}>
                              {msg.text}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                  
                  <div className="p-4 bg-white border-t">
                    <div className="max-w-[700px] mx-auto flex items-center gap-2">
                      <Button variant="ghost" size="icon" className="text-muted-foreground">
                        <Paperclip className="h-5 w-5" />
                      </Button>
                      <Input 
                        placeholder="Scrivi un messaggio al team..." 
                        className="bg-muted/50 border-none focus-visible:ring-1"
                        value={chatMessage}
                        onChange={(e) => setChatMessage(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                      />
                      <Button size="icon" className="shrink-0" onClick={handleSendMessage}>
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          </DialogContent>
        </Dialog>

        <Dialog open={isCorsistaModalOpen} onOpenChange={setIsCorsistaModalOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <User className="h-5 w-5 text-primary" /> 
                {editingCorsista?.nome ? "Modifica Corsista" : "Nuovo Corsista"}
              </DialogTitle>
            </DialogHeader>
            {editingCorsista && (
              <div className="grid grid-cols-2 gap-4 py-4">
                <div className="space-y-1.5">
                  <Label>Nome</Label>
                  <Input 
                    value={editingCorsista.nome} 
                    onChange={(e) => setEditingCorsista({...editingCorsista, nome: e.target.value})} 
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Cognome</Label>
                  <Input 
                    value={editingCorsista.cognome} 
                    onChange={(e) => setEditingCorsista({...editingCorsista, cognome: e.target.value})} 
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1"><MapPin className="h-3 w-3" /> Luogo di Nascita</Label>
                  <Input 
                    value={editingCorsista.luogoNascita} 
                    onChange={(e) => setEditingCorsista({...editingCorsista, luogoNascita: e.target.value})} 
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1"><Calendar className="h-3 w-3" /> Data di Nascita</Label>
                  <Input 
                    type="date"
                    value={editingCorsista.dataNascita} 
                    onChange={(e) => setEditingCorsista({...editingCorsista, dataNascita: e.target.value})} 
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1"><Briefcase className="h-3 w-3" /> Mansione</Label>
                  <Input 
                    value={editingCorsista.mansione} 
                    onChange={(e) => setEditingCorsista({...editingCorsista, mansione: e.target.value})} 
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1"><Calendar className="h-3 w-3" /> Data Assunzione</Label>
                  <Input 
                    type="date"
                    value={editingCorsista.dataAssunzione} 
                    onChange={(e) => setEditingCorsista({...editingCorsista, dataAssunzione: e.target.value})} 
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1"><Mail className="h-3 w-3" /> Email</Label>
                  <Input 
                    type="email"
                    value={editingCorsista.email} 
                    onChange={(e) => setEditingCorsista({...editingCorsista, email: e.target.value})} 
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1"><Phone className="h-3 w-3" /> Recapito Telefonico</Label>
                  <Input 
                    value={editingCorsista.telefono} 
                    onChange={(e) => setEditingCorsista({...editingCorsista, telefono: e.target.value})} 
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button onClick={handleSaveCorsista} className="w-full">
                Salva Corsista
              </Button>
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
                  <TableHead>Stato Contrattuale</TableHead>
                  <TableHead className="text-right">Valore</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allJobs.map((contract) => {
                  const client = MOCK_CLIENTS.find(c => c.id === contract.clientId);
                  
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
                        {contract.paymentStatus === 'saldato' && (
                          <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-green-200">SALDATO</Badge>
                        )}
                        {contract.paymentStatus === 'parziale' && (
                          <Badge variant="outline" className="text-orange-600 bg-orange-50 border-orange-200">PARZIALE</Badge>
                        )}
                        {contract.paymentStatus === 'non_saldato' && (
                          <Badge variant="destructive" className="bg-red-50 text-red-700 border-red-200 hover:bg-red-50">NON SALDATO</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={contract.status === 'active' ? 'default' : 'secondary'} className="capitalize">
                          {contract.status === 'active' ? 'In Corso' : contract.status === 'draft' ? 'Bozza' : 'Pianificato'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-bold">
                        {isMounted ? `€${contract.value.toLocaleString()}` : "..."}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="gap-2 h-8"
                          onClick={() => {
                            setSelectedJobId(contract.id);
                            setIsDetailsOpen(true);
                          }}
                        >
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

