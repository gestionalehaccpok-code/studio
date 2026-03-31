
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
  FileUp,
  Send,
  LayoutGrid,
  FileSpreadsheet,
  Target,
  MoreVertical
} from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, addMonths, addDays, differenceInDays, isWithinInterval, startOfDay, endOfDay, isValid } from "date-fns";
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
import { sendOtpEmail } from "@/app/lib/mail-actions";
import ClientForm from "@/components/clients/ClientForm";
import * as XLSX from 'xlsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const IBAN_CHEMICHAL = "IT26T0542441990000000155732";

const DEFAULT_GLOBAL_CHECKLIST: OperationalChecklistItem[] = [
  { id: 'CHK-G-1', label: 'Verifica completezza dati anagrafici e fiscali', completed: false },
  { id: 'CHK-G-2', label: 'Verifica presenza firme e validazione OTP', completed: false },
  { id: 'CHK-G-3', label: 'Predisposizione faldone digitale cliente', completed: false },
];

export default function ContrattiPage() {
  const { jobs: allJobs, isLoading: isJobsLoading, addJob, updateJob, deleteJob, deleteJobs } = useJobs();
  const { clients: allClients, isLoading: isClientsLoading, addClient } = useClients();
  const { users: allUsers, isLoading: isUsersLoading } = useUsers();
  const { services: catalogServices, categories, mailSettings } = useServices();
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
  
  // Paginazione
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [activeListTab, setActiveListTab] = useState<"active" | "drafts" | "archived">("active");
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [viewingPaymentsId, setViewingPaymentsId] = useState<string | null>(null);
  const [viewingOperationalId, setViewingOperationalId] = useState<string | null>(null);

  // Suspension states
  const [isSuspensionModalOpen, setIsSuspensionModalOpen] = useState(false);
  const [suspensionReason, setSuspensionReason] = useState("");
  const [targetSuspensionIdx, setTargetSuspensionIdx] = useState<number | null>(null);

  // Checklist Customization State
  const [newGlobalCheckLabel, setNewGlobalCheckLabel] = useState("");
  const [newItemCheckLabels, setNewItemCheckLabels] = useState<Record<number, string>>({});

  // Installment Editing State
  const [isEditingInstallmentOpen, setIsEditingInstallmentOpen] = useState(false);
  const [targetEditInstallmentIdx, setTargetEditInstallmentIdx] = useState<number | null>(null);
  const [editInstallmentDate, setEditInstallmentDate] = useState("");
  const [editInstallmentAmount, setEditInstallmentAmount] = useState("");

  const calculateBusinessDeadline = (startDateStr?: string) => {
    if (!startDateStr) return format(addMonths(new Date(), 1), 'yyyy-MM-dd');
    try {
      let date = parseISO(startDateStr);
      if (!isValid(date)) return format(addMonths(new Date(), 1), 'yyyy-MM-dd');
      let count = 0;
      while (count < 15) {
        date = addDays(date, 1);
        if (date.getDay() !== 0 && date.getDay() !== 6) {
          count++;
        }
      }
      return format(date, 'yyyy-MM-dd');
    } catch (e) {
      return format(addMonths(new Date(), 1), 'yyyy-MM-dd');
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
  const [isSendingMail, setIsSendingMail] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [isScanningTrainees, setIsScanningTrainees] = useState(false);
  const [clientSearch, setClientSearch] = useState("");
  const [selectedWizardCategory, setSelectedWizardCategory] = useState<string>("all");
  const [selectedWizardSubcategory, setSelectedWizardSubcategory] = useState<string>("all");
  const [serviceSearch, setServiceSearch] = useState("");

  const [isImportTraineeModalOpen, setIsImportTraineeModalOpen] = useState(false);
  const [targetTraineeItemIdx, setTargetTraineeItemIdx] = useState<number | null>(null);
  const [selectedImportTraineeIds, setSelectedImportTraineeIds] = useState<string[]>([]);

  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const traineeExcelInputRef = useRef<HTMLInputElement>(null);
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

  const [editingTraineeId, setEditingTraineeId] = useState<{ itemId: number, traineeId: string } | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser || !allUsers.length) return null;
    return allUsers.find(u => u.id === authUser.uid) || allUsers.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, allUsers]);

  // Alias System: Tutti gli ID associati alla mail dell'utente loggato
  const myIdentityAliases = useMemo(() => {
    if (!authUser || !allUsers.length) return [];
    const email = authUser.email?.toLowerCase();
    return allUsers
      .filter(u => u.email.toLowerCase() === email || u.id === authUser.uid)
      .map(u => u.id);
  }, [authUser, allUsers]);

  const isAdminOrOffice = useMemo(() => {
    if (!currentUserProfile) return false;
    return currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio' || currentUserProfile.email === 'vinsystem@chemichal.net';
  }, [currentUserProfile]);

  const isCapoArea = useMemo(() => currentUserProfile?.role === 'capo area', [currentUserProfile]);

  const accessibleClientsForSearch = useMemo(() => {
    if (!currentUserProfile || isClientsLoading || isUsersLoading) return [];
    
    if (isAdminOrOffice) {
      return allClients.filter(c => !c.isArchived);
    }

    const myIds = myIdentityAliases;
    const managedConsultantIds = currentUserProfile.managedConsultantIds || [];
    const teamEmails = allUsers.filter(u => managedConsultantIds.includes(u.id)).map(u => u.email.toLowerCase());
    const teamAliases = allUsers.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedConsultantIds.includes(u.id)).map(u => u.id);
    const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));

    if (currentUserProfile.role === 'capo area') {
      return allClients.filter(c => !c.isArchived && (c.assignedUserIds || []).some(id => fullTeamIds.includes(id)));
    } else {
      return allClients.filter(c => !c.isArchived && (c.assignedUserIds || []).some(id => myIds.includes(id)));
    }
  }, [allClients, currentUserProfile, isAdminOrOffice, myIdentityAliases, allUsers, isClientsLoading, isUsersLoading]);

  const previousTraineesOfClient = useMemo(() => {
    if (!newContractData.clientId) return [];
    const trainees: TraineeInfo[] = [];
    const seenNames = new Set<string>();

    newContractData.items?.forEach(item => {
      item.trainees?.forEach(t => {
        if (t.name && !seenNames.has(t.name.toLowerCase())) {
          trainees.push({ ...t, id: t.id || `curr-${Math.random()}` });
          seenNames.add(t.name.toLowerCase());
        }
      });
    });

    const clientJobs = allJobs.filter(j => j.clientId === newContractData.clientId);
    clientJobs.forEach(j => {
      j.items?.forEach(item => {
        item.trainees?.forEach(t => {
          if (t.name && !seenNames.has(t.name.toLowerCase())) {
            trainees.push({ ...t, id: t.id || `hist-${Math.random()}` });
            seenNames.add(t.name.toLowerCase());
          }
        });
      });
    });
    return trainees;
  }, [allJobs, newContractData.clientId, newContractData.items]);

  const accessibleQuotes = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    if (isAdminOrOffice) return quotes;
    
    const myIds = myIdentityAliases;
    return quotes.filter(q => myIds.includes(q.createdBy));
  }, [quotes, currentUserProfile, isMounted, isAdminOrOffice, myIdentityAliases]);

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
    if (!isMounted || !currentUserProfile || isJobsLoading || isClientsLoading || isUsersLoading) return [];
    
    let baseJobs = allJobs;
    
    if (!isAdminOrOffice) {
      const myIds = myIdentityAliases;
      const managedConsultantIds = currentUserProfile.managedConsultantIds || [];
      const teamEmails = allUsers.filter(u => managedConsultantIds.includes(u.id)).map(u => u.email.toLowerCase());
      const teamAliases = allUsers.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedConsultantIds.includes(u.id)).map(u => u.id);
      const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));

      baseJobs = allJobs.filter(j => {
        const client = allClients.find(c => c.id === j.clientId);
        const isMyPortfolio = (client?.assignedUserIds || []).some(id => fullTeamIds.includes(id));
        const isMyCreation = fullTeamIds.includes(j.createdBy || "");
        return isMyPortfolio || isMyCreation;
      });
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
      const totalDue = (j.value || 0) + ((j.value || 0) * 0.22);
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
  }, [allJobs, allClients, isMounted, protocolFilter, clientFilter, creatorFilter, paymentStatusFilter, dateFrom, dateTo, activeListTab, currentUserProfile, myIdentityAliases, allUsers, isAdminOrOffice, isJobsLoading, isClientsLoading, isUsersLoading]);

  const paginatedJobs = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredJobs.slice(startIndex, startIndex + pageSize);
  }, [filteredJobs, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredJobs.length / pageSize);

  useEffect(() => {
    setCurrentPage(1);
  }, [protocolFilter, clientFilter, creatorFilter, paymentStatusFilter, dateFrom, dateTo, activeListTab, pageSize]);

  const availableConsultantsForFilter = useMemo(() => {
    if (!currentUserProfile) return [];
    if (isAdminOrOffice) return allUsers.filter(u => u.role !== 'ufficio');
    if (isCapoArea) {
      const myIds = myIdentityAliases;
      const managedConsultantIds = currentUserProfile.managedConsultantIds || [];
      const teamEmails = allUsers.filter(u => managedConsultantIds.includes(u.id)).map(u => u.email.toLowerCase());
      const teamAliases = allUsers.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedConsultantIds.includes(u.id)).map(u => u.id);
      const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));
      return allUsers.filter(u => fullTeamIds.includes(u.id));
    }
    return [];
  }, [allUsers, currentUserProfile, isAdminOrOffice, isCapoArea, myIdentityAliases]);

  const wizardInstallments = useMemo(() => {
    if (!newContractData.installmentsCount || newContractData.installmentsCount <= 1) return [];
    const residual = grandTotal - (newContractData.initialPayment || 0);
    const amountPerInst = parseFloat((residual / newContractData.installmentsCount).toFixed(2));
    const list: Installment[] = [];
    let currentStartDate = parseISO(newContractData.startDate || format(new Date(), 'yyyy-MM-dd'));
    for (let i = 0; i < newContractData.installmentsCount; i++) {
      list.push({
        date: format(currentStartDate, 'dd-MM-yyyy'),
        amount: i === newContractData.installmentsCount - 1 ? residual - (amountPerInst * (newContractData.installmentsCount - 1)) : amountPerInst,
        paid: false
      });
      currentStartDate = addMonths(currentStartDate, 1);
    }
    return list;
  }, [newContractData.installmentsCount, newContractData.initialPayment, grandTotal, newContractData.startDate]);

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
    setServiceSearch("");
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
    setIsSendingMail(false);
    setSelectedWizardCategory("all");
    setSelectedWizardSubcategory("all");
    setEditingTraineeId(null);
    setTraineeForm({ name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "", isFree: false });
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

  const handleEditContract = (job: Contract) => {
    setEditingJobId(job.id);
    setNewContractData({ ...job });
    setStep(1);
    setIsNewJobOpen(true);
  };

  const handleSendOtp = async () => {
    const client = allClients.find(c => c.id === newContractData.clientId);
    if (!client) {
      toast({ title: "Errore", description: "Cliente non selezionato.", variant: "destructive" });
      return;
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomOtp(code);
    setOtpSent(true);

    const messageText = `Gentile cliente, il codice per la validazione della sottoscrizione del contratto è: ${code}. Comunichi questo codice al consulente per finalizzare la pratica. Cordiali saluti, Chemichal S.p.A.`;

    if (signatureMethod === 'otp') {
      if (!client.phone) {
        toast({ title: "Errore", description: "Il cliente non ha un numero di telefono registrato.", variant: "destructive" });
        return;
      }
      const url = `https://wa.me/${client.phone.replace(/\s+/g, '')}?text=${encodeURIComponent(messageText)}`;
      window.open(url, '_blank');
      toast({ title: "Codice WhatsApp Generato" });
    } else if (signatureMethod === 'email_otp') {
      if (!client.email) {
        toast({ title: "Errore", description: "Il cliente non ha un indirizzo email registrato.", variant: "destructive" });
        return;
      }

      if (mailSettings?.enabled) {
        setIsSendingMail(true);
        try {
          await sendOtpEmail(mailSettings, client.email, code, 'contratto');
          toast({ title: "Email inviata con successo", description: `Inviata a ${client.email}` });
        } catch (error: any) {
          toast({ title: "Invio fallito", description: "Provo ad aprire il client locale...", variant: "destructive" });
          window.location.href = `mailto:${client.email}?subject=${encodeURIComponent("Codice Validazione Contratto - Chemichal S.p.A.")}&body=${encodeURIComponent(messageText)}`;
        } finally {
          setIsSendingMail(false);
        }
      } else {
        const subject = "Codice Validazione Contratto - Chemichal S.p.A.";
        window.location.href = `mailto:${client.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(messageText)}`;
        toast({ title: "Email Generata" });
      }
    }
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
      globalChecklist: newContractData.globalChecklist || DEFAULT_GLOBAL_CHECKLIST,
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

  const handleToggleChecklistItem = (contractId: string, itemIdx: number | 'global', checklistId: string) => {
    const job = allJobs.find(j => j.id === contractId);
    if (!job || !currentUserProfile) return;

    let updatedItems = job.items ? JSON.parse(JSON.stringify(job.items)) : [];
    let updatedGlobalChecklist = job.globalChecklist ? JSON.parse(JSON.stringify(job.globalChecklist)) : [];

    if (itemIdx === 'global') {
      updatedGlobalChecklist = updatedGlobalChecklist.map((chk: any) => {
        if (chk.id === checklistId) {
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
    } else {
      const item = updatedItems[itemIdx];
      const subList = item.operationalChecklist ? [...item.operationalChecklist] : [];
      const cIdx = subList.findIndex(c => c.id === checklistId);
      if (cIdx !== -1) {
        const isDone = !subList[cIdx].completed;
        subList[cIdx] = { 
          ...subList[cIdx], 
          completed: isDone,
          completedAt: isDone ? format(new Date(), 'dd/MM/yyyy HH:mm') : null,
          completedBy: isDone ? currentUserProfile.name : null
        };
        item.operationalChecklist = subList;

        if (item.status !== 'suspended') {
          const completedCount = subList.filter((c: any) => c.completed).length;
          const totalCount = subList.length;

          if (completedCount === totalCount && totalCount > 0) {
            item.status = 'completed';
          } else if (completedCount > 0) {
            item.status = 'in_progress';
          } else {
            item.status = 'pending';
          }
        }
      }
    }

    const allChecklistItems = [
      ...updatedGlobalChecklist,
      ...updatedItems.flatMap((i: any) => i.operationalChecklist || [])
    ];
    
    let newGlobalStatus: 'pending' | 'in_progress' | 'completed' = job.globalStatus || 'pending';
    const oldStatus = job.globalStatus || 'pending';
    
    if (allChecklistItems.length > 0) {
      const completedCount = allChecklistItems.filter((c: any) => c.completed).length;
      const totalCount = allChecklistItems.length;

      if (completedCount === totalCount) {
        newGlobalStatus = 'completed';
      } else if (completedCount > 0) {
        newGlobalStatus = 'in_progress';
      } else {
        newGlobalStatus = 'pending';
      }
    }

    updateJob(contractId, { 
      items: updatedItems, 
      globalChecklist: updatedGlobalChecklist,
      globalStatus: newGlobalStatus 
    });

    if (newGlobalStatus === 'in_progress' && oldStatus === 'pending') {
      addNotification({
        title: "Pratica in Lavorazione",
        message: `L'ufficio ha preso in carico la lavorazione della tua pratica ${job.id}.`,
        type: 'status_change',
        metadata: { contractId: job.id, consultantId: job.createdBy }
      });
    }

    if (newGlobalStatus === 'completed' && oldStatus !== 'completed') {
      addNotification({
        title: "Lavorazione Completata",
        message: `La lavorazione della pratica ${job.id} è stata ultimata dall'ufficio.`,
        type: 'status_change',
        metadata: { contractId: job.id, consultantId: job.createdBy }
      });
    }
  };

  const handleConfirmSuspension = () => {
    if (viewingOperationalId === null || targetSuspensionIdx === null || !suspensionReason.trim() || !currentUserProfile) return;
    
    const job = allJobs.find(j => j.id === viewingOperationalId);
    if (!job || !job.items) return;

    const nextItems = JSON.parse(JSON.stringify(job.items));
    const item = nextItems[targetSuspensionIdx];
    
    nextItems[targetSuspensionIdx] = {
      ...item,
      status: 'suspended',
      suspensionInfo: {
        reason: suspensionReason.trim(),
        date: format(new Date(), 'dd/MM/yyyy HH:mm'),
        authorId: currentUserProfile.id
      }
    };

    updateJob(viewingOperationalId, { items: nextItems });

    const client = allClients.find(c => c.id === job.clientId);
    const consultantId = client?.assignedUserIds?.find(uid => {
      const u = allUsers.find(x => x.id === uid);
      return u && (u.role === 'consulente' || u.role === 'capo area');
    }) || job.createdBy;

    const msgText = `SEGNALAZIONE SOSPENSIONE:\nProtocollo: ${job.id}\nCliente: ${client?.name || 'N/D'}\nServizio: ${item.name}\n\nMotivazione: ${suspensionReason.trim()}`;

    addNotification({
      title: "Sospensione Lavorazione",
      message: msgText,
      type: 'suspension',
      metadata: {
        contractId: job.id,
        clientId: job.clientId,
        clientName: client?.name,
        serviceName: item.name,
        reason: suspensionReason.trim(),
        authorId: currentUserProfile.id,
        authorName: currentUserProfile.name,
        consultantId: consultantId
      }
    });

    setIsSuspensionModalOpen(false);
    setTargetSuspensionIdx(null);
    setSuspensionReason("");
    toast({ title: "Sospensione Segnalata al Centro Notifiche" });
  };

  const handleAddGlobalCheck = (contractId: string) => {
    if (!newGlobalCheckLabel.trim() || !currentUserProfile) return;
    const job = allJobs.find(j => j.id === contractId);
    if (!job) return;

    const newCheck: OperationalChecklistItem = {
      id: `CHK-GLOB-${Date.now()}`,
      label: newGlobalCheckLabel.trim(),
      completed: false
    };

    const nextChecks = [...(job.globalChecklist || []), newCheck];
    updateJob(contractId, { globalChecklist: nextChecks });
    setNewGlobalCheckLabel("");
    toast({ title: "Compito Aggiunto" });
  };

  const handleRemoveGlobalCheck = (contractId: string, checkId: string) => {
    const job = allJobs.find(j => j.id === contractId);
    if (!job) return;
    const nextChecks = (job.globalChecklist || []).filter(c => c.id !== checkId);
    updateJob(contractId, { globalChecklist: nextChecks });
    toast({ title: "Compito Rimosso" });
  };

  const handleAddItemCheck = (contractId: string, itemIdx: number) => {
    const label = newItemCheckLabels[itemIdx];
    if (!label?.trim() || !currentUserProfile) return;
    
    const job = allJobs.find(j => j.id === contractId);
    if (!job || !job.items) return;

    const nextItems = JSON.parse(JSON.stringify(job.items));
    const newCheck: OperationalChecklistItem = {
      id: `CHK-ITEM-${Date.now()}`,
      label: label.trim(),
      completed: false
    };

    nextItems[itemIdx].operationalChecklist = [...(nextItems[itemIdx].operationalChecklist || []), newCheck];
    updateJob(contractId, { items: nextItems });
    setNewItemCheckLabels({ ...newItemCheckLabels, [itemIdx]: "" });
    toast({ title: "Compito Tecnico Aggiunto" });
  };

  const handleRemoveItemCheck = (contractId: string, itemIdx: number, checkId: string) => {
    const job = allJobs.find(j => j.id === contractId);
    if (!job || !job.items) return;

    const nextItems = JSON.parse(JSON.stringify(job.items));
    nextItems[itemIdx].operationalChecklist = (nextItems[itemIdx].operationalChecklist || []).filter((c: any) => c.id !== checkId);
    updateJob(contractId, { items: nextItems });
    toast({ title: "Compito Tecnico Rimosso" });
  };

  const handleTraineeAiScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || targetTraineeItemIdx === null) return;

    setIsScanningTrainees(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const result = await extractTraineeData({ imageDataUri: base64 });
        if (result.trainees && result.trainees.length > 0) {
          const extracted = result.trainees[0];
          setTraineeForm({
            ...traineeForm,
            name: extracted.name || "",
            birthPlace: extracted.birthPlace || "",
            birthDate: extracted.birthDate || "",
            email: extracted.email || traineeForm.email,
            phone: extracted.phone || traineeForm.phone,
          });
          toast({ 
            title: "Dati Estratti con AI", 
            description: "Verifica i campi compilati e clicca su 'Aggiungi Corsista' per confermare." 
          });
        } else {
          toast({ title: "Nessun dato trovato", description: "L'AI non ha individuato corsisti nel documento.", variant: "destructive" });
        }
      } catch (err) {
        toast({ title: "Errore Scansione", description: "Si è verificato un errore durante l'analisi del documento.", variant: "destructive" });
      } finally {
        setIsScanningTrainees(false);
        if (traineeFileInputRef.current) traineeFileInputRef.current.value = "";
      }
    };
    reader.readAsDataURL(file);
  };

  const handleTraineeExcelImport = (e: React.ChangeEvent<HTMLInputElement>, itemIdx: number) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary', cellDates: true });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);
      
      const importedTrainees = data.map((row: any) => {
        const findKey = (search: string) => 
          Object.keys(row).find(k => k.toLowerCase().replace(/\s/g, '') === search.toLowerCase().replace(/\s/g, ''));
        
        const getName = () => row[findKey('nominativo')] || row[findKey('nome')] || "";
        const getJob = () => row[findKey('mansione')] || "";
        const getBirthPlace = () => row[findKey('luogodinascita')] || row[findKey('luogo')] || "";
        const getBirthDate = () => {
          const val = row[findKey('datadinascita')] || row[findKey('data')] || "";
          if (val instanceof Date) return format(val, 'yyyy-MM-dd');
          return val;
        };
        const getEmail = () => row[findKey('email')] || "";
        const getPhone = () => row[findKey('telefono')] || row[findKey('cellulare')] || "";

        return {
          id: `TRN-XLS-${Date.now()}-${Math.random()}`,
          name: String(getName()),
          jobRole: String(getJob()),
          birthPlace: String(getBirthPlace()),
          birthDate: String(getBirthDate()),
          email: String(getEmail()),
          phone: String(getPhone()),
          isFree: false
        };
      }).filter(t => t.name);

      if (importedTrainees.length > 0) {
        const nextItems = [...(newContractData.items || [])];
        nextItems[itemIdx].trainees = [...(nextItems[itemIdx].trainees || []), ...importedTrainees];
        nextItems[itemIdx].qty = nextItems[itemIdx].trainees.length;
        setNewContractData({ ...newContractData, items: nextItems });
        toast({ title: "Importazione Completata", description: `Caricati ${importedTrainees.length} corsisti da Excel.` });
      }
    };
    reader.readAsBinaryString(file);
    if (traineeExcelInputRef.current) traineeExcelInputRef.current.value = "";
  };

  const handleImportSelectedTrainees = () => {
    if (targetTraineeItemIdx === null || selectedImportTraineeIds.length === 0) return;
    const nextItems = [...(newContractData.items || [])];
    const item = nextItems[targetTraineeItemIdx];
    const toAdd = previousTraineesOfClient.filter(t => selectedImportTraineeIds.includes(t.id!)).map(t => ({ ...t, id: `TRN-IMP-${Date.now()}-${Math.random()}`, isFree: false }));
    item.trainees = [...(item.trainees || []), ...toAdd];
    item.qty = item.trainees.length;
    setNewContractData({ ...newContractData, items: nextItems });
    setIsImportTraineeModalOpen(false);
    setSelectedImportTraineeIds([]);
    toast({ title: "Corsisti Importati" });
  };

  const handleAddOrUpdateTrainee = (idx: number) => {
    if (!traineeForm.name) return;
    const nextItems = [...(newContractData.items || [])];
    const item = nextItems[idx];
    
    if (editingTraineeId && editingTraineeId.itemId === idx) {
      item.trainees = (item.trainees || []).map(t => 
        t.id === editingTraineeId.traineeId ? { ...traineeForm, id: t.id } : t
      );
      setEditingTraineeId(null);
      toast({ title: "Corsista Aggiornato" });
    } else {
      item.trainees = [...(item.trainees || []), { ...traineeForm, id: `T-${Date.now()}` }];
      toast({ title: "Corsista Aggiunto" });
    }
    
    item.qty = item.trainees.length;
    setNewContractData({ ...newContractData, items: nextItems });
    setTraineeForm({ name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "", isFree: false });
  };

  const startEditTrainee = (itemIdx: number, trainee: TraineeInfo) => {
    setTraineeForm({ ...trainee });
    setEditingTraineeId({ itemId: itemIdx, traineeId: trainee.id! });
  };

  const selectedViewContract = useMemo(() => allJobs.find(j => j.id === viewingContractId), [allJobs, viewingContractId]);
  const selectedPaymentContract = useMemo(() => allJobs.find(j => j.id === viewingPaymentsId), [allJobs, viewingPaymentsId]);
  const selectedOperationalContract = useMemo(() => allJobs.find(j => j.id === viewingOperationalId), [allJobs, viewingOperationalId]);

  const officeStaff = useMemo(() => allUsers.filter(u => u.role === 'ufficio' || u.role === 'superadmin'), [allUsers]);

  const financialSummary = useMemo(() => {
    const contract = selectedPaymentContract || selectedOperationalContract;
    if (!contract) return null;
    const totalLordo = (contract.value || 0) + ((contract.value || 0) * 0.22);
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
            @media print {
              .no-print { display: none !important; }
              body { -webkit-print-color-adjust: exact; }
              tr { page-break-inside: avoid; }
              .card-no-break { page-break-inside: avoid; }
            }
          </style>
        </head>
        <body>
          ${content.outerHTML}
          <script>window.onload=()=>{setTimeout(()=>{window.print();window.close();},500);};</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleRegisterPayment = () => {
    if (!selectedPaymentContract || !newPaymentAmount) return;
    const amount = parseFloat(newPaymentAmount);
    const payment: PaymentEntry = { id: editingPaymentId || `PAY-${Date.now()}`, amount, date: format(parseISO(newPaymentDate), 'dd-MM-yyyy'), method: newPaymentMethod, note: newPaymentNote };
    let nextPayments = [...(selectedPaymentContract.payments || [])];
    if (editingPaymentId) nextPayments = nextPayments.map(p => p.id === editingPaymentId ? payment : p);
    else nextPayments.push(payment);
    
    const totalCollected = (selectedPaymentContract.initialPayment || 0) + nextPayments.reduce((acc, p) => acc + p.amount, 0) + (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    const totalDue = (selectedPaymentContract.value || 0) + ((selectedPaymentContract.value || 0) * 0.22);
    let status: PaymentStatus = totalCollected >= totalDue - 0.01 ? 'saldato' : (selectedPaymentContract.installments && selectedPaymentContract.installments.length > 0 ? 'pagamento_rateale' : 'parziale');
    
    updateJob(selectedPaymentContract.id, { payments: nextPayments, paymentStatus: status });

    if (status === 'saldato' && selectedPaymentContract.paymentStatus !== 'saldato') {
      addNotification({
        title: "Contratto Saldato",
        message: `Il contratto ${selectedPaymentContract.id} è stato saldato completamente.`,
        type: 'status_change',
        metadata: { contractId: selectedPaymentContract.id, consultantId: selectedPaymentContract.createdBy }
      });
    }

    setNewPaymentAmount(""); setNewPaymentNote(""); setEditingPaymentId(null);
    toast({ title: editingPaymentId ? "Pagamento Aggiornato" : "Pagamento Registrato" });
  };

  const handleEditPayment = (p: PaymentEntry) => {
    setEditingPaymentId(p.id); setNewPaymentAmount(p.amount.toString()); setNewPaymentMethod(p.method); setNewPaymentNote(p.note || "");
    try { const parts = p.date.split('-'); setNewPaymentDate(`${parts[2]}-${parts[1]}-${parts[0]}`); } catch (e) { setNewPaymentDate(format(new Date(), 'yyyy-MM-dd')); }
  };

  const handleRemovePayment = (pId: string) => {
    if (!selectedPaymentContract) return;
    const nextPayments = selectedPaymentContract.payments?.filter(x => x.id !== pId) || [];
    const totalCollected = (selectedPaymentContract.initialPayment || 0) + nextPayments.reduce((acc, p) => acc + p.amount, 0) + (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    const totalDue = (selectedPaymentContract.value || 0) + ((selectedPaymentContract.value || 0) * 0.22);
    let status: PaymentStatus = totalCollected >= totalDue - 0.01 ? 'saldato' : 'parziale';
    updateJob(selectedPaymentContract.id, { payments: nextPayments, paymentStatus: status });
    toast({ title: "Pagamento Rimosso" });
  };

  const handleConfirmInstallment = () => {
    if (!selectedPaymentContract || targetInstallmentIdx === null) return;
    const nextInstallments = [...(selectedPaymentContract.installments || [])];
    nextInstallments[targetInstallmentIdx] = { ...nextInstallments[targetInstallmentIdx], paid: true, paidDate: format(parseISO(installmentCollectionDate), 'dd-MM-yyyy') };
    
    const totalCollected = (selectedPaymentContract.initialPayment || 0) + (selectedPaymentContract.payments || []).reduce((acc, p) => acc + p.amount, 0) + nextInstallments.filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    const totalDue = (selectedPaymentContract.value || 0) + ((selectedPaymentContract.value || 0) * 0.22);
    const isNowSaldato = totalCollected >= totalDue - 0.01;

    updateJob(selectedPaymentContract.id, { 
      installments: nextInstallments,
      paymentStatus: isNowSaldato ? 'saldato' : selectedPaymentContract.paymentStatus
    });

    if (isNowSaldato && selectedPaymentContract.paymentStatus !== 'saldato') {
      addNotification({
        title: "Contratto Saldato",
        message: `Il contratto ${selectedPaymentContract.id} è stato saldato completamente.`,
        type: 'status_change',
        metadata: { contractId: selectedPaymentContract.id, consultantId: selectedPaymentContract.createdBy }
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
      date: format(parseISO(editInstallmentDate), 'dd-MM-yyyy'),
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
      list.push({ date: format(currentStartDate, 'dd-MM-yyyy'), amount: i === count - 1 ? residual - (amountPerInst * (count - 1)) : amountPerInst, paid: false });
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
      const newDoc: TaxDocument = { id: `TAX-${Date.now()}`, name: file.name, type: targetFiscalType, url, uploadedAt: format(new Date(), 'dd-MM-yyyy HH:mm') };
      const nextDocs = [...(selectedPaymentContract.taxDocuments || []), newDoc];
      updateJob(selectedPaymentContract.id, { taxDocuments: nextDocs });
      toast({ title: "Documento Caricato" });
    } catch (err) { toast({ title: "Errore caricamento", variant: "destructive" }); }
    finally { setIsUploadingFiscal(false) ; setTargetFiscalType(null); if (fiscalDocInputRef.current) fiscalDocInputRef.current.value = ""; }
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
    const totalDue = (job.value || 0) + ((job.value || 0) * 0.22);
    const residual = totalDue - totalCollected;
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

        {isJobsLoading || isClientsLoading || isUsersLoading ? (
          <div className="flex items-center justify-center h-64 bg-white rounded-3xl shadow-sm">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-xs font-black uppercase text-slate-400 tracking-widest">Sincronizzazione pratiche in corso...</p>
            </div>
          </div>
        ) : (
          <>
            <Card className="shadow-sm border-none bg-white p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-6 items-end">
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Protocollo</Label><Input placeholder="PRT-..." value={protocolFilter} onChange={e=>setProtocolFilter(e.target.value)} /></div>
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Cliente</Label><Input placeholder="Filtra azienda..." value={clientFilter} onChange={e=>setClientFilter(e.target.value)} /></div>
                {(isAdminOrOffice || isCapoArea) && (
                  <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Consulente</Label>
                    <Select value={creatorFilter} onValueChange={setCreatorFilter}>
                      <SelectTrigger><SelectValue placeholder="Tutti" /></SelectTrigger>
                      <SelectContent><SelectItem value="all">Tutti gli ispettori</SelectItem>{availableConsultantsForFilter.map(u=>(<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}</SelectContent>
                    </Select>
                  </div>
                )}
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Stato Incassis</Label><Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}><SelectTrigger><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem><SelectItem value="saldato">Saldato</SelectItem><SelectItem value="da_incassare">Da Incassare</SelectItem><SelectItem value="insoluto">Insoluto</SelectItem></SelectContent></Select></div>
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
                      {paginatedJobs.map((job) => {
                        const client = allClients.find(c => c.id === job.clientId);
                        const creator = allUsers.find(u => u.id === job.createdBy);
                        const totalCollected = (job.initialPayment || 0) + (job.payments || []).reduce((acc, p) => acc + p.amount, 0) + (job.installments || []).filter(i => i.paid).reduce((iAcc, i) => iAcc + i.amount, 0);
                        const totalDue = (job.value || 0) + ((job.value || 0) * 0.22);
                        const residual = totalDue - totalCollected;
                        const totalChecks = (job.globalChecklist?.length || 0) + (job.items?.reduce((acc, item) => acc + (item.operationalChecklist?.length || 0), 0) || 0);
                        const completedChecks = (job.globalChecklist?.filter(c => c.completed).length || 0) + (job.items?.reduce((acc, item) => acc + (item.operationalChecklist?.filter(c => c.completed).length || 0), 0) || 0);
                        const progress = totalChecks > 0 ? Math.round((completedChecks / totalChecks) * 100) : 0;

                        return (
                          <TableRow key={job.id} className="hover:bg-slate-50/50 transition-colors h-16 group">
                            <TableCell className="pl-6 font-black text-primary uppercase text-sm">{job.id}</TableCell>
                            <TableCell className="text-sm font-medium">{format(parseISO(job.startDate), 'dd-MM-yyyy')}</TableCell>
                            <TableCell className="font-bold text-sm uppercase text-slate-700">{client?.name}</TableCell>
                            {(isAdminOrOffice || isCapoArea) && (<TableCell className="text-[10px] font-black uppercase text-slate-500">{creator?.name || 'N/D'}</TableCell>)}
                            <TableCell className="font-black text-slate-800">€{((job.value || 0) * 1.22).toLocaleString('it-IT')}</TableCell>
                            <TableCell><Badge variant="outline" className="text-[8px] uppercase font-black">{job.paymentStatus?.replace('_', ' ')}</Badge></TableCell>
                            <TableCell>
                              <div className="flex flex-col gap-1.5 w-[100px]">
                                <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-tighter"><span className={cn(job.globalStatus === 'completed' ? "text-green-600" : job.globalStatus === 'in_progress' ? "text-blue-600" : "text-slate-400")}>{job.globalStatus?.replace('_', ' ') || 'pending'}</span><span>{progress}%</span></div>
                                <Progress value={progress} className="h-1 shadow-inner" />
                              </div>
                            </TableCell>
                            <TableCell className="text-right pr-6">
                              <div className="flex justify-end gap-1">
                                {job.status === 'draft' ? (<Button variant="ghost" size="icon" className="h-8 w-8 text-amber-600" onClick={() => handleEditContract(job)}><Edit2 className="h-4 w-4" /></Button>) : (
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
                                      <AlertDialogHeader><div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div><AlertDialogTitle className="text-2xl font-black">Elimina Contratto</AlertDialogTitle><AlertDialogDescription asChild><div className="text-sm font-medium text-slate-600">Sei sicuro di voler eliminare il contratto <strong>{job.id}</strong>?</div></AlertDialogDescription></AlertDialogHeader>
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
                  <div className="p-6 border-t bg-slate-50/30 flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="text-xs font-bold text-slate-500">
                        Mostrati {paginatedJobs.length} di {filteredJobs.length} contratti
                      </div>
                      <div className="flex items-center gap-2">
                        <Label className="text-[10px] uppercase font-black text-slate-400">Pagine:</Label>
                        <Select value={pageSize.toString()} onValueChange={(v) => { setPageSize(parseInt(v)); setCurrentPage(1); }}>
                          <SelectTrigger className="h-8 w-20 bg-white border-none shadow-sm font-bold text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="20">20</SelectItem>
                            <SelectItem value="50">50</SelectItem>
                            <SelectItem value="100">100</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}><ChevronsLeft className="h-4 w-4" /></Button>
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4" /></Button>
                      <div className="flex items-center gap-1 mx-2">
                        <span className="text-xs font-black text-primary">{currentPage}</span>
                        <span className="text-xs font-bold text-slate-400">/</span>
                        <span className="text-xs font-bold text-slate-400">{totalPages || 1}</span>
                      </div>
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages || totalPages === 0}><ChevronRight className="h-4 w-4" /></Button>
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || totalPages === 0}><ChevronsRight className="h-4 w-4" /></Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Tabs>
          </>
        )}

        {/* Modal Nuova Pratica */}
        <Dialog open={isNewJobOpen} onOpenChange={(open) => { setIsNewJobOpen(open); if(!open) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><PlusCircle className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black">{editingJobId ? 'Modifica Pratica' : 'Nuova Pratica'}</DialogTitle>
                    <p className="text-xs text-primary font-bold uppercase">Step {wizardStep} di 4</p>
                  </div>
                </div>
                <div className="flex gap-1.5">{[1,2,3,4].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= wizardStep ? "bg-primary" : "bg-slate-200")} />))}</div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-hidden bg-slate-50/30">
              {wizardStep === 1 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-8 pb-12">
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
                            <div className="relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" /><Input placeholder="Cerca preventivo..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={quoteSearch} onChange={e=>setQuoteSearch(e.target.value)}/></div >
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
                                    <div className="flex justify-between items-center">
                                      <div>
                                        <p className="font-black uppercase text-slate-800">{c.name}</p>
                                        <p className="text-[10px] font-bold text-muted-foreground uppercase">{c.address}, {c.city} ({c.province})</p>
                                      </div>
                                      {newContractData.clientId === c.id && <CheckCircle2 className="h-5 w-5 text-primary" />}
                                    </div>
                                  </Card>
                                ))}
                              </div>
                            ) : <div className="text-center py-20 opacity-20"><Search className="h-10 w-10 mx-auto" /><p className="text-sm font-bold uppercase mt-2">Digita almeno 2 lettere</p></div>}
                          </div>
                        )}
                      </div>
                    ) : <ClientForm formData={newClientData} setFormData={setNewClientData} hideAssignment />}
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 2 && (
                <div className="flex h-full overflow-hidden animate-in fade-in duration-500">
                  <div className="w-72 border-r bg-white p-6 space-y-4">
                    <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Categorie Catalogo</Label>
                    <ScrollArea className="h-full">
                      <div className="space-y-1 pr-4">
                        <Button variant={selectedWizardCategory === 'all' ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left whitespace-normal leading-tight" onClick={() => { setSelectedWizardCategory('all'); setSelectedWizardSubcategory('all'); }}>Tutte le categorie</Button>
                        {categories.map(cat => (
                          <Button key={cat.id} variant={selectedWizardCategory === cat.name ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left whitespace-normal leading-tight" onClick={() => { setSelectedWizardCategory(cat.name); setSelectedWizardSubcategory('all'); }}>{cat.name}</Button>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                  <div className="flex-1 flex flex-col min-h-0 bg-slate-50/30">
                    <div className="p-6 border-b bg-white flex flex-col gap-4">
                      <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Cerca prestazione o servizio..." className="pl-9 h-11 rounded-xl border-none bg-slate-50 shadow-inner font-medium" value={serviceSearch} onChange={e=>setServiceSearch(e.target.value)} /></div>
                      {selectedWizardCategory !== 'all' && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          <Button variant={selectedWizardSubcategory === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory('all')} className="h-7 text-[9px] font-black uppercase rounded-full">Tutte</Button>
                          {categories.find(c => c.name === selectedWizardCategory)?.subcategories.map((sub, idx) => (
                            <Button key={idx} variant={selectedWizardSubcategory === sub ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory(sub)} className="h-7 text-[9px] font-black uppercase rounded-full">{sub}</Button>
                          ))}
                        </div>
                      )}
                    </div>
                    <ScrollArea className="flex-1 p-8">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {catalogServices.filter(s => (selectedWizardCategory === 'all' || s.category === selectedWizardCategory) && (selectedWizardSubcategory === 'all' || s.subcategory === selectedWizardSubcategory) && s.name.toLowerCase().includes(serviceSearch.toLowerCase())).map(service => (
                          <Card key={service.id} className={cn("p-5 cursor-pointer border-2 transition-all hover:shadow-md", newContractData.items?.some(i=>i.serviceId===service.id) ? "border-primary bg-primary/5" : "border-transparent bg-white shadow-sm")} onClick={() => {
                            const items = newContractData.items || [];
                            if (items.some(i=>i.serviceId===service.id)) {
                              setNewContractData({...newContractData, items: items.filter(i=>i.serviceId!==service.id)});
                            } else {
                              setNewContractData({...newContractData, items: [...items, { serviceId: service.id, name: service.name, description: service.description, qty: 1, price: service.price, taxRate: 22, status: 'pending', trainees: [], operationalChecklist: [] }]});
                            }
                          }}>
                            <div className="flex justify-between items-center">
                              <div className="space-y-1"><p className="font-black uppercase text-xs text-slate-800 leading-tight">{service.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{service.category} • €{service.price.toLocaleString('it-IT')}</p></div>
                              {newContractData.items?.some(i=>i.serviceId===service.id) ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <Plus className="h-4 w-4 text-slate-300" />}
                            </div>
                          </Card>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                </div>
              )}

              {wizardStep === 3 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-8 pb-12">
                    {newContractData.items?.map((item, idx) => {
                      const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                      const isFormazione = serviceInfo?.type === 'formazione' || item.name.toLowerCase().includes('corso');
                      const isEditingCurrent = editingTraineeId?.itemId === idx;

                      return (
                        <Card key={idx} className="p-8 bg-white border-none shadow-lg rounded-[2.5rem] space-y-6 relative overflow-hidden group">
                          <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
                          <div className="flex items-start justify-between gap-6">
                            <div className="flex-1 min-w-0"><p className="font-black uppercase text-lg text-slate-800 leading-tight">{item.name}</p><p className="text-[10px] font-bold text-primary uppercase opacity-70 tracking-widest">{item.serviceId}</p></div>
                            <Button variant="ghost" size="icon" className="text-destructive hover:bg-red-50 rounded-xl" onClick={() => setNewContractData({...newContractData, items: newContractData.items?.filter((_, i)=>i!==idx)})}>
                              <Trash2 className="h-5 w-5" />
                            </Button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-end">
                            <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Quantità Prestazioni</Label><Input type="number" min={1} className="h-12 text-lg font-black rounded-xl bg-slate-50 border-none shadow-inner" value={item.qty} onChange={e=>{ const next = [...(newContractData.items||[])]; next[idx].qty = parseInt(e.target.value)||1; setNewContractData({...newContractData, items: next}); }} /></div>
                            <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Prezzo Unitario (€)</Label><div className="relative"><Euro className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" /><Input type="number" step="0.01" className="h-12 pl-12 text-lg font-black text-primary rounded-xl bg-slate-50 border-none shadow-inner" value={item.price} onChange={e=>{ const next = [...(newContractData.items||[])]; next[idx].price = parseFloat(e.target.value)||0; setNewContractData({...newContractData, items: next}); }} /></div></div>
                          </div>
                          {isFormazione && (
                            <div className="pt-6 border-t border-dashed space-y-6">
                              <div className="flex items-center justify-between">
                                <h5 className="text-[10px] font-black uppercase text-primary flex items-center gap-2"><Users className="h-4 w-4" /> Gestione Partecipanti ({item.trainees?.length || 0})</h5>
                                <div className="flex gap-2">
                                  <Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2" onClick={() => { setTargetTraineeItemIdx(idx); setIsImportTraineeModalOpen(true); }}>
                                    <Import className="h-3 w-3" /> Importa Corsisti
                                  </Button>
                                  <Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-green-600 text-green-600" onClick={() => { setTargetTraineeItemIdx(idx); traineeExcelInputRef.current?.click(); }}>
                                    <FileSpreadsheet className="h-3 w-3" /> Importa Excel
                                  </Button>
                                  <Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-primary text-primary" onClick={() => { setTargetTraineeItemIdx(idx); traineeFileInputRef.current?.click(); }} disabled={isScanningTrainees}>
                                    {isScanningTrainees ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />} Scan AI ID
                                  </Button>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {item.trainees?.map((t, tIdx) => (
                                  <div key={t.id || tIdx} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between border group/t transition-all hover:ring-2 ring-primary/10">
                                    <div className="min-w-0 pr-2">
                                      <div className="flex items-center gap-2">
                                        <p className="text-xs font-black uppercase truncate">{t.name}</p>
                                        {t.isFree && <Badge className="bg-green-600 text-[7px] h-3.5 px-1 uppercase font-black">Omaggio</Badge>}
                                      </div>
                                      <p className="text-[9px] font-bold text-muted-foreground uppercase">{t.jobRole} • {t.birthPlace} ({t.birthDate})</p>
                                    </div>
                                    <div className="flex gap-1 opacity-0 group-hover/t:opacity-100 transition-opacity">
                                      <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => startEditTrainee(idx, t)}><Edit2 className="h-4 w-4" /></Button>
                                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => { 
                                        const next = [...(newContractData.items||[])]; 
                                        next[idx].trainees = next[idx].trainees?.filter((_, ti)=>ti!==tIdx); 
                                        next[idx].qty = next[idx].trainees?.length || 1;
                                        setNewContractData({...newContractData, items: next}); 
                                      }}><X className="h-4 w-4" /></Button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                              <div className={cn("p-6 rounded-3xl border border-dashed space-y-4 transition-colors", isEditingCurrent ? "bg-primary/5 border-primary/30" : "bg-slate-50/50 border-slate-200")}>
                                {isEditingCurrent && (
                                  <div className="flex items-center justify-between border-b border-primary/10 pb-2 mb-2">
                                    <p className="text-[10px] font-black uppercase text-primary flex items-center gap-2"><Edit2 className="h-3 w-3" /> Modifica Corsista</p>
                                    <Button variant="ghost" size="sm" className="h-6 text-[9px] font-black uppercase" onClick={() => { setEditingTraineeId(null); setTraineeForm({ name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "", isFree: false }); }}>Annulla</Button>
                                  </div>
                                )}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                  <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Nominativo</Label><Input className="h-9 text-xs" value={traineeForm.name} onChange={e=>setTraineeForm({...traineeForm, name:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Mansione</Label><Input className="h-9 text-xs" value={traineeForm.jobRole} onChange={e=>setTraineeForm({...traineeForm, jobRole:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Luogo Nascita</Label><Input className="h-9 text-xs" value={traineeForm.birthPlace} onChange={e=>setTraineeForm({...traineeForm, birthPlace:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Data Nascita</Label><Input type="date" className="h-9 text-xs" value={traineeForm.birthDate} onChange={e=>setTraineeForm({...traineeForm, birthDate:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Email</Label><Input type="email" className="h-9 text-xs" value={traineeForm.email} onChange={e=>setTraineeForm({...traineeForm, email:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Telefono</Label><Input className="h-9 text-xs" value={traineeForm.phone} onChange={e=>setTraineeForm({...traineeForm, phone:e.target.value})} /></div>
                                </div>
                                <div className="flex items-center gap-4">
                                  <div className="flex items-center space-x-2">
                                    <Checkbox id="isFree" checked={traineeForm.isFree} onCheckedChange={(v) => setTraineeForm({...traineeForm, isFree: !!v})} />
                                    <Label htmlFor="isFree" className="text-[10px] font-black uppercase text-green-600 cursor-pointer">Omaggio</Label>
                                  </div>
                                  <Button variant={isEditingCurrent ? "default" : "outline"} className="flex-1 h-10 font-bold gap-2" onClick={() => handleAddOrUpdateTrainee(idx)}>
                                    {isEditingCurrent ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />} 
                                    {isEditingCurrent ? "Salva Modifiche" : "Aggiungi Corsista"}
                                  </Button>
                                </div>
                              </div>
                            </div>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 4 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-10 pb-20">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                      <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-8">
                        <div className="space-y-2"><h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest border-b pb-2"><Percent className="h-4 w-4" /> Rettifiche</h4><p className="text-[10px] text-muted-foreground font-medium uppercase px-1">Sconti o maggiorazioni globali</p></div>
                        <RadioGroup value={newContractData.adjustmentType} onValueChange={(v:any)=>setNewContractData({...newContractData, adjustmentType:v})} className="grid grid-cols-3 gap-4">
                          {['none', 'discount', 'surcharge'].map(t => (
                            <div key={t} className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", newContractData.adjustmentType === t ? "bg-primary text-white border-primary shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:t as any})}>
                              <Label className="text-[9px] font-black uppercase cursor-pointer">{t === 'none' ? 'No' : t === 'discount' ? 'Sconto' : 'Maggior.'}</Label>
                            </div>
                          ))}
                        </RadioGroup>
                        {newContractData.adjustmentType !== 'none' && (
                          <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Percentuale (%)</Label><Input type="number" value={newContractData.adjustmentPercentage} onChange={e=>setNewContractData({...newContractData, adjustmentPercentage: parseFloat(e.target.value)||0})} className="h-14 rounded-2xl text-2xl font-black text-center border-none bg-slate-50 shadow-inner" /></div>
                        )}
                      </Card>
                      <div className="p-10 rounded-[2.5rem] bg-primary text-white shadow-2xl space-y-8 flex flex-col justify-center">
                        <p className="text-[10px] font-black uppercase opacity-70 tracking-widest text-center">Totale Contrattuale</p>
                        <div className="space-y-6">
                          <div className="flex justify-between items-end border-b border-white/20 pb-4">
                            <div><p className="text-[9px] font-bold uppercase opacity-60">Imponibile</p><p className="text-2xl font-bold">€{adjustedTotal.toLocaleString('it-IT')}</p></div>
                            <div className="text-right"><p className="text-[9px] font-bold uppercase opacity-60">IVA (22%)</p><p className="text-2xl font-bold">€{vatAmount.toLocaleString('it-IT')}</p></div>
                          </div>
                          <div className="flex justify-between items-center pt-2">
                            <p className="text-xs font-black uppercase tracking-widest">Totale Lordo</p>
                            <p className="text-5xl font-black tracking-tighter">€{grandTotal.toLocaleString('it-IT')}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <Card className="p-8 bg-white rounded-[2.5rem] border-none shadow-xl space-y-8">
                      <h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 border-b pb-2"><Wallet className="h-4 w-4" /> Modalità di Pagamento</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-3"><Label className="text-[10px] uppercase font-black">Metodo Principale</Label>
                          <Select value={newContractData.paymentMethod} onValueChange={v=>setNewContractData({...newContractData, paymentMethod:v})}>
                            <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue /></SelectTrigger>
                            <SelectContent><SelectItem value="bonifico">Bonifico Bancario</SelectItem><SelectItem value="assegno">Assegno</SelectItem><SelectItem value="contanti">Contanti</SelectItem><SelectItem value="stripe">Carta / Online</SelectItem></SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-3"><Label className="text-[10px] uppercase font-black">Acconto Immediato (€)</Label><div className="relative"><Euro className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" /><Input type="number" className="h-12 pl-12 font-black rounded-xl bg-slate-50 border-none shadow-inner" value={newContractData.initialPayment} onChange={e=>setNewContractData({...newContractData, initialPayment: parseFloat(e.target.value)||0})} /></div></div>
                        <div className="space-y-3"><Label className="text-[10px] uppercase font-black">Piano Rateale (N. Rate)</Label>
                          <Select value={newContractData.installmentsCount?.toString()} onValueChange={v=>setNewContractData({...newContractData, installmentsCount:parseInt(v)})}>
                            <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue /></SelectTrigger>
                            <SelectContent>{[1,2,3,4,6,12].map(n => <SelectItem key={n} value={n.toString()}>{n === 1 ? 'Saldo Unico' : `${n} Rate Mensili`}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                      </div>
                      {wizardInstallments.length > 0 && (
                        <div className="p-6 bg-slate-50 rounded-3xl border border-dashed grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                          {wizardInstallments.map((inst, i) => (
                            <div key={i} className="p-3 bg-white rounded-xl shadow-sm border border-slate-100"><p className="text-[8px] font-black uppercase text-slate-400">Rata {i+1} ({inst.date})</p><p className="text-xs font-black text-primary">€{inst.amount.toLocaleString('it-IT')}</p></div>
                          ))}
                        </div>
                      )}
                    </Card>
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 5 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-10 pb-20">
                    <Card className="p-8 bg-white rounded-[2.5rem] border-none shadow-xl space-y-6">
                      <div className="flex items-center gap-2 text-primary border-b pb-2"><MessageSquare className="h-4 w-4" /><Label className="text-[11px] font-black uppercase tracking-widest">Note e Disposizioni Ufficio</Label></div>
                      <Textarea placeholder="Indica qui istruzioni per l'ufficio, urgenze o annotazioni sulla pratica..." className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner p-6" value={newContractData.officeNotes} onChange={e=>setNewContractData({...newContractData, officeNotes:e.target.value})} />
                    </Card>
                    <Card className="p-8 bg-white rounded-[2.5rem] border-none shadow-xl space-y-6">
                      <div className="flex items-center justify-between border-b pb-2"><div className="flex items-center gap-2 text-primary"><Paperclip className="h-4 w-4" /><Label className="text-[11px] font-black uppercase tracking-widest">Documentazione Allegata</Label></div><Button variant="outline" size="sm" className="rounded-xl font-bold h-8" onClick={()=>attachmentInputRef.current?.click()}>Carica File</Button></div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {newContractData.attachments?.map((file, i) => (
                          <div key={i} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between group"><div className="flex items-center gap-3"><FileText className="h-5 w-5 text-primary" /><div className="min-w-0"><p className="text-xs font-bold truncate max-w-[150px]">{file.name}</p><p className="text-[9px] font-black uppercase text-slate-400">{file.size}</p></div></div><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={()=>setNewContractData({...newContractData, attachments: newContractData.attachments?.filter((_,idx)=>idx!==i)})}><Trash2 className="h-4 w-4" /></Button></div>
                        ))}
                        {(!newContractData.attachments || newContractData.attachments.length === 0) && <p className="text-center py-10 text-[10px] italic text-slate-400 col-span-2 border-2 border-dashed rounded-[2rem]">Nessun file caricato.</p>}
                      </div>
                    </Card>
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 6 && (
                <ScrollArea className="h-full p-10 animate-in fade-in">
                  <div className="max-w-2xl mx-auto space-y-10 text-center pb-12">
                    <div className="inline-flex p-4 bg-primary/10 text-primary rounded-3xl mb-4"><PenTool className="h-12 w-12" /></div>
                    <h3 className="text-3xl font-black">Sottoscrizione Digitale</h3>
                    <p className="text-muted-foreground font-medium">Finalizza il contratto acquisendo la firma del committente.</p>
                    <Card className="p-8 rounded-[3rem] bg-white shadow-xl space-y-8 border-none">
                      <Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}>
                        <TabsList className="bg-slate-100 p-1 rounded-xl w-full">
                          <TabsTrigger value="grafica" className="flex-1 font-black text-[10px] uppercase">Grafica</TabsTrigger>
                          <TabsTrigger value="otp" className="flex-1 font-black text-[10px] uppercase">WhatsApp</TabsTrigger>
                          <TabsTrigger value="email_otp" className="flex-1 font-black text-[10px] uppercase">Email</TabsTrigger>
                        </TabsList>
                      </Tabs>
                      {signatureMethod === 'grafica' ? (
                        <div className="space-y-4 flex flex-col items-center">
                          <div className="bg-slate-50 border-2 border-dashed rounded-3xl w-full h-[250px] overflow-hidden shadow-inner">
                            <canvas ref={canvasRef} width={500} height={250} onMouseDown={()=>setIsDrawing(true)} onMouseMove={(e)=>{ if(!isDrawing || !canvasRef.current) return; const ctx=canvasRef.current.getContext('2d'); const rect=canvasRef.current.getBoundingClientRect(); if(!ctx)return; ctx.lineWidth=2; ctx.lineCap='round'; ctx.strokeStyle='#000'; ctx.lineTo(e.clientX-rect.left, e.clientY-rect.top); ctx.stroke(); ctx.beginPath(); ctx.moveTo(e.clientX-rect.left, e.clientY-rect.top); setHasSignature(true); }} onMouseUp={()=>setIsDrawing(false)} className="w-full cursor-crosshair touch-none" />
                          </div>
                          <Button variant="ghost" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,250);setHasSignature(false);}} className="text-[10px] font-black uppercase text-destructive">Pulisci Firma</Button>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {!otpSent ? (
                            <Button className="w-full h-14 bg-primary text-white font-black rounded-2xl shadow-lg" onClick={handleSendOtp} disabled={isSendingMail}>
                              {isSendingMail ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : null}
                              {isSendingMail ? "Invio in corso..." : "Invia Codice Validazione"}
                            </Button>
                          ) : (
                            <div className="space-y-4">
                              <Label className="text-[10px] uppercase font-black">Codice Ricevuto</Label>
                              <Input placeholder="••••••" className="h-16 text-center text-3xl font-black rounded-2xl tracking-[0.5em] shadow-inner bg-slate-50" value={enteredOtp} onChange={e=>setEnteredOtp(e.target.value)} maxLength={6} />
                              {enteredOtp === randomOtp && <div className="text-green-600 font-bold text-center flex items-center justify-center gap-2"><CheckCircle2 className="h-4 w-4" /> Firma Validata</div>}
                              <Button variant="link" size="sm" className="text-[10px] uppercase font-bold" onClick={() => setOtpSent(false)}>Invia di nuovo</Button>
                            </div>
                          )}
                        </div>
                      )}
                    </Card>
                  </div>
                </ScrollArea>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between">
              <Button variant="ghost" onClick={handleBackStep} className="font-bold h-12 px-8 rounded-xl">{wizardStep === 1 ? "Annulla" : "Indietro"}</Button>
              <div className="flex gap-3">
                {wizardStep > 1 && wizardStep < 6 && <Button variant="outline" onClick={() => handleSaveContract('draft')} className="font-bold h-12 px-8 rounded-xl border-amber-200 text-amber-700 hover:bg-amber-50 gap-2"><Save className="h-4 w-4" /> Salva Bozza</Button>}
                {wizardStep < 6 && <Button onClick={handleNextStep} className="font-black h-12 px-12 rounded-xl gap-2 shadow-lg">Prosegui <ArrowRight className="h-4 w-4" /></Button>}
                {wizardStep === 6 && <Button onClick={()=>handleSaveContract('active')} disabled={signatureMethod==='grafica' ? !hasSignature : enteredOtp!==randomOtp} className="font-black h-12 px-12 rounded-xl bg-primary text-white shadow-xl gap-2">Finalizza ed Acquisisci</Button>}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Pratica */}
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
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Data di Stipula</p><p className="font-bold text-xs">{selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p></div>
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
                                    <div className="p-2 bg-white rounded-lg border text-primary">
                                      <FileText className="h-4 w-4" />
                                    </div>
                                    <div className="flex flex-col">
                                      <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span>
                                      <span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span>
                                    </div>
                                  </div>
                                  <Download className="h-4 w-4 text-slate-400 group-hover:text-primary" />
                                </div>
                              ))
                            ) : (
                              <p className="text-[10px] italic text-muted-foreground text-center py-4">Nessun allegato presente.</p>
                            )}
                          </div>
                        </Card>
                      </div>

                      <div className="space-y-6">
                        <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2"><Layers className="h-4 w-4 text-primary" /> Prestazioni e Partecipanti</h4>
                        {selectedViewContract?.items?.map((item, idx) => (
                          <Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden">
                            <div className="p-6 bg-slate-50/50 flex items-center justify-between border-b">
                              <div><p className="font-black text-sm text-slate-800 uppercase">{item.name}</p><p className="text-[9px] font-bold text-muted-foreground uppercase">Quantità: {item.qty} • Prezzo: €{item.price.toLocaleString('it-IT')}</p></div>
                              <Badge variant="outline" className="font-black text-[9px] uppercase">{item.status}</Badge>
                            </div>
                            {item.trainees && item.trainees.length > 0 && (
                              <div className="p-6 space-y-4">
                                <p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Elenco Corsisti ({item.trainees.length})</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {item.trainees.map((t, tIdx) => (
                                    <div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-1 border border-slate-100">
                                      <div className="flex items-center justify-between"><span className="font-black text-xs text-slate-700 uppercase">{t.name}</span>{t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}</div>
                                      <div className="grid grid-cols-2 gap-2 text-[9px] font-bold text-slate-500 uppercase"><span>Mansione: {t.jobRole || 'N/D'}</span><span className="text-right">{t.birthPlace}, {t.birthDate}</span></div>
                                      <div className="pt-1 mt-1 border-t border-slate-200 flex items-center gap-3">{t.email && <span className="text-[9px] flex items-center gap-1.5"><Mail className="h-2.5 w-2.5" /> {t.email}</span>}{t.phone && <span className="text-[9px] flex items-center gap-1.5"><Phone className="h-2.5 w-2.5" /> {t.phone}</span>}</div>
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
                            <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Contratto Servizi</h1>
                            <p className="text-sm font-black text-primary uppercase">Protocollo: {selectedViewContract?.id}</p>
                            <p className="text-[10px] font-bold text-slate-400">Data Sottoscrizione: {selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-12 mb-12">
                          <div className="space-y-3">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3>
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
                                    <TableRow key={idx} className="border-b border-slate-100">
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

                        <div className="grid grid-cols-2 gap-8 mb-16">
                          <div className="space-y-4">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Modalità di Pagamento</h3>
                            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                              <p className="text-[10px] font-black uppercase text-slate-700">{selectedViewContract?.paymentMethod?.replace('_', ' ')}</p>
                              {selectedViewContract?.paymentMethod === 'bonifico' && (
                                <div className="mt-2 space-y-1">
                                  <p className="text-[9px] text-slate-500 font-bold uppercase">Coordinate Bancarie Chemichal S.p.A.</p>
                                  <p className="text-xs font-mono font-bold text-primary">{IBAN_CHEMICHAL}</p>
                                </div>
                              )}
                              
                              {selectedViewContract?.initialPayment && selectedViewContract.initialPayment > 0 && (
                                <div className="mt-4 pt-4 border-t border-dashed border-slate-300 flex justify-between items-center">
                                  <span className="text-[9px] font-black uppercase text-slate-500">Acconto versato alla stipula</span>
                                  <span className="text-xs font-black text-primary">€{selectedViewContract.initialPayment.toLocaleString('it-IT')}</span>
                                </div>
                              )}

                              {selectedViewContract?.installments && selectedViewContract.installments.length > 0 && (
                                <div className="mt-4 pt-4 border-t border-dashed border-slate-300 space-y-2">
                                  <p className="text-[9px] font-black uppercase text-slate-500">Piano di Ammortamento Rateale</p>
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
                          <div className="space-y-2 bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-inner h-fit self-end">
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase">
                              <span>Totale Servizi (Imponibile)</span>
                              <span>€{selectedViewContract?.value?.toLocaleString('it-IT')}</span>
                            </div>
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase">
                              <span>IVA (22%)</span>
                              <span>€{(selectedViewContract?.value! * 0.22).toLocaleString('it-IT')}</span>
                            </div>
                            <div className="h-px bg-slate-200 my-2"></div>
                            <div className="flex justify-between text-lg font-black text-primary">
                              <span>TOTALE CONTRATTO</span>
                              <span>€{(selectedViewContract?.value! * 1.22).toLocaleString('it-IT')}</span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
                          <div className="flex-1">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Il Committente (Sottoscrizione Digitale)</p>
                            {selectedViewContract?.signature?.data && <img src={selectedViewContract.signature.data} alt="Firma" className="h-16 object-contain" />}
                            {selectedViewContract?.signature?.method === 'otp' && (
                              <div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center gap-2">
                                <CheckCircle className="h-3 w-3" /> Validato tramite OTP WhatsApp il {selectedViewContract.signature.otpDetails?.timestamp && format(parseISO(selectedViewContract.signature.otpDetails.timestamp), 'dd-MM-yyyy HH:mm')}
                              </div>
                            )}
                            {selectedViewContract?.signature?.method === 'email_otp' && (
                              <div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center gap-2">
                                <CheckCircle className="h-3 w-3" /> Validato tramite OTP Email il {selectedViewContract.signature.otpDetails?.timestamp && format(parseISO(selectedViewContract.signature.otpDetails.timestamp), 'dd-MM-yyyy HH:mm')}
                              </div>
                            )}
                          </div>
                          <div className="flex-1 text-right">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Per Accettazione Chemichal S.p.A.</p>
                            <p className="text-sm font-black text-slate-800 uppercase">{allUsers.find(u => u.id === selectedViewContract?.createdBy)?.name}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <ScrollBar orientation="vertical" />
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end">
              <Button variant="outline" className="font-black rounded-2xl px-10 h-12" onClick={() => setViewingContractId(null)}>Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Gestione Lavorazione Ufficio */}
        <Dialog open={!!viewingOperationalId} onOpenChange={(open) => !open && setViewingOperationalId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-100 text-blue-600 rounded-2xl shadow-sm"><ListTodo className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black">Lavorazione Ufficio: {selectedOperationalContract?.id}</DialogTitle>
                    <p className="text-[10px] font-black uppercase text-blue-600 tracking-widest mt-1">Monitoraggio Avanzamento Pratica</p>
                  </div>
                </div>
                <Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px]", selectedOperationalContract?.globalStatus === 'completed' ? "bg-green-600" : "bg-blue-600")}>
                  Stato: {selectedOperationalContract?.globalStatus?.replace('_', ' ') || 'pending'}
                </Badge>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden bg-slate-50/30">
              <ScrollArea className="h-full">
                <div className="p-10 max-w-5xl mx-auto space-y-10 pb-20">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card className="p-6 rounded-[2rem] bg-white border-none shadow-sm space-y-4 md:col-span-2">
                      <h4 className="text-[11px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2 border-b pb-2"><Users className="h-4 w-4" /> Personale Assegnato alla Lavorazione</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {officeStaff.map(user => (
                          <div key={user.id} className="flex items-center space-x-3 p-3 rounded-2xl hover:bg-slate-50 transition-colors">
                            <Checkbox 
                              id={`assign-${user.id}`} 
                              checked={(selectedOperationalContract?.globalAssignedToIds || []).includes(user.id)}
                              onCheckedChange={(checked) => {
                                if (!selectedOperationalContract) return;
                                const current = selectedOperationalContract.globalAssignedToIds || [];
                                const next = checked ? [...current, user.id] : current.filter(id => id !== user.id);
                                updateJob(selectedOperationalContract.id, { globalAssignedToIds: next });
                              }}
                            />
                            <div className="flex flex-col">
                              <Label htmlFor={`assign-${user.id}`} className="font-bold text-xs cursor-pointer uppercase">{user.name}</Label>
                              <span className="text-[9px] text-muted-foreground font-medium">{user.role}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </Card>
                    <Card className="p-6 rounded-[2rem] bg-primary text-white border-none shadow-xl flex flex-col justify-center items-center text-center">
                      <Target className="h-10 w-10 mb-4 opacity-50" />
                      <p className="text-[10px] font-black uppercase tracking-widest mb-1 opacity-70">Avanzamento Globale</p>
                      {(() => {
                        const total = (selectedOperationalContract?.globalChecklist?.length || 0) + (selectedOperationalContract?.items?.reduce((acc, i) => acc + (i.operationalChecklist?.length || 0), 0) || 0);
                        const done = (selectedOperationalContract?.globalChecklist?.filter(c => c.completed).length || 0) + (selectedOperationalContract?.items?.reduce((acc, i) => acc + (i.operationalChecklist?.filter(c => c.completed).length || 0), 0) || 0);
                        const perc = total > 0 ? Math.round((done/total)*100) : 0;
                        return (
                          <div className="space-y-4 w-full">
                            <p className="text-5xl font-black tracking-tighter">{perc}%</p>
                            <Progress value={perc} className="h-2 bg-white/20" />
                          </div>
                        );
                      })()}
                    </Card>
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between border-b pb-2">
                      <h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-2"><ClipboardList className="h-4 w-4" /> Checklist Operativa Generale</h4>
                      <div className="flex gap-2">
                        <Input placeholder="Aggiungi compito..." value={newGlobalCheckLabel} onChange={e=>setNewGlobalCheckLabel(e.target.value)} className="h-8 w-64 text-xs" />
                        <Button size="sm" className="h-8 font-black uppercase text-[9px]" onClick={()=>selectedOperationalContract && handleAddGlobalCheck(selectedOperationalContract.id)}><Plus className="h-3 w-3 mr-1" /> Aggiungi</Button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {selectedOperationalContract?.globalChecklist?.map(item => (
                        <Card key={item.id} className={cn("p-4 rounded-2xl border-2 transition-all shadow-sm flex items-center gap-4 group", item.completed ? "bg-green-50 border-green-100" : "bg-white border-transparent")}>
                          <Checkbox checked={item.completed} onCheckedChange={()=>selectedOperationalContract && handleToggleChecklistItem(selectedOperationalContract.id, 'global', item.id)} />
                          <div className="flex-1">
                            <p className={cn("text-xs font-bold uppercase", item.completed ? "line-through text-slate-400" : "text-slate-700")}>{item.label}</p>
                            {item.completedAt && <p className="text-[8px] font-black text-green-600 mt-1 uppercase">OK il {item.completedAt} da {item.completedBy}</p>}
                          </div>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={()=>selectedOperationalContract && handleRemoveGlobalCheck(selectedOperationalContract.id, item.id)}><Trash2 className="h-3 w-3" /></Button>
                        </Card>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-8">
                    <h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-2 border-b pb-2"><Layers className="h-4 w-4" /> Checklist Tecniche per Prestazione</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {selectedOperationalContract?.items?.map((item, idx) => (
                        <Card key={idx} className="border-none shadow-md overflow-hidden bg-white group/item rounded-[2rem] relative">
                          <div className="p-5 bg-slate-50 border-b flex items-center justify-between">
                            <div className="flex flex-col min-0 pr-4">
                              <span className="text-[11px] font-black uppercase text-slate-800 truncate leading-none mb-1">{item.name}</span>
                              <span className="text-[9px] font-black text-primary uppercase opacity-70">ID: {item.serviceId}</span>
                            </div>
                            <Select value={item.status} onValueChange={(v) => {
                              if (v === 'suspended') {
                                setTargetSuspensionIdx(idx);
                                setIsSuspensionModalOpen(true);
                              } else {
                                const nextItems = JSON.parse(JSON.stringify(selectedOperationalContract.items));
                                nextItems[idx].status = v;
                                updateJob(selectedOperationalContract.id, { items: nextItems });
                              }
                            }}>
                              <SelectTrigger className={cn(
                                "h-8 w-32 text-[9px] font-black uppercase rounded-lg border-none shadow-sm",
                                item.status === 'pending' && "bg-slate-200 text-slate-600",
                                item.status === 'in_progress' && "bg-blue-100 text-blue-700",
                                item.status === 'completed' && "bg-green-100 text-green-700",
                                item.status === 'suspended' && "bg-amber-100 text-amber-700",
                              )}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="pending" className="text-[10px] font-bold">In attesa</SelectItem>
                                <SelectItem value="in_progress" className="text-[10px] font-bold">In corso</SelectItem>
                                <SelectItem value="completed" className="text-[10px] font-bold">Eseguito</SelectItem>
                                <SelectItem value="suspended" className="text-[10px] font-bold text-amber-600">Sospeso</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="p-6 space-y-5">
                            <div className="flex gap-2">
                              <Input placeholder="Aggiungi compito tecnico..." value={newItemCheckLabels[idx] || ""} onChange={e=>setNewItemCheckLabels({...newItemCheckLabels, [idx]: e.target.value})} className="h-8 text-[10px]" />
                              <Button size="sm" className="h-8 text-[9px] font-black uppercase" onClick={()=>handleAddItemCheck(selectedOperationalContract.id, idx)}><Plus className="h-3 w-3" /></Button>
                            </div>
                            <div className="space-y-2">
                              {item.operationalChecklist?.map(chk => (
                                <div key={chk.id} className={cn("flex items-center gap-3 p-3 rounded-xl border transition-all group/chk", chk.completed ? "bg-green-50 border-green-100" : "bg-white border-slate-100")}>
                                  <Checkbox checked={chk.completed} onCheckedChange={()=>handleToggleChecklistItem(selectedOperationalContract.id, idx, chk.id)} />
                                  <div className="flex-1">
                                    <p className={cn("text-[10px] font-black uppercase leading-tight", chk.completed ? "line-through text-slate-400" : "text-slate-600")}>{chk.label}</p>
                                    {chk.completedAt && <p className="text-[8px] font-bold text-green-600 mt-0.5">OK il {chk.completedAt}</p>}
                                  </div>
                                  <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive opacity-0 group-hover/chk:opacity-100" onClick={()=>handleRemoveItemCheck(selectedOperationalContract.id, idx, chk.id)}><X className="h-3 w-3" /></Button>
                                </div>
                              ))}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50">
              <Button variant="outline" className="font-bold rounded-2xl px-10 h-12" onClick={() => setViewingOperationalId(null)}>Chiudi Gestione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Gestione Pagamenti */}
        <Dialog open={!!viewingPaymentsId} onOpenChange={(open) => !open && setViewingPaymentsId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-green-100 text-green-600 rounded-2xl shadow-sm"><Banknote className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black">Controllo Incassi: {selectedPaymentContract?.id}</DialogTitle>
                    <p className="text-[10px] font-black uppercase text-green-600 tracking-widest mt-1">Gestione Finanziaria e Documentale</p>
                  </div>
                </div>
                <Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px]", selectedPaymentContract?.paymentStatus === 'saldato' ? "bg-green-600" : "bg-orange-600")}>
                  {selectedPaymentContract?.paymentStatus?.replace('_', ' ') || 'non saldato'}
                </Badge>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <Tabs defaultValue="incassi" className="flex-1 flex flex-col min-h-0">
                <div className="px-8 border-b bg-white">
                  <TabsList className="bg-transparent border-none p-0 h-14">
                    <TabsTrigger value="incassi" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Registrazione Incassi</TabsTrigger>
                    <TabsTrigger value="rate" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Piano Rateale</TabsTrigger>
                    <TabsTrigger value="fiscale" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Documenti Fiscali</TabsTrigger>
                  </TabsList>
                </div>
                
                <div className="flex-1 overflow-hidden bg-slate-50/30">
                  <TabsContent value="incassi" className="h-full m-0">
                    <ScrollArea className="h-full p-10">
                      <div className="max-w-4xl mx-auto space-y-10 pb-20">
                        {financialSummary && <FinancialSummaryBar summary={financialSummary} />}
                        
                        {isAdminOrOffice && (
                          <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-6">
                            <h4 className="text-[11px] font-black uppercase text-primary border-b pb-2 tracking-widest flex items-center gap-2"><PlusCircle className="h-4 w-4" /> Registra Nuovo Movimento</h4>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                              <div className="space-y-2"><Label className="text-[9px] uppercase font-black">Importo (€)</Label><Input type="number" step="0.01" value={newPaymentAmount} onChange={e=>setNewPaymentAmount(e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black" /></div>
                              <div className="space-y-2"><Label className="text-[9px] uppercase font-black">Data Incasso</Label><Input type="date" value={newPaymentDate} onChange={e=>setNewPaymentDate(e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                              <div className="space-y-2"><Label className="text-[9px] uppercase font-black">Metodo</Label>
                                <Select value={newPaymentMethod} onValueChange={setNewPaymentMethod}>
                                  <SelectTrigger className="h-11 rounded-xl font-bold uppercase text-[10px]"><SelectValue /></SelectTrigger>
                                  <SelectContent><SelectItem value="bonifico">Bonifico</SelectItem><SelectItem value="contanti">Contanti</SelectItem><SelectItem value="assegno">Assegno</SelectItem><SelectItem value="stripe">Stripe/Online</SelectItem></SelectContent>
                                </Select>
                              </div>
                              <Button className="h-11 rounded-xl font-black uppercase text-xs" onClick={handleRegisterPayment} disabled={!newPaymentAmount || parseFloat(newPaymentAmount) <= 0}>
                                {editingPaymentId ? "Salva Modifiche" : "Registra Incasso"}
                              </Button>
                            </div>
                            <div className="space-y-2"><Label className="text-[9px] uppercase font-black">Note / Riferimento Transazione</Label><Input value={newPaymentNote} onChange={e=>setNewPaymentNote(e.target.value)} placeholder="es. CRO, Assegno n..." className="h-11 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                          </Card>
                        )}

                        <div className="space-y-4">
                          <h4 className="text-[11px] font-black uppercase text-slate-500 border-b pb-2 tracking-widest flex items-center gap-2"><History className="h-4 w-4" /> Storico Movimenti</h4>
                          <div className="space-y-3">
                            {selectedPaymentContract?.initialPayment && selectedPaymentContract.initialPayment > 0 && (
                              <Card className="p-4 bg-primary/5 border border-primary/10 rounded-2xl flex items-center justify-between">
                                <div className="flex items-center gap-4"><div className="p-2 bg-white rounded-xl shadow-sm"><CheckCircle className="h-5 w-5 text-primary" /></div><div><p className="font-black text-xs uppercase text-slate-800">Acconto alla Stipula</p><p className="text-[9px] font-bold text-muted-foreground uppercase">{format(parseISO(selectedPaymentContract.startDate), 'dd-MM-yyyy')}</p></div></div>
                                <p className="font-black text-primary">€{selectedPaymentContract.initialPayment.toLocaleString('it-IT')}</p>
                              </Card>
                            )}
                            {selectedPaymentContract?.payments?.map(p => (
                              <Card key={p.id} className="p-4 bg-white border-none shadow-sm rounded-2xl flex items-center justify-between group">
                                <div className="flex items-center gap-4">
                                  <div className="p-2 bg-slate-50 rounded-xl group-hover:bg-green-50 transition-colors"><Euro className="h-5 w-5 text-slate-400 group-hover:text-green-600" /></div>
                                  <div>
                                    <p className="font-black text-xs uppercase text-slate-800">{p.method}</p>
                                    <p className="text-[9px] font-bold text-muted-foreground uppercase">{p.date} {p.note && `• ${p.note}`}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-4">
                                  <p className="font-black text-slate-800">€{p.amount.toLocaleString('it-IT')}</p>
                                  {isAdminOrOffice && (
                                    <div className="flex opacity-0 group-hover:opacity-100 transition-opacity">
                                      <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={()=>handleEditPayment(p)}><Pencil className="h-4 w-4" /></Button>
                                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={()=>handleRemovePayment(p.id)}><Trash2 className="h-4 w-4" /></Button>
                                    </div>
                                  )}
                                </div>
                              </Card>
                            ))}
                            {(!selectedPaymentContract?.payments || selectedPaymentContract.payments.length === 0) && !selectedPaymentContract?.initialPayment && (
                              <p className="text-center py-10 text-[10px] italic text-slate-400 uppercase tracking-widest border-2 border-dashed rounded-3xl">Nessun incasso registrato.</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </ScrollArea>
                  </TabsContent>

                  <TabsContent value="rate" className="h-full m-0">
                    <ScrollArea className="h-full p-10">
                      <div className="max-w-4xl mx-auto space-y-10 pb-20">
                        {financialSummary && <FinancialSummaryBar summary={financialSummary} />}
                        
                        {isAdminOrOffice && (
                          <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-6">
                            <h4 className="text-[11px] font-black uppercase text-primary border-b pb-2 tracking-widest flex items-center gap-2"><RefreshCw className="h-4 w-4" /> Genera/Ripristina Piano Rateale</h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                              <div className="space-y-2"><Label className="text-[9px] uppercase font-black">N. Rate da Generare</Label>
                                <Select value={postInstallmentsCount} onValueChange={setPostInstallmentsCount}>
                                  <SelectTrigger className="h-11 rounded-xl font-bold"><SelectValue /></SelectTrigger>
                                  <SelectContent>{[2,3,4,6,12].map(n=>(<SelectItem key={n} value={n.toString()}>{n} Rate Mensili</SelectItem>))}</SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2"><Label className="text-[9px] uppercase font-black">Data Prima Rata</Label><Input type="date" value={newPlanStartDate} onChange={e=>setNewPlanStartDate(e.target.value)} className="h-11 rounded-xl bg-slate-50" /></div>
                              <Button variant="outline" className="h-11 rounded-xl font-black uppercase text-xs border-primary text-primary" onClick={handleGeneratePostInstallments}>Genera Piano Ora</Button>
                            </div>
                          </Card>
                        )}

                        <div className="space-y-4">
                          <h4 className="text-[11px] font-black uppercase text-slate-500 border-b pb-2 tracking-widest">Dettaglio Rateazione</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {selectedPaymentContract?.installments?.map((inst, idx) => (
                              <Card key={idx} className={cn("p-5 rounded-2xl border-2 transition-all group", inst.paid ? "bg-green-50 border-green-100" : "bg-white border-transparent shadow-sm hover:border-primary/20")}>
                                <div className="flex items-center justify-between mb-4">
                                  <div className="flex items-center gap-3">
                                    <div className={cn("p-2 rounded-xl", inst.paid ? "bg-green-100 text-green-600" : "bg-slate-100 text-slate-400")}>
                                      {inst.paid ? <CheckCircle2 className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
                                    </div>
                                    <p className="font-black text-sm uppercase">Rata {idx+1}</p>
                                  </div>
                                  <p className="font-black text-lg">€{inst.amount.toLocaleString('it-IT')}</p>
                                </div>
                                <div className="flex items-center justify-between">
                                  <div>
                                    <p className="text-[9px] font-black uppercase text-slate-400">Scadenza: <span className="text-slate-800">{inst.date}</span></p>
                                    {inst.paid && inst.paidDate && <p className="text-[9px] font-black uppercase text-green-600 mt-0.5">Incassato il: {inst.paidDate}</p>}
                                  </div>
                                  <div className="flex gap-1">
                                    {inst.paid ? (
                                      isAdminOrOffice && <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-slate-400" onClick={()=>handleResetInstallment(idx)}>Ripristina</Button>
                                    ) : (
                                      isAdminOrOffice && <Button size="sm" className="h-8 px-4 rounded-lg font-black uppercase text-[9px] bg-green-600 hover:bg-green-700" onClick={()=>{setTargetInstallmentIdx(idx); setIsConfirmingInstallmentOpen(true);}}>Incassa</Button>
                                    )}
                                    {isAdminOrOffice && (
                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                          <DropdownMenuItem className="text-[10px] font-bold uppercase" onClick={()=>{setTargetEditInstallmentIdx(idx); setEditInstallmentAmount(inst.amount.toString()); try { const parts=inst.date.split('-'); setEditInstallmentDate(`${parts[2]}-${parts[1]}-${parts[0]}`); } catch(e){}; setIsEditingInstallmentOpen(true);}}>Modifica Rata</DropdownMenuItem>
                                          <DropdownMenuItem className="text-[10px] font-bold uppercase text-destructive" onClick={()=>handleRemoveInstallment(idx)}>Rimuovi</DropdownMenuItem>
                                        </DropdownMenuContent>
                                      </DropdownMenu>
                                    )}
                                  </div>
                                </div>
                              </Card>
                            ))}
                            {(!selectedPaymentContract?.installments || selectedPaymentContract.installments.length === 0) && (
                              <div className="col-span-2 text-center py-12 bg-white rounded-3xl border-2 border-dashed">
                                <AlertTriangle className="h-10 w-10 mx-auto text-slate-200 mb-2" />
                                <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Nessuna rateazione configurata</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </ScrollArea>
                  </TabsContent>

                  <TabsContent value="fiscale" className="h-full m-0">
                    <ScrollArea className="h-full p-10">
                      <div className="max-w-4xl mx-auto space-y-10 pb-20">
                        {isAdminOrOffice && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl flex flex-col items-center justify-center text-center gap-4 group cursor-pointer hover:ring-2 ring-primary/20 transition-all" onClick={()=>{setTargetFiscalType('pro-forma'); fiscalDocInputRef.current?.click();}}>
                              <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl group-hover:bg-primary group-hover:text-white transition-colors"><FileUp className="h-10 w-10" /></div>
                              <div><h4 className="font-black uppercase text-slate-800">Carica Pro-forma</h4><p className="text-[10px] font-medium text-slate-400 uppercase">Documento per richiesta pagamento</p></div>
                            </Card>
                            <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl flex flex-col items-center justify-center text-center gap-4 group cursor-pointer hover:ring-2 ring-green-200 transition-all" onClick={()=>{setTargetFiscalType('fattura'); fiscalDocInputRef.current?.click();}}>
                              <div className="p-4 bg-green-50 text-green-600 rounded-2xl group-hover:bg-green-600 group-hover:text-white transition-colors"><FileBadge className="h-10 w-10" /></div>
                              <div><h4 className="font-black uppercase text-slate-800">Carica Fattura</h4><p className="text-[10px] font-medium text-slate-400 uppercase">Documento fiscale emesso</p></div>
                            </Card>
                          </div>
                        )}

                        <div className="space-y-6">
                          <h4 className="text-[11px] font-black uppercase text-slate-500 border-b pb-2 tracking-widest">Fascicolo Fiscale Pratica</h4>
                          <div className="grid grid-cols-1 gap-3">
                            {selectedPaymentContract?.taxDocuments?.map(doc => (
                              <Card key={doc.id} className="p-4 bg-white border-none shadow-sm rounded-2xl flex items-center justify-between group">
                                <div className="flex items-center gap-4">
                                  <div className={cn("p-2.5 rounded-xl shadow-sm", doc.type === 'fattura' ? "bg-green-50 text-green-600" : "bg-blue-50 text-blue-600")}>
                                    <FileText className="h-6 w-6" />
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <p className="font-black text-sm uppercase text-slate-800">{doc.name}</p>
                                      <Badge variant="outline" className={cn("text-[8px] font-black uppercase", doc.type === 'fattura' ? "border-green-200 text-green-700 bg-green-50" : "border-blue-200 text-blue-700 bg-blue-50")}>{doc.type}</Badge>
                                    </div>
                                    <p className="text-[10px] font-bold text-muted-foreground uppercase mt-0.5">Caricato il {doc.uploadedAt}</p>
                                  </div>
                                </div>
                                <div className="flex gap-1">
                                  <Button variant="ghost" size="icon" className="h-9 w-9 text-primary" onClick={()=>window.open(doc.url, '_blank')}><Eye className="h-5 w-5" /></Button>
                                  <Button variant="ghost" size="icon" className="h-9 w-9 text-primary" onClick={()=>window.open(doc.url, '_blank')}><Download className="h-5 w-5" /></Button>
                                  {isAdminOrOffice && (
                                    <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive opacity-0 group-hover:opacity-100" onClick={()=>handleRemoveFiscalDoc(doc.id)}><Trash2 className="h-5 w-5" /></Button>
                                  )}
                                </div>
                              </Card>
                            ))}
                            {(!selectedPaymentContract?.taxDocuments || selectedPaymentContract.taxDocuments.length === 0) && (
                              <p className="text-center py-16 text-xs font-bold text-slate-300 uppercase tracking-widest bg-white/50 border-2 border-dashed rounded-[2rem]">Nessun documento caricato.</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </ScrollArea>
                  </TabsContent>
                </div>
              </Tabs>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end">
              <Button variant="outline" className="font-bold rounded-2xl px-10 h-12" onClick={() => setViewingPaymentsId(null)}>Chiudi Pagamenti</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Motivazione Sospensione (Operativa) */}
        <Dialog open={isSuspensionModalOpen} onOpenChange={setIsSuspensionModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 bg-amber-50 border-b border-amber-100">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-amber-100 text-amber-600 rounded-2xl shadow-sm"><AlertTriangle className="h-8 w-8" /></div>
                <div><DialogTitle className="text-xl font-black text-amber-900">Segnala Sospensione</DialogTitle><p className="text-[10px] font-black uppercase text-amber-600 tracking-widest mt-1">Lavorazione Bloccata</p></div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400">Descrivi l'impedimento tecnico *</Label>
                <Textarea placeholder="Indica il motivo del blocco (es. mancano dati corsisti, sede non accessibile...)" className="min-h-[150px] rounded-2xl bg-slate-50 border-none shadow-inner" value={suspensionReason} onChange={e=>setSuspensionReason(e.target.value)} />
              </div>
            </div>
            <DialogFooter className="p-8 bg-slate-50 border-t flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={()=>{setIsSuspensionModalOpen(false); setTargetSuspensionIdx(null);}} className="font-bold">Annulla</Button>
              <Button onClick={handleConfirmSuspension} disabled={!suspensionReason.trim()} className="bg-amber-600 hover:bg-amber-700 text-white font-black px-10 rounded-xl h-12 shadow-lg">Invia Segnalazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Conferma Incasso Rata */}
        <Dialog open={isConfirmingInstallmentOpen} onOpenChange={setIsConfirmingInstallmentOpen}>
          <DialogContent className="sm:max-w-[400px] rounded-3xl border-none shadow-2xl">
            <DialogHeader><DialogTitle className="text-xl font-black">Conferma Incasso Rata</DialogTitle><DialogDescription>Inserisci la data in cui è stato ricevuto il pagamento.</DialogDescription></DialogHeader>
            <div className="py-6 space-y-4">
              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Data Reale Incasso</Label><Input type="date" value={installmentCollectionDate} onChange={e=>setInstallmentCollectionDate(e.target.value)} className="h-12 rounded-xl bg-slate-50 font-bold" /></div>
            </div>
            <DialogFooter className="flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={()=>setIsConfirmingInstallmentOpen(false)} className="font-bold">Annulla</Button>
              <Button onClick={handleConfirmInstallment} className="bg-green-600 hover:bg-green-700 text-white font-black px-8 rounded-xl h-12">Conferma Incasso</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Modifica Rata */}
        <Dialog open={isEditingInstallmentOpen} onOpenChange={setIsEditingInstallmentOpen}>
          <DialogContent className="sm:max-w-[400px] rounded-3xl border-none shadow-2xl">
            <DialogHeader><DialogTitle className="text-xl font-black">Modifica Rata</DialogTitle></DialogHeader>
            <div className="py-6 space-y-4">
              <div className="space-y-2"><Label className="text-[10px] font-black uppercase">Nuova Scadenza</Label><Input type="date" value={editInstallmentDate} onChange={e=>setEditInstallmentDate(e.target.value)} /></div>
              <div className="space-y-2"><Label className="text-[10px] font-black uppercase">Nuovo Importo (€)</Label><Input type="number" value={editInstallmentAmount} onChange={e=>setEditInstallmentAmount(e.target.value)} /></div>
            </div>
            <DialogFooter className="flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={()=>setIsEditingInstallmentOpen(false)} className="font-bold">Annulla</Button>
              <Button onClick={handleUpdateInstallment} className="bg-primary text-white font-black px-8 rounded-xl h-12">Salva Rata</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modale Importazione Corsisti */}
        <Dialog open={isImportTraineeModalOpen} onOpenChange={setIsImportTraineeModalOpen}>
          <DialogContent className="sm:max-w-[600px] max-h-[80vh] flex flex-col rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><Users className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Importa Corsisti</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-primary">Anagrafica Storica Cliente</p>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-8">
              {previousTraineesOfClient.length > 0 ? (
                <div className="grid grid-cols-1 gap-3">
                  {previousTraineesOfClient.map((t, idx) => (
                    <div key={idx} className={cn("p-4 rounded-2xl border-2 transition-all flex items-center gap-4 cursor-pointer", selectedImportTraineeIds.includes(t.id!) ? "bg-primary/5 border-primary" : "bg-white border-slate-100")} onClick={() => {
                      if (selectedImportTraineeIds.includes(t.id!)) setSelectedImportTraineeIds(selectedImportTraineeIds.filter(id => id !== t.id));
                      else setSelectedImportTraineeIds([...selectedImportTraineeIds, t.id!]);
                    }}>
                      <Checkbox checked={selectedImportTraineeIds.includes(t.id!)} onCheckedChange={() => {}} />
                      <div className="flex-1">
                        <p className="text-xs font-black uppercase text-slate-800">{t.name}</p>
                        <p className="text-[9px] font-bold text-muted-foreground uppercase">{t.jobRole} • {t.birthPlace} ({t.birthDate})</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center py-10 text-xs italic text-slate-400">Nessun corsista trovato nello storico di questo cliente.</p>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setIsImportTraineeModalOpen(false)} className="font-bold">Annulla</Button>
              <Button onClick={handleImportSelectedTrainees} disabled={selectedImportTraineeIds.length === 0} className="bg-primary text-white font-black px-10 rounded-xl h-12 shadow-lg shadow-primary/20">Importa Selezionati</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*" onChange={handleTraineeAiScan} />
        <input type="file" className="hidden" ref={traineeExcelInputRef} accept=".xlsx,.xls" onChange={(e) => targetTraineeItemIdx !== null && handleTraineeExcelImport(e, targetTraineeItemIdx)} />
        <input type="file" className="hidden" ref={attachmentInputRef} onChange={async (e)=>{
          const file = e.target.files?.[0];
          if(!file) return;
          setIsUploadingAttachment(true);
          try {
            const fileName = `${Date.now()}_${file.name}`;
            const url = await uploadFileToStorage(storage, file, `contracts/temp/${fileName}`);
            setNewContractData({ ...newContractData, attachments: [...(newContractData.attachments||[]), { name: file.name, size: (file.size/1024).toFixed(1)+' KB', url }] });
            toast({ title: "Allegato Caricato" });
          } catch(e) { toast({ title: "Errore", variant: "destructive" }); }
          finally { setIsUploadingAttachment(false); if(attachmentInputRef.current) attachmentInputRef.current.value=""; }
        }} />
        <input type="file" className="hidden" ref={fiscalDocInputRef} onChange={handleUploadFiscalDoc} />
      </div>
    </DashboardLayout>
  );
}
