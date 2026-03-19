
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
  Gift,
  FilePlus,
  Percent,
  Import,
  Save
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
import { useUser, useStorage } from "@/firebase";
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
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";
import ClientForm from "@/components/clients/ClientForm";

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob, deleteJob } = useJobs();
  const { clients: allClients, addClient } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, categories } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const storage = useStorage();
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
  const [isCreatingNewClient, setIsCreatingNewClient] = useState(false);
  const [newClientData, setNewClientData] = useState<Partial<Client>>({ name: "", vatNumber: "", email: "", city: "", address: "", assignedUserIds: [] });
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
    attachments: [],
    adjustmentType: 'none',
    adjustmentPercentage: 0,
    paymentMethod: "bonifico"
  });
  const [isSuggestingClauses, setIsSuggestingClauses] = useState(false);
  const [isScanningTrainees, setIsScanningTrainees] = useState<Record<number, boolean>>({});
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [clientSearch, setClientSearch] = useState("");
  const [serviceSearch, setServiceSearch] = useState("");
  const [selectedWizardCategory, setSelectedWizardCategory] = useState<string>("all");
  const [selectedWizardSubcategory, setSelectedWizardSubcategory] = useState<string>("all");

  // Trainee Import Modal State
  const [isImportTraineeModalOpen, setIsImportTraineeModalOpen] = useState(false);
  const [targetTraineeItemIdx, setTargetTraineeItemIdx] = useState<number | null>(null);
  const [selectedTraineesToImport, setSelectedTraineesToImport] = useState<TraineeInfo[]>([]);

  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);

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
      const billableQty = item.trainees && item.trainees.length > 0 
        ? item.trainees.filter(t => !t.isFree).length 
        : item.qty;
      return acc + (item.price * billableQty);
    }, 0);
  };

  const adjustedTotal = useMemo(() => {
    const base = calculateContractValue(newContractData.items || []);
    const perc = newContractData.adjustmentPercentage || 0;
    if (newContractData.adjustmentType === 'discount') return base * (1 - perc / 100);
    if (newContractData.adjustmentType === 'surcharge') return base * (1 + perc / 100);
    return base;
  }, [newContractData.items, newContractData.adjustmentType, newContractData.adjustmentPercentage]);

  const residualAmount = useMemo(() => {
    if (!viewingPayments) return 0;
    return calculateResidual(viewingPayments);
  }, [viewingPayments]);

  // Wizard Handlers
  const handleNextStep = async () => {
    if (wizardStep === 1) {
      if (isCreatingNewClient) {
        if (!newClientData.name || !newClientData.vatNumber || !newClientData.email) {
          toast({ title: "Attenzione", description: "Compila i dati obbligatori del nuovo cliente.", variant: "destructive" });
          return;
        }
        const adminAndOfficeIds = users.filter(u => u.role === 'superadmin' || u.role === 'ufficio').map(u => u.id);
        const assignedIds = Array.from(new Set([...adminAndOfficeIds, currentUserProfile!.id]));
        const cId = `CLI-${Date.now()}`;
        const newClient: Client = {
          ...newClientData,
          id: cId,
          assignedUserIds: assignedIds,
          createdAt: new Date().toISOString(),
          contractIds: [],
          isArchived: false,
          orgChart: [],
          documents: [],
          isLegalSameAsOperating: newClientData.isLegalSameAsOperating ?? true
        } as Client;
        addClient(newClient);
        setNewContractData({ ...newContractData, clientId: cId });
        setIsCreatingNewClient(false);
        toast({ title: "Cliente Registrato", description: `${newClient.name} aggiunto all'anagrafica.` });
      } else if (!newContractData.clientId) {
        toast({ title: "Attenzione", description: "Seleziona un cliente per proseguire.", variant: "destructive" });
        return;
      }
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
    
    setNewContractData({ 
      ...newContractData, 
      items: newItems,
      value: calculateContractValue(newItems)
    });
    toast({ title: "Servizio Selezionato", description: `${service.name} aggiunto alla selezione.` });
  };

  const handleRemoveServiceFromContract = (idx: number) => {
    const nextItems = [...(newContractData.items || [])];
    nextItems.splice(idx, 1);
    setNewContractData({ 
      ...newContractData, 
      items: nextItems,
      value: calculateContractValue(nextItems)
    });
  };

  const handleUpdateItemQty = (idx: number, newQty: number) => {
    const nextItems = [...(newContractData.items || [])];
    if (newQty < 1) return;
    nextItems[idx] = { ...nextItems[idx], qty: newQty };
    setNewContractData({ ...newContractData, items: nextItems, value: calculateContractValue(nextItems) });
  };

  const handleUpdateItemPrice = (idx: number, newPrice: number) => {
    const nextItems = [...(newContractData.items || [])];
    nextItems[idx] = { ...nextItems[idx], price: newPrice };
    setNewContractData({ ...newContractData, items: nextItems, value: calculateContractValue(nextItems) });
  };

  // Attachments
  const handleUploadAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingAttachment(true);
    try {
      const path = `contracts/attachments/${Date.now()}_${file.name}`;
      const url = await uploadFileToStorage(storage, file, path);
      const newAtt = { name: file.name, size: (file.size / 1024).toFixed(1) + " KB", url };
      setNewContractData({ ...newContractData, attachments: [...(newContractData.attachments || []), newAtt] });
      toast({ title: "Allegato Caricato" });
    } catch (e) {
      toast({ title: "Errore Caricamento", variant: "destructive" });
    } finally {
      setIsUploadingAttachment(false);
      if (attachmentInputRef.current) attachmentInputRef.current.value = "";
    }
  };

  const handleRemoveAttachment = async (idx: number) => {
    const att = newContractData.attachments![idx];
    if (att.url) await deleteFileFromStorage(storage, att.url);
    const next = [...(newContractData.attachments || [])];
    next.splice(idx, 1);
    setNewContractData({ ...newContractData, attachments: next });
    toast({ title: "Allegato Rimosso" });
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
    nextItems[itemIdx] = { ...item, trainees: updatedTrainees, qty: updatedTrainees.length };
    setNewContractData({ ...newContractData, items: nextItems, value: calculateContractValue(nextItems) });
    setTraineeForm({ name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false });
    toast({ title: "Corsista Aggiunto" });
  };

  const handleAiScanTrainees = async (e: React.ChangeEvent<HTMLInputElement>, itemIdx: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanningTrainees({ ...isScanningTrainees, [itemIdx]: true });
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const result = await extractTraineeData({ imageDataUri: base64 });
        if (result.trainees && result.trainees.length > 0) {
          const nextItems = [...(newContractData.items || [])];
          const item = nextItems[itemIdx];
          
          const newTrainees: TraineeInfo[] = result.trainees.map(t => ({
            ...t,
            id: `TRN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            isFree: false
          }));

          const updatedTrainees = [...(item.trainees || []), ...newTrainees];
          nextItems[itemIdx] = { ...item, trainees: updatedTrainees, qty: updatedTrainees.length };
          
          setNewContractData({ 
            ...newContractData, 
            items: nextItems, 
            value: calculateContractValue(nextItems) 
          });

          toast({ 
            title: "Scansione Completata", 
            description: `Rilevati ${newTrainees.length} corsisti dai documenti.` 
          });
        }
      } catch (err) {
        toast({ title: "Errore Scansione", variant: "destructive" });
      } finally {
        setIsScanningTrainees({ ...isScanningTrainees, [itemIdx]: false });
        if (traineeFileInputRef.current) traineeFileInputRef.current.value = "";
      }
    };
    reader.readAsDataURL(file);
  };

  const handleToggleTraineeFree = (itemIdx: number, traineeId: string) => {
    const nextItems = [...(newContractData.items || [])];
    const item = nextItems[itemIdx];
    const updatedTrainees = (item.trainees || []).map(t => t.id === traineeId ? { ...t, isFree: !t.isFree } : t);
    nextItems[itemIdx] = { ...item, trainees: updatedTrainees };
    setNewContractData({ ...newContractData, items: nextItems, value: calculateContractValue(nextItems) });
  };

  const handleRemoveTrainee = (itemIdx: number, traineeId: string) => {
    const nextItems = [...(newContractData.items || [])];
    const item = nextItems[itemIdx];
    const updatedTrainees = (item.trainees || []).filter(t => t.id !== traineeId);
    nextItems[itemIdx] = { ...item, trainees: updatedTrainees, qty: Math.max(1, updatedTrainees.length) };
    setNewContractData({ ...newContractData, items: nextItems, value: calculateContractValue(nextItems) });
  };

  const handleOpenImportTrainees = (itemIdx: number) => {
    setTargetTraineeItemIdx(itemIdx);
    setSelectedTraineesToImport([]);
    setIsImportTraineeModalOpen(true);
  };

  const availableTraineesToImport = useMemo(() => {
    if (targetTraineeItemIdx === null) return [];
    const targetItem = newContractData.items![targetTraineeItemIdx];
    const targetTraineeNames = (targetItem.trainees || []).map(t => t.name.toLowerCase().trim());
    
    const allOtherTrainees: TraineeInfo[] = [];
    newContractData.items?.forEach((item, idx) => {
      if (idx === targetTraineeItemIdx) return;
      (item.trainees || []).forEach(t => {
        const isDuplicateInSelection = allOtherTrainees.some(existing => existing.name.toLowerCase().trim() === t.name.toLowerCase().trim());
        const isAlreadyInTarget = targetTraineeNames.includes(t.name.toLowerCase().trim());
        if (!isDuplicateInSelection && !isAlreadyInTarget) {
          allOtherTrainees.push(t);
        }
      });
    });
    return allOtherTrainees;
  }, [newContractData.items, targetTraineeItemIdx]);

  const handleConfirmImportTrainees = () => {
    if (targetTraineeItemIdx === null || selectedTraineesToImport.length === 0) return;
    const nextItems = [...(newContractData.items || [])];
    const item = nextItems[targetTraineeItemIdx];
    const importedWithNewIds = selectedTraineesToImport.map(t => ({
      ...t,
      id: `TRN-${Date.now()}-${Math.floor(Math.random() * 1000)}`
    }));
    const updatedTrainees = [...(item.trainees || []), ...importedWithNewIds];
    nextItems[targetTraineeItemIdx] = { ...item, trainees: updatedTrainees, qty: updatedTrainees.length };
    setNewContractData({ ...newContractData, items: nextItems, value: calculateContractValue(nextItems) });
    setIsImportTraineeModalOpen(false);
    setTargetTraineeItemIdx(null);
    setSelectedTraineesToImport([]);
    toast({ title: "Corsisti Importati", description: `Aggiunti ${importedWithNewIds.length} partecipanti.` });
  };

  const handleAiSuggestClauses = async () => {
    setIsSuggestingClauses(true);
    try {
      const context = `Contratto per il cliente ${allClients.find(c=>c.id===newContractData.clientId)?.name || newClientData.name}. Servizi: ${newContractData.items?.map(i=>i.name).join(', ')}. Valore: €${adjustedTotal}.`;
      const result = await suggestContractClauses({ contractType: newContractData.type || "Servizi Tecnici", context });
      setNewContractData({ ...newContractData, clauses: result.suggestedClauses });
      toast({ title: "Clausole Suggerite" });
    } catch (e) {
      toast({ title: "Errore AI", variant: "destructive" });
    } finally {
      setIsSuggestingClauses(false);
    }
  };

  const handleSaveContractGeneral = (status: 'active' | 'draft') => {
    if (!currentUserProfile) return;
    
    let installments: Installment[] = [];
    if (newContractData.installmentsCount && newContractData.installmentsCount > 1) {
      const residual = adjustedTotal - (newContractData.initialPayment || 0);
      const amountPerInst = parseFloat((residual / newContractData.installmentsCount).toFixed(2));
      let currentStartDate = parseISO(newContractData.startDate || format(new Date(), 'yyyy-MM-dd'));
      for (let i = 0; i < newContractData.installmentsCount; i++) {
        installments.push({
          date: format(currentStartDate, 'dd/MM/yyyy'),
          amount: i === newContractData.installmentsCount - 1 ? residual - (amountPerInst * (newContractData.installmentsCount - 1)) : amountPerInst,
          paid: false
        });
        currentStartDate = addMonths(currentStartDate, 1);
      }
    }

    const finalContract: Contract = {
      ...newContractData,
      id: `PRT-${format(new Date(), 'yyyy')}-${(allJobs.length + 1).toString().padStart(4, '0')}`,
      status: status,
      value: adjustedTotal,
      createdBy: currentUserProfile.id,
      paymentStatus: status === 'draft' ? 'non_saldato' : (newContractData.initialPayment && newContractData.initialPayment >= adjustedTotal ? 'saldato' : (installments.length > 0 ? 'pagamento_rateale' : 'da_incassare')),
      installments
    } as Contract;

    addJob(JSON.parse(JSON.stringify(finalContract)));
    setIsNewJobOpen(false);
    resetWizard();
    toast({ 
      title: status === 'active' ? "Contratto Acquisito" : "Bozza Salvata", 
      description: status === 'active' ? `Protocollo ${finalContract.id} generato.` : "Potrai completare la pratica in un secondo momento."
    });
  };

  const handleSaveNewContract = () => handleSaveContractGeneral('active');
  const handleSaveDraft = () => handleSaveContractGeneral('draft');

  const resetWizard = () => {
    setWizardStep(1);
    setClientSearch("");
    setIsCreatingNewClient(false);
    setNewClientData({ name: "", vatNumber: "", email: "", city: "", address: "", assignedUserIds: [] });
    setNewContractData({
      clientId: "", title: "", type: "consulenza", startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: format(addMonths(new Date(), 12), 'yyyy-MM-dd'), items: [], clauses: [], value: 0,
      initialPayment: 0, officeNotes: "", attachments: [], adjustmentType: 'none', adjustmentPercentage: 0, paymentMethod: "bonifico"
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
    toast({ title: "Piano Rateale Generato" });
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
    let calculatedDeadline = format(addBusinessDays(new Date(), 15), 'yyyy-MM-dd');
    if (contract.startDate && isValid(parseISO(contract.startDate))) {
      calculatedDeadline = format(addBusinessDays(parseISO(contract.startDate), 15), 'yyyy-MM-dd');
    }
    setAssignDeadline(contract.endDate || calculatedDeadline);
    setAssignUsers(contract.globalAssignedToIds || []);
    setAssignChecklist(contract.globalChecklist || []);
    setLocalContractItems(contract.items || []);
    setNewChecklistItemLabel("");
    setNewSubChecklistLabel({});
    setIsAssignmentModalOpen(true);
  };

  const filteredContracts = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    const role = currentUserProfile.role; const myId = currentUserProfile.id; const managedIds = currentUserProfile.managedConsultantIds || [];
    return allJobs.filter(j => !j.id.startsWith('SCD-')).filter(contract => {
      let isVisible = role === 'superadmin' || role === 'ufficio' || (role === 'capo area' && [myId, ...managedIds].includes(contract.createdBy || "")) || contract.createdBy === myId;
      if (!isVisible) return false;
      const client = allClients.find(c => c.id === contract.clientId);
      const matchesSearch = contract.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const matchesClient = !clientFilter || (client?.name.toLowerCase().includes(clientFilter.toLowerCase()));
      const matchesCreator = creatorFilter === "all" || contract.createdBy === creatorFilter;
      const progress = Math.round(((contract.items || []).filter(i => i.status === 'completed').length / (contract.items?.length || 1)) * 100);
      let matchesProgress = true;
      if (progressFilter === 'completed') matchesProgress = progress === 100;
      else if (progressFilter === 'in_progress') matchesProgress = progress > 0 && progress < 100;
      else if (progressFilter === 'pending') matchesProgress = progress === 0;
      const residual = calculateResidual(contract);
      const isOverdue = contract.startDate && residual > 0.01 && differenceInDays(new Date(), parseISO(contract.startDate)) > 60;
      const effectiveStatus = isOverdue ? 'insoluto' : (contract.paymentStatus || 'da_incassare');
      const matchesPayment = paymentStatusFilter === "all" || effectiveStatus === paymentStatusFilter;
      const matchesDate = isWithinInterval(parseISO(contract.startDate), { 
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
                <Input placeholder="PRT-..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" value={protocolFilter} onChange={e=>setProtocolFilter(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Ragione Sociale</Label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Filtra Cliente..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" value={clientFilter} onChange={e=>setClientFilter(e.target.value)} />
              </div>
            </div>
            {isAdminOrOffice && (
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Consulente</Label>
                <Select value={creatorFilter} onValueChange={setCreatorFilter}>
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutti" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti i consulenti</SelectItem>
                    {users.filter(u => u.role !== 'ufficio').map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Andamento</Label>
              <Select value={progressFilter} onValueChange={setProgressFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutti" /></SelectTrigger>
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
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutti" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti</SelectItem>
                  <SelectItem value="saldato">Saldato</SelectItem>
                  <SelectItem value="da_incassare">Da Incassare</SelectItem>
                  <SelectItem value="pagamento_rateale">Rateale</SelectItem>
                  <SelectItem value="insoluto">Insoluto (+60gg)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => { setProtocolFilter(""); setClientFilter(""); setCreatorFilter("all"); setProgressFilter("all"); setPaymentStatusFilter("all"); }} className="text-[10px] font-black uppercase gap-2 h-10 px-4">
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
                    const progress = Math.round(((contract.items || []).filter(i => i.status === 'completed').length / (contract.items?.length || 1)) * 100);
                    const residual = calculateResidual(contract);
                    const isOverdue = contract.startDate && residual > 0.01 && differenceInDays(new Date(), parseISO(contract.startDate)) > 60;
                    return (
                      <TableRow key={contract.id} className="hover:bg-slate-50/50 transition-colors group">
                        <TableCell className="text-xs font-medium text-slate-500 pl-6">{contract.startDate}</TableCell>
                        <TableCell className="font-mono text-xs font-black text-primary uppercase">
                          {contract.id}
                          {contract.status === 'draft' && <Badge variant="outline" className="ml-2 bg-slate-50 text-[8px] font-black text-slate-400">BOZZA</Badge>}
                        </TableCell>
                        <TableCell className="font-bold text-sm text-slate-700">{allClients.find(c => c.id === contract.clientId)?.name || 'N/D'}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3 w-full max-w-[120px]">
                            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-primary" style={{width: `${progress}%`}} /></div>
                            <span className="text-[10px] font-black text-slate-500">{progress}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {contract.status === 'draft' ? (
                            <Badge variant="outline" className="bg-slate-50 text-[9px] font-black uppercase">Sospeso (Bozza)</Badge>
                          ) : isOverdue ? (
                            <Badge variant="destructive" className="bg-red-600 uppercase text-[9px] font-black flex items-center gap-1"><AlertTriangle className="h-2.5 w-2.5" /> Insoluto</Badge>
                          ) : contract.paymentStatus === 'saldato' ? (
                            <Badge className="bg-green-600 uppercase text-[9px] font-black">Saldato</Badge>
                          ) : (
                            <Badge variant="outline" className="text-blue-600 border-blue-200 uppercase text-[9px] font-black bg-blue-50">
                              {contract.paymentStatus === 'pagamento_rateale' ? 'Rateale' : 'Da Incassare'}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-black text-primary">€{contract.value.toLocaleString('it-IT')}</TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => { setViewingTab("overview"); setViewingContractId(contract.id); }}><Eye className="h-4 w-4" /></Button>
                            {contract.status !== 'draft' && !['consulente', 'capo area'].includes(currentUserProfile?.role || '') && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => { setViewingPaymentsId(contract.id); }}><Euro className="h-4 w-4" /></Button>
                            )}
                            {isAdminOrOffice && contract.status !== 'draft' && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => openAssignmentModal(contract)}><UserCog className="h-4 w-4" /></Button>
                            )}
                            {canDeleteOrArchive && activeListTab === 'active' && progress === 100 && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500" onClick={() => updateJob(contract.id, { status: 'archived' })}><Archive className="h-4 w-4" /></Button>
                            )}
                            {canDeleteOrArchive && activeListTab === 'archived' && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500" onClick={() => updateJob(contract.id, { status: 'active' })}><ArchiveRestore className="h-4 w-4" /></Button>
                            )}
                            {canDeleteOrArchive && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger>
                                <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Elimina Pratica</AlertDialogTitle><AlertDialogDescription>Sei sicuro di voler eliminare il protocollo {contract.id}?</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Annulla</AlertDialogCancel><AlertDialogAction onClick={() => deleteJob(contract.id)} className="bg-red-600">Elimina</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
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

        {/* Wizard Nuovo Contratto */}
        <Dialog open={isNewJobOpen} onOpenChange={(open) => { setIsNewJobOpen(open); if(!open) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><PlusCircle className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black">Nuova Pratica Contrattuale</DialogTitle>
                    <p className="text-[10px] font-black uppercase text-primary tracking-widest mt-1">Step {wizardStep} di 7</p>
                  </div>
                </div>
                <div className="flex gap-1.5">{[1,2,3,4,5,6,7].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= wizardStep ? "bg-primary" : "bg-slate-200")} />))}</div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-hidden flex flex-col bg-slate-50/30">
              {/* Step 1: Cliente */}
              {wizardStep === 1 && (
                <div className="flex-1 overflow-y-auto p-10 space-y-8 animate-in fade-in">
                  {!isCreatingNewClient ? (
                    <>
                      <div className="flex items-center justify-between">
                        <div className="relative flex-1 max-w-2xl">
                          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                          <Input placeholder="Cerca tra i tuoi clienti..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e => setClientSearch(e.target.value)} />
                        </div>
                        <Button variant="outline" className="h-14 rounded-2xl px-8 border-dashed border-2 font-black uppercase text-xs gap-2" onClick={() => setIsCreatingNewClient(true)}>
                          <UserPlus className="h-5 w-5" /> Cliente non in lista?
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {allClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                          <Card key={c.id} className={cn("p-6 rounded-3xl border-2 transition-all cursor-pointer hover:shadow-md", newContractData.clientId === c.id ? "border-primary bg-primary/5" : "border-transparent bg-white")} onClick={() => setNewContractData({...newContractData, clientId: c.id})}>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4"><div className={cn("p-3 rounded-2xl", newContractData.clientId === c.id ? "bg-primary text-white" : "bg-slate-100")}><Building2 className="h-6 w-6" /></div>
                                <div><p className="font-black text-slate-800 uppercase tracking-tight">{c.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{c.address}, {c.city}</p></div>
                              </div>
                              {newContractData.clientId === c.id && <CheckCircle2 className="h-6 w-6 text-primary" />}
                            </div>
                          </Card>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="max-w-4xl mx-auto space-y-8">
                      <div className="flex items-center gap-4 bg-white p-6 rounded-3xl shadow-sm border">
                        <Button variant="ghost" size="icon" onClick={() => setIsCreatingNewClient(false)} className="rounded-xl">
                          <ChevronLeft className="h-6 w-6" />
                        </Button>
                        <div>
                          <h3 className="text-2xl font-black uppercase tracking-tight">Nuova Anagrafica Rapida</h3>
                          <p className="text-xs text-muted-foreground font-medium uppercase">Registrazione completa del nuovo committente con AI</p>
                        </div>
                      </div>
                      <div className="bg-white p-10 rounded-[2.5rem] shadow-xl border-none">
                        <ClientForm formData={newClientData} setFormData={setNewClientData} hideAssignment />
                      </div>
                      <Alert className="bg-blue-50 border-none rounded-2xl">
                        <Info className="h-4 w-4 text-primary" />
                        <AlertDescription className="text-[10px] font-bold text-blue-800 uppercase">
                          Il cliente verrà associato automaticamente a te, al Superadmin e all'Ufficio per la gestione delle pratiche.
                        </AlertDescription>
                      </Alert>
                    </div>
                  )}
                </div>
              )}

              {/* Step 2: Servizi */}
              {wizardStep === 2 && (
                <div className="flex-1 flex overflow-hidden animate-in fade-in">
                  <div className="w-64 border-r bg-white flex flex-col">
                    <div className="p-4 border-b"><Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Categorie</Label></div>
                    <ScrollArea className="flex-1"><div className="p-2 space-y-1">
                      <button className={cn("w-full text-left px-4 py-3 rounded-xl text-xs font-bold uppercase transition-all flex items-center justify-between", selectedWizardCategory === 'all' ? "bg-primary text-white shadow-md" : "hover:bg-slate-50 text-slate-600")} onClick={() => { setSelectedWizardCategory('all'); setSelectedWizardSubcategory('all'); }}>Tutte le Categorie {selectedWizardCategory === 'all' && <ChevronRight className="h-3.5 w-3.5" />}</button>
                      {categories.map(cat => (
                        <button key={cat.id} className={cn("w-full text-left px-4 py-3 rounded-xl text-xs font-bold uppercase transition-all flex items-center justify-between", selectedWizardCategory === cat.name ? "bg-primary text-white shadow-md" : "hover:bg-slate-50 text-slate-600")} onClick={() => { setSelectedWizardCategory(cat.name); setSelectedWizardSubcategory('all'); }}>{cat.name} {selectedWizardCategory === cat.name && <ChevronRight className="h-3.5 w-3.5" />}</button>
                      ))}
                    </div></ScrollArea>
                  </div>
                  <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/50">
                    <div className="p-4 bg-white border-b flex flex-col gap-4">
                      <div className="flex items-center justify-between">
                        <div className="relative w-72"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Cerca servizio..." value={serviceSearch} onChange={e=>setServiceSearch(e.target.value)} className="pl-9 h-10 border-none bg-slate-50 rounded-xl" /></div>
                        <Badge variant="outline" className="bg-white font-black text-primary px-3 h-8 rounded-lg">{newContractData.items?.length || 0} SELEZIONATI</Badge>
                      </div>
                      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                        <Button variant={selectedWizardSubcategory === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory('all')} className="h-8 text-[9px] font-black uppercase rounded-full shrink-0">Tutte le Sottocategorie</Button>
                        {activeWizardCategoryObj?.subcategories.map((sub, idx) => (<Button key={idx} variant={selectedWizardSubcategory === sub ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory(sub)} className="h-8 text-[9px] font-black uppercase rounded-full shrink-0">{sub}</Button>))}
                      </div>
                    </div>
                    <ScrollArea className="flex-1 p-6"><div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                      {filteredWizardServices.map(service => {
                        const isSelected = newContractData.items?.some(i => i.serviceId === service.id);
                        return (
                          <Card key={service.id} className={cn("p-5 hover:shadow-md transition-all group border-none", isSelected ? "bg-primary text-white shadow-lg ring-2 ring-primary/20" : "bg-white text-slate-700")}>
                            <div className="flex items-center justify-between gap-4">
                              <div className="flex-1 min-w-0"><p className="font-black text-xs uppercase truncate mb-1">{service.name}</p><span className={cn("text-[9px] font-bold uppercase", isSelected ? "text-white/70" : "text-muted-foreground")}>{service.category} • {service.subcategory || "Generale"}</span></div>
                              <div className="flex items-center gap-4 shrink-0"><span className="font-black text-sm">€{service.price}</span><Button size="sm" variant={isSelected ? "secondary" : "outline"} className={cn("rounded-lg h-9 w-9 p-0", isSelected && "bg-white text-primary border-none")} onClick={() => isSelected ? handleRemoveServiceFromContract(newContractData.items!.findIndex(i => i.serviceId === service.id)) : handleAddServiceToContract(service)}>{isSelected ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}</Button></div>
                            </div>
                          </Card>
                        );
                      })}
                    </div></ScrollArea>
                  </div>
                </div>
              )}

              {/* Step 3: Configurazione */}
              {wizardStep === 3 && (
                <div className="flex-1 overflow-y-auto p-10 animate-in fade-in">
                  <div className="max-w-5xl mx-auto space-y-6">
                    {newContractData.items?.map((item, idx) => {
                      const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                      const isFormazione = serviceInfo?.category?.toLowerCase().includes('formazione');
                      
                      return (
                        <Card key={idx} className="bg-white border-none shadow-lg rounded-3xl overflow-hidden group">
                          <div className="p-8"><div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center mb-8">
                            <div className="md:col-span-5">
                              <p className="text-[10px] font-black uppercase text-primary mb-1 tracking-widest">{serviceInfo?.category} • {serviceInfo?.subcategory}</p>
                              <h4 className="font-black text-slate-800 uppercase leading-tight">{item.name}</h4>
                            </div>
                            <div className="md:col-span-2"><Label className="text-[9px] font-black uppercase text-slate-400 mb-1.5 block">Quantità</Label><Input type="number" className="h-10 text-center font-black" value={item.qty} readOnly={isFormazione} onChange={e=>!isFormazione && handleUpdateItemQty(idx, parseInt(e.target.value))} /></div>
                            <div className="md:col-span-3"><Label className="text-[9px] font-black uppercase text-slate-400 mb-1.5 block">Prezzo Unitario (€)</Label><Input type="number" className="h-10 font-black" value={item.price} onChange={e=>handleUpdateItemPrice(idx, parseFloat(e.target.value))} /></div>
                            <div className="md:col-span-2 text-right"><p className="text-[9px] font-black uppercase text-slate-400">Totale</p><p className="font-black text-primary">€{(item.price * (item.trainees?.filter(t=>!t.isFree).length || item.qty)).toLocaleString('it-IT')}</p></div>
                          </div>
                          {isFormazione && (
                            <div className="mt-6 pt-6 border-t"><Tabs defaultValue="list"><div className="flex items-center justify-between mb-4"><TabsList className="bg-slate-50"><TabsTrigger value="list" className="text-[10px] font-black uppercase">Corsisti ({item.trainees?.length || 0})</TabsTrigger><TabsTrigger value="add" className="text-[10px] font-black uppercase">Aggiungi</TabsTrigger></TabsList>
                              <div className="flex gap-2">
                                <Button variant="outline" size="sm" className="h-8 gap-2 font-black text-[9px] uppercase border-primary/20 text-primary rounded-lg" onClick={() => traineeFileInputRef.current?.click()} disabled={isScanningTrainees[idx]}>
                                  {isScanningTrainees[idx] ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Scan className="h-3.5 w-3.5" />} Scansiona Elenco AI
                                </Button>
                                <Button variant="outline" size="sm" className="h-8 gap-2 font-black text-[9px] uppercase border-primary/20 text-primary rounded-lg" onClick={() => handleOpenImportTrainees(idx)}><Import className="h-3.5 w-3.5" /> Importa da altro servizio</Button>
                                <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*" onChange={(e) => handleAiScanTrainees(e, idx)} />
                              </div></div>
                              <TabsContent value="list"><div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {item.trainees?.map((t, tIdx) => (
                                  <div key={t.id} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between border border-transparent hover:border-primary/20 transition-all">
                                    <div className="flex items-center gap-3"><div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-black text-[10px]">{tIdx + 1}</div><div><div className="flex items-center gap-2"><span className="text-xs font-black uppercase">{t.name}</span>{t.isFree && <Badge className="text-[8px] bg-green-600">OMAGGIO</Badge>}</div><span className="text-[9px] font-bold text-muted-foreground uppercase">{t.jobRole}</span>{t.email && <p className="text-[9px] font-medium text-primary lowercase">{t.email}</p>}</div></div>
                                    <div className="flex items-center gap-1">
                                      <Button variant="ghost" size="icon" className={cn("h-8 w-8", t.isFree ? "text-green-600" : "text-slate-400")} onClick={()=>handleToggleTraineeFree(idx, t.id!)} title="Segna come Omaggio"><Gift className="h-4 w-4" /></Button>
                                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={()=>handleRemoveTrainee(idx, t.id!)}><Trash2 className="h-3.5 w-3.5" /></Button>
                                    </div>
                                  </div>
                                ))}
                                {(!item.trainees || item.trainees.length === 0) && <div className="col-span-full py-10 text-center border-2 border-dashed rounded-3xl text-slate-400 font-medium italic text-sm">Nessun corsista inserito.</div>}
                              </div></TabsContent>
                              <TabsContent value="add" className="space-y-4">
                                <div className="grid grid-cols-2 gap-4"><div className="space-y-1.5"><Label className="text-[10px] font-black uppercase ml-1">Nominativo</Label><Input placeholder="Mario Rossi..." value={traineeForm.name} onChange={e=>setTraineeForm({...traineeForm, name: e.target.value})} className="h-11 rounded-xl" /></div><div className="space-y-1.5"><Label className="text-[10px] font-black uppercase ml-1">Mansione</Label><Input placeholder="Operaio..." value={traineeForm.jobRole} onChange={e=>setTraineeForm({...traineeForm, jobRole: e.target.value})} className="h-11 rounded-xl" /></div></div>
                                <div className="grid grid-cols-3 gap-4"><div className="space-y-1.5"><Label className="text-[10px] font-black uppercase ml-1">Luogo Nascita</Label><Input placeholder="Roma..." value={traineeForm.birthPlace} onChange={e=>setTraineeForm({...traineeForm, birthPlace: e.target.value})} className="h-11 rounded-xl" /></div><div className="space-y-1.5"><Label className="text-[10px] font-black uppercase ml-1">Data Nascita</Label><Input type="date" value={traineeForm.birthDate} onChange={e=>setTraineeForm({...traineeForm, birthDate: e.target.value})} className="h-11 rounded-xl" /></div><div className="space-y-1.5"><Label className="text-[10px] font-black uppercase ml-1">Telefono</Label><Input placeholder="333..." value={traineeForm.phone} onChange={e=>setTraineeForm({...traineeForm, phone: e.target.value})} className="h-11 rounded-xl" /></div></div>
                                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase ml-1">Email</Label><Input type="email" placeholder="mario.rossi@esempio.it" value={traineeForm.email} onChange={e=>setTraineeForm({...traineeForm, email: e.target.value})} className="h-11 rounded-xl" /></div>
                                <Button className="w-full h-12 rounded-xl font-black shadow-lg shadow-primary/10" onClick={()=>handleAddTrainee(idx)}>Aggiungi Corsista</Button>
                              </TabsContent>
                            </Tabs></div>
                          )}
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step 4: Allegati e Note */}
              {wizardStep === 4 && (
                <div className="flex-1 overflow-y-auto p-10 space-y-10 animate-in fade-in">
                  <div className="max-w-4xl mx-auto space-y-10">
                    <Card className="p-8 rounded-[2rem] border-none shadow-xl bg-white space-y-6">
                      <h3 className="text-xl font-black uppercase tracking-tight flex items-center gap-2"><Paperclip className="h-6 w-6 text-primary" /> Fascicolo Allegati</h3>
                      <div className="border-2 border-dashed border-slate-200 rounded-[2rem] p-10 flex flex-col items-center justify-center bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer group" onClick={() => attachmentInputRef.current?.click()}>
                        {isUploadingAttachment ? <Loader2 className="h-12 w-12 text-primary animate-spin mb-4" /> : <FilePlus className="h-12 w-12 text-slate-300 mb-4 group-hover:text-primary transition-all" />}
                        <p className="text-sm font-black text-slate-600">Seleziona documenti o trascina qui</p>
                        <p className="text-[10px] text-muted-foreground uppercase font-black mt-1">PDF, Immagini (Max 15MB)</p>
                        <input type="file" className="hidden" ref={attachmentInputRef} onChange={handleUploadAttachment} disabled={isUploadingAttachment} />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                        {newContractData.attachments?.map((file, idx) => (
                          <div key={idx} className="flex items-center justify-between p-4 bg-white rounded-2xl border shadow-sm group">
                            <div className="flex items-center gap-3"><FileText className="h-5 w-5 text-red-600" /><div className="flex flex-col"><span className="text-xs font-bold truncate max-w-[150px]">{file.name}</span><span className="text-[10px] font-black text-slate-400 uppercase">{file.size}</span></div></div>
                            <Button variant="ghost" size="icon" className="text-destructive opacity-0 group-hover:opacity-100" onClick={() => handleRemoveAttachment(idx)}><Trash2 className="h-4 w-4" /></Button>
                          </div>
                        ))}
                      </div>
                    </Card>
                    <Card className="p-8 rounded-[2rem] border-none shadow-xl bg-white space-y-4">
                      <h3 className="text-xl font-black uppercase tracking-tight flex items-center gap-2"><MessageSquare className="h-6 w-6 text-primary" /> Comunicazioni per l'Ufficio</h3>
                      <Textarea placeholder="Inserisci qui istruzioni specifiche, scadenze urgenti o note amministrative..." className="min-h-[150px] rounded-2xl border-slate-100 bg-slate-50 font-medium p-6" value={newContractData.officeNotes} onChange={e=>setNewContractData({...newContractData, officeNotes: e.target.value})} />
                    </Card>
                  </div>
                </div>
              )}

              {/* Step 5: Finanza */}
              {wizardStep === 5 && (
                <div className="flex-1 overflow-y-auto p-10 animate-in fade-in">
                  <div className="max-w-4xl mx-auto space-y-10">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <Card className="p-8 rounded-[2.5rem] border-none shadow-xl bg-white space-y-6">
                        <h3 className="text-lg font-black uppercase tracking-tight flex items-center gap-2"><Percent className="h-5 w-5 text-primary" /> Sconti & Maggiorazioni</h3>
                        <RadioGroup value={newContractData.adjustmentType} onValueChange={(v:any)=>setNewContractData({...newContractData, adjustmentType:v})} className="grid grid-cols-3 gap-4">
                          {['none', 'discount', 'surcharge'].map(t => (
                            <div key={t} className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", newContractData.adjustmentType === t ? "border-primary bg-primary/5" : "border-slate-100")} onClick={()=>setNewContractData({...newContractData, adjustmentType: t as any})}>
                              <Label className="text-[10px] font-black uppercase cursor-pointer">{t === 'none' ? 'Nessuna' : t === 'discount' ? 'Sconto' : 'Magg.'}</Label>
                            </div>
                          ))}
                        </RadioGroup>
                        {newContractData.adjustmentType !== 'none' && (
                          <div className="space-y-2 animate-in slide-in-from-top-2">
                            <Label className="text-[10px] uppercase font-black ml-1">Percentuale (%)</Label>
                            <Input type="number" value={newContractData.adjustmentPercentage} onChange={e=>setNewContractData({...newContractData, adjustmentPercentage: parseFloat(e.target.value) || 0})} className="h-12 text-lg font-black text-primary" />
                          </div>
                        )}
                        <div className="pt-4 border-t border-dashed">
                          <p className="text-[10px] font-black uppercase text-muted-foreground">Nuovo Totale Imponibile</p>
                          <p className="text-3xl font-black text-primary">€{adjustedTotal.toLocaleString('it-IT')}</p>
                        </div>
                      </Card>

                      <Card className="p-8 rounded-[2.5rem] border-none shadow-xl bg-white space-y-6">
                        <h3 className="text-lg font-black uppercase tracking-tight flex items-center gap-2"><Wallet className="h-5 w-5 text-green-600" /> Stipula & Acconto</h3>
                        <div className="space-y-2">
                          <Label className="text-[10px] uppercase font-black ml-1">Acconto Versato (€)</Label>
                          <Input type="number" value={newContractData.initialPayment} onChange={e=>setNewContractData({...newContractData, initialPayment: parseFloat(e.target.value) || 0})} className="h-12 text-xl font-black text-green-700" />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] uppercase font-black ml-1">Metodo Pagamento Acconto</Label>
                          <Select value={newContractData.paymentMethod} onValueChange={v=>setNewContractData({...newContractData, paymentMethod: v})}>
                            <SelectTrigger className="h-12 rounded-xl"><SelectValue /></SelectTrigger>
                            <SelectContent><SelectItem value="bonifico">Bonifico</SelectItem><SelectItem value="contanti">Contanti</SelectItem><SelectItem value="assegno">Assegno</SelectItem></SelectContent>
                          </Select>
                        </div>
                        <div className="flex items-center space-x-3 p-4 bg-slate-50 rounded-2xl border border-dashed mt-4">
                          <Checkbox id="plan" checked={(newContractData.installmentsCount || 0) > 1} onCheckedChange={(checked)=>setNewContractData({...newContractData, installmentsCount: checked ? 2 : 0})} />
                          <div className="flex-1"><Label htmlFor="plan" className="text-xs font-black uppercase cursor-pointer">Crea Piano Rateale</Label>
                            { (newContractData.installmentsCount || 0) > 1 && (
                              <div className="flex items-center gap-4 mt-2">
                                <Select value={(newContractData.installmentsCount || 2).toString()} onValueChange={v=>setNewContractData({...newContractData, installmentsCount: parseInt(v)})}>
                                  <SelectTrigger className="h-10 w-24"><SelectValue /></SelectTrigger>
                                  <SelectContent>{[2,3,4,5,6,8,10,12].map(n => <SelectItem key={n} value={n.toString()}>{n} Rate</SelectItem>)}</SelectContent>
                                </Select>
                                <span className="text-[10px] font-bold text-slate-500 uppercase">Mensili</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </Card>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 6: Clausole AI */}
              {wizardStep === 6 && (
                <div className="flex-1 overflow-y-auto p-10 animate-in fade-in">
                  <div className="max-w-4xl mx-auto space-y-8">
                    <div className="flex items-center justify-between">
                      <div><h3 className="text-2xl font-black uppercase tracking-tight">Clausole Contrattuali</h3><p className="text-sm text-muted-foreground font-medium">Standardizzazione legale delle condizioni di fornitura.</p></div>
                      <Button variant="outline" className="rounded-xl font-bold gap-2 h-11 shadow-sm bg-white" onClick={handleAiSuggestClauses} disabled={isSuggestingClauses}>{isSuggestingClauses ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />} Genera con AI</Button>
                    </div>
                    <div className="grid gap-4">
                      {newContractData.clauses?.map((clause, idx) => (
                        <div key={idx} className="flex gap-4 p-6 bg-white rounded-3xl shadow-sm border border-transparent hover:border-primary/20 transition-all group">
                          <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 font-black text-xs">{idx + 1}</div>
                          <Textarea value={clause} onChange={e => { const next = [...(newContractData.clauses || [])]; next[idx] = e.target.value; setNewContractData({...newContractData, clauses: next}); }} className="flex-1 border-none bg-transparent shadow-none p-0 focus-visible:ring-0 min-h-[60px] text-sm font-medium text-slate-600 leading-relaxed" />
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => { const next = [...(newContractData.clauses || [])]; next.splice(idx, 1); setNewContractData({...newContractData, clauses: next}); }}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      ))}
                      <Button variant="dashed" className="h-16 rounded-3xl border-2 border-slate-200 text-slate-400 font-bold uppercase text-[10px] tracking-widest hover:border-primary hover:text-primary transition-all" onClick={() => setNewContractData({...newContractData, clauses: [...(newContractData.clauses || []), "Nuova clausola personalizzata..."]})}><Plus className="h-4 w-4 mr-2" /> Aggiungi Clausola Manuale</Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 7: Riepilogo */}
              {wizardStep === 7 && (
                <div className="flex-1 overflow-y-auto p-10 animate-in fade-in">
                  <div className="max-w-3xl mx-auto space-y-10">
                    <div className="text-center space-y-2"><div className="inline-flex p-4 bg-green-100 text-green-600 rounded-3xl mb-2"><ShieldCheck className="h-12 w-12" /></div><h3 className="text-3xl font-black">Revisione Finale</h3><p className="text-muted-foreground font-medium">Verifica i dati prima dell'acquisizione definitiva.</p></div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Card className="p-6 rounded-3xl bg-white space-y-4 shadow-lg border-none">
                        <h4 className="text-[10px] font-black uppercase text-primary tracking-widest">Riepilogo Prestazioni</h4>
                        <div className="space-y-3">
                          {newContractData.items?.map((item, idx) => (
                            <div key={idx} className="flex justify-between items-center text-xs font-bold text-slate-600"><span>{item.qty}x {item.name}</span><span>€{(item.price * (item.trainees?.filter(t=>!t.isFree).length || item.qty)).toLocaleString('it-IT')}</span></div>
                          ))}
                          <Separator />
                          {newContractData.adjustmentPercentage! > 0 && (
                            <div className="flex justify-between items-center text-[10px] font-black text-orange-600 uppercase"><span>{newContractData.adjustmentType === 'discount' ? 'Sconto' : 'Maggiorazione'} {newContractData.adjustmentPercentage}%</span><span>{newContractData.adjustmentType === 'discount' ? '-' : '+'}€{(calculateContractValue(newContractData.items || []) * (newContractData.adjustmentPercentage! / 100)).toLocaleString('it-IT')}</span ></div>
                          )}
                          <div className="flex justify-between items-center text-lg font-black text-primary pt-2"><span>TOTALE CONTRATTO</span><span>€{adjustedTotal.toLocaleString('it-IT')}</span></div>
                        </div>
                      </Card>
                      <Card className="p-6 rounded-3xl bg-white space-y-4 shadow-lg border-none">
                        <h4 className="text-[10px] font-black uppercase text-primary tracking-widest">Dati Amministrativi</h4>
                        <div className="space-y-2">
                          <div className="flex justify-between text-xs font-bold"><span>Cliente:</span><span className="text-slate-500">{allClients.find(c=>c.id===newContractData.clientId)?.name || newClientData.name}</span></div>
                          <div className="flex justify-between text-xs font-bold"><span>Acconto:</span><span className="text-green-600">€{newContractData.initialPayment?.toLocaleString('it-IT')}</span></div>
                          <div className="flex justify-between text-xs font-bold"><span>Pagam. Rateale:</span><span>{(newContractData.installmentsCount || 0) > 1 ? `Sì (${newContractData.installmentsCount} rate)` : 'No'}</span></div>
                          <div className="flex justify-between text-xs font-bold"><span>Allegati:</span><span>{newContractData.attachments?.length || 0} file</span></div>
                        </div>
                      </Card>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <div className="flex gap-2">
                <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => wizardStep > 1 ? handleBackStep() : setIsNewJobOpen(false)}>{wizardStep === 1 ? "Annulla" : "Indietro"}</Button>
                {wizardStep >= 2 && (
                  <Button variant="outline" className="font-bold rounded-2xl h-12 px-8 gap-2 border-primary text-primary" onClick={handleSaveDraft}>
                    <Save className="h-4 w-4" /> Salva Bozza
                  </Button>
                )}
              </div>
              <Button onClick={wizardStep < 7 ? handleNextStep : handleSaveNewContract} className="bg-primary text-white font-black px-12 rounded-2xl h-14 shadow-lg shadow-primary/20 transition-all hover:scale-105 gap-2">
                {wizardStep < 7 ? "Prosegui" : "Acquisisci Contratto"} {wizardStep < 7 ? <ChevronRight className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Importa Corsisti */}
        <Dialog open={isImportTraineeModalOpen} onOpenChange={setIsImportTraineeModalOpen}>
          <DialogContent className="sm:max-w-[600px] rounded-3xl border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-6 bg-slate-50 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 text-primary rounded-xl"><Import className="h-6 w-6" /></div>
                <div>
                  <DialogTitle className="text-xl font-black">Importa Corsisti</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary">Seleziona i partecipanti dagli altri corsi</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="p-6">
              {availableTraineesToImport.length > 0 ? (
                <div className="space-y-4">
                  <p className="text-xs font-bold text-slate-500 uppercase px-1">Corsisti disponibili ({availableTraineesToImport.length})</p>
                  <ScrollArea className="h-[350px] pr-4">
                    <div className="grid gap-2">
                      {availableTraineesToImport.map((trainee, tIdx) => (
                        <div key={tIdx} className={cn(
                          "flex items-center space-x-3 p-4 rounded-2xl border transition-all cursor-pointer",
                          selectedTraineesToImport.some(s => s.name === trainee.name) ? "bg-primary/5 border-primary shadow-sm" : "bg-white hover:bg-slate-50"
                        )} onClick={() => {
                          if (selectedTraineesToImport.some(s => s.name === trainee.name)) {
                            setSelectedTraineesToImport(selectedTraineesToImport.filter(s => s.name !== trainee.name));
                          } else {
                            setSelectedTraineesToImport([...selectedTraineesToImport, trainee]);
                          }
                        }}>
                          <Checkbox checked={selectedTraineesToImport.some(s => s.name === trainee.name)} />
                          <div className="flex-1">
                            <p className="text-sm font-black uppercase text-slate-800">{trainee.name}</p>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase">{trainee.jobRole} • {trainee.birthPlace}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              ) : (
                <div className="py-12 text-center flex flex-col items-center gap-4">
                  <div className="p-4 bg-slate-50 rounded-full"><Users className="h-10 w-10 text-slate-300" /></div>
                  <p className="text-sm font-bold text-slate-400 italic">Nessun corsista nuovo da importare dagli altri corsi.</p>
                </div>
              )}
            </div>
            <DialogFooter className="p-6 bg-slate-50 border-t flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setIsImportTraineeModalOpen(false)} className="font-bold">Annulla</Button>
              <Button onClick={handleConfirmImportTrainees} disabled={selectedTraineesToImport.length === 0} className="font-black px-10 rounded-xl shadow-lg">Importa {selectedTraineesToImport.length} Selezionati</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Incassi */}
        <Dialog open={!!viewingPaymentsId} onOpenChange={(open) => !open && setViewingPaymentsId(null)}>
          <DialogContent className="sm:max-w-[900px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4"><div className="p-3 bg-green-600 text-white rounded-2xl shadow-sm"><Euro className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Riepilogo Contabile</DialogTitle><DialogDescription className="font-bold text-[10px] uppercase text-green-600 tracking-widest">Protocollo: {viewingPaymentsId}</DialogDescription></div></div>
                <div className="flex gap-2">{isAdminOrOffice && (<Button onClick={() => setIsRegisterPaymentOpen(true)} className="gap-2 rounded-xl bg-green-600 hover:bg-green-700"><Banknote className="h-4 w-4" /> Registra Incasso</Button>)}{isAdminOrOffice && !viewingPayments?.installments?.length && residualAmount > 0 && (<Button variant="outline" onClick={() => setIsInstallmentPlanOpen(true)} className="gap-2 rounded-xl border-green-200 text-green-700"><Calculator className="h-4 w-4" /> Genera Piano Rate</Button>)}</div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 bg-slate-50/30">
              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <Card className="bg-white p-6 border-none shadow-sm rounded-2xl"><Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Valore Totale</Label><p className="text-2xl font-black text-primary mt-1">€{viewingPayments?.value.toLocaleString('it-IT')}</p></Card>
                  <Card className="bg-white p-6 border-none shadow-sm rounded-2xl"><Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Acconto Iniziale</Label><p className="text-2xl font-black text-slate-700 mt-1">€{viewingPayments?.initialPayment?.toLocaleString('it-IT') || '0'}</p></Card>
                  <Card className="bg-white p-6 border-none shadow-sm rounded-2xl"><Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Totale Incassato</Label><p className="text-2xl font-black text-green-600 mt-1">€{((viewingPayments?.value || 0) - residualAmount).toLocaleString('it-IT')}</p></Card>
                  <Card className={cn("p-6 border-none shadow-sm rounded-2xl", residualAmount > 0 ? "bg-red-50 text-red-900" : "bg-green-50 text-green-900")}><Label className="text-[10px] font-black uppercase tracking-widest opacity-60">Residuo a Saldo</Label><p className="text-2xl font-black mt-1">€{residualAmount.toLocaleString('it-IT')}</p></Card>
                </div>
                <Tabs defaultValue="payments" className="w-full">
                  <TabsList className="bg-white border p-1 rounded-xl mb-6"><TabsTrigger value="payments" className="font-bold gap-2"><CreditCard className="h-4 w-4" /> Registre Incassi</TabsTrigger><TabsTrigger value="installments" className="font-bold gap-2"><History className="h-4 w-4" /> Piano Scadenze</TabsTrigger></TabsList>
                  <TabsContent value="payments" className="m-0 space-y-4">
                    <Card className="bg-white border-none shadow-sm overflow-hidden rounded-2xl"><Table><TableHeader><TableRow className="bg-slate-50"><TableHead className="font-bold text-[10px] uppercase">Data</TableHead><TableHead className="font-bold text-[10px] uppercase">Metodo</TableHead><TableHead className="font-bold text-[10px] uppercase text-right">Importo</TableHead><TableHead className="text-right"></TableHead></TableRow></TableHeader><TableBody>{viewingPayments?.payments?.map((p) => (<TableRow key={p.id}><TableCell className="text-xs font-bold">{p.date}</TableCell><TableCell className="text-xs font-medium uppercase text-slate-500">{p.method}</TableCell><TableCell className="text-right text-xs font-black text-green-600">€{p.amount.toLocaleString('it-IT')}</TableCell><TableCell className="text-right">{isAdminOrOffice && (<Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemovePayment(p.id)}><Trash2 className="h-4 w-4" /></Button>)}</TableCell></TableRow>))}{!viewingPayments?.payments?.length && (<TableRow><TableCell colSpan={4} className="h-24 text-center text-slate-400 italic">Nessun incasso registrato.</TableCell></TableRow>)}</TableBody></Table></Card>
                  </TabsContent>
                  <TabsContent value="installments" className="m-0 space-y-4">
                    {viewingPayments?.installments?.length ? (<Card className="bg-white border-none shadow-sm overflow-hidden rounded-2xl"><div className="p-4 bg-slate-50 flex items-center justify-between border-b"><h4 className="text-xs font-black uppercase text-slate-600">Dettaglio Rate</h4>{isAdminOrOffice && (<Button variant="ghost" size="sm" className="text-destructive font-bold h-8 gap-2" onClick={handleRemovePlan}><Trash2 className="h-3.5 w-3.5" /> Elimina Piano</Button>)}</div><Table><TableHeader><TableRow><TableHead className="font-bold text-[10px] uppercase pl-6">Data</TableHead><TableHead className="font-bold text-[10px] uppercase">Importo</TableHead><TableHead className="font-bold text-[10px] uppercase">Pagam.</TableHead><TableHead className="font-bold text-[10px] uppercase">Stato</TableHead><TableHead className="text-right pr-6"></TableHead></TableRow></TableHeader><TableBody>{viewingPayments.installments.map((inst, i) => (<TableRow key={i}><TableCell className="pl-6 text-xs font-bold">{inst.date}</TableCell><TableCell className="text-xs font-black">€{inst.amount.toLocaleString('it-IT')}</TableCell><TableCell className="text-xs text-slate-500 font-medium">{inst.paidDate || "—"}</TableCell><TableCell>{inst.paid ? <Badge className="bg-green-600 uppercase text-[8px] font-black">Saldato</Badge> : <Badge variant="outline" className="text-blue-600 border-blue-200 uppercase text-[8px] font-black bg-blue-50">In Attesa</Badge>}</TableCell><TableCell className="text-right pr-6">{isAdminOrOffice && !inst.paid && (<Button variant="outline" size="sm" className="h-8 gap-2 border-green-200 text-green-700 font-bold" onClick={() => setConfirmPaymentDate({ open: true, instIdx: i, date: format(new Date(), 'yyyy-MM-dd') })}><Check className="h-3.5 w-3.5" /> Salda</Button>)}</TableCell></TableRow>))}</TableBody></Table></Card>) : (<Alert className="bg-white border-none shadow-sm rounded-2xl"><Info className="h-4 w-4 text-primary" /><AlertDescription className="text-xs font-medium text-slate-600">Nessun piano rateale attivo.</AlertDescription></Alert>)}
                  </TabsContent>
                </Tabs>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" onClick={()=>setViewingPaymentsId(null)} className="font-black text-xs uppercase rounded-xl h-11 px-8">Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Visualizzazione unified */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4"><div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><FileText className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">{viewingContract?.id}</DialogTitle><DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest">Anteprima Documentale</DialogDescription></div></div>
                <div className="flex gap-2"><Button variant="outline" size="sm" className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm bg-white" onClick={() => viewingContract && downloadPdf('contract-preview-container', `Contratto_${viewingContract.id}.pdf`)}><FileDown className="h-4 w-4" /> PDF Contratto</Button></div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <Tabs value={viewingTab} onValueChange={setViewingTab} className="flex-1 flex flex-col">
                <div className="px-8 border-b bg-white">
                  <TabsList className="bg-transparent border-none p-0 h-14">
                    <TabsTrigger value="overview" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold">Panoramica</TabsTrigger>
                    <TabsTrigger value="attachments" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold flex gap-2">Note & Allegati <Badge variant="secondary" className="text-[9px]">{viewingContract?.attachments?.length || 0}</Badge></TabsTrigger>
                  </TabsList>
                </div>
                <div className="flex-1 overflow-y-auto p-8 bg-slate-50/30">
                  <TabsContent value="overview" className="m-0">
                    <div id="contract-preview-container" className="bg-white p-12 shadow-sm rounded-2xl max-w-4xl mx-auto min-h-[1000px] border border-slate-200">
                      <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                        <div className="space-y-2">{logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2><p className="text-[10px] font-bold text-slate-500">Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)</p></div>
                        <div className="text-right"><h1 className="text-3xl font-black uppercase text-slate-900">Protocollo d'Intesa</h1><p className="text-sm font-black text-primary">ID: {viewingContract?.id}</p><p className="text-[10px] font-bold text-slate-400">Data Stipula: {viewingContract?.startDate}</p></div>
                      </div>
                      <div className="space-y-8">
                        <div><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 mb-4">Committente</h3><p className="text-lg font-black text-slate-800">{allClients.find(c=>c.id===viewingContract?.clientId)?.name}</p></div>
                        <div><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 mb-4">Oggetto della Fornitura</h3>
                          <Table className="border rounded-lg overflow-hidden">
                            <TableHeader><TableRow className="bg-slate-50"><TableHead className="font-bold text-[10px]">PRESTAZIONE</TableHead><TableHead className="text-right font-bold text-[10px]">VALORE</TableHead></TableRow></TableHeader>
                            <TableBody>
                              {viewingContract?.items?.map((item, i) => (<TableRow key={i}><TableCell className="text-xs font-medium">{item.qty}x {item.name}</TableCell><TableCell className="text-right text-xs font-bold">€{(item.price * (item.trainees?.filter(t=>!t.isFree).length || item.qty)).toLocaleString('it-IT')}</TableCell></TableRow>))}
                              {viewingContract?.adjustmentPercentage! > 0 && (<TableRow className="bg-orange-50/30"><TableCell className="text-[10px] font-black uppercase text-orange-600">{viewingContract?.adjustmentType === 'discount' ? 'Sconto Applicato' : 'Maggiorazione'} {viewingContract?.adjustmentPercentage}%</TableCell><TableCell className="text-right text-[10px] font-black text-orange-600">{viewingContract?.adjustmentType === 'discount' ? '-' : '+'}€{(calculateContractValue(viewingContract?.items || []) * (viewingContract?.adjustmentPercentage! / 100)).toLocaleString('it-IT')}</TableCell></TableRow>)}
                              <TableRow className="bg-primary/5"><TableCell className="font-black text-primary">VALORE TOTALE CONTRATTUALE</TableCell><TableCell className="text-right font-black text-primary">€{viewingContract?.value?.toLocaleString('it-IT')}</TableCell></TableRow>
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                  <TabsContent value="attachments" className="m-0 space-y-8">
                    <Card className="border-none shadow-sm p-6 bg-white rounded-2xl"><h3 className="text-sm font-black uppercase text-primary mb-4 flex items-center gap-2"><Info className="h-4 w-4" /> Note dell'Ufficio Tecnico</h3><div className="p-4 bg-slate-50 rounded-xl text-sm font-medium text-slate-600 whitespace-pre-wrap italic border border-slate-100">{viewingContract?.officeNotes || "Nessuna nota tecnica inserita."}</div></Card>
                    <Card className="border-none shadow-sm p-6 bg-white rounded-2xl"><h3 className="text-sm font-black uppercase text-primary mb-4 flex items-center gap-2"><Paperclip className="h-4 w-4" /> Fascicolo Allegati Digitali</h3><div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {viewingContract?.attachments?.map((file, idx) => (
                        <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100 group"><div className="flex items-center gap-3"><div className="p-2 bg-white rounded-lg shadow-sm text-red-600"><FileText className="h-5 w-5" /></div><div className="flex flex-col"><span className="text-xs font-bold text-slate-700 truncate max-w-[200px]">{file.name}</span><span className="text-[10px] font-black uppercase text-slate-400">{file.size}</span></div></div><div className="flex gap-1"><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => window.open(file.url, '_blank')}><Eye className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" asChild><a href={file.url} download={file.name}><Download className="h-4 w-4" /></a></Button></div></div>
                      ))}
                      {!viewingContract?.attachments?.length && <p className="col-span-full py-10 text-center text-xs text-muted-foreground italic border-2 border-dashed rounded-2xl">Nessun file allegato a questa pratica.</p>}
                    </div></Card>
                  </TabsContent>
                </div>
              </Tabs>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between"><Button variant="ghost" onClick={()=>setViewingContractId(null)} className="font-bold">Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
