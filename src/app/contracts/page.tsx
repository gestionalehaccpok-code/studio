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
  PlusCircle,
  CreditCard,
  Banknote,
  MinusCircle,
  CalendarDays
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
import { Switch } from "@/components/ui/switch";
import { Contract, Client, PaymentStatus, Installment } from "@/lib/types";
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

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob } = useJobs();
  const { clients: allClients, addClient } = useClients();
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [aiContext, setAiContext] = useState("");
  const [suggestedClauses, setSuggestedClauses] = useState<string[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const { toast } = useToast();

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

  const [officeNotes, setOfficeNotes] = useState("");
  const [attachments, setAttachments] = useState<Array<{ name: string, size: string }>>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
  const [isInstallmentPlan, setIsInstallmentPlan] = useState<boolean>(false);
  const [installments, setInstallments] = useState<Installment[]>([]);

  // Pagamenti modal
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [newPayment, setNewPayment] = useState({
    amount: "",
    date: format(new Date(), 'yyyy-MM-dd'),
    method: "bonifico",
    note: ""
  });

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

  const selectedJob = useMemo(() => {
    if (!selectedJobId) return null;
    return allJobs.find(c => c.id === selectedJobId);
  }, [selectedJobId, allJobs]);

  const selectedJobClient = useMemo(() => {
    if (!selectedJob) return null;
    return allClients.find(c => c.id === selectedJob.clientId);
  }, [selectedJob, allClients]);

  const jobPayments = useMemo(() => {
    if (!selectedJob) return [];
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

    const currentTotalPaid = totalPaid + amount;
    const contractTotal = selectedJob?.value || 0;

    let newStatus: PaymentStatus = 'parziale';
    if (currentTotalPaid >= contractTotal) {
      newStatus = 'saldato';
    }

    updateJob(selectedJobId, { paymentStatus: newStatus });
    toast({ title: "Pagamento Registrato", description: `Incasso di €${amount.toLocaleString()} registrato.` });
    setIsPaymentDialogOpen(false);
  };

  const resetJobModal = () => {
    setStep(1);
    setClientSearch("");
    setSelectedClientId(null);
    setIsAddingNewClient(false);
    setSelectedJobTypes([]);
    setSelectedServiceIds([]);
    setServiceConfigs({});
    setServiceCorsisti({});
    setOfficeNotes("");
    setAttachments([]);
    setSignatureMethod("grafica");
    setHasSignature(false);
    setOtpSent(false);
    setIsVerified(false);
    setDiscount(0);
    setPaymentMethod("bonifico");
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
      paymentMethod: paymentMethod,
      installments: isInstallmentPlan ? installments : [],
      clauses: [],
      paymentStatus: isInstallmentPlan ? 'pagamento_rateale' : 'non_saldato',
    };

    addJob(newJob);
    toast({ title: "Contratto Creato", description: `Il contratto per ${clientName} è stato attivato.` });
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
              <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col">
                <DialogHeader>
                  <DialogTitle>Nuovo Contratto - Step {step} di {maxSteps}</DialogTitle>
                </DialogHeader>
                
                <div className="flex-1 overflow-y-auto px-1">
                  {step === 1 && (
                    <div className="space-y-4 py-4">
                      <div className="flex items-center justify-between">
                        <Label className="text-base">Seleziona Cliente</Label>
                        <Button variant="ghost" size="sm" onClick={() => setIsAddingNewClient(!isAddingNewClient)}>
                          {isAddingNewClient ? "Cerca Esistente" : "Nuovo Cliente"}
                        </Button>
                      </div>
                      {!isAddingNewClient ? (
                        <div className="space-y-3">
                          <Input placeholder="Cerca..." value={clientSearch} onChange={(e) => setClientSearch(e.target.value)} />
                          <ScrollArea className="h-[250px] border rounded-md p-2">
                            {filteredClients.map(client => (
                              <button key={client.id} className={`w-full flex items-center justify-between p-2 rounded-sm ${selectedClientId === client.id ? 'bg-accent' : ''}`} onClick={() => setSelectedClientId(client.id)}>
                                <span>{client.name}</span>
                                {selectedClientId === client.id && <Check className="h-4 w-4" />}
                              </button>
                            ))}
                          </ScrollArea>
                        </div>
                      ) : <ClientForm formData={newClientData} setFormData={setNewClientData} />}
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-6 py-4">
                      <Label>Tipologia</Label>
                      <div className="grid gap-3 p-4 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <Checkbox id="type-nuovo" checked={selectedJobTypes.includes('nuovo')} onCheckedChange={() => toggleJobType('nuovo')} />
                          <Label htmlFor="type-nuovo">Nuovo Contratto</Label>
                        </div>
                        <div className="flex items-center space-x-3">
                          <Checkbox id="type-rinnovo" checked={selectedJobTypes.includes('rinnovo')} onCheckedChange={() => toggleJobType('rinnovo')} />
                          <Label htmlFor="type-rinnovo">Rinnovo Contratto</Label>
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 3 && (
                    <div className="space-y-4 py-4">
                      <Input placeholder="Cerca servizio..." value={serviceSearch} onChange={(e) => setServiceSearch(e.target.value)} />
                      <ScrollArea className="h-[400px] border rounded-md p-4">
                        {filteredServices.map(service => {
                          const isSelected = selectedServiceIds.includes(service.id);
                          const config = serviceConfigs[service.id];
                          return (
                            <div key={service.id} className="p-3 rounded-lg border mb-2">
                              <div className="flex items-center gap-3">
                                <Checkbox checked={isSelected} onCheckedChange={() => toggleService(service.id)} />
                                <Label className="text-sm font-bold">{service.name}</Label>
                              </div>
                              {isSelected && (
                                <div className="grid grid-cols-2 gap-4 mt-2 pl-7">
                                  <Input type="number" min="1" value={config?.qty} onChange={(e) => updateServiceConfig(service.id, 'qty', parseInt(e.target.value) || 1)} />
                                  <Input type="number" value={config?.price} onChange={(e) => updateServiceConfig(service.id, 'price', parseFloat(e.target.value) || 0)} />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </ScrollArea>
                    </div>
                  )}

                  {step === 4 && (
                    <div className="space-y-8 py-4">
                      <section className="space-y-4">
                        <Label>Allegati</Label>
                        <div className="border-2 border-dashed rounded-xl p-8 flex flex-col items-center cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                          <input type="file" multiple className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
                          <Upload className="h-6 w-6 mb-2" />
                          <p>Carica documenti</p>
                        </div>
                        {attachments.map((f, i) => <div key={i} className="flex justify-between p-2 border text-xs"><span>{f.name}</span></div>)}
                      </section>
                      <section className="space-y-4">
                        <Label>Note Interne Ufficio</Label>
                        <Textarea placeholder="..." value={officeNotes} onChange={(e) => setOfficeNotes(e.target.value)} />
                      </section>
                    </div>
                  )}

                  {step === 5 && (
                    <div className="space-y-8 py-4">
                      <section className="space-y-4">
                        <h3 className="font-bold text-lg flex items-center gap-2"><PenTool className="h-5 w-5" /> Sottoscrizione Digitale</h3>
                        <RadioGroup defaultValue={signatureMethod} onValueChange={setSignatureMethod} className="grid grid-cols-2 gap-4">
                          <Label htmlFor="sig-grafica" className="flex flex-col items-center p-4 border rounded-xl cursor-pointer">
                            <RadioGroupItem value="grafica" id="sig-grafica" className="sr-only" />
                            <PenTool className="mb-2 h-6 w-6" />
                            <span className="text-sm font-bold">Firma a Schermo</span>
                          </Label>
                          <Label htmlFor="sig-otp" className="flex flex-col items-center p-4 border rounded-xl cursor-pointer">
                            <RadioGroupItem value="otp" id="sig-otp" className="sr-only" />
                            <Smartphone className="mb-2 h-6 w-6" />
                            <span className="text-sm font-bold">OTP WhatsApp</span>
                          </Label>
                        </RadioGroup>
                        <div className="mt-4 p-4 border rounded-xl bg-muted/20 min-h-[200px]">
                          {signatureMethod === 'grafica' ? (
                            <div className="flex flex-col items-center">
                              <canvas ref={canvasRef} width={500} height={120} className="bg-white border cursor-crosshair" onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} />
                              <Button variant="ghost" size="sm" onClick={clearSignature}>Pulisci firma</Button>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              <div className="flex gap-2">
                                <Input placeholder="+39..." value={phoneNumber} onChange={e => setPhoneNumber(e.target.value)} disabled={otpSent || isVerified} />
                                {!otpSent && <Button onClick={handleSendOtp}>Invia Codice</Button>}
                              </div>
                              {otpSent && !isVerified && (
                                <div className="flex gap-2">
                                  <Input placeholder="Codice" value={otpCode} onChange={e => setOtpCode(e.target.value)} />
                                  <Button onClick={handleVerifyOtp}>Verifica</Button>
                                </div>
                              )}
                              {isVerified && <div className="text-center text-green-600 font-bold">Verificato</div>}
                            </div>
                          )}
                        </div>
                      </section>
                    </div>
                  )}

                  {step === 6 && (
                    <div className="space-y-8 py-4">
                      <section className="space-y-4">
                        <h3 className="font-bold text-lg flex items-center gap-2"><Receipt className="h-5 w-5" /> Riepilogo e Pagamenti</h3>
                        <div className="border rounded-xl bg-card overflow-hidden">
                          <Table>
                            <TableHeader className="bg-muted/50">
                              <TableRow>
                                <TableHead>Servizio</TableHead>
                                <TableHead className="text-center">Qtà</TableHead>
                                <TableHead className="text-right">Prezzo</TableHead>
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
                          <div className="bg-primary/5 p-4 space-y-4 border-t">
                            <div className="flex justify-between items-center">
                              <Label className="text-muted-foreground">Imponibile Lordo</Label>
                              <span className="font-bold">€{subtotalValue.toLocaleString()}</span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <Label>Sconto (€)</Label>
                              <Input type="number" value={discount} onChange={e => setDiscount(parseFloat(e.target.value) || 0)} className="w-32" />
                            </div>
                            <Separator />
                            <div className="flex justify-between items-center">
                              <span className="text-lg font-black text-primary uppercase">TOTALE NETTO</span>
                              <span className="text-2xl font-black text-primary">€{isMounted ? finalTotalValue.toLocaleString() : "..."}</span>
                            </div>
                          </div>
                        </div>
                      </section>

                      <section className="space-y-4">
                        <h3 className="font-bold text-lg flex items-center gap-2"><Wallet className="h-5 w-5" /> Modalità di Pagamento</h3>
                        <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="grid grid-cols-2 gap-4">
                          <Label htmlFor="pay-contanti" className={`flex flex-col items-center p-4 border rounded-xl cursor-pointer ${paymentMethod === 'contanti' ? 'border-primary bg-primary/5' : ''}`}>
                            <RadioGroupItem value="contanti" id="pay-contanti" className="sr-only" />
                            <Banknote className="mb-2 h-6 w-6" />
                            <span className="text-sm font-bold">Contanti</span>
                          </Label>
                          <Label htmlFor="pay-bonifico" className={`flex flex-col items-center p-4 border rounded-xl cursor-pointer ${paymentMethod === 'bonifico' ? 'border-primary bg-primary/5' : ''}`}>
                            <RadioGroupItem value="bonifico" id="pay-bonifico" className="sr-only" />
                            <CreditCard className="mb-2 h-6 w-6" />
                            <span className="text-sm font-bold">Bonifico</span>
                          </Label>
                        </RadioGroup>

                        <div className="flex items-center justify-between p-4 bg-muted/20 rounded-xl">
                          <div className="space-y-0.5">
                            <Label className="text-base">Richiedi piano rateale</Label>
                            <p className="text-xs text-muted-foreground">Predisposizione piano da ufficio amministrativo</p>
                          </div>
                          <Switch checked={isInstallmentPlan} onCheckedChange={setIsInstallmentPlan} />
                        </div>

                        {isInstallmentPlan && (
                          <div className="space-y-4 p-4 border rounded-xl animate-in fade-in">
                            <div className="flex items-center justify-between">
                              <Label className="font-bold">Dettaglio Rate</Label>
                              <Button variant="outline" size="sm" onClick={addInstallment} className="h-8 gap-2">
                                <PlusCircle className="h-4 w-4" /> Aggiungi Rata
                              </Button>
                            </div>
                            <div className="space-y-2">
                              {installments.map((inst, idx) => (
                                <div key={idx} className="flex gap-2 items-center">
                                  <div className="relative flex-1">
                                    <CalendarDays className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input type="date" value={inst.date} onChange={e => updateInstallment(idx, 'date', e.target.value)} className="pl-9" />
                                  </div>
                                  <div className="relative flex-1">
                                    <Euro className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input type="number" placeholder="Importo" value={inst.amount} onChange={e => updateInstallment(idx, 'amount', parseFloat(e.target.value) || 0)} className="pl-9" />
                                  </div>
                                  <Button variant="ghost" size="icon" onClick={() => removeInstallment(idx)}><Trash2 className="h-4 w-4" /></Button>
                                </div>
                              ))}
                              {installments.length === 0 && <p className="text-center text-xs text-muted-foreground py-4">Nessuna rata aggiunta.</p>}
                            </div>
                          </div>
                        )}
                      </section>
                    </div>
                  )}
                </div>

                <DialogFooter className="border-t pt-4">
                  {step > 1 && <Button variant="outline" onClick={() => setStep(step - 1)}>Indietro</Button>}
                  <div className="ml-auto">
                    {step < maxSteps ? (
                      <Button onClick={() => setStep(step + 1)} disabled={
                        (step === 1 && !selectedClientId && !newClientData.name) ||
                        (step === 5 && !isSignatureValid)
                      }>Avanti</Button>
                    ) : (
                      <Button onClick={handleCreateJob} disabled={selectedServiceIds.length === 0}>Salva Contratto</Button>
                    )}
                  </div>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Elenco Contratti Table */}
        <Card className="shadow-sm border-none">
          <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <CardTitle>Elenco Contratti Acquisiti</CardTitle>
              <CardDescription>Monitoraggio completo delle commesse e dello stato dei pagamenti.</CardDescription>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-10" placeholder="Cerca..." />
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
                          <span className="font-semibold">{client?.name || 'Cliente'}</span>
                          <span className="text-[10px] text-muted-foreground uppercase">{contract.type}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {contract.paymentStatus === 'saldato' && <Badge className="bg-green-100 text-green-700">SALDATO</Badge>}
                        {contract.paymentStatus === 'parziale' && <Badge variant="outline" className="text-orange-600 bg-orange-50">PARZIALE</Badge>}
                        {contract.paymentStatus === 'pagamento_rateale' && <Badge className="bg-blue-100 text-blue-700">RATEALE</Badge>}
                        {contract.paymentStatus === 'non_saldato' && <Badge variant="destructive" className="bg-red-50 text-red-700">NON SALDATO</Badge>}
                      </TableCell>
                      <TableCell className="text-right font-bold">{isMounted ? `€${contract.value.toLocaleString()}` : "..."}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => { setSelectedJobId(contract.id); setIsDetailsOpen(true); }}>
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
