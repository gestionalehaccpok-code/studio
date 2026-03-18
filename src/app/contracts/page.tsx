
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  Check, 
  Trash2, 
  Eye, 
  Upload, 
  Send, 
  Building2, 
  Briefcase, 
  Filter, 
  X, 
  Loader2, 
  FileDown, 
  FileText, 
  Info, 
  Paperclip, 
  GraduationCap, 
  UserCog, 
  ClipboardList, 
  ChevronRight, 
  CheckCircle2, 
  Smartphone, 
  Mail,
  User as UserIcon,
  Layers,
  Scan,
  Copy,
  PlusCircle,
  ChevronLeft,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Users,
  LayoutGrid,
  History,
  Calculator,
  Tag,
  Banknote,
  Coins,
  Wallet,
  CreditCard,
  Percent,
  TrendingUp,
  Calendar,
  Zap,
  Phone
} from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { format, parseISO, addMonths } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Contract, Client, TraineeInfo, ContractLineItem, Service, Installment } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser } from "@/firebase";
import { downloadPdf } from "@/lib/pdf-export";
import { cn } from "@/lib/utils";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob } = useJobs();
  const { clients: allClients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, categories: catalogCategories } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const { toast } = useToast();

  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Wizard State
  const [newContractItems, setNewContractItems] = useState<ContractLineItem[]>([]);
  const [clientSearch, setClientSearch] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeItemForExtraction, setActiveItemForExtraction] = useState<number | null>(null);

  // Economic State
  const [adjustmentType, setAdjustmentType] = useState<'discount' | 'surcharge'>('discount');
  const [adjustmentPercentage, setAdjustmentPercentage] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'contanti' | 'assegno' | 'bonifico' | 'carta'>('bonifico');
  const [paymentJustification, setPaymentJustification] = useState("");
  const [initialPayment, setInitialPayment] = useState(0);
  const [installmentCount, setInstallmentCount] = useState(1);
  const [installments, setInstallments] = useState<Installment[]>([]);

  // Category view states for Step 2
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(null);

  // OTP Email States
  const [randomEmailOtpCode, setRandomEmailOtpCode] = useState("");
  const [enteredEmailOtpCode, setEnteredEmailOtpCode] = useState("");
  const [isEmailOtpSent, setIsEmailOtpSent] = useState(false);
  const [signatureMethod, setSignatureMethod] = useState<"grafica" | "email_otp">("grafica");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasSignature, setHasSignature] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);

  // Import from other services state
  const [isImportTraineeModalOpen, setIsImportTraineeModalOpen] = useState(false);
  const [importTargetIdx, setImportTargetIdx] = useState<number | null>(null);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const subtotal = useMemo(() => {
    return newContractItems.reduce((acc, item) => acc + (item.price * item.qty), 0);
  }, [newContractItems]);

  const adjustmentValue = useMemo(() => {
    return (subtotal * (adjustmentPercentage / 100));
  }, [subtotal, adjustmentPercentage]);

  const totalValue = useMemo(() => {
    if (adjustmentType === 'discount') return Math.max(0, subtotal - adjustmentValue);
    return subtotal + adjustmentValue;
  }, [subtotal, adjustmentType, adjustmentValue]);

  const remainingBalance = useMemo(() => {
    return Math.max(0, totalValue - initialPayment);
  }, [totalValue, initialPayment]);

  const resetWizard = () => {
    setStep(1);
    setSelectedClientId(null);
    setNewContractItems([]);
    setRandomEmailOtpCode("");
    setEnteredEmailOtpCode("");
    setIsEmailOtpSent(false);
    setSignatureMethod("grafica");
    setHasSignature(false);
    setClientSearch("");
    setActiveCategory(null);
    setActiveSubcategory(null);
    setAdjustmentType('discount');
    setAdjustmentPercentage(0);
    setPaymentMethod('bonifico');
    setPaymentJustification("");
    setInitialPayment(0);
    setInstallmentCount(1);
    setInstallments([]);
  };

  const handleGenerateInstallments = () => {
    if (installmentCount <= 1) {
      setInstallments([]);
      return;
    }
    const amountPerInstallment = remainingBalance / installmentCount;
    const newInst: Installment[] = [];
    const baseDate = new Date();
    for (let i = 0; i < installmentCount; i++) {
      newInst.push({
        date: format(addMonths(baseDate, i + 1), 'yyyy-MM-dd'),
        amount: parseFloat(amountPerInstallment.toFixed(2)),
        paid: false
      });
    }
    setInstallments(newInst);
    toast({ title: "Piano Rateale Generato", description: `Ripartizione in ${installmentCount} mesi creata.` });
  };

  const handleSendOtpViaEmail = () => {
    const client = allClients.find(c => c.id === selectedClientId);
    if (!client || !client.email) {
      toast({ title: "Errore", description: "Il cliente non ha un indirizzo email registrato.", variant: "destructive" });
      return;
    }
    
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomEmailOtpCode(code);
    setIsEmailOtpSent(true);
    
    const subject = "Codice di Validazione Firma Contratto - Chemichal S.p.A.";
    const body = `Gentile cliente,\n\nil tuo codice di validazione per la firma digitale del contratto è: ${code}.\n\nInserisci questo codice nel portale per completare la procedura.\n\nCordiali saluti,\nChemichal S.p.A.`;
    
    const mailtoUrl = `mailto:${client.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;
    
    toast({ title: "Email Generata", description: "L'app mail è stata aperta per l'invio del codice." });
  };

  const handleAddService = (service: Service) => {
    const alreadySelected = newContractItems.some(it => it.serviceId === service.id);
    if (alreadySelected) {
      toast({ title: "Già presente", description: "Questo servizio è già stato aggiunto alla proposta." });
      return;
    }

    const newItem: ContractLineItem = {
      serviceId: service.id,
      name: service.name,
      price: service.price,
      qty: 1,
      taxRate: service.taxRate,
      trainees: service.type === 'formazione' ? [] : undefined,
      status: 'pending'
    };
    setNewContractItems([...newContractItems, newItem]);
    toast({ title: "Servizio aggiunto", description: service.name });
  };

  const handleRemoveItem = (index: number) => {
    setNewContractItems(newContractItems.filter((_, i) => i !== index));
  };

  const handleUpdateItem = (index: number, updates: Partial<ContractLineItem>) => {
    const next = [...newContractItems];
    next[index] = { ...next[index], ...updates };
    setNewContractItems(next);
  };

  const handleExtractTrainees = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || activeItemForExtraction === null) return;
    setIsExtracting(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const { trainees } = await extractTraineeData({ imageDataUri: base64 });
        const current = [...newContractItems];
        current[activeItemForExtraction].trainees = [
          ...(current[activeItemForExtraction].trainees || []),
          ...trainees.map(t => ({ ...t, id: Math.random().toString(36).substr(2, 9), jobRole: "" }))
        ];
        setNewContractItems(current);
        toast({ title: "Scansione Completata", description: `Estratti ${trainees.length} partecipanti.` });
      } catch (err) {
        toast({ title: "Errore Scansione", description: "Riprova con un'immagine più nitida.", variant: "destructive" });
      } finally {
        setIsExtracting(false);
        setActiveItemForExtraction(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const startDrawing = (e: any) => {
    setIsDrawing(true);
    draw(e);
  };

  const draw = (e: any) => {
    if (!isDrawing || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000';
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
    setHasSignature(true);
  };

  const stopDrawing = () => setIsDrawing(false);

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      setHasSignature(false);
    }
  };

  const handleSaveJob = () => {
    if (!selectedClientId || newContractItems.length === 0 || !currentUserProfile) return;

    let finalSignature: any = undefined;
    if (signatureMethod === 'grafica' && hasSignature) {
      finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL() };
    } else if (signatureMethod === 'email_otp' && enteredEmailOtpCode === randomEmailOtpCode) {
      finalSignature = { 
        method: 'email_otp', 
        otpDetails: { 
          code: randomEmailOtpCode, 
          email: allClients.find(c => c.id === selectedClientId)?.email || "N/D",
          timestamp: new Date().toISOString()
        } 
      };
    }

    const newJob: Contract = {
      id: `PRT-${Date.now()}`,
      clientId: selectedClientId,
      title: `Contratto ${allClients.find(c => c.id === selectedClientId)?.name}`,
      status: 'active',
      type: 'Nuova Commessa',
      startDate: format(new Date(), 'dd/MM/yyyy'),
      endDate: format(addMonths(new Date(), 12), 'dd/MM/yyyy'),
      value: totalValue,
      originalValue: subtotal,
      adjustmentType,
      adjustmentPercentage,
      adjustmentAmount: adjustmentValue,
      discount: adjustmentType === 'discount' ? adjustmentValue : 0,
      initialPayment,
      paymentMethod,
      paymentProofName: paymentJustification,
      installments: installments.length > 0 ? installments : undefined,
      items: newContractItems,
      clauses: [],
      createdBy: currentUserProfile.id,
      signature: finalSignature,
      paymentStatus: initialPayment >= totalValue ? 'saldato' : installments.length > 0 ? 'pagamento_rateale' : initialPayment > 0 ? 'parziale' : 'non_saldato'
    };

    addJob(newJob);
    setIsNewJobOpen(false);
    resetWizard();
    toast({ title: "Contratto salvato", description: `Pratica ${newJob.id} archiviata.` });
  };

  const handleImportTrainee = (trainee: TraineeInfo) => {
    if (importTargetIdx === null) return;
    const current = [...newContractItems];
    current[importTargetIdx].trainees = [
      ...(current[importTargetIdx].trainees || []),
      { ...trainee, id: Math.random().toString(36).substr(2, 9) }
    ];
    setNewContractItems(current);
    toast({ title: "Corsista importato", description: trainee.name });
  };

  const availableTraineesToImport = useMemo(() => {
    if (importTargetIdx === null) return [];
    const allAddedTrainees: TraineeInfo[] = [];
    newContractItems.forEach((item, idx) => {
      if (idx !== importTargetIdx && item.trainees) {
        item.trainees.forEach(t => {
          if (!allAddedTrainees.some(added => added.name === t.name)) {
            allAddedTrainees.push(t);
          }
        });
      }
    });
    const targetItemTrainees = newContractItems[importTargetIdx].trainees || [];
    return allAddedTrainees.filter(t => !targetItemTrainees.some(existing => existing.name === t.name));
  }, [newContractItems, importTargetIdx]);

  const filteredJobs = useMemo(() => {
    if (!currentUserProfile) return [];
    return allJobs.filter(job => {
      if (job.id.startsWith('SCD-')) return false;
      const client = allClients.find(c => c.id === job.clientId);
      const matchesProtocol = job.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const matchesClient = client?.name.toLowerCase().includes(clientFilter.toLowerCase());
      return matchesProtocol && matchesClient;
    });
  }, [allJobs, currentUserProfile, allClients, protocolFilter, clientFilter]);

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Contratti Acquisiti</h1><p className="text-muted-foreground font-medium">Gestione ed archiviazione delle commesse contrattuali.</p></div>
          <Button onClick={() => { resetWizard(); setIsNewJobOpen(true); }} className="gap-2 rounded-xl shadow-lg h-11 px-6"><Plus className="h-4 w-4" /> Nuovo Contratto</Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Protocollo</Label><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Cerca Protocollo..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl" value={protocolFilter} onChange={e=>setProtocolFilter(e.target.value)} /></div></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Ragione Sociale</Label><div className="relative"><Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Filtra per Cliente..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl" value={clientFilter} onChange={e=>setClientFilter(e.target.value)} /></div></div>
          </div>
        </Card>

        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader><TableRow className="bg-slate-50/50 h-12"><TableHead className="font-bold uppercase text-[10px] pl-6">Protocollo</TableHead><TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead><TableHead className="font-bold uppercase text-[10px]">Data Inizio</TableHead><TableHead className="text-right font-bold uppercase text-[10px]">Valore</TableHead><TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead></TableRow></TableHeader>
              <TableBody>
                {filteredJobs.map((contract) => (
                  <TableRow key={contract.id} className="hover:bg-slate-50/50 transition-colors group">
                    <TableCell className="font-mono text-xs font-black text-primary uppercase pl-6">{contract.id}</TableCell>
                    <TableCell className="font-bold text-sm text-slate-700">{allClients.find(c => c.id === contract.clientId)?.name || 'N/D'}</TableCell>
                    <TableCell className="text-xs font-medium text-slate-500">{contract.startDate}</TableCell>
                    <TableCell className="text-right font-black text-primary">€{contract.value.toLocaleString('it-IT')}</TableCell>
                    <TableCell className="text-right pr-6"><div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(contract.id)}><Eye className="h-4 w-4" /></Button></div></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Wizard Nuovo Contratto */}
        <Dialog open={isNewJobOpen} onOpenChange={(open) => { setIsNewJobOpen(open); if(!open) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-primary text-white rounded-2xl shadow-lg"><PlusCircle className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-3xl font-black tracking-tighter">Nuova Commessa</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Step {step} di 5 - {
                      step === 1 ? 'Selezione Cliente' : 
                      step === 2 ? 'Catalogo Servizi' : 
                      step === 3 ? 'Configurazione' : 
                      step === 4 ? 'Riepilogo Economico' : 'Firma Digitale'
                    }</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-1.5">{[1,2,3,4,5].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= step ? "bg-primary" : "bg-slate-200")} />))}</div>
              </div>
            </DialogHeader>

            <div className="flex-1 p-10 overflow-y-auto bg-slate-50/30">
              {/* STEP 1: CLIENT SELECTION */}
              {step === 1 && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
                  <div className="relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" /><Input placeholder="Cerca cliente per nome o P.IVA..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e => setClientSearch(e.target.value)} /></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {allClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                      <div key={c.id} className={cn("p-6 rounded-3xl border-2 transition-all flex items-center justify-between bg-white group cursor-pointer", selectedClientId === c.id ? "border-primary shadow-xl scale-[1.02]" : "border-transparent shadow-sm hover:border-slate-200")} onClick={() => setSelectedClientId(c.id)}>
                        <div className="flex items-center gap-4"><div className={cn("p-3 rounded-2xl", selectedClientId === c.id ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><Building2 className="h-6 w-6" /></div><div><p className="font-black text-slate-800 leading-tight">{c.name}</p><p className="text-[10px] uppercase font-bold text-muted-foreground">{c.city} • {c.vatNumber}</p></div></div>
                        {selectedClientId === c.id && <div className="bg-primary text-white p-1 rounded-full"><Check className="h-4 w-4" /></div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 2: CATEGORIZED CATALOG */}
              {step === 2 && (
                <div className="space-y-8 animate-in fade-in slide-in-from-right-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-2xl font-black tracking-tight">Catalogo Prestazioni</h3>
                    <Badge variant="outline" className="bg-white border-primary/20 text-primary font-black px-4 py-1.5 rounded-full">{newContractItems.length} Servizi Selezionati</Badge>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    <div className="space-y-3">
                      <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Area Tematica</Label>
                      {catalogCategories.map(cat => (
                        <button key={cat.id} onClick={() => { setActiveCategory(cat.name); setActiveSubcategory(null); }} className={cn("w-full p-4 rounded-2xl text-left font-black text-xs uppercase tracking-wider transition-all flex items-center justify-between", activeCategory === cat.name ? "bg-primary text-white shadow-lg" : "bg-white text-slate-600 hover:bg-slate-50")}>
                          <div className="flex items-center gap-3"><Layers className="h-4 w-4" /> {cat.name}</div>
                          {activeCategory === cat.name && <ChevronRight className="h-4 w-4" />}
                        </button>
                      ))}
                    </div>
                    <div className="md:col-span-3 space-y-6">
                      {!activeCategory ? (
                        <div className="h-full flex flex-col items-center justify-center text-muted-foreground italic border-2 border-dashed rounded-[3rem] p-20"><Tag className="h-16 w-16 mb-4 opacity-10" /><p className="text-lg">Seleziona un'area tematica dal menu a sinistra</p></div>
                      ) : (
                        <>
                          <div className="flex flex-wrap gap-2">
                            <Button variant={!activeSubcategory ? 'default' : 'outline'} size="sm" onClick={() => setActiveSubcategory(null)} className="rounded-full text-[10px] font-black uppercase px-5">Tutte</Button>
                            {catalogCategories.find(c => c.name === activeCategory)?.subcategories.map((sub, i) => (
                              <Button key={i} variant={activeSubcategory === sub ? 'default' : 'outline'} size="sm" onClick={() => setActiveSubcategory(sub)} className="rounded-full text-[10px] font-black uppercase px-5">{sub}</Button>
                            ))}
                          </div>
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {catalogServices.filter(s => s.category === activeCategory && (!activeSubcategory || s.subcategory === activeSubcategory)).map(s => {
                              const isAdded = newContractItems.some(it => it.serviceId === s.id);
                              return (
                                <div key={s.id} onClick={() => handleAddService(s)} className={cn("p-5 bg-white rounded-3xl border-2 transition-all cursor-pointer group flex items-center justify-between", isAdded ? "border-primary bg-primary/5" : "border-transparent hover:border-primary/20 shadow-sm")}>
                                  <div className="flex items-center gap-4">
                                    <div className={cn("p-3 rounded-2xl", isAdded ? "bg-primary text-white" : "bg-slate-50 text-slate-400 group-hover:bg-primary/10 group-hover:text-primary")}>{s.type === 'formazione' ? <GraduationCap className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}</div>
                                    <div><p className="font-black text-slate-800 leading-tight">{s.name}</p><p className="text-xs font-black text-primary mt-1">€{s.price.toLocaleString('it-IT')}</p></div>
                                  </div>
                                  {isAdded ? <CheckCircle2 className="h-6 w-6 text-primary" /> : <PlusCircle className="h-6 w-6 text-slate-200 group-hover:text-primary transition-colors" />}
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: CONFIGURATION & TRAINEES */}
              {step === 3 && (
                <div className="space-y-8 animate-in fade-in slide-in-from-right-4">
                  <div className="flex items-center justify-between mb-4"><h3 className="text-2xl font-black tracking-tight">Configurazione Commessa</h3><p className="text-[10px] font-black uppercase text-slate-400">Personalizza prezzi e inserisci i corsisti</p></div>
                  <div className="grid gap-6">
                    {newContractItems.map((item, idx) => (
                      <Card key={idx} className="overflow-hidden border-none shadow-xl bg-white rounded-[2.5rem]">
                        <CardContent className="p-8">
                          <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-4">
                              <div className="p-4 bg-primary text-white rounded-2xl shadow-lg">{item.trainees ? <GraduationCap className="h-7 w-7" /> : <ShieldCheck className="h-7 w-7" />}</div>
                              <div><h4 className="text-xl font-black text-slate-800">{item.name}</h4><Badge variant="outline" className="mt-1 font-bold text-[9px] uppercase border-primary/20 text-primary">Servizio #{idx + 1}</Badge></div>
                            </div>
                            <Button variant="ghost" size="icon" className="text-destructive hover:bg-red-50 h-10 w-10 rounded-full" onClick={() => handleRemoveItem(idx)}><Trash2 className="h-5 w-5" /></Button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            <div className="space-y-2">
                              <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Prezzo Unitario (€)</Label>
                              <div className="relative"><Calculator className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input type="number" value={item.price} onChange={e => handleUpdateItem(idx, { price: parseFloat(e.target.value) })} className="h-12 pl-10 font-black text-lg bg-slate-50 border-none rounded-xl" /></div>
                            </div>
                            <div className="space-y-2"><Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Quantità</Label><Input type="number" value={item.qty} onChange={e => handleUpdateItem(idx, { qty: parseInt(e.target.value) })} className="h-12 font-black text-lg bg-slate-50 border-none rounded-xl" /></div>
                            <div className="flex flex-col justify-end text-right"><p className="text-[10px] uppercase font-black text-slate-400 mb-1">Totale Voce</p><p className="text-3xl font-black text-primary">€{(item.price * item.qty).toLocaleString('it-IT')}</p></div>
                          </div>
                          {item.trainees && (
                            <div className="mt-10 pt-8 border-t-2 border-dashed border-slate-100">
                              <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-3"><Users className="h-5 w-5 text-primary" /><Label className="text-sm font-black uppercase text-slate-800 tracking-tight">Elenco Partecipanti ({item.trainees.length})</Label></div>
                                <div className="flex gap-3">
                                  <Button variant="outline" size="sm" className="h-9 text-[10px] font-black uppercase rounded-xl border-primary/20 text-primary hover:bg-primary/5 gap-2" onClick={() => { setImportTargetIdx(idx); setIsImportTraineeModalOpen(true); }}><Copy className="h-3.5 w-3.5" /> Importa da altri corsi</Button>
                                  <Button variant="outline" size="sm" className="h-9 text-[10px] font-black uppercase rounded-xl border-primary/20 text-primary hover:bg-primary/5 gap-2" onClick={() => { setActiveItemForExtraction(idx); fileInputRef.current?.click(); }} disabled={isExtracting}><Scan className="h-3.5 w-3.5" /> AI Scan</Button>
                                  <Button variant="default" size="sm" className="h-9 text-[10px] font-black uppercase rounded-xl gap-2 shadow-md" onClick={() => { const next = [...newContractItems]; next[idx].trainees = [...(next[idx].trainees || []), { name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "" }]; setNewContractItems(next); }}><Plus className="h-3.5 w-3.5" /> Aggiungi</Button>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                {item.trainees.map((t, tIdx) => (
                                  <div key={tIdx} className="p-5 bg-slate-50/50 rounded-3xl border-2 border-transparent hover:border-primary/10 transition-all relative group/t">
                                    <div className="space-y-4">
                                      <div className="space-y-1.5">
                                        <Label className="text-[9px] uppercase font-black text-slate-400 ml-1">Nominativo</Label>
                                        <Input placeholder="Nome e Cognome..." value={t.name} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].name = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-10 text-xs font-black uppercase border-none bg-white shadow-sm rounded-xl" />
                                      </div>
                                      <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-1.5">
                                          <Label className="text-[9px] uppercase font-black text-slate-400 ml-1">Luogo di Nascita</Label>
                                          <Input placeholder="Città..." value={t.birthPlace} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].birthPlace = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-9 text-[10px] font-bold border-none bg-white shadow-sm rounded-xl" />
                                        </div>
                                        <div className="space-y-1.5">
                                          <Label className="text-[9px] uppercase font-black text-slate-400 ml-1">Data di Nascita</Label>
                                          <Input type="date" value={t.birthDate} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].birthDate = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-9 text-[10px] font-bold border-none bg-white shadow-sm rounded-xl" />
                                        </div>
                                      </div>
                                      <div className="space-y-1.5">
                                        <Label className="text-[9px] uppercase font-black text-slate-400 ml-1">Mansione</Label>
                                        <Input placeholder="Qualifica professionale..." value={t.jobRole} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].jobRole = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-9 text-[10px] font-bold border-none bg-white shadow-sm rounded-xl" />
                                      </div>
                                      <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-1.5">
                                          <Label className="text-[9px] uppercase font-black text-slate-400 ml-1">Email</Label>
                                          <Input type="email" placeholder="email@esempio.it" value={t.email} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].email = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-9 text-[10px] font-bold border-none bg-white shadow-sm rounded-xl" />
                                        </div>
                                        <div className="space-y-1.5">
                                          <Label className="text-[9px] uppercase font-black text-slate-400 ml-1">Telefono</Label>
                                          <Input placeholder="Recapito..." value={t.phone} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].phone = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-9 text-[10px] font-bold border-none bg-white shadow-sm rounded-xl" />
                                        </div>
                                      </div>
                                    </div>
                                    <Button variant="ghost" size="icon" className="absolute -top-2 -right-2 h-7 w-7 bg-red-100 text-red-600 rounded-full opacity-0 group-hover/t:opacity-100 transition-opacity shadow-sm" onClick={() => { const next = [...newContractItems]; next[idx].trainees = next[idx].trainees?.filter((_, i) => i !== tIdx); setNewContractItems(next); }}><X className="h-3.5 w-3.5" /></Button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 4: FINANCIAL SUMMARY */}
              {step === 4 && (
                <div className="max-w-5xl mx-auto space-y-10 animate-in fade-in zoom-in-95">
                  <div className="text-center space-y-2">
                    <div className="inline-flex p-4 bg-primary/10 text-primary rounded-3xl mb-2"><Banknote className="h-12 w-12" /></div>
                    <h3 className="text-3xl font-black tracking-tighter">Riepilogo Economico</h3>
                    <p className="text-slate-500 font-medium">Definisci acconti, sconti percentuali e scadenze dei pagamenti.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <Card className="rounded-[2.5rem] border-none shadow-xl bg-white p-8 space-y-8">
                      <div className="space-y-4">
                        <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Regolazione Imponibile</Label>
                        <RadioGroup value={adjustmentType} onValueChange={(v: any) => setAdjustmentType(v)} className="grid grid-cols-2 gap-4">
                          <div className={cn("p-4 rounded-2xl border-2 flex items-center gap-3 cursor-pointer", adjustmentType === 'discount' ? "border-primary bg-primary/5" : "border-slate-100")} onClick={() => setAdjustmentType('discount')}>
                            <div className={cn("p-2 rounded-lg", adjustmentType === 'discount' ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><Percent className="h-4 w-4" /></div>
                            <span className="font-black text-xs uppercase">Sconto</span>
                          </div>
                          <div className={cn("p-4 rounded-2xl border-2 flex items-center gap-3 cursor-pointer", adjustmentType === 'surcharge' ? "border-primary bg-primary/5" : "border-slate-100")} onClick={() => setAdjustmentType('surcharge')}>
                            <div className={cn("p-2 rounded-lg", adjustmentType === 'surcharge' ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><TrendingUp className="h-4 w-4" /></div>
                            <span className="font-black text-xs uppercase">Maggiorazione</span>
                          </div>
                        </RadioGroup>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Percentuale Regolazione (%)</Label>
                          <div className="relative">
                            <Zap className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary" />
                            <Input type="number" min={0} max={100} value={adjustmentPercentage} onChange={e => setAdjustmentPercentage(parseFloat(e.target.value) || 0)} className="h-12 pl-10 text-lg font-black bg-slate-50 border-none rounded-xl" />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Modalità di Pagamento e Acconto</Label>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { id: 'bonifico', label: 'Bonifico', icon: Banknote },
                            { id: 'contanti', label: 'Contanti', icon: Coins },
                            { id: 'assegno', label: 'Assegno', icon: Wallet },
                            { id: 'carta', label: 'Carta', icon: CreditCard },
                          ].map(m => (
                            <div key={m.id} className={cn("p-3 rounded-xl border-2 flex items-center gap-2 cursor-pointer transition-all", paymentMethod === m.id ? "border-primary bg-primary/5 shadow-sm" : "border-slate-100 hover:border-slate-200")} onClick={() => setPaymentMethod(m.id as any)}>
                              <m.icon className={cn("h-4 w-4", paymentMethod === m.id ? "text-primary" : "text-slate-400")} />
                              <span className="text-[10px] font-black uppercase">{m.label}</span>
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 bg-slate-50 p-4 rounded-2xl">
                          <div className="space-y-2">
                            <Label className="text-[9px] font-black uppercase text-primary">Somma Versata (€)</Label>
                            <Input 
                              type="number" 
                              value={initialPayment} 
                              onChange={e => setInitialPayment(parseFloat(e.target.value) || 0)} 
                              className="h-10 font-black border-none bg-white shadow-sm rounded-xl" 
                            />
                          </div>
                          {['bonifico', 'contanti', 'assegno'].includes(paymentMethod) && (
                            <div className="space-y-2">
                              <Label className="text-[9px] font-black uppercase text-primary">Giustificativo</Label>
                              <Input 
                                placeholder={paymentMethod === 'bonifico' ? "CRO/TRN..." : "Note..."}
                                value={paymentJustification}
                                onChange={e => setPaymentJustification(e.target.value)}
                                className="h-10 border-none bg-white shadow-sm rounded-xl text-[10px]"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>

                    <Card className="rounded-[2.5rem] border-none shadow-xl bg-slate-900 text-white p-8 space-y-8 flex flex-col">
                      <div className="space-y-6">
                        <div className="flex justify-between items-center text-slate-400 uppercase text-[10px] font-black tracking-widest border-b border-white/10 pb-4">
                          <span>Totale Imponibile (Lordo)</span>
                          <span className="text-white">€{subtotal.toLocaleString('it-IT')}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400 uppercase text-[10px] font-black tracking-widest">
                            {adjustmentType === 'discount' ? `Sconto (${adjustmentPercentage}%)` : `Maggiorazione (${adjustmentPercentage}%)`}
                          </span>
                          <span className={cn("font-black", adjustmentType === 'discount' ? "text-red-400" : "text-green-400")}>
                            {adjustmentType === 'discount' ? '-' : '+'} €{adjustmentValue.toLocaleString('it-IT')}
                          </span>
                        </div>
                        <div className="flex justify-between items-center bg-white/5 p-6 rounded-[2rem] border border-white/10 mt-4">
                          <span className="uppercase text-[10px] font-black tracking-widest text-primary">Valore Finale Contratto</span>
                          <span className="text-4xl font-black">€{totalValue.toLocaleString('it-IT')}</span>
                        </div>
                      </div>

                      <div className="mt-auto space-y-6 pt-8 border-t border-white/10">
                        <div className="flex justify-between items-center">
                          <div className="flex flex-col">
                            <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Residuo da Saldare</span>
                            <span className="text-2xl font-black text-primary">€{remainingBalance.toLocaleString('it-IT')}</span>
                          </div>
                          {remainingBalance > 0 && (
                            <div className="flex flex-col items-end gap-2">
                              <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Rateizzazione Residuo</span>
                              <div className="flex items-center gap-2">
                                <Input type="number" min={1} max={12} value={installmentCount} onChange={e => setInstallmentCount(parseInt(e.target.value) || 1)} className="w-16 h-10 bg-white/10 border-none text-center font-black" />
                                <Button variant="outline" size="sm" onClick={handleGenerateInstallments} className="h-10 rounded-xl bg-white text-slate-900 border-none hover:bg-slate-200 font-black text-[10px] uppercase">Genera</Button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  </div>

                  {installments.length > 0 && (
                    <Card className="rounded-[2rem] border-none shadow-lg bg-white p-6 animate-in slide-in-from-bottom-4">
                      <div className="flex items-center gap-3 mb-6"><Calendar className="h-5 w-5 text-primary" /><h4 className="text-xs font-black uppercase tracking-widest">Piano Rateale Programmato</h4></div>
                      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                        {installments.map((inst, i) => (
                          <div key={i} className="p-4 bg-slate-50 rounded-2xl border text-center space-y-1">
                            <p className="text-[8px] font-black text-slate-400 uppercase">Rata {i+1}</p>
                            <p className="text-xs font-black text-slate-800">€{inst.amount.toLocaleString('it-IT')}</p>
                            <p className="text-[9px] font-bold text-primary">{format(parseISO(inst.date), 'dd/MM/yy')}</p>
                          </div>
                        ))}
                      </div>
                    </Card>
                  )}
                </div>
              )}

              {/* STEP 5: SIGNATURE */}
              {step === 5 && (
                <div className="max-w-2xl mx-auto space-y-10 animate-in zoom-in-95">
                  <div className="text-center space-y-4">
                    <div className="inline-flex p-4 bg-green-100 text-green-600 rounded-3xl"><CheckCircle2 className="h-12 w-12" /></div>
                    <h3 className="text-3xl font-black tracking-tighter text-slate-800">Finalizzazione Proposta</h3>
                    <p className="text-slate-500 font-medium">Verifica il riepilogo economico ed acquisisci la firma digitale.</p>
                  </div>
                  <div className="bg-white p-10 rounded-[3rem] shadow-2xl border-none space-y-8">
                    <div className="flex items-center justify-between"><Label className="text-lg font-black tracking-tight flex items-center gap-3"><UserCog className="h-6 w-6 text-primary" /> Metodo di Firma</Label>
                      <Tabs value={signatureMethod} onValueChange={(v: any) => setSignatureMethod(v)} className="w-auto">
                        <TabsList className="bg-slate-100 p-1 rounded-xl h-10">
                          <TabsTrigger value="grafica" className="text-[10px] font-black uppercase px-4 rounded-lg">Grafica</TabsTrigger>
                          <TabsTrigger value="email_otp" className="text-[10px] font-black uppercase px-4 rounded-lg">Email OTP</TabsTrigger>
                        </TabsList>
                      </Tabs>
                    </div>
                    {signatureMethod === 'grafica' && (
                      <div className="space-y-6 flex flex-col items-center">
                        <div className="relative bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] w-full overflow-hidden h-[250px]">
                          <canvas ref={canvasRef} width={600} height={250} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onMouseLeave={stopDrawing} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={stopDrawing} className="w-full cursor-crosshair touch-none" />
                          {!hasSignature && <div className="absolute inset-0 flex flex-col items-center justify-center opacity-20 pointer-events-none gap-2"><PlusCircle className="h-12 w-12" /><p className="text-xs font-black uppercase tracking-widest">Firma qui</p></div>}
                        </div>
                        <Button variant="ghost" size="sm" className="text-destructive font-black uppercase text-[10px]" onClick={clearSignature}><Trash2 className="h-3 w-3 mr-2" /> Cancella Firma</Button>
                      </div>
                    )}
                    {signatureMethod === 'email_otp' && (
                      <div className="space-y-8 animate-in fade-in">
                        <div className="p-6 bg-slate-50 border rounded-3xl text-center space-y-4">
                          <div className="bg-white p-3 rounded-2xl shadow-sm w-fit mx-auto text-primary"><Mail className="h-8 w-8" /></div>
                          <p className="text-xs font-bold text-slate-600">Invio codice di validazione all'indirizzo del cliente.</p>
                        </div>
                        {!isEmailOtpSent ? (
                          <Button className="w-full h-14 bg-primary hover:bg-primary/90 text-white font-black rounded-2xl shadow-lg text-lg" onClick={handleSendOtpViaEmail} disabled={!selectedClientId}><Send className="h-5 w-5 mr-3" /> Genera e Invia via Email</Button>
                        ) : (
                          <div className="space-y-4 animate-in zoom-in-95">
                            <Input placeholder="Codice ricevuto..." className="h-16 text-center text-3xl font-black tracking-widest border-none bg-slate-50 shadow-inner rounded-2xl" value={enteredEmailOtpCode} onChange={e=>setEnteredEmailOtpCode(e.target.value)} maxLength={6} />
                            {enteredEmailOtpCode === randomEmailOtpCode && <div className="flex items-center justify-center gap-2 text-green-600 font-bold"><CheckCircle2 className="h-5 w-5" /> Codice Validato</div>}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => step > 1 ? setStep(step - 1) : setIsNewJobOpen(false)}>{step === 1 ? "Annulla" : "Indietro"}</Button>
              <div className="flex gap-3">
                {step < 5 ? (
                  <Button className="font-black px-10 rounded-2xl h-12 shadow-lg gap-2" onClick={() => { 
                    if(step === 1 && !selectedClientId) return; 
                    if(step === 2 && newContractItems.length === 0) return; 
                    setStep(step + 1); 
                  }}>Prosegui <ChevronRight className="h-4 w-4" /></Button>
                ) : (
                  <Button onClick={handleSaveJob} disabled={(signatureMethod === 'grafica' && !hasSignature) || (signatureMethod === 'email_otp' && enteredEmailOtpCode !== randomEmailOtpCode)} className="bg-primary hover:bg-primary/90 text-white font-black px-12 rounded-2xl shadow-xl h-14 text-lg">Finalizza e Archivia <Send className="h-5 w-5 ml-2" /></Button>
                )}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Import Trainee from other items */}
        <Dialog open={isImportTraineeModalOpen} onOpenChange={setIsImportTraineeModalOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 font-black"><Users className="h-6 w-6 text-primary" /> Importa Corsisti</DialogTitle>
              <DialogDescription>Seleziona i nominativi già inseriti in altre prestazioni di questo contratto.</DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[400px] mt-4">
              <div className="space-y-2">
                {availableTraineesToImport.map((t, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border transition-all hover:bg-white hover:border-primary/20">
                    <div><p className="font-black text-sm uppercase">{t.name}</p><p className="text-[10px] text-muted-foreground font-bold">{t.birthDate} - {t.birthPlace}</p></div>
                    <Button size="sm" onClick={() => handleImportTrainee(t)} className="rounded-xl font-bold h-8"><Plus className="h-3 w-3 mr-1" /> Importa</Button>
                  </div>
                ))}
                {availableTraineesToImport.length === 0 && <div className="py-10 text-center text-muted-foreground italic">Nessun altro corsista disponibile da importare.</div>}
              </div>
            </ScrollArea>
            <DialogFooter className="mt-6"><Button variant="outline" className="w-full rounded-xl font-bold" onClick={() => setIsImportTraineeModalOpen(false)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Preview Contratto (Detail Modal) */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl"><Briefcase className="h-8 w-8" /></div>
                  <div><DialogTitle className="text-2xl font-black">Protocollo {allJobs.find(j => j.id === viewingContractId)?.id}</DialogTitle><DialogDescription className="font-bold text-[10px] uppercase">{allClients.find(c => c.id === allJobs.find(j => j.id === viewingContractId)?.clientId)?.name}</DialogDescription></div>
                </div>
                <Button variant="outline" size="sm" onClick={() => downloadPdf('contract-preview-container', `Contratto_${viewingContractId}.pdf`)} disabled={isExporting}>{isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} PDF</Button>
              </div>
            </DialogHeader>
            {(() => {
              const viewingContract = allJobs.find(j => j.id === viewingContractId);
              if (!viewingContract) return null;
              return (
                <Tabs defaultValue="anteprima" className="flex-1 flex flex-col overflow-hidden">
                  <div className="px-8 bg-white border-b"><TabsList className="bg-transparent h-14 p-0 gap-8"><TabsTrigger value="anteprima" className="rounded-none h-full px-0 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none">Documento</TabsTrigger><TabsTrigger value="formazione" className="rounded-none h-full px-0 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none">Corsisti</TabsTrigger><TabsTrigger value="pagamenti" className="rounded-none h-full px-0 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none">Pagamenti</TabsTrigger></TabsList></div>
                  <div className="flex-1 overflow-hidden bg-slate-100/50">
                    <TabsContent value="anteprima" className="h-full m-0 p-8 overflow-y-auto">
                      <div id="contract-preview-container" className="max-w-4xl mx-auto py-10 bg-white p-12 min-h-[1100px] border shadow-xl relative rounded-lg">
                        <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                        <div className="flex justify-between border-b-2 pb-10 mb-12">
                          <div>{logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4" />}<h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2></div>
                          <div className="text-right"><h1 className="text-4xl font-black uppercase">Contratto</h1><p className="text-sm font-black text-primary">RIF: {viewingContract.id}</p></div>
                        </div>
                        <div className="grid grid-cols-2 gap-12 mb-12"><div><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1">Committente</h3><p className="text-lg font-black">{allClients.find(c => c.id === viewingContract.clientId)?.name}</p></div></div>
                        <div className="border rounded-xl overflow-hidden mb-8">
                          <Table><TableHeader className="bg-slate-50"><TableRow><TableHead className="text-[10px] font-black uppercase">Servizio</TableHead><TableHead className="text-[10px] font-black text-right uppercase">Totale</TableHead></TableRow></TableHeader>
                            <TableBody>{viewingContract.items?.map((item, idx) => (<TableRow key={idx}><TableCell className="text-xs font-black py-5">{item.name}</TableCell><TableCell className="text-xs text-right font-black">€{(item.price * item.qty).toLocaleString('it-IT')}</TableCell></TableRow>))}</TableBody>
                          </Table>
                        </div>
                        <div className="mt-auto bg-slate-50 p-8 rounded-2xl border-2 border-dashed flex justify-between items-center"><span className="text-lg font-black uppercase text-slate-900">Importo Totale</span><span className="text-3xl font-black text-primary">€{viewingContract.value.toLocaleString('it-IT')}</span></div>
                      </div>
                    </TabsContent>
                    <TabsContent value="formazione" className="h-full m-0 p-8 overflow-y-auto">
                      <div className="max-w-5xl mx-auto space-y-8">
                        {viewingContract.items?.filter(it => (it.trainees?.length || 0) > 0).map((item, sIdx) => (
                          <div key={sIdx} className="space-y-4">
                            <h4 className="font-black text-primary uppercase text-sm border-b pb-2">{item.name}</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              {item.trainees?.map((t, tIdx) => (
                                <Card key={tIdx} className="p-4 bg-white space-y-2">
                                  <div className="flex items-center justify-between">
                                    <p className="font-black text-sm uppercase">{t.name}</p>
                                    <Badge variant="outline" className="text-[8px] font-black uppercase bg-primary/5 text-primary border-primary/10">{t.jobRole || 'N/D'}</Badge>
                                  </div>
                                  <div className="space-y-1 border-t pt-2">
                                    <p className="text-[10px] text-muted-foreground flex items-center gap-1.5"><Calendar className="h-3 w-3" /> {t.birthDate} - {t.birthPlace}</p>
                                    {t.email && <p className="text-[10px] text-muted-foreground flex items-center gap-1.5"><Mail className="h-3 w-3" /> {t.email}</p>}
                                    {t.phone && <p className="text-[10px] text-muted-foreground flex items-center gap-1.5"><Phone className="h-3 w-3" /> {t.phone}</p>}
                                  </div>
                                </Card>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </TabsContent>
                    <TabsContent value="pagamenti" className="h-full m-0 p-8 overflow-y-auto">
                      <div className="max-w-5xl mx-auto grid grid-cols-3 gap-6">
                        <Card className="p-6"><p className="text-[10px] font-black uppercase text-slate-500 mb-2">Totale</p><p className="text-3xl font-black">€{viewingContract.value.toLocaleString('it-IT')}</p></Card>
                        <Card className="p-6"><p className="text-[10px] font-black uppercase text-green-600 mb-2">Incassato</p><p className="text-3xl font-black text-green-600">€{(viewingContract.initialPayment || 0).toLocaleString('it-IT')}</p></Card>
                      </div>
                    </TabsContent>
                  </div>
                </Tabs>
              );
            })()}
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" className="font-black text-xs uppercase rounded-2xl h-12 px-12" onClick={() => setViewingContractId(null)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <input type="file" className="hidden" ref={fileInputRef} accept="image/*" onChange={handleExtractTrainees} />
      </div>
    </DashboardLayout>
  );
}
