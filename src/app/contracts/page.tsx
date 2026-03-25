
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Plus, 
  Search, 
  Check, 
  Trash2, 
  Eye, 
  Upload, 
  Building2, 
  Briefcase, 
  X, 
  Loader2, 
  Printer, 
  Download,
  FileText, 
  Paperclip, 
  ChevronRight, 
  CheckCircle2, 
  Mail,
  PlusCircle,
  ChevronLeft,
  Users,
  History,
  Calendar,
  Phone,
  MessageSquare,
  Euro,
  Edit2,
  UserPlus,
  AlertTriangle,
  Percent,
  Import,
  Save,
  PenTool,
  Scan,
  RefreshCw,
  Link2,
  ArrowRight,
  ClipboardList,
  Banknote,
  Copy,
  UserCheck,
  Layers,
  CheckCircle,
  Clock,
  ListTodo,
  ChevronsLeft,
  ChevronsRight,
  Info,
  Archive,
  Pencil,
  Tag,
  Wallet,
  FileBadge
} from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, addMonths, addDays, differenceInDays, startOfMonth, endOfMonth, isWithinInterval, startOfDay, endOfDay, isValid } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Contract, Client, TraineeInfo, ContractLineItem, Service, Installment, PaymentEntry, PaymentStatus, OperationalChecklistItem, User, Quote } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useQuotes } from "@/lib/contexts/QuotesContext";
import { useUser, useStorage } from "@/firebase";
import { cn } from "@/lib/utils";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { uploadFileToStorage } from "@/lib/storage-utils";
import ClientForm from "@/components/clients/ClientForm";

const IBAN_CHEMICHAL = "IT26T0542441990000000155732";

const DEFAULT_GLOBAL_CHECKLIST: OperationalChecklistItem[] = [
  { id: 'chk-1', label: "Verifica coerenza dati anagrafici e fiscali", completed: false },
  { id: 'chk-2', label: "Controllo allegati e documentazione tecnica", completed: false },
  { id: 'chk-3', label: "Generazione e invio fattura acconto (se previsto)", completed: false },
  { id: 'chk-4', label: "Pianificazione interventi nello scadenzario", completed: false },
  { id: 'chk-5', label: "Consegna pratica al tecnico incaricato", completed: false },
];

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob, deleteJob } = useJobs();
  const { clients: allClients, addClient } = useClients();
  const { users: allUsers } = useUsers();
  const { services: catalogServices, categories } = useServices();
  const { addNotification } = useNotifications();
  const { quotes, updateQuote } = useQuotes();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  
  // Filters State
  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  
  const [activeListTab, setActiveListTab] = useState<"active" | "drafts" | "archived">("active");
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [viewingPaymentsId, setViewingPaymentsId] = useState<string | null>(null);
  const [viewingOperationalId, setViewingOperationalId] = useState<string | null>(null);

  // States for operational management
  const [newGlobalCheckItem, setNewGlobalCheckItem] = useState("");
  const [editingCheckId, setEditingCheckId] = useState<string | null>(null);
  const [editingCheckValue, setEditingCheckValue] = useState("");
  const [newServiceCheckItem, setNewServiceCheckItem] = useState<Record<number, string>>({});

  const calculateBusinessDeadline = (startDateStr?: string) => {
    if (!startDateStr) return format(addDays(new Date(), 15), 'yyyy-MM-dd');
    try {
      let date = parseISO(startDateStr);
      if (!isValid(date)) return format(addDays(new Date(), 15), 'yyyy-MM-dd');
      let count = 0;
      while (count < 15) {
        date = addDays(date, 1);
        if (date.getDay() !== 0 && date.getDay() !== 6) {
          count++;
        }
      }
      return format(date, 'yyyy-MM-dd');
    } catch (e) {
      return format(addDays(new Date(), 15), 'yyyy-MM-dd');
    }
  };

  // Wizard State
  const [wizardStep, setStep] = useState(1);
  const [isCreatingNewClient, setIsCreatingNewClient] = useState(false);
  const [showQuoteSearch, setShowQuoteSearch] = useState(false);
  const [quoteSearch, setQuoteSearch] = useState("");
  const [newClientData, setNewClientData] = useState<Partial<Client>>({ name: "", vatNumber: "", email: "", city: "", address: "", assignedUserIds: [] });
  const [newContractData, setNewContractData] = useState<Partial<Contract>>({
    clientId: "",
    title: "",
    type: "consulenza",
    startDate: format(new Date(), 'yyyy-MM-dd'),
    technicalDeadline: calculateBusinessDeadline(format(new Date(), 'yyyy-MM-dd')),
    items: [],
    clauses: [],
    value: 0,
    initialPayment: 0,
    officeNotes: "",
    attachments: [],
    adjustmentType: 'none',
    adjustmentPercentage: 0,
    paymentMethod: "bonifico",
    paymentProofName: "",
    installmentsCount: 1,
    globalAssignedToIds: []
  });

  // Signature States
  const [signatureMethod, setSignatureMethod] = useState<'grafica' | 'otp' | 'email_otp'>('grafica');
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [randomOtp, setRandomOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [clientSearch, setClientSearch] = useState("");
  const [selectedWizardCategory, setSelectedWizardCategory] = useState<string>("all");
  const [selectedWizardSubcategory, setSelectedWizardSubcategory] = useState<string>("all");

  const [isImportTraineeModalOpen, setIsImportTraineeModalOpen] = useState(false);
  const [targetTraineeItemIdx, setTargetTraineeItemIdx] = useState<number | null>(null);
  const [selectedImportTraineeIds, setSelectedImportTraineeIds] = useState<string[]>([]);

  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  const [newPaymentAmount, setNewPaymentAmount] = useState<string>("");
  const [newPaymentDate, setNewPaymentDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [newPaymentMethod, setNewPaymentMethod] = useState<string>("bonifico");
  const [newPaymentNote, setNewPaymentNote] = useState<string>("");
  
  const [postInstallmentsCount, setPostInstallmentsCount] = useState<string>("3");
  const [newPlanStartDate, setNewPlanStartDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  
  const [isConfirmingInstallmentOpen, setIsConfirmingInstallmentOpen] = useState(false);
  const [targetInstallmentIdx, setTargetInstallmentIdx] = useState<number | null>(null);
  const [installmentCollectionDate, setInstallmentCollectionDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));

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
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return allUsers.find(u => u.id === authUser.uid) || allUsers.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, allUsers]);

  const isAdminOrOffice = useMemo(() => currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio', [currentUserProfile]);
  const isCapoArea = useMemo(() => currentUserProfile?.role === 'capo area', [currentUserProfile]);

  // Clients accessible for search in Step 1
  const accessibleClientsForSearch = useMemo(() => {
    if (!currentUserProfile) return [];
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    if (role === 'superadmin' || role === 'ufficio') {
      return allClients;
    } else if (role === 'capo area') {
      const myTeamIds = [myId, ...managedIds];
      return allClients.filter(c => (c.assignedUserIds || []).some(id => myTeamIds.includes(id)));
    } else {
      return allClients.filter(c => (c.assignedUserIds || []).includes(myId));
    }
  }, [allClients, currentUserProfile]);

  // Quotes accessible for search
  const accessibleQuotes = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    if (isAdminOrOffice) return quotes;
    return quotes.filter(q => q.createdBy === currentUserProfile.id);
  }, [quotes, currentUserProfile, isMounted, isAdminOrOffice]);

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

  const vatAmount = useMemo(() => adjustedTotal * 0.22, [adjustedTotal]);
  const grandTotal = useMemo(() => adjustedTotal + vatAmount, [adjustedTotal, vatAmount]);

  const filteredJobs = useMemo(() => {
    if (!isMounted || !currentUserProfile) return [];
    
    let baseJobs = allJobs;
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    if (role === 'superadmin' || role === 'ufficio') {
      baseJobs = allJobs;
    } else if (role === 'capo area') {
      const teamIds = [myId, ...managedIds];
      baseJobs = allJobs.filter(j => teamIds.includes(j.createdBy || ""));
    } else {
      baseJobs = allJobs.filter(j => j.createdBy === myId);
    }

    baseJobs = baseJobs.filter(j => j.status !== 'scheduled');
    if (activeListTab === 'active') {
      baseJobs = baseJobs.filter(j => j.status === 'active');
    } else if (activeListTab === 'drafts') {
      baseJobs = baseJobs.filter(j => j.status === 'draft');
    } else {
      baseJobs = baseJobs.filter(j => j.status === 'archived');
    }

    return baseJobs.filter(j => {
      const client = allClients.find(c => c.id === j.clientId);
      const matchesProtocol = !protocolFilter || j.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const matchesClient = !clientFilter || client?.name.toLowerCase().includes(clientFilter.toLowerCase());
      const matchesCreator = creatorFilter === "all" || j.createdBy === creatorFilter;
      
      const totalCollected = (j.initialPayment || 0) + 
                             (j.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                             (j.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
      const totalDue = j.value + (j.value * 0.22);
      const residual = Math.max(0, totalDue - totalCollected);

      let matchesPayment = paymentStatusFilter === "all" || j.paymentStatus === paymentStatusFilter;
      if (paymentStatusFilter === 'insoluto') {
        const daysPassed = differenceInDays(new Date(), parseISO(j.startDate));
        matchesPayment = residual > 0.01 && daysPassed > 60;
      } else if (paymentStatusFilter === 'saldato') {
        matchesPayment = residual < 0.01;
      } else if (paymentStatusFilter === 'da_incassare') {
        matchesPayment = residual > 0.01;
      }

      let matchesDate = true;
      if (dateFrom || dateTo) {
        const jDate = parseISO(j.startDate);
        const start = dateFrom ? startOfDay(parseISO(dateFrom)) : startOfDay(new Date(0));
        const end = dateTo ? endOfDay(parseISO(dateTo)) : endOfDay(new Date(8640000000000000));
        matchesDate = isWithinInterval(jDate, { start, end });
      }

      return matchesProtocol && matchesClient && matchesCreator && matchesPayment && matchesDate;
    }).sort((a, b) => b.id.localeCompare(a.id));
  }, [allJobs, allClients, isMounted, protocolFilter, clientFilter, creatorFilter, paymentStatusFilter, dateFrom, dateTo, activeListTab, currentUserProfile]);

  const availableConsultantsForFilter = useMemo(() => {
    if (!currentUserProfile) return [];
    if (isAdminOrOffice) return allUsers.filter(u => u.role !== 'ufficio');
    if (isCapoArea) {
      const teamIds = [currentUserProfile.id, ...(currentUserProfile.managedConsultantIds || [])];
      return allUsers.filter(u => teamIds.includes(u.id));
    }
    return [];
  }, [allUsers, currentUserProfile, isAdminOrOffice, isCapoArea]);

  const wizardInstallments = useMemo(() => {
    if (!newContractData.installmentsCount || newContractData.installmentsCount <= 1) return [];
    const residual = grandTotal - (newContractData.initialPayment || 0);
    const amountPerInst = parseFloat((residual / newContractData.installmentsCount).toFixed(2));
    const list: Installment[] = [];
    let currentStartDate = parseISO(newContractData.startDate || format(new Date(), 'yyyy-MM-dd'));
    for (let i = 0; i < newContractData.installmentsCount; i++) {
      list.push({
        date: format(currentStartDate, 'dd/MM/yyyy'),
        amount: i === newContractData.installmentsCount - 1 ? residual - (amountPerInst * (newContractData.installmentsCount - 1)) : amountPerInst,
        paid: false
      });
      currentStartDate = addMonths(currentStartDate, 1);
    }
    return list;
  }, [newContractData.installmentsCount, newContractData.initialPayment, grandTotal, newContractData.startDate]);

  const allAvailableTrainees = useMemo(() => {
    const list: TraineeInfo[] = [];
    const seenKeys = new Set<string>();
    
    newContractData.items?.forEach((item) => {
      item.trainees?.forEach(t => {
        const key = `${t.name}-${t.birthDate}`;
        if (!seenKeys.has(key)) {
          list.push(t);
          seenKeys.add(key);
        }
      });
    });
    return list;
  }, [newContractData.items]);

  const handleNextStep = () => {
    if (wizardStep === 1) {
      if (isCreatingNewClient) {
        if (!newClientData.name || !newClientData.vatNumber || !newClientData.email) {
          toast({ title: "Attenzione", description: "Compila i dati obbligatori del nuovo cliente.", variant: "destructive" });
          return;
        }
        const assignedIds = [currentUserProfile!.id];
        const cId = `CLI-${Date.now()}`;
        const newClient: Client = { ...newClientData, id: cId, assignedUserIds: assignedIds, createdAt: new Date().toISOString(), isArchived: false, documents: [], isLegalSameAsOperating: true } as Client;
        addClient(newClient);
        setNewContractData({ ...newContractData, clientId: cId });
        setIsCreatingNewClient(false);
      } else if (!newContractData.clientId) {
        toast({ title: "Attenzione", description: "Seleziona un cliente o importa da un preventivo.", variant: "destructive" });
        return;
      }
    }
    if (wizardStep === 2 && (!newContractData.items || newContractData.items.length === 0)) {
      toast({ title: "Attenzione", description: "Seleziona almeno un servizio.", variant: "destructive" });
      return;
    }
    setStep(prev => prev + 1);
  };

  const handleBackStep = () => {
    if (wizardStep === 1 && isCreatingNewClient) {
      setIsCreatingNewClient(false);
    } else {
      setStep(prev => Math.max(1, prev - 1));
    }
  };

  const resetWizard = () => {
    setStep(1);
    setClientSearch("");
    setQuoteSearch("");
    setIsCreatingNewClient(false);
    setShowQuoteSearch(false);
    setEditingJobId(null);
    const nowStr = format(new Date(), 'yyyy-MM-dd');
    setNewContractData({ 
      clientId: "", title: "", type: "consulenza", 
      startDate: nowStr, 
      technicalDeadline: calculateBusinessDeadline(nowStr),
      items: [], attachments: [], adjustmentType: 'none', adjustmentPercentage: 0, paymentMethod: "bonifico", 
      initialPayment: 0, installmentsCount: 1, globalAssignedToIds: []
    });
    setSignatureMethod('grafica');
    setHasSignature(false);
    setOtpSent(false);
    setEnteredOtp("");
    setSelectedWizardCategory("all");
    setSelectedWizardSubcategory("all");
  };

  const handleImportQuote = (quote: Quote) => {
    let finalClientId = quote.clientId;
    
    // 1. Verifica se il cliente esiste già
    const existingClient = allClients.find(c => c.id === quote.clientId || (c.vatNumber === quote.vatNumber && quote.vatNumber));
    
    if (existingClient) {
      finalClientId = existingClient.id;
    } else {
      // 2. Crea nuovo cliente se non esiste
      const newId = `CLI-${Date.now()}`;
      const newClient: Client = {
        id: newId,
        name: quote.clientName,
        vatNumber: quote.vatNumber || "",
        email: quote.email || "",
        phone: quote.phone || "",
        address: quote.address || "",
        city: quote.city || "",
        province: (quote.province || "").toUpperCase().substring(0, 2),
        isLegalSameAsOperating: true,
        assignedUserIds: [currentUserProfile!.id],
        contractIds: [],
        documents: [],
        isArchived: false,
        createdAt: new Date().toISOString()
      } as Client;
      addClient(JSON.parse(JSON.stringify(newClient)));
      finalClientId = newId;
      toast({ title: "Nuovo Cliente Creato", description: `Anagrafica ${quote.clientName} generata dal preventivo.` });
    }

    // 3. Prepara dati contratto
    const nowStr = format(new Date(), 'yyyy-MM-dd');
    setNewContractData({
      ...newContractData,
      clientId: finalClientId,
      startDate: nowStr,
      technicalDeadline: calculateBusinessDeadline(nowStr),
      items: quote.items.map(item => ({
        ...item,
        status: 'pending',
        trainees: item.trainees || [],
        operationalChecklist: item.operationalChecklist || []
      })),
      adjustmentType: quote.adjustmentType || 'none',
      adjustmentPercentage: quote.adjustmentPercentage || 0,
      officeNotes: `Importato da preventivo ${quote.id}. ${quote.notes || ""}`,
      value: quote.value
    });

    // 4. Marca preventivo come convertito
    updateQuote(quote.id, { status: 'converted' });

    // 5. Salta allo step 3 per la configurazione finale (visto che i servizi sono già stati scelti)
    setStep(3);
    setShowQuoteSearch(false);
    toast({ title: "Preventivo Importato", description: `Caricate ${quote.items.length} prestazioni.` });
  };

  const handleEditDraft = (job: Contract) => {
    setEditingJobId(job.id);
    setNewContractData({ ...job });
    setStep(1);
    setIsNewJobOpen(true);
  };

  const handleEditContract = (job: Contract) => {
    setEditingJobId(job.id);
    setNewContractData({ ...job });
    setStep(1);
    setIsNewJobOpen(true);
  };

  const handleAddTrainee = (itemIdx: number) => {
    if (!traineeForm.name) return;
    const nextItems = [...(newContractData.items || [])];
    const item = nextItems[itemIdx];
    const newTrainee = { ...traineeForm, id: `TRN-${Date.now()}` };
    const updatedTrainees = [...(item.trainees || []), newTrainee];
    nextItems[itemIdx] = { ...item, trainees: updatedTrainees, qty: updatedTrainees.length };
    setNewContractData({ ...newContractData, items: nextItems });
    setTraineeForm({ name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false });
  };

  const handleImportTrainees = () => {
    if (targetTraineeItemIdx === null || selectedImportTraineeIds.length === 0) return;
    
    const nextItems = [...(newContractData.items || [])];
    const targetItem = nextItems[targetTraineeItemIdx];
    const existingTrainees = targetItem.trainees || [];
    
    const traineesToAdd = allAvailableTrainees.filter(t => 
      selectedImportTraineeIds.includes(t.id!) && 
      !existingTrainees.some(ext => ext.name === t.name && ext.birthDate === t.birthDate)
    ).map(t => ({ ...t, id: `TRN-${Date.now()}-${Math.random()}` }));

    nextItems[targetTraineeItemIdx] = {
      ...targetItem,
      trainees: [...existingTrainees, ...traineesToAdd],
      qty: existingTrainees.length + traineesToAdd.length
    };

    setNewContractData({ ...newContractData, items: nextItems });
    setIsImportTraineeModalOpen(false);
    setSelectedImportTraineeIds([]);
    toast({ title: "Corsisti Importati", description: `Aggiunti ${traineesToAdd.length} corsisti alla lavorazione.` });
  };

  const handleSaveContract = (status: 'active' | 'draft') => {
    if (!currentUserProfile) return;
    
    let finalSignature: any = null;
    if (signatureMethod === 'grafica') {
      const canvas = canvasRef.current;
      if (canvas && hasSignature) {
        finalSignature = { 
          method: 'grafica', 
          data: canvas.toDataURL('image/png') 
        };
      }
    } else if (signatureMethod === 'otp' || signatureMethod === 'email_otp') {
      if (enteredOtp === randomOtp) {
        finalSignature = { 
          method: signatureMethod, 
          otpDetails: { 
            code: randomOtp, 
            timestamp: new Date().toISOString() 
          } 
        };
      }
    }

    const finalContract: Contract = {
      ...newContractData,
      id: editingJobId || `PRT-${format(new Date(), 'yyyy')}-${(allJobs.length + 1).toString().padStart(4, '0')}`,
      status: status,
      value: adjustedTotal,
      technicalDeadline: newContractData.technicalDeadline || calculateBusinessDeadline(newContractData.startDate),
      createdBy: newContractData.createdBy || currentUserProfile.id,
      paymentStatus: status === 'draft' ? 'non_saldato' : ((newContractData.initialPayment || 0) >= grandTotal ? 'saldato' : (wizardInstallments.length > 0 ? 'pagamento_rateale' : 'da_incassare')),
      installments: wizardInstallments,
      signature: finalSignature || newContractData.signature || null,
      globalStatus: newContractData.globalStatus || 'pending',
      globalChecklist: newContractData.globalChecklist && newContractData.globalChecklist.length > 0 
        ? newContractData.globalChecklist 
        : DEFAULT_GLOBAL_CHECKLIST,
      globalAssignedToIds: newContractData.globalAssignedToIds || []
    } as Contract;

    const dataToSave = JSON.parse(JSON.stringify(finalContract));

    if (editingJobId) {
      updateJob(editingJobId, dataToSave);
    } else {
      addJob(dataToSave);
    }

    setIsNewJobOpen(false);
    resetWizard();
    toast({ title: status === 'active' ? "Contratto Acquisito" : "Bozza Salvata" });
  };

  const handleSendOtp = (method: 'otp' | 'email_otp') => {
    const client = allClients.find(c => c.id === newContractData.clientId);
    if (!client) return;

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomOtp(code);
    setOtpSent(true);

    const messageText = `Gentile cliente il codice per la validazione della lavorazione contratto é: ${code}`;

    if (method === 'otp') {
      const url = `https://wa.me/${client.phone.replace(/\s+/g, '')}?text=${encodeURIComponent(messageText)}`;
      window.open(url, '_blank');
    } else {
      window.location.href = `mailto:${client.email}?subject=Codice Validazione&body=${encodeURIComponent(messageText)}`;
    }
  };

  const startDrawing = (e: any) => { setIsDrawing(true); draw(e); };
  const draw = (e: any) => {
    if (!isDrawing || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#000';
    ctx.lineTo(x, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); setHasSignature(true);
  };

  const selectedViewContract = useMemo(() => allJobs.find(j => j.id === viewingContractId), [allJobs, viewingContractId]);
  const selectedPaymentContract = useMemo(() => allJobs.find(j => j.id === viewingPaymentsId), [allJobs, viewingPaymentsId]);
  const selectedOperationalContract = useMemo(() => allJobs.find(j => j.id === viewingOperationalId), [allJobs, viewingOperationalId]);

  const financialSummary = useMemo(() => {
    if (!selectedPaymentContract && !selectedOperationalContract) return null;
    const contract = selectedPaymentContract || selectedOperationalContract;
    if (!contract) return null;

    const totalLordo = contract.value + (contract.value * 0.22);
    const totalCollected = (contract.initialPayment || 0) + 
                           (contract.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                           (contract.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    const residual = Math.max(0, totalLordo - totalCollected);

    return { totalLordo, totalCollected, residual };
  }, [selectedPaymentContract, selectedOperationalContract]);

  const handlePrintContract = () => {
    const content = document.getElementById('contract-graphical-view');
    if (!content) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map(style => style.outerHTML)
      .join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Stampa Contratto</title>
          ${styles}
          <style>
            body { background: white !important; padding: 0 !important; margin: 0 !important; font-family: serif; } 
            #contract-graphical-view { 
              box-shadow: none !important; 
              border: none !important; 
              margin: 0 auto !important; 
              width: 210mm !important; 
              padding: 10mm !important;
              box-sizing: border-box !important;
              min-height: 297mm !important;
            }
            @page { size: A4; margin: 0; }
            .page-break { page-break-before: always; }
            * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            table { page-break-inside: auto; width: 100%; border-collapse: collapse; }
            tr { page-break-inside: avoid; page-break-after: auto; }
            .card-no-break { page-break-inside: avoid; }
          </style>
        </head>
        <body>${content.outerHTML}</body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  };

  const handleRegisterPayment = () => {
    if (!selectedPaymentContract || !newPaymentAmount) return;
    
    const amount = parseFloat(newPaymentAmount);
    const payment: PaymentEntry = {
      id: `PAY-${Date.now()}`,
      amount,
      date: format(parseISO(newPaymentDate), 'dd/MM/yyyy'),
      method: newPaymentMethod,
      note: newPaymentNote
    };

    const nextPayments = [...(selectedPaymentContract.payments || []), payment];
    
    const totalCollected = (selectedPaymentContract.initialPayment || 0) + 
                           nextPayments.reduce((acc, p) => acc + p.amount, 0) + 
                           (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    const totalDue = selectedPaymentContract.value + (selectedPaymentContract.value * 0.22);
    
    let status: PaymentStatus = selectedPaymentContract.paymentStatus || 'non_saldato';
    if (totalCollected >= totalDue - 0.01) {
      status = 'saldato';
    } else if (totalCollected > 0) {
      status = selectedPaymentContract.installments && selectedPaymentContract.installments.length > 0 ? 'pagamento_rateale' : 'parziale';
    }

    updateJob(selectedPaymentContract.id, { 
      payments: nextPayments,
      paymentStatus: status
    });

    setNewPaymentAmount("");
    setNewPaymentNote("");
    toast({ title: "Pagamento Registrato" });
  };

  const handleConfirmInstallment = () => {
    if (!selectedPaymentContract || targetInstallmentIdx === null) return;
    
    const nextInstallments = [...(selectedPaymentContract.installments || [])];
    nextInstallments[targetInstallmentIdx] = { 
      ...nextInstallments[targetInstallmentIdx], 
      paid: true, 
      paidDate: format(parseISO(installmentCollectionDate), 'dd/MM/yyyy') 
    };
    
    updateJob(selectedPaymentContract.id, { installments: nextInstallments });
    setIsConfirmingInstallmentOpen(false);
    setTargetInstallmentIdx(null);
    toast({ title: "Incasso Rata Registrato" });
  };

  const handleGeneratePostInstallments = () => {
    if (!selectedPaymentContract || !financialSummary) return;
    const residual = financialSummary.residual;
    if (residual <= 0.01) {
      toast({ title: "Saldo Completo", description: "Il contratto risulta già interamente saldato.", variant: "destructive" });
      return;
    }

    const count = parseInt(postInstallmentsCount);
    const amountPerInst = parseFloat((residual / count).toFixed(2));
    const list: Installment[] = [];
    let currentStartDate = parseISO(newPlanStartDate);
    
    for (let i = 0; i < count; i++) {
      list.push({
        date: format(currentStartDate, 'dd/MM/yyyy'),
        amount: i === count - 1 ? residual - (amountPerInst * (count - 1)) : amountPerInst,
        paid: false
      });
      currentStartDate = addMonths(currentStartDate, 1);
    }
    
    updateJob(selectedPaymentContract.id, { installments: list, paymentStatus: 'pagamento_rateale' });
    toast({ title: "Piano Rateale Generato", description: `Creato piano da ${count} rate sul residuo di €${residual.toLocaleString('it-IT')}.` });
  };

  const handleToggleGlobalCheck = (id: string) => {
    if (!selectedOperationalContract || !currentUserProfile) return;
    const nextList = (selectedOperationalContract.globalChecklist || DEFAULT_GLOBAL_CHECKLIST).map(chk => {
      if (chk.id === id) {
        const isDone = !chk.completed;
        return { 
          ...chk, 
          completed: isDone,
          completedAt: isDone ? format(new Date(), 'dd/MM/yyyy HH:mm') : null,
          completedBy: isDone ? currentUserProfile.name : null
        };
      }
      return chk;
    });
    updateJob(selectedOperationalContract.id, { globalChecklist: nextList });
  };

  const handleAddGlobalCheck = () => {
    if (!newGlobalCheckItem.trim() || !selectedOperationalContract) return;
    const newItem: OperationalChecklistItem = {
      id: `CHK-${Date.now()}`,
      label: newGlobalCheckItem.trim(),
      completed: false
    };
    const nextList = [...(selectedOperationalContract.globalChecklist || DEFAULT_GLOBAL_CHECKLIST), newItem];
    updateJob(selectedOperationalContract.id, { globalChecklist: nextList });
    setNewGlobalCheckItem("");
  };

  const handleEditCheckItem = (id: string, newLabel: string, type: 'global' | 'service', itemIdx?: number) => {
    if (!selectedOperationalContract || !newLabel.trim()) return;
    
    if (type === 'global') {
      const nextList = (selectedOperationalContract.globalChecklist || []).map(chk => 
        chk.id === id ? { ...chk, label: newLabel.trim() } : chk
      );
      updateJob(selectedOperationalContract.id, { globalChecklist: nextList });
    } else if (itemIdx !== undefined) {
      const nextItems = [...(selectedOperationalContract.items || [])];
      nextItems[itemIdx].operationalChecklist = (nextItems[itemIdx].operationalChecklist || []).map(chk =>
        chk.id === id ? { ...chk, label: newLabel.trim() } : chk
      );
      updateJob(selectedOperationalContract.id, { items: nextItems });
    }
    setEditingCheckId(null);
  };

  const handleDeleteCheckItem = (id: string, type: 'global' | 'service', itemIdx?: number) => {
    if (!selectedOperationalContract) return;
    
    if (type === 'global') {
      const nextList = (selectedOperationalContract.globalChecklist || []).filter(chk => chk.id !== id);
      updateJob(selectedOperationalContract.id, { globalChecklist: nextList });
    } else if (itemIdx !== undefined) {
      const nextItems = [...(selectedOperationalContract.items || [])];
      nextItems[itemIdx].operationalChecklist = (nextItems[itemIdx].operationalChecklist || []).filter(chk => chk.id !== id);
      updateJob(selectedOperationalContract.id, { items: nextItems });
    }
    toast({ title: "Attività Rimossa" });
  };

  const handleAddServiceCheck = (itemIdx: number) => {
    if (!newServiceCheckItem[itemIdx]?.trim() || !selectedOperationalContract) return;
    const nextItems = [...(selectedOperationalContract.items || [])];
    const newItem: OperationalChecklistItem = {
      id: `S-CHK-${Date.now()}`,
      label: newServiceCheckItem[itemIdx].trim(),
      completed: false
    };
    nextItems[itemIdx].operationalChecklist = [...(nextItems[itemIdx].operationalChecklist || []), newItem];
    updateJob(selectedOperationalContract.id, { items: nextItems });
    setNewServiceCheckItem({ ...newServiceCheckItem, [itemIdx]: "" });
  };

  const handleToggleServiceCheck = (itemIdx: number, checkId: string) => {
    if (!selectedOperationalContract || !currentUserProfile) return;
    const nextItems = [...(selectedOperationalContract.items || [])];
    const item = nextItems[itemIdx];
    item.operationalChecklist = (item.operationalChecklist || []).map(chk => {
      if (chk.id === checkId) {
        const isDone = !chk.completed;
        return {
          ...chk,
          completed: isDone,
          completedAt: isDone ? format(new Date(), 'dd/MM/yyyy HH:mm') : null,
          completedBy: isDone ? currentUserProfile.name : null
        };
      }
      return chk;
    });
    updateJob(selectedOperationalContract.id, { items: nextItems });
  };

  const handleArchiveContract = (id: string) => {
    const job = allJobs.find(j => j.id === id);
    if (!job) return;

    const totalCollected = (job.initialPayment || 0) + 
                           (job.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                           (job.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    const totalDue = job.value + (job.value * 0.22);
    const residual = totalDue - totalCollected;
    const isPaid = residual < 0.01;
    const isCompleted = job.globalStatus === 'completed';

    if (!isPaid || !isCompleted) {
      toast({ 
        title: "Archiviazione non permessa", 
        description: "Un contratto può essere archiviato solo se saldato e con lavorazione ufficio completata.",
        variant: "destructive"
      });
      return;
    }

    updateJob(id, { status: 'archived' });
    toast({ title: "Contratto Archiviato", description: "Spostato nello storico." });
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  const FinancialSummaryBar = ({ summary }: { summary: any }) => (
    <div className="grid grid-cols-3 gap-4 mb-6">
      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner">
        <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest mb-1">Totale Contrattualizzato</p>
        <p className="text-xl font-black text-slate-800">€{summary.totalLordo.toLocaleString('it-IT')}</p>
      </div>
      <div className="p-4 bg-green-50 rounded-2xl border border-green-100 shadow-inner">
        <p className="text-[9px] font-black uppercase text-green-600 tracking-widest mb-1">Incassato Reale</p>
        <p className="text-xl font-black text-green-700">€{summary.totalCollected.toLocaleString('it-IT')}</p>
      </div>
      <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10 shadow-inner">
        <p className="text-[9px] font-black uppercase text-primary tracking-widest mb-1">Residuo a Saldo</p>
        <p className="text-xl font-black text-primary">€{summary.residual.toLocaleString('it-IT')}</p>
      </div>
    </div>
  );

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Gestione Contratti</h1><p className="text-muted-foreground font-medium">Gestione ed archiviazione delle commesse contrattuali.</p></div>
          <Button onClick={() => setIsNewJobOpen(true)} className="gap-2 rounded-xl shadow-lg h-11 px-6"><Plus className="h-4 w-4" /> Nuovo Contratto</Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-6 items-end">
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Protocollo</Label><Input placeholder="PRT-..." value={protocolFilter} onChange={e=>setProtocolFilter(e.target.value)} /></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Cliente</Label><Input placeholder="Filtra azienda..." value={clientFilter} onChange={e=>setClientFilter(e.target.value)} /></div>
            {(isAdminOrOffice || isCapoArea) && (
              <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Consulente</Label>
                <Select value={creatorFilter} onValueChange={setCreatorFilter}>
                  <SelectTrigger><SelectValue placeholder="Tutti" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti i consulenti</SelectItem>
                    {availableConsultantsForFilter.map(u=>(<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Stato Incassi</Label><Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}><SelectTrigger><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem><SelectItem value="saldato">Saldato</SelectItem><SelectItem value="da_incassare">Da Incassare</SelectItem><SelectItem value="insoluto">Insoluto</SelectItem></SelectContent></Select></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Dal</Label><Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} /></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Al</Label><Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} /></div>
            <Button variant="ghost" size="sm" onClick={() => { setProtocolFilter(""); setClientFilter(""); setCreatorFilter("all"); setPaymentStatusFilter("all"); setDateFrom(""); setDateTo(""); }} className="text-[10px] font-black uppercase">Reset</Button>
          </div>
        </Card>

        <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><ClipboardList className="h-4 w-4" /> Contratti Attivi</TabsTrigger>
            <TabsTrigger value="drafts" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><Save className="h-4 w-4" /> Bozze</TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><History className="h-4 w-4" /> Archivio Storico</TabsTrigger>
          </TabsList>

          <Card className="shadow-sm border-none bg-white overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-12">
                    <TableHead className="font-bold pl-6 uppercase text-[10px]">ID Contratto</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Data</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead>
                    {(isAdminOrOffice || isCapoArea) && <TableHead className="font-bold uppercase text-[10px]">Consulente</TableHead>}
                    <TableHead className="font-bold uppercase text-[10px]">Valore Lordo</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Incassi</TableHead>
                    <TableHead className="font-bold uppercase text-[10px] w-[120px]">Avanzamento Lavori</TableHead>
                    <TableHead className="text-right pr-6 uppercase text-[10px]">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredJobs.map((job) => {
                    const client = allClients.find(c => c.id === job.clientId);
                    const creator = allUsers.find(u => u.id === job.createdBy);
                    
                    const totalCollected = (job.initialPayment || 0) + 
                                           (job.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                                           (job.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
                    const totalDue = job.value + (job.value * 0.22);
                    const residual = totalDue - totalCollected;
                    
                    const totalChecks = (job.globalChecklist?.length || 0) + (job.items?.reduce((acc, item) => acc + (item.operationalChecklist?.length || 0), 0) || 0);
                    const completedChecks = (job.globalChecklist?.filter(c => c.completed).length || 0) + (job.items?.reduce((acc, item) => acc + (item.operationalChecklist?.filter(c => c.completed).length || 0), 0) || 0);
                    const progress = totalChecks > 0 ? Math.round((completedChecks / totalChecks) * 100) : 0;

                    return (
                      <TableRow key={job.id} className="hover:bg-slate-50/50 transition-colors h-16 group">
                        <TableCell className="pl-6 font-black text-primary uppercase text-sm">{job.id}</TableCell>
                        <TableCell className="text-xs font-medium">{format(parseISO(job.startDate), 'dd/MM/yyyy')}</TableCell>
                        <TableCell className="font-bold text-sm uppercase text-slate-700">{client?.name}</TableCell>
                        {(isAdminOrOffice || isCapoArea) && (
                          <TableCell className="text-[10px] font-black uppercase text-slate-500">{creator?.name || 'N/D'}</TableCell>
                        )}
                        <TableCell className="font-black text-slate-800">€{(job.value + (job.value * 0.22)).toLocaleString('it-IT')}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[8px] uppercase font-black">{job.paymentStatus?.replace('_', ' ')}</Badge></TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1.5 w-[100px]">
                            <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-tighter">
                              <span className={cn(
                                job.globalStatus === 'completed' ? "text-green-600" : 
                                job.globalStatus === 'in_progress' ? "text-blue-600" : 
                                "text-slate-400"
                              )}>
                                {job.globalStatus?.replace('_', ' ') || 'pending'}
                              </span>
                              <span>{progress}%</span>
                            </div>
                            <Progress value={progress} className="h-1 shadow-inner" />
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1">
                            {job.status === 'draft' ? (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-amber-600" onClick={() => handleEditDraft(job)}><Edit2 className="h-4 w-4" /></Button>
                            ) : (
                              <>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(job.id)} title="Vedi Dettagli"><Eye className="h-4 w-4" /></Button>
                                {isAdminOrOffice && (
                                  <>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600" onClick={() => handleEditContract(job)} title="Modifica Pratica">
                                      <Pencil className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => setViewingOperationalId(job.id)} title="Gestione Lavorazione">
                                      <ListTodo className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => setViewingPaymentsId(job.id)} title="Gestisci Pagamenti">
                                      <Euro className="h-4 w-4" />
                                    </Button>
                                    {job.status !== 'archived' && (
                                      <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className={cn("h-8 w-8 text-slate-500", (residual >= 0.01 || job.globalStatus !== 'completed') && "opacity-20 cursor-not-allowed")} 
                                        onClick={() => handleArchiveContract(job.id)}
                                        title={(residual >= 0.01 || job.globalStatus !== 'completed') ? "Archiviazione disabilitata (necessario saldo e chiusura lavori)" : "Archivia Contratto"}
                                      >
                                        <Archive className="h-4 w-4" />
                                      </Button>
                                    )}
                                  </>
                                )}
                              </>
                            )}
                            {isAdminOrOffice && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="h-4 w-4" /></Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                  <AlertDialogHeader>
                                    <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                    <AlertDialogTitle className="text-2xl font-black">Elimina Contratto</AlertDialogTitle>
                                    <AlertDialogDescription className="text-sm font-medium text-slate-600">
                                      Sei sicuro di voler eliminare il contratto <strong>{job.id}</strong>? L'operazione è irreversibile e cancellerà tutte le scadenze e le lavorazioni collegate.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
                                    <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => deleteJob(job.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina Definitivamente</AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {filteredJobs.length === 0 && (
                    <TableRow><TableCell colSpan={isAdminOrOffice || isCapoArea ? 8 : 7} className="h-48 text-center text-muted-foreground italic">Nessun contratto trovato.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Tabs>

        <Dialog open={isNewJobOpen} onOpenChange={setIsNewJobOpen}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4"><div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><PlusCircle className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">{editingJobId ? 'Modifica Pratica' : 'Nuova Pratica'}</DialogTitle><p className="text-xs text-primary font-bold uppercase">Step {wizardStep} di 6</p></div></div>
                <div className="flex gap-1.5">{[1,2,3,4,5,6].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all", s <= wizardStep ? "bg-primary" : "bg-slate-200")} />))}</div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden bg-slate-50/30">
              {wizardStep === 1 && (
                <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-8 pb-12">
                  {!isCreatingNewClient ? (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {!editingJobId && <Button onClick={() => setIsCreatingNewClient(true)} className="h-14 rounded-2xl font-black gap-2"><UserPlus className="h-5 w-5" /> Nuovo Committente</Button>}
                        {!editingJobId && (
                          <div className="relative group">
                            <div className="absolute -inset-0.5 bg-gradient-to-r from-primary to-accent rounded-2xl blur opacity-30 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
                            <Button 
                              variant="outline" 
                              className="relative w-full h-14 rounded-2xl font-black gap-2 bg-white border-none shadow-xl" 
                              onClick={() => setShowQuoteSearch(!showQuoteSearch)}
                            >
                              <FileBadge className={cn("h-5 w-5", showQuoteSearch ? "text-primary" : "text-slate-400")} /> 
                              {showQuoteSearch ? "Torna a Ricerca Cliente" : "Importa da Preventivo"}
                            </Button>
                          </div>
                        )}
                      </div>
                      
                      <Separator />

                      {showQuoteSearch ? (
                        <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
                          <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                            <Input 
                              placeholder="Cerca preventivo per ID o Cliente..." 
                              className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" 
                              value={quoteSearch}
                              onChange={e=>setQuoteSearch(e.target.value)}
                            />
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {accessibleQuotes.filter(q => 
                              (q.status === 'pending' || q.status === 'accepted') && 
                              (q.id.toLowerCase().includes(quoteSearch.toLowerCase()) || q.clientName.toLowerCase().includes(quoteSearch.toLowerCase()))
                            ).slice(0, 6).map(q => (
                              <Card 
                                key={q.id} 
                                className="p-6 border-2 border-transparent bg-white shadow-sm hover:border-primary/30 cursor-pointer transition-all flex items-center justify-between group" 
                                onClick={() => handleImportQuote(q)}
                              >
                                <div className="min-w-0 pr-4">
                                  <p className="text-[10px] font-black text-primary uppercase tracking-widest mb-1">{q.id}</p>
                                  <p className="font-black text-xs uppercase truncate text-slate-800">{q.clientName}</p>
                                  <p className="text-[10px] font-bold text-muted-foreground uppercase">€{(q.value * 1.22).toLocaleString('it-IT')} • {q.items.length} Servizi</p>
                                </div>
                                <ArrowRight className="h-5 w-5 text-slate-300 group-hover:text-primary transition-colors" />
                              </Card>
                            ))}
                            {accessibleQuotes.filter(q => (q.status === 'pending' || q.status === 'accepted')).length === 0 && (
                              <div className="col-span-2 text-center py-10 text-muted-foreground italic bg-white/50 rounded-2xl border border-dashed">Nessun preventivo attivo disponibile.</div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-6 animate-in slide-in-from-left-4 duration-500">
                          <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                            <Input placeholder="Cerca cliente esistente o P.IVA..." value={clientSearch} onChange={e=>setClientSearch(e.target.value)} className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" />
                          </div>
                          
                          {clientSearch.trim().length >= 2 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {accessibleClientsForSearch.filter(c => 
                                c.name.toLowerCase().includes(clientSearch.toLowerCase()) || 
                                (c.vatNumber && c.vatNumber.includes(clientSearch)) ||
                                c.id === newContractData.clientId
                              ).slice(0, 8).map(c => (
                                <Card key={c.id} className={cn("p-6 border-2 cursor-pointer transition-all", newContractData.clientId === c.id ? "border-primary bg-primary/5" : "border-transparent bg-white shadow-sm")} onClick={() => handleSelectClient(c.id)}>
                                  <div className="flex justify-between items-center">
                                    <div>
                                      <p className="font-black uppercase text-slate-800">{c.name}</p>
                                      <p className="text-[10px] text-muted-foreground font-bold uppercase">{c.address} • {c.city}</p>
                                    </div>
                                    {newContractData.clientId === c.id && <CheckCircle2 className="h-5 w-5 text-primary" />}
                                  </div>
                                </Card>
                              ))}
                            </div>
                          ) : (
                            <div className="flex flex-col items-center justify-center h-48 bg-white/50 rounded-3xl border border-dashed text-slate-400">
                              <Search className="h-10 w-10 mb-2 opacity-20" />
                              <p className="text-sm font-bold uppercase tracking-tight text-center">Inserisci almeno 2 caratteri per la ricerca</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : <ClientForm formData={newClientData} setFormData={setNewClientData} hideAssignment />}
                </div></ScrollArea>
              )}
              {wizardStep === 2 && (
                <div className="flex-1 flex h-full overflow-hidden">
                  <div className="w-72 border-r bg-white p-6 space-y-4">
                    <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Categorie</Label>
                    <ScrollArea className="h-full">
                      <div className="space-y-1 pr-4">
                        <Button 
                          variant={selectedWizardCategory === 'all' ? 'default' : 'ghost'} 
                          className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left whitespace-normal leading-tight" 
                          onClick={() => { setSelectedWizardCategory('all'); setSelectedWizardSubcategory('all'); }}
                        >
                          Tutte le categorie
                        </Button>
                        {categories.map(cat => (
                          <Button 
                            key={cat.id} 
                            variant={selectedWizardCategory === cat.name ? 'default' : 'ghost'} 
                            className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left whitespace-normal leading-tight" 
                            onClick={() => { setSelectedWizardCategory(cat.name); setSelectedWizardSubcategory('all'); }}
                          >
                            {cat.name}
                          </Button>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                  <div className="flex-1 flex flex-col min-h-0">
                    {selectedWizardCategory !== 'all' && (
                      <div className="px-8 py-4 border-b bg-white flex flex-wrap gap-2">
                        <Button 
                          variant={selectedWizardSubcategory === 'all' ? 'default' : 'outline'} 
                          size="sm" 
                          onClick={() => setSelectedWizardSubcategory('all')}
                          className="h-7 text-[9px] font-black uppercase rounded-full"
                        >
                          Tutte
                        </Button>
                        {categories.find(c => c.name === selectedWizardCategory)?.subcategories.map((sub, idx) => (
                          <Button 
                            key={idx} 
                            variant={selectedWizardSubcategory === sub ? 'default' : 'outline'} 
                            size="sm" 
                            onClick={() => setSelectedWizardSubcategory(sub)}
                            className="h-7 text-[9px] font-black uppercase rounded-full"
                          >
                            {sub}
                          </Button>
                        ))}
                      </div>
                    )}
                    <ScrollArea className="flex-1 p-8">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {catalogServices.filter(s => 
                          (selectedWizardCategory === 'all' || s.category === selectedWizardCategory) &&
                          (selectedWizardSubcategory === 'all' || s.subcategory === selectedWizardSubcategory)
                        ).map(service => (
                          <Card key={service.id} className={cn("p-5 cursor-pointer border-2 transition-all group", newContractData.items?.some(i=>i.serviceId===service.id) ? "border-primary bg-primary/5" : "border-transparent bg-white shadow-sm")} onClick={() => {
                            const items = newContractData.items || [];
                            if (items.some(i=>i.serviceId===service.id)) {
                              setNewContractData({...newContractData, items: items.filter(i=>i.serviceId!==service.id)});
                            } else {
                              setNewContractData({...newContractData, items: [...items, { serviceId: service.id, name: service.name, qty: 1, price: service.price, taxRate: 22, status: 'pending', trainees: [], operationalChecklist: [] }]});
                            }
                          }}>
                            <div className="flex justify-between items-center">
                              <div className="space-y-1"><p className="font-black uppercase text-xs text-slate-800">{service.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{service.category} • €{service.price}</p></div>
                              {newContractData.items?.some(i=>i.serviceId===service.id) && <CheckCircle2 className="h-5 w-5 text-primary" />}
                            </div>
                          </Card>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                </div>
              )}
              {wizardStep === 3 && (
                <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-6 pb-12">
                  {newContractData.items?.map((item, idx) => {
                    const isFormazione = item.name.toLowerCase().includes('formazione') || catalogServices.find(s=>s.id===item.serviceId)?.type === 'formazione';
                    return (
                      <Card key={idx} className="p-8 space-y-6 bg-white border-none shadow-lg rounded-[2rem] relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
                        <div className="flex justify-between items-start">
                          <div className="space-y-1">
                            <h4 className="font-black text-xl uppercase text-slate-800">{item.name}</h4>
                            <Badge variant="outline" className="font-bold text-[9px] uppercase bg-slate-50">Configurazione Riga</Badge>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <div className="flex items-center gap-3">
                              <Label className="text-[10px] font-black uppercase text-slate-400">Quantità</Label>
                              <Input 
                                type="number" 
                                min={1} 
                                className="w-20 h-9 text-center font-black rounded-lg" 
                                value={item.qty} 
                                readOnly={isFormazione}
                                onChange={e => {
                                  const next = [...(newContractData.items||[])];
                                  next[idx].qty = parseInt(e.target.value) || 1;
                                  setNewContractData({...newContractData, items: next});
                                }}
                              />
                            </div>
                            <div className="text-right">
                              <p className="text-[10px] font-black uppercase text-slate-400">Prezzo Un.</p>
                              <div className="relative mt-1">
                                <Euro className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                                <Input 
                                  type="number" 
                                  step="0.01"
                                  className="w-28 h-9 pl-7 font-black rounded-lg text-primary text-right" 
                                  value={item.price} 
                                  onChange={e => {
                                    const next = [...(newContractData.items||[])];
                                    next[idx].price = parseFloat(e.target.value) || 0;
                                    setNewContractData({...newContractData, items: next});
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        {isFormazione && (
                          <div className="space-y-6 pt-6 border-t">
                            <div className="flex justify-between items-center">
                              <div className="flex items-center gap-2">
                                <p className="text-[10px] font-black uppercase text-primary tracking-widest">Elenco Corsisti ({item.trainees?.length || 0})</p>
                              </div>
                              <div className="flex gap-2">
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="h-9 rounded-xl text-[10px] font-black uppercase gap-2 border-primary text-primary" 
                                  onClick={() => { setTargetTraineeItemIdx(idx); setSelectedImportTraineeIds([]); setIsImportTraineeModalOpen(true); }}
                                >
                                  <Import className="h-4 w-4" /> Importa
                                </Button>
                                <Button variant="outline" size="sm" className="h-9 rounded-xl text-[10px] font-black uppercase gap-2 border-primary text-primary" onClick={() => traineeFileInputRef.current?.click()}><Scan className="h-4 w-4" /> AI Scan</Button>
                              </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {item.trainees?.map((t, tIdx) => (
                                <div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between group hover:bg-white transition-all border border-transparent hover:border-primary/10">
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="text-[11px] font-black uppercase text-slate-700 truncate">{t.name}</span>
                                      {t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}
                                    </div>
                                    <p className="text-[9px] text-muted-foreground font-bold uppercase truncate">{t.jobRole} • {t.birthPlace}</p>
                                    <div className="flex items-center gap-2 mt-1">
                                      <span className="text-[8px] font-medium text-slate-400">{t.email}</span>
                                      <span className="text-[8px] font-medium text-slate-400">•</span>
                                      <span className="text-[8px] font-medium text-slate-400">{t.phone}</span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Button 
                                      variant="ghost" 
                                      size="icon" 
                                      className={cn("h-8 w-8", t.isFree ? "text-green-600" : "text-slate-300")} 
                                      onClick={() => {
                                        const next = [...(newContractData.items||[])];
                                        next[idx].trainees![tIdx].isFree = !t.isFree;
                                        setNewContractData({...newContractData, items: next});
                                      }}
                                      title="Contrassegna come Omaggio"
                                    >
                                      <Tag className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => { const next = [...(newContractData.items||[])]; next[idx].trainees = item.trainees?.filter((_, i) => i !== tIdx); next[idx].qty = next[idx].trainees.length; setNewContractData({...newContractData, items: next}); }}><Trash2 className="h-4 w-4" /></Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div className="p-6 bg-slate-50/50 rounded-3xl border border-dashed space-y-4">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Nominativo</Label><Input value={traineeForm.name} onChange={e=>setTraineeForm({...traineeForm, name:e.target.value})} className="h-10 text-xs" /></div>
                                <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Luogo di Nascita</Label><Input value={traineeForm.birthPlace} onChange={e=>setTraineeForm({...traineeForm, birthPlace:e.target.value})} className="h-10 text-xs" /></div>
                                <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Data di Nascita</Label><Input type="date" value={traineeForm.birthDate} onChange={e=>setTraineeForm({...traineeForm, birthDate:e.target.value})} className="h-10 text-xs" /></div>
                                <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Mansione</Label><Input value={traineeForm.jobRole} onChange={e=>setTraineeForm({...traineeForm, jobRole:e.target.value})} className="h-10 text-xs" /></div>
                                <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Email</Label><Input type="email" value={traineeForm.email} onChange={e=>setTraineeForm({...traineeForm, email:e.target.value})} className="h-10 text-xs" /></div>
                                <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Telefono</Label><Input value={traineeForm.phone} onChange={e=>setTraineeForm({...traineeForm, phone:e.target.value})} className="h-10 text-xs" /></div>
                              </div>
                              <div className="flex items-center space-x-2 pt-2">
                                <Checkbox id="isFree" checked={traineeForm.isFree} onCheckedChange={(checked) => setTraineeForm({...traineeForm, isFree: !!checked})} />
                                <Label htmlFor="isFree" className="text-xs font-bold text-green-600 cursor-pointer">Definisci questo corsista come OMAGGIO</Label>
                              </div>
                              <Button className="w-full h-11 font-black rounded-xl uppercase text-[10px]" variant="outline" onClick={()=>handleAddTrainee(idx)}>Aggiungi Corsista</Button>
                            </div>
                          </div>
                        )}
                      </Card>
                    );
                  })}
                </div></ScrollArea>
              )}
              {wizardStep === 4 && (
                <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-10 pb-20">
                  <div className="space-y-4">
                    <Label className="text-[11px] font-black uppercase text-primary">Note Comunicazioni Ufficio</Label>
                    <Textarea placeholder="Indica dettagli per l'ufficio, scadenze specifiche o istruzioni per i tecnici..." className="min-h-[200px] rounded-[2rem] p-8 text-lg border-none shadow-xl" value={newContractData.officeNotes} onChange={e=>setNewContractData({...newContractData, officeNotes: e.target.value})} />
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center"><Label className="text-[11px] font-black uppercase text-primary">Allegati Documentali</Label><Button variant="outline" size="sm" onClick={()=>attachmentInputRef.current?.click()} className="rounded-xl h-9 font-bold"><Upload className="h-4 w-4 mr-2" /> Allega File</Button></div>
                    <div className="grid gap-3">{newContractData.attachments?.map((file, i) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-white rounded-2xl shadow-sm border border-slate-100"><div className="flex items-center gap-3"><FileText className="h-5 w-5 text-primary" /><span className="text-sm font-bold uppercase">{file.name}</span></div><Button variant="ghost" size="icon" onClick={()=>{ const next = [...(newContractData.attachments||[])]; next.splice(i, 1); setNewContractData({...newContractData, attachments: next}); }}><X className="h-4 w-4 text-destructive" /></Button></div>
                    ))}</div>
                  </div>
                </div></ScrollArea>
              )}
              {wizardStep === 5 && (
                <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-10">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-6">
                      <h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest border-b pb-2"><Percent className="h-4 w-4" /> Rettifiche Economiche</h4>
                      <div className="space-y-6">
                        <RadioGroup value={newContractData.adjustmentType} onValueChange={(v:any)=>setNewContractData({...newContractData, adjustmentType: v})} className="grid grid-cols-3 gap-4">
                          <div className={cn("p-4 border rounded-2xl cursor-pointer text-center", newContractData.adjustmentType === 'none' ? "bg-primary text-white border-primary" : "bg-slate-50")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'none', adjustmentPercentage:0})}><Label className="text-[9px] font-black uppercase cursor-pointer">Nessuno</Label></div>
                          <div className={cn("p-4 border rounded-2xl cursor-pointer text-center", newContractData.adjustmentType === 'discount' ? "bg-green-600 text-white border-green-600" : "bg-slate-50")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'discount'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Sconto</Label></div>
                          <div className={cn("p-4 border rounded-2xl cursor-pointer text-center", newContractData.adjustmentType === 'surcharge' ? "bg-orange-600 text-white border-orange-600" : "bg-slate-50")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'surcharge'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Maggior.</Label></div>
                        </RadioGroup>
                        {newContractData.adjustmentType !== 'none' && (
                          <div className="space-y-2 animate-in slide-in-from-top-2"><Label className="text-[10px] font-black uppercase text-slate-400">Percentuale %</Label><Input type="number" value={newContractData.adjustmentPercentage} onChange={e=>setNewContractData({...newContractData, adjustmentPercentage: parseFloat(e.target.value)||0})} className="h-12 rounded-xl text-lg font-black text-center" /></div>
                        )}
                      </div>
                    </Card>
                    <div className="space-y-6">
                      <div className="p-8 rounded-[2.5rem] bg-primary text-white shadow-2xl space-y-4">
                        <p className="text-[10px] font-black uppercase opacity-70 tracking-widest">Riepilogo Finanziario</p>
                        <div className="flex justify-between items-end border-b border-white/20 pb-4"><div><p className="text-[9px] font-bold uppercase opacity-60">Imponibile</p><p className="text-xl font-bold">€{adjustedTotal.toLocaleString('it-IT')}</p></div><div className="text-right"><p className="text-[9px] font-bold uppercase opacity-60">IVA 22%</p><p className="text-xl font-bold">€{vatAmount.toLocaleString('it-IT')}</p></div></div>
                        <div className="flex justify-between items-center pt-2"><p className="text-xs font-black uppercase tracking-widest">Totale Lordo</p><p className="text-4xl font-black">€{grandTotal.toLocaleString('it-IT')}</p></div>
                      </div>
                    </div>
                  </div>
                  <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-8">
                    <h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest border-b pb-2"><Euro className="h-4 w-4" /> Modalità di Incasso</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                      <div className="space-y-6">
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Metodo di Pagamento</Label>
                          <Select value={newContractData.paymentMethod} onValueChange={v=>setNewContractData({...newContractData, paymentMethod: v})}><SelectTrigger className="h-12 rounded-xl font-bold"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="bonifico">Bonifico Bancario</SelectItem><SelectItem value="assegno">Assegno</SelectItem><SelectItem value="contanti">Contanti</SelectItem><SelectItem value="stripe">Stripe (Carta di Credito)</SelectItem></SelectContent></Select>
                        </div>
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Acconto alla Firma (€)</Label><Input type="number" value={newContractData.initialPayment} onChange={e=>setNewContractData({...newContractData, initialPayment: parseFloat(e.target.value)||0})} className="h-12 rounded-xl text-lg font-black" /></div>
                      </div>
                      <div className="space-y-6">
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Frazionamento Rateale</Label>
                          <Select value={newContractData.installmentsCount?.toString()} onValueChange={v=>setNewContractData({...newContractData, installmentsCount: parseInt(v)})}>
                            <SelectTrigger className="h-12 rounded-xl font-bold"><SelectValue /></SelectTrigger>
                            <SelectContent><SelectItem value="1">Pagamento Unico</SelectItem><SelectItem value="2">2 Rate Mensili</SelectItem><SelectItem value="3">3 Rate Mensili</SelectItem><SelectItem value="4">4 Rate Mensili</SelectItem><SelectItem value="6">6 Rate Mensili</SelectItem><SelectItem value="12">12 Rate Mensili</SelectItem></SelectContent>
                          </Select>
                        </div>
                        {wizardInstallments.length > 0 && (
                          <div className="bg-slate-50 p-6 rounded-2xl space-y-3 max-h-[200px] overflow-y-auto shadow-inner">
                            <p className="text- [9px] font-black text-slate-400 uppercase tracking-widest border-b pb-1">Piano di Ammortamento</p>
                            {wizardInstallments.map((inst, i) => (<div key={i} className="flex justify-between items-center text-[11px] font-bold"><span className="text-slate-500 uppercase">Rata {i+1} ({inst.date})</span><span className="text-primary">€{inst.amount.toLocaleString('it-IT')}</span></div>))}
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                </div></ScrollArea>
              )}
              {wizardStep === 6 && (
                <div className="h-full flex flex-col items-center justify-center p-10 space-y-10 animate-in fade-in">
                  <div className="inline-flex p-4 bg-primary/10 text-primary rounded-[2rem]"><PenTool className="h-12 w-12" /></div>
                  <div className="text-center space-y-2"><h3 className="text-4xl font-black tracking-tighter">Sottoscrizione Digitale</h3><p className="text-muted-foreground font-medium uppercase text-[10px] tracking-widest">Validazione contrattuale del committente</p></div>
                  <div className="space-y-8 w-full max-w-2xl">
                    <Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}>
                      <TabsList className="grid grid-cols-3 bg-white p-1 rounded-xl shadow-lg border">
                        <TabsTrigger value="grafica" className="font-black text-[10px] uppercase h-10 data-[state=active]:bg-primary data-[state=active]:text-white">Firma Grafica</TabsTrigger>
                        <TabsTrigger value="otp" className="font-black text-[10px] uppercase h-10 data-[state=active]:bg-primary data-[state=active]:text-white">OTP WhatsApp</TabsTrigger>
                        <TabsTrigger value="email_otp" className="font-black text-[10px] uppercase h-10 data-[state=active]:bg-primary data-[state=active]:text-white">OTP Email</TabsTrigger>
                      </TabsList>
                    </Tabs>
                    
                    <div className={cn("space-y-4 flex flex-col items-center", signatureMethod !== 'grafica' && "hidden")}>
                      <div className="bg-white border-2 border-dashed rounded-[3rem] w-full h-[350px] overflow-hidden shadow-2xl relative">
                        <canvas ref={canvasRef} width={600} height={350} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={()=>setIsDrawing(false)} className="w-full h-full cursor-crosshair touch-none" />
                        {!hasSignature && <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20"><PenTool className="h-20 w-20" /></div>}
                      </div>
                      <Button variant="ghost" onClick={() => { const ctx = canvasRef.current?.getContext('2d'); ctx?.clearRect(0,0,600,350); setHasSignature(false); }} className="text-destructive font-black uppercase text-[10px] tracking-widest">Pulisci Area Firma</Button>
                    </div>

                    {(signatureMethod === 'otp' || signatureMethod === 'email_otp') && (
                      <Card className="p-10 rounded-[3rem] bg-white shadow-2xl border-none space-y-8 animate-in zoom-in-95">
                        {!otpSent ? (
                          <div className="text-center space-y-6">
                            <p className="text-sm font-medium text-slate-600 leading-relaxed">Verrà generato e inviato un codice numerico univoco. Il cliente dovrà comunicarlo per validare la sottoscrizione.</p>
                            <Button className="w-full h-16 bg-primary text-white font-black text-xl rounded-2xl shadow-xl shadow-primary/20" onClick={() => handleSendOtp(signatureMethod)}>Invia Codice Validazione</Button>
                          </div>
                        ) : (
                          <div className="space-y-6">
                            <Label className="text-[10px] font-black uppercase text-slate-400 text-center block">Inserisci il Codice Ricevuto</Label>
                            <Input placeholder="••••••" className="h-20 text-center text-5xl font-black rounded-2xl tracking-[0.5em] shadow-inner border-none bg-slate-50" value={enteredOtp} onChange={e=>setEnteredOtp(e.target.value)} maxLength={6} />
                            {enteredOtp === randomOtp && <div className="flex items-center justify-center gap-2 text-green-600 font-black uppercase text-xs animate-bounce"><CheckCircle2 className="h-5 w-5" /> Firma Validata con Successo</div>}
                          </div>
                        )}
                      </Card>
                    )}
                  </div>
                </div>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between">
              <Button variant="ghost" onClick={handleBackStep} className="font-bold h-12 px-8 rounded-xl">{wizardStep === 1 ? "Annulla" : "Indietro"}</Button>
              <div className="flex gap-3">
                {wizardStep > 1 && wizardStep < 6 && (
                  <Button variant="outline" onClick={() => handleSaveContract('draft')} className="font-bold h-12 px-8 rounded-xl border-amber-200 text-amber-700 hover:bg-amber-50 gap-2">
                    <Save className="h-4 w-4" /> Salva Bozza
                  </Button>
                )}
                {wizardStep < 6 && <Button onClick={handleNextStep} className="font-black h-12 px-12 rounded-xl gap-2 shadow-lg">Prosegui <ArrowRight className="h-4 w-4" /></Button>}
                {wizardStep === 6 && <Button onClick={()=>handleSaveContract('active')} disabled={signatureMethod === 'grafica' ? !hasSignature : (enteredOtp !== randomOtp && signatureMethod !== 'grafica' && !editingJobId)} className="font-black h-12 px-12 rounded-xl bg-primary text-white shadow-xl shadow-primary/20 gap-2">
                  {editingJobId ? 'Salva Modifiche' : 'Finalizza ed Acquisisci'} <CheckCircle2 className="h-4 w-4" />
                </Button>}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isImportTraineeModalOpen} onOpenChange={setIsImportTraineeModalOpen}>
          <DialogContent className="sm:max-w-[600px] rounded-3xl border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-6 bg-slate-50 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 text-primary rounded-xl"><Users className="h-6 w-6" /></div>
                <div>
                  <DialogTitle className="text-xl font-black">Importa Corsisti</DialogTitle>
                  <p className="text-[10px] font-bold uppercase text-primary">Seleziona dai partecipanti già inseriti in questa lavorazione</p>
                </div>
              </div>
            </DialogHeader>
            <div className="p-6">
              <ScrollArea className="h-[350px] pr-4">
                <div className="space-y-3">
                  {allAvailableTrainees.map((trainee) => {
                    const isAlreadyInCurrent = targetTraineeItemIdx !== null && 
                      newContractData.items?.[targetTraineeItemIdx]?.trainees?.some(t => t.name === trainee.name && t.birthDate === trainee.birthDate);
                    
                    return (
                      <div 
                        key={trainee.id} 
                        className={cn(
                          "p-4 rounded-2xl border flex items-center gap-4 transition-all",
                          isAlreadyInCurrent ? "bg-slate-50 opacity-50 cursor-not-allowed" : "bg-white hover:border-primary/30 cursor-pointer"
                        )}
                        onClick={() => !isAlreadyInCurrent && setSelectedImportTraineeIds(prev => prev.includes(trainee.id!) ? prev.filter(id => id !== trainee.id) : [...prev, trainee.id!])}
                      >
                        <Checkbox 
                          id={`import-${trainee.id}`} 
                          checked={selectedImportTraineeIds.includes(trainee.id!)} 
                          disabled={isAlreadyInCurrent}
                          onCheckedChange={() => {}} 
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-black text-xs uppercase text-slate-700 truncate">{trainee.name}</p>
                          <p className="text-[9px] text-muted-foreground font-bold uppercase truncate">{trainee.jobRole} • {trainee.birthPlace}</p>
                        </div>
                        {isAlreadyInCurrent && <Badge variant="outline" className="text-[8px] font-black uppercase h-5 bg-white">GIA' PRESENTE</Badge>}
                      </div>
                    );
                  })}
                  {allAvailableTrainees.length === 0 && (
                    <div className="h-40 flex flex-col items-center justify-center text-center p-8 bg-slate-50 rounded-2xl border border-dashed">
                      <Users className="h-8 w-8 text-slate-300 mb-2" />
                      <p className="text-xs font-bold text-slate-400">Nessun corsista inserito in altre righe.</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-6 bg-slate-50 border-t flex items-center justify-between">
              <Button variant="ghost" onClick={() => setIsImportTraineeModalOpen(false)}>Annulla</Button>
              <Button onClick={handleImportTrainees} disabled={selectedImportTraineeIds.length === 0} className="font-black rounded-xl px-10 h-11 shadow-lg shadow-primary/20">
                Importa Selezionati ({selectedImportTraineeIds.length})
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={!!viewingPaymentsId} onOpenChange={(open) => !open && setViewingPaymentsId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-green-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg"><Banknote className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black">Gestione Finanziaria Commessa</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-green-700 tracking-widest mt-1">
                      {selectedPaymentContract?.id} • {allClients.find(c=>c.id===selectedPaymentContract?.clientId)?.name}
                    </DialogDescription>
                  </div>
                </div>
                <Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px]", selectedPaymentContract?.paymentStatus === 'saldato' ? "bg-green-600" : "bg-blue-600")}>
                  {selectedPaymentContract?.paymentStatus?.replace('_', ' ') || 'non saldato'}
                </Badge>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <div className="px-8 pt-6">
                {financialSummary && <FinancialSummaryBar summary={financialSummary} />}
              </div>
              <Tabs defaultValue="installments" className="flex-1 flex flex-col min-h-0">
                <div className="px-8 border-b bg-white">
                  <TabsList className="bg-transparent border-none p-0 h-14">
                    <TabsTrigger value="installments" className="data-[state=active]:border-b-2 border-green-600 rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Riepilogo e Rate</TabsTrigger>
                    <TabsTrigger value="register" className="data-[state=active]:border-b-2 border-green-600 rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Registra Pagamento</TabsTrigger>
                    <TabsTrigger value="history" className="data-[state=active]:border-b-2 border-green-600 rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Storico Incassi</TabsTrigger>
                  </TabsList>
                </div>
                
                <div className="flex-1 overflow-hidden bg-slate-50/30">
                  <TabsContent value="installments" className="h-full m-0">
                    <ScrollArea className="h-full p-8">
                      <div className="max-w-4xl mx-auto space-y-8">
                        {selectedPaymentContract?.installments && selectedPaymentContract.installments.length > 0 ? (
                          <div className="space-y-4">
                            <h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest px-1">Piano di Ammortamento</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {selectedPaymentContract.installments.map((inst, i) => (
                                <Card key={i} className="p-5 rounded-2xl border-none shadow-md bg-white flex items-center justify-between group">
                                  <div className="flex items-center gap-4">
                                    <div className={cn("p-2.5 rounded-xl", inst.paid ? "bg-green-100 text-green-600" : "bg-slate-100 text-slate-400")}>
                                      {inst.paid ? <CheckCircle2 className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
                                    </div>
                                    <div>
                                      <p className="text-[10px] font-black uppercase text-slate-400">Rata {i + 1} ({inst.date})</p>
                                      <p className="text-lg font-black text-slate-800">€{inst.amount.toLocaleString('it-IT')}</p>
                                      {inst.paid && inst.paidDate && <p className="text-[9px] font-bold text-green-600 uppercase">Incassata il {inst.paidDate}</p>}
                                    </div>
                                  </div>
                                  {!inst.paid && (
                                    <Button 
                                      size="sm" 
                                      className="bg-green-600 hover:bg-green-700 rounded-xl font-black text-[9px] uppercase px-4 h-8"
                                      onClick={() => { setTargetInstallmentIdx(i); setIsConfirmingInstallmentOpen(true); }}
                                    >
                                      Registra Incasso
                                    </Button>
                                  )}
                                </Card>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-6 text-center">
                            <div className="p-4 bg-slate-50 rounded-full w-fit mx-auto">
                              <Wallet className="h-10 w-10 text-slate-300" />
                            </div>
                            <div className="space-y-2">
                              <h4 className="text-xl font-black text-slate-800">Nessun piano rateale attivo</h4>
                              <p className="text-sm text-muted-foreground font-medium max-w-md mx-auto">Puoi generare un nuovo piano di ammortamento basato sul residuo attuale del contratto.</p>
                            </div>
                            <div className="p-6 bg-slate-50 rounded-[2rem] border border-dashed flex flex-col md:flex-row items-end gap-4 max-w-lg mx-auto">
                              <div className="space-y-2 flex-1 w-full text-left">
                                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Numero Rate</Label>
                                <Select value={postInstallmentsCount} onValueChange={setPostInstallmentsCount}>
                                  <SelectTrigger className="h-11 rounded-xl bg-white"><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    {[2,3,4,6,12].map(n => <SelectItem key={n} value={n.toString()}>{n} Rate Mensili</SelectItem>)}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2 flex-1 w-full text-left">
                                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Data Inizio</Label>
                                <Input type="date" value={newPlanStartDate} onChange={e=>setNewPlanStartDate(e.target.value)} className="h-11 rounded-xl bg-white" />
                              </div>
                              <Button onClick={handleGeneratePostInstallments} className="h-11 px-6 rounded-xl font-black">Genera Piano</Button>
                            </div>
                          </Card>
                        )}
                      </div>
                    </ScrollArea>
                  </TabsContent>

                  <TabsContent value="register" className="h-full m-0">
                    <ScrollArea className="h-full p-8">
                      <Card className="max-w-2xl mx-auto p-8 rounded-[2rem] border-none shadow-xl bg-white space-y-8">
                        <div className="flex items-center gap-3 border-b pb-4">
                          <div className="p-2 bg-green-100 text-green-600 rounded-lg"><PlusCircle className="h-5 w-5" /></div>
                          <h4 className="text-sm font-black uppercase text-slate-800">Registra Nuovo Incasso</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Importo Ricevuto (€)</Label>
                            <div className="relative">
                              <Euro className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                              <Input 
                                type="number" 
                                placeholder="0.00" 
                                className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner text-xl font-black pl-12 text-green-600" 
                                value={newPaymentAmount}
                                onChange={e=>setNewPaymentAmount(e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Data Ricezione</Label>
                            <Input type="date" className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner font-bold" value={newPaymentDate} onChange={e=>setNewPaymentDate(e.target.value)} />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Metodo di Pagamento</Label>
                            <Select value={newPaymentMethod} onValueChange={setNewPaymentMethod}>
                              <SelectTrigger className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="bonifico">Bonifico Bancario</SelectItem>
                                <SelectItem value="assegno">Assegno</SelectItem>
                                <SelectItem value="contanti">Contanti</SelectItem>
                                <SelectItem value="stripe">Carta / Online</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Note / Rif. Fattura</Label>
                            <Input placeholder="es. Saldo acconto..." className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner" value={newPaymentNote} onChange={e=>setNewPaymentNote(e.target.value)} />
                          </div>
                        </div>
                        <Button 
                          onClick={handleRegisterPayment} 
                          disabled={!newPaymentAmount} 
                          className="w-full h-14 bg-green-600 hover:bg-green-700 rounded-2xl font-black text-lg shadow-lg shadow-green-100 gap-2"
                        >
                          Conferma Registrazione Incasso <Check className="h-5 w-5" />
                        </Button>
                      </Card>
                    </ScrollArea>
                  </TabsContent>

                  <TabsContent value="history" className="h-full m-0">
                    <ScrollArea className="h-full p-8">
                      <div className="max-w-4xl mx-auto space-y-6">
                        <div className="flex items-center justify-between border-b pb-3">
                          <h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest px-1">Log Movimenti Finanziari</h4>
                          <Badge variant="outline" className="text-[9px] font-black uppercase">{(selectedPaymentContract?.payments?.length || 0) + (selectedPaymentContract?.initialPayment ? 1 : 0)} Operazioni</Badge>
                        </div>
                        <div className="space-y-3">
                          {selectedPaymentContract?.initialPayment ? (
                            <div className="p-4 bg-white rounded-2xl border border-slate-100 flex items-center justify-between shadow-sm">
                              <div className="flex items-center gap-4">
                                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Banknote className="h-4 w-4" /></div>
                                <div>
                                  <p className="text-[9px] font-black uppercase text-blue-600">Acconto Iniziale</p>
                                  <p className="text-xs font-bold text-slate-500 uppercase">{format(parseISO(selectedPaymentContract.startDate), 'dd/MM/yyyy')}</p>
                                </div>
                              </div>
                              <span className="text-lg font-black text-slate-800">€{selectedPaymentContract.initialPayment.toLocaleString('it-IT')}</span>
                            </div>
                          ) : null}
                          
                          {selectedPaymentContract?.payments?.map((p, i) => (
                            <div key={i} className="p-4 bg-white rounded-2xl border border-slate-100 flex items-center justify-between shadow-sm group">
                              <div className="flex items-center gap-4">
                                <div className="p-2 bg-green-50 text-green-600 rounded-lg"><CheckCircle className="h-4 w-4" /></div>
                                <div>
                                  <p className="text-sm font-black text-slate-800 uppercase">{p.method}</p>
                                  <p className="text-[10px] font-bold text-slate-500 uppercase">{p.date} {p.note ? `• ${p.note}` : ''}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="text-lg font-black text-slate-800">€{p.amount.toLocaleString('it-IT')}</span>
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={() => {
                                    const next = selectedPaymentContract.payments?.filter(x => x.id !== p.id);
                                    updateJob(selectedPaymentContract.id, { payments: next });
                                    toast({ title: "Pagamento Rimosso" });
                                  }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                          
                          {(!selectedPaymentContract?.payments || selectedPaymentContract.payments.length === 0) && !selectedPaymentContract?.initialPayment && (
                            <p className="text-[10px] italic text-muted-foreground text-center py-10 bg-slate-50/50 rounded-[2rem] border border-dashed">Nessun pagamento registrato.</p>
                          )}
                        </div>
                      </div>
                    </ScrollArea>
                  </TabsContent>
                </div>
              </Tabs>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end">
              <Button variant="outline" className="font-black rounded-2xl px-10 h-12" onClick={() => setViewingPaymentsId(null)}>Chiudi Gestione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isConfirmingInstallmentOpen} onOpenChange={setIsConfirmingInstallmentOpen}>
          <DialogContent className="sm:max-w-[400px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 bg-green-50 border-b border-green-100 text-center">
              <div className="p-4 bg-green-100 text-green-600 rounded-full w-fit mx-auto mb-4"><CheckCircle2 className="h-10 w-10" /></div>
              <DialogTitle className="text-xl font-black">Conferma Incasso Rata</DialogTitle>
              <DialogDescription className="font-bold text-[10px] uppercase text-green-700">Registrazione entrata finanziaria</DialogDescription>
            </DialogHeader>
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Data Effettiva Incasso</Label>
                <Input type="date" value={installmentCollectionDate} onChange={e=>setInstallmentCollectionDate(e.target.value)} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold" />
              </div>
              {targetInstallmentIdx !== null && selectedPaymentContract?.installments && (
                <div className="p-4 bg-slate-50 rounded-2xl border text-center">
                  <p className="text-[10px] font-black uppercase text-slate-400">Importo da registrare</p>
                  <p className="text-3xl font-black text-slate-800">€{selectedPaymentContract.installments[targetInstallmentIdx].amount.toLocaleString('it-IT')}</p>
                </div>
              )}
            </div>
            <DialogFooter className="p-8 bg-slate-50 border-t flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={()=>setIsConfirmingInstallmentOpen(false)} className="font-bold rounded-xl px-6 h-12">Annulla</Button>
              <Button onClick={handleConfirmInstallment} className="bg-green-600 hover:bg-green-700 text-white font-black px-10 rounded-xl shadow-lg h-12">Conferma Incasso</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={!!viewingOperationalId} onOpenChange={(open) => !open && setViewingOperationalId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-blue-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><ListTodo className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black">Gestione Operativa Commessa</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-blue-700 tracking-widest mt-1">{selectedOperationalContract?.id} • {allClients.find(c=>c.id===selectedOperationalContract?.clientId)?.name}</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-4 items-center">
                  <div className="space-y-1 text-right">
                    <Label className="text-[10px] font-black uppercase text-blue-700/60 tracking-widest block">Scadenza Pratica</Label>
                    <Input 
                      type="date" 
                      className="h-8 w-36 bg-white border-blue-200 text-xs font-bold rounded-lg shadow-sm" 
                      value={selectedOperationalContract?.technicalDeadline || calculateBusinessDeadline(selectedOperationalContract?.startDate)}
                      onChange={(e) => {
                        if (selectedOperationalContract) {
                          updateJob(selectedOperationalContract.id, { technicalDeadline: e.target.value });
                        }
                      }}
                    />
                  </div>
                  <Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px]", selectedOperationalContract?.globalStatus === 'completed' ? "bg-green-600" : "bg-blue-600")}>{selectedOperationalContract?.globalStatus || 'In attesa'}</Badge>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <div className="px-8 pt-4">
                {financialSummary && <FinancialSummaryBar summary={financialSummary} />}
              </div>
              <Tabs defaultValue="team" className="flex-1 flex flex-col min-h-0">
                <div className="px-8 border-b bg-white">
                  <TabsList className="bg-transparent border-none p-0 h-14">
                    <TabsTrigger value="team" className="data-[state=active]:border-b-2 border-blue-600 rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Assegnazione Team</TabsTrigger>
                    <TabsTrigger value="global" className="data-[state=active]:border-b-2 border-blue-600 rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Checklist Globale</TabsTrigger>
                    <TabsTrigger value="services" className="data-[state=active]:border-b-2 border-blue-600 rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Checklist Servizi</TabsTrigger>
                  </TabsList>
                </div>
                
                <div className="flex-1 overflow-hidden bg-slate-50/30">
                  <TabsContent value="team" className="h-full m-0">
                    <ScrollArea className="h-full p-8">
                      <Card className="max-w-2xl mx-auto p-8 rounded-[2rem] border-none shadow-xl bg-white space-y-6">
                        <div className="flex items-center gap-3 border-b pb-4">
                          <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><UserCheck className="h-5 w-5" /></div>
                          <h4 className="text-sm font-black uppercase text-slate-800">Seleziona Responsabili Lavorazione</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-6 rounded-2xl border border-dashed">
                          {allUsers.filter(u => u.role === 'ufficio' || u.role === 'superadmin').map(user => (
                            <div key={user.id} className="flex items-center space-x-3 p-3 bg-white rounded-xl border shadow-sm transition-all hover:ring-2 ring-blue-500/10">
                              <Checkbox 
                                id={`assign-${user.id}`} 
                                checked={(selectedOperationalContract?.globalAssignedToIds || []).includes(user.id)}
                                onCheckedChange={(checked) => {
                                  const current = selectedOperationalContract?.globalAssignedToIds || [];
                                  const next = checked ? [...current, user.id] : current.filter(id => id !== user.id);
                                  if (selectedOperationalContract) updateJob(selectedOperationalContract.id, { globalAssignedToIds: next });
                                }}
                              />
                              <Label htmlFor={`assign-${user.id}`} className="flex-1 cursor-pointer">
                                <p className="font-bold text-xs uppercase text-slate-700">{user.name}</p>
                                <p className="text-[9px] font-black text-blue-600 uppercase">{user.role}</p>
                              </Label>
                            </div>
                          ))}
                        </div>
                        <Alert className="bg-blue-50 border-blue-100">
                          <Info className="h-4 w-4 text-blue-600" />
                          <AlertDescription className="text-[10px] font-bold text-blue-800 leading-relaxed uppercase">Gli utenti selezionati visualizzeranno questa pratica nella sezione "Le mie Lavorazioni".</AlertDescription>
                        </Alert>
                      </Card>
                    </ScrollArea>
                  </TabsContent>

                  <TabsContent value="global" className="h-full m-0">
                    <ScrollArea className="h-full p-8">
                      <Card className="max-w-3xl mx-auto p-8 rounded-[2rem] border-none shadow-xl bg-white space-y-8">
                        <div className="flex items-center justify-between border-b pb-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><CheckCircle2 className="h-5 w-5" /></div>
                            <h4 className="text-sm font-black uppercase text-slate-800">Checklist Operativa Globale</h4>
                          </div>
                          <Badge variant="secondary" className="bg-slate-100 text-slate-500 font-black text-[10px] uppercase">{(selectedOperationalContract?.globalChecklist || DEFAULT_GLOBAL_CHECKLIST).filter(c=>c.completed).length} / {(selectedOperationalContract?.globalChecklist || DEFAULT_GLOBAL_CHECKLIST).length} Completati</Badge>
                        </div>
                        
                        <div className="space-y-4">
                          {(selectedOperationalContract?.globalChecklist || DEFAULT_GLOBAL_CHECKLIST).map((chk) => (
                            <div key={chk.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all group", chk.completed ? "bg-green-50/50 border-green-100" : "bg-slate-50/50 border-slate-100")}>
                              <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleGlobalCheck(chk.id)} />
                              <div className="flex-1">
                                {editingCheckId === chk.id ? (
                                  <div className="flex gap-2 items-center">
                                    <Input 
                                      className="h-8 text-xs font-bold uppercase" 
                                      value={editingCheckValue} 
                                      onChange={e=>setEditingCheckValue(e.target.value)} 
                                      autoFocus
                                      onKeyDown={e=>e.key === 'Enter' && handleEditCheckItem(chk.id, editingCheckValue, 'global')}
                                    />
                                    <Button size="icon" variant="ghost" className="h-8 w-8 text-green-600" onClick={()=>handleEditCheckItem(chk.id, editingCheckValue, 'global')}><Check className="h-4 w-4" /></Button>
                                  </div>
                                ) : (
                                  <p className={cn("text-xs font-bold uppercase", chk.completed ? "text-green-700 line-through" : "text-slate-700")}>{chk.label}</p>
                                )}
                                {chk.completedAt && <p className="text-[9px] font-black text-green-600 mt-1 flex items-center gap-1.5"><Clock className="h-2.5 w-2.5" /> Eseguito da {chk.completedBy} il {chk.completedAt}</p>}
                              </div>
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => { setEditingCheckId(chk.id); setEditingCheckValue(chk.label); }}><Pencil className="h-3.5 w-3.5" /></Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteCheckItem(chk.id, 'global')}><Trash2 className="h-3.5 w-3.5" /></Button>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="pt-6 border-t border-dashed">
                          <Label className="text-[10px] font-black uppercase text-slate-400 mb-2 block ml-1">Aggiungi compito personalizzato</Label>
                          <div className="flex gap-2">
                            <Input 
                              placeholder="Descrivi l'attività..." 
                              className="h-11 rounded-xl bg-slate-50 border-none shadow-inner text-sm font-bold"
                              value={newGlobalCheckItem}
                              onChange={e=>setNewGlobalCheckItem(e.target.value)}
                              onKeyDown={e=>e.key === 'Enter' && handleAddGlobalCheck()}
                            />
                            <Button onClick={handleAddGlobalCheck} className="rounded-xl h-11 px-6 font-black uppercase text-[10px]">Aggiungi</Button>
                          </div>
                        </div>
                      </Card>
                    </ScrollArea>
                  </TabsContent>

                  <TabsContent value="services" className="h-full m-0">
                    <ScrollArea className="h-full p-8">
                      <div className="max-w-4xl mx-auto space-y-10 pb-20">
                        {selectedOperationalContract?.items?.map((item, idx) => (
                          <Card key={idx} className="p-8 rounded-[2rem] border-none shadow-lg bg-white space-y-6 relative overflow-hidden group">
                            <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-600" />
                            <div className="flex items-start justify-between border-b pb-4">
                              <div className="space-y-1">
                                <h4 className="text-lg font-black uppercase text-slate-800 leading-tight">{item.name}</h4>
                                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-none text-[8px] font-black uppercase">Checklist Specifica Servizio</Badge>
                              </div>
                              <Select value={item.status} onValueChange={(v:any) => {
                                const nextItems = [...(selectedOperationalContract.items || [])];
                                nextItems[idx].status = v;
                                updateJob(selectedOperationalContract.id, { items: nextItems });
                              }}>
                                <SelectTrigger className="h-9 w-36 rounded-xl font-black text-[10px] uppercase shadow-sm border-slate-200">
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

                            <div className="space-y-3">
                              {(item.operationalChecklist || []).map((chk) => (
                                <div key={chk.id} className={cn("flex items-center gap-4 p-3 rounded-xl border transition-all group", chk.completed ? "bg-green-50/30 border-green-100" : "bg-slate-50/30 border-slate-100")}>
                                  <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleServiceCheck(idx, chk.id)} />
                                  <div className="flex-1">
                                    {editingCheckId === chk.id ? (
                                      <div className="flex gap-2 items-center">
                                        <Input 
                                          className="h-8 text-xs font-bold uppercase" 
                                          value={editingCheckValue} 
                                          onChange={e=>setEditingCheckValue(e.target.value)} 
                                          autoFocus
                                          onKeyDown={e=>e.key === 'Enter' && handleEditCheckItem(chk.id, editingCheckValue, 'service', idx)}
                                        />
                                        <Button size="icon" variant="ghost" className="h-8 w-8 text-green-600" onClick={()=>handleEditCheckItem(chk.id, editingCheckValue, 'service', idx)}><Check className="h-4 w-4" /></Button>
                                      </div>
                                    ) : (
                                      <p className={cn("text-[11px] font-bold uppercase", chk.completed ? "text-green-700 line-through" : "text-slate-600")}>{chk.label}</p>
                                    )}
                                    {chk.completedAt && <p className="text-[8px] font-black text-green-600 mt-0.5 uppercase">Completato il {chk.completedAt}</p>}
                                  </div>
                                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-blue-600" onClick={() => { setEditingCheckId(chk.id); setEditingCheckValue(chk.label); }}><Pencil className="h-3 w-3" /></Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDeleteCheckItem(chk.id, 'service', idx)}><Trash2 className="h-3.5 w-3.5" /></Button>
                                  </div>
                                </div>
                              ))}
                              {(item.operationalChecklist || []).length === 0 && (
                                <p className="text-[10px] italic text-muted-foreground text-center py-4 bg-slate-50/50 rounded-xl border border-dashed">Nessuna voce dedicata.</p>
                              )}
                            </div>

                            <div className="pt-4 flex gap-2">
                              <Input 
                                placeholder="Nuova attività per questo servizio..." 
                                className="h-9 rounded-xl bg-slate-50 border-none shadow-inner text-[10px] font-bold uppercase"
                                value={newServiceCheckItem[idx] || ""}
                                onChange={e=>setNewServiceCheckItem({...newServiceCheckItem, [idx]: e.target.value})}
                                onKeyDown={e=>e.key === 'Enter' && handleAddServiceCheck(idx)}
                              />
                              <Button size="sm" variant="outline" onClick={()=>handleAddServiceCheck(idx)} className="h-9 rounded-xl font-black text-[9px] uppercase border-blue-200 text-blue-600">Aggiungi</Button>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </ScrollArea>
                  </TabsContent>
                </div>
              </Tabs>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end">
              <Button variant="outline" className="font-black rounded-2xl px-10 h-12" onClick={() => setViewingOperationalId(null)}>Chiudi Gestione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">{selectedViewContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Dettaglio Pratica Contrattuale</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintContract}>
                    <Printer className="h-4 w-4" /> Stampa Contratto
                  </Button>
                  <Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px] flex items-center", selectedViewContract?.status === 'active' ? "bg-green-600" : "bg-slate-400")}>{selectedViewContract?.status}</Badge>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <Tabs defaultValue="info" className="flex-1 flex flex-col min-h-0">
                <div className="px-8 border-b bg-white">
                  <TabsList className="bg-transparent border-none p-0 h-14">
                    <TabsTrigger value="info" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Informazioni Operative</TabsTrigger>
                    <TabsTrigger value="preview" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Anteprima Documento</TabsTrigger>
                  </TabsList>
                </div>
                
                <TabsContent value="info" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                  <ScrollArea className="flex-1">
                    <div className="p-10 max-w-4xl mx-auto space-y-10 pb-20">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><Building2 className="h-3 w-3" /> Anagrafica Cliente</h4>
                          <div>
                            <p className="font-black text-lg text-slate-800 uppercase">{allClients.find(c=>c.id===selectedViewContract?.clientId)?.name}</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase">{allClients.find(c=>c.id===selectedViewContract?.clientId)?.address}, {allClients.find(c=>c.id===selectedViewContract?.clientId)?.city}</p>
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline Pratica</h4>
                          <div className="grid grid-cols-1 gap-4">
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Data di Stipula</p><p className="font-bold text-xs">{selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd/MM/yyyy') : 'N/D'}</p></div>
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Creato Da</p><p className="font-bold text-xs uppercase text-primary">{allUsers.find(u=>u.id===selectedViewContract?.createdBy)?.name}</p></div>
                          </div>
                        </Card>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><MessageSquare className="h-3 w-3" /> Note Comunicazioni Ufficio</h4>
                          <div className="p-4 bg-slate-50 rounded-2xl border border-dashed text-xs font-medium text-slate-600 italic whitespace-pre-wrap leading-relaxed">
                            {selectedViewContract?.officeNotes || "Nessuna nota aggiuntiva acquisita."}
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><Paperclip className="h-3 w-3" /> Documenti Allegati</h4>
                          <div className="space-y-2">
                            {selectedViewContract?.attachments && selectedViewContract.attachments.length > 0 ? (
                              selectedViewContract.attachments.map((file, i) => (
                                <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer group" onClick={() => file.url && window.open(file.url, '_blank')}>
                                  <div className="flex items-center gap-3">
                                    <div className="p-2 bg-white rounded-lg border text-primary shadow-sm">
                                      <FileText className="h-4 w-4" />
                                    </div>
                                    <div className="flex flex-col">
                                      <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span>
                                      <span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span>
                                    </div>
                                  </div>
                                  <Download className="h-4 w-4 text-slate-400 group-hover:text-primary transition-colors" />
                                </div>
                              ))
                            ) : (
                              <p className="text-[10px] italic text-muted-foreground text-center py-6 border border-dashed rounded-2xl">Nessun allegato presente.</p>
                            )}
                          </div>
                        </Card>
                      </div>

                      <div className="space-y-6">
                        <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2"><Layers className="h-4 w-4 text-primary" /> Prestazioni e Partecipanti</h4>
                        {selectedViewContract?.items?.map((item, idx) => (
                          <Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden group">
                            <div className="p-6 bg-slate-50/50 flex items-center justify-between border-b">
                              <div><p className="font-black text-sm text-slate-800 uppercase">{item.name}</p><p className="text-[9px] font-bold text-muted-foreground uppercase mt-0.5">Quantità: {item.qty} • Prezzo: €{item.price.toLocaleString('it-IT')}</p></div>
                              <Badge variant="outline" className="font-black text-[9px] uppercase bg-white border-slate-200">{item.status}</Badge>
                            </div>
                            {item.trainees && item.trainees.length > 0 && (
                              <div className="p-6 space-y-4">
                                <p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Elenco Corsisti ({item.trainees.length})</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {item.trainees.map((t, tIdx) => (
                                    <div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-1 border border-slate-100 hover:bg-white transition-colors">
                                      <div className="flex items-center justify-between"><span className="font-black text-xs text-slate-700 uppercase">{t.name}</span>{t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}</div>
                                      <div className="grid grid-cols-2 gap-2 text-[9px] font-bold text-slate-500 uppercase"><span>Mansione: {t.jobRole || 'N/D'}</span><span className="text-right">{t.birthPlace}, {t.birthDate}</span></div>
                                      <div className="pt-1 mt-1 border-t border-slate-200 flex items-center gap-3">{t.email && <span className="text-[9px] flex items-center gap-1.5"><Mail className="h-2.5 w-2.5 text-primary" /> {t.email}</span>}{t.phone && <span className="text-[9px] flex items-center gap-1.5"><Phone className="h-2.5 w-2.5 text-primary" /> {t.phone}</span>}</div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </Card>
                        ))}
                      </div>
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="preview" className="flex-1 overflow-hidden m-0 p-0 bg-slate-200/50 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                  <ScrollArea className="flex-1 w-full">
                    <div className="p-10 flex flex-col items-center pb-20">
                      <div id="contract-graphical-view" className="w-full max-w-[210mm] bg-white shadow-2xl p-[10mm] min-h-[297mm] text-slate-800 flex flex-col font-serif relative box-border">
                        <div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10">
                          <div className="space-y-2">
                            {logo && <img src={logo.imageUrl} alt="Logo" width="160" className="mb-4 object-contain" />}
                            <h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2>
                            <div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">
                              Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                              P.IVA 01787260767 - Numero Verde 800980404<br />
                              Email: info@chemichal.net - Web: www.chemichal.net
                            </div>
                          </div>
                          <div className="text-right space-y-1">
                            <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none mb-2">Contratto Servizi</h1>
                            <p className="text-sm font-black text-primary uppercase">Protocollo: {selectedViewContract?.id}</p>
                            <p className="text-[10px] font-bold text-slate-400">Data Sottoscrizione: {selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd/MM/yyyy') : 'N/D'}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-12 mb-12">
                          <div className="space-y-3">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Spett.le Committente</h3>
                            {(() => {
                              const client = allClients.find(c => c.id === selectedViewContract?.clientId);
                              return (
                                <div className="space-y-1">
                                  <p className="text-lg font-black text-slate-800 uppercase">{client?.name}</p>
                                  <p className="text-[10px] font-medium text-slate-600">Sede Operativa: {client?.address}, {client?.city} ({client?.province})</p>
                                  <p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {client?.vatNumber}</p>
                                  <p className="text-[10px] font-medium text-slate-600">Email: {client?.email}</p>
                                </div>
                              );
                            })()}
                          </div>
                          <div className="space-y-3 text-right">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Incaricato</h3>
                            {(() => {
                              const creator = allUsers.find(u => u.id === selectedViewContract?.createdBy);
                              return (
                                <>
                                  <p className="text-sm font-black text-slate-800 uppercase">{creator?.name}</p>
                                  <p className="text-[9px] font-medium text-slate-400 lowercase">{creator?.email}</p>
                                  {creator?.phone && <p className="text-[9px] font-medium text-slate-400">{creator?.phone}</p>}
                                  <p className="text-[10px] font-medium text-slate-500 mt-1">Chemichal S.p.A.</p>
                                </>
                              );
                            })()}
                          </div>
                        </div>

                        <div className="space-y-6 mb-12">
                          <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Oggetto della Commissione</h3>
                          <div className="border rounded-xl overflow-hidden shadow-sm">
                            <Table>
                              <TableHeader className="bg-slate-50">
                                <TableRow>
                                  <TableHead className="font-black text-[9px] uppercase text-slate-700 py-4">Descrizione Servizio / Area</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-center text-slate-700">Quantità</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-right text-slate-700">Prezzo Un.</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-right text-slate-700 pr-6">Totale Riga</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {selectedViewContract?.items?.map((item, idx) => {
                                  const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                                  const billableQty = item.trainees && item.trainees.length > 0 
                                    ? item.trainees.filter(t => !t.isFree).length 
                                    : item.qty;
                                  return (
                                    <TableRow key={idx} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                      <TableCell className="py-4">
                                        <p className="font-black text-[11px] uppercase text-slate-800 leading-tight mb-1">{item.name}</p>
                                        <p className="text-[8px] text-primary font-bold uppercase">{serviceInfo?.category} • {serviceInfo?.subcategory}</p>
                                      </TableCell>
                                      <TableCell className="text-center font-bold text-xs">{item.qty}</TableCell>
                                      <TableCell className="text-right font-medium text-xs">€{item.price.toLocaleString('it-IT')}</TableCell>
                                      <TableCell className="text-right font-black text-primary text-xs pr-6">€{(item.price * billableQty).toLocaleString('it-IT')}</TableCell>
                                    </TableRow>
                                  );
                                })}
                              </TableBody>
                            </Table>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-12 mb-16">
                          <div className="space-y-4">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Modalità di Pagamento</h3>
                            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
                              <p className="text-[10px] font-black uppercase text-slate-700">{selectedViewContract?.paymentMethod?.replace('_', ' ')}</p>
                              {selectedViewContract?.paymentMethod === 'bonifico' && (
                                <div className="mt-3 space-y-1">
                                  <p className="text-[9px] text-slate-500 font-bold uppercase">Coordinate Bancarie Chemichal S.p.A.</p>
                                  <p className="text-xs font-mono font-bold text-primary tracking-tighter">IT26T0542441990000000155732</p>
                                </div>
                              )}
                              {selectedViewContract?.installments && selectedViewContract.installments.length > 0 && (
                                <div className="mt-5 pt-5 border-t border-dashed border-slate-300 space-y-2">
                                  <p className="text-[9px] font-black uppercase text-slate-500 tracking-widest">Piano Rateale</p>
                                  {selectedViewContract.installments.map((inst, i) => (
                                    <div key={i} className="flex justify-between text-[10px] font-medium text-slate-600">
                                      <span>Rata {i+1} ({inst.date})</span>
                                      <span className="font-bold">€{inst.amount.toLocaleString('it-IT')}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="space-y-3 bg-slate-50 p-8 rounded-[2.5rem] border border-slate-200 shadow-inner h-fit self-end">
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                              <span>Imponibile</span>
                              <span>€{selectedViewContract?.value?.toLocaleString('it-IT')}</span>
                            </div>
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                              <span>IVA 22%</span>
                              <span>€{(selectedViewContract?.value! * 0.22).toLocaleString('it-IT')}</span>
                            </div>
                            <div className="h-px bg-slate-300 my-2"></div>
                            <div className="flex justify-between text-xl font-black text-primary">
                              <span>TOTALE</span>
                              <span>€{(selectedViewContract?.value! * 1.22).toLocaleString('it-IT')}</span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
                          <div className="flex-1">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">Il Committente (Sottoscrizione Digitale)</p>
                            {selectedViewContract?.signature?.data && <img src={selectedViewContract.signature.data} alt="Firma" className="h-16 object-contain" />}
                            {selectedViewContract?.signature?.method === 'otp' && (
                              <div className="text-[10px] font-black text-green-600 italic p-4 bg-green-50 rounded-2xl border border-green-100 flex items-center gap-2">
                                <CheckCircle className="h-4 w-4" /> Validato tramite OTP WhatsApp il {selectedViewContract.signature.otpDetails?.timestamp && format(parseISO(selectedViewContract.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}
                              </div>
                            )}
                            {selectedViewContract?.signature?.method === 'email_otp' && (
                              <div className="text-[10px] font-black text-green-600 italic p-4 bg-green-50 rounded-2xl border border-green-100 flex items-center gap-2">
                                <CheckCircle className="h-4 w-4" /> Validato tramite OTP Email il {selectedViewContract.signature.otpDetails?.timestamp && format(parseISO(selectedViewContract.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}
                              </div>
                            )}
                          </div>
                          <div className="flex-1 text-right">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">Per Accettazione Chemichal S.p.A.</p>
                            {(() => {
                              const creator = allUsers.find(u => u.id === selectedViewContract?.createdBy);
                              return (
                                <p className="text-sm font-black text-slate-800 uppercase">{creator?.name}</p>
                              );
                            })()}
                          </div>
                        </div>

                        {selectedViewContract?.items?.some(i => i.trainees && i.trainees.length > 0) && (
                          <div className="mt-20 pt-20 border-t-2 border-slate-100 page-break-before">
                            <div className="flex justify-between items-center mb-8">
                              <h2 className="text-xl font-black uppercase text-slate-900 tracking-tight">Allegato A: Elenco Partecipanti</h2>
                              <Badge variant="outline" className="font-bold">Contratto: {selectedViewContract.id}</Badge>
                            </div>
                            <p className="text-[10px] text-slate-500 mb-6 font-medium italic">Il presente allegato costituisce parte integrante della commissione di servizio sopra identificata.</p>
                            
                            {selectedViewContract.items.filter(i => i.trainees && i.trainees.length > 0).map((item, sIdx) => (
                              <div key={sIdx} className="mb-10 space-y-4">
                                <div className="p-3 bg-slate-50 border-l-4 border-primary">
                                  <p className="text-[9px] font-black uppercase text-primary">Servizio Formativo</p>
                                  <p className="text-sm font-black text-slate-800 uppercase">{item.name}</p>
                                </div>
                                <Table className="border rounded-xl">
                                  <TableHeader className="bg-slate-100">
                                    <TableRow>
                                      <TableHead className="font-black text-[8px] uppercase">Nominativo</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Luogo e Data Nascita</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Mansione</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Contatti</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {item.trainees?.map((t, tIdx) => (
                                      <TableRow key={tIdx} className="border-b border-slate-100">
                                        <TableCell className="font-black text-[10px] uppercase py-3">{t.name} {t.isFree && <span className="ml-2 text-[7px] text-green-600">(OMAGGIO)</span>}</TableCell>
                                        <TableCell className="text-[9px] font-medium text-slate-600 uppercase">{t.birthPlace}, {t.birthDate}</TableCell>
                                        <TableCell className="text-[9px] font-bold text-slate-700 uppercase">{t.jobRole}</TableCell>
                                        <TableCell>
                                          <div className="flex flex-col text-[8px] text-slate-500 gap-0.5">
                                            <span className="flex items-center gap-1"><Mail className="h-2.5 w-2.5" /> {t.email}</span>
                                            <span className="flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {t.phone}</span>
                                          </div>
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <ScrollBar orientation="vertical" />
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end">
              <Button variant="outline" className="font-black rounded-2xl px-10 h-12 uppercase text-[10px] tracking-widest" onClick={() => setViewingContractId(null)}>Chiudi Dettaglio</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*" onChange={async (e) => {
          const file = e.target.files?.[0]; if(!file) return;
          const reader = new FileReader();
          reader.onload = async (ev) => {
            const data = await extractTraineeData({ imageDataUri: ev.target?.result as string });
            const next = [...(newContractData.items||[])];
            const targetIdx = next.findIndex(i => i.name.toLowerCase().includes('formazione'));
            if (targetIdx !== -1) {
              next[targetIdx].trainees = [...(next[targetIdx].trainees||[]), ...data.trainees.map(t=>({...t, id:`TRN-${Date.now()}`}))];
              next[targetIdx].qty = next[targetIdx].trainees.length;
              setNewContractData({...newContractData, items: next});
            }
          }; reader.readAsDataURL(file);
        }} />
        <input type="file" className="hidden" ref={attachmentInputRef} multiple onChange={async (e) => {
          const files = Array.from(e.target.files || []);
          if (files.length === 0) return;
          setIsUploadingAttachment(true);
          try {
            const uploads = await Promise.all(files.map(async f => {
              const url = await uploadFileToStorage(storage, f, `contracts/attachments/${Date.now()}_${f.name}`);
              return { name: f.name, size: (f.size/1024).toFixed(1) + " KB", url };
            }));
            setNewContractData({...newContractData, attachments: [...(newContractData.attachments||[]), ...uploads]});
            toast({ title: "Documenti Allegati" });
          } finally { setIsUploadingAttachment(false); }
        }} />
      </div>
    </DashboardLayout>
  );

  function handleSelectClient(clientId: string) {
    const nowStr = format(new Date(), 'yyyy-MM-dd');
    setNewContractData({
      ...newContractData, 
      clientId,
      startDate: nowStr,
      technicalDeadline: calculateBusinessDeadline(nowStr)
    });
  }
}
