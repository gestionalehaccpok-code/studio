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
  FlaskConical,
  Droplets,
  Pizza,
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
  ClipboardCheck,
  Clock,
  Map,
  Printer,
  Upload,
  FileUp,
  X
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { MOCK_CLIENTS, MOCK_SERVICES, MOCK_INSPECTION_SETTINGS } from "@/lib/mock-data";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Contract, InspectionData, ListStatus } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useLab } from "@/lib/contexts/LabContext";

type Tampone = { id: string; time: string; description: string; pointDescription: string };
type PrelievoAcqua = { id: string; time: string; temperature: string; description: string; pointDescription: string };
type PrelievoAlimenti = { id: string; time: string; description: string; pointDescription: string };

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

export default function LavorazioniPage() {
  const { jobs: allJobs, addJob } = useJobs();
  const { shipmentLists } = useLab();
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

  const [tamponi, setTamponi] = useState<Tampone[]>([]);
  const [prelieviAcqua, setPrelieviAcqua] = useState<PrelievoAcqua[]>([]);
  const [prelieviAlimenti, setPrelieviAlimenti] = useState<PrelievoAlimenti[]>([]);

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

  const [chatMessage, setChatMessage] = useState("");
  const [messages, setMessages] = useState([
    { id: 1, sender: "Marco Rossi", text: "Buongiorno, ho inserito la nuova lavorazione per Tech Solutions.", time: "10:30" },
    { id: 2, sender: "Sistema", text: "Lavorazione PRT-2024-001 creata correttamente.", time: "10:31" },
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
      s.name.toLowerCase().includes(serviceSearch.toLowerCase())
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
    setTamponi([]);
    setPrelieviAcqua([]);
    setPrelieviAlimenti([]);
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
  };

  const handleCreateJob = () => {
    const clientName = isAddingNewClient ? newClientName : MOCK_CLIENTS.find(c => c.id === selectedClientId)?.name;
    
    const inspectionData: InspectionData = {
      tamponi,
      prelieviAcqua,
      prelieviAlimenti
    };

    const newJob: Contract = {
      id: `PRT-${format(new Date(), 'yyyy')}-${(allJobs.length + 1).toString().padStart(3, '0')}`,
      clientId: selectedClientId || 'new-client',
      title: `Lavorazione per ${clientName}`,
      status: 'active',
      type: selectedJobTypes.join(' + '),
      startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: format(addMonths(new Date(), 12), 'yyyy-MM-dd'),
      value: totalValue,
      clauses: [],
      paymentStatus: paymentStatus as any,
      inspectionData: selectedJobTypes.includes('visita') || hasVisita ? inspectionData : undefined,
    };

    addJob(newJob);

    toast({ 
      title: "Lavorazione Creata", 
      description: `La pratica per ${clientName} è stata avviata correttamente.` 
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

  const hasContractType = selectedJobTypes.includes('nuovo') || selectedJobTypes.includes('rinnovo');
  const hasVisita = selectedJobTypes.includes('visita');
  
  const maxSteps = 2 + (hasContractType ? 1 : 0) + (hasVisita ? 1 : 0) + 2;

  const getStepLabel = (currentStep: number) => {
    if (currentStep === 1) return "Selezione Cliente";
    if (currentStep === 2) return "Tipologia Lavorazione";
    
    let currentPos = 3;
    if (hasContractType) {
      if (currentStep === currentPos) return "Configurazione Servizi";
      currentPos++;
    }
    if (hasVisita) {
      if (currentStep === currentPos) return "Composizione Verbale";
      currentPos++;
    }
    
    if (currentStep === maxSteps - 1) return "Allegati e Note Ufficio";
    if (currentStep === maxSteps) return "Riepilogo e Firma";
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

  const addTampone = () => setTamponi([...tamponi, { id: Date.now().toString(), time: "", description: "", pointDescription: "" }]);
  const removeTampone = (id: string) => setTamponi(tamponi.filter(t => t.id !== id));
  const updateTampone = (id: string, field: keyof Tampone, value: string) => 
    setTamponi(tamponi.map(t => t.id === id ? { ...t, [field]: value } : t));

  const addPrelievoAcqua = () => setPrelieviAcqua([...prelieviAcqua, { id: Date.now().toString(), time: "", temperature: "", description: "", pointDescription: "" }]);
  const removePrelievoAcqua = (id: string) => setPrelieviAcqua(prelieviAcqua.filter(p => p.id !== id));
  const updatePrelievoAcqua = (id: string, field: keyof PrelievoAcqua, value: string) => 
    setPrelieviAcqua(prelieviAcqua.map(p => p.id === id ? { ...p, [field]: value } : p));

  const addPrelievoAlimenti = () => setPrelieviAlimenti([...prelieviAlimenti, { id: Date.now().toString(), time: "", description: "", pointDescription: "" }]);
  const removePrelievoAlimenti = (id: string) => setPrelieviAlimenti(prelieviAlimenti.filter(p => p.id !== id));
  const updatePrelievoAlimenti = (id: string, field: keyof PrelievoAlimenti, value: string) => 
    setPrelieviAlimenti(prelieviAlimenti.map(p => p.id === id ? { ...p, [field]: value } : p));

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

  const getLabStatusForContract = (contractId: string) => {
    const relevantLists = shipmentLists.filter(list => 
      list.samples.some(s => s.contractId === contractId)
    );
    
    if (relevantLists.length === 0) return null;

    const statuses: ListStatus[] = ['completata', 'ricezione_verbali', 'inviata', 'aperta'];
    for (const status of statuses) {
      if (relevantLists.some(l => l.status === status)) {
        return status;
      }
    }
    return 'aperta';
  };

  const getStatusBadge = (status: string | null, type: string) => {
    const isInspection = type.toLowerCase().includes('visita') || type.toLowerCase().includes('ispezione');
    
    if (isInspection && status) {
      switch (status) {
        case 'aperta': return <Badge variant="secondary" className="bg-yellow-100 text-yellow-700 border-yellow-200">LAB: APERTA</Badge>;
        case 'inviata': return <Badge className="bg-blue-600 text-white border-blue-700">LAB: INVIATA</Badge>;
        case 'ricezione_verbali': return <Badge className="bg-purple-600 text-white border-purple-700">LAB: RICEZIONE</Badge>;
        case 'completata': return <Badge className="bg-green-600 text-white border-green-700">LAB: COMPLETATA</Badge>;
        default: return <Badge variant="default">In Corso</Badge>;
      }
    }

    return (
      <Badge variant={status === 'active' || status === 'saldato' ? 'default' : 'secondary'} className="capitalize">
        {status === 'active' ? 'In Corso' : status === 'draft' ? 'Bozza' : 'Pianificata'}
      </Badge>
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Lavorazioni</h1>
            <p className="text-muted-foreground">Gestione centralizzata di tutte le lavorazioni e commesse.</p>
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
                  <Plus className="h-4 w-4" /> Nuova Lavorazione
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col">
                <DialogHeader>
                  <DialogTitle>Nuova Lavorazione - {getStepLabel(step)} ({step}/{maxSteps})</DialogTitle>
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
                        <Label className="text-base">Tipologie di Lavorazione (anche multiple)</Label>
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
                          <div className="flex items-center space-x-3 border-t pt-3">
                            <Checkbox 
                              id="type-visita" 
                              checked={selectedJobTypes.includes('visita')}
                              onCheckedChange={() => toggleJobType('visita')}
                            />
                            <Label htmlFor="type-visita" className="cursor-pointer font-medium">Visita Ispettiva</Label>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 bg-primary/5 rounded-lg border border-dashed text-xs text-muted-foreground space-y-1">
                        <p className="font-semibold text-primary/80">Nota:</p>
                        <p>• "Nuovo Contratto" e "Rinnovo Contratto" sono alternativi tra loro.</p>
                        <p>• La "Visita Ispettiva" può essere aggiunta a qualsiasi altra selezione.</p>
                      </div>
                    </div>
                  )}

                  {step === 3 && hasContractType && (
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

                  {((step === 3 && !hasContractType && hasVisita) || (step === 4 && hasContractType && hasVisita)) && (
                    <div className="space-y-6 py-4 animate-in fade-in slide-in-from-right-4">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b pb-2">
                          <div className="flex items-center gap-2">
                            <FlaskConical className="h-5 w-5 text-purple-500" />
                            <Label className="text-lg font-bold">Tamponi</Label>
                          </div>
                          <Button variant="outline" size="sm" onClick={addTampone} className="gap-2">
                            <Plus className="h-3.5 w-3.5" /> Aggiungi
                          </Button>
                        </div>
                        <div className="space-y-4">
                          {tamponi.map((t) => (
                            <div key={t.id} className="p-4 border rounded-lg bg-muted/10 relative space-y-4">
                              <div className="grid grid-cols-12 gap-3 items-end">
                                <div className="col-span-3">
                                  <Label className="text-[10px] uppercase mb-1 block">Orario</Label>
                                  <Input type="time" value={t.time} onChange={(e) => updateTampone(t.id, 'time', e.target.value)} className="h-8 text-xs" />
                                </div>
                                <div className="col-span-8">
                                  <Label className="text-[10px] uppercase mb-1 block">Servizio / Analisi</Label>
                                  <Select value={t.description} onValueChange={(val) => updateTampone(t.id, 'description', val)}>
                                    <SelectTrigger className="h-8 text-xs">
                                      <SelectValue placeholder="Seleziona analisi..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {MOCK_INSPECTION_SETTINGS.tamponi.map(opt => (
                                        <SelectItem key={opt.id} value={opt.name}>{opt.name}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="col-span-1">
                                  <Button variant="ghost" size="icon" onClick={() => removeTampone(t.id)} className="h-8 w-8 text-destructive">
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 gap-1.5">
                                <Label className="text-[10px] uppercase flex items-center gap-1">
                                  <Map className="h-3 w-3" /> Descrizione Punto di Prelievo
                                </Label>
                                <Input 
                                  placeholder="es. Banco carni, Tagliere verdure, Impastatrice..." 
                                  value={t.pointDescription}
                                  onChange={(e) => updateTampone(t.id, 'pointDescription', e.target.value)}
                                  className="h-8 text-xs"
                                />
                              </div>
                            </div>
                          ))}
                          {tamponi.length === 0 && <p className="text-xs text-center text-muted-foreground py-2 italic">Nessun tampone inserito</p>}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b pb-2">
                          <div className="flex items-center gap-2">
                            <Droplets className="h-5 w-5 text-blue-500" />
                            <Label className="text-lg font-bold">Prelievo Acqua</Label>
                          </div>
                          <Button variant="outline" size="sm" onClick={addPrelievoAcqua} className="gap-2">
                            <Plus className="h-3.5 w-3.5" /> Aggiungi
                          </Button>
                        </div>
                        <div className="space-y-4">
                          {prelieviAcqua.map((p) => (
                            <div key={p.id} className="p-4 border rounded-lg bg-muted/10 relative space-y-4">
                              <div className="grid grid-cols-12 gap-3 items-end">
                                <div className="col-span-2">
                                  <Label className="text-[10px] uppercase mb-1 block">Orario</Label>
                                  <Input type="time" value={p.time} onChange={(e) => updatePrelievoAcqua(p.id, 'time', e.target.value)} className="h-8 text-xs" />
                                </div>
                                <div className="col-span-2">
                                  <Label className="text-[10px] uppercase mb-1 block">Temp. (°C)</Label>
                                  <Input type="number" step="0.1" value={p.temperature} onChange={(e) => updatePrelievoAcqua(p.id, 'temperature', e.target.value)} className="h-8 text-xs" />
                                </div>
                                <div className="col-span-7">
                                  <Label className="text-[10px] uppercase mb-1 block">Servizio / Analisi</Label>
                                  <Select value={p.description} onValueChange={(val) => updatePrelievoAcqua(p.id, 'description', val)}>
                                    <SelectTrigger className="h-8 text-xs">
                                      <SelectValue placeholder="Seleziona analisi..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {MOCK_INSPECTION_SETTINGS.acqua.map(opt => (
                                        <SelectItem key={opt.id} value={opt.name}>{opt.name}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="col-span-1">
                                  <Button variant="ghost" size="icon" onClick={() => removePrelievoAcqua(p.id)} className="h-8 w-8 text-destructive">
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 gap-1.5">
                                <Label className="text-[10px] uppercase flex items-center gap-1">
                                  <Map className="h-3 w-3" /> Descrizione Punto di Prelievo
                                </Label>
                                <Input 
                                  placeholder="es. Rubinetto cucina, Pozzetto esterno..." 
                                  value={p.pointDescription}
                                  onChange={(e) => updatePrelievoAcqua(p.id, 'pointDescription', e.target.value)}
                                  className="h-8 text-xs"
                                />
                              </div>
                            </div>
                          ))}
                          {prelieviAcqua.length === 0 && <p className="text-xs text-center text-muted-foreground py-2 italic">Nessun prelievo acqua inserito</p>}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b pb-2">
                          <div className="flex items-center gap-2">
                            <Pizza className="h-5 w-5 text-orange-500" />
                            <Label className="text-lg font-bold">Prelievo Alimenti</Label>
                          </div>
                          <Button variant="outline" size="sm" onClick={addPrelievoAlimenti} className="gap-2">
                            <Plus className="h-3.5 w-3.5" /> Aggiungi
                          </Button>
                        </div>
                        <div className="space-y-4">
                          {prelieviAlimenti.map((p) => (
                            <div key={p.id} className="p-4 border rounded-lg bg-muted/10 relative space-y-4">
                              <div className="grid grid-cols-12 gap-3 items-end">
                                <div className="col-span-3">
                                  <Label className="text-[10px] uppercase mb-1 block">Orario</Label>
                                  <Input type="time" value={p.time} onChange={(e) => updatePrelievoAlimenti(p.id, 'time', e.target.value)} className="h-8 text-xs" />
                                </div>
                                <div className="col-span-8">
                                  <Label className="text-[10px] uppercase mb-1 block">Servizio / Analisi</Label>
                                  <Select value={p.description} onValueChange={(val) => updatePrelievoAlimenti(p.id, 'description', val)}>
                                    <SelectTrigger className="h-8 text-xs">
                                      <SelectValue placeholder="Seleziona analisi..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {MOCK_INSPECTION_SETTINGS.alimenti.map(opt => (
                                        <SelectItem key={opt.id} value={opt.name}>{opt.name}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="col-span-1">
                                  <Button variant="ghost" size="icon" onClick={() => removePrelievoAlimenti(p.id)} className="h-8 w-8 text-destructive">
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 gap-1.5">
                                <Label className="text-[10px] uppercase flex items-center gap-1">
                                  <Map className="h-3 w-3" /> Descrizione Punto di Prelievo
                                </Label>
                                <Input 
                                  placeholder="es. Pasta fresca all'uovo, Sugo pronto..." 
                                  value={p.pointDescription}
                                  onChange={(e) => updatePrelievoAlimenti(p.id, 'pointDescription', e.target.value)}
                                  className="h-8 text-xs"
                                />
                              </div>
                            </div>
                          ))}
                          {prelieviAlimenti.length === 0 && <p className="text-xs text-center text-muted-foreground py-2 italic">Nessun prelievo alimenti inserito</p>}
                        </div>
                      </div>
                    </div>
                  )}

                  {step === maxSteps - 1 && (
                    <div className="space-y-6 py-4 animate-in fade-in slide-in-from-right-4">
                      <div className="space-y-4">
                        <Label className="text-base flex items-center gap-2">
                          <Paperclip className="h-5 w-5 text-primary" /> Allegati Lavorazione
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
                          <p className="text-xs text-muted-foreground mt-1">PDF, JPG, PNG (Max 10MB)</p>
                        </div>

                        {attachments.length > 0 && (
                          <div className="space-y-2 mt-4">
                            {attachments.map((file, i) => (
                              <div key={i} className="flex items-center justify-between p-3 bg-card border rounded-lg shadow-sm">
                                <div className="flex items-center gap-3">
                                  <div className="bg-muted p-2 rounded">
                                    <FileUp className="h-4 w-4 text-muted-foreground" />
                                  </div>
                                  <div className="flex flex-col">
                                    <span className="text-xs font-medium truncate max-w-[200px]">{file.name}</span>
                                    <span className="text-[10px] text-muted-foreground">{file.size}</span>
                                  </div>
                                </div>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeAttachment(i)}>
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="space-y-4">
                        <Label className="text-base flex items-center gap-2">
                          <MessageSquare className="h-5 w-5 text-primary" /> Comunicazioni per l'Ufficio
                        </Label>
                        <div className="bg-muted/10 p-4 border rounded-xl space-y-3">
                          <p className="text-xs text-muted-foreground italic">Inserisci qui eventuali note amministrative, richieste di priorità o informazioni aggiuntive per lo staff.</p>
                          <Textarea 
                            placeholder="Scrivi qui le tue comunicazioni..."
                            value={officeNotes}
                            onChange={(e) => setOfficeNotes(e.target.value)}
                            className="min-h-[150px] bg-white border-muted-foreground/20 focus-visible:ring-primary/30"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {step === maxSteps && (
                    <div className="space-y-8 py-4 animate-in fade-in slide-in-from-bottom-4">
                      <section className="space-y-4">
                        <div className="flex items-center gap-2 border-b pb-2">
                          <Receipt className="h-5 w-5 text-primary" />
                          <h3 className="font-bold text-lg">Riepilogo Economico</h3>
                        </div>
                        <div className="bg-muted/30 p-4 rounded-xl space-y-3 border shadow-sm">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground font-medium">Imponibile Servizi</span>
                            <span className="font-bold">€{subtotalValue.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground font-medium">Totale IVA</span>
                            <span className="font-bold">€{totalTaxValue.toLocaleString()}</span>
                          </div>
                          <Separator className="bg-primary/10" />
                          <div className="flex justify-between items-center pt-1">
                            <span className="text-base font-black uppercase tracking-tight text-primary">Totale Contratto</span>
                            <span className="text-2xl font-black text-primary">€{totalValue.toLocaleString()}</span>
                          </div>
                        </div>
                      </section>

                      {(officeNotes || attachments.length > 0) && (
                        <section className="space-y-4">
                          <div className="flex items-center gap-2 border-b pb-2">
                            <MessageSquare className="h-5 w-5 text-primary" />
                            <h3 className="font-bold text-lg">Note e Allegati</h3>
                          </div>
                          <div className="space-y-3">
                            {officeNotes && (
                              <div className="p-3 border rounded-lg bg-muted/20 text-xs">
                                <p className="font-bold mb-1 uppercase text-[10px] text-muted-foreground">Comunicazioni Ufficio:</p>
                                <p>{officeNotes}</p>
                              </div>
                            )}
                            {attachments.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {attachments.map((file, i) => (
                                  <Badge key={i} variant="outline" className="bg-white gap-1.5">
                                    <FileUp className="h-3 w-3" /> {file.name}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </section>
                      )}

                      {Object.values(serviceCorsisti).some(list => list.length > 0) && (
                        <section className="space-y-4">
                          <div className="flex items-center gap-2 border-b pb-2">
                            <User className="h-5 w-5 text-blue-600" />
                            <h3 className="font-bold text-lg">Riepilogo Corsisti</h3>
                          </div>
                          <div className="space-y-3">
                            {Object.entries(serviceCorsisti).map(([serviceId, corsisti]) => {
                              const service = MOCK_SERVICES.find(s => s.id === serviceId);
                              if (corsisti.length === 0) return null;
                              return (
                                <div key={serviceId} className="p-3 border rounded-lg bg-blue-50/30">
                                  <p className="text-xs font-bold text-blue-800 mb-2 uppercase">{service?.name}</p>
                                  <div className="grid gap-1">
                                    {corsisti.map(c => (
                                      <div key={c.id} className="text-xs flex justify-between">
                                        <span className="font-medium">{c.nome} {c.cognome}</span>
                                        <span className="text-muted-foreground">{c.mansione}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </section>
                      )}

                      <section className="space-y-4">
                        <div className="flex items-center gap-2 border-b pb-2">
                          <PenTool className="h-5 w-5 text-primary" />
                          <h3 className="font-bold text-lg">Opzioni di Firma</h3>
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
                              className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer transition-all"
                            >
                              <PenTool className="mb-3 h-6 w-6" />
                              <span className="text-sm font-bold">Firma Grafica</span>
                            </Label>
                          </div>
                          <div>
                            <RadioGroupItem value="otp" id="sig-otp" className="peer sr-only" />
                            <Label 
                              htmlFor="sig-otp" 
                              className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer transition-all"
                            >
                              <Smartphone className="mb-3 h-6 w-6" />
                              <span className="text-sm font-bold">OTP WhatsApp</span>
                            </Label>
                          </div>
                        </RadioGroup>
                      </section>

                      <section className="space-y-6">
                        <div className="flex items-center gap-2 border-b pb-2">
                          <Wallet className="h-5 w-5 text-primary" />
                          <h3 className="font-bold text-lg">Pagamento e Acconto</h3>
                        </div>
                        
                        <div className="grid gap-4">
                          <Label className="text-sm font-semibold">Metodo di Pagamento</Label>
                          <RadioGroup 
                            defaultValue={paymentMethod} 
                            onValueChange={setPaymentMethod}
                            className="grid grid-cols-4 gap-2"
                          >
                            {[
                              { id: 'contanti', label: 'Contanti', icon: Banknote },
                              { id: 'assegno', label: 'Assegno', icon: FileText },
                              { id: 'bonifico', label: 'Bonifico', icon: Receipt },
                              { id: 'carta', label: 'Carta di Credito', icon: CreditCard },
                            ].map((method) => (
                              <div key={method.id}>
                                <RadioGroupItem value={method.id} id={`pay-${method.id}`} className="peer sr-only" />
                                <Label 
                                  htmlFor={`pay-${method.id}`}
                                  className="flex flex-col items-center justify-center h-20 rounded-lg border bg-card hover:bg-accent peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 cursor-pointer text-[10px] uppercase font-bold text-center"
                                >
                                  <method.icon className="h-5 w-5 mb-2" />
                                  {method.label}
                                </Label>
                              </div>
                            ))}
                          </RadioGroup>
                        </div>

                        {['contanti', 'assegno', 'bonifico'].includes(paymentMethod) && (
                          <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                            <Label>Giustificativo / Note Pagamento</Label>
                            <Input 
                              placeholder="Es: Numero assegno, CRO bonifico, estremi ricevuta..." 
                              value={giustificativo}
                              onChange={(e) => setGiustificativo(e.target.value)}
                            />
                          </div>
                        )}

                        {paymentMethod === 'carta' && (
                          <div className="p-4 border rounded-lg bg-blue-50/50 flex flex-col items-center gap-3 animate-in fade-in slide-in-from-top-2">
                            <div className="flex items-center gap-2 text-blue-700 font-bold">
                              <CreditCard className="h-5 w-5" />
                              Integrazione Stripe Attiva
                            </div>
                            <p className="text-xs text-blue-600 text-center">Il pagamento verrà elaborato in sicurezza tramite Stripe alla conferma della lavorazione.</p>
                            <Button variant="outline" className="w-full border-blue-200 text-blue-700 hover:bg-blue-100">
                              Configura Carta su Stripe
                            </Button>
                          </div>
                        )}

                        <div className="space-y-4 pt-2">
                          <div className="flex items-center justify-between p-4 border rounded-xl bg-muted/20">
                            <div className="space-y-0.5">
                              <Label className="text-base">Richiedi pagamento rateale</Label>
                              <p className="text-xs text-muted-foreground">Attiva per richiedere la rateizzazione del pagamento al reparto amministrativo.</p>
                            </div>
                            <Switch 
                              checked={isRateale}
                              onCheckedChange={setIsRateale}
                            />
                          </div>

                          {isRateale && (
                            <div className="grid grid-cols-3 gap-4 p-4 bg-accent/5 border border-dashed rounded-xl animate-in zoom-in-95">
                              <div className="space-y-1.5">
                                <Label className="text-[10px] uppercase">N. Rate</Label>
                                <Input 
                                  type="number" 
                                  min="2"
                                  value={numRate}
                                  onChange={(e) => setNumRate(parseInt(e.target.value) || 2)}
                                />
                              </div>
                              <div className="space-y-1.5">
                                <Label className="text-[10px] uppercase">Data 1ª Rata</Label>
                                <Input 
                                  type="date"
                                  value={dataRate}
                                  onChange={(e) => setDataRate(e.target.value)}
                                />
                              </div>
                              <div className="space-y-1.5">
                                <Label className="text-[10px] uppercase">Importo Rata (€)</Label>
                                <Input 
                                  type="number"
                                  value={sommaRate}
                                  onChange={(e) => setSommaRate(parseFloat(e.target.value) || 0)}
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-6 items-end bg-accent/5 p-4 rounded-xl border border-dashed">
                          <div className="space-y-2">
                            <Label className="flex items-center gap-2">
                              <Euro className="h-4 w-4 text-primary" />
                              Cifra versata in fase di stipula
                            </Label>
                            <Input 
                              type="number" 
                              placeholder="0.00" 
                              value={acconto}
                              onChange={(e) => setAcconto(parseFloat(e.target.value) || 0)}
                              className="h-10 text-lg font-bold"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[10px] uppercase text-muted-foreground block mb-1">Stato Pagamento</Label>
                            {paymentStatus === 'saldato' && (
                              <Badge className="w-full h-10 justify-center text-sm font-bold bg-green-500 hover:bg-green-600">SALDATO COMPLETAMENTE</Badge>
                            )}
                            {paymentStatus === 'parziale' && (
                              <Badge variant="secondary" className="w-full h-10 justify-center text-sm font-bold border-orange-200 text-orange-700 bg-orange-50">PAGATO PARZIALMENTE</Badge>
                            )}
                            {paymentStatus === 'non_saldato' && (
                              <Badge variant="destructive" className="w-full h-10 justify-center text-sm font-bold">NON SALDATO</Badge>
                            )}
                          </div>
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
                        disabled={
                          (hasContractType && selectedServiceIds.length === 0) || 
                          (hasVisita && tamponi.length === 0 && prelieviAcqua.length === 0 && prelieviAlimenti.length === 0)
                        }
                        onClick={handleCreateJob}
                        className="font-bold bg-primary px-8"
                      >
                        Concludi e Salva Lavorazione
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
                  Dettagli Lavorazione {selectedJobId}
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
                  {selectedJob?.inspectionData && (
                    <TabsTrigger value="preview-verbale" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2">
                      <ClipboardCheck className="h-4 w-4" /> Anteprima Verbale
                    </TabsTrigger>
                  )}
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
                          <p className="font-bold">Lavorazione Protocollo: {selectedJobId}</p>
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
                        <h4 className="text-xs font-bold uppercase text-muted-foreground border-b pb-1">Oggetto della Lavorazione</h4>
                        <p className="text-sm">Si conviene l'erogazione dei seguenti servizi specialistici di consulenza e formazione presso le sedi del Committente o in modalità remota secondo disponibilità.</p>
                        
                        <Table className="border rounded-md">
                          <TableHeader className="bg-muted/50">
                            <TableRow>
                              <TableHead className="text-xs">DESCRIZIONE SERVIZIO</TableHead>
                              <TableHead className="text-xs text-center">QTÀ</TableHead>
                              <TableHead className="text-xs text-right">UNITARIO</TableHead>
                              <TableHead className="text-xs text-right">TOTALE</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            <TableRow>
                              <TableCell className="text-xs font-medium">Audit Sicurezza Livello 1</TableCell>
                              <TableCell className="text-xs text-center">1</TableCell>
                              <TableCell className="text-xs text-right">€500,00</TableCell>
                              <TableCell className="text-xs text-right">€500,00</TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell className="text-xs font-medium">Corso Antincendio Rischio Medio</TableCell>
                              <TableCell className="text-xs text-center">2</TableCell>
                              <TableCell className="text-xs text-right">€1.200,00</TableCell>
                              <TableCell className="text-xs text-right">€2.400,00</TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                      </div>

                      <div className="flex justify-end mb-12">
                        <div className="w-64 space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Totale Imponibile:</span>
                            <span className="font-bold">€2.900,00</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">IVA (22%):</span>
                            <span className="font-bold">€638,00</span>
                          </div>
                          <Separator />
                          <div className="flex justify-between text-lg font-black text-primary">
                            <span>TOTALE:</span>
                            <span>€3.538,00</span>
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
                            <FlaskConical className="h-12 w-12 text-primary/20" />
                          </div>
                        </div>
                      </div>
                    </Card>
                  </div>
                </TabsContent>

                <TabsContent value="preview-verbale" className="h-full m-0 p-6 bg-slate-100/50 overflow-y-auto">
                  <div className="max-w-[800px] mx-auto space-y-6">
                    <div className="flex justify-end gap-2 mb-4">
                      <Button size="sm" variant="outline" className="gap-2 bg-white" onClick={() => window.print()}>
                        <Printer className="h-4 w-4" /> Stampa
                      </Button>
                      <Button size="sm" className="gap-2 bg-green-600 hover:bg-green-700">
                        <Share2 className="h-4 w-4" /> Invia WhatsApp
                      </Button>
                    </div>

                    <Card className="border shadow-lg bg-white min-h-[1000px] p-12">
                      <div className="flex justify-between items-start mb-12">
                        <div className="space-y-1">
                          <h2 className="text-3xl font-black text-primary tracking-tighter italic">VINSYSTEM 2.0 AI</h2>
                          <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Chemical SpA Solutions</p>
                        </div>
                        <div className="text-right space-y-1">
                          <p className="font-bold text-lg uppercase tracking-tight">Verbale di Ispezione Tecnica</p>
                          <p className="text-sm text-muted-foreground">Protocollo: {selectedJobId}</p>
                          <p className="text-sm text-muted-foreground">Data: {selectedJob?.startDate}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-12 mb-12">
                        <div className="space-y-4">
                          <h4 className="text-xs font-bold uppercase text-muted-foreground border-b pb-1">Ente Ispettore</h4>
                          <div className="text-sm space-y-1">
                            <p className="font-bold">Vinsystem 2.0 AI Srl</p>
                            <p>Ispettore: Marco Rossi</p>
                          </div>
                        </div>
                        <div className="space-y-4">
                          <h4 className="text-xs font-bold uppercase text-muted-foreground border-b pb-1">Sito Ispezionato</h4>
                          <div className="text-sm space-y-1">
                            <p className="font-bold">{selectedJobClient?.name}</p>
                            <p>{selectedJobClient?.address}</p>
                            <p>P.IVA: {selectedJobClient?.vatNumber}</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-8 mb-12">
                        <h4 className="text-xs font-bold uppercase text-primary border-b-2 border-primary/20 pb-1">Riepilogo Campionamenti</h4>
                        
                        {selectedJob?.inspectionData?.tamponi && selectedJob.inspectionData.tamponi.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-xs font-bold text-purple-700 uppercase">Tamponi Superfici</p>
                            <Table className="border text-xs">
                              <TableHeader className="bg-muted/30">
                                <TableRow>
                                  <TableHead className="h-8">Orario</TableHead>
                                  <TableHead className="h-8">Punto Prelievo</TableHead>
                                  <TableHead className="h-8">Analisi</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {selectedJob.inspectionData.tamponi.map((t) => (
                                  <TableRow key={t.id}>
                                    <TableCell>{t.time}</TableCell>
                                    <TableCell className="font-medium">{t.pointDescription}</TableCell>
                                    <TableCell>{t.description}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}

                        {selectedJob?.inspectionData?.prelieviAcqua && selectedJob.inspectionData.prelieviAcqua.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-xs font-bold text-blue-700 uppercase">Prelievi Acqua</p>
                            <Table className="border text-xs">
                              <TableHeader className="bg-muted/30">
                                <TableRow>
                                  <TableHead className="h-8">Orario</TableHead>
                                  <TableHead className="h-8">Punto Prelievo</TableHead>
                                  <TableHead className="h-8 text-right">Temp.</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {selectedJob.inspectionData.prelieviAcqua.map((p) => (
                                  <TableRow key={p.id}>
                                    <TableCell>{p.time}</TableCell>
                                    <TableCell className="font-medium">{p.pointDescription}</TableCell>
                                    <TableCell className="text-right">{p.temperature}°C</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}

                        <div className="space-y-4">
                          <h4 className="text-xs font-bold uppercase text-primary border-b-2 border-primary/20 pb-1">Note Ispettore</h4>
                          <div className="p-4 bg-muted/20 border rounded-md text-sm text-muted-foreground min-h-[80px]">
                            Al momento dell'ispezione non si evidenziano criticità. Campioni prelevati secondo protocollo e inviati al laboratorio.
                          </div>
                        </div>
                      </div>

                      <div className="mt-auto pt-12 grid grid-cols-2 gap-12 border-t">
                        <div className="space-y-4">
                          <p className="text-[10px] uppercase font-bold text-muted-foreground">Firma Committente</p>
                          <div className="h-20 border-b border-dashed border-primary/30 flex items-end px-4">
                            <span className="text-xs text-muted-foreground italic mb-2">Firmato digitalmente</span>
                          </div>
                        </div>
                        <div className="space-y-4">
                          <p className="text-[10px] uppercase font-bold text-muted-foreground">Timbro Ispettore</p>
                          <div className="h-20 flex items-end justify-center">
                            <Badge className="bg-primary/10 text-primary border-primary/20 px-4 py-2">CERTIFICATO VINSYSTEM 2.0 AI</Badge>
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
                            {selectedJob?.paymentStatus === 'saldato' && (
                              <TableRow>
                                <TableCell className="text-sm">20/05/2024</TableCell>
                                <TableCell className="text-sm font-medium">Saldo finale</TableCell>
                                <TableCell className="text-sm"><Badge variant="outline">Stripe / Carta</Badge></TableCell>
                                <TableCell className="text-sm text-right font-bold">€{((selectedJob.value || 0) - 500).toLocaleString()}</TableCell>
                              </TableRow>
                            )}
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
                            <span className="text-sm text-muted-foreground">Totale Lavorazione</span>
                            <span className="text-lg font-bold">€{selectedJob?.value.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between items-center text-green-600">
                            <span className="text-sm">Versato</span>
                            <span className="text-lg font-bold">€{selectedJob?.paymentStatus === 'saldato' ? selectedJob.value.toLocaleString() : "500,00"}</span>
                          </div>
                          <Separator />
                          <div className="flex justify-between items-center text-red-600">
                            <span className="text-sm font-bold">Rimanenza</span>
                            <span className="text-xl font-black">€{selectedJob?.paymentStatus === 'saldato' ? "0,00" : (selectedJob?.value ? selectedJob.value - 500 : 0).toLocaleString()}</span>
                          </div>
                          <Button className="w-full mt-4 gap-2">
                            <Euro className="h-4 w-4" /> Registra Pagamento
                          </Button>
                        </CardContent>
                      </Card>

                      {isRateale && (
                        <Card className="shadow-none border border-orange-200 bg-orange-50/30">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-sm flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-orange-600" /> Piano Rateale Richiesto
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-2">
                            <div className="flex justify-between text-xs">
                              <span className="text-muted-foreground">Numero Rate:</span>
                              <span className="font-bold">3</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-muted-foreground">Importo Rata:</span>
                              <span className="font-bold">€1.179,33</span>
                            </div>
                            <Badge className="w-full justify-center bg-orange-100 text-orange-700 border-orange-200 mt-2">IN ATTESA APPROVAZIONE</Badge>
                          </CardContent>
                        </Card>
                      )}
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
                              <TableHead>Avanzamento</TableHead>
                              <TableHead className="text-right">Azioni</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            <TableRow>
                              <TableCell className="font-medium">Audit Sicurezza Livello 1</TableCell>
                              <TableCell><Badge variant="outline">Consulenza</Badge></TableCell>
                              <TableCell className="text-sm">31/12/2024</TableCell>
                              <TableCell>
                                <div className="w-24 bg-muted rounded-full h-1.5 overflow-hidden">
                                  <div className="bg-green-500 h-full w-[100%]"></div>
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                <Button variant="ghost" size="sm">Verbale</Button>
                              </TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell className="font-medium">Corso Antincendio</TableCell>
                              <TableCell><Badge variant="outline" className="bg-blue-50">Formazione</Badge></TableCell>
                              <TableCell className="text-sm">Data non fissata</TableCell>
                              <TableCell>
                                <div className="w-24 bg-muted rounded-full h-1.5 overflow-hidden">
                                  <div className="bg-orange-500 h-full w-[25%]"></div>
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                <Button variant="ghost" size="sm">Pianifica</Button>
                              </TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>

                    {selectedJob?.inspectionData && (
                      <Card className="shadow-none border">
                        <CardHeader className="pb-3 border-b">
                          <CardTitle className="text-lg flex items-center gap-2">
                            <ClipboardCheck className="h-5 w-5 text-purple-600" /> Dettagli Ispezione / Verbale
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-6">
                          <div className="grid md:grid-cols-3 gap-6">
                            <div className="space-y-3">
                              <h5 className="text-xs font-bold uppercase text-muted-foreground flex items-center gap-2">
                                <FlaskConical className="h-3.5 w-3.5 text-purple-500" /> Tamponi ({selectedJob.inspectionData.tamponi.length})
                              </h5>
                              <div className="space-y-2">
                                {selectedJob.inspectionData.tamponi.map((item, i) => (
                                  <div key={i} className="text-xs p-2 bg-muted/30 rounded border">
                                    <div className="flex justify-between font-bold mb-1">
                                      <span>{item.description}</span>
                                      <span className="text-muted-foreground">{item.time}</span>
                                    </div>
                                    <div className="text-[10px] text-muted-foreground italic">{item.pointDescription}</div>
                                  </div>
                                ))}
                                {selectedJob.inspectionData.tamponi.length === 0 && <p className="text-[10px] italic text-muted-foreground">Nessun tampone</p>}
                              </div>
                            </div>
                            <div className="space-y-3">
                              <h5 className="text-xs font-bold uppercase text-muted-foreground flex items-center gap-2">
                                <Droplets className="h-3.5 w-3.5 text-blue-500" /> Prelievi Acqua ({selectedJob.inspectionData.prelieviAcqua.length})
                              </h5>
                              <div className="space-y-2">
                                {selectedJob.inspectionData.prelieviAcqua.map((p, i) => (
                                  <div key={i} className="text-xs p-2 bg-muted/30 rounded border">
                                    <div className="flex justify-between font-bold mb-1">
                                      <span>{p.description}</span>
                                      <span className="text-blue-600">{p.temperature}°C</span>
                                    </div>
                                    <div className="text-[10px] text-muted-foreground italic">{p.pointDescription}</div>
                                  </div>
                                ))}
                                {selectedJob.inspectionData.prelieviAcqua.length === 0 && <p className="text-[10px] italic text-muted-foreground">Nessun prelievo acqua</p>}
                              </div>
                            </div>
                            <div className="space-y-3">
                              <h5 className="text-xs font-bold uppercase text-muted-foreground flex items-center gap-2">
                                <Pizza className="h-3.5 w-3.5 text-orange-500" /> Alimenti ({selectedJob.inspectionData.prelieviAlimenti.length})
                              </h5>
                              <div className="space-y-2">
                                {selectedJob.inspectionData.prelieviAlimenti.map((p, i) => (
                                  <div key={i} className="text-xs p-2 bg-muted/30 rounded border">
                                    <div className="flex justify-between font-bold mb-1">
                                      <span>{p.description}</span>
                                      <span className="text-muted-foreground">{p.time}</span>
                                    </div>
                                    <div className="text-[10px] text-muted-foreground italic">{p.pointDescription}</div>
                                  </div>
                                ))}
                                {selectedJob.inspectionData.prelieviAlimenti.length === 0 && <p className="text-[10px] italic text-muted-foreground">Nessun prelievo alimenti</p>}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="chat" className="h-full m-0 flex flex-col bg-slate-50">
                  <ScrollArea className="flex-1 p-6">
                    <div className="space-y-6 max-w-[700px] mx-auto">
                      {messages.map((msg) => (
                        <div key={msg.id} className={`flex gap-3 ${msg.sender === "Tu" ? "flex-row-reverse" : ""}`}>
                          <Avatar className="h-8 w-8 border">
                            <AvatarFallback className={msg.sender === "Sistema" ? "bg-primary text-white" : ""}>{msg.sender[0]}</AvatarFallback>
                          </Avatar>
                          <div className={`space-y-1 max-w-[80%] ${msg.sender === "Tu" ? "items-end flex flex-col" : ""}`}>
                            <div className="flex items-center gap-2 px-1">
                              <span className="text-[10px] font-bold uppercase tracking-tight">{msg.sender}</span>
                              <span className="text-[10px] text-muted-foreground">{msg.time}</span>
                            </div>
                            <div className={`p-3 rounded-2xl text-sm shadow-sm ${msg.sender === "Tu" ? "bg-primary text-primary-foreground rounded-tr-none" : msg.sender === "Sistema" ? "bg-slate-200 rounded-tl-none font-mono text-[11px]" : "bg-white border rounded-tl-none"}`}>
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
              <CardTitle>Elenco Lavorazioni Acquisite</CardTitle>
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
                  <TableHead>Stato Lavorazione</TableHead>
                  <TableHead className="text-right">Valore</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allJobs.map((contract) => {
                  const client = MOCK_CLIENTS.find(c => c.id === contract.clientId);
                  const labStatus = getLabStatusForContract(contract.id);
                  const isOnlyInspection = contract.type === 'Visita Ispettiva';
                  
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
                        {!isOnlyInspection ? (
                          <>
                            {contract.paymentStatus === 'saldato' && (
                              <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-green-200">SALDATO</Badge>
                            )}
                            {contract.paymentStatus === 'parziale' && (
                              <Badge variant="outline" className="text-orange-600 bg-orange-50 border-orange-200">PARZIALE</Badge>
                            )}
                            {contract.paymentStatus === 'non_saldato' && (
                              <Badge variant="destructive" className="bg-red-50 text-red-700 border-red-200 hover:bg-red-50">NON SALDATO</Badge>
                            )}
                          </>
                        ) : (
                          <span className="text-muted-foreground text-xs italic">N/A</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(labStatus || contract.status, contract.type)}
                      </TableCell>
                      <TableCell className="text-right font-bold">
                        {!isOnlyInspection ? (
                          isMounted ? `€${contract.value.toLocaleString()}` : "..."
                        ) : (
                          <span className="text-muted-foreground text-xs font-normal">N/A</span>
                        )}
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
