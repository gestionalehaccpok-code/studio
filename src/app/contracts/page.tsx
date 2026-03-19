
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
  Download,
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
  PlusCircle,
  ChevronLeft,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Users,
  LayoutGrid,
  History,
  Calculator,
  Banknote,
  Calendar,
  Zap,
  Phone,
  MessageSquare,
  Euro,
  ListTodo,
  RefreshCw,
  Archive,
  ArchiveRestore,
  Edit2,
  UserPlus,
  AlertTriangle,
  Wand2,
  Copy,
  CreditCard,
  Wallet,
  Tag,
  Settings2,
  Package,
  MapPin,
  ArrowDownToLine,
  Gift
} from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, addMonths, addDays, differenceInDays, startOfMonth, endOfMonth, isWithinInterval, startOfDay, endOfDay, isValid, addBusinessDays } from "date-fns";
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
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { suggestContractClauses } from "@/ai/flows/ai-contract-clause-suggester";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob, deleteJob } = useJobs();
  const { clients: allClients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, categories } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  
  // Filters State
  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("all");
  const [progressFilter, setProgressFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  
  const [activeListTab, setActiveListTab] = useState<"active" | "archived">("active");
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [viewingPaymentsId, setViewingPaymentsId] = useState<string | null>(null);
  const [viewingTab, setViewingTab] = useState("overview");

  // Accounting States
  const [isRegisterPaymentOpen, setIsRegisterPaymentOpen] = useState(false);
  const [newPayment, setNewPayment] = useState({ amount: 0, method: "bonifico", date: format(new Date(), 'yyyy-MM-dd') });
  const [isInstallmentPlanOpen, setIsInstallmentPlanOpen] = useState(false);
  const [planConfig, setPlanConfig] = useState({ startDate: format(new Date(), 'yyyy-MM-dd'), count: 2 });
  const [confirmPaymentDate, setConfirmPaymentDate] = useState({ open: false, instIdx: -1, date: format(new Date(), 'yyyy-MM-dd') });

  // Assignment Modal States
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [assigningContractId, setAssigningContractId] = useState<string | null>(null);
  const [assignDeadline, setAssignDeadline] = useState("");
  const [assignUsers, setAssignUsers] = useState<string[]>([]);
  const [assignChecklist, setAssignChecklist] = useState<OperationalChecklistItem[]>([]);
  const [newChecklistItemLabel, setNewChecklistItemLabel] = useState("");
  
  const [localContractItems, setLocalContractItems] = useState<ContractLineItem[]>([]);
  const [newSubChecklistLabel, setNewSubChecklistLabel] = useState<Record<number, string>>({});

  // Suspension Modal States
  const [isSuspensionModalOpen, setIsSuspensionModalOpen] = useState(false);
  const [suspendingItemIdx, setSuspendingItemIdx] = useState<number | null>(null);
  const [suspensionReason, setSuspensionReason] = useState("");

  // New Contract Wizard State
  const [wizardStep, setWizardStep] = useState(1);
  const [newContractData, setNewContractData] = useState<Partial<Contract>>({
    clientId: "",
    title: "",
    type: "consulenza",
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: format(addMonths(new Date(), 12), 'yyyy-MM-dd'),
    items: [],
    clauses: [],
    value: 0,
    initialPayment: 0,
    officeNotes: "",
  });
  const [isSuggestingClauses, setIsSuggestingClauses] = useState(false);
  const [isScanningTrainees, setIsScanningTrainees] = useState(false);
  const [clientSearch, setClientSearch] = useState("");
  const [serviceSearch, setServiceSearch] = useState("");
  const [selectedWizardCategory, setSelectedWizardCategory] = useState<string>("all");
  const [selectedWizardSubcategory, setSelectedWizardSubcategory] = useState<string>("all");

  const traineeFileInputRef = useRef<HTMLInputElement>(null);

  // Trainee Form State
  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({
    name: "",
    jobRole: "",
    birthPlace: "",
    birthDate: "",
    email: "",
    phone: "",
    isFree: false
  });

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
  const canDeleteOrArchive = useMemo(() => currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'consulente', [currentUserProfile]);

  const viewingContract = useMemo(() => 
    allJobs.find(j => j.id === viewingContractId) || null, 
    [allJobs, viewingContractId]
  );

  const viewingPayments = useMemo(() => 
    allJobs.find(j => j.id === viewingPaymentsId) || null, 
    [allJobs, viewingPaymentsId]
  );

  const calculateResidual = (contract: Contract) => {
    const total = contract.value || 0;
    const initial = contract.initialPayment || 0;
    const extraPayments = (contract.payments || []).reduce((acc, p) => acc + p.amount, 0);
    const paidInstallments = (contract.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    return Math.max(0, total - (initial + extraPayments + paidInstallments));
  };

  const calculateContractValue = (items: ContractLineItem[]) => {
    return items.reduce((acc, item) => {
      // Logic: if it's formation and has trainees, only bill non-free ones
      const billableQty = item.trainees && item.trainees.length > 0 
        ? item.trainees.filter(t => !t.isFree).length 
        : item.qty;
      return acc + (item.price * billableQty);
    }, 0);
  };

  const residualAmount = useMemo(() => {
    if (!viewingPayments) return 0;
    return calculateResidual(viewingPayments);
  }, [viewingPayments]);

  // Wizard Handlers
  const handleNextStep = () => {
    if (wizardStep === 1 && !newContractData.clientId) {
      toast({ title: "Attenzione", description: "Seleziona un cliente per proseguire.", variant: "destructive" });
      return;
    }
    if (wizardStep === 2 && (!newContractData.items || newContractData.items.length === 0)) {
      toast({ title: "Attenzione", description: "Aggiungi almeno un servizio al contratto.", variant: "destructive" });
      return;
    }
    setWizardStep(prev => prev + 1);
  };

  const handleBackStep = () => setWizardStep(prev => prev - 1);

  const handleAddServiceToContract = (service: Service) => {
    const isAlreadyAdded = newContractData.items?.some(i => i.serviceId === service.id);
    if (isAlreadyAdded) {
      toast({ title: "Servizio già presente", description: "Puoi configurare la quantità nello step successivo." });
      return;
    }

    const newItem: ContractLineItem = {
      serviceId: service.id,
      name: service.name,
      qty: 1,
      price: service.price,
      taxRate: service.taxRate,
      status: 'pending',
      trainees: []
    };
    const currentItems = newContractData.items || [];
    const newItems = [...currentItems, newItem];
    const newValue = calculateContractValue(newItems);
    
    setNewContractData({ 
      ...newContractData, 
      items: newItems,
      value: newValue
    });
    toast({ title: "Servizio Selezionato", description: `${service.name} aggiunto alla selezione.` });
  };

  const handleRemoveServiceFromContract = (idx: number) => {
    const nextItems = [...(newContractData.items || [])];
    nextItems.splice(idx, 1);
    const newValue = calculateContractValue(nextItems);
    
    setNewContractData({ 
      ...newContractData, 
      items: nextItems,
      value: newValue
    });
  };

  const handleUpdateItemQty = (idx: number, newQty: number) => {
    const nextItems = [...(newContractData.items || [])];
    if (newQty < 1) return;
    nextItems[idx] = { ...nextItems[idx], qty: newQty };
    const newValue = calculateContractValue(nextItems);
    setNewContractData({ ...newContractData, items: nextItems, value: newValue });
  };

  const handleUpdateItemPrice = (idx: number, newPrice: number) => {
    const nextItems = [...(newContractData.items || [])];
    nextItems[idx] = { ...nextItems[idx], price: newPrice };
    const newValue = calculateContractValue(nextItems);
    setNewContractData({ ...newContractData, items: nextItems, value: newValue });
  };

  // Trainee Handlers
  const handleAddTrainee = (itemIdx: number) => {
    if (!traineeForm.name) {
      toast({ title: "Attenzione", description: "Inserisci almeno il nome del corsista.", variant: "destructive" });
      return;
    }

    const nextItems = [...(newContractData.items || [])];
    const item = nextItems[itemIdx];
    const newTrainee = { ...traineeForm, id: `TRN-${Date.now()}` };
    
    const updatedTrainees = [...(item.trainees || []), newTrainee];
    const nextQty = updatedTrainees.length;
    
    nextItems[itemIdx] = { 
      ...item, 
      trainees: updatedTrainees,
      qty: nextQty
    };

    const newValue = calculateContractValue(nextItems);
    setNewContractData({ ...newContractData, items: nextItems, value: newValue });
    setTraineeForm({ name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false });
    toast({ title: "Corsista Aggiunto", description: `Quantità aggiornata a ${nextQty}.` });
  };

  const handleToggleTraineeFree = (itemIdx: number, traineeId: string) => {
    const nextItems = [...(newContractData.items || [])];
    const item = nextItems[itemIdx];
    const updatedTrainees = (item.trainees || []).map(t => 
      t.id === traineeId ? { ...t, isFree: !t.isFree } : t
    );
    
    nextItems[itemIdx] = { ...item, trainees: updatedTrainees };
    const newValue = calculateContractValue(nextItems);
    setNewContractData({ ...newContractData, items: nextItems, value: newValue });
  };

  const handleRemoveTrainee = (itemIdx: number, traineeId: string) => {
    const nextItems = [...(newContractData.items || [])];
    const item = nextItems[itemIdx];
    const updatedTrainees = (item.trainees || []).filter(t => t.id !== traineeId);
    const nextQty = Math.max(1, updatedTrainees.length);
    
    nextItems[itemIdx] = { 
      ...item, 
      trainees: updatedTrainees,
      qty: nextQty
    };

    const newValue = calculateContractValue(nextItems);
    setNewContractData({ ...newContractData, items: nextItems, value: newValue });
    toast({ title: "Corsista Rimosso", description: `Quantità aggiornata a ${nextQty}.` });
  };

  const handleImportTraineesFromOtherItems = (targetIdx: number, sourceIdx: string) => {
    const sourceIdxInt = parseInt(sourceIdx);
    if (isNaN(sourceIdxInt) || sourceIdxInt === targetIdx) return;

    const nextItems = [...(newContractData.items || [])];
    const sourceTrainees = nextItems[sourceIdxInt].trainees || [];
    
    if (sourceTrainees.length === 0) {
      toast({ title: "Attenzione", description: "Il servizio selezionato non ha corsisti da importare.", variant: "destructive" });
      return;
    }

    const importedTrainees = sourceTrainees.map(t => ({
      ...t,
      id: `TRN-IMP-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`
    }));

    nextItems[targetIdx] = {
      ...nextItems[targetIdx],
      trainees: [...(nextItems[targetIdx].trainees || []), ...importedTrainees],
      qty: (nextItems[targetIdx].trainees?.length || 0) + importedTrainees.length
    };

    const newValue = calculateContractValue(nextItems);
    setNewContractData({ ...newContractData, items: nextItems, value: newValue });
    toast({ title: "Importazione Completata", description: `Aggiunti ${importedTrainees.length} corsisti.` });
  };

  const handleAiTraineeScan = async (e: React.ChangeEvent<HTMLInputElement>, itemIdx: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanningTrainees(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const result = await extractTraineeData({ imageDataUri: base64 });
        
        if (result.trainees && result.trainees.length > 0) {
          const nextItems = [...(newContractData.items || [])];
          const currentTrainees = nextItems[itemIdx].trainees || [];
          
          const newTrainees = result.trainees.map(t => ({
            ...t,
            id: `TRN-AI-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
            isFree: false
          }));

          nextItems[itemIdx] = {
            ...nextItems[itemIdx],
            trainees: [...currentTrainees, ...newTrainees],
            qty: currentTrainees.length + newTrainees.length
          };

          const newValue = calculateContractValue(nextItems);
          setNewContractData({ ...newContractData, items: nextItems, value: newValue });
          toast({ title: "Scansione Completata", description: `Estratti ${newTrainees.length} corsisti dai documenti.` });
        } else {
          toast({ title: "Nessun dato trovato", description: "L'AI non ha rilevato corsisti leggibili nel documento.", variant: "destructive" });
        }
      } catch (err) {
        toast({ title: "Errore Scansione", description: "Impossibile analizzare il file. Riprova con una foto più nitida.", variant: "destructive" });
      } finally {
        setIsScanningTrainees(false);
        if (traineeFileInputRef.current) traineeFileInputRef.current.value = "";
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAiSuggestClauses = async () => {
    setIsSuggestingClauses(true);
    try {
      const context = `Contratto per il cliente ${allClients.find(c=>c.id===newContractData.clientId)?.name}. Servizi inclusi: ${newContractData.items?.map(i=>i.name).join(', ')}. Valore totale: €${newContractData.value}.`;
      const result = await suggestContractClauses({ contractType: newContractData.type || "Servizi Tecnici", context });
      setNewContractData({ ...newContractData, clauses: result.suggestedClauses });
      toast({ title: "Clausole Suggerite", description: "L'AI ha generato delle clausole standard basate sui servizi selezionati." });
    } catch (e) {
      toast({ title: "Errore AI", description: "Impossibile generare le clausole al momento.", variant: "destructive" });
    } finally {
      setIsSuggestingClauses(false);
    }
  };

  const handleSaveNewContract = () => {
    if (!currentUserProfile) return;
    const finalContract: Contract = {
      ...newContractData,
      id: `PRT-${format(new Date(), 'yyyy')}-${(allJobs.length + 1).toString().padStart(4, '0')}`,
      status: 'active',
      createdBy: currentUserProfile.id,
      paymentStatus: newContractData.initialPayment && newContractData.initialPayment >= (newContractData.value || 0) ? 'saldato' : 'da_incassare',
      startDate: newContractData.startDate || format(new Date(), 'yyyy-MM-dd'),
      endDate: newContractData.endDate || format(addMonths(new Date(), 12), 'yyyy-MM-dd'),
    } as Contract;

    addJob(JSON.parse(JSON.stringify(finalContract)));
    setIsNewJobOpen(false);
    resetWizard();
    toast({ title: "Contratto Acquisito", description: `Protocollo ${finalContract.id} generato con successo.` });
  };

  const resetWizard = () => {
    setWizardStep(1);
    setClientSearch("");
    setServiceSearch("");
    setSelectedWizardCategory("all");
    setSelectedWizardSubcategory("all");
    setNewContractData({
      clientId: "", title: "", type: "consulenza", startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: format(addMonths(new Date(), 12), 'yyyy-MM-dd'), items: [], clauses: [], value: 0,
      initialPayment: 0, officeNotes: "",
    });
  };

  const filteredWizardServices = useMemo(() => {
    return catalogServices.filter(s => {
      const matchesSearch = s.name.toLowerCase().includes(serviceSearch.toLowerCase());
      const matchesCat = selectedWizardCategory === "all" || s.category === selectedWizardCategory;
      const matchesSub = selectedWizardSubcategory === "all" || s.subcategory === selectedWizardSubcategory;
      return matchesSearch && matchesCat && matchesSub;
    });
  }, [catalogServices, serviceSearch, selectedWizardCategory, selectedWizardSubcategory]);

  const activeWizardCategoryObj = useMemo(() => {
    return categories.find(c => c.name === selectedWizardCategory);
  }, [categories, selectedWizardCategory]);

  const handleAddPayment = () => {
    if (!isAdminOrOffice || !viewingPaymentsId || newPayment.amount <= 0) return;
    const payment: PaymentEntry = {
      id: `PAY-${Date.now()}`,
      amount: newPayment.amount,
      method: newPayment.method,
      date: format(parseISO(newPayment.date), 'dd/MM/yyyy'),
    };
    const currentPayments = viewingPayments?.payments || [];
    updateJob(viewingPaymentsId, { payments: [...currentPayments, payment] });
    setIsRegisterPaymentOpen(false);
    setNewPayment({ amount: 0, method: "bonifico", date: format(new Date(), 'yyyy-MM-dd') });
    toast({ title: "Incasso Registrato" });
  };

  const handleRemovePayment = (payId: string) => {
    if (!isAdminOrOffice || !viewingPaymentsId || !viewingPayments) return;
    const updated = (viewingPayments.payments || []).filter(p => p.id !== payId);
    updateJob(viewingPaymentsId, { payments: updated });
    toast({ title: "Registrazione Eliminata" });
  };

  const handleGeneratePlan = () => {
    if (!isAdminOrOffice || !viewingPaymentsId || !viewingPayments || planConfig.count <= 0) return;
    const amountPerInst = parseFloat((residualAmount / planConfig.count).toFixed(2));
    const insts: Installment[] = [];
    let currentStartDate = parseISO(planConfig.startDate);

    for (let i = 0; i < planConfig.count; i++) {
      insts.push({
        date: format(currentStartDate, 'dd/MM/yyyy'),
        amount: i === planConfig.count - 1 ? residualAmount - (amountPerInst * (planConfig.count - 1)) : amountPerInst,
        paid: false
      });
      currentStartDate = addMonths(currentStartDate, 1);
    }

    updateJob(viewingPaymentsId, { installments: insts, paymentStatus: 'pagamento_rateale' });
    setIsInstallmentPlanOpen(false);
    toast({ title: "Piano Rateale Generato", description: `Create ${planConfig.count} rate mensili.` });
  };

  const handleRemovePlan = () => {
    if (!isAdminOrOffice || !viewingPaymentsId) return;
    updateJob(viewingPaymentsId, { installments: [], paymentStatus: 'da_incassare' });
    toast({ title: "Piano Rateale Rimosso" });
  };

  const handleConfirmInstallmentPaid = () => {
    if (!isAdminOrOffice || !viewingPaymentsId || !viewingPayments || confirmPaymentDate.instIdx === -1) return;
    const insts = [...(viewingPayments.installments || [])];
    insts[confirmPaymentDate.instIdx] = {
      ...insts[confirmPaymentDate.instIdx],
      paid: true,
      paidDate: format(parseISO(confirmPaymentDate.date), 'dd/MM/yyyy')
    };
    
    const isAllPaid = insts.every(i => i.paid);
    updateJob(viewingPaymentsId, { 
      installments: insts, 
      paymentStatus: isAllPaid && residualAmount - insts[confirmPaymentDate.instIdx].amount <= 0.01 ? 'saldato' : 'parziale' 
    });
    
    setConfirmPaymentDate({ open: false, instIdx: -1, date: format(new Date(), 'yyyy-MM-dd') });
    toast({ title: "Rata Saldata" });
  };

  const openAssignmentModal = (contract: Contract) => {
    setAssigningContractId(contract.id);
    let calculatedDeadline = "";
    if (contract.startDate) {
      try {
        const stipulaDate = parseISO(contract.startDate);
        if (isValid(stipulaDate)) {
          calculatedDeadline = format(addBusinessDays(stipulaDate, 15), 'yyyy-MM-dd');
        } else {
          calculatedDeadline = format(addBusinessDays(new Date(), 15), 'yyyy-MM-dd');
        }
      } catch (e) {
        calculatedDeadline = format(addBusinessDays(new Date(), 15), 'yyyy-MM-dd');
      }
    } else {
      calculatedDeadline = format(addBusinessDays(new Date(), 15), 'yyyy-MM-dd');
    }
    setAssignDeadline(contract.endDate || calculatedDeadline);
    setAssignUsers(contract.globalAssignedToIds || []);
    setAssignChecklist(contract.globalChecklist || []);
    setLocalContractItems(contract.items || []);
    setNewChecklistItemLabel("");
    setNewSubChecklistLabel({});
    setIsAssignmentModalOpen(true);
  };

  const handleAddChecklistItem = () => {
    if (!newChecklistItemLabel.trim()) return;
    const newItem: OperationalChecklistItem = {
      id: `CHK-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      label: newChecklistItemLabel.trim(),
      completed: false
    };
    setAssignChecklist([...assignChecklist, newItem]);
    setNewChecklistItemLabel("");
  };

  const handleToggleChecklistItem = (id: string) => {
    setAssignChecklist(assignChecklist.map(item => item.id === id ? { ...item, completed: !item.completed } : item));
  };

  const handleAddItemChecklist = (idx: number) => {
    const label = newSubChecklistLabel[idx];
    if (!label?.trim()) return;
    const next = [...localContractItems];
    const newItem: OperationalChecklistItem = {
      id: `SUBCHK-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      label: label.trim(),
      completed: false
    };
    next[idx] = { 
      ...next[idx], 
      operationalChecklist: [...(next[idx].operationalChecklist || []), newItem] 
    };
    setLocalContractItems(next);
    setNewSubChecklistLabel({ ...newSubChecklistLabel, [idx]: "" });
  };

  const handleConfirmSuspension = () => {
    if (suspendingItemIdx === null || !suspensionReason.trim() || !currentUserProfile) return;
    const nextItems = [...localContractItems];
    nextItems[suspendingItemIdx] = {
      ...nextItems[suspendingItemIdx],
      status: 'suspended',
      suspensionInfo: {
        reason: suspensionReason.trim(),
        date: format(new Date(), 'dd/MM/yyyy HH:mm'),
        authorId: currentUserProfile.id
      }
    };
    setLocalContractItems(nextItems);
    setIsSuspensionModalOpen(false);
    setSuspendingItemIdx(null);
    setSuspensionReason("");
    toast({ title: "Sospensione registrata localmente" });
  };

  const handleSaveAssignment = () => {
    if (!assigningContractId) return;
    const contract = allJobs.find(j => j.id === assigningContractId);
    if (!contract) return;
    const updates = {
      globalAssignedToIds: assignUsers,
      endDate: assignDeadline,
      globalChecklist: assignChecklist,
      items: localContractItems,
      globalStatus: 'pending'
    };
    localContractItems.forEach((item, idx) => {
      const originalItem = contract.items?.[idx];
      if (item.status === 'suspended' && originalItem?.status !== 'suspended' && contract.createdBy) {
        addNotification({
          userId: contract.createdBy,
          title: `Servizio Sospeso - ${contract.id}`,
          message: `Il servizio "${item.name}" è stato sospeso. Motivo: ${item.suspensionInfo?.reason}`,
          type: 'suspension'
        });
      }
    });
    updateJob(assigningContractId, JSON.parse(JSON.stringify(updates)));
    setIsAssignmentModalOpen(false);
    toast({ title: "Pianificazione Salvata" });
  };

  const handleArchiveContract = (contractId: string) => {
    updateJob(contractId, { status: 'archived' });
    toast({ title: "Contratto Archiviato" });
  };

  const handleRestoreContract = (contractId: string) => {
    updateJob(contractId, { status: 'active' });
    toast({ title: "Contratto Ripristinato" });
  };

  const handleDeleteContract = (contractId: string) => {
    deleteJob(contractId);
    toast({ title: "Contratto Eliminato", variant: "destructive" });
  };

  const handleFileView = (url?: string) => {
    if (!url) return;
    try {
      if (url.startsWith('data:')) {
        const base64 = url.split(',')[1];
        const type = url.split(',')[0].split(':')[1].split(';')[0];
        const byteCharacters = atob(base64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], {type: type});
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, '_blank');
      } else {
        window.open(url, '_blank');
      }
    } catch (e) {
      window.open(url, '_blank');
    }
  };

  const filteredContracts = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    const role = currentUserProfile.role; const myId = currentUserProfile.id; const managedIds = currentUserProfile.managedConsultantIds || [];
    const now = new Date();

    return allJobs.filter(j => !j.id.startsWith('SCD-')).filter(contract => {
      let isVisible = role === 'superadmin' || role === 'ufficio' || (role === 'capo area' && [myId, ...managedIds].includes(contract.createdBy || "")) || contract.createdBy === myId;
      if (!isVisible) return false;
      
      const matchesSearch = contract.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const client = allClients.find(c => c.id === contract.clientId);
      const matchesClient = !clientFilter || (client?.name.toLowerCase().includes(clientFilter.toLowerCase()));
      const matchesCreator = creatorFilter === "all" || contract.createdBy === creatorFilter;
      
      const calculateProgress = (items?: any[]) => {
        if (!items || items.length === 0) return 0;
        const completed = items.filter(i => i.status === 'completed').length;
        return Math.round((completed / items.length) * 100);
      };
      
      const progress = calculateProgress(contract.items);
      let matchesProgress = true;
      if (progressFilter === 'completed') matchesProgress = progress === 100;
      else if (progressFilter === 'in_progress') matchesProgress = progress > 0 && progress < 100;
      else if (progressFilter === 'pending') matchesProgress = progress === 0;
      
      const residual = calculateResidual(contract);
      const isOverdue = contract.startDate && residual > 0.01 && differenceInDays(now, parseISO(contract.startDate)) > 60;
      
      const effectiveStatus = isOverdue ? 'insoluto' : (contract.paymentStatus || 'da_incassare');
      const matchesPayment = paymentStatusFilter === "all" || effectiveStatus === paymentStatusFilter;
      
      const jobDate = parseISO(contract.startDate);
      const matchesDate = isWithinInterval(jobDate, { 
        start: startOfDay(parseISO(dateFrom || "1970-01-01")), 
        end: endOfDay(parseISO(dateTo || "2100-01-01")) 
      });
      
      const matchesStatusTab = activeListTab === 'archived' ? contract.status === 'archived' : contract.status !== 'archived';
      
      return matchesSearch && matchesClient && matchesCreator && matchesProgress && matchesPayment && matchesDate && matchesStatusTab;
    });
  }, [allJobs, protocolFilter, clientFilter, creatorFilter, progressFilter, paymentStatusFilter, dateFrom, dateTo, activeListTab, allClients, currentUserProfile, isMounted]);

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Contratti Acquisiti</h1>
            <p className="text-muted-foreground font-medium">Gestione ed archiviazione delle commesse contrattuali.</p>
          </div>
          <Button onClick={() => setIsNewJobOpen(true)} className="gap-2 rounded-xl shadow-lg h-11 px-6">
            <Plus className="h-4 w-4" /> Nuovo Contratto
          </Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6 items-end">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Protocollo</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="PRT-..." 
                  className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" 
                  value={protocolFilter} 
                  onChange={e=>setProtocolFilter(e.target.value)} 
                />
              </div>
            </div>
            
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Ragione Sociale</Label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Filtra Cliente..." 
                  className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" 
                  value={clientFilter} 
                  onChange={e=>setClientFilter(e.target.value)} 
                />
              </div>
            </div>
            
            {isAdminOrOffice && (
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Consulente</Label>
                <Select value={creatorFilter} onValueChange={setCreatorFilter}>
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs">
                    <SelectValue placeholder="Tutti" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti i consulenti</SelectItem>
                    {users.filter(u => u.role !== 'ufficio').map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Andamento</Label>
              <Select value={progressFilter} onValueChange={setProgressFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs">
                  <SelectValue placeholder="Tutti" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti gli stati</SelectItem>
                  <SelectItem value="pending">In Attesa (0%)</SelectItem>
                  <SelectItem value="in_progress">In Corso (1-99%)</SelectItem>
                  <SelectItem value="completed">Completati (100%)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Stato Pagamento</Label>
              <Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs">
                  <SelectValue placeholder="Tutti" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti</SelectItem>
                  <SelectItem value="saldato">Saldato</SelectItem>
                  <SelectItem value="parziale">Parziale</SelectItem>
                  <SelectItem value="da_incassare">Da Incassare</SelectItem>
                  <SelectItem value="pagamento_rateale">Rateale</SelectItem>
                  <SelectItem value="insoluto">Insoluto (+60gg)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => { 
                setProtocolFilter(""); 
                setClientFilter(""); 
                setCreatorFilter("all"); 
                setProgressFilter("all"); 
                setPaymentStatusFilter("all"); 
              }} className="text-[10px] font-black uppercase gap-2 h-10 px-4">
                <X className="h-3 w-3" /> Reset
              </Button>
            </div>
          </div>
        </Card>

        <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Briefcase className="h-4 w-4" /> In Corso
            </TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Archive className="h-4 w-4" /> Archivio
            </TabsTrigger>
          </TabsList>

          <Card className="shadow-sm border-none bg-white overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-12">
                    <TableHead className="font-bold uppercase text-[10px] pl-6">Data Stipula</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Protocollo</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Andamento</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Stato Pagamento</TableHead>
                    <TableHead className="text-right font-black uppercase text-[10px]">Valore</TableHead>
                    <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredContracts.map((contract) => {
                    const calculateProgress = (items?: any[]) => {
                      if (!items || items.length === 0) return 0;
                      const completed = items.filter(i => i.status === 'completed').length;
                      return Math.round((completed / items.length) * 100);
                    };
                    const progress = calculateProgress(contract.items);
                    const residual = calculateResidual(contract);
                    const isOverdue = contract.startDate && residual > 0.01 && differenceInDays(new Date(), parseISO(contract.startDate)) > 60;
                    
                    return (
                      <TableRow key={contract.id} className="hover:bg-slate-50/50 transition-colors group">
                        <TableCell className="text-xs font-medium text-slate-500 pl-6">{contract.startDate}</TableCell>
                        <TableCell className="font-mono text-xs font-black text-primary uppercase">{contract.id}</TableCell>
                        <TableCell className="font-bold text-sm text-slate-700">{allClients.find(c => c.id === contract.clientId)?.name || 'N/D'}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3 w-full max-w-[120px]">
                            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-primary" style={{width: `${progress}%`}} />
                            </div>
                            <span className="text-[10px] font-black text-slate-500">{progress}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {isOverdue ? (
                            <Badge variant="destructive" className="bg-red-600 uppercase text-[9px] font-black flex items-center gap-1">
                              <AlertTriangle className="h-2.5 w-2.5" /> Insoluto
                            </Badge>
                          ) : contract.paymentStatus === 'saldato' ? (
                            <Badge className="bg-green-600 uppercase text-[9px] font-black">Saldato</Badge>
                          ) : (
                            <Badge variant="outline" className="text-blue-600 border-blue-200 uppercase text-[9px] font-black bg-blue-50">
                              {contract.paymentStatus === 'parziale' ? 'Parziale' : 'Da Incassare'}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-black text-primary">€{contract.value.toLocaleString('it-IT')}</TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => { setViewingTab("overview"); setViewingContractId(contract.id); }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            {!['consulente', 'capo area'].includes(currentUserProfile?.role || '') && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => { setViewingPaymentsId(contract.id); }}>
                                <Euro className="h-4 w-4" />
                              </Button>
                            )}
                            {isAdminOrOffice && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => openAssignmentModal(contract)}>
                                <UserCog className="h-4 w-4" />
                              </Button>
                            )}
                            {canDeleteOrArchive && activeListTab === 'active' && progress === 100 && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500" onClick={() => handleArchiveContract(contract.id)}>
                                <Archive className="h-4 w-4" />
                              </Button>
                            )}
                            {canDeleteOrArchive && activeListTab === 'archived' && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500" onClick={() => handleRestoreContract(contract.id)}>
                                <ArchiveRestore className="h-4 w-4" />
                              </Button>
                            )}
                            {canDeleteOrArchive && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Elimina Pratica</AlertDialogTitle>
                                    <AlertDialogDescription>Sei sicuro di voler eliminare definitivamente il protocollo {contract.id}? L'operazione non è reversibile.</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Annulla</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDeleteContract(contract.id)} className="bg-red-600">Elimina Definitivamente</AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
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

        {/* Modal Riepilogo Contabile */}
        <Dialog open={!!viewingPaymentsId} onOpenChange={(open) => !open && setViewingPaymentsId(null)}>
          <DialogContent className="sm:max-w-[900px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-green-600 text-white rounded-2xl shadow-sm"><Euro className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black">Riepilogo Contabile</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-green-600 tracking-widest">Protocollo: {viewingPaymentsId}</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-2">
                  {isAdminOrOffice && (
                    <Button onClick={() => setIsRegisterPaymentOpen(true)} className="gap-2 rounded-xl bg-green-600 hover:bg-green-700">
                      <Banknote className="h-4 w-4" /> Registra Incasso
                    </Button>
                  )}
                  {isAdminOrOffice && !viewingPayments?.installments?.length && residualAmount > 0 && (
                    <Button variant="outline" onClick={() => setIsInstallmentPlanOpen(true)} className="gap-2 rounded-xl border-green-200 text-green-700">
                      <Calculator className="h-4 w-4" /> Genera Piano Rate
                    </Button>
                  )}
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 bg-slate-50/30">
              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <Card className="bg-white p-6 border-none shadow-sm rounded-2xl">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Valore Totale</Label>
                    <p className="text-2xl font-black text-primary mt-1">€{viewingPayments?.value.toLocaleString('it-IT')}</p>
                  </Card>
                  <Card className="bg-white p-6 border-none shadow-sm rounded-2xl">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Acconto Iniziale</Label>
                    <p className="text-2xl font-black text-slate-700 mt-1">€{viewingPayments?.initialPayment?.toLocaleString('it-IT') || '0'}</p>
                  </Card>
                  <Card className="bg-white p-6 border-none shadow-sm rounded-2xl">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Totale Incassato</Label>
                    <p className="text-2xl font-black text-green-600 mt-1">€{((viewingPayments?.value || 0) - residualAmount).toLocaleString('it-IT')}</p>
                  </Card>
                  <Card className={cn("p-6 border-none shadow-sm rounded-2xl", residualAmount > 0 ? "bg-red-50 text-red-900" : "bg-green-50 text-green-900")}>
                    <Label className="text-[10px] font-black uppercase tracking-widest opacity-60">Residuo a Saldo</Label>
                    <p className="text-2xl font-black mt-1">€{residualAmount.toLocaleString('it-IT')}</p>
                  </Card>
                </div>

                <Tabs defaultValue="payments" className="w-full">
                  <TabsList className="bg-white border p-1 rounded-xl mb-6">
                    <TabsTrigger value="payments" className="font-bold gap-2"><CreditCard className="h-4 w-4" /> Registro Incassi</TabsTrigger>
                    <TabsTrigger value="installments" className="font-bold gap-2"><History className="h-4 w-4" /> Piano Scadenze</TabsTrigger>
                  </TabsList>

                  <TabsContent value="payments" className="m-0 space-y-4">
                    <Card className="bg-white border-none shadow-sm overflow-hidden rounded-2xl">
                      <Table>
                        <TableHeader><TableRow className="bg-slate-50"><TableHead className="font-bold text-[10px] uppercase">Data</TableHead><TableHead className="font-bold text-[10px] uppercase">Metodo</TableHead><TableHead className="font-bold text-[10px] uppercase text-right">Importo</TableHead><TableHead className="text-right"></TableHead></TableRow></TableHeader>
                        <TableBody>
                          {viewingPayments?.payments?.map((p) => (
                            <TableRow key={p.id}>
                              <TableCell className="text-xs font-bold">{p.date}</TableCell>
                              <TableCell className="text-xs font-medium uppercase text-slate-500">{p.method}</TableCell>
                              <TableCell className="text-right text-xs font-black text-green-600">€{p.amount.toLocaleString('it-IT')}</TableCell>
                              <TableCell className="text-right">
                                {isAdminOrOffice && (
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemovePayment(p.id)}><Trash2 className="h-4 w-4" /></Button>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                          {!viewingPayments?.payments?.length && (
                            <TableRow><TableCell colSpan={4} className="h-24 text-center text-slate-400 italic">Nessun incasso manuale registrato.</TableCell></TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </Card>
                  </TabsContent>

                  <TabsContent value="installments" className="m-0 space-y-4">
                    {viewingPayments?.installments?.length ? (
                      <Card className="bg-white border-none shadow-sm overflow-hidden rounded-2xl">
                        <div className="p-4 bg-slate-50 flex items-center justify-between border-b">
                          <h4 className="text-xs font-black uppercase text-slate-600">Dettaglio Rate Mensili</h4>
                          {isAdminOrOffice && (
                            <Button variant="ghost" size="sm" className="text-destructive font-bold h-8 gap-2" onClick={handleRemovePlan}>
                              <Trash2 className="h-3.5 w-3.5" /> Elimina Piano
                            </Button>
                          )}
                        </div>
                        <Table>
                          <TableHeader><TableRow><TableHead className="font-bold text-[10px] uppercase pl-6">Data Scadenza</TableHead><TableHead className="font-bold text-[10px] uppercase">Importo</TableHead><TableHead className="font-bold text-[10px] uppercase">Data Incasso</TableHead><TableHead className="font-bold text-[10px] uppercase">Stato</TableHead><TableHead className="text-right pr-6"></TableHead></TableRow></TableHeader>
                          <TableBody>
                            {viewingPayments.installments.map((inst, i) => (
                              <TableRow key={i}>
                                <TableCell className="pl-6 text-xs font-bold">{inst.date}</TableCell>
                                <TableCell className="text-xs font-black">€{inst.amount.toLocaleString('it-IT')}</TableCell>
                                <TableCell className="text-xs text-slate-500 font-medium">{inst.paidDate || "—"}</TableCell>
                                <TableCell>{inst.paid ? <Badge className="bg-green-600 uppercase text-[8px] font-black">Saldato</Badge> : <Badge variant="outline" className="text-blue-600 border-blue-200 uppercase text-[8px] font-black bg-blue-50">In Attesa</Badge>}</TableCell>
                                <TableCell className="text-right pr-6">
                                  {isAdminOrOffice && !inst.paid && (
                                    <Button variant="outline" size="sm" className="h-8 gap-2 border-green-200 text-green-700 font-bold" onClick={() => setConfirmPaymentDate({ open: true, instIdx: i, date: format(new Date(), 'yyyy-MM-dd') })}>
                                      <Check className="h-3.5 w-3.5" /> Salda
                                    </Button>
                                  )}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </Card>
                    ) : (
                      <Alert className="bg-white border-none shadow-sm rounded-2xl">
                        <Info className="h-4 w-4 text-primary" />
                        <AlertDescription className="text-xs font-medium text-slate-600">Nessun piano rateale attivo per questo contratto.</AlertDescription>
                      </Alert>
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50">
              <Button variant="outline" onClick={()=>setViewingPaymentsId(null)} className="font-black text-xs uppercase rounded-xl h-11 px-8">Chiudi Riepilogo</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Wizard Nuovo Contratto */}
        <Dialog open={isNewJobOpen} onOpenChange={(open) => { setIsNewJobOpen(open); if(!open) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><PlusCircle className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black">Nuova Pratica Contrattuale</DialogTitle>
                    <p className="text-[10px] font-black uppercase text-primary tracking-widest mt-1">Step {wizardStep} di 6</p>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  {[1,2,3,4,5,6].map(s => (
                    <div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= wizardStep ? "bg-primary" : "bg-slate-200")} />
                  ))}
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-hidden flex flex-col bg-slate-50/30">
              {wizardStep === 1 && (
                <div className="flex-1 overflow-y-auto p-10 animate-in fade-in slide-in-from-bottom-2">
                  <div className="relative mb-8">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                      placeholder="Cerca tra i tuoi clienti..." 
                      className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" 
                      value={clientSearch} 
                      onChange={e => setClientSearch(e.target.value)} 
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {allClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                      <Card 
                        key={c.id} 
                        className={cn(
                          "p-6 rounded-3xl border-2 transition-all cursor-pointer hover:shadow-md",
                          newContractData.clientId === c.id ? "border-primary bg-primary/5 ring-2 ring-primary/10" : "border-transparent bg-white"
                        )}
                        onClick={() => setNewContractData({...newContractData, clientId: c.id})}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className={cn("p-3 rounded-2xl", newContractData.clientId === c.id ? "bg-primary text-white" : "bg-slate-100")}>
                              <Building2 className="h-6 w-6" />
                            </div>
                            <div>
                              <p className="font-black text-slate-800 uppercase tracking-tight">{c.name}</p>
                              <p className="text-[10px] font-bold text-muted-foreground uppercase leading-relaxed">
                                {c.address}<br />{c.city} ({c.province})
                              </p>
                            </div>
                          </div>
                          {newContractData.clientId === c.id && <CheckCircle2 className="h-6 w-6 text-primary" />}
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {wizardStep === 2 && (
                <div className="flex-1 flex overflow-hidden animate-in fade-in">
                  <div className="w-64 border-r bg-white flex flex-col">
                    <div className="p-4 border-b">
                      <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Categorie</Label>
                    </div>
                    <ScrollArea className="flex-1">
                      <div className="p-2 space-y-1">
                        <button 
                          className={cn(
                            "w-full text-left px-4 py-3 rounded-xl text-xs font-bold uppercase transition-all flex items-center justify-between",
                            selectedWizardCategory === 'all' ? "bg-primary text-white shadow-md" : "hover:bg-slate-50 text-slate-600"
                          )}
                          onClick={() => { setSelectedWizardCategory('all'); setSelectedWizardSubcategory('all'); }}
                        >
                          Tutte le Categorie
                          {selectedWizardCategory === 'all' && <ChevronRight className="h-3.5 w-3.5" />}
                        </button>
                        {categories.map(cat => (
                          <button 
                            key={cat.id}
                            className={cn(
                              "w-full text-left px-4 py-3 rounded-xl text-xs font-bold uppercase transition-all flex items-center justify-between",
                              selectedWizardCategory === cat.name ? "bg-primary text-white shadow-md" : "hover:bg-slate-50 text-slate-600"
                            )}
                            onClick={() => { setSelectedWizardCategory(cat.name); setSelectedWizardSubcategory('all'); }}
                          >
                            {cat.name}
                            {selectedWizardCategory === cat.name && <ChevronRight className="h-3.5 w-3.5" />}
                          </button>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>

                  <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/50">
                    <div className="p-4 bg-white border-b flex flex-col gap-4">
                      <div className="flex items-center justify-between">
                        <div className="relative w-72">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            placeholder="Cerca servizio..." 
                            value={serviceSearch} 
                            onChange={e=>setServiceSearch(e.target.value)} 
                            className="pl-9 h-10 border-none bg-slate-50 rounded-xl"
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge variant="outline" className="bg-white font-black text-primary px-3 h-8 rounded-lg">
                            {newContractData.items?.length || 0} SELEZIONATI
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                        <Button 
                          variant={selectedWizardSubcategory === 'all' ? 'default' : 'outline'} 
                          size="sm" 
                          onClick={() => setSelectedWizardSubcategory('all')}
                          className="h-8 text-[9px] font-black uppercase rounded-full shrink-0"
                        >
                          Tutte le Sottocategorie
                        </Button>
                        {activeWizardCategoryObj?.subcategories.map((sub, idx) => (
                          <Button 
                            key={idx} 
                            variant={selectedWizardSubcategory === sub ? 'default' : 'outline'} 
                            size="sm" 
                            onClick={() => setSelectedWizardSubcategory(sub)}
                            className="h-8 text-[9px] font-black uppercase rounded-full shrink-0"
                          >
                            {sub}
                          </Button>
                        ))}
                      </div>
                    </div>

                    <ScrollArea className="flex-1 p-6">
                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                        {filteredWizardServices.map(service => {
                          const isSelected = newContractData.items?.some(i => i.serviceId === service.id);
                          return (
                            <Card 
                              key={service.id} 
                              className={cn(
                                "p-5 hover:shadow-md transition-all group border-none",
                                isSelected ? "bg-primary text-white shadow-lg ring-2 ring-primary/20" : "bg-white text-slate-700"
                              )}
                            >
                              <div className="flex items-center justify-between gap-4">
                                <div className="flex-1 min-w-0">
                                  <p className="font-black text-xs uppercase truncate mb-1">{service.name}</p>
                                  <div className="flex items-center gap-2">
                                    <span className={cn("text-[9px] font-bold uppercase", isSelected ? "text-white/70" : "text-muted-foreground")}>
                                      {service.category} • {service.subcategory || "Nessuna"}
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-4 shrink-0">
                                  <span className="font-black text-sm">€{service.price}</span>
                                  <Button 
                                    size="sm" 
                                    variant={isSelected ? "secondary" : "outline"}
                                    className={cn("rounded-lg h-9 w-9 p-0 shadow-sm", isSelected && "bg-white text-primary border-none")} 
                                    onClick={() => isSelected ? handleRemoveServiceFromContract(newContractData.items!.findIndex(i => i.serviceId === service.id)) : handleAddServiceToContract(service)}
                                  >
                                    {isSelected ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                                  </Button>
                                </div>
                              </div>
                            </Card>
                          );
                        })}
                      </div>
                    </ScrollArea>
                  </div>
                </div>
              )}

              {wizardStep === 3 && (
                <div className="flex-1 overflow-y-auto p-10 animate-in fade-in slide-in-from-bottom-2">
                  <div className="max-w-5xl mx-auto space-y-8">
                    <div className="flex items-center gap-4 mb-2">
                      <div className="p-3 bg-primary/10 text-primary rounded-2xl"><Settings2 className="h-6 w-6" /></div>
                      <div>
                        <h3 className="text-xl font-black uppercase tracking-tight">Configura Prestazioni</h3>
                        <p className="text-xs text-muted-foreground font-medium">Imposta quantità, adegua i prezzi e inserisci i corsisti per la formazione.</p>
                      </div>
                    </div>

                    <div className="space-y-6">
                      {newContractData.items?.map((item, idx) => {
                        const catalogSrv = catalogServices.find(s => s.id === item.serviceId);
                        const isFormazione = catalogSrv?.type === 'formazione' || catalogSrv?.category === 'Formazione';

                        return (
                          <Card key={idx} className="bg-white border-none shadow-lg rounded-3xl overflow-hidden relative group transition-all hover:ring-2 ring-primary/5">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="absolute top-4 right-4 h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => handleRemoveServiceFromContract(idx)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                            
                            <div className="p-8">
                              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center mb-8">
                                <div className="md:col-span-5">
                                  <p className="text-[10px] font-black uppercase text-primary mb-1 tracking-widest">
                                    {catalogSrv?.category} • {catalogSrv?.subcategory || "Generale"}
                                  </p>
                                  <p className="font-black text-sm text-slate-800 uppercase leading-tight">{item.name}</p>
                                  {isFormazione && <Badge variant="secondary" className="mt-2 text-[8px] font-black bg-orange-50 text-orange-600 border-orange-100">SERVIZIO FORMAZIONE</Badge>}
                                </div>
                                <div className="md:col-span-2">
                                  <Label className="text-[9px] font-black uppercase text-slate-400 mb-1.5 block">Quantità</Label>
                                  <div className="flex items-center gap-2">
                                    <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg shrink-0" onClick={() => handleUpdateItemQty(idx, item.qty - 1)} disabled={item.qty <= 1 || isFormazione}>
                                      <ChevronDown className="h-3 w-3" />
                                    </Button>
                                    <Input 
                                      type="number" 
                                      className="h-8 text-center font-black text-xs border-none bg-slate-50 w-12" 
                                      value={item.qty} 
                                      readOnly={isFormazione}
                                      onChange={e => !isFormazione && handleUpdateItemQty(idx, parseInt(e.target.value) || 1)} 
                                    />
                                    <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg shrink-0" onClick={() => handleUpdateItemQty(idx, item.qty + 1)} disabled={isFormazione}>
                                      <ChevronUp className="h-3 w-3" />
                                    </Button>
                                  </div>
                                  {isFormazione && <p className="text-[8px] text-muted-foreground mt-1 italic">Calcolata sui corsisti</p>}
                                </div>
                                <div className="md:col-span-3">
                                  <Label className="text-[9px] font-black uppercase text-slate-400 mb-1.5 block">Prezzo Unitario (€)</Label>
                                  <div className="relative">
                                    <Euro className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400" />
                                    <Input 
                                      type="number" 
                                      className="h-9 pl-7 font-black text-xs border-none bg-slate-50 rounded-xl" 
                                      value={item.price} 
                                      onChange={e => handleUpdateItemPrice(idx, parseFloat(e.target.value) || 0)} 
                                    />
                                  </div>
                                </div>
                                <div className="md:col-span-2 text-right">
                                  <p className="text-[9px] font-black uppercase text-slate-400 mb-1">Totale Imponibile</p>
                                  <p className="font-black text-base text-primary">
                                    €{(item.price * (item.trainees && item.trainees.length > 0 ? item.trainees.filter(t => !t.isFree).length : item.qty)).toLocaleString('it-IT')}
                                  </p>
                                </div>
                              </div>

                              {isFormazione && (
                                <div className="mt-6 pt-6 border-t border-slate-100">
                                  <Tabs defaultValue="list" className="w-full">
                                    <div className="flex items-center justify-between mb-4">
                                      <TabsList className="bg-slate-50 p-1 rounded-xl">
                                        <TabsTrigger value="list" className="text-[10px] font-black uppercase gap-2">
                                          <Users className="h-3 w-3" /> Elenco Corsisti ({item.trainees?.length || 0})
                                        </TabsTrigger>
                                        <TabsTrigger value="add" className="text-[10px] font-black uppercase gap-2">
                                          <UserPlus className="h-3 w-3" /> Aggiungi Nuovo
                                        </TabsTrigger>
                                      </TabsList>
                                      <div className="flex gap-2">
                                        <Select onValueChange={(v) => handleImportTraineesFromOtherItems(idx, v)}>
                                          <SelectTrigger className="h-9 w-48 text-[9px] font-black uppercase border-dashed">
                                            <SelectValue placeholder="Importa da altro servizio" />
                                          </SelectTrigger>
                                          <SelectContent>
                                            {newContractData.items?.map((other, oIdx) => {
                                              const isOtherFormazione = catalogServices.find(s => s.id === other.serviceId)?.type === 'formazione' || catalogServices.find(s => s.id === other.serviceId)?.category === 'Formazione';
                                              if (oIdx === idx || !isOtherFormazione || (other.trainees?.length || 0) === 0) return null;
                                              return (
                                                <SelectItem key={oIdx} value={oIdx.toString()}>{other.name}</SelectItem>
                                              );
                                            })}
                                          </SelectContent>
                                        </Select>
                                        <Button 
                                          variant="outline" 
                                          size="sm" 
                                          className="h-9 gap-2 text-[9px] font-black uppercase border-primary text-primary"
                                          onClick={() => traineeFileInputRef.current?.click()}
                                          disabled={isScanningTrainees}
                                        >
                                          {isScanningTrainees ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Scan className="h-3.5 w-3.5" />}
                                          Scansiona Elenco AI
                                        </Button>
                                        <input 
                                          type="file" 
                                          className="hidden" 
                                          ref={traineeFileInputRef} 
                                          accept="image/*,.pdf" 
                                          onChange={(e) => handleAiTraineeScan(e, idx)} 
                                        />
                                      </div>
                                    </div>

                                    <TabsContent value="list" className="m-0">
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {item.trainees?.map((t, tIdx) => (
                                          <div key={t.id} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between group/trainee border border-transparent hover:border-primary/20 transition-all">
                                            <div className="flex items-center gap-3">
                                              <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-black text-[10px]">
                                                {tIdx + 1}
                                              </div>
                                              <div className="flex flex-col">
                                                <div className="flex items-center gap-2">
                                                  <span className="text-xs font-black uppercase text-slate-700">{t.name}</span>
                                                  {t.isFree && <Badge variant="outline" className="text-[8px] font-black bg-white text-green-600 border-green-200">OMAGGIO</Badge>}
                                                </div>
                                                <span className="text-[9px] font-bold text-muted-foreground uppercase">{t.jobRole || "N/D"}</span>
                                              </div>
                                            </div>
                                            <div className="flex items-center gap-1">
                                              <Button 
                                                variant="ghost" 
                                                size="icon" 
                                                className={cn("h-7 w-7 transition-colors", t.isFree ? "text-green-600" : "text-slate-400 opacity-0 group-hover/trainee:opacity-100")}
                                                onClick={() => handleToggleTraineeFree(idx, t.id!)}
                                                title={t.isFree ? "Rendi pagante" : "Segna come omaggio"}
                                              >
                                                <Gift className="h-3.5 w-3.5" />
                                              </Button>
                                              <Button 
                                                variant="ghost" 
                                                size="icon" 
                                                className="h-7 w-7 text-destructive opacity-0 group-hover/trainee:opacity-100 transition-opacity"
                                                onClick={() => handleRemoveTrainee(idx, t.id!)}
                                              >
                                                <Trash2 className="h-3.5 w-3.5" />
                                              </Button>
                                            </div>
                                          </div>
                                        ))}
                                        {(!item.trainees || item.trainees.length === 0) && (
                                          <div className="col-span-full py-8 text-center bg-slate-50 rounded-2xl border-2 border-dashed">
                                            <GraduationCap className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                                            <p className="text-xs font-bold text-slate-400">Nessun corsista registrato per questa sessione.</p>
                                          </div>
                                        )}
                                      </div>
                                    </TabsContent>

                                    <TabsContent value="add" className="m-0">
                                      <Card className="p-6 bg-slate-50/50 border-none rounded-2xl">
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                                          <div className="space-y-1.5">
                                            <Label className="text-[9px] font-black uppercase text-slate-500">Nominativo Corsista *</Label>
                                            <Input 
                                              placeholder="Nome e Cognome..." 
                                              className="h-9 text-xs rounded-lg border-none shadow-inner" 
                                              value={traineeForm.name}
                                              onChange={e => setTraineeForm({...traineeForm, name: e.target.value})}
                                            />
                                          </div>
                                          <div className="space-y-1.5">
                                            <Label className="text-[9px] font-black uppercase text-slate-500">Mansione Aziendale</Label>
                                            <Input 
                                              placeholder="es. Operaio, Responsabile..." 
                                              className="h-9 text-xs rounded-lg border-none shadow-inner" 
                                              value={traineeForm.jobRole}
                                              onChange={e => setTraineeForm({...traineeForm, jobRole: e.target.value})}
                                            />
                                          </div>
                                          <div className="space-y-1.5">
                                            <Label className="text-[9px] font-black uppercase text-slate-500">Luogo di Nascita</Label>
                                            <Input 
                                              placeholder="Città..." 
                                              className="h-9 text-xs rounded-lg border-none shadow-inner" 
                                              value={traineeForm.birthPlace}
                                              onChange={e => setTraineeForm({...traineeForm, birthPlace: e.target.value})}
                                            />
                                          </div>
                                          <div className="space-y-1.5">
                                            <Label className="text-[9px] font-black uppercase text-slate-500">Data di Nascita</Label>
                                            <Input 
                                              type="date" 
                                              className="h-9 text-xs rounded-lg border-none shadow-inner" 
                                              value={traineeForm.birthDate}
                                              onChange={e => setTraineeForm({...traineeForm, birthDate: e.target.value})}
                                            />
                                          </div>
                                          <div className="space-y-1.5">
                                            <Label className="text-[9px] font-black uppercase text-slate-500">Email</Label>
                                            <Input 
                                              type="email" 
                                              placeholder="corsista@email.it" 
                                              className="h-9 text-xs rounded-lg border-none shadow-inner" 
                                              value={traineeForm.email}
                                              onChange={e => setTraineeForm({...traineeForm, email: e.target.value})}
                                            />
                                          </div>
                                          <div className="space-y-1.5">
                                            <Label className="text-[9px] font-black uppercase text-slate-500">Cellulare</Label>
                                            <Input 
                                              placeholder="+39..." 
                                              className="h-9 text-xs rounded-lg border-none shadow-inner" 
                                              value={traineeForm.phone}
                                              onChange={e => setTraineeForm({...traineeForm, phone: e.target.value})}
                                            />
                                          </div>
                                          <div className="flex items-center space-x-2 pt-6">
                                            <Checkbox 
                                              id="isFree" 
                                              checked={traineeForm.isFree} 
                                              onCheckedChange={(checked) => setTraineeForm({...traineeForm, isFree: !!checked})} 
                                            />
                                            <Label htmlFor="isFree" className="text-[10px] font-black uppercase text-green-600 cursor-pointer">Segna come Omaggio</Label>
                                          </div>
                                        </div>
                                        <Button className="w-full h-10 gap-2 font-black text-xs uppercase rounded-xl shadow-md" onClick={() => handleAddTrainee(idx)}>
                                          <UserPlus className="h-4 w-4" /> Registra e Incrementa Quantità
                                        </Button>
                                      </Card>
                                    </TabsContent>
                                  </Tabs>
                                </div>
                              )}
                            </div>
                          </Card>
                        );
                      })}
                    </div>

                    <div className="flex justify-end pt-6">
                      <Card className="bg-primary p-6 px-10 rounded-[2rem] border-none shadow-2xl text-white">
                        <div className="flex items-center gap-8">
                          <div className="text-right">
                            <p className="text-[10px] font-black uppercase text-white/60 tracking-widest">Totale Imponibile (Al Netto di Omaggi)</p>
                            <p className="text-3xl font-black">€{newContractData.value?.toLocaleString('it-IT')}</p>
                          </div>
                          <Package className="h-10 w-10 text-white/20" />
                        </div>
                      </Card>
                    </div>
                  </div>
                </div>
              )}

              {wizardStep === 4 && (
                <div className="flex-1 overflow-y-auto p-10 animate-in fade-in slide-in-from-bottom-2">
                  <div className="max-w-2xl mx-auto space-y-10">
                    <div className="grid grid-cols-2 gap-8">
                      <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Data Stipula</Label>
                        <Input type="date" value={newContractData.startDate} onChange={e=>setNewContractData({...newContractData, startDate: e.target.value})} className="h-12 rounded-xl bg-white border-none shadow-lg font-bold" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Scadenza Contratto</Label>
                        <Input type="date" value={newContractData.endDate} onChange={e=>setNewContractData({...newContractData, endDate: e.target.value})} className="h-12 rounded-xl bg-white border-none shadow-lg font-bold" />
                      </div>
                    </div>
                    <Card className="p-8 rounded-[2rem] border-none shadow-xl bg-white space-y-8">
                      <div className="grid grid-cols-2 gap-10">
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Acconto alla Firma (€)</Label>
                          <div className="relative">
                            <Wallet className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-green-600" />
                            <Input type="number" value={newContractData.initialPayment} onChange={e=>setNewContractData({...newContractData, initialPayment: parseFloat(e.target.value) || 0})} className="h-14 pl-12 rounded-2xl bg-slate-50 border-none shadow-inner text-xl font-black text-green-700" />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Metodo di Pagamento Acconto</Label>
                          <Select value={newContractData.paymentMethod} onValueChange={v=>setNewContractData({...newContractData, paymentMethod: v})}>
                            <SelectTrigger className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue placeholder="Seleziona..." /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="bonifico">Bonifico Bancario</SelectItem>
                              <SelectItem value="contanti">Contanti</SelectItem>
                              <SelectItem value="assegno">Assegno</SelectItem>
                              <SelectItem value="carta_di_credito">Carta di Credito</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <Alert className="bg-primary/5 border-primary/10 rounded-2xl">
                        <Info className="h-5 w-5 text-primary" />
                        <AlertDescription className="text-xs font-bold text-primary/80 leading-relaxed ml-2">
                          L'importo residuo (€{(newContractData.value || 0) - (newContractData.initialPayment || 0)}) verrà inserito nello scadenzario amministrativo per la gestione del saldo o delle rate.
                        </AlertDescription>
                      </Alert>
                    </Card>
                  </div>
                </div>
              )}

              {wizardStep === 5 && (
                <div className="flex-1 overflow-y-auto p-10 animate-in fade-in slide-in-from-bottom-2">
                  <div className="space-y-8">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h3 className="text-2xl font-black uppercase tracking-tight">Clausole Contrattuali</h3>
                        <p className="text-sm text-muted-foreground font-medium">Standardizzazione legale delle condizioni di fornitura.</p>
                      </div>
                      <Button variant="outline" className="rounded-xl font-bold gap-2 h-11 px-6 shadow-sm bg-white" onClick={handleAiSuggestClauses} disabled={isSuggestingClauses}>
                        {isSuggestingClauses ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />} Genera con AI
                      </Button>
                    </div>
                    <div className="grid gap-4">
                      {newContractData.clauses?.map((clause, idx) => (
                        <div key={idx} className="flex gap-4 p-6 bg-white rounded-3xl shadow-sm border border-transparent hover:border-primary/20 transition-all group">
                          <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 font-black text-xs">{idx + 1}</div>
                          <Textarea 
                            value={clause} 
                            onChange={e => {
                              const next = [...(newContractData.clauses || [])];
                              next[idx] = e.target.value;
                              setNewContractData({...newContractData, clauses: next});
                            }}
                            className="flex-1 border-none bg-transparent shadow-none p-0 focus-visible:ring-0 min-h-[60px] text-sm font-medium text-slate-600 leading-relaxed"
                          />
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => {
                            const next = [...(newContractData.clauses || [])];
                            next.splice(idx, 1);
                            setNewContractData({...newContractData, clauses: next});
                          }}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                      <Button variant="dashed" className="h-16 rounded-3xl border-2 border-slate-200 text-slate-400 font-bold uppercase text-[10px] tracking-widest hover:border-primary hover:text-primary transition-all" onClick={() => setNewContractData({...newContractData, clauses: [...(newContractData.clauses || []), "Nuova clausola personalizzata..."]})}>
                        <Plus className="h-4 w-4 mr-2" /> Aggiungi Clausola Manuale
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {wizardStep === 6 && (
                <div className="flex-1 overflow-y-auto p-10 animate-in fade-in slide-in-from-bottom-2">
                  <div className="max-w-3xl mx-auto space-y-10">
                    <div className="text-center space-y-2">
                      <div className="inline-flex p-4 bg-green-100 text-green-600 rounded-3xl mb-2"><ShieldCheck className="h-12 w-12" /></div>
                      <h3 className="text-3xl font-black">Revisione Finale</h3>
                      <p className="text-muted-foreground font-medium">Verifica i dati della commessa prima dell'acquisizione definitiva.</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Card className="p-6 rounded-3xl border-none shadow-lg bg-white space-y-4">
                        <h4 className="text-[10px] font-black uppercase text-primary tracking-widest">Riepilogo Prestazioni</h4>
                        <div className="space-y-3">
                          {newContractData.items?.map((item, idx) => {
                            const billableQty = item.trainees && item.trainees.length > 0 
                              ? item.trainees.filter(t => !t.isFree).length 
                              : item.qty;
                            const totalFree = (item.trainees?.length || 0) - billableQty;
                            
                            return (
                              <div key={idx} className="flex flex-col gap-1">
                                <div className="flex justify-between items-center text-xs font-bold text-slate-600">
                                  <span>{item.qty}x {item.name}</span>
                                  <span>€{(item.price * billableQty).toLocaleString('it-IT')}</span>
                                </div>
                                {totalFree > 0 && (
                                  <span className="text-[9px] font-black text-green-600 uppercase ml-4">
                                    • {totalFree} partecipante/i incluso/i in omaggio
                                  </span>
                                )}
                              </div>
                            );
                          })}
                          <Separator />
                          <div className="flex justify-between items-center text-lg font-black text-primary pt-2">
                            <span>TOTALE CONTRATTO</span>
                            <span>€{newContractData.value?.toLocaleString('it-IT')}</span>
                          </div>
                        </div>
                      </Card>
                      <Card className="p-6 rounded-3xl border-none shadow-lg bg-white space-y-4">
                        <h4 className="text-[10px] font-black uppercase text-primary tracking-widest">Note Tecniche</h4>
                        <Textarea 
                          placeholder="Inserisci istruzioni specifiche per l'ufficio tecnico..." 
                          value={newContractData.officeNotes}
                          onChange={e=>setNewContractData({...newContractData, officeNotes: e.target.value})}
                          className="min-h-[120px] rounded-2xl border-slate-100 bg-slate-50 italic"
                        />
                      </Card>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => wizardStep > 1 ? handleBackStep() : setIsNewJobOpen(false)}>
                {wizardStep === 1 ? "Annulla" : "Indietro"}
              </Button>
              <Button onClick={wizardStep < 6 ? handleNextStep : handleSaveNewContract} className="bg-primary text-white font-black px-12 rounded-2xl h-14 shadow-lg shadow-primary/20 transition-all hover:scale-105 gap-2">
                {wizardStep < 6 ? "Prosegui" : "Acquisisci Contratto"} {wizardStep < 6 ? <ChevronRight className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Registra Incasso */}
        <Dialog open={isRegisterPaymentOpen} onOpenChange={setIsRegisterPaymentOpen}>
          <DialogContent className="sm:max-w-[400px] rounded-3xl">
            <DialogHeader><DialogTitle className="text-xl font-black">Registra Nuovo Incasso</DialogTitle></DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-slate-500">Importo da Incassare (€)</Label>
                <Input type="number" value={newPayment.amount} onChange={e=>setNewPayment({...newPayment, amount: parseFloat(e.target.value)})} className="h-12 text-lg font-black" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-slate-500">Data Incasso</Label>
                <Input type="date" value={newPayment.date} onChange={e=>setNewPayment({...newPayment, date: e.target.value})} className="h-12 font-bold" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-slate-500">Metodo di Pagamento</Label>
                <Select value={newPayment.method} onValueChange={v=>setNewPayment({...newPayment, method: v})}>
                  <SelectTrigger className="h-12 font-bold"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bonifico">Bonifico Bancario</SelectItem>
                    <SelectItem value="contanti">Contanti</SelectItem>
                    <SelectItem value="assegno">Assegno</SelectItem>
                    <SelectItem value="carta_di_credito">Carta di Credito</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={()=>setIsRegisterPaymentOpen(false)}>Annulla</Button>
              <Button onClick={handleAddPayment} className="bg-green-600 hover:bg-green-700 font-bold px-8">Conferma Incasso</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog Genera Piano Rateale */}
        <Dialog open={isInstallmentPlanOpen} onOpenChange={setIsInstallmentPlanOpen}>
          <DialogContent className="sm:max-w-[400px] rounded-3xl">
            <DialogHeader>
              <DialogTitle className="text-xl font-black">Genera Piano Rateale</DialogTitle>
              <DialogDescription className="font-bold text-[10px] uppercase text-primary">Importo Residuo: €{residualAmount.toLocaleString('it-IT')}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-slate-500">Data Prima Rata</Label>
                <Input type="date" value={planConfig.startDate} onChange={e=>setPlanConfig({...planConfig, startDate: e.target.value})} className="h-12 font-bold" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-slate-500">Numero di Rate Mensili</Label>
                <Select value={planConfig.count.toString()} onValueChange={v=>setPlanConfig({...planConfig, count: parseInt(v)})}>
                  <SelectTrigger className="h-12 font-bold"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[2,3,4,5,6,8,10,12].map(n => <SelectItem key={n} value={n.toString()}>{n} Rate</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Alert className="bg-blue-50 border-none">
                <Info className="h-4 w-4 text-primary" />
                <AlertDescription className="text-[10px] font-bold text-blue-800">
                  Il sistema dividerà il residuo in {planConfig.count} parti uguali (l'ultima rata compenserà gli arrotondamenti).
                </AlertDescription>
              </Alert>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={()=>setIsInstallmentPlanOpen(false)}>Annulla</Button>
              <Button onClick={handleGeneratePlan} className="bg-primary font-bold px-8">Genera Piano</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog Conferma Data Incasso Rata */}
        <Dialog open={confirmPaymentDate.open} onOpenChange={(o) => !o && setConfirmPaymentDate({...confirmPaymentDate, open: false})}>
          <DialogContent className="sm:max-w-[350px] rounded-3xl">
            <DialogHeader><DialogTitle className="text-xl font-black">Conferma Incasso Rata</DialogTitle></DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-slate-500">Data Reale di Valuta</Label>
                <Input type="date" value={confirmPaymentDate.date} onChange={e=>setConfirmPaymentDate({...confirmPaymentDate, date: e.target.value})} className="h-12 font-bold" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={()=>setConfirmPaymentDate({...confirmPaymentDate, open: false})}>Annulla</Button>
              <Button onClick={handleConfirmInstallmentPaid} className="bg-green-600 hover:bg-green-700 font-bold px-8">Salda Rata</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Unified View Modal (Technical/Preview) */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><FileText className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black">{viewingContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest">Anteprima Documentale</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm bg-white" onClick={() => viewingContract && downloadPdf('contract-preview-container', `Contratto_${viewingContract.id}.pdf`)}>
                    <FileDown className="h-4 w-4" /> PDF Contratto
                  </Button>
                  {viewingContract?.items?.some(i => (i.trainees?.length || 0) > 0) && (
                    <Button variant="outline" size="sm" className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm bg-white" onClick={() => downloadPdf('trainees-list-pdf', `Elenco_Corsisti_${viewingContract.id}.pdf`)}>
                      <GraduationCap className="h-4 w-4" /> PDF Corsisti
                    </Button>
                  )}
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <Tabs value={viewingTab} onValueChange={setViewingTab} className="flex-1 flex flex-col">
                <div className="px-8 border-b bg-white">
                  <TabsList className="bg-transparent border-none p-0 h-14">
                    <TabsTrigger value="overview" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold">Panoramica</TabsTrigger>
                    {viewingContract?.items?.some(i => (i.trainees?.length || 0) > 0) && (
                      <TabsTrigger value="trainees" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold">Corsi di Formazione</TabsTrigger>
                    )}
                    <TabsTrigger value="attachments" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold">Note & Allegati</TabsTrigger>
                  </TabsList>
                </div>
                <div className="flex-1 overflow-y-auto p-8 bg-slate-50/30">
                  <TabsContent value="overview" className="m-0">
                    <div id="contract-preview-container" className="bg-white p-12 shadow-sm rounded-2xl max-w-4xl mx-auto min-h-[1000px] border border-slate-200">
                      <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                        <div className="space-y-2">
                          {logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4 object-contain" />}
                          <h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2>
                          <p className="text-[10px] font-bold text-slate-500">Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />P.IVA 01787260767 - Numero Verde 800980404</p>
                        </div>
                        <div className="text-right">
                          <h1 className="text-3xl font-black uppercase text-slate-900">Protocollo d'Intesa</h1>
                          <p className="text-sm font-black text-primary">ID: {viewingContract?.id}</p>
                          <p className="text-[10px] font-bold text-slate-400">Data Stipula: {viewingContract?.startDate}</p>
                        </div>
                      </div>
                      <div className="space-y-8">
                        <div><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 mb-4">Dati Committente</h3>
                          <p className="text-lg font-black text-slate-800">{allClients.find(c=>c.id===viewingContract?.clientId)?.name}</p>
                          <p className="text-sm text-slate-500">{allClients.find(c=>c.id===viewingContract?.clientId)?.address}, {allClients.find(c=>c.id===viewingContract?.clientId)?.city}</p>
                        </div>
                        <div><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 mb-4">Oggetto della Fornitura</h3>
                          <Table className="border rounded-lg overflow-hidden">
                            <TableHeader><TableRow className="bg-slate-50"><TableHead className="font-bold text-[10px]">PRESTAZIONE</TableHead><TableHead className="text-right font-bold text-[10px]">VALORE</TableHead></TableRow></TableHeader>
                            <TableBody>
                              {viewingContract?.items?.map((item, i) => {
                                const billableQty = item.trainees && item.trainees.length > 0 
                                  ? item.trainees.filter(t => !t.isFree).length 
                                  : item.qty;
                                return (
                                  <TableRow key={i}>
                                    <TableCell className="text-xs font-medium">
                                      <div className="flex flex-col">
                                        <span>{item.qty}x {item.name}</span>
                                        {item.trainees && item.trainees.length > billableQty && (
                                          <span className="text-[9px] text-green-600 font-bold uppercase italic">
                                            ({item.trainees.length - billableQty} partecipante/i incluso/i in omaggio)
                                          </span>
                                        )}
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-right text-xs font-bold">€{(item.price * billableQty).toLocaleString('it-IT')}</TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="trainees" className="m-0 space-y-8">
                    <div id="trainees-list-pdf" className="bg-white p-8 rounded-2xl border shadow-sm space-y-8">
                      <div className="flex items-center justify-between border-b pb-6">
                        <div className="flex items-center gap-4">
                          <div className="p-3 bg-primary text-white rounded-xl"><GraduationCap className="h-6 w-6" /></div>
                          <div><h3 className="text-xl font-black">Elenco Partecipanti Corsi</h3><p className="text-xs text-muted-foreground font-bold">Protocollo {viewingContract?.id}</p></div>
                        </div>
                        <div className="text-right"><p className="text-[10px] font-black uppercase text-slate-400">Generato il</p><p className="text-xs font-bold">{format(new Date(), 'dd/MM/yyyy HH:mm')}</p></div>
                      </div>
                      {viewingContract?.items?.filter(i => (i.trainees?.length || 0) > 0).map((item, sIdx) => (
                        <div key={sIdx} className="space-y-4">
                          <div className="flex items-center gap-2 border-l-4 border-primary pl-4 py-1 bg-slate-50">
                            <h4 className="font-black text-sm uppercase text-slate-700">{item.name}</h4>
                            <Badge variant="secondary" className="text-[9px] font-black">{item.trainees?.length} ISCRITTI</Badge>
                          </div>
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="text-[10px] font-black uppercase">Nominativo</TableHead>
                                <TableHead className="text-[10px] font-black uppercase">Mansione</TableHead>
                                <TableHead className="text-[10px] font-black uppercase">Data Nascita</TableHead>
                                <TableHead className="text-[10px] font-black uppercase">Email / Telefono</TableHead>
                                <TableHead className="text-right text-[10px] font-black uppercase">Quota</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {item.trainees?.map((t, tIdx) => (
                                <TableRow key={`${sIdx}-${tIdx}`}>
                                  <TableCell className="text-xs font-bold text-slate-800">{t.name}</TableCell>
                                  <TableCell className="text-xs text-slate-600 font-medium">{t.jobRole || "N/D"}</TableCell>
                                  <TableCell className="text-xs text-slate-500 font-mono">{t.birthDate || "—"}</TableCell>
                                  <TableCell>
                                    <div className="flex flex-col gap-0.5">
                                      <span className="text-[10px] text-slate-500 flex items-center gap-1"><Mail className="h-2.5 w-2.5" /> {t.email || "—"}</span>
                                      <span className="text-[10px] text-slate-500 flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {t.phone || "—"}</span>
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {t.isFree ? <Badge variant="outline" className="text-[8px] font-black uppercase border-green-200 text-green-600 bg-green-50">Omaggio</Badge> : <span className="text-[10px] font-black uppercase text-slate-400">Standard</span>}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      ))}
                    </div>
                  </TabsContent>

                  <TabsContent value="attachments" className="m-0 space-y-8">
                    <Card className="border-none shadow-sm p-6 bg-white rounded-2xl">
                      <h3 className="text-sm font-black uppercase text-primary mb-4 flex items-center gap-2"><Info className="h-4 w-4" /> Istruzioni per l'Ufficio</h3>
                      <div className="p-4 bg-slate-50 rounded-xl text-sm font-medium text-slate-600 whitespace-pre-wrap italic border border-slate-100">{viewingContract?.officeNotes || "Nessuna nota tecnica inserita."}</div>
                    </Card>
                    <Card className="border-none shadow-sm p-6 bg-white rounded-2xl">
                      <h3 className="text-sm font-black uppercase text-primary mb-4 flex items-center gap-2"><Paperclip className="h-4 w-4" /> Fascicolo Allegati</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {viewingContract?.attachments?.map((file, idx) => (
                          <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100 group">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-white rounded-lg shadow-sm text-red-600"><FileText className="h-5 w-5" /></div>
                              <div className="flex flex-col"><span className="text-xs font-bold text-slate-700 truncate max-w-[200px]">{file.name}</span><span className="text-[10px] font-black uppercase text-slate-400">{file.size}</span></div>
                            </div>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => handleFileView(file.url)}><Eye className="h-4 w-4" /></Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" asChild><a href={file.url} download={file.name}><Download className="h-4 w-4" /></a></Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </Card>
                  </TabsContent>
                </div>
              </Tabs>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between">
              <Button variant="ghost" onClick={()=>setViewingContractId(null)} className="font-bold">Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Pianificazione Commessa Globale */}
        <Dialog open={isAssignmentModalOpen} onOpenChange={setIsAssignmentModalOpen}>
          <DialogContent className="sm:max-w-[850px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><UserCog className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Pianificazione Commessa Globale</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest">Protocollo: {assigningContractId}</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 bg-slate-50/30">
              <div className="space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Data Scadenza Commessa (Lavorativi +15)</Label>
                    <input 
                      type="date" 
                      value={assignDeadline} 
                      onChange={e=>setAssignDeadline(e.target.value)} 
                      className="h-12 w-full px-4 rounded-xl bg-white border border-slate-200 shadow-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary/20" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Responsabili d'Ufficio Assegnati</Label>
                    <div className="bg-white p-4 rounded-xl shadow-sm space-y-2 max-h-[150px] overflow-y-auto border border-slate-200">
                      {users.filter(u=>u.role==='ufficio' || u.role==='superadmin').map(u=>(
                        <div key={u.id} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-slate-50 transition-colors">
                          <Checkbox id={`user-${u.id}`} checked={assignUsers.includes(u.id)} onCheckedChange={(checked)=>{
                            if(checked) setAssignUsers([...assignUsers, u.id]);
                            else setAssignUsers(assignUsers.filter(id=>id!==u.id));
                          }} />
                          <Label htmlFor={`user-${u.id}`} className="flex-1 cursor-pointer font-bold text-sm">{u.name}</Label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Checklist Operativa Globale</Label>
                  <div className="flex gap-2">
                    <Input placeholder="Nuova voce di controllo..." value={newChecklistItemLabel} onChange={e=>setNewChecklistItemLabel(e.target.value)} onKeyDown={e=>e.key==='Enter' && handleAddChecklistItem()} className="h-12 rounded-xl bg-white border-none shadow-xl" />
                    <Button onClick={handleAddChecklistItem} className="h-12 px-6 rounded-xl shadow-lg"><Plus className="h-4 w-4" /></Button>
                  </div>
                  <div className="space-y-2">
                    {assignChecklist.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-4 bg-white rounded-2xl shadow-sm border border-transparent hover:border-primary/20 transition-all group">
                        <div className="flex items-center gap-3">
                          <Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(item.id)} />
                          <span className={cn("text-sm font-bold", item.completed && "line-through text-muted-foreground")}>{item.label}</span>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => setAssignChecklist(assignChecklist.filter(i=>i.id!==item.id))}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4 pt-6 border-t">
                  <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Stato dei singoli servizi e checklist dedicate</Label>
                  <div className="grid gap-6">
                    {localContractItems.map((item, idx) => (
                      <Card key={idx} className="border-none shadow-sm overflow-hidden">
                        <div className="p-4 bg-slate-50/50 flex items-center justify-between border-b">
                          <span className="font-black text-xs uppercase text-slate-700">{item.name}</span>
                          <Select value={item.status} onValueChange={(v)=>{
                            if (v === 'suspended') {
                              setSuspendingItemIdx(idx);
                              setIsSuspensionModalOpen(true);
                            } else {
                              const next = [...localContractItems];
                              next[idx] = { ...next[idx], status: v as any };
                              setLocalContractItems(next);
                            }
                          }}>
                            <SelectTrigger className={cn(
                              "h-8 w-36 text-[10px] font-black uppercase rounded-lg border-none shadow-sm",
                              item.status === 'pending' && "bg-slate-100 text-slate-600",
                              item.status === 'in_progress' && "bg-blue-100 text-blue-700",
                              item.status === 'completed' && "bg-green-100 text-green-700",
                              item.status === 'suspended' && "bg-amber-100 text-amber-700",
                            )}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">In attesa</SelectItem>
                              <SelectItem value="in_progress">In corso</SelectItem>
                              <SelectItem value="completed">Eseguito</SelectItem>
                              <SelectItem value="suspended">Sospeso</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="p-4 bg-white space-y-3">
                          <div className="flex gap-2">
                            <Input 
                              placeholder="Procedura specifica..." 
                              className="h-9 text-[10px] rounded-lg bg-slate-50 border-none" 
                              value={newSubChecklistLabel[idx] || ""} 
                              onChange={e => setNewSubChecklistLabel({...newSubChecklistLabel, [idx]: e.target.value})}
                              onKeyDown={e => e.key === 'Enter' && handleAddItemChecklist(idx)}
                            />
                            <Button size="icon" variant="outline" className="h-9 w-9 rounded-lg" onClick={() => handleAddItemChecklist(idx)}>
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                          <div className="space-y-1.5">
                            {(item.operationalChecklist || []).map((chk) => (
                              <div key={chk.id} className="flex items-center justify-between p-2.5 bg-slate-50/50 rounded-lg group/sub hover:bg-slate-100/50 transition-colors">
                                <div className="flex items-center gap-2">
                                  <Checkbox checked={chk.completed} onCheckedChange={() => {
                                    const next = [...localContractItems];
                                    const list = [...(next[idx].operationalChecklist || [])];
                                    const cIdx = list.findIndex(c => c.id === chk.id);
                                    list[cIdx] = { ...list[cIdx], completed: !list[cIdx].completed };
                                    next[idx].operationalChecklist = list;
                                    setLocalContractItems(next);
                                  }} />
                                  <span className={cn("text-[10px] font-bold text-slate-600", chk.completed && "line-through text-muted-foreground")}>{chk.label}</span>
                                </div>
                                <Button variant="ghost" size="icon" className="h-3 w-3 text-destructive opacity-0 group-hover/sub:opacity-100" onClick={() => {
                                  const next = [...localContractItems];
                                  next[idx].operationalChecklist = (next[idx].operationalChecklist || []).filter(c=>c.id!==chk.id);
                                  setLocalContractItems(next);
                                }}><Trash2 className="h-3 w-3" /></Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={()=>setIsAssignmentModalOpen(false)} className="font-bold">Annulla</Button>
              <Button onClick={handleSaveAssignment} className="font-black px-10 rounded-xl h-12 shadow-lg shadow-primary/20">Applica Pianificazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Motivazione Sospensione */}
        <Dialog open={isSuspensionModalOpen} onOpenChange={setIsSuspensionModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-3xl border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-6 bg-amber-50 border-b border-amber-100">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-100 text-amber-600 rounded-xl"><AlertTriangle className="h-6 w-6" /></div>
                <DialogTitle className="text-xl font-black text-amber-900">Motivazione Sospensione</DialogTitle>
              </div>
            </DialogHeader>
            <div className="p-6 space-y-4">
              <p className="text-xs font-bold text-slate-600 leading-relaxed uppercase tracking-tight">
                Stai sospendendo il servizio: <span className="text-amber-600">{suspendingItemIdx !== null ? localContractItems[suspendingItemIdx]?.name : ""}</span>
              </p>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Descrivi la causa dell'interruzione *</Label>
                <Textarea 
                  placeholder="Inserisci qui i dettagli..." 
                  className="min-h-[120px] rounded-2xl border-slate-200 bg-slate-50 font-medium"
                  value={suspensionReason}
                  onChange={e=>setSuspensionReason(e.target.value)}
                />
              </div>
              <Alert className="bg-blue-50 border-blue-100">
                <Info className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-[10px] text-blue-800 font-bold leading-tight">
                  Al salvataggio della commessa, il consulente riceverà una notifica con questa motivazione.
                </AlertDescription>
              </Alert>
            </div>
            <DialogFooter className="p-6 bg-slate-50 border-t flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={()=>{setIsSuspensionModalOpen(false); setSuspendingItemIdx(null);}} className="font-bold">Annulla</Button>
              <Button 
                onClick={handleConfirmSuspension} 
                disabled={!suspensionReason.trim()}
                className="bg-amber-600 hover:bg-amber-700 text-white font-black px-8 rounded-xl shadow-lg"
              >
                Conferma Sospensione
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
