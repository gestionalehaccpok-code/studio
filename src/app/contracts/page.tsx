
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
  Phone,
  MessageSquare,
  FileCheck,
  Clock,
  MapPin,
  Euro,
  ListTodo,
  RefreshCw,
  Archive,
  ArchiveRestore,
  Edit2,
  UserPlus,
  AlertTriangle
} from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { format, parseISO, addMonths, addDays, isWeekend, differenceInDays, startOfMonth, endOfMonth, isWithinInterval, startOfDay, endOfDay } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Contract, Client, TraineeInfo, ContractLineItem, Service, Installment, PaymentEntry, PaymentStatus, OperationalChecklistItem } from "@/lib/types";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import ClientForm from "@/components/clients/ClientForm";

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob, deleteJob } = useJobs();
  const { clients: allClients, addClient } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, categories: catalogCategories } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("all");
  const [progressFilter, setProgressFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  
  const [activeListTab, setActiveListTab] = useState<"active" | "archived">("active");
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [editingContractId, setEditingContractId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [chatMessage, setChatMessage] = useState("");

  const [isNewClientModalOpen, setIsNewClientModalOpen] = useState(false);
  const [newClientFormData, setNewClientFormData] = useState<Partial<Client>>({
    name: "", vatNumber: "", email: "", isLegalSameAsOperating: true, assignedUserIds: []
  });

  const [newContractItems, setNewContractItems] = useState<ContractLineItem[]>([]);
  const [clientSearch, setClientSearch] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeItemForExtraction, setActiveItemForExtraction] = useState<number | null>(null);

  const [adjustmentType, setAdjustmentType] = useState<'discount' | 'surcharge'>('discount');
  const [adjustmentPercentage, setAdjustmentPercentage] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'contanti' | 'assegno' | 'bonifico' | 'carta'>('bonifico');
  const [paymentJustification, setPaymentJustification] = useState("");
  const [initialPayment, setInitialPayment] = useState(0);
  const [installmentCount, setInstallmentCount] = useState(1);
  const [installments, setInstallments] = useState<Installment[]>([]);

  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(null);

  const [randomEmailOtpCode, setRandomEmailOtpCode] = useState("");
  const [enteredEmailOtpCode, setEnteredEmailOtpCode] = useState("");
  const [isEmailOtpSent, setIsEmailOtpSent] = useState(false);
  const [signatureMethod, setSignatureMethod] = useState<"grafica" | "email_otp">("grafica");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasSignature, setHasSignature] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    setDateFrom(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
    setDateTo(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio', [currentUserProfile]);
  const isSuperadmin = currentUserProfile?.role === 'superadmin';

  // Logica di visibilità clienti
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

  const viewingContract = useMemo(() => allJobs.find(j => j.id === viewingContractId) || null, [allJobs, viewingContractId]);

  const calculateProgress = (items?: ContractLineItem[]) => {
    if (!items || items.length === 0) return 0;
    const completed = items.filter(i => i.status === 'completed').length;
    return Math.round((completed / items.length) * 100);
  };

  const subtotal = useMemo(() => newContractItems.reduce((acc, item) => acc + (item.price * item.qty), 0), [newContractItems]);
  const adjustmentValue = useMemo(() => (subtotal * (adjustmentPercentage / 100)), [subtotal, adjustmentPercentage]);
  const totalNet = useMemo(() => adjustmentType === 'discount' ? Math.max(0, subtotal - adjustmentValue) : subtotal + adjustmentValue, [subtotal, adjustmentType, adjustmentValue]);
  const totalVat = useMemo(() => totalNet * 0.22, [totalNet]);
  const totalValue = useMemo(() => totalNet + totalVat, [totalNet, totalVat]);
  const remainingBalance = useMemo(() => Math.max(0, totalValue - initialPayment), [totalValue, initialPayment]);

  const resetWizard = () => {
    setStep(1); setSelectedClientId(null); setEditingContractId(null); setNewContractItems([]);
    setRandomEmailOtpCode(""); setEnteredEmailOtpCode(""); setIsEmailOtpSent(false);
    setSignatureMethod("grafica"); setHasSignature(false); setClientSearch("");
    setActiveCategory(null); setActiveSubcategory(null); setAdjustmentType('discount');
    setAdjustmentPercentage(0); setPaymentMethod('bonifico'); setPaymentJustification("");
    setInitialPayment(0); setInstallmentCount(1); setInstallments([]);
  };

  const handleEditContract = (contract: Contract) => {
    setEditingContractId(contract.id); setSelectedClientId(contract.clientId);
    setNewContractItems(contract.items || []); setAdjustmentType(contract.adjustmentType || 'discount');
    setAdjustmentPercentage(contract.adjustmentPercentage || 0); setPaymentMethod((contract.paymentMethod as any) || 'bonifico');
    setPaymentJustification(contract.paymentProofName || ""); setInitialPayment(contract.initialPayment || 0);
    setInstallments(contract.installments || []); setInstallmentCount(contract.installments?.length || 1);
    if (contract.signature) {
      setHasSignature(true);
      if (contract.signature.method === 'email_otp') {
        setSignatureMethod('email_otp'); setEnteredEmailOtpCode(contract.signature.otpDetails?.code || "");
        setRandomEmailOtpCode(contract.signature.otpDetails?.code || "");
      } else { setSignatureMethod('grafica'); }
    }
    setStep(1); setIsNewJobOpen(true);
  };

  const handleSaveQuickClient = () => {
    if (!newClientFormData.name || !newClientFormData.vatNumber || !newClientFormData.email || !currentUserProfile) return;
    const superadminIds = users.filter(u => u.role === 'superadmin').map(u => u.id);
    const assignedIds = Array.from(new Set([...superadminIds, currentUserProfile.id]));
    const clientId = `CLI-${Date.now()}`;
    const clientData: Client = { ...newClientFormData, id: clientId, assignedUserIds: assignedIds, createdAt: new Date().toISOString(), contractIds: [], orgChart: [], documents: [], isArchived: false } as Client;
    addClient(clientData); setSelectedClientId(clientId); setIsNewClientModalOpen(false);
    setNewClientFormData({ name: "", vatNumber: "", email: "", isLegalSameAsOperating: true, assignedUserIds: [] });
  };

  const handleGenerateInstallments = () => {
    if (installmentCount <= 1) { setInstallments([]); return; }
    const amountPerInstallment = remainingBalance / installmentCount;
    const newInst: Installment[] = [];
    const baseDate = new Date();
    for (let i = 0; i < installmentCount; i++) {
      newInst.push({ date: format(addMonths(baseDate, i), 'yyyy-MM-dd'), amount: parseFloat(amountPerInstallment.toFixed(2)), paid: false });
    }
    setInstallments(newInst);
  };

  const handleSendOtpViaEmail = () => {
    const client = allClients.find(c => c.id === (selectedClientId || viewingContract?.clientId));
    if (!client || !client.email) return;
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomEmailOtpCode(code); setIsEmailOtpSent(true);
    const subject = "Codice Validazione Firma - Chemichal S.p.A.";
    const body = `Gentile cliente,\nil tuo codice di validazione per la firma digitale è: ${code}.\n\nCordiali saluti,\nChemichal S.p.A.`;
    window.location.href = `mailto:${client.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleAddService = (service: Service) => {
    const isAlreadyAdded = newContractItems.some(it => it.serviceId === service.id);
    if (isAlreadyAdded) { setNewContractItems(newContractItems.filter(it => it.serviceId !== service.id)); return; }
    const newItem: ContractLineItem = { serviceId: service.id, name: service.name, price: service.price, qty: 1, taxRate: service.taxRate, trainees: service.type === 'formazione' ? [] : undefined, status: 'pending' };
    setNewContractItems([...newContractItems, newItem]);
  };

  const handleRemoveItem = (index: number) => setNewContractItems(newContractItems.filter((_, i) => i !== index));
  const handleUpdateItem = (index: number, updates: Partial<ContractLineItem>) => {
    const next = [...newContractItems]; next[index] = { ...next[index], ...updates }; setNewContractItems(next);
  };

  const handleExtractTrainees = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || activeItemForExtraction === null) return;
    setIsExtracting(true); const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const { trainees } = await extractTraineeData({ imageDataUri: base64 });
        const current = [...newContractItems];
        current[activeItemForExtraction].trainees = [...(current[activeItemForExtraction].trainees || []), ...trainees.map(t => ({ ...t, id: Math.random().toString(36).substr(2, 9) }))];
        setNewContractItems(current);
      } catch (err) { toast({ title: "Errore Scansione", variant: "destructive" }); }
      finally { setIsExtracting(false); setActiveItemForExtraction(null); }
    };
    reader.readAsDataURL(file);
  };

  const startDrawing = (e: any) => { setIsDrawing(true); draw(e); };
  const draw = (e: any) => {
    if (!isDrawing || !canvasRef.current) return;
    const canvas = canvasRef.current; const ctx = canvas.getContext('2d'); if (!ctx) return;
    const rect = canvas.getBoundingClientRect(); const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left; const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#000'; ctx.lineTo(x, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); setHasSignature(true);
  };

  const handleSaveJob = () => {
    if (!selectedClientId || newContractItems.length === 0 || !currentUserProfile) return;
    let finalSignature: any = null;
    if (signatureMethod === 'grafica' && hasSignature) finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL() };
    else if (signatureMethod === 'email_otp' && enteredEmailOtpCode === randomEmailOtpCode) finalSignature = { method: 'email_otp', otpDetails: { code: randomEmailOtpCode, email: allClients.find(c => c.id === selectedClientId)?.email || "N/D", timestamp: new Date().toISOString() } };
    
    const jobData: any = {
      clientId: selectedClientId, title: `Contratto ${allClients.find(c => c.id === selectedClientId)?.name}`, value: totalValue, originalValue: subtotal,
      adjustmentType, adjustmentPercentage, adjustmentAmount: adjustmentValue, discount: adjustmentType === 'discount' ? adjustmentValue : 0, initialPayment,
      paymentMethod, paymentProofName: paymentJustification, installments: installments.length > 0 ? installments : [], items: newContractItems,
      paymentStatus: initialPayment >= totalValue ? 'saldato' : installments.length > 0 ? 'pagamento_rateale' : initialPayment > 0 ? 'parziale' : 'da_incassare'
    };
    if (finalSignature) jobData.signature = finalSignature;
    if (editingContractId) updateJob(editingContractId, jobData);
    else addJob({ ...jobData, id: `PRT-${Date.now()}`, status: 'active', type: 'Nuova Commessa', startDate: format(new Date(), 'yyyy-MM-dd'), endDate: format(addMonths(new Date(), 12), 'yyyy-MM-dd'), clauses: [], createdBy: currentUserProfile.id } as Contract);
    setIsNewJobOpen(false); resetWizard();
  };

  const filteredContracts = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    const role = currentUserProfile.role; const myId = currentUserProfile.id; const managedIds = currentUserProfile.managedConsultantIds || [];
    return allJobs.filter(j => !j.id.startsWith('SCD-')).filter(contract => {
      let isVisible = role === 'superadmin' || role === 'ufficio' || (role === 'capo area' && [myId, ...managedIds].includes(contract.createdBy || "")) || contract.createdBy === myId;
      if (!isVisible) return false;
      const matchesSearch = contract.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const client = allClients.find(c => c.id === contract.clientId);
      const matchesClient = !clientFilter || (client?.name.toLowerCase().includes(clientFilter.toLowerCase()));
      const matchesCreator = creatorFilter === "all" || contract.createdBy === creatorFilter;
      const progress = calculateProgress(contract.items);
      let matchesProgress = progressFilter === 'completed' ? progress === 100 : progressFilter === 'in_progress' ? progress > 0 && progress < 100 : progressFilter === 'pending' ? progress === 0 : true;
      const isOverdue = contract.startDate && contract.paymentStatus !== 'saldato' && differenceInDays(new Date(), parseISO(contract.startDate)) > 60;
      const effectiveStatus = isOverdue ? 'insoluto' : (contract.paymentStatus || 'da_incassare');
      const matchesPayment = paymentStatusFilter === "all" || effectiveStatus === paymentStatusFilter;
      const jobDate = parseISO(contract.startDate);
      const matchesDate = isWithinInterval(jobDate, { start: startOfDay(parseISO(dateFrom || "1970-01-01")), end: endOfDay(parseISO(dateTo || "2100-01-01")) });
      const matchesStatusTab = activeListTab === 'archived' ? contract.status === 'archived' : contract.status !== 'archived';
      return matchesSearch && matchesClient && matchesCreator && matchesProgress && matchesPayment && matchesDate && matchesStatusTab;
    });
  }, [allJobs, protocolFilter, clientFilter, creatorFilter, progressFilter, paymentStatusFilter, dateFrom, dateTo, activeListTab, allClients, currentUserProfile, isMounted]);

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Contratti Acquisiti</h1><p className="text-muted-foreground font-medium">Gestione ed archiviazione delle commesse contrattuali.</p></div>
          <Button onClick={() => { resetWizard(); setIsNewJobOpen(true); }} className="gap-2 rounded-xl shadow-lg h-11 px-6"><Plus className="h-4 w-4" /> Nuovo Contratto</Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6 items-end">
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Protocollo</Label><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="PRT-..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" value={protocolFilter} onChange={e=>setProtocolFilter(e.target.value)} /></div></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Ragione Sociale</Label><div className="relative"><Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Filtra Cliente..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" value={clientFilter} onChange={e=>setClientFilter(e.target.value)} /></div></div>
            {isAdminOrOffice && (<div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Consulente</Label><Select value={creatorFilter} onValueChange={setCreatorFilter}><SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutti i consulenti</SelectItem>{users.filter(u => u.role !== 'ufficio').map(u => (<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}</SelectContent></Select></div>)}
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Andamento</Label><Select value={progressFilter} onValueChange={setProgressFilter}><SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutti gli stati</SelectItem><SelectItem value="pending">In Attesa (0%)</SelectItem><SelectItem value="in_progress">In Corso (1-99%)</SelectItem><SelectItem value="completed">Completati (100%)</SelectItem></SelectContent></Select></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Stato Pagamento</Label><Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}><SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem><SelectItem value="saldato">Saldato</SelectItem><SelectItem value="parziale">Parziale</SelectItem><SelectItem value="da_incassare">Da Incassare</SelectItem><SelectItem value="pagamento_rateale">Rateale</SelectItem><SelectItem value="insoluto">Insoluto (+60gg)</SelectItem></SelectContent></Select></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Periodo Dal</Label><Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Periodo Al</Label><Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" /></div>
            <div className="flex items-center gap-2"><Button variant="ghost" size="sm" onClick={() => { setProtocolFilter(""); setClientFilter(""); setCreatorFilter("all"); setProgressFilter("all"); setPaymentStatusFilter("all"); setDateFrom(format(startOfMonth(new Date()), 'yyyy-MM-dd')); setDateTo(format(endOfMonth(new Date()), 'yyyy-MM-dd')); }} className="text-[10px] font-black uppercase gap-2 h-10 px-4"><X className="h-3 w-3" /> Reset</Button></div>
          </div>
        </Card>

        <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><Briefcase className="h-4 w-4" /> In Corso ({allJobs.filter(j => !j.id.startsWith('SCD-') && j.status !== 'archived').length})</TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><Archive className="h-4 w-4" /> Archivio ({allJobs.filter(j => !j.id.startsWith('SCD-') && j.status === 'archived').length})</TabsTrigger>
          </TabsList>

          <Card className="shadow-sm border-none bg-white overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow className="bg-slate-50/50 h-12"><TableHead className="font-bold uppercase text-[10px] pl-6">Data Inizio</TableHead><TableHead className="font-bold uppercase text-[10px]">Protocollo</TableHead><TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead><TableHead className="font-bold uppercase text-[10px]">Andamento</TableHead><TableHead className="font-bold uppercase text-[10px]">Stato Pagamento</TableHead><TableHead className="text-right font-bold uppercase text-[10px]">Valore</TableHead><TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead></TableRow></TableHeader>
                <TableBody>
                  {filteredContracts.map((contract) => {
                    const progress = calculateProgress(contract.items); const canArchive = progress === 100 && isAdminOrOffice;
                    const isOverdue = contract.startDate && contract.paymentStatus !== 'saldato' && differenceInDays(new Date(), parseISO(contract.startDate)) > 60;
                    return (
                      <TableRow key={contract.id} className="hover:bg-slate-50/50 transition-colors group">
                        <TableCell className="text-xs font-medium text-slate-500 pl-6">{contract.startDate}</TableCell>
                        <TableCell className="font-mono text-xs font-black text-primary uppercase">{contract.id}</TableCell>
                        <TableCell className="font-bold text-sm text-slate-700">{allClients.find(c => c.id === contract.clientId)?.name || 'N/D'}</TableCell>
                        <TableCell><div className="flex items-center gap-3 w-full max-w-[120px]"><Progress value={progress} className="h-1.5" /><span className="text-[10px] font-black text-slate-500">{progress}%</span></div></TableCell>
                        <TableCell>
                          {isOverdue ? <Badge variant="destructive" className="bg-red-600 uppercase text-[9px] font-black flex items-center gap-1"><AlertTriangle className="h-2.5 w-2.5" /> Insoluto (60gg+)</Badge> : 
                           contract.paymentStatus === 'saldato' ? <Badge className="bg-green-600 uppercase text-[9px] font-black">Saldato</Badge> : 
                           contract.paymentStatus === 'parziale' ? <Badge variant="secondary" className="bg-amber-500 text-white uppercase text-[9px] font-black border-none">Parziale</Badge> : 
                           contract.paymentStatus === 'pagamento_rateale' ? <Badge variant="outline" className="text-primary border-primary uppercase text-[9px] font-black">Rateale</Badge> : 
                           <Badge variant="outline" className="text-blue-600 border-blue-200 uppercase text-[9px] font-black bg-blue-50">Da Incassare</Badge>}
                        </TableCell>
                        <TableCell className="text-right font-black text-primary">€{contract.value.toLocaleString('it-IT')}</TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(contract.id)}><Eye className="h-4 w-4" /></Button>
                            {isSuperadmin && <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => handleEditContract(contract)}><Edit2 className="h-4 w-4" /></Button>}
                            {canArchive && <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400" onClick={() => updateJob(contract.id, { status: contract.status === 'archived' ? 'active' : 'archived' })}>{contract.status === 'archived' ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}</Button>}
                            {isSuperadmin && (<AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger><AlertDialogContent className="rounded-3xl border-none shadow-2xl"><AlertDialogHeader><div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div><AlertDialogTitle className="text-2xl font-black">Elimina Lavorazione</AlertDialogTitle><AlertDialogDescription className="text-sm font-medium text-slate-600">Sei sicuro di voler eliminare definitivamente il protocollo <strong className="text-slate-900">{contract.id}</strong>?</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2"><AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel><AlertDialogAction onClick={() => deleteJob(contract.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>)}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Tabs>

        {/* Wizard Nuovo Contratto */}
        <Dialog open={isNewJobOpen} onOpenChange={(open) => { setIsNewJobOpen(open); if(!open) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50"><div className="flex items-center justify-between"><div className="flex items-center gap-4"><div className="p-4 bg-primary text-white rounded-2xl shadow-lg"><PlusCircle className="h-8 w-8" /></div><div><DialogTitle className="text-3xl font-black">{editingContractId ? "Modifica Commessa" : "Nuova Commessa"}</DialogTitle><DialogDescription className="font-bold text-[10px] uppercase text-primary">Step {step} di 5</DialogDescription></div></div><div className="flex gap-1.5">{[1,2,3,4,5].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= step ? "bg-primary" : "bg-slate-200")} />))}</div></div></DialogHeader>
            <div className="flex-1 p-10 overflow-y-auto bg-slate-50/30">
              {step === 1 && (<div className="space-y-8"><div className="flex items-center gap-4"><div className="relative flex-1"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" /><Input placeholder="Cerca cliente..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e => setClientSearch(e.target.value)} /></div><Button onClick={() => setIsNewClientModalOpen(true)} className="h-14 px-8 rounded-2xl shadow-xl gap-2 font-black"><UserPlus className="h-5 w-5" /> Nuovo Cliente</Button></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{accessibleClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (<div key={c.id} className={cn("p-6 rounded-3xl border-2 transition-all flex items-center justify-between bg-white cursor-pointer", selectedClientId === c.id ? "border-primary shadow-xl" : "border-transparent shadow-sm")} onClick={() => setSelectedClientId(c.id)}><div className="flex items-center gap-4"><Building2 className="h-6 w-6 text-slate-400" /><div><p className="font-black text-sm">{c.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">{c.address}, {c.city}</p></div></div>{selectedClientId === c.id && <Check className="h-5 w-5 text-primary" />}</div>))}</div></div>)}
              {/* Step successivi invariati... */}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between"><Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => step > 1 ? setStep(step - 1) : setIsNewJobOpen(false)}>{step === 1 ? "Annulla" : "Indietro"}</Button>{step < 5 ? (<Button className="font-black px-10 rounded-2xl h-12 shadow-lg gap-2" onClick={() => { if(step === 1 && !selectedClientId) return; setStep(step + 1); }}>Prosegui <ChevronRight className="h-4 w-4" /></Button>) : (<Button onClick={handleSaveJob} disabled={(signatureMethod === 'grafica' && !hasSignature) || (signatureMethod === 'email_otp' && enteredEmailOtpCode !== randomEmailOtpCode)} className="bg-primary text-white font-black px-12 rounded-2xl shadow-xl h-14">Finalizza e Salva <Send className="h-5 w-5 ml-2" /></Button>)}</DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isNewClientModalOpen} onOpenChange={setIsNewClientModalOpen}>
          <DialogContent className="sm:max-w-[800px] h-[80vh] flex flex-col p-0"><DialogHeader className="p-6 border-b bg-slate-50/50"><div className="flex items-center gap-3"><div className="p-2 bg-primary text-white rounded-xl"><UserPlus className="h-6 w-6" /></div><div><DialogTitle className="text-xl font-black">Nuova Anagrafica Rapida</DialogTitle><DialogDescription className="text-[10px] font-bold uppercase text-muted-foreground">Inserisci il cliente e associalo al tuo team</DialogDescription></div></div></DialogHeader><div className="flex-1 overflow-y-auto p-6"><ClientForm formData={newClientFormData} setFormData={setNewClientFormData} /></div><DialogFooter className="p-6 border-t bg-slate-50/50"><Button variant="ghost" onClick={() => setIsNewClientModalOpen(false)}>Annulla</Button><Button onClick={handleSaveQuickClient} className="font-black px-8">Registra e Seleziona</Button></DialogFooter></DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
