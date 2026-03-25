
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
  FileBadge,
  ShieldCheck,
  FileUp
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
import { Contract, Client, TraineeInfo, ContractLineItem, Service, Installment, PaymentEntry, PaymentStatus, OperationalChecklistItem, User, Quote, TaxDocument } from "@/lib/types";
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
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";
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

  // Installment Editing State
  const [isEditingInstallmentOpen, setIsEditingInstallmentOpen] = useState(false);
  const [targetEditInstallmentIdx, setTargetEditInstallmentIdx] = useState<number | null>(null);
  const [editInstallmentDate, setEditInstallmentDate] = useState("");
  const [editInstallmentAmount, setEditInstallmentAmount] = useState("");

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
  const fiscalDocInputRef = useRef<HTMLInputElement>(null);

  const [newPaymentAmount, setNewPaymentAmount] = useState<string>("");
  const [newPaymentDate, setNewPaymentDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [newPaymentMethod, setNewPaymentMethod] = useState<string>("bonifico");
  const [newPaymentNote, setNewPaymentNote] = useState<string>("");
  
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [isUploadingFiscal, setIsUploadingFiscal] = useState(false);
  const [targetFiscalType, setTargetFiscalType] = useState<'pro-forma' | 'fattura' | null>(null);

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
    const existingClient = allClients.find(c => c.id === quote.clientId || (c.vatNumber === quote.vatNumber && quote.vatNumber));
    if (existingClient) {
      finalClientId = existingClient.id;
    } else {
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
      toast({ title: "Nuovo Cliente Creato" });
    }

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

    updateQuote(quote.id, { status: 'converted' });
    setStep(3);
    setShowQuoteSearch(false);
    toast({ title: "Preventivo Importato" });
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

  const handleSaveContract = (status: 'active' | 'draft') => {
    if (!currentUserProfile) return;
    
    let finalSignature: any = null;
    if (signatureMethod === 'grafica') {
      const canvas = canvasRef.current;
      if (canvas && hasSignature) {
        finalSignature = { method: 'grafica', data: canvas.toDataURL('image/png') };
      }
    } else if (signatureMethod === 'otp' || signatureMethod === 'email_otp') {
      if (enteredOtp === randomOtp) {
        finalSignature = { method: signatureMethod, otpDetails: { code: randomOtp, timestamp: new Date().toISOString() } };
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
      globalChecklist: newContractData.globalChecklist && newContractData.globalChecklist.length > 0 ? newContractData.globalChecklist : DEFAULT_GLOBAL_CHECKLIST,
      globalAssignedToIds: newContractData.globalAssignedToIds || []
    } as Contract;

    const dataToSave = JSON.parse(JSON.stringify(finalContract));
    if (editingJobId) updateJob(editingJobId, dataToSave);
    else addJob(dataToSave);

    if (status === 'active') {
      const client = allClients.find(c => c.id === finalContract.clientId);
      addNotification({
        title: "Nuovo Contratto Ricevuto",
        message: `Acquisita nuova pratica ${finalContract.id} per il cliente ${client?.name || 'N/D'}. In attesa di lavorazione ufficio.`,
        type: 'status_change',
        metadata: {
          contractId: finalContract.id,
          clientId: finalContract.clientId,
          clientName: client?.name,
          authorId: currentUserProfile.id,
          authorName: currentUserProfile.name
        }
      });
    }

    setIsNewJobOpen(false);
    resetWizard();
    toast({ title: status === 'active' ? "Contratto Acquisito" : "Bozza Salvata" });
  };

  const selectedViewContract = useMemo(() => allJobs.find(j => j.id === viewingContractId), [allJobs, viewingContractId]);
  const selectedPaymentContract = useMemo(() => allJobs.find(j => j.id === viewingPaymentsId), [allJobs, viewingPaymentsId]);
  const selectedOperationalContract = useMemo(() => allJobs.find(j => j.id === viewingOperationalId), [allJobs, viewingOperationalId]);

  const financialSummary = useMemo(() => {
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
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map(s => s.outerHTML).join('');
    printWindow.document.write(`<html><head><title>Stampa Contratto</title>${styles}<style>body{background:white!important;padding:0!important;margin:0!important;font-family:serif;}#contract-graphical-view{box-shadow:none!important;border:none!important;margin:0 auto!important;width:210mm!important;padding:10mm!important;box-sizing:border-box!important;min-height:297mm!important;}@page{size:A4;margin:0;}.page-break{page-break-before:always;}*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}table{page-break-inside:auto;width:100%;border-collapse:collapse;}tr{page-break-inside:avoid;page-break-after:auto;}</style></head><body>${content.outerHTML}</body></html>`);
    printWindow.document.close();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
  };

  const handleRegisterPayment = () => {
    if (!selectedPaymentContract || !newPaymentAmount) return;
    const amount = parseFloat(newPaymentAmount);
    const payment: PaymentEntry = { id: editingPaymentId || `PAY-${Date.now()}`, amount, date: format(parseISO(newPaymentDate), 'dd/MM/yyyy'), method: newPaymentMethod, note: newPaymentNote };
    let nextPayments = [...(selectedPaymentContract.payments || [])];
    if (editingPaymentId) nextPayments = nextPayments.map(p => p.id === editingPaymentId ? payment : p);
    else nextPayments.push(payment);
    
    const totalCollected = (selectedPaymentContract.initialPayment || 0) + nextPayments.reduce((acc, p) => acc + p.amount, 0) + (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    const totalDue = selectedPaymentContract.value + (selectedPaymentContract.value * 0.22);
    let status: PaymentStatus = totalCollected >= totalDue - 0.01 ? 'saldato' : (selectedPaymentContract.installments && selectedPaymentContract.installments.length > 0 ? 'pagamento_rateale' : 'parziale');
    
    updateJob(selectedPaymentContract.id, { payments: nextPayments, paymentStatus: status });

    if (status === 'saldato' && selectedPaymentContract.paymentStatus !== 'saldato') {
      addNotification({
        title: "Contratto Saldato",
        message: `Il contratto ${selectedPaymentContract.id} per il cliente ${allClients.find(c=>c.id===selectedPaymentContract.clientId)?.name} è stato saldato completamente.`,
        type: 'status_change',
        metadata: {
          contractId: selectedPaymentContract.id,
          clientId: selectedPaymentContract.clientId,
          consultantId: selectedPaymentContract.createdBy
        }
      });
    }

    setNewPaymentAmount(""); setNewPaymentNote(""); setEditingPaymentId(null);
    toast({ title: editingPaymentId ? "Pagamento Aggiornato" : "Pagamento Registrato" });
  };

  const handleEditPayment = (p: PaymentEntry) => {
    setEditingPaymentId(p.id); setNewPaymentAmount(p.amount.toString()); setNewPaymentMethod(p.method); setNewPaymentNote(p.note || "");
    try { const parts = p.date.split('/'); setNewPaymentDate(`${parts[2]}-${parts[1]}-${parts[0]}`); } catch (e) { setNewPaymentDate(format(new Date(), 'yyyy-MM-dd')); }
  };

  const handleRemovePayment = (pId: string) => {
    if (!selectedPaymentContract) return;
    const nextPayments = selectedPaymentContract.payments?.filter(x => x.id !== pId) || [];
    const totalCollected = (selectedPaymentContract.initialPayment || 0) + nextPayments.reduce((acc, p) => acc + p.amount, 0) + (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    const totalDue = selectedPaymentContract.value + (selectedPaymentContract.value * 0.22);
    let status: PaymentStatus = totalCollected >= totalDue - 0.01 ? 'saldato' : 'parziale';
    updateJob(selectedPaymentContract.id, { payments: nextPayments, paymentStatus: status });
    toast({ title: "Pagamento Rimosso" });
  };

  const handleConfirmInstallment = () => {
    if (!selectedPaymentContract || targetInstallmentIdx === null) return;
    const nextInstallments = [...(selectedPaymentContract.installments || [])];
    nextInstallments[targetInstallmentIdx] = { ...nextInstallments[targetInstallmentIdx], paid: true, paidDate: format(parseISO(installmentCollectionDate), 'dd/MM/yyyy') };
    
    const totalCollected = (selectedPaymentContract.initialPayment || 0) + (selectedPaymentContract.payments || []).reduce((acc, p) => acc + p.amount, 0) + nextInstallments.filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    const totalDue = selectedPaymentContract.value + (selectedPaymentContract.value * 0.22);
    const isNowSaldato = totalCollected >= totalDue - 0.01;

    updateJob(selectedPaymentContract.id, { 
      installments: nextInstallments,
      paymentStatus: isNowSaldato ? 'saldato' : selectedPaymentContract.paymentStatus
    });

    if (isNowSaldato && selectedPaymentContract.paymentStatus !== 'saldato') {
      addNotification({
        title: "Contratto Saldato",
        message: `Il contratto ${selectedPaymentContract.id} per il cliente ${allClients.find(c=>c.id===selectedPaymentContract.clientId)?.name} è stato saldato completamente con l'incasso dell'ultima rata.`,
        type: 'status_change',
        metadata: {
          contractId: selectedPaymentContract.id,
          clientId: selectedPaymentContract.clientId,
          consultantId: selectedPaymentContract.createdBy
        }
      });
    }

    setIsConfirmingInstallmentOpen(false); setTargetInstallmentIdx(null);
    toast({ title: "Incasso Rata Registrato" });
  };

  const handleResetInstallment = (idx: number) => {
    if (!selectedPaymentContract) return;
    const nextInst = [...(selectedPaymentContract.installments || [])];
    nextInst[idx] = { ...nextInst[idx], paid: false, paidDate: undefined };
    updateJob(selectedPaymentContract.id, { installments: nextInst });
    toast({ title: "Stato Rata Ripristinato" });
  };

  const handleUpdateInstallment = () => {
    if (!selectedPaymentContract || targetEditInstallmentIdx === null) return;
    const nextInst = [...(selectedPaymentContract.installments || [])];
    nextInst[targetEditInstallmentIdx] = {
      ...nextInst[targetEditInstallmentIdx],
      date: format(parseISO(editInstallmentDate), 'dd/MM/yyyy'),
      amount: parseFloat(editInstallmentAmount) || 0
    };
    updateJob(selectedPaymentContract.id, { installments: nextInst });
    setIsEditingInstallmentOpen(false);
    setTargetEditInstallmentIdx(null);
    toast({ title: "Rata Aggiornata" });
  };

  const handleRemoveInstallment = (idx: number) => {
    if (!selectedPaymentContract) return;
    const nextInst = [...(selectedPaymentContract.installments || [])];
    nextInst.splice(idx, 1);
    updateJob(selectedPaymentContract.id, { installments: nextInst });
    toast({ title: "Rata Rimossa" });
  };

  const handleGeneratePostInstallments = () => {
    if (!selectedPaymentContract || !financialSummary) return;
    const residual = financialSummary.residual;
    if (residual <= 0.01) { toast({ title: "Saldo Completo", variant: "destructive" }); return; }
    const count = parseInt(postInstallmentsCount);
    const amountPerInst = parseFloat((residual / count).toFixed(2));
    const list: Installment[] = [];
    let currentStartDate = parseISO(newPlanStartDate);
    for (let i = 0; i < count; i++) {
      list.push({ date: format(currentStartDate, 'dd/MM/yyyy'), amount: i === count - 1 ? residual - (amountPerInst * (count - 1)) : amountPerInst, paid: false });
      currentStartDate = addMonths(currentStartDate, 1);
    }
    updateJob(selectedPaymentContract.id, { installments: list, paymentStatus: 'pagamento_rateale' });
    toast({ title: "Piano Rateale Generato" });
  };

  const handleUploadFiscalDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedPaymentContract || !targetFiscalType) return;
    setIsUploadingFiscal(true);
    try {
      const fileName = `${Date.now()}_${file.name}`;
      const path = `contracts/${selectedPaymentContract.id}/fiscal/${fileName}`;
      const url = await uploadFileToStorage(storage, file, path);
      const newDoc: TaxDocument = { id: `TAX-${Date.now()}`, name: file.name, type: targetFiscalType, url, uploadedAt: format(new Date(), 'dd/MM/yyyy HH:mm') };
      const nextDocs = [...(selectedPaymentContract.taxDocuments || []), newDoc];
      updateJob(selectedPaymentContract.id, { taxDocuments: nextDocs });
      toast({ title: "Documento Caricato" });
    } catch (err) { toast({ title: "Errore caricamento", variant: "destructive" }); }
    finally { setIsUploadingFiscal(false); setTargetFiscalType(null); if (fiscalDocInputRef.current) fiscalDocInputRef.current.value = ""; }
  };

  const handleRemoveFiscalDoc = (docId: string) => {
    if (!selectedPaymentContract) return;
    const nextDocs = selectedPaymentContract.taxDocuments?.filter(d => d.id !== docId) || [];
    updateJob(selectedPaymentContract.id, { taxDocuments: nextDocs });
    toast({ title: "Documento Rimosso" });
  };

  const handleArchiveContract = (id: string) => {
    const job = allJobs.find(j => j.id === id);
    if (!job) return;
    const totalCollected = (job.initialPayment || 0) + (job.payments || []).reduce((acc, p) => acc + p.amount, 0) + (job.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    const residual = (job.value + (job.value * 0.22)) - totalCollected;
    if (residual >= 0.01 || job.globalStatus !== 'completed') { toast({ title: "Archiviazione non permessa", variant: "destructive" }); return; }
    updateJob(id, { status: 'archived' });
    toast({ title: "Contratto Archiviato" });
  };

  const FinancialSummaryBar = ({ summary }: { summary: any }) => (
    <div className="grid grid-cols-3 gap-4 mb-6">
      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner text-center"><p className="text-[9px] font-black uppercase text-slate-400 tracking-widest mb-1">Totale Contrattualizzato</p><p className="text-xl font-black text-slate-800">€{summary.totalLordo.toLocaleString('it-IT')}</p></div>
      <div className="p-4 bg-green-50 rounded-2xl border border-green-100 shadow-inner text-center"><p className="text-[9px] font-black uppercase text-green-600 tracking-widest mb-1">Incassato Reale</p><p className="text-xl font-black text-green-700">€{summary.totalCollected.toLocaleString('it-IT')}</p></div>
      <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10 shadow-inner text-center"><p className="text-[9px] font-black uppercase text-primary tracking-widest mb-1">Residuo a Saldo</p><p className="text-xl font-black text-primary">€{summary.residual.toLocaleString('it-IT')}</p></div>
    </div>
  );

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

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
                  <SelectContent><SelectItem value="all">Tutti i consulenti</SelectItem>{availableConsultantsForFilter.map(u=>(<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}</SelectContent>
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
                    const totalCollected = (job.initialPayment || 0) + (job.payments || []).reduce((acc, p) => acc + p.amount, 0) + (job.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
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
                        {(isAdminOrOffice || isCapoArea) && (<TableCell className="text-[10px] font-black uppercase text-slate-500">{creator?.name || 'N/D'}</TableCell>)}
                        <TableCell className="font-black text-slate-800">€{(job.value + (job.value * 0.22)).toLocaleString('it-IT')}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[8px] uppercase font-black">{job.paymentStatus?.replace('_', ' ')}</Badge></TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1.5 w-[100px]">
                            <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-tighter"><span className={cn(job.globalStatus === 'completed' ? "text-green-600" : job.globalStatus === 'in_progress' ? "text-blue-600" : "text-slate-400")}>{job.globalStatus?.replace('_', ' ') || 'pending'}</span><span>{progress}%</span></div>
                            <Progress value={progress} className="h-1 shadow-inner" />
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1">
                            {job.status === 'draft' ? (<Button variant="ghost" size="icon" className="h-8 w-8 text-amber-600" onClick={() => handleEditDraft(job)}><Edit2 className="h-4 w-4" /></Button>) : (
                              <>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(job.id)} title="Vedi Dettagli"><Eye className="h-4 w-4" /></Button>
                                {isAdminOrOffice ? (
                                  <>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600" onClick={() => handleEditContract(job)} title="Modifica Pratica"><Pencil className="h-4 w-4" /></Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => setViewingOperationalId(job.id)} title="Gestione Lavorazione"><ListTodo className="h-4 w-4" /></Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => setViewingPaymentsId(job.id)} title="Gestisci Pagamenti"><Euro className="h-4 w-4" /></Button>
                                  </>
                                ) : (<Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => setViewingPaymentsId(job.id)} title="Visualizza Pagamenti"><Wallet className="h-4 w-4" /></Button>)}
                                {isAdminOrOffice && job.status !== 'archived' && (
                                  <Button variant="ghost" size="icon" className={cn("h-8 w-8 text-slate-500", (residual >= 0.01 || job.globalStatus !== 'completed') && "opacity-20 cursor-not-allowed")} onClick={() => handleArchiveContract(job.id)} title="Archivia Contratto"><Archive className="h-4 w-4" /></Button>
                                )}
                              </>
                            )}
                            {isAdminOrOffice && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger>
                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                  <AlertDialogHeader><div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div><AlertDialogTitle className="text-2xl font-black">Elimina Contratto</AlertDialogTitle><AlertDialogDescription className="text-sm font-medium text-slate-600">Sei sicuro di voler eliminare il contratto <strong>{job.id}</strong>?</AlertDialogDescription></AlertDialogHeader>
                                  <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2"><AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel><AlertDialogAction onClick={() => deleteJob(job.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina Definitivamente</AlertDialogAction></AlertDialogFooter>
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

        {/* Modal Gestione Finanziaria */}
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
              <div className="px-8 pt-6">{financialSummary && <FinancialSummaryBar summary={financialSummary} />}</div>
              <Tabs defaultValue="history" className="flex-1 flex flex-col min-h-0">
                <div className="px-8 border-b bg-white">
                  <TabsList className="bg-transparent border-none p-0 h-14">
                    <TabsTrigger value="history" className="data-[state=active]:border-b-2 border-green-600 rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Incassi Registrati</TabsTrigger>
                    {isAdminOrOffice && (<TabsTrigger value="register" className="data-[state=active]:border-b-2 border-green-600 rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">{editingPaymentId ? 'Modifica Incasso' : 'Nuovo Incasso'}</TabsTrigger>)}
                    <TabsTrigger value="installments" className="data-[state=active]:border-b-2 border-green-600 rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Piano Rateale</TabsTrigger>
                    <TabsTrigger value="fiscal" className="data-[state=active]:border-b-2 border-green-600 rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Documenti Fiscali</TabsTrigger>
                  </TabsList>
                </div>
                
                <div className="flex-1 overflow-hidden bg-slate-50/30">
                  <TabsContent value="history" className="h-full m-0">
                    <ScrollArea className="h-full p-8">
                      <div className="max-w-4xl mx-auto space-y-6">
                        <div className="flex items-center justify-between border-b pb-3"><h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest px-1">Log Movimenti Finanziari</h4><Badge variant="outline" className="text-[9px] font-black uppercase">{(selectedPaymentContract?.payments?.length || 0) + (selectedPaymentContract?.initialPayment ? 1 : 0)} Operazioni</Badge></div>
                        <div className="space-y-3">
                          {selectedPaymentContract?.initialPayment ? (
                            <div className="p-4 bg-white rounded-2xl border border-slate-100 flex items-center justify-between shadow-sm">
                              <div className="flex items-center gap-4"><div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Banknote className="h-4 w-4" /></div><div><p className="text-[9px] font-black uppercase text-blue-600">Acconto Iniziale</p><p className="text-xs font-bold text-slate-500 uppercase">{format(parseISO(selectedPaymentContract.startDate), 'dd/MM/yyyy')}</p></div></div>
                              <span className="text-lg font-black text-slate-800">€{selectedPaymentContract.initialPayment.toLocaleString('it-IT')}</span>
                            </div>
                          ) : null}
                          {selectedPaymentContract?.payments?.map((p, i) => (
                            <div key={i} className="p-4 bg-white rounded-2xl border border-slate-100 flex items-center justify-between shadow-sm group">
                              <div className="flex items-center gap-4"><div className="p-2 bg-green-50 text-green-600 rounded-lg"><CheckCircle className="h-4 w-4" /></div><div><p className="text-sm font-black text-slate-800 uppercase">{p.method}</p><p className="text-[10px] font-bold text-slate-500 uppercase">{p.date} {p.note ? `• ${p.note}` : ''}</p></div></div>
                              <div className="flex items-center gap-4"><span className="text-lg font-black text-slate-800">€{p.amount.toLocaleString('it-IT')}</span>{isAdminOrOffice && (<div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => handleEditPayment(p)}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemovePayment(p.id)}><Trash2 className="h-4 w-4" /></Button></div>)}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </ScrollArea>
                  </TabsContent>

                  {isAdminOrOffice && (
                    <TabsContent value="register" className="h-full m-0">
                      <ScrollArea className="h-full p-8">
                        <Card className="max-w-2xl mx-auto p-8 rounded-[2rem] border-none shadow-xl bg-white space-y-8">
                          <div className="flex items-center gap-3 border-b pb-4"><div className="p-2 bg-green-100 text-green-600 rounded-lg">{editingPaymentId ? <Edit2 className="h-5 w-5" /> : <PlusCircle className="h-5 w-5" />}</div><h4 className="text-sm font-black uppercase text-slate-800">{editingPaymentId ? 'Modifica Incasso' : 'Registra Nuovo Incasso'}</h4></div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Importo (€)</Label><div className="relative"><Euro className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" /><Input type="number" placeholder="0.00" className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner text-xl font-black pl-12 text-green-600" value={newPaymentAmount} onChange={e=>setNewPaymentAmount(e.target.value)}/></div></div>
                            <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Data Ricezione</Label><Input type="date" className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner font-bold" value={newPaymentDate} onChange={e=>setNewPaymentDate(e.target.value)} /></div>
                            <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Metodo</Label><Select value={newPaymentMethod} onValueChange={setNewPaymentMethod}><SelectTrigger className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="bonifico">Bonifico</SelectItem><SelectItem value="assegno">Assegno</SelectItem><SelectItem value="contanti">Contanti</SelectItem><SelectItem value="stripe">Carta / Online</SelectItem></SelectContent></Select></div>
                            <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Note / Rif. Fattura</Label><Input placeholder="es. Saldo acconto..." className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner" value={newPaymentNote} onChange={e=>setNewPaymentNote(e.target.value)} /></div>
                          </div>
                          <div className="flex gap-3">{editingPaymentId && <Button variant="ghost" className="flex-1 h-14 font-bold rounded-2xl" onClick={() => { setEditingPaymentId(null); setNewPaymentAmount(""); setNewPaymentNote(""); }}>Annulla</Button>}<Button onClick={handleRegisterPayment} disabled={!newPaymentAmount} className="flex-[2] h-14 bg-green-600 hover:bg-green-700 rounded-2xl font-black text-lg shadow-lg gap-2">{editingPaymentId ? 'Salva Modifiche' : 'Conferma Registrazione'} <Check className="h-5 w-5" /></Button></div>
                        </Card>
                      </ScrollArea>
                    </TabsContent>
                  )}

                  <TabsContent value="installments" className="h-full m-0">
                    <ScrollArea className="h-full p-8">
                      <div className="max-w-4xl mx-auto space-y-10">
                        {selectedPaymentContract?.installments && selectedPaymentContract.installments.length > 0 && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {selectedPaymentContract.installments.map((inst, i) => (
                              <Card key={i} className="p-5 rounded-2xl border-none shadow-md bg-white flex items-center justify-between group">
                                <div className="flex items-center gap-4">
                                  <div className={cn("p-2.5 rounded-xl", inst.paid ? "bg-green-100 text-green-600" : "bg-slate-100 text-slate-400")}>{inst.paid ? <CheckCircle2 className="h-5 w-5" /> : <Clock className="h-5 w-5" />}</div>
                                  <div><p className="text-[10px] font-black uppercase text-slate-400">Rata {i + 1} ({inst.date})</p><p className="text-lg font-black text-slate-800">€{inst.amount.toLocaleString('it-IT')}</p>{inst.paid && inst.paidDate && <p className="text-[9px] font-bold text-green-600 uppercase">Incassata il {inst.paidDate}</p>}</div>
                                </div>
                                {isAdminOrOffice && (
                                  <div className="flex gap-1">
                                    {!inst.paid ? (
                                      <>
                                        <Button size="sm" className="bg-green-600 hover:bg-green-700 rounded-xl font-black text-[9px] uppercase px-4 h-8" onClick={() => { setTargetInstallmentIdx(i); setIsConfirmingInstallmentOpen(true); }}>Incassa</Button>
                                        <Button size="sm" variant="ghost" className="text-primary h-8 w-8 p-0" onClick={() => { 
                                          setTargetEditInstallmentIdx(i); setEditInstallmentAmount(inst.amount.toString());
                                          try { const pts = inst.date.split('/'); setEditInstallmentDate(`${pts[2]}-${pts[1]}-${pts[0]}`); } catch(e) { setEditInstallmentDate(""); }
                                          setIsEditingInstallmentOpen(true); 
                                        }}><Pencil className="h-3.5 w-3.5" /></Button>
                                        <Button size="sm" variant="ghost" className="text-destructive h-8 w-8 p-0" onClick={() => handleRemoveInstallment(i)}><Trash2 className="h-3.5 w-3.5" /></Button>
                                      </>
                                    ) : (
                                      <Button size="sm" variant="ghost" className="text-amber-600 font-black text-[9px] uppercase h-8 px-3" onClick={() => handleResetInstallment(i)}><RefreshCw className="h-3 w-3 mr-1" /> Ripristina</Button>
                                    )}
                                  </div>
                                )}
                              </Card>
                            ))}
                          </div>
                        )}

                        {isAdminOrOffice && (
                          <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-6 text-center">
                            <div className="p-4 bg-slate-50 rounded-full w-fit mx-auto"><Wallet className="h-10 w-10 text-slate-300" /></div>
                            <div className="space-y-2">
                              <h4 className="text-xl font-black text-slate-800">{selectedPaymentContract?.installments?.length ? 'Aggiorna / Rigenera Piano' : 'Nessun piano rateale'}</h4>
                              <p className="text-sm text-muted-foreground">Crea un nuovo piano basato sul residuo di €{financialSummary?.residual.toLocaleString('it-IT')}.</p>
                            </div>
                            <div className="p-6 bg-slate-50 rounded-[2rem] border border-dashed flex flex-col md:flex-row items-end gap-4 max-w-lg mx-auto">
                              <div className="space-y-2 flex-1 w-full text-left"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Rate</Label><Select value={postInstallmentsCount} onValueChange={setPostInstallmentsCount}><SelectTrigger className="h-11 rounded-xl bg-white"><SelectValue /></SelectTrigger><SelectContent>{[2,3,4,6,12].map(n => <SelectItem key={n} value={n.toString()}>{n} Rate</SelectItem>)}</SelectContent></Select></div>
                              <div className="space-y-2 flex-1 w-full text-left"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Inizio</Label><Input type="date" value={newPlanStartDate} onChange={e=>setNewPlanStartDate(e.target.value)} className="h-11 rounded-xl bg-white" /></div>
                              <Button onClick={handleGeneratePostInstallments} className="h-11 px-6 rounded-xl font-black">Genera Piano</Button>
                            </div>
                          </Card>
                        )}
                      </div>
                    </ScrollArea>
                  </TabsContent>

                  <TabsContent value="fiscal" className="h-full m-0">
                    <ScrollArea className="h-full p-8">
                      <div className="max-w-4xl mx-auto space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <Card className="p-8 rounded-[2rem] bg-white border-none shadow-xl space-y-6">
                            <div className="flex items-center justify-between border-b pb-4"><h4 className="text-xs font-black uppercase text-slate-800 flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /> Fattura Pro-Forma</h4>{isAdminOrOffice && (<Button variant="outline" size="sm" className="h-8 rounded-xl font-black text-[9px] uppercase gap-2" onClick={() => { setTargetFiscalType('pro-forma'); fiscalDocInputRef.current?.click(); }} disabled={isUploadingFiscal}>{isUploadingFiscal ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />} Carica</Button>)}</div>
                            <div className="space-y-3">
                              {selectedPaymentContract?.taxDocuments?.filter(d => d.type === 'pro-forma').map(doc => (<div key={doc.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border group"><div className="flex items-center gap-3"><FileText className="h-4 w-4 text-primary" /><span className="text-xs font-bold uppercase truncate max-w-[120px]">{doc.name}</span></div><div className="flex gap-1"><Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={() => window.open(doc.url, '_blank')}><Eye className="h-3.5 w-3.5" /></Button>{isAdminOrOffice && <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveFiscalDoc(doc.id)}><Trash2 className="h-3.5 w-3.5" /></Button>}</div></div>))}
                              {(!selectedPaymentContract?.taxDocuments?.some(d => d.type === 'pro-forma')) && (<p className="text-[10px] italic text-center py-4 text-slate-400">Nessun documento pro-forma.</p>)}
                            </div>
                          </Card>
                          <Card className="p-8 rounded-[2rem] bg-white border-none shadow-xl space-y-6">
                            <div className="flex items-center justify-between border-b pb-4"><h4 className="text-xs font-black uppercase text-slate-800 flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-600" /> Fattura Elettronica</h4>{isAdminOrOffice && (<TooltipProvider><Tooltip><TooltipTrigger asChild><span><Button variant="outline" size="sm" className="h-8 rounded-xl font-black text-[9px] uppercase gap-2" onClick={() => { setTargetFiscalType('fattura'); fiscalDocInputRef.current?.click(); }} disabled={isUploadingFiscal || (financialSummary?.residual || 0) > 0.01}>{isUploadingFiscal ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />} Carica</Button></span></TooltipTrigger>{(financialSummary?.residual || 0) > 0.01 && (<TooltipContent className="bg-red-600 text-white border-none font-bold uppercase text-[9px]">Attendi il saldo totale</TooltipContent>)}</Tooltip></TooltipProvider>)}</div>
                            <div className="space-y-3">
                              {selectedPaymentContract?.taxDocuments?.filter(d => d.type === 'fattura').map(doc => (<div key={doc.id} className="flex items-center justify-between p-3 bg-green-50 rounded-xl border border-green-100 group"><div className="flex items-center gap-3"><CheckCircle className="h-4 w-4 text-green-600" /><span className="text-xs font-bold uppercase truncate max-w-[120px]">{doc.name}</span></div><div className="flex gap-1"><Button variant="ghost" size="icon" className="h-7 w-7 text-green-600" onClick={() => window.open(doc.url, '_blank')}><Eye className="h-3.5 w-3.5" /></Button>{isAdminOrOffice && <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveFiscalDoc(doc.id)}><Trash2 className="h-3.5 w-3.5" /></Button>}</div></div>))}
                              {(!selectedPaymentContract?.taxDocuments?.some(d => d.type === 'fattura')) && (<p className="text-[10px] italic text-center py-4 text-slate-400">In attesa del saldo.</p>)}
                            </div>
                          </Card>
                        </div>
                        <input type="file" className="hidden" ref={fiscalDocInputRef} accept=".pdf" onChange={handleUploadFiscalDoc} />
                      </div>
                    </ScrollArea>
                  </TabsContent>
                </div>
              </Tabs>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end"><Button variant="outline" className="font-black rounded-2xl px-10 h-12" onClick={() => setViewingPaymentsId(null)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Modifica Rata Singola */}
        <Dialog open={isEditingInstallmentOpen} onOpenChange={setIsEditingInstallmentOpen}>
          <DialogContent className="sm:max-w-[400px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 bg-primary/5 border-b border-primary/10 text-center">
              <div className="p-4 bg-primary/10 text-primary rounded-full w-fit mx-auto mb-4"><Pencil className="h-10 w-10" /></div>
              <DialogTitle className="text-xl font-black">Modifica Rata</DialogTitle>
            </DialogHeader>
            <div className="p-8 space-y-6">
              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Data Scadenza</Label><Input type="date" value={editInstallmentDate} onChange={e=>setEditInstallmentDate(e.target.value)} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold" /></div>
              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Importo Rata (€)</Label><div className="relative"><Euro className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" /><Input type="number" value={editInstallmentAmount} onChange={e=>setEditInstallmentAmount(e.target.value)} className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner text-xl font-black pl-12 text-primary" /></div></div>
            </div>
            <DialogFooter className="p-8 bg-slate-50 border-t flex flex-row items-center justify-between"><Button variant="ghost" onClick={()=>setIsEditingInstallmentOpen(false)} className="font-bold rounded-xl px-6 h-12">Annulla</Button><Button onClick={handleUpdateInstallment} className="bg-primary text-white font-black px-10 rounded-xl h-12">Salva Rata</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Conferma Incasso Rata */}
        <Dialog open={isConfirmingInstallmentOpen} onOpenChange={setIsConfirmingInstallmentOpen}>
          <DialogContent className="sm:max-w-[400px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 bg-green-50 border-b border-green-100 text-center">
              <div className="p-4 bg-green-100 text-green-600 rounded-full w-fit mx-auto mb-4"><CheckCircle2 className="h-10 w-10" /></div>
              <DialogTitle className="text-xl font-black">Conferma Incasso Rata</DialogTitle>
            </DialogHeader>
            <div className="p-8 space-y-6">
              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Data Incasso</Label><Input type="date" value={installmentCollectionDate} onChange={e=>setInstallmentCollectionDate(e.target.value)} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold" /></div>
              {targetInstallmentIdx !== null && selectedPaymentContract?.installments && (<div className="p-4 bg-slate-50 rounded-2xl border text-center"><p className="text-[10px] font-black uppercase text-slate-400">Importo</p><p className="text-3xl font-black text-slate-800">€{selectedPaymentContract.installments[targetInstallmentIdx].amount.toLocaleString('it-IT')}</p></div>)}
            </div>
            <DialogFooter className="p-8 bg-slate-50 border-t flex flex-row items-center justify-between"><Button variant="ghost" onClick={()=>setIsConfirmingInstallmentOpen(false)} className="font-bold rounded-xl px-6 h-12">Annulla</Button><Button onClick={handleConfirmInstallment} className="bg-green-600 hover:bg-green-700 text-white font-black px-10 rounded-xl h-12">Conferma</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Wizard Nuova Pratica (Step base) */}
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
                            <Button variant="outline" className="relative w-full h-14 rounded-2xl font-black gap-2 bg-white border-none shadow-xl" onClick={() => setShowQuoteSearch(!showQuoteSearch)}><FileBadge className={cn("h-5 w-5", showQuoteSearch ? "text-primary" : "text-slate-400")} /> {showQuoteSearch ? "Torna a Ricerca Cliente" : "Importa da Preventivo"}</Button>
                          </div>
                        )}
                      </div>
                      <Separator />
                      {showQuoteSearch ? (
                        <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
                          <div className="relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" /><Input placeholder="Cerca preventivo..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={quoteSearch} onChange={e=>setQuoteSearch(e.target.value)}/></div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {accessibleQuotes.filter(q => (q.status === 'pending' || q.status === 'accepted') && (q.id.toLowerCase().includes(quoteSearch.toLowerCase()) || q.clientName.toLowerCase().includes(quoteSearch.toLowerCase()))).slice(0, 6).map(q => (
                              <Card key={q.id} className="p-6 border-2 border-transparent bg-white shadow-sm hover:border-primary/30 cursor-pointer transition-all flex items-center justify-between group" onClick={() => handleImportQuote(q)}>
                                <div className="min-w-0 pr-4"><p className="text-[10px] font-black text-primary uppercase mb-1">{q.id}</p><p className="font-black text-xs uppercase truncate text-slate-800">{q.clientName}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">€{(q.value * 1.22).toLocaleString('it-IT')}</p></div>
                                <ArrowRight className="h-5 w-5 text-slate-300 group-hover:text-primary transition-colors" />
                              </Card>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-6 animate-in slide-in-from-left-4 duration-500">
                          <div className="relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" /><Input placeholder="Cerca cliente (min. 2 lettere)..." value={clientSearch} onChange={e=>setClientSearch(e.target.value)} className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" /></div>
                          {clientSearch.trim().length >= 2 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {accessibleClientsForSearch.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase()) || (c.vatNumber && c.vatNumber.includes(clientSearch))).slice(0, 8).map(c => (
                                <Card key={c.id} className={cn("p-6 border-2 cursor-pointer transition-all", newContractData.clientId === c.id ? "border-primary bg-primary/5" : "border-transparent bg-white shadow-sm")} onClick={() => setNewContractData({...newContractData, clientId: c.id})}>
                                  <div className="flex justify-between items-center"><div><p className="font-black uppercase text-slate-800">{c.name}</p><p className="text-[10px] text-muted-foreground font-bold uppercase">{c.city}</p></div>{newContractData.clientId === c.id && <CheckCircle2 className="h-5 w-5 text-primary" />}</div>
                                </Card>
                              ))}
                            </div>
                          ) : <div className="text-center py-20 opacity-20"><Search className="h-10 w-10 mx-auto" /><p className="text-sm font-bold uppercase mt-2">Digita almeno 2 lettere</p></div>}
                        </div>
                      )}
                    </div>
                  ) : <ClientForm formData={newClientData} setFormData={setNewClientData} hideAssignment />}
                </div></ScrollArea>
              )}
              {wizardStep >= 2 && <ScrollArea className="h-full p-10"><div className="text-center py-20 text-muted-foreground">Configurazione Step {wizardStep}...</div></ScrollArea>}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between">
              <Button variant="ghost" onClick={handleBackStep} className="font-bold h-12 px-8 rounded-xl">{wizardStep === 1 ? "Annulla" : "Indietro"}</Button>
              <div className="flex gap-3">
                {wizardStep > 1 && wizardStep < 6 && <Button variant="outline" onClick={() => handleSaveContract('draft')} className="font-bold h-12 px-8 rounded-xl border-amber-200 text-amber-700 hover:bg-amber-50 gap-2"><Save className="h-4 w-4" /> Salva Bozza</Button>}
                {wizardStep < 6 && <Button onClick={handleNextStep} className="font-black h-12 px-12 rounded-xl gap-2 shadow-lg">Prosegui <ArrowRight className="h-4 w-4" /></Button>}
                {wizardStep === 6 && <Button onClick={()=>handleSaveContract('active')} className="font-black h-12 px-12 rounded-xl bg-primary text-white shadow-xl gap-2">Finalizza ed Acquisisci</Button>}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Gestione Operativa */}
        <Dialog open={!!viewingOperationalId} onOpenChange={(open) => !open && setViewingOperationalId(null)}>
          {/* Modal content for operational management - simplified for focus */}
        </Dialog>

        {/* Modal Dettaglio Pratica */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          {/* Modal content for practice detail - simplified for focus */}
        </Dialog>

        {/* Input File Hidden */}
        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*" />
        <input type="file" className="hidden" ref={attachmentInputRef} multiple />
      </div>
    </DashboardLayout>
  );
}
