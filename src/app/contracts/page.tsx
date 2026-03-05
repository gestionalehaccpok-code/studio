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
  Check, 
  Trash2,
  Euro,
  PenTool,
  Smartphone,
  Wallet,
  Receipt,
  Eye,
  Upload,
  CreditCard,
  Banknote,
  PlusCircle,
  CalendarDays,
  FileCheck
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
import { Switch } from "@/components/ui/switch";
import { Contract, Client, PaymentStatus, Installment } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import ClientForm from "@/components/clients/ClientForm";

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob } = useJobs();
  const { clients: allClients, addClient } = useClients();
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [aiContext, setAiContext] = useState("");
  const [suggestedClauses, setSuggestedClauses] = useState<string[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const { toast } = useToast();

  const currentUser = { id: "1", name: "Marco Rossi", role: "superadmin" };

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

  const [officeNotes, setOfficeNotes] = useState("");
  const [attachments, setAttachments] = useState<Array<{ name: string, size: string }>>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const proofInputRef = useRef<HTMLInputElement>(null);

  const [signatureMethod, setSignatureMethod] = useState("grafica");
  const [hasSignature, setHasSignature] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isVerified, setIsVerified] = useState(false);

  // Step 6 Payment States
  const [discount, setDiscount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<string>("bonifico");
  const [initialPayment, setInitialPayment] = useState<number>(0);
  const [paymentProofName, setPaymentProofName] = useState<string | null>(null);
  const [isInstallmentPlan, setIsInstallmentPlan] = useState<boolean>(false);
  const [installments, setInstallments] = useState<Installment[]>([]);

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

  const baseTotalValue = subtotalValue + totalTaxValue;
  const finalTotalValue = Math.max(0, baseTotalValue - discount);

  const resetJobModal = () => {
    setStep(1);
    setClientSearch("");
    setSelectedClientId(null);
    setIsAddingNewClient(false);
    setSelectedJobTypes([]);
    setSelectedServiceIds([]);
    setServiceConfigs({});
    setOfficeNotes("");
    setAttachments([]);
    setSignatureMethod("grafica");
    setHasSignature(false);
    setOtpSent(false);
    setIsVerified(false);
    setDiscount(0);
    setPaymentMethod("bonifico");
    setInitialPayment(0);
    setPaymentProofName(null);
    setIsInstallmentPlan(false);
    setInstallments([]);
  };

  const handleCreateJob = () => {
    let finalClientId = selectedClientId;
    let clientName = "";

    if (isAddingNewClient) {
      const newClientId = `CLI-${Date.now()}`;
      const assignedIds = (currentUser.role === 'consulente' || currentUser.role === 'capo area') ? [currentUser.id] : [];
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

    let pStatus: PaymentStatus = 'non_saldato';
    if (isInstallmentPlan) {
      pStatus = 'pagamento_rateale';
    } else {
      if (initialPayment === 0) pStatus = 'non_saldato';
      else if (initialPayment < finalTotalValue) pStatus = 'parziale';
      else if (initialPayment >= finalTotalValue) pStatus = 'saldato';
    }
    
    const newJob: Contract = {
      id: `PRT-${format(new Date(), 'yyyy')}-${(allJobs.length + 1).toString().padStart(3, '0')}`,
      clientId: finalClientId || 'new-client',
      title: `Contratto per ${clientName}`,
      status: 'active',
      type: selectedJobTypes.join(' + '),
      startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: format(addMonths(new Date(), 12), 'yyyy-MM-dd'),
      value: finalTotalValue,
      originalValue: baseTotalValue,
      discount: discount,
      initialPayment: initialPayment,
      paymentProofName: paymentProofName || undefined,
      paymentMethod: paymentMethod,
      installments: isInstallmentPlan ? installments : [],
      clauses: [],
      paymentStatus: pStatus,
    };

    addJob(newJob);
    toast({ title: "Contratto Creato", description: `Il contratto per ${clientName} è stato attivato con stato: ${pStatus.replace('_', ' ')}.` });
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
    } else {
      const service = MOCK_SERVICES.find(s => s.id === id);
      setSelectedServiceIds(prev => [...prev, id]);
      setServiceConfigs(prev => ({
        ...prev,
        [id]: { qty: 1, price: service?.price || 0, taxRate: service?.taxRate || 22 }
      }));
    }
  };

  const updateServiceConfig = (id: string, field: 'qty' | 'price' | 'taxRate', value: number) => {
    setServiceConfigs(prev => ({
      ...prev,
      [id]: { ...prev[id], [field]: value }
    }));
  };

  const toggleJobType = (type: string) => {
    setSelectedJobTypes(prev => {
      if (prev.includes(type)) return prev.filter(t => t !== type);
      let newTypes = [...prev, type];
      if (type === 'nuovo') newTypes = newTypes.filter(t => t !== 'rinnovo');
      else if (type === 'rinnovo') newTypes = newTypes.filter(t => t !== 'nuovo');
      return newTypes;
    });
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ('touches' in e) ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = ('touches' in e) ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.beginPath(); ctx.moveTo(x, y); setIsDrawing(true);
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
    ctx.lineTo(x, y); ctx.stroke(); setHasSignature(true);
  };

  const stopDrawing = () => setIsDrawing(false);
  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  const handleSendOtp = () => {
    if (!phoneNumber) return;
    setOtpSent(true);
    toast({ title: "WhatsApp Inviato", description: "Codice OTP: 123456" });
  };

  const handleVerifyOtp = () => {
    if (otpCode === "123456") {
      setIsVerified(true);
      toast({ title: "Verificato" });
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

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setPaymentProofName(e.target.files[0].name);
      toast({ title: "Documento Caricato", description: `File ${e.target.files[0].name} pronto.` });
    }
  };

  const addInstallment = () => {
    setInstallments([...installments, { date: format(new Date(), 'yyyy-MM-dd'), amount: 0 }]);
  };

  const updateInstallment = (index: number, field: keyof Installment, value: any) => {
    const newList = [...installments];
    newList[index] = { ...newList[index], [field]: value };
    setInstallments(newList);
  };

  const removeInstallment = (index: number) => {
    setInstallments(installments.filter((_, i) => i !== index));
  };

  const isSignatureValid = signatureMethod === 'grafica' ? hasSignature : isVerified;
  const maxSteps = 6;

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
                      placeholder="Esempio: Accordo per fornitura servizi IT..."
                      value={aiContext}
                      onChange={(e) => setAiContext(e.target.value)}
                      className="min-h-[120px]"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={handleAiSuggest} disabled={isSuggesting || !aiContext} className="w-full">
                    {isSuggesting ? "Generando..." : "Genera Suggerimenti"}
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
              <DialogContent className="sm:max-w-[850px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
                <DialogHeader className="p-6 border-b">
                  <DialogTitle>Nuovo Contratto - Step {step} di {maxSteps}</DialogTitle>
                </DialogHeader>
                
                <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
                  {step === 1 && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-base font-bold">Selezione Cliente</Label>
                        <Button variant="outline" size="sm" onClick={() => setIsAddingNewClient(!isAddingNewClient)}>
                          {isAddingNewClient ? "Cerca tra Esistenti" : "Crea Nuova Anagrafica"}
                        </Button>
                      </div>
                      {!isAddingNewClient ? (
                        <div className="space-y-3 bg-white p-4 rounded-xl border shadow-sm">
                          <Input placeholder="Cerca per nome o P.IVA..." value={clientSearch} onChange={(e) => setClientSearch(e.target.value)} />
                          <ScrollArea className="h-[300px] border rounded-md p-2">
                            <div className="space-y-1">
                              {filteredClients.map(client => (
                                <button key={client.id} className={`w-full flex items-center justify-between p-3 text-sm rounded-lg transition-colors ${selectedClientId === client.id ? 'bg-primary/10 text-primary border-primary' : 'hover:bg-muted border border-transparent'}`} onClick={() => setSelectedClientId(client.id)}>
                                  <div className="flex flex-col items-start">
                                    <span className="font-bold">{client.name}</span>
                                    <span className="text-[10px] text-muted-foreground">{client.vatNumber}</span>
                                  </div>
                                  {selectedClientId === client.id && <Check className="h-4 w-4" />}
                                </button>
                              ))}
                            </div>
                          </ScrollArea>
                        </div>
                      ) : (
                        <div className="bg-white p-6 rounded-xl border shadow-sm">
                          <ClientForm formData={newClientData} setFormData={setNewClientData} />
                        </div>
                      )}
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
                      <Label className="text-base font-bold">Tipo di Rapporto</Label>
                      <div className="grid grid-cols-2 gap-4">
                        <div 
                          className={`p-6 border-2 rounded-xl cursor-pointer transition-all flex flex-col items-center gap-3 ${selectedJobTypes.includes('nuovo') ? 'border-primary bg-primary/5 shadow-md' : 'bg-white hover:border-muted-foreground/30'}`}
                          onClick={() => toggleJobType('nuovo')}
                        >
                          <div className={`p-3 rounded-full ${selectedJobTypes.includes('nuovo') ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'}`}>
                            <Plus className="h-6 w-6" />
                          </div>
                          <span className="font-bold">Nuovo Contratto</span>
                          <Checkbox className="hidden" checked={selectedJobTypes.includes('nuovo')} />
                        </div>
                        <div 
                          className={`p-6 border-2 rounded-xl cursor-pointer transition-all flex flex-col items-center gap-3 ${selectedJobTypes.includes('rinnovo') ? 'border-primary bg-primary/5 shadow-md' : 'bg-white hover:border-muted-foreground/30'}`}
                          onClick={() => toggleJobType('rinnovo')}
                        >
                          <div className={`p-3 rounded-full ${selectedJobTypes.includes('rinnovo') ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'}`}>
                            <Check className="h-6 w-6" />
                          </div>
                          <span className="font-bold">Rinnovo</span>
                          <Checkbox className="hidden" checked={selectedJobTypes.includes('rinnovo')} />
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 3 && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-base font-bold">Servizi a Catalogo</Label>
                        <Badge variant="secondary">{selectedServiceIds.length} selezionati</Badge>
                      </div>
                      <Input placeholder="Filtra servizi..." value={serviceSearch} onChange={(e) => setServiceSearch(e.target.value)} />
                      <ScrollArea className="h-[400px] bg-white border rounded-xl p-4 shadow-sm">
                        <div className="grid grid-cols-1 gap-3">
                          {filteredServices.map(service => {
                            const isSelected = selectedServiceIds.includes(service.id);
                            const config = serviceConfigs[service.id];
                            return (
                              <div key={service.id} className={`p-4 rounded-xl border transition-all ${isSelected ? 'border-primary bg-primary/5 ring-1 ring-primary/20' : 'bg-white'}`}>
                                <div className="flex items-center justify-between mb-3">
                                  <div className="flex items-center gap-3">
                                    <Checkbox checked={isSelected} onCheckedChange={() => toggleService(service.id)} />
                                    <div className="flex flex-col">
                                      <Label className="text-sm font-black">{service.name}</Label>
                                      <span className="text-[10px] text-muted-foreground uppercase">{service.category} - {service.duration}</span>
                                    </div>
                                  </div>
                                  <span className="text-sm font-black">€{service.price.toLocaleString()}</span>
                                </div>
                                {isSelected && (
                                  <div className="grid grid-cols-2 gap-4 mt-2 pl-7 animate-in fade-in">
                                    <div className="space-y-1">
                                      <Label className="text-[10px] uppercase font-bold text-muted-foreground">Quantità</Label>
                                      <Input type="number" min="1" value={config?.qty} onChange={(e) => updateServiceConfig(service.id, 'qty', parseInt(e.target.value) || 1)} />
                                    </div>
                                    <div className="space-y-1">
                                      <Label className="text-[10px] uppercase font-bold text-muted-foreground">Prezzo Unitario</Label>
                                      <Input type="number" value={config?.price} onChange={(e) => updateServiceConfig(service.id, 'price', parseFloat(e.target.value) || 0)} />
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
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
                      <section className="space-y-4">
                        <Label className="text-base font-bold">Documentazione e Allegati</Label>
                        <div 
                          className="border-2 border-dashed rounded-2xl p-10 bg-white flex flex-col items-center justify-center cursor-pointer hover:bg-muted/30 transition-colors border-muted-foreground/20"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <input type="file" multiple className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
                          <div className="p-4 bg-primary/10 rounded-full mb-4">
                            <Upload className="h-8 w-8 text-primary" />
                          </div>
                          <p className="font-bold">Clicca o trascina i file qui</p>
                          <p className="text-xs text-muted-foreground">Documenti d'identità, DVR, Visure, etc.</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {attachments.map((f, i) => (
                            <div key={i} className="flex items-center justify-between p-3 bg-white rounded-lg border shadow-sm">
                              <div className="flex items-center gap-3">
                                <FileCheck className="h-5 w-5 text-green-600" />
                                <div className="flex flex-col">
                                  <span className="text-xs font-bold truncate max-w-[150px]">{f.name}</span>
                                  <span className="text-[10px] text-muted-foreground">{f.size}</span>
                                </div>
                              </div>
                              <Button variant="ghost" size="icon" onClick={() => setAttachments(attachments.filter((_, idx) => idx !== i))}>
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </section>
                      <section className="space-y-4">
                        <Label className="text-base font-bold">Note Amministrative (Interne)</Label>
                        <Textarea 
                          placeholder="Inserisci note per l'ufficio..." 
                          className="min-h-[150px] bg-white border-muted-foreground/20"
                          value={officeNotes} 
                          onChange={(e) => setOfficeNotes(e.target.value)} 
                        />
                      </section>
                    </div>
                  )}

                  {step === 5 && (
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
                      <section className="space-y-4">
                        <h3 className="font-bold text-xl flex items-center gap-2 text-primary">
                          <PenTool className="h-6 w-6" /> Sottoscrizione Digitale
                        </h3>
                        <RadioGroup defaultValue={signatureMethod} onValueChange={setSignatureMethod} className="grid grid-cols-2 gap-4">
                          <Label htmlFor="sig-grafica" className={`flex flex-col items-center p-6 border-2 rounded-2xl cursor-pointer transition-all ${signatureMethod === 'grafica' ? 'border-primary bg-primary/5 shadow-md' : 'bg-white hover:border-muted-foreground/30'}`}>
                            <RadioGroupItem value="grafica" id="sig-grafica" className="sr-only" />
                            <div className={`p-3 rounded-full mb-2 ${signatureMethod === 'grafica' ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'}`}>
                              <PenTool className="h-6 w-6" />
                            </div>
                            <span className="font-bold">Firma a Schermo</span>
                          </Label>
                          <Label htmlFor="sig-otp" className={`flex flex-col items-center p-6 border-2 rounded-2xl cursor-pointer transition-all ${signatureMethod === 'otp' ? 'border-primary bg-primary/5 shadow-md' : 'bg-white hover:border-muted-foreground/30'}`}>
                            <RadioGroupItem value="otp" id="sig-otp" className="sr-only" />
                            <div className={`p-3 rounded-full mb-2 ${signatureMethod === 'otp' ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'}`}>
                              <Smartphone className="h-6 w-6" />
                            </div>
                            <span className="font-bold">OTP WhatsApp</span>
                          </Label>
                        </RadioGroup>

                        <div className="mt-6 p-8 bg-white border-2 border-slate-200 rounded-3xl shadow-inner min-h-[300px] flex flex-col items-center justify-center">
                          {signatureMethod === 'grafica' ? (
                            <div className="flex flex-col items-center w-full max-w-lg">
                              <p className="text-xs text-muted-foreground mb-4 font-medium italic">Firma all'interno del riquadro sottostante</p>
                              <canvas 
                                ref={canvasRef} 
                                width={600} 
                                height={200} 
                                className="bg-slate-50 border-2 border-slate-200 rounded-xl cursor-crosshair shadow-inner" 
                                onMouseDown={startDrawing} 
                                onMouseMove={draw} 
                                onMouseUp={stopDrawing}
                                onTouchStart={startDrawing}
                                onTouchMove={draw}
                                onTouchEnd={stopDrawing}
                              />
                              <div className="flex gap-4 mt-4 w-full">
                                <Button variant="outline" className="flex-1" onClick={clearSignature}>Cancella</Button>
                                {hasSignature && <div className="flex-1 flex items-center justify-center text-green-600 font-bold gap-2 animate-in zoom-in"><Check className="h-5 w-5" /> Firma Acquisita</div>}
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-6 w-full max-w-sm">
                              <div className="space-y-2">
                                <Label>Numero di Cellulare</Label>
                                <div className="flex gap-2">
                                  <Input placeholder="+39 34..." value={phoneNumber} onChange={e => setPhoneNumber(e.target.value)} disabled={otpSent || isVerified} />
                                  {!otpSent && <Button onClick={handleSendOtp} disabled={!phoneNumber}>Invia OTP</Button>}
                                </div>
                              </div>
                              {otpSent && !isVerified && (
                                <div className="space-y-2 animate-in fade-in">
                                  <Label>Codice di Verifica</Label>
                                  <div className="flex gap-2">
                                    <Input placeholder="Codice a 6 cifre" value={otpCode} onChange={e => setOtpCode(e.target.value)} />
                                    <Button onClick={handleVerifyOtp} className="bg-primary px-6">Verifica</Button>
                                  </div>
                                  <p className="text-[10px] text-muted-foreground">Inserisci il codice ricevuto via WhatsApp (Simulazione: 123456)</p>
                                </div>
                              )}
                              {isVerified && (
                                <div className="bg-green-50 text-green-700 p-4 rounded-xl border border-green-200 flex items-center justify-center gap-2 font-bold animate-in zoom-in">
                                  <Check className="h-5 w-5" /> Sottoscrizione Verificata con successo
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </section>
                    </div>
                  )}

                  {step === 6 && (
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
                      <section className="space-y-4">
                        <h3 className="font-bold text-xl flex items-center gap-2 text-primary">
                          <Receipt className="h-6 w-6" /> Riepilogo e Condizioni di Pagamento
                        </h3>
                        <div className="border rounded-2xl bg-white overflow-hidden shadow-sm">
                          <div className="bg-muted/30 p-4 border-b">
                            <h4 className="text-xs font-black uppercase tracking-widest text-muted-foreground">Dettaglio Servizi</h4>
                          </div>
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="text-[10px] font-bold">SERVIZIO</TableHead>
                                <TableHead className="text-[10px] font-bold text-center">QTÀ</TableHead>
                                <TableHead className="text-[10px] font-bold text-right">TOTALE PARZIALE</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {selectedServiceIds.map(id => {
                                const s = MOCK_SERVICES.find(x => x.id === id);
                                const c = serviceConfigs[id];
                                if (!s || !c) return null;
                                return (
                                  <TableRow key={id} className="hover:bg-transparent">
                                    <TableCell>
                                      <div className="flex flex-col">
                                        <span className="text-xs font-bold">{s.name}</span>
                                        <span className="text-[9px] text-muted-foreground">Prezzo unitario: €{c.price.toLocaleString()}</span>
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-xs text-center font-bold">{c.qty}</TableCell>
                                    <TableCell className="text-xs text-right font-black">€{(c.price * c.qty).toLocaleString()}</TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                          <div className="bg-slate-50 p-6 space-y-4 border-t">
                            <div className="flex justify-between items-center text-sm font-medium text-slate-600">
                              <span>Imponibile Lordo</span>
                              <span>€{subtotalValue.toLocaleString()}</span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <Label className="text-sm font-bold">Applica Sconto (€)</Label>
                              <div className="relative w-32">
                                <Euro className="absolute left-2.5 top-2.5 h-3 w-3 text-muted-foreground" />
                                <Input type="number" value={discount} onChange={e => setDiscount(parseFloat(e.target.value) || 0)} className="pl-8 h-8 font-bold" />
                              </div>
                            </div>
                            <Separator />
                            <div className="flex justify-between items-center py-2">
                              <span className="text-lg font-black text-primary uppercase tracking-tight">TOTALE NETTO CONTRATTO</span>
                              <span className="text-3xl font-black text-primary">€{isMounted ? finalTotalValue.toLocaleString() : "..."}</span>
                            </div>
                          </div>
                        </div>
                      </section>

                      <section className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="font-bold text-xl flex items-center gap-2 text-primary">
                            <Wallet className="h-6 w-6" /> Modalità di Incasso alla Stipula
                          </h3>
                        </div>
                        <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="grid grid-cols-3 gap-4">
                          <Label htmlFor="pay-contanti" className={`flex flex-col items-center p-4 border-2 rounded-2xl cursor-pointer transition-all ${paymentMethod === 'contanti' ? 'border-primary bg-primary/5' : 'bg-white hover:border-muted-foreground/30'}`}>
                            <RadioGroupItem value="contanti" id="pay-contanti" className="sr-only" />
                            <Banknote className="mb-2 h-6 w-6" />
                            <span className="text-sm font-bold">Contanti</span>
                          </Label>
                          <Label htmlFor="pay-bonifico" className={`flex flex-col items-center p-4 border-2 rounded-2xl cursor-pointer transition-all ${paymentMethod === 'bonifico' ? 'border-primary bg-primary/5' : 'bg-white hover:border-muted-foreground/30'}`}>
                            <RadioGroupItem value="bonifico" id="pay-bonifico" className="sr-only" />
                            <CreditCard className="mb-2 h-6 w-6" />
                            <span className="text-sm font-bold">Bonifico</span>
                          </Label>
                          <Label htmlFor="pay-assegno" className={`flex flex-col items-center p-4 border-2 rounded-2xl cursor-pointer transition-all ${paymentMethod === 'assegno' ? 'border-primary bg-primary/5' : 'bg-white hover:border-muted-foreground/30'}`}>
                            <RadioGroupItem value="assegno" id="pay-assegno" className="sr-only" />
                            <FileCheck className="mb-2 h-6 w-6" />
                            <span className="text-sm font-bold">Assegno</span>
                          </Label>
                        </RadioGroup>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in">
                          <div className="space-y-2">
                            <Label className="text-xs font-bold uppercase text-muted-foreground">Somma Versata alla Stipula (€)</Label>
                            <div className="relative">
                              <Euro className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                              <Input 
                                type="number" 
                                placeholder="0.00" 
                                className="pl-9 font-bold"
                                value={initialPayment}
                                onChange={e => setInitialPayment(parseFloat(e.target.value) || 0)}
                              />
                            </div>
                            <p className="text-[10px] text-muted-foreground">
                              {initialPayment === 0 ? "Il contratto risulterà NON SALDATO." : 
                               initialPayment < finalTotalValue ? "Il contratto risulterà SALDATO PARZIALMENTE." : 
                               "Il contratto risulterà SALDATO."}
                            </p>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-xs font-bold uppercase text-muted-foreground">Giustificativo di Versamento</Label>
                            <div 
                              className="flex items-center gap-3 p-2.5 border rounded-xl bg-white cursor-pointer hover:bg-muted/30 transition-colors"
                              onClick={() => proofInputRef.current?.click()}
                            >
                              <input type="file" className="hidden" ref={proofInputRef} onChange={handleProofUpload} />
                              <div className="p-2 bg-slate-100 rounded-lg">
                                <Upload className="h-4 w-4 text-slate-600" />
                              </div>
                              <span className="text-xs font-medium truncate max-w-[150px]">
                                {paymentProofName || "Carica giustificativo..."}
                              </span>
                            </div>
                          </div>
                        </div>

                        <Separator className="my-6" />

                        <div className="flex items-center justify-between p-6 bg-primary/5 border border-primary/20 rounded-2xl">
                          <div className="space-y-1">
                            <Label className="text-base font-bold text-primary">Piano Rateale Amministrativo</Label>
                            <p className="text-xs text-muted-foreground">Richiedi all'ufficio la predisposizione di un piano di rientro</p>
                          </div>
                          <Switch checked={isInstallmentPlan} onCheckedChange={setIsInstallmentPlan} />
                        </div>

                        {isInstallmentPlan && (
                          <div className="space-y-4 p-6 border-2 border-primary/20 rounded-2xl bg-white animate-in zoom-in-95">
                            <div className="flex items-center justify-between">
                              <Label className="font-bold text-primary">Scadenzario Rate Proposto</Label>
                              <Button variant="outline" size="sm" onClick={addInstallment} className="h-8 gap-2 border-primary/30 text-primary hover:bg-primary/5">
                                <PlusCircle className="h-4 w-4" /> Aggiungi Rata
                              </Button>
                            </div>
                            <div className="space-y-3">
                              {installments.map((inst, idx) => (
                                <div key={idx} className="flex gap-3 items-center p-3 bg-slate-50 rounded-xl border border-slate-100 animate-in slide-in-from-right-2">
                                  <div className="relative flex-1">
                                    <CalendarDays className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input type="date" value={inst.date} onChange={e => updateInstallment(idx, 'date', e.target.value)} className="pl-10 h-9 text-xs" />
                                  </div>
                                  <div className="relative flex-1">
                                    <Euro className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input type="number" placeholder="Somma" value={inst.amount} onChange={e => updateInstallment(idx, 'amount', parseFloat(e.target.value) || 0)} className="pl-10 h-9 text-xs font-bold" />
                                  </div>
                                  <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-destructive/10" onClick={() => removeInstallment(idx)}><Trash2 className="h-4 w-4" /></Button>
                                </div>
                              ))}
                              {installments.length === 0 && (
                                <div className="text-center py-8 border-2 border-dashed rounded-xl">
                                  <p className="text-xs text-muted-foreground italic">Nessun piano rateale configurato.</p>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </section>
                    </div>
                  )}
                </div>

                <DialogFooter className="p-6 border-t bg-white">
                  <div className="flex items-center justify-between w-full">
                    <div className="flex gap-2">
                      {step > 1 && <Button variant="outline" onClick={() => setStep(step - 1)}>Indietro</Button>}
                      <Button variant="ghost" onClick={() => setIsNewJobOpen(false)}>Esci</Button>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="hidden md:flex items-center gap-1.5 mr-4">
                        {Array.from({ length: maxSteps }).map((_, i) => (
                          <div key={i} className={`h-1.5 w-1.5 rounded-full ${i + 1 === step ? 'bg-primary w-4' : i + 1 < step ? 'bg-primary/40' : 'bg-slate-200'}`} />
                        ))}
                      </div>
                      {step < maxSteps ? (
                        <Button className="px-10" onClick={() => setStep(step + 1)} disabled={
                          (step === 1 && !selectedClientId && !newClientData.name) ||
                          (step === 3 && selectedServiceIds.length === 0) ||
                          (step === 5 && !isSignatureValid)
                        }>Avanti</Button>
                      ) : (
                        <Button className="px-10 font-bold" onClick={handleCreateJob}>Finalizza e Attiva Contratto</Button>
                      )}
                    </div>
                  </div>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Elenco Contratti Table */}
        <Card className="shadow-sm border-none bg-white">
          <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b">
            <div>
              <CardTitle className="text-xl font-black tracking-tight">Elenco Contratti Acquisiti</CardTitle>
              <CardDescription>Monitoraggio completo delle commesse e dello stato dei pagamenti.</CardDescription>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-10 h-9" placeholder="Cerca..." />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-slate-50/50">
                <TableRow>
                  <TableHead className="w-[120px] font-bold">Protocollo</TableHead>
                  <TableHead className="font-bold">Cliente</TableHead>
                  <TableHead className="font-bold">Stato Pagamento</TableHead>
                  <TableHead className="text-right font-bold">Valore</TableHead>
                  <TableHead className="text-right font-bold">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allJobs.map((contract) => {
                  const client = allClients.find(c => c.id === contract.clientId);
                  return (
                    <TableRow key={contract.id} className="hover:bg-slate-50/50 transition-colors">
                      <TableCell className="font-mono text-xs font-black text-primary">{contract.id}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-bold text-sm">{client?.name || 'Cliente'}</span>
                          <span className="text-[10px] text-muted-foreground uppercase font-medium">{contract.type}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {contract.paymentStatus === 'saldato' && <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-green-200">SALDATO</Badge>}
                        {contract.paymentStatus === 'parziale' && <Badge variant="outline" className="text-orange-600 bg-orange-50 border-orange-200 uppercase text-[9px]">PARZIALE</Badge>}
                        {contract.paymentStatus === 'pagamento_rateale' && <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-blue-200">RATEALE</Badge>}
                        {contract.paymentStatus === 'non_saldato' && <Badge variant="destructive" className="bg-red-50 text-red-700 border-red-100 hover:bg-red-50 uppercase text-[9px]">NON SALDATO</Badge>}
                      </TableCell>
                      <TableCell className="text-right font-black text-sm">
                        {isMounted ? `€${contract.value.toLocaleString()}` : "..."}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" className="h-8 gap-2" onClick={() => { setSelectedJobId(contract.id); setIsDetailsOpen(true); }}>
                          <Eye className="h-4 w-4" /> Dettagli
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {allJobs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-muted-foreground italic">
                      Nessun contratto registrato nel sistema.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
