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
  MoreVertical,
  ChevronUp,
  ChevronDown,
  FolderPlus,
  User,
  FileDown,
  Smartphone,
  CalendarDays,
  StickyNote,
  CopyPlus,
  PlayCircle,
  Receipt
} from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, addMonths, addDays, differenceInDays, isWithinInterval, startOfDay, endOfDay, isValid, startOfMonth, endOfMonth } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Contract, Client, TraineeInfo, ContractLineItem, Service, Installment, PaymentEntry, PaymentStatus, OperationalChecklistItem, SystemUser, Quote, TaxDocument, ChecklistTemplate, ResolutionEntry, IntegrationEntry } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useQuotes } from "@/lib/contexts/QuotesContext";
import { useUser, useStorage } from "@/firebase";
import { cn } from "@/lib/utils";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";
import ClientForm from "@/components/clients/ClientForm";
import * as XLSX from 'xlsx';
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { sendOtpEmail } from "@/app/lib/mail-actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const DEFAULT_GLOBAL_CHECKLIST: OperationalChecklistItem[] = [];

function addWorkingDays(date: Date, days: number): Date {
  let result = new Date(date);
  let added = 0;
  while (added < days) {
    result.setDate(result.getDate() + 1);
    if (result.getDay() !== 0 && result.getDay() !== 6) {
      added++;
    }
  }
  return result;
}

export default function ContrattiPage() {
  const { jobs: allJobs, isLoading: isJobsLoading, addJob, updateJob, deleteJob } = useJobs();
  const { clients: allClients, isLoading: isClientsLoading, addClient } = useClients();
  const { users: allUsers, isLoading: isUsersLoading } = useUsers();
  const { quotes } = useQuotes();
  const { services: catalogServices, categories, checklistTemplates, mailSettings, companySettings } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();
  const searchParams = useSearchParams();

  const [isMounted, setIsMounted] = useState(false);
  
  // File Refs
  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const traineeExcelInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const detailAttachmentInputRef = useRef<HTMLInputElement>(null);
  const resolutionFileInputRef = useRef<HTMLInputElement>(null);
  const integrationFileInputRef = useRef<HTMLInputElement>(null);

  // Filters State
  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [processingStatusFilter, setProcessingStatusFilter] = useState("all");
  const [dateFrom, setStartDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [activeListTab, setActiveListTab] = useState<"active" | "drafts" | "archived">("active");
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  
  // MODAL TRIGGER STATES
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [viewingPaymentsId, setViewingPaymentsId] = useState<string | null>(null);
  const [viewingOperationalId, setViewingOperationalId] = useState<string | null>(null);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);

  // Detail View State
  const [detailOfficeNotes, setDetailOfficeNotes] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);

  // Template Import States
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [targetTemplateContractId, setTargetTemplateContractId] = useState<string | null>(null);
  const [targetTemplateItemIdx, setTargetTemplateItemIdx] = useState<number | 'global' | null>(null);

  // Checklist labels and states
  const [newCheckLabels, setNewCheckLabels] = useState<Record<string, string>>({});
  const [editingCheckId, setEditingCheckId] = useState<string | null>(null);
  const [editingCheckLabel, setEditingCheckLabel] = useState("");

  // Wizard State
  const [wizardStep, setStep] = useState(1);
  const [clientCreationMode, setClientCreationMode] = useState<"existing" | "manual" | "quote">("existing");
  const [clientSearch, setClientSearch] = useState("");
  const [quoteSearch, setQuoteSearch] = useState("");
  const [selectedWizardCategory, setSelectedWizardCategory] = useState<string>("all");
  const [selectedWizardSubcategory, setSelectedWizardSubcategory] = useState<string>("all");
  const [serviceSearch, setServiceSearch] = useState("");
  
  const [newClientData, setNewClientData] = useState<Partial<Client>>({
    name: "", vatNumber: "", email: "", city: "", address: "", province: "", assignedUserIds: []
  });

  const [newContractData, setNewContractData] = useState<Partial<Contract>>({
    clientId: "",
    title: "",
    type: "consulenza",
    startDate: format(new Date(), 'yyyy-MM-dd'),
    firstInstallmentDate: format(new Date(), 'yyyy-MM-dd'),
    items: [],
    clauses: [],
    value: 0,
    adjustmentType: 'none',
    adjustmentPercentage: 0,
    initialPayment: 0,
    paymentMethod: "bonifico",
    installmentsCount: 1,
    globalAssignedToIds: [],
    attachments: [],
    officeNotes: "",
    technicalDeadline: format(addWorkingDays(new Date(), 15), 'yyyy-MM-dd')
  });

  // Trainee Selection Modal State
  const [isTraineeSelectionModalOpen, setIsTraineeSelectionModalOpen] = useState(false);
  const [targetSelectionItemIdx, setTargetSelectionItemIdx] = useState<number | null>(null);
  const [selectedTraineesForImport, setSelectedTraineesForImport] = useState<Array<{ source: string, trainee: TraineeInfo }>>([]);

  // Trainee States
  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({ name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false, trainingType: 'nuova' });
  const [editingTraineeId, setEditingTraineeId] = useState<{ itemIdx: number, traineeId: string } | null>(null);
  const [isScanningTrainees, setIsScanningTrainees] = useState(false);
  const [targetTraineeItemIdx, setTargetTraineeItemIdx] = useState<number | null>(null);

  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);

  // Integration State (for Consultant/Capo Area)
  const [isIntegrationModalOpen, setIsIntegrationModalOpen] = useState(false);
  const [integrationMessage, setIntegrationMessage] = useState("");
  const [integrationFiles, setIntegrationFiles] = useState<Array<{ name: string, size: string, file: File }>>([]);
  const [isSavingIntegration, setIsSavingIntegration] = useState(false);

  // Editing Integration State (for Admin/Office)
  const [editingIntegrationId, setEditingIntegrationId] = useState<string | null>(null);
  const [editIntegrationMessage, setEditIntegrationMessage] = useState("");

  // Payment Management
  const [newPaymentAmount, setNewPaymentAmount] = useState<string>("");
  const [newPaymentDate, setNewPaymentDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [newPaymentMethod, setNewPaymentMethod] = useState<string>("bonifico");
  const [newPaymentNote, setNewPaymentNote] = useState<string>("");

  // Signature States
  const [signatureMethod, setSignatureMethod] = useState<'grafica' | 'otp' | 'email_otp'>('grafica');
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [randomOtp, setRandomOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [isSendingMail, setIsSendingMail] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Suspension Modal State
  const [isSuspensionModalOpen, setIsSuspensionModalOpen] = useState(false);
  const [suspensionData, setSuspensionReason] = useState("");
  const [targetSuspensionContractId, setTargetSuspensionContractId] = useState<string | null>(null);
  const [targetSuspensionItemIdx, setTargetSuspensionItemIdx] = useState<number | null>(null);

  // Resolution Modal State
  const [isResolutionModalOpen, setIsResolutionModalOpen] = useState(false);
  const [resolutionContractId, setResolutionContractId] = useState<string | null>(null);
  const [resolutionMessage, setResolutionMessage] = useState("");
  const [resolutionFiles, setResolutionFiles] = useState<Array<{ name: string, size: string, file: File }>>([]);
  const [isResolving, setIsResolving] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Leggi il parametro client dall'URL all'apertura
  useEffect(() => {
    if (isMounted) {
      const clientName = searchParams.get('client');
      if (clientName) {
        setClientFilter(clientName);
      }
    }
  }, [isMounted, searchParams]);

  const currentUserProfile = useMemo(() => {
    if (!authUser || !allUsers.length) return null;
    return allUsers.find(u => u.id === authUser.uid) || allUsers.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, allUsers]);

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

  const isSuperadmin = useMemo(() => {
    return currentUserProfile?.role === 'superadmin';
  }, [currentUserProfile]);

  const getPaymentBadge = (status?: string) => {
    switch (status) {
      case 'saldato': return <Badge className="bg-green-600 text-[8px] h-4 uppercase font-black">Saldato</Badge>;
      case 'parziale': return <Badge className="bg-blue-500 text-[8px] h-4 uppercase font-black">Parziale</Badge>;
      case 'pagamento_rateale': return <Badge className="bg-purple-600 text-[8px] h-4 uppercase font-black">Rateale</Badge>;
      case 'da_incassare': return <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50 text-[8px] h-4 uppercase font-black">Da Incassare</Badge>;
      case 'insoluto': return <Badge variant="destructive" className="text-[8px] h-4 uppercase font-black">Insoluto</Badge>;
      default: return <Badge variant="secondary" className="text-[8px] h-4 uppercase font-black">Non Saldato</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed': return <Badge className="bg-green-600 uppercase text-[8px] font-black px-2 h-4">Eseguito</Badge>;
      case 'in_progress': return <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50 uppercase text-[8px] font-black px-2 h-4">In Corso</Badge>;
      case 'suspended': return <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50 uppercase text-[8px] font-black px-2 h-4">Sospeso</Badge>;
      case 'not_renewed': return <Badge variant="outline" className="text-red-600 border-red-200 bg-red-50 uppercase text-[8px] font-black px-2 h-4">Non Rinnovato</Badge>;
      default: return <Badge variant="outline" className="text-slate-500 border-sidebar-border bg-slate-50 uppercase text-[8px] font-black px-2 h-4">In Attesa</Badge>;
    }
  };

  const accessibleClientsForWizard = useMemo(() => {
    if (!currentUserProfile || isClientsLoading) return [];
    
    if (isAdminOrOffice) return allClients.filter(c => !c.isArchived);

    const myIds = myIdentityAliases;
    const managedConsultantIds = currentUserProfile.managedConsultantIds || [];
    const teamEmails = allUsers.filter(u => managedConsultantIds.includes(u.id)).map(u => u.email.toLowerCase());
    const teamAliases = allUsers.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedConsultantIds.includes(u.id)).map(u => u.id);
    const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));

    return allClients.filter(c => 
      !c.isArchived && 
      (c.assignedUserIds || []).some(uid => fullTeamIds.includes(uid))
    );
  }, [allClients, currentUserProfile, isAdminOrOffice, myIdentityAliases, allUsers, isClientsLoading]);

  const selectedOperationalContract = useMemo(() => allJobs.find(j => j.id === viewingOperationalId), [allJobs, viewingOperationalId]);
  const selectedPaymentContract = useMemo(() => allJobs.find(j => j.id === viewingPaymentsId), [allJobs, viewingPaymentsId]);
  const selectedViewContract = useMemo(() => allJobs.find(j => j.id === viewingContractId), [allJobs, viewingContractId]);
  const selectedViewClient = useMemo(() => allClients.find(c => c.id === selectedViewContract?.clientId), [allClients, selectedViewContract]);

  // Sincronizzazione note dettaglio
  useEffect(() => {
    if (selectedViewContract) {
      setDetailOfficeNotes(selectedViewContract.officeNotes || "");
    }
  }, [selectedViewContract]);

  const calculateTotalLordoForContract = (contract: Contract) => {
    const items = contract.items || [];
    const adjType = contract.adjustmentType || 'none';
    const adjPerc = contract.adjustmentPercentage || 0;
    const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);

    let totalVat = 0;
    items.forEach(item => {
      const billableCount = (item.trainees && item.trainees.length > 0) 
        ? item.trainees.filter(t => !t.isFree).length 
        : item.qty;
      const itemAdjustedTaxable = (item.price * billableCount) * adjFactor;
      totalVat += itemAdjustedTaxable * ((item.taxRate ?? 22) / 100);
    });

    return (contract.value || 0) + totalVat;
  };

  const paymentStats = useMemo(() => {
    if (!selectedPaymentContract) return { total: 0, paid: 0, residual: 0 };
    const total = calculateTotalLordoForContract(selectedPaymentContract);
    const initial = selectedPaymentContract.initialPayment || 0;
    const directPayments = (selectedPaymentContract.payments || []).reduce((acc, p) => acc + p.amount, 0);
    const installmentsPaid = (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((acc, i) => iAcc + i.amount, 0);
    const paid = initial + directPayments + installmentsPaid;
    const residual = Math.max(0, total - paid);
    return { total, paid, residual };
  }, [selectedPaymentContract]);

  const financialSummary = useMemo(() => {
    const items = newContractData.items || [];
    const adjType = newContractData.adjustmentType || 'none';
    const adjPerc = newContractData.adjustmentPercentage || 0;
    const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);

    let totalTaxable = 0;
    let totalVat = 0;

    items.forEach(item => {
      const billableCount = (item.trainees && item.trainees.length > 0) 
        ? item.trainees!.filter(t => !t.isFree).length 
        : item.qty;
      
      const itemBase = item.price * billableCount;
      const itemAdjustedTaxable = itemBase * adjFactor;
      const itemVat = itemAdjustedTaxable * ((item.taxRate ?? 22) / 100);

      totalTaxable += itemAdjustedTaxable;
      totalVat += itemVat;
    });

    return {
      taxable: totalTaxable,
      vat: totalVat,
      grandTotal: totalTaxable + totalVat
    };
  }, [newContractData.items, newContractData.adjustmentType, newContractData.adjustmentPercentage]);

  const adjustedTotal = financialSummary.taxable;
  const grandTotal = financialSummary.grandTotal;
  const totalVat = financialSummary.vat;

  const filteredJobs = useMemo(() => {
    if (!isMounted || !currentUserProfile || isJobsLoading || isClientsLoading || isUsersLoading) return [];
    let baseJobs = allJobs;
    
    if (!isAdminOrOffice) {
      const myIds = myIdentityAliases;
      const managedIds = currentUserProfile.managedConsultantIds || [];
      const teamEmails = allUsers.filter(u => managedIds.includes(u.id)).map(u => u.email.toLowerCase());
      const teamAliases = allUsers.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedIds.includes(u.id)).map(u => u.id);
      const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));

      baseJobs = allJobs.filter(j => {
        const client = allClients.find(c => c.id === j.clientId);
        const isCreator = fullTeamIds.includes(j.createdBy || "");
        const isClientOwner = (client?.assignedUserIds || []).some(uid => fullTeamIds.includes(uid));
        return isCreator || isClientOwner;
      });
    }

    baseJobs = baseJobs.filter(j => j.status !== 'scheduled');
    
    if (activeListTab === 'active') baseJobs = baseJobs.filter(j => j.status === 'active');
    else if (activeListTab === 'drafts') baseJobs = baseJobs.filter(j => j.status === 'draft');
    else baseJobs = baseJobs.filter(j => j.status === 'archived');

    return baseJobs.filter(j => {
      const client = allClients.find(c => c.id === j.clientId);
      const matchesProtocol = !protocolFilter || j.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const matchesClient = !clientFilter || client?.name.toLowerCase().includes(clientFilter.toLowerCase());
      const matchesCreator = creatorFilter === "all" || j.createdBy === creatorFilter;
      const matchesPayment = paymentStatusFilter === "all" || j.paymentStatus === paymentStatusFilter;
      
      let matchesProcessing = true;
      if (processingStatusFilter !== 'all') {
        const isSuspended = j.items?.some(it => it.status === 'suspended');
        const isCompleted = j.items?.every(it => it.status === 'completed');
        if (processingStatusFilter === 'suspended') matchesProcessing = isSuspended;
        else if (processingStatusFilter === 'completed') matchesProcessing = isCompleted && !isSuspended;
        else if (processingStatusFilter === 'in_progress') matchesProcessing = !isCompleted && !isSuspended;
        else if (processingStatusFilter === 'not_assigned') matchesProcessing = (!j.globalAssignedToIds || j.globalAssignedToIds.length === 0);
      }

      let matchesDate = true;
      if (dateFrom || dateTo) {
        try {
          const jDate = parseISO(j.startDate);
          matchesDate = isWithinInterval(jDate, { 
            start: dateFrom ? startOfDay(parseISO(dateFrom)) : startOfDay(new Date(0)), 
            end: dateTo ? endOfDay(parseISO(dateTo)) : endOfDay(new Date(8640000000000000)) 
          });
        } catch (e) {
          matchesDate = true;
        }
      }
      return matchesProtocol && matchesClient && matchesCreator && matchesPayment && matchesDate && matchesProcessing;
    }).sort((a, b) => b.id.localeCompare(a.id));
  }, [allJobs, allClients, isMounted, protocolFilter, clientFilter, creatorFilter, paymentStatusFilter, processingStatusFilter, dateFrom, dateTo, activeListTab, currentUserProfile, myIdentityAliases, allUsers, isAdminOrOffice, isJobsLoading, isClientsLoading, isUsersLoading]);

  const paginatedJobs = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredJobs.slice(startIndex, startIndex + pageSize);
  }, [filteredJobs, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredJobs.length / pageSize);

  useEffect(() => {
    setCurrentPage(1);
  }, [protocolFilter, clientFilter, creatorFilter, paymentStatusFilter, processingStatusFilter, dateFrom, dateTo, activeListTab, pageSize]);

  const wizardInstallments = useMemo(() => {
    if (!newContractData.installmentsCount || newContractData.installmentsCount <= 1) return [];
    const residual = grandTotal - (newContractData.initialPayment || 0);
    const amountPerInst = parseFloat((residual / newContractData.installmentsCount).toFixed(2));
    const list: Installment[] = [];
    let currentStartDate = parseISO(newContractData.firstInstallmentDate || newContractData.startDate || format(new Date(), 'yyyy-MM-dd'));
    for (let i = 0; i < newContractData.installmentsCount; i++) {
      list.push({ 
        date: format(currentStartDate, 'dd-MM-yyyy'), 
        amount: i === newContractData.installmentsCount - 1 ? parseFloat((residual - (amountPerInst * (newContractData.installmentsCount - 1))).toFixed(2)) : amountPerInst, 
        paid: false 
      });
      currentStartDate = addMonths(currentStartDate, 1);
    }
    return list;
  }, [newContractData.installmentsCount, newContractData.initialPayment, grandTotal, newContractData.startDate, newContractData.firstInstallmentDate]);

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
          toast({ title: "Dati Estratti con AI", description: "Verifica e aggiungi il corsista." });
        }
      } catch (err) {
        toast({ title: "Errore Scansione", variant: "destructive" });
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
          isFree: false,
          trainingType: 'nuova'
        };
      }).filter(t => t.name);

      if (importedTrainees.length > 0) {
        const nextItems = [...(newContractData.items || [])];
        const nextTrainees = [...(nextItems[itemIdx].trainees || []), ...importedTrainees];
        nextItems[itemIdx].trainees = nextTrainees;
        nextItems[itemIdx].qty = nextTrainees.length;
        setNewContractData({ ...newContractData, items: nextItems });
        toast({ title: "Importazione Completata", description: `Caricati ${importedTrainees.length} corsisti.` });
      }
    };
    reader.readAsBinaryString(file);
    if (traineeExcelInputRef.current) traineeExcelInputRef.current.value = "";
  };

  const handleAddOrUpdateTrainee = (itemIdx: number) => {
    if (!traineeForm.name) return;
    const nextItems = [...(newContractData.items || [])];
    const currentItem = nextItems[itemIdx];
    let nextTrainees = currentItem.trainees || [];

    if (editingTraineeId && editingTraineeId.itemIdx === itemIdx) {
      nextTrainees = nextTrainees.map(t => t.id === editingTraineeId.traineeId ? { ...traineeForm, id: t.id } : t);
      setEditingTraineeId(null);
    } else {
      nextTrainees = [...nextTrainees, { ...traineeForm, id: `T-${Date.now()}` }];
    }

    nextItems[itemIdx].trainees = nextTrainees;
    nextItems[itemIdx].qty = nextTrainees.length;
    setNewContractData({ ...newContractData, items: nextItems });
    setTraineeForm({ name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "", isFree: false, trainingType: 'nuova' });
  };

  const handleDuplicateItem = (idx: number) => {
    const next = [...(newContractData.items || [])];
    const itemToDuplicate = JSON.parse(JSON.stringify(next[idx]));
    next.splice(idx + 1, 0, itemToDuplicate);
    setNewContractData({ ...newContractData, items: next });
    toast({ title: "Riga Duplicata" });
  };

  // Trainee Selection Modal Logic
  const availableSelectionTrainees = useMemo(() => {
    const list: Array<{ id: string, source: string, trainee: TraineeInfo }> = [];
    
    // 1. Client Org Chart
    const client = allClients.find(c => c.id === newContractData.clientId);
    if (client?.orgChart) {
      client.orgChart.forEach((m, idx) => {
        list.push({
          id: `ORG-${idx}-${m.name}`,
          source: 'Organigramma Cliente',
          trainee: {
            name: m.name,
            jobRole: m.role,
            email: m.email || "",
            phone: m.phone || "",
            birthPlace: "",
            birthDate: "",
            isFree: false,
            trainingType: 'nuova'
          }
        });
      });
    }

    // 2. Other rows in the contract
    (newContractData.items || []).forEach((item, idx) => {
      if (idx === targetSelectionItemIdx) return;
      if (item.trainees) {
        item.trainees.forEach((t, tIdx) => {
          list.push({
            id: `ROW-${idx}-${tIdx}-${t.name}`,
            source: `Riga ${idx + 1}: ${item.name}`,
            trainee: { ...t, id: undefined } // clear original ID to avoid conflicts
          });
        });
      }
    });

    return list;
  }, [newContractData.clientId, newContractData.items, targetSelectionItemIdx, allClients]);

  const handleConfirmTraineeSelection = () => {
    if (targetSelectionItemIdx === null || selectedTraineesForImport.length === 0) return;

    const nextItems = [...(newContractData.items || [])];
    const currentTrainees = nextItems[targetSelectionItemIdx].trainees || [];
    const currentNames = new Set(currentTrainees.map(t => t.name.toLowerCase().trim()));

    const traineesToAdd = selectedTraineesForImport
      .filter(entry => !currentNames.has(entry.trainee.name.toLowerCase().trim()))
      .map(entry => ({
        ...entry.trainee,
        id: `T-IMPORT-${Date.now()}-${Math.random()}`
      }));

    if (traineesToAdd.length > 0) {
      nextItems[targetSelectionItemIdx].trainees = [...currentTrainees, ...traineesToAdd];
      nextItems[targetSelectionItemIdx].qty = nextItems[targetSelectionItemIdx].trainees.length;
      setNewContractData({ ...newContractData, items: nextItems });
      toast({ title: "Corsisti Importati", description: `Aggiunti ${traineesToAdd.length} nominativi.` });
    }

    setIsTraineeSelectionModalOpen(false);
    setTargetSelectionItemIdx(null);
    setSelectedTraineesForImport([]);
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
            completedAt: isDone ? format(new Date(), 'dd-MM-yyyy HH:mm') : null,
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
          completedAt: isDone ? format(new Date(), 'dd-MM-yyyy HH:mm') : null,
          completedBy: isDone ? currentUserProfile.name : null
        };
        item.operationalChecklist = subList;

        if (item.status !== 'suspended') {
          const completedCount = subList.filter((c: any) => c.completed).length;
          const totalCount = subList.length;
          if (completedCount === totalCount && totalCount > 0) item.status = 'completed';
          else if (completedCount > 0) item.status = 'in_progress';
          else item.status = 'pending';
        }
      }
    }

    const allChecklistItems = [...updatedGlobalChecklist, ...updatedItems.flatMap((i: any) => i.operationalChecklist || [])];
    let newGlobalStatus: 'pending' | 'in_progress' | 'completed' = job.globalStatus || 'pending';
    
    if (allChecklistItems.length > 0) {
      const completedCount = allChecklistItems.filter((c: any) => c.completed).length;
      if (completedCount === allChecklistItems.length) newGlobalStatus = 'completed';
      else if (completedCount > 0) newGlobalStatus = 'in_progress';
      else newGlobalStatus = 'pending';
    }

    updateJob(contractId, { items: updatedItems, globalChecklist: updatedGlobalChecklist, globalStatus: newGlobalStatus });
  };

  const handleAddCustomCheck = (contractId: string, itemIdx: number | 'global') => {
    const key = `${contractId}-${itemIdx}`;
    const label = newCheckLabels[key];
    if (!label?.trim()) return;

    const job = allJobs.find(j => j.id === contractId);
    if (!job) return;

    const newCheck: OperationalChecklistItem = { id: `CHK-${Date.now()}`, label: label.trim(), completed: false };

    if (itemIdx === 'global') {
      const nextGlobal = [...(job.globalChecklist || []), newCheck];
      updateJob(contractId, { globalChecklist: nextGlobal });
    } else {
      const nextItems = JSON.parse(JSON.stringify(job.items));
      nextItems[itemIdx].operationalChecklist = [...(nextItems[itemIdx].operationalChecklist || []), newCheck];
      updateJob(contractId, { items: nextItems });
    }

    setNewCheckLabels({ ...newCheckLabels, [key]: "" });
  };

  const handleRemoveCheckItem = (contractId: string, itemIdx: number | 'global', checkId: string) => {
    const job = allJobs.find(j => j.id === contractId);
    if (!job) return;

    if (itemIdx === 'global') {
      const nextGlobal = (job.globalChecklist || []).filter(c => c.id !== checkId);
      updateJob(contractId, { globalChecklist: nextGlobal });
    } else {
      const nextItems = JSON.parse(JSON.stringify(job.items));
      nextItems[itemIdx].operationalChecklist = (nextItems[itemIdx].operationalChecklist || []).filter((c: any) => c.id !== checkId);
      updateJob(contractId, { items: nextItems });
    }
  };

  const moveCheckItem = (contractId: string, itemIdx: number | 'global', checkIdx: number, direction: 'up' | 'down') => {
    const job = allJobs.find(j => j.id === contractId);
    if (!job) return;

    if (itemIdx === 'global') {
      const list = [...(job.globalChecklist || [])];
      if (direction === 'up' && checkIdx > 0) [list[checkIdx], list[checkIdx-1]] = [list[checkIdx-1], list[checkIdx]];
      else if (direction === 'down' && checkIdx < list.length - 1) [list[checkIdx], list[checkIdx+1]] = [list[checkIdx+1], list[checkIdx]];
      updateJob(contractId, { globalChecklist: list });
    } else {
      const nextItems = JSON.parse(JSON.stringify(job.items));
      const list = nextItems[itemIdx].operationalChecklist || [];
      if (direction === 'up' && checkIdx > 0) [list[checkIdx], list[checkIdx-1]] = [list[checkIdx-1], list[checkIdx]];
      else if (direction === 'down' && checkIdx < list.length - 1) [list[checkIdx], list[checkIdx+1]] = [list[checkIdx+1], list[checkIdx]];
      updateJob(contractId, { items: nextItems });
    }
  };

  const toggleAssignment = (contractId: string, userId: string) => {
    const job = allJobs.find(j => j.id === contractId);
    if (!job) return;
    const current = job.globalAssignedToIds || [];
    const next = current.includes(userId) 
      ? current.filter(id => id !== userId) 
      : [...current, userId];
    updateJob(job.id, { globalAssignedToIds: next });
  };

  const handleSaveContract = async (status: 'active' | 'draft') => {
    if (!currentUserProfile) return;

    let targetClientId = newContractData.clientId;

    if (clientCreationMode === 'manual' && !editingJobId) {
      const newId = `CLI-${Date.now()}`;
      const clientPayload: Client = {
        ...newClientData,
        id: newId,
        assignedUserIds: [currentUserProfile.id],
        createdAt: new Date().toISOString(),
        contractIds: [],
        documents: [],
        orgChart: [],
        isArchived: false,
        isLegalSameAsOperating: true,
        legalRepresentative: ""
      } as Client;
      await addClient(JSON.parse(JSON.stringify(clientPayload)));
      targetClientId = newId;
    }

    let finalSignature: any = null;
    if (status === 'active') {
      if (signatureMethod === 'grafica' && hasSignature) finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL('image/png') };
      else if ((signatureMethod === 'otp' || signatureMethod === 'email_otp') && enteredOtp === randomOtp) finalSignature = { method: signatureMethod, otpDetails: { code: randomOtp, timestamp: new Date().toISOString() } };
    }
    
    const uniqueId = editingJobId || `PRT-${format(new Date(), 'yyyyMMdd-HHmmss')}`;

    const finalContract: Contract = { 
      ...newContractData, 
      id: uniqueId, 
      clientId: targetClientId!,
      status, 
      value: adjustedTotal, 
      createdBy: newContractData.createdBy || currentUserProfile.id, 
      paymentStatus: status === 'draft' ? 'non_saldato' : ((newContractData.initialPayment || 0) >= grandTotal - 0.01 ? 'saldato' : (wizardInstallments.length > 0 ? 'pagamento_rateale' : 'da_incassare')), 
      installments: wizardInstallments, 
      signature: finalSignature || newContractData.signature || null, 
      globalStatus: newContractData.globalStatus || 'pending', 
      globalChecklist: newContractData.globalChecklist || DEFAULT_GLOBAL_CHECKLIST, 
      globalAssignedToIds: newContractData.globalAssignedToIds || [] 
    } as Contract;
    
    const cleanData = JSON.parse(JSON.stringify(finalContract));

    if (editingJobId) {
      updateJob(editingJobId, cleanData);
    } else {
      addJob(cleanData);
      
      if (status === 'active') {
        const client = allClients.find(c => c.id === targetClientId) || newClientData;
        addNotification({
          title: "Nuova Pratica Acquisita",
          message: `È stato acquisito un nuovo contratto (${uniqueId}) per il cliente ${client?.name}. Verificare la pianificazione e l'assegnazione ufficio.`,
          type: 'system',
          metadata: {
            contractId: uniqueId,
            clientId: targetClientId,
            clientName: client?.name,
            authorId: currentUserProfile.id,
            authorName: currentUserProfile.name
          }
        });
      }
    }
    
    setIsNewJobOpen(false); 
    resetWizard(); 
    toast({ title: status === 'active' ? "Contratto Salvato" : "Bozza Salvata" });
  };

  const handleImportChecklistTemplate = (template: ChecklistTemplate) => {
    const targetId = viewingOperationalId || targetTemplateContractId;
    if (!targetId) return;
    
    const job = allJobs.find(j => j.id === targetId);
    if (!job) return;

    const newItems = template.items.map(label => ({ 
      id: `CHK-TPL-${Math.random()}-${Date.now()}`, 
      label, 
      completed: false 
    } as OperationalChecklistItem));

    if (targetTemplateItemIdx === 'global') {
      const nextGlobal = [...(job.globalChecklist || []), ...newItems];
      updateJob(targetId, { globalChecklist: nextGlobal });
    } else if (typeof targetTemplateItemIdx === 'number') {
      const nextItems = JSON.parse(JSON.stringify(job.items));
      nextItems[targetTemplateItemIdx].operationalChecklist = [...(nextItems[targetTemplateItemIdx].operationalChecklist || []), ...newItems];
      updateJob(targetId, { items: nextItems });
    }

    setIsTemplateModalOpen(false);
    setTargetTemplateItemIdx(null);
    setTargetTemplateContractId(null);
    toast({ title: "Template Importato", description: `Aggiunte ${newItems.length} voci alla checklist.` });
  };

  const handleImportFromQuote = (quote: Quote) => {
    if (quote.clientId) {
      setClientCreationMode('existing');
      setNewContractData({
        ...newContractData,
        clientId: quote.clientId,
        items: quote.items,
        adjustmentType: quote.adjustmentType,
        adjustmentPercentage: quote.adjustmentPercentage
      });
    } else {
      setClientCreationMode('manual');
      setNewClientData({
        name: quote.clientName,
        vatNumber: quote.vatNumber || "",
        email: quote.email || "",
        phone: quote.phone || "",
        address: quote.address || "",
        city: quote.city || "",
        province: quote.province || "",
        assignedUserIds: [currentUserProfile?.id || ""]
      });
      setNewContractData({
        ...newContractData,
        items: quote.items,
        adjustmentType: quote.adjustmentType,
        adjustmentPercentage: quote.adjustmentPercentage
      });
    }
    toast({ title: "Dati Importati", description: `Caricato preventivo ${quote.id}` });
    setStep(2);
  };

  const resetWizard = () => {
    setStep(1); setEditingJobId(null); setClientSearch(""); setQuoteSearch(""); setClientCreationMode("existing");
    setNewClientData({ name: "", vatNumber: "", email: "", city: "", address: "", province: "", assignedUserIds: [] });
    setNewContractData({ clientId: "", title: "", type: "consulenza", startDate: format(new Date(), 'yyyy-MM-dd'), firstInstallmentDate: format(new Date(), 'yyyy-MM-dd'), items: [], clauses: [], value: 0, initialPayment: 0, paymentMethod: "bonifico", installmentsCount: 1, globalAssignedToIds: [], attachments: [], officeNotes: "", adjustmentType: 'none', adjustmentPercentage: 0, technicalDeadline: format(addWorkingDays(new Date(), 15), 'yyyy-MM-dd') });
    setSignatureMethod('grafica'); setHasSignature(false); setOtpSent(false); setEnteredOtp("");
    setTraineeForm({ name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "", isFree: false, trainingType: 'nuova' });
    setEditingTraineeId(null);
    setSelectedWizardCategory("all");
    setSelectedWizardSubcategory("all");
  };

  const handleNextStep = () => {
    if (wizardStep === 1) {
      if (clientCreationMode === 'existing' && !newContractData.clientId) {
        toast({ title: "Attenzione", description: "Seleziona un cliente dal database.", variant: "destructive" });
        return;
      }
      if (clientCreationMode === 'manual' && (!newClientData.name || !newClientData.vatNumber || !newClientData.email)) {
        toast({ title: "Attenzione", description: "Compila i dati obbligatori del nuovo cliente.", variant: "destructive" });
        return;
      }
    }
    if (wizardStep === 2 && (!newContractData.items || newContractData.items.length === 0)) {
      toast({ title: "Attenzione", description: "Seleziona almeno un servizio.", variant: "destructive" });
      return;
    }
    setStep(prev => prev + 1);
  };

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
          <title>Stampa Contratto - ${selectedViewContract?.id}</title>
          ${styles}
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&family=PT+Sans:wght@400;700&display=swap');
            body { background: white !important; padding: 0 !important; margin: 0 !important; font-family: 'PT Sans', serif; }
            #contract-graphical-view { 
              box-shadow: none !important; 
              border: none !important; 
              margin: 0 auto !important; 
              width: 210mm !important; 
              padding: 10mm !important; 
              box-sizing: border-box !important; 
              min-height: 297mm !important;
            }
            @page { size: A4; margin: 10mm; }
            @media print {
              .no-print { display: none !important; }
              body { -webkit-print-color-adjust: exact; background: white !important; }
              tr { page-break-inside: avoid !important; }
              thead { display: table-header-group; }
              tfoot { display: table-footer-group; }
              .page-break-before { page-break-before: always; }
              .card-no-break { page-break-inside: avoid !important; }
              #contract-graphical-view { 
                box-shadow: none !important; 
                border: none !important; 
                margin: 0 !important; 
                width: 100% !important;
                padding: 0 !important;
              }
            }
          </style>
        </head>
        <body>
          ${content.outerHTML}
          <script>
            window.onload = () => {
              setTimeout(() => {
                window.print();
                window.close();
              }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleUploadAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setIsUploadingAttachment(true);
    try {
      const path = `attachments/${Date.now()}_${file.name}`;
      const url = await uploadFileToStorage(storage, file, path);
      
      const newAttachments = [...(newContractData.attachments || []), { 
        name: file.name, 
        size: (file.size / 1024).toFixed(1) + " KB", 
        url 
      }];
      
      setNewContractData({ ...newContractData, attachments: newAttachments });
      toast({ title: "File caricato correttamente" });
    } catch (err) {
      toast({ title: "Errore caricamento", variant: "destructive" });
    } finally {
      setIsUploadingAttachment(false);
      if (attachmentInputRef.current) attachmentInputRef.current.value = "";
    }
  };

  const handleSaveDetailNotes = () => {
    if (!selectedViewContract) return;
    setIsSavingNotes(true);
    updateJob(selectedViewContract.id, { officeNotes: detailOfficeNotes });
    setTimeout(() => {
      setIsSavingNotes(false);
      toast({ title: "Note aggiornate", description: "Le comunicazioni ufficio sono state salvate." });
    }, 500);
  };

  const handleUploadDetailAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedViewContract) return;
    
    setIsUploadingAttachment(true);
    try {
      const path = `attachments/${selectedViewContract.id}/${Date.now()}_${file.name}`;
      const url = await uploadFileToStorage(storage, file, path);
      
      const newAttachments = [...(selectedViewContract.attachments || []), { 
        name: file.name, 
        size: (file.size / 1024).toFixed(1) + " KB", 
        url 
      }];
      
      updateJob(selectedViewContract.id, { attachments: newAttachments });
      toast({ title: "Allegato caricato", description: "Il file è stato aggiunto alla pratica." });
    } catch (err) {
      toast({ title: "Errore caricamento", variant: "destructive" });
    } finally {
      setIsUploadingAttachment(false);
      if (detailAttachmentInputRef.current) detailAttachmentInputRef.current.value = "";
    }
  };

  const handleRemoveDetailAttachment = async (index: number) => {
    if (!selectedViewContract || !selectedViewContract.attachments) return;
    
    const attachment = selectedViewContract.attachments[index];
    const nextAttachments = selectedViewContract.attachments.filter((_, i) => i !== index);
    
    try {
      if (attachment.url && attachment.url.includes('firebasestorage')) {
        await deleteFileFromStorage(storage, attachment.url);
      }
      updateJob(selectedViewContract.id, { attachments: nextAttachments });
      toast({ title: "Allegato rimosso" });
    } catch (err) {
      toast({ title: "Errore rimozione", variant: "destructive" });
    }
  };

  const handleAddPaymentEntry = () => {
    if (!selectedPaymentContract || !newPaymentAmount) return;
    const amount = parseFloat(newPaymentAmount);
    if (isNaN(amount) || amount <= 0) return;

    const newEntry: PaymentEntry = {
      id: `PAY-${Date.now()}`,
      date: newPaymentDate,
      amount: amount,
      method: newPaymentMethod,
      note: newPaymentNote
    };

    const nextPayments = [...(selectedPaymentContract.payments || []), newEntry];
    const totalPaid = (selectedPaymentContract.initialPayment || 0) + 
                      nextPayments.reduce((acc, p) => acc + p.amount, 0) + 
                      (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((acc, i) => iAcc + i.amount, 0);
    
    const currentGrandTotal = calculateTotalLordoForContract(selectedPaymentContract);
    const newStatus = totalPaid >= currentGrandTotal - 0.01 ? 'saldato' : 'parziale';

    updateJob(selectedPaymentContract.id, { 
      payments: nextPayments,
      paymentStatus: newStatus as PaymentStatus
    });

    setNewPaymentAmount("");
    setNewPaymentNote("");
    toast({ title: "Pagamento Registrato" });
  };

  const handleToggleInstallmentPaid = (instIdx: number) => {
    if (!selectedPaymentContract) return;
    const nextInst = [...(selectedPaymentContract.installments || [])];
    const current = nextInst[instIdx];
    const isDone = !current.paid;
    
    nextInst[instIdx] = { 
      ...current, 
      paid: isDone, 
      paidDate: isDone ? format(new Date(), 'dd-MM-yyyy') : undefined 
    };

    const totalPaid = (selectedPaymentContract.initialPayment || 0) + 
                      (selectedPaymentContract.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                      nextInst.filter(i => i.paid).reduce((iAcc, i) => iAcc + i.amount, 0);
    
    const currentGrandTotal = calculateTotalLordoForContract(selectedPaymentContract);
    const newStatus = totalPaid >= currentGrandTotal - 0.01 ? 'saldato' : 'parziale';

    updateJob(selectedPaymentContract.id, { 
      installments: nextInst,
      paymentStatus: newStatus as PaymentStatus
    });
    toast({ title: isDone ? "Rata Saldata" : "Stato Rata Ripristinato" });
  };

  const handleRemovePaymentEntry = (payId: string) => {
    if (!selectedPaymentContract) return;
    const nextPayments = (selectedPaymentContract.payments || []).filter(p => p.id !== payId);
    
    const totalPaid = (selectedPaymentContract.initialPayment || 0) + 
                      nextPayments.reduce((acc, p) => acc + p.amount, 0) + 
                      (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((acc, i) => iAcc + i.amount, 0);
    
    const currentGrandTotal = calculateTotalLordoForContract(selectedPaymentContract);
    const newStatus = totalPaid >= currentGrandTotal - 0.01 ? 'saldato' : totalPaid > 0 ? 'parziale' : 'da_incassare';

    updateJob(selectedPaymentContract.id, { 
      payments: nextPayments,
      paymentStatus: newStatus as PaymentStatus
    });
    toast({ title: "Movimento rimosso" });
  };

  const handleRemoveInstallment = (idx: number) => {
    if (!selectedPaymentContract) return;
    const nextInst = [...(selectedPaymentContract.installments || [])];
    nextInst.splice(idx, 1);
    updateJob(selectedPaymentContract.id, { installments: nextInst });
    toast({ title: "Rata rimosso dal piano" });
  };

  const handleAddInstallment = () => {
    if (!selectedPaymentContract) return;
    const nextInst = [...(selectedPaymentContract.installments || []), { date: format(new Date(), 'dd-MM-yyyy'), amount: 0, paid: false }];
    updateJob(selectedPaymentContract.id, { installments: nextInst });
    toast({ title: "Nuova rata aggiunta" });
  };

  const handleUpdateInstallment = (idx: number, updates: Partial<Installment>) => {
    if (!selectedPaymentContract) return;
    const nextInst = [...(selectedPaymentContract.installments || [])];
    nextInst[idx] = { ...nextInst[idx], ...updates };
    updateJob(selectedPaymentContract.id, { installments: nextInst });
  };

  const handleUpdateIntegration = (integrationId: string) => {
    if (!selectedViewContract || !editIntegrationMessage.trim()) return;
    const nextIntegrations = (selectedViewContract.integrations || []).map(int => 
      int.id === integrationId ? { ...int, message: editIntegrationMessage.trim() } : int
    );
    updateJob(selectedViewContract.id, { integrations: nextIntegrations });
    setEditingIntegrationId(null);
    setEditIntegrationMessage("");
    toast({ title: "Integrazione Aggiornata" });
  };

  const handleDeleteIntegration = (integrationId: string) => {
    if (!selectedViewContract) return;
    const nextIntegrations = (selectedViewContract.integrations || []).filter(int => int.id !== integrationId);
    updateJob(selectedViewContract.id, { integrations: nextIntegrations });
    toast({ title: "Integrazione Rimossa" });
  };

  const handleDeleteIntegrationAttachment = async (integrationId: string, fileUrl: string) => {
    if (!selectedViewContract) return;
    
    const nextIntegrations = (selectedViewContract.integrations || []).map(int => {
      if (int.id === integrationId) {
        return {
          ...int,
          attachments: (int.attachments || []).filter(a => a.url !== fileUrl)
        };
      }
      return int;
    });

    try {
      if (fileUrl.includes('firebasestorage')) {
        await deleteFileFromStorage(storage, fileUrl);
      }
      updateJob(selectedViewContract.id, { integrations: nextIntegrations });
      toast({ title: "Allegato integrazione rimosso" });
    } catch (err) {
      toast({ title: "Errore rimozione", variant: "destructive" });
    }
  };

  const handleConfirmSuspension = () => {
    if (targetSuspensionContractId === null || targetSuspensionItemIdx === null || !suspensionData.trim() || !currentUserProfile) return;
    const job = allJobs.find(j => j.id === targetSuspensionContractId);
    if (!job || !job.items) return;
    
    const nextItems = JSON.parse(JSON.stringify(job.items));
    nextItems[targetSuspensionItemIdx] = { 
      ...nextItems[targetSuspensionItemIdx], 
      status: 'suspended', 
      suspensionInfo: { 
        reason: suspensionData.trim(), 
        date: format(new Date(), 'dd-MM-yyyy HH:mm'), 
        authorId: currentUserProfile.id 
      } 
    };
    
    updateJob(targetSuspensionContractId, { items: nextItems });
    
    const client = allClients.find(c => c.id === job.clientId);
    addNotification({ 
      title: "Sospensione Lavorazione", 
      message: `SEGNALAZIONE SOSPENSIONE:\nProtocollo: ${job.id}\nCliente: ${client?.name || 'N/D'}\nMotivazione: ${suspensionData.trim()}`, 
      type: 'suspension', 
      metadata: { 
        contractId: job.id, 
        clientId: job.clientId, 
        clientName: client?.name, 
        reason: suspensionData.trim(), 
        authorId: currentUserProfile.id, 
        authorName: currentUserProfile.name, 
        consultantId: job.createdBy 
      } 
    });
    
    setIsSuspensionModalOpen(false); 
    setTargetSuspensionContractId(null); 
    setTargetSuspensionItemIdx(null); 
    setSuspensionReason("");
    toast({ title: "Sospensione Segnalata" });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newList = [...resolutionFiles];
    for (let i = 0; i < files.length; i++) {
      newList.push({
        name: files[i].name,
        size: (files[i].size / 1024).toFixed(1) + " KB",
        file: files[i]
      });
    }
    setResolutionFiles(newList);
  };

  const handleResolveSuspension = async () => {
    if (!resolutionContractId || !resolutionMessage.trim() || !currentUserProfile) return;
    
    setIsResolving(true);
    try {
      const job = allJobs.find(j => j.id === resolutionContractId);
      if (!job) throw new Error("Contratto non trovato");

      // 1. Carica i file
      const uploadedFiles = [];
      for (const item of resolutionFiles) {
        const path = `resolutions/${resolutionContractId}/${Date.now()}_${item.name}`;
        const url = await uploadFileToStorage(storage, item.file, path);
        uploadedFiles.push({ name: item.name, size: item.size, url });
      }

      // 2. Crea la voce di risoluzione
      const resolution: ResolutionEntry = {
        id: `RES-${Date.now()}`,
        message: resolutionMessage.trim(),
        files: uploadedFiles,
        authorId: currentUserProfile.id,
        authorName: currentUserProfile.name,
        createdAt: format(new Date(), 'dd-MM-yyyy HH:mm')
      };

      // 3. Aggiorna gli item del contratto (da sospeso a in_progress)
      const nextItems = (job.items || []).map(it => {
        if (it.status === 'suspended') return { ...it, status: 'in_progress' as const };
        return it;
      });

      const nextResolutions = [...(job.resolutions || []), resolution];

      updateJob(resolutionContractId, { 
        items: nextItems, 
        resolutions: nextResolutions,
        globalStatus: job.globalStatus === 'pending' ? 'in_progress' : job.globalStatus
      });

      // 4. Invia notifica ad admin e ufficio
      const client = allClients.find(c => c.id === job.clientId);
      addNotification({
        title: "Sospensione Risolta",
        message: `La sospensione sulla pratica ${job.id} (Cliente: ${client?.name}) è stata risolta. I lavori sono stati riportati in corso.\n\nNota: ${resolutionMessage.trim()}`,
        type: 'status_change',
        metadata: {
          contractId: job.id,
          clientId: job.clientId,
          clientName: client?.name,
          authorId: currentUserProfile.id,
          authorName: currentUserProfile.name
        }
      });

      toast({ title: "Sospensione Risolta", description: "La pratica è stata riportata in lavorazione e il team è stato notificato." });
      setIsResolutionModalOpen(false);
      setResolutionMessage("");
      setResolutionFiles([]);
      setResolutionContractId(null);
    } catch (err) {
      toast({ title: "Errore", description: "Impossibile risolvere la sospensione.", variant: "destructive" });
    } finally {
      setIsResolving(false);
    }
  };

  const handleIntegrationFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newList = [...integrationFiles];
    for (let i = 0; i < files.length; i++) {
      newList.push({
        name: files[i].name,
        size: (files[i].size / 1024).toFixed(1) + " KB",
        file: files[i]
      });
    }
    setIntegrationFiles(newList);
  };

  const handleSaveIntegration = async () => {
    if (!selectedViewContract || !integrationMessage.trim() || !currentUserProfile) return;

    setIsSavingIntegration(true);
    try {
      const uploadedFiles = [];
      for (const item of integrationFiles) {
        const path = `integrations/${selectedViewContract.id}/${Date.now()}_${item.name}`;
        const url = await uploadFileToStorage(storage, item.file, path);
        uploadedFiles.push({ name: item.name, size: item.size, url });
      }

      const integration: IntegrationEntry = {
        id: `INT-${Date.now()}`,
        message: integrationMessage.trim(),
        authorId: currentUserProfile.id,
        authorName: currentUserProfile.name,
        createdAt: format(new Date(), 'dd-MM-yyyy HH:mm'),
        attachments: uploadedFiles
      };

      const nextIntegrations = [...(selectedViewContract.integrations || []), integration];
      updateJob(selectedViewContract.id, { integrations: nextIntegrations });

      const client = allClients.find(c => c.id === selectedViewContract.clientId);
      addNotification({
        title: "Integrazione Dati Pratica",
        message: `Il consulente ${currentUserProfile.name} ha aggiunto nuove indicazioni e/o allegati alla pratica ${selectedViewContract.id} (Cliente: ${client?.name}).\n\nMessaggio: ${integrationMessage.trim()}`,
        type: 'status_change',
        metadata: {
          contractId: selectedViewContract.id,
          clientId: selectedViewContract.clientId,
          clientName: client?.name,
          authorId: currentUserProfile.id,
          authorName: currentUserProfile.name
        }
      });

      toast({ title: "Integrazione Inviata", description: "Le nuove indicazioni sono state salvate e l'ufficio è stato notificato." });
      setIsIntegrationModalOpen(false);
      setIntegrationMessage("");
      setIntegrationFiles([]);
    } catch (err) {
      toast({ title: "Errore", description: "Impossibile salvare l'integrazione.", variant: "destructive" });
    } finally {
      setIsSavingIntegration(false);
    }
  };

  const startDrawing = (e: any) => { setIsDrawing(true); draw(e); };
  const stopDrawing = () => { setIsDrawing(false); };
  const draw = (e: any) => {
    if (!isDrawing || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
    const clientY = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#000';
    ctx.lineTo(x, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); setHasSignature(true);
  };

  const currentLogo = companySettings.logoUrl || PlaceHolderImages.find(img => img.id === 'chemichal-logo')?.imageUrl;

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Gestione Contratti</h1><p className="text-muted-foreground font-medium text-sm">Gestione ed archiviazione delle commesse contrattuali.</p></div>
          <div className="flex gap-2">
            <Button variant="outline" className="rounded-xl h-11 px-6 gap-2" onClick={() => { setProtocolFilter(""); setClientFilter(""); setCreatorFilter("all"); setPaymentStatusFilter("all"); setProcessingStatusFilter("all"); setStartDateFrom(""); setDateTo(""); }}><RefreshCw className="h-4 w-4" /> Visualizza Tutto</Button>
            <Button onClick={() => { resetWizard(); setIsNewJobOpen(true); }} className="gap-2 rounded-xl shadow-lg h-11 px-6"><PlusCircle className="h-4 w-4" /> Nuovo Contratto</Button>
          </div>
        </div>

        {isJobsLoading ? <div className="flex items-center justify-center h-64 bg-white rounded-3xl"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : (
          <div className="space-y-6">
            <Card className="p-6 shadow-sm border-none bg-white">
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-x-8 gap-y-6 items-end">
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Protocollo</Label><Input placeholder="PRT-..." value={protocolFilter} onChange={e=>setProtocolFilter(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl" /></div>
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Cliente</Label><Input placeholder="Filtra azienda..." value={clientFilter} onChange={e=>setClientFilter(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl" /></div>
                
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Stato Lavorazione</Label>
                  <Select value={processingStatusFilter} onValueChange={setProcessingStatusFilter}>
                    <SelectTrigger className="h-10 bg-slate-50 border-none shadow-inner rounded-xl"><SelectValue placeholder="Tutti" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tutti gli stati</SelectItem>
                      <SelectItem value="in_progress" className="text-blue-600 font-bold uppercase text-[10px]">In Corso</SelectItem>
                      <SelectItem value="completed" className="text-green-600 font-bold uppercase text-[10px]">Eseguito</SelectItem>
                      <SelectItem value="suspended" className="text-orange-600 font-bold uppercase text-[10px]">Sospeso</SelectItem>
                      <SelectItem value="not_assigned" className="text-slate-600 font-bold uppercase text-[10px]">Da Prendere in Carico</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Stato Incassi</Label><Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}><SelectTrigger className="h-10 bg-slate-50 border-none shadow-inner rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem><SelectItem value="saldato">Saldato</SelectItem><SelectItem value="da_incassare">Da Incassare</SelectItem><SelectItem value="insoluto">Insoluto</SelectItem></SelectContent></Select></div>
                
                {isAdminOrOffice ? (
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Consulente Emittente</Label>
                    <Select value={creatorFilter} onValueChange={setCreatorFilter}>
                      <SelectTrigger className="h-10 bg-slate-50 border-none shadow-inner rounded-xl"><SelectValue placeholder="Tutti" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tutti i consulenti</SelectItem>
                        {allUsers.filter(u => u.role !== 'ufficio').map(u => (
                          <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : <div />}

                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Data Stipula Dal</Label><Input type="date" value={dateFrom} onChange={e=>setStartDateFrom(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl" /></div>
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Al</Label><Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl" /></div>

                <div className="flex justify-end">
                  <Button variant="ghost" size="sm" className="text-[10px] font-black uppercase gap-2 h-9" onClick={() => { 
                    setProtocolFilter(""); setClientFilter(""); setCreatorFilter("all"); setPaymentStatusFilter("all"); setProcessingStatusFilter("all"); setStartDateFrom(""); setDateTo("");
                  }}><X className="h-3 w-3" /> Reset Filtri</Button>
                </div>
              </div>
            </Card>
            
            <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6">
              <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
                <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><ClipboardList className="h-4 w-4" /> Contratti Attivi</TabsTrigger>
                <TabsTrigger value="drafts" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><Save className="h-4 w-4" /> Bozze</TabsTrigger>
                <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><History className="h-4 w-4" /> Archivio</TabsTrigger>
              </TabsList>
              <Card className="shadow-sm border-none bg-white overflow-hidden">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50/50 h-12">
                        <TableHead className="font-bold uppercase text-[10px] pl-6">ID Contratto</TableHead>
                        <TableHead className="uppercase text-[10px]">Cliente</TableHead>
                        <TableHead className="uppercase text-[10px]">Consulente</TableHead>
                        <TableHead className="uppercase text-[10px] w-[180px]">Incassi</TableHead>
                        <TableHead className="uppercase text-[10px] w-[150px]">Avanzamento Globale</TableHead>
                        <TableHead className="text-right pr-6 uppercase text-[10px]">Azioni</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedJobs.map((job) => {
                        const creator = allUsers.find(u => u.id === job.createdBy);
                        const isTakenInCharge = (job.globalAssignedToIds || []).length > 0;
                        const totalChecks = (job.globalChecklist?.length || 0) + (job.items?.flatMap(i => i.operationalChecklist || []).length || 0);
                        const doneChecks = (job.globalChecklist?.filter(c => c.completed).length || 0) + (job.items?.flatMap(i => i.operationalChecklist || []).filter(c => c.completed).length || 0);
                        const progress = totalChecks > 0 ? Math.round((doneChecks / totalChecks) * 100) : 0;
                        const isSuspended = job.items?.some(i => i.status === 'suspended');
                        
                        const canArchive = job.status === 'active' && job.globalStatus === 'completed' && job.paymentStatus === 'saldato';

                        const lordo = calculateTotalLordoForContract(job);
                        const collected = (job.initialPayment || 0) + 
                                          (job.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                                          (job.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);

                        return (
                          <TableRow 
                            key={job.id} 
                            className={cn(
                              "hover:bg-slate-50/50 transition-colors h-16 group",
                              isSuspended && "bg-orange-50/80 hover:bg-orange-100/80 border-orange-200 ring-1 ring-inset ring-orange-200"
                            )}
                          >
                            <TableCell className="pl-6">
                              <div className="flex flex-col">
                                <div className="flex items-center gap-2">
                                  <span className="font-black text-primary uppercase text-sm">{job.id}</span>
                                  {isSuspended && <AlertTriangle className="h-3.5 w-3.5 text-orange-600 animate-bounce" />}
                                </div>
                                {isTakenInCharge && <Badge variant="outline" className="w-fit bg-blue-50 text-blue-700 text-[8px] font-black uppercase px-1.5 h-4 mt-1"><UserCheck className="h-2 w-2 mr-1" /> Presa in carico</Badge>}
                              </div>
                            </TableCell>
                            <TableCell className="font-bold text-xs uppercase">{allClients.find(c=>c.id===job.clientId)?.name}</TableCell>
                            <TableCell><div className="flex flex-col"><span className="text-[10px] font-black uppercase text-slate-600">{creator?.name}</span><span className="text-[9px] font-bold text-muted-foreground uppercase">{creator?.role}</span></div></TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="font-black text-xs text-slate-800">€{lordo.toLocaleString('it-IT')}</span>
                                {getPaymentBadge(job.paymentStatus)}
                                {job.paymentStatus !== 'saldato' && collected > 0 && (
                                  <span className="text-[8px] font-bold text-slate-400 uppercase mt-0.5">Incassato: €{collected.toLocaleString('it-IT')}</span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell><div className="space-y-2"><div className="flex justify-between items-center text-[9px] font-black uppercase text-slate-400"><span>Status</span><span className="text-primary font-bold">{progress}%</span></div><Progress value={progress} className="h-1.5 shadow-inner" /></div></TableCell>
                            <TableCell className="text-right pr-6">
                              <div className="flex justify-end gap-1">
                                {isSuspended && (
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-10 w-10 text-green-600 rounded-xl hover:bg-green-50 animate-pulse" 
                                    onClick={() => { setResolutionContractId(job.id); setIsResolutionModalOpen(true); }}
                                    title="Risolvi Sospensione"
                                  >
                                    <PlayCircle className="h-5 w-5" />
                                  </Button>
                                )}
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(job.id)} title="Visualizza Dettaglio"><Eye className="h-4 w-4" /></Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => setViewingPaymentsId(job.id)} title="Incassi"><Banknote className="h-4 w-4" /></Button>
                                
                                {isAdminOrOffice && (
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => setViewingOperationalId(job.id)} title="Lavorazione"><ListTodo className="h-4 w-4" /></Button>
                                )}

                                {(isAdminOrOffice || (job.status === 'draft' && (currentUserProfile?.role === 'consulente' || currentUserProfile?.role === 'capo area'))) && (
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600" onClick={() => { setEditingJobId(job.id); setNewContractData({...job}); setIsNewJobOpen(true); }} title="Modifica"><Pencil className="h-4 w-4" /></Button>
                                )}
                                
                                {isAdminOrOffice && canArchive && (
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-700 hover:bg-blue-50" onClick={() => updateJob(job.id, { status: 'archived' })} title="Archivia Pratica">
                                    <Archive className="h-4 w-4" />
                                  </Button>
                                )}

                                {(isAdminOrOffice || (job.status === 'draft' && (currentUserProfile?.role === 'consulente' || currentUserProfile?.role === 'capo area'))) && (
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger>
                                    <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
                                      <AlertDialogHeader><div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div><AlertDialogTitle className="text-2xl font-black">Elimina Pratica</AlertDialogTitle><AlertDialogDescription>Stai per eliminare definitivamente il contratto <strong>{job.id}</strong>. Azione irreversibile.</AlertDialogDescription></AlertDialogHeader>
                                      <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-[2.5rem] border-t flex gap-2"><AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel><AlertDialogAction onClick={() => deleteJob(job.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina</AlertDialogAction></AlertDialogFooter>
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
                        <Label className="text-[10px] uppercase font-black text-slate-400">Righe:</Label>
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
          </div>
        )}

        {/* Modal Risoluzione Sospensione Diretta */}
        <Dialog open={isResolutionModalOpen} onOpenChange={setIsResolutionModalOpen}>
          <DialogContent className="sm:max-w-[650px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-green-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg">
                  <PlayCircle className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black">Risolvi Sospensione</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-green-600 mt-1">
                    Protocollo: {resolutionContractId} • Ripresa Lavori
                  </p>
                </div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Relazione di Sblocco e Note Operative *</Label>
                <Textarea 
                  placeholder="Descrivi come è stata risolta la sospensione..."
                  className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner p-4 font-medium"
                  value={resolutionMessage}
                  onChange={e => setResolutionMessage(e.target.value)}
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Allegati Integrativi</Label>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-8 rounded-lg font-black text-[9px] uppercase border-primary text-primary gap-2"
                    onClick={() => resolutionFileInputRef.current?.click()}
                  >
                    <Upload className="h-3 w-3" /> Aggiungi File
                  </Button>
                  <input 
                    type="file" 
                    multiple 
                    className="hidden" 
                    ref={resolutionFileInputRef} 
                    onChange={handleFileChange}
                  />
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {resolutionFiles.map((f, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-primary" />
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-700 truncate max-w-[200px]">{f.name}</span>
                          <span className="text-[9px] font-black text-slate-400 uppercase">{f.size}</span>
                        </div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7 text-destructive"
                        onClick={() => setResolutionFiles(prev => prev.filter((_, idx) => idx !== i))}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" onClick={() => setIsResolutionModalOpen(false)} className="font-bold rounded-xl h-12 px-8">Annulla</Button>
              <Button 
                onClick={handleResolveSuspension} 
                disabled={!resolutionMessage.trim() || isResolving}
                className="font-black px-12 rounded-xl h-14 bg-green-600 text-white shadow-lg shadow-green-200 gap-2"
              >
                {isResolving ? <Loader2 className="h-5 w-5 animate-spin" /> : <PlayCircle className="h-5 w-5" />}
                Conferma Ripresa Lavori
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Wizard Nuovo/Modifica Contratto */}
        <Dialog open={isNewJobOpen} onOpenChange={(open) => { setIsNewJobOpen(open); if(!open) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                    {editingJobId ? <Edit2 className="h-8 w-8" /> : <PlusCircle className="h-8 w-8" />}
                  </div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">{editingJobId ? 'Modifica Pratica' : 'Emissione Nuova Pratica'}</DialogTitle>
                    <p className="text-xs text-primary font-bold uppercase">Step {wizardStep} di 6</p>
                  </div>
                </div>
                <div className="flex gap-1.5">{[1,2,3,4,5,6].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= wizardStep ? "bg-primary" : "bg-slate-200")} />))}</div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-hidden bg-slate-50/30">
              {wizardStep === 1 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-10 pb-12">
                    <RadioGroup value={clientCreationMode} onValueChange={(v:any)=>setClientCreationMode(v)} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <Card className={cn("p-8 cursor-pointer border-2 transition-all shadow-sm hover:shadow-md rounded-[2rem]", clientCreationMode === 'existing' ? "border-primary bg-primary/5" : "bg-white border-transparent")} onClick={()=>setClientCreationMode('existing')}>
                        <div className="flex flex-col items-center text-center gap-4">
                          <div className={cn("p-4 rounded-2xl", clientCreationMode === 'existing' ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><Building2 className="h-8 w-8" /></div>
                          <div className="space-y-1">
                            <Label className="font-black uppercase text-sm cursor-pointer">Cliente Esistente</Label>
                            <p className="text-[10px] text-muted-foreground font-medium uppercase">Seleziona dall'anagrafica aziendale</p>
                          </div>
                        </div>
                      </Card>
                      <Card className={cn("p-8 cursor-pointer border-2 transition-all shadow-sm hover:shadow-md rounded-[2rem]", clientCreationMode === 'manual' ? "border-primary bg-primary/5" : "bg-white border-transparent")} onClick={()=>setClientCreationMode('manual')}>
                        <div className="flex flex-col items-center text-center gap-4">
                          <div className={cn("p-4 rounded-2xl", clientCreationMode === 'manual' ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><UserPlus className="h-8 w-8" /></div>
                          <div className="space-y-1">
                            <Label className="font-black uppercase text-sm cursor-pointer">Nuovo Cliente</Label>
                            <p className="text-[10px] text-muted-foreground font-medium uppercase">Registra anagrafica al volo</p>
                          </div>
                        </div>
                      </Card>
                      <Card className={cn("p-8 cursor-pointer border-2 transition-all shadow-sm hover:shadow-md rounded-[2rem]", clientCreationMode === 'quote' ? "border-primary bg-primary/5" : "bg-white border-transparent")} onClick={()=>setClientCreationMode('quote')}>
                        <div className="flex flex-col items-center text-center gap-4">
                          <div className={cn("p-4 rounded-2xl", clientCreationMode === 'quote' ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><FileBadge className="h-8 w-8" /></div>
                          <div className="space-y-1">
                            <Label className="font-black uppercase text-sm cursor-pointer">Importa da Preventivo</Label>
                            <p className="text-[10px] text-muted-foreground font-medium uppercase">Usa dati di un'offerta esistente</p>
                          </div>
                        </div>
                      </Card>
                    </RadioGroup>

                    <Separator />

                    {clientCreationMode === 'existing' && (
                      <div className="space-y-6 animate-in fade-in">
                        <div className="relative">
                          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                          <Input placeholder="Cerca tra i tuoi clienti gestiti..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e => setClientSearch(e.target.value)} />
                        </div>
                        {clientSearch.trim().length >= 2 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {accessibleClientsForWizard.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                              <Card key={c.id} className={cn("p-6 border-2 cursor-pointer transition-all flex items-center justify-between rounded-3xl", newContractData.clientId === c.id ? "border-primary bg-primary/5 ring-2 ring-primary/10" : "border-transparent bg-white shadow-sm")} onClick={() => setNewContractData({...newContractData, clientId: c.id})}>
                                <div><p className="font-black uppercase text-slate-800">{c.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{c.address}, {c.city} ({c.province})</p></div>
                                {newContractData.clientId === c.id && <CheckCircle2 className="h-5 w-5 text-primary" />}
                              </Card>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center h-64 text-center space-y-4 bg-white/50 rounded-3xl border border-dashed">
                            <div className="p-4 bg-slate-100 rounded-full text-slate-400"><Search className="h-10 w-10" /></div>
                            <div className="space-y-1"><p className="font-black text-slate-600 uppercase">Inizia a digitare...</p><p className="text-xs text-muted-foreground font-medium">Inserisci almeno 2 caratteri per visualizzare i clienti.</p></div>
                          </div>
                        )}
                      </div>
                    )}

                    {clientCreationMode === 'manual' && (
                      <div className="bg-white p-10 rounded-[2.5rem] shadow-xl space-y-8 animate-in fade-in zoom-in-95">
                        <div className="flex items-center gap-3 border-b pb-4">
                          <div className="p-2 bg-primary/10 text-primary rounded-lg"><UserPlus className="h-5 w-5" /></div>
                          <h4 className="text-sm font-black uppercase text-slate-800">Anagrafica Nuovo Cliente</h4>
                        </div>
                        <ClientForm formData={newClientData} setFormData={setNewClientData} hideAssignment />
                      </div>
                    )}

                    {clientCreationMode === 'quote' && (
                      <div className="space-y-6 animate-in fade-in">
                        <div className="relative">
                          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                          <Input placeholder="Cerca preventivo per cliente o protocollo..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={quoteSearch} onChange={e => setQuoteSearch(e.target.value)} />
                        </div>
                        <div className="grid grid-cols-1 gap-4">
                          {quotes.filter(q => {
                            if (q.status !== 'pending') return false;
                            if (!isAdminOrOffice && !myIdentityAliases.includes(q.createdBy)) return false;
                            const matchesSearch = q.clientName.toLowerCase().includes(quoteSearch.toLowerCase()) || q.id.toLowerCase().includes(quoteSearch.toLowerCase());
                            return matchesSearch;
                          }).map(q => (
                            <Card key={q.id} className="p-6 border-2 border-transparent bg-white shadow-sm hover:border-primary cursor-pointer transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-3xl group" onClick={() => handleImportFromQuote(q)}>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-black text-primary uppercase text-sm">{q.id}</span>
                                  {!q.clientId && <Badge variant="outline" className="w-fit text-[7px] h-4 uppercase border-amber-200 bg-amber-50 text-amber-700">Prospect</Badge>}
                                </div>
                                <p className="font-black text-slate-800 uppercase text-base">{q.clientName}</p>
                                <p className="text-[10px] font-bold text-muted-foreground uppercase">{q.items.length} prestazioni • Valore Lordo: €{(q.value * 1.22).toLocaleString('it-IT')}</p>
                              </div>
                              <Button className="rounded-xl font-black uppercase text-[10px] gap-2 h-10 px-6 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                                <Import className="h-4 w-4" /> Importa Dati
                              </Button>
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 2 && (
                <div className="flex h-full overflow-hidden">
                  <div className="w-72 border-r bg-white p-6 space-y-4">
                    <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Categorie Catalogo</Label>
                    <ScrollArea className="h-full">
                      <div className="space-y-1 pr-4">
                        <Button variant={selectedWizardCategory === 'all' ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left leading-tight whitespace-normal" onClick={() => { setSelectedWizardCategory('all'); setSelectedWizardSubcategory('all'); }}>Tutte le categorie</Button>
                        {categories.map(cat => (<Button key={cat.id} variant={selectedWizardCategory === cat.name ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left leading-tight whitespace-normal" onClick={() => { setSelectedWizardCategory(cat.name); setSelectedWizardSubcategory('all'); }}>{cat.name}</Button>))}
                      </div>
                    </ScrollArea>
                  </div>
                  <div className="flex-1 flex flex-col min-h-0 bg-white">
                    <div className="p-6 border-b space-y-4">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Cerca prestazione o servizio..." className="pl-9 h-11 rounded-xl border-none bg-slate-50 shadow-inner font-medium" value={serviceSearch} onChange={e=>setServiceSearch(e.target.value)} />
                      </div>
                      
                      {selectedWizardCategory !== 'all' && (
                        <div className="flex flex-wrap gap-2 pt-2">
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
                    </div>
                    <ScrollArea className="flex-1 p-8 bg-slate-50/30">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {catalogServices.filter(s => 
                          (selectedWizardCategory === 'all' || s.category === selectedWizardCategory) && 
                          (selectedWizardSubcategory === 'all' || s.subcategory === selectedWizardSubcategory) &&
                          s.name.toLowerCase().includes(serviceSearch.toLowerCase())
                        ).map(service => (
                          <Card key={service.id} className={cn("p-5 cursor-pointer border-2 transition-all hover:shadow-md rounded-3xl", (newContractData.items || []).some(i=>i.serviceId===service.id) ? "border-primary bg-primary/5" : "border-transparent bg-white shadow-sm")} onClick={() => {
                            const items = newContractData.items || [];
                            if (items.some(i=>i.serviceId===service.id)) setNewContractData({...newContractData, items: items.filter(i=>i.serviceId!==service.id)});
                            else setNewContractData({...newContractData, items: [...items, { serviceId: service.id, name: service.name, qty: 1, price: service.price, taxRate: service.taxRate ?? 22, status: 'pending', trainingType: 'nuova', operationalChecklist: service.defaultChecklistId ? (checklistTemplates.find(t=>t.id===service.defaultChecklistId)?.items.map(l=>({id:`CHK-${Date.now()}-${Math.random()}`, label:l, completed:false})) || []) : [] }]});
                          }}><div className="flex justify-between items-center"><div className="space-y-1"><p className="font-black uppercase text-xs text-slate-800 leading-tight">{service.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{service.category} • €{service.price.toLocaleString('it-IT')}</p></div>{(newContractData.items || []).some(i=>i.serviceId===service.id) ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <ChevronRight className="h-4 w-4 text-slate-300" />}</div></Card>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                </div>
              )}

              {wizardStep === 3 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-6 pb-12">
                    <h3 className="text-xl font-black uppercase tracking-tight px-2 flex items-center gap-2"><Layers className="h-4 w-4 text-primary" /> Configurazione Righe Pratica</h3>
                    {(newContractData.items || []).map((item, idx) => {
                      const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                      const isFormazione = serviceInfo?.type === 'formazione' || item.name.toLowerCase().includes('corso');

                      return (
                        <Card key={idx} className="p-8 bg-white border-none shadow-lg rounded-[2rem] flex flex-col gap-8 relative overflow-hidden">
                          <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
                          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
                            <div className="flex-1 min-w-0">
                              <p className="font-black uppercase text-base text-slate-800 leading-tight mb-1">{item.name}</p>
                              <div className="flex flex-wrap gap-2 items-center mb-2">
                                <Badge variant="outline" className="text-[8px] font-black uppercase bg-primary/5 text-primary border-primary/10">{serviceInfo?.category || 'Altro'}</Badge>
                                {serviceInfo?.subcategory && <span className="text-[9px] font-bold text-muted-foreground uppercase opacity-50">• {serviceInfo.subcategory}</span>}
                              </div>
                              <RadioGroup 
                                value={item.trainingType || 'nuova'} 
                                onValueChange={(v: 'nuova' | 'rinnovo') => {
                                  const next = [...(newContractData.items || [])];
                                  next[idx].trainingType = v;
                                  setNewContractData({ ...newContractData, items: next });
                                }}
                                className="flex gap-4 mt-3"
                              >
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="nuova" id={`new-${idx}`} />
                                  <Label htmlFor={`new-${idx}`} className="text-[10px] font-black uppercase cursor-pointer">Nuovo</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="rinnovo" id={`renew-${idx}`} />
                                  <Label htmlFor={`renew-${idx}`} className="text-[10px] font-black uppercase cursor-pointer">Aggiornamento</Label>
                                </div>
                              </RadioGroup>
                            </div>
                            <div className="flex items-center gap-8 shrink-0">
                              <div className="space-y-2 text-center">
                                <Label className="text-[10px] font-black uppercase text-slate-400">Quantità</Label>
                                <input 
                                  type="number" 
                                  min={1} 
                                  className="w-20 h-11 text-center font-black rounded-xl bg-slate-50 border-none shadow-inner flex items-center justify-center outline-none focus:ring-2 focus:ring-primary/20" 
                                  value={item.qty} 
                                  onChange={e => { 
                                    const next = [...(newContractData.items||[])]; 
                                    next[idx].qty = parseInt(e.target.value) || 1; 
                                    setNewContractData({...newContractData, items: next}); 
                                  }} 
                                />
                              </div>
                              <div className="space-y-2 text-right"><Label className="text-[10px] font-black uppercase text-slate-400">Prezzo Un. (€)</Label><div className="relative"><Euro className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" /><Input type="number" step="0.01" className="w-32 h-11 text-right font-black text-primary rounded-xl bg-slate-50 border-none shadow-inner pl-9" value={item.price} onChange={e => { const next = [...(newContractData.items||[])]; next[idx].price = parseFloat(e.target.value) || 0; setNewContractData({...newContractData, items: next}); }} /></div></div>
                              <div className="flex gap-1">
                                <Button variant="ghost" size="icon" className="h-11 w-11 text-primary hover:bg-primary/5 rounded-xl" onClick={() => handleDuplicateItem(idx)} title="Duplica riga">
                                  <Copy className="h-5 w-5" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-11 w-11 text-destructive hover:bg-red-50 rounded-xl" onClick={() => setNewContractData({...newContractData, items: newContractData.items?.filter((_, i)=>i!==idx)})} title="Rimuovi riga">
                                  <Trash2 className="h-5 w-5" />
                                </Button>
                              </div>
                            </div>
                          </div>

                          {isFormazione && (
                            <div className="pt-6 border-t border-dashed space-y-6">
                              <div className="flex items-center justify-between">
                                <h5 className="text-[10px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><Users className="h-4 w-4" /> Gestione Partecipanti ({item.trainees?.length || 0})</h5>
                                <div className="flex gap-2">
                                  <Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-green-600 text-green-600" onClick={() => { setTargetTraineeItemIdx(idx); traineeExcelInputRef.current?.click(); }}>
                                    <FileSpreadsheet className="h-3 w-3" /> Importa Excel
                                  </Button>
                                  <Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-primary text-primary" onClick={() => { setTargetTraineeItemIdx(idx); traineeFileInputRef.current?.click(); }} disabled={isScanningTrainees}>
                                    {isScanningTrainees && targetTraineeItemIdx === idx ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />} AI Scan
                                  </Button>
                                  <Button 
                                    variant="outline" 
                                    size="sm" 
                                    className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-blue-600 text-blue-600"
                                    onClick={() => { setTargetSelectionItemIdx(idx); setIsTraineeSelectionModalOpen(true); }}
                                  >
                                    <Import className="h-3 w-3" /> Copia
                                  </Button>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-2">
                                {item.trainees?.map((t, tIdx) => (
                                  <div key={t.id || tIdx} className="p-3 bg-slate-50 rounded-2xl border flex items-center justify-between group/t hover:bg-white hover:border-primary/20 transition-all">
                                    <div className="min-w-0 pr-2">
                                      <div className="flex items-center gap-2">
                                        <p className="text-xs font-black uppercase truncate">{t.name}</p>
                                        <Badge variant="outline" className="text-[7px] h-3.5 px-1 uppercase bg-white">{t.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                                        {t.isFree && <Badge className="bg-green-600 text-[7px] h-3.5 px-1">OMAGGIO</Badge>}
                                      </div>
                                      <p className="text-[9px] font-bold text-muted-foreground uppercase">{t.jobRole} • {t.birthPlace} ({t.birthDate || '—'})</p>
                                    </div>
                                    <div className="flex gap-1 opacity-0 group-hover/t:opacity-100 transition-opacity">
                                      <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={() => { setTraineeForm({...t}); setEditingTraineeId({ itemIdx: idx, traineeId: t.id! }); }}><Edit2 className="h-3 w-3" /></Button>
                                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => {
                                        const next = [...(newContractData.items || [])];
                                        next[idx].trainees = next[idx].trainees?.filter((_, ti) => ti !== tIdx);
                                        next[idx].qty = next[idx].trainees?.length || 0;
                                        setNewContractData({...newContractData, items: next});
                                      }}><X className="h-3 w-3" /></Button>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              <div className={cn(
                                "p-5 rounded-3xl border border-dashed transition-all",
                                editingTraineeId?.itemIdx === idx ? "bg-primary/5 border-primary/30 ring-1 ring-primary/10" : "bg-slate-50/50 border-slate-200"
                              )}>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase">Nominativo</Label><Input className="h-9 text-xs" value={traineeForm.name || ""} onChange={e=>setTraineeForm({...traineeForm, name:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase">Mansione</Label><Input className="h-9 text-xs" value={traineeForm.jobRole || ""} onChange={e=>setTraineeForm({...traineeForm, jobRole:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase">Tipo Corso</Label>
                                    <RadioGroup value={traineeForm.trainingType || 'nuova'} onValueChange={(v: any) => setTraineeForm({...traineeForm, trainingType: v})} className="flex gap-3 h-9 items-center">
                                      <div className="flex items-center space-x-1.5"><RadioGroupItem value="nuova" id="tr-new" /><Label htmlFor="tr-new" className="text-[9px] font-black uppercase">Nuovo</Label></div>
                                      <div className="flex items-center space-x-1.5"><RadioGroupItem value="rinnovo" id="tr-renew" /><Label htmlFor="tr-renew" className="text-[9px] font-black uppercase">Aggiornamento</Label></div>
                                    </RadioGroup>
                                  </div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase">Luogo Nascita</Label><Input className="h-9 text-xs" value={traineeForm.birthPlace || ""} onChange={e=>setTraineeForm({...traineeForm, birthPlace:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Data Nascita</Label><Input type="date" className="h-9 text-xs" value={traineeForm.birthDate || ""} onChange={e=>setTraineeForm({...traineeForm, birthDate:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Email</Label><Input type="email" className="h-9 text-xs" value={traineeForm.email || ""} onChange={e=>setTraineeForm({...traineeForm, email:e.target.value})} /></div>
                                </div>
                                <div className="flex items-center justify-between mt-4">
                                  <div className="flex items-center space-x-2">
                                    <Checkbox id={`free-${idx}`} checked={traineeForm.isFree} onCheckedChange={(v)=>setTraineeForm({...traineeForm, isFree:!!v})} />
                                    <Label htmlFor={`free-${idx}`} className="text-[10px] font-black uppercase cursor-pointer">Partecipazione Gratuita</Label>
                                  </div>
                                  <Button size="sm" className="font-black uppercase text-[10px] px-6 h-9 gap-2" onClick={() => handleAddOrUpdateTrainee(idx)}>
                                    {editingTraineeId?.itemIdx === idx ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                                    {editingTraineeId?.itemIdx === idx ? "Salva Modifica" : "Aggiungi Partecipante"}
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
                  <div className="max-w-4xl mx-auto space-y-10 pb-12">
                    <h3 className="text-xl font-black uppercase tracking-tight px-2 flex items-center gap-2"><MessageSquare className="h-5 w-5 text-primary" /> Note e Allegati Lavorazione</h3>
                    
                    <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-6">
                      <div className="space-y-3">
                        <Label className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><StickyNote className="h-4 w-4" /> Comunicazioni per l'Ufficio</Label>
                        <Textarea 
                          placeholder="Inserisci qui istruzioni operative, particolarità tecniche o note per il personale amministrativo..." 
                          className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner p-6 text-base font-medium"
                          value={newContractData.officeNotes || ""}
                          onChange={(e) => setNewContractData({ ...newContractData, officeNotes: e.target.value })}
                        />
                      </div>

                      <Separator className="bg-slate-100" />

                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <Label className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><Paperclip className="h-4 w-4" /> Documentazione Allegata</Label>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="rounded-xl font-bold gap-2 h-9 px-4 border-primary text-primary"
                            onClick={() => attachmentInputRef.current?.click()}
                            disabled={isUploadingAttachment}
                          >
                            {isUploadingAttachment ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
                            Carica File
                          </Button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {newContractData.attachments?.map((file, i) => (
                            <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border group hover:border-primary/20 transition-all">
                              <div className="flex items-center gap-3">
                                <div className="p-2 bg-white rounded-lg border text-primary">
                                  <FileText className="h-4 w-4" />
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span>
                                  <span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span>
                                </div>
                              </div>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() => {
                                  const next = (newContractData.attachments || []).filter((_, idx) => idx !== i);
                                  setNewContractData({ ...newContractData, attachments: next });
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                          {(!newContractData.attachments || newContractData.attachments.length === 0) && (
                            <div className="col-span-full py-10 text-center border-2 border-dashed rounded-3xl bg-slate-50/50">
                              <p className="text-[10px] font-bold text-slate-400 uppercase">Nessun file allegato alla lavorazione</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 5 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-10 pb-20">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                      <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-8">
                        <div className="space-y-2">
                          <h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest border-b pb-2"><Percent className="h-4 w-4" /> Rettifiche ed Incasso</h4>
                          <p className="text-[10px] text-muted-foreground font-medium uppercase px-1">Applica sconti e registra l'acconto iniziale</p>
                        </div>
                        <div className="space-y-6">
                          <RadioGroup value={newContractData.adjustmentType} onValueChange={(v:any)=>setNewContractData({...newContractData, adjustmentType: v})} className="grid grid-cols-3 gap-4">
                            <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", newContractData.adjustmentType === 'none' ? "bg-primary text-white border-primary shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'none', adjustmentPercentage:0})}><Label className="text-[9px] font-black uppercase cursor-pointer">Nessuna</Label></div>
                            <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", newContractData.adjustmentType === 'discount' ? "bg-green-600 text-white border-green-600 shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'discount'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Sconto %</Label></div>
                            <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", newContractData.adjustmentType === 'surcharge' ? "bg-orange-600 text-white border-orange-600 shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'surcharge'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Maggior. %</Label></div>
                          </RadioGroup>
                          
                          {newContractData.adjustmentType !== 'none' && (
                            <div className="space-y-3 animate-in slide-in-from-top-2">
                              <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Percentuale Rettifica (%)</Label>
                              <Input type="number" value={newContractData.adjustmentPercentage || 0} onChange={e=>setNewContractData({...newContractData, adjustmentPercentage: parseFloat(e.target.value)||0})} className="h-12 rounded-2xl text-xl font-black text-center border-none bg-slate-50 shadow-inner" />
                            </div>
                          )}

                          <Separator className="bg-slate-100" />

                          <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary">Acconto Iniziale (€)</Label><Input type="number" step="0.01" value={newContractData.initialPayment || 0} onChange={e=>setNewContractData({...newContractData, initialPayment: parseFloat(e.target.value)||0})} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black text-primary" /></div>
                              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Metodo Pagamento</Label>
                                <Select value={newContractData.paymentMethod} onValueChange={v=>setNewContractData({...newContractData, paymentMethod:v})}>
                                  <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue /></SelectTrigger>
                                  <SelectContent><SelectItem value="bonifico">Bonifico Bancario</SelectItem><SelectItem value="assegno">Assegno</SelectItem><SelectItem value="contanti">Contanti</SelectItem><SelectItem value="carta">Carta di Credito</SelectItem></SelectContent>
                                </Select>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">N. Rate Residue</Label>
                                <Select value={newContractData.installmentsCount?.toString()} onValueChange={v=>setNewContractData({...newContractData, installmentsCount: parseInt(v)||1})}>
                                  <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    {[1,2,3,4,5,6,7,8,9,10,11,12].map(n => (
                                      <SelectItem key={n} value={n.toString()}>{n === 1 ? 'Saldo Unico' : `${n} Rate Mensili`}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Data Prima Rata</Label>
                                <Input type="date" value={newContractData.firstInstallmentDate || ""} onChange={e=>setNewContractData({...newContractData, firstInstallmentDate: e.target.value})} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" />
                              </div>
                            </div>
                          </div>
                        </div>
                      </Card>

                      <div className="p-10 rounded-[2.5rem] bg-primary text-white shadow-2xl space-y-10 flex flex-col justify-center animate-in slide-in-from-right-4 duration-500">
                        <p className="text-[10px] font-black uppercase opacity-70 tracking-widest text-center">Riepilogo Proposta Economica</p>
                        <div className="space-y-8">
                          <div className="flex justify-between items-end border-b border-white/20 pb-4">
                            <div><p className="text-[9px] font-bold uppercase opacity-60">Imponibile Rettificato</p><p className="text-3xl font-bold">€{adjustedTotal.toLocaleString('it-IT')}</p></div>
                            <div className="text-right"><p className="text-[9px] font-bold uppercase opacity-60">IVA Totale</p><p className="text-3xl font-bold">€{totalVat.toLocaleString('it-IT')}</p></div>
                          </div>
                          <div className="flex justify-between items-center py-4 border-b border-white/20">
                            <p className="text-xs font-black uppercase tracking-widest">Totale Lordo</p>
                            <p className="text-5xl font-black tracking-tighter">€{grandTotal.toLocaleString('it-IT')}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-6 pt-2">
                            <div><p className="text-[9px] font-bold uppercase opacity-60">Pagato alla stipula</p><p className="text-xl font-black text-green-300">€{newContractData.initialPayment?.toLocaleString('it-IT')}</p></div>
                            <div className="text-right"><p className="text-[9px] font-bold uppercase opacity-60">Residuo da Rateizzare</p><p className="text-xl font-black text-orange-300">€{Math.max(0, grandTotal - (newContractData.initialPayment || 0)).toLocaleString('it-IT')}</p></div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {wizardInstallments.length > 0 && (
                      <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-6 animate-in fade-in slide-in-from-bottom-4">
                        <div className="flex items-center gap-3 border-b pb-4"><div className="p-2 bg-slate-50 text-slate-400 rounded-lg"><CalendarDays className="h-5 w-5" /></div><h4 className="text-sm font-black uppercase tracking-tight">Piano di Ammortamento Generato</h4></div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                          {wizardInstallments.map((inst, i) => (
                            <div key={i} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col gap-1">
                              <span className="text-[10px] font-black uppercase text-slate-400">Rata {i+1}</span>
                              <span className="text-xs font-bold text-slate-700">{inst.date}</span>
                              <span className="text-lg font-black text-primary">€{inst.amount.toLocaleString('it-IT')}</span>
                            </div>
                          ))}
                        </div>
                      </Card>
                    )}
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 6 && (
                <ScrollArea className="h-full p-10 animate-in fade-in">
                  <div className="max-w-2xl mx-auto space-y-10 text-center pb-12">
                    <div className="inline-flex p-4 bg-primary/10 text-primary rounded-3xl mb-4"><PenTool className="h-12 w-12" /></div>
                    <h3 className="text-3xl font-black">Sottoscrizione Digitale</h3>
                    <p className="text-muted-foreground font-medium">Acquisisci la firma del committente per validare la proposta.</p>
                    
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
                            <canvas 
                              ref={canvasRef} 
                              width={500} 
                              height={250} 
                              onMouseDown={startDrawing} 
                              onMouseMove={draw} 
                              onMouseUp={stopDrawing}
                              onMouseLeave={stopDrawing}
                              onTouchStart={startDrawing}
                              onTouchMove={draw}
                              onTouchEnd={stopDrawing}
                              className="w-full cursor-crosshair touch-none" 
                            />
                          </div>
                          <Button variant="ghost" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,250);setHasSignature(false);}} className="text-[10px] font-black uppercase text-destructive">Pulisci Area Firma</Button>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {!otpSent ? (
                            <Button className="w-full h-14 bg-primary text-white font-black rounded-2xl shadow-lg shadow-primary/20" onClick={async () => {
                              const client = allClients.find(c => c.id === newContractData.clientId);
                              if (!client && clientCreationMode === 'existing') return;
                              const targetEmail = clientCreationMode === 'existing' ? client?.email : newClientData.email;
                              const targetPhone = clientCreationMode === 'existing' ? client?.phone : newClientData.phone;
                              
                              const code = Math.floor(100000 + Math.random() * 900000).toString();
                              setRandomOtp(code); setOtpSent(true);
                              const msg = `gentile cliente il codice per la validazione della lavorazione contratto é: ${code} . lo comunichi al proprio consulente per validare l'accettazione.`;
                              if (signatureMethod === 'otp') window.open(`https://wa.me/${targetPhone?.replace(/\s+/g,'')}?text=${encodeURIComponent(msg)}`, '_blank');
                              else {
                                if (mailSettings?.enabled && targetEmail) {
                                  setIsSendingMail(true);
                                  try { await sendOtpEmail(mailSettings, targetEmail!, code, 'contratto'); toast({ title: "Email Inviata" }); }
                                  catch (err) { window.location.href = `mailto:${targetEmail}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`; }
                                  finally { setIsSendingMail(false); }
                                } else if (targetEmail) window.location.href = `mailto:${targetEmail}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`;
                              }
                            }}>{isSendingMail ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : null}Invia Codice Validazione</Button>
                          ) : (
                            <div className="space-y-4">
                              <Label className="text-[10px] uppercase font-black">Inserisci Codice Ricevuto</Label>
                              <Input placeholder="••••••" className="h-16 text-center text-3xl font-black rounded-2xl tracking-[0.5em] shadow-inner border-none bg-slate-50" value={enteredOtp} onChange={e=>setEnteredOtp(e.target.value)} maxLength={6} />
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

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <div className="flex gap-2">
                <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => wizardStep > 1 ? setStep(wizardStep - 1) : setIsNewJobOpen(false)}>{wizardStep === 1 ? "Annulla" : "Indietro"}</Button>
                {wizardStep < 6 && (
                  <Button variant="outline" onClick={() => handleSaveContract('draft')} className="font-bold h-12 px-8 rounded-2xl bg-white gap-2 shadow-sm"><Save className="h-4 w-4" /> Salva in Bozza</Button>
                )}
              </div>
              
              <Button 
                onClick={() => wizardStep < 6 ? handleNextStep() : handleSaveContract('active')} 
                disabled={(wizardStep === 6 && (signatureMethod === 'grafica' ? !hasSignature : enteredOtp !== randomOtp)) || (wizardStep === 1 && clientCreationMode === 'existing' && !newContractData.clientId)} 
                className="font-black px-12 rounded-2xl h-14 bg-primary text-white shadow-lg shadow-primary/20 gap-2 transition-all hover:scale-105"
              >
                {wizardStep < 6 ? "Prosegui" : (editingJobId ? "Salva Modifiche" : "Acquisisci Contratto")} {wizardStep < 6 ? <ChevronRight className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Integrazione (Consulente/Capo Area) */}
        <Dialog open={isIntegrationModalOpen} onOpenChange={setIsIntegrationModalOpen}>
          <DialogContent className="sm:max-w-[650px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-blue-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg">
                  <RefreshCw className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black">Integrazione Pratica</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-blue-600 mt-1">
                    Protocollo: {selectedViewContract?.id} • Aggiungi Indicazioni
                  </p>
                </div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Indicazioni Integrative per la Lavorazione *</Label>
                <Textarea 
                  placeholder="Descrivi qui i chiarimenti richiesti o nuove istruzioni tecniche per l'ufficio..."
                  className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner p-4 font-medium"
                  value={integrationMessage}
                  onChange={e => setIntegrationMessage(e.target.value)}
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Documentazione Integrativa</Label>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-8 rounded-lg font-black text-[9px] uppercase border-primary text-primary gap-2"
                    onClick={() => integrationFileInputRef.current?.click()}
                  >
                    <Upload className="h-3 w-3" /> Aggiungi File
                  </Button>
                  <input 
                    type="file" 
                    multiple 
                    className="hidden" 
                    ref={integrationFileInputRef} 
                    onChange={handleIntegrationFileChange}
                  />
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {integrationFiles.map((f, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-primary" />
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-700 truncate max-w-[200px]">{f.name}</span>
                          <span className="text-[9px] font-black text-slate-400 uppercase">{f.size}</span>
                        </div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7 text-destructive"
                        onClick={() => setIntegrationFiles(prev => prev.filter((_, idx) => idx !== i))}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" onClick={() => setIsIntegrationModalOpen(false)} className="font-bold rounded-xl h-12 px-8">Annulla</Button>
              <Button 
                onClick={handleSaveIntegration} 
                disabled={!integrationMessage.trim() || isSavingIntegration}
                className="font-black px-12 rounded-xl h-14 bg-blue-600 text-white shadow-lg shadow-blue-200 gap-2"
              >
                {isSavingIntegration ? <Loader2 className="h-5 w-5 animate-spin" /> : <RefreshCw className="h-5 w-5" />}
                Salva Integrazione
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Selezione Corsisti */}
        <Dialog open={isTraineeSelectionModalOpen} onOpenChange={(open) => { setIsTraineeSelectionModalOpen(open); if(!open) { setTargetSelectionItemIdx(null); setSelectedTraineesForImport([]); } }}>
          <DialogContent className="sm:max-w-[600px] h-[80vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><Import className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Copia Corsisti</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-blue-600 mt-1">Seleziona i nominativi da aggiungere alla riga</p>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden bg-white">
              <ScrollArea className="h-full p-8">
                <div className="space-y-8">
                  {/* Sezione Organigramma */}
                  {availableSelectionTrainees.some(t => t.source === 'Organigramma Cliente') && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b pb-2">
                        <h4 className="text-[11px] font-black uppercase text-slate-400 tracking-widest">Dall'Organigramma</h4>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-[9px] font-black uppercase text-primary"
                          onClick={() => {
                            const orgTrainees = availableSelectionTrainees.filter(t => t.source === 'Organigramma Cliente');
                            const allSelected = orgTrainees.every(ot => selectedTraineesForImport.some(st => st.trainee.name === ot.trainee.name));
                            if (allSelected) {
                              setSelectedTraineesForImport(prev => prev.filter(st => !orgTrainees.some(ot => ot.trainee.name === st.trainee.name)));
                            } else {
                              const uniqueToAdd = orgTrainees.filter(ot => !selectedTraineesForImport.some(st => st.trainee.name === ot.trainee.name));
                              setSelectedTraineesForImport(prev => [...prev, ...uniqueToAdd]);
                            }
                          }}
                        >
                          Seleziona Tutti
                        </Button>
                      </div>
                      <div className="grid gap-2">
                        {availableSelectionTrainees.filter(t => t.source === 'Organigramma Cliente').map((entry) => (
                          <div 
                            key={entry.id} 
                            className={cn(
                              "flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer",
                              selectedTraineesForImport.some(st => st.trainee.name === entry.trainee.name) ? "border-blue-600 bg-blue-50 ring-1 ring-blue-100" : "border-slate-100 hover:bg-slate-50"
                            )}
                            onClick={() => {
                              const isSelected = selectedTraineesForImport.some(st => st.trainee.name === entry.trainee.name);
                              if (isSelected) setSelectedTraineesForImport(prev => prev.filter(st => st.trainee.name !== entry.trainee.name));
                              else setSelectedTraineesForImport(prev => [...prev, entry]);
                            }}
                          >
                            <Checkbox checked={selectedTraineesForImport.some(st => st.trainee.name === entry.trainee.name)} />
                            <div className="flex flex-col">
                              <span className="text-xs font-black text-slate-700 uppercase">{entry.trainee.name}</span>
                              <span className="text-[9px] font-bold text-muted-foreground uppercase">{entry.trainee.jobRole}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Sezioni altre Righe */}
                  {Array.from(new Set(availableSelectionTrainees.filter(t => t.source.startsWith('Riga')).map(t => t.source))).map(source => (
                    <div key={source} className="space-y-4">
                      <div className="flex items-center justify-between border-b pb-2">
                        <h4 className="text-[11px] font-black uppercase text-slate-400 tracking-widest">{source}</h4>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-[9px] font-black uppercase text-primary"
                          onClick={() => {
                            const rowTrainees = availableSelectionTrainees.filter(t => t.source === source);
                            const allSelected = rowTrainees.every(rt => selectedTraineesForImport.some(st => st.trainee.name === rt.trainee.name));
                            if (allSelected) {
                              setSelectedTraineesForImport(prev => prev.filter(st => !rowTrainees.some(rt => rt.trainee.name === st.trainee.name)));
                            } else {
                              const uniqueToAdd = rowTrainees.filter(rt => !selectedTraineesForImport.some(st => st.trainee.name === rt.trainee.name));
                              setSelectedTraineesForImport(prev => [...prev, ...uniqueToAdd]);
                            }
                          }}
                        >
                          Seleziona Tutti
                        </Button>
                      </div>
                      <div className="grid gap-2">
                        {availableSelectionTrainees.filter(t => t.source === source).map((entry) => (
                          <div 
                            key={entry.id} 
                            className={cn(
                              "flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer",
                              selectedTraineesForImport.some(st => st.trainee.name === entry.trainee.name) ? "border-blue-600 bg-blue-50 ring-1 ring-blue-100" : "border-slate-100 hover:bg-slate-50"
                            )}
                            onClick={() => {
                              const isSelected = selectedTraineesForImport.some(st => st.trainee.name === entry.trainee.name);
                              if (isSelected) setSelectedTraineesForImport(prev => prev.filter(st => st.trainee.name !== entry.trainee.name));
                              else setSelectedTraineesForImport(prev => [...prev, entry]);
                            }}
                          >
                            <Checkbox checked={selectedTraineesForImport.some(st => st.trainee.name === entry.trainee.name)} />
                            <div className="flex flex-col">
                              <span className="text-xs font-black text-slate-700 uppercase">{entry.trainee.name}</span>
                              <span className="text-[9px] font-bold text-muted-foreground uppercase">{entry.trainee.jobRole}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}

                  {availableSelectionTrainees.length === 0 && (
                    <div className="text-center py-20 opacity-30 italic text-xs font-bold uppercase">
                      Nessun corsista disponibile da altre righe o organigramma.
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" onClick={() => setIsTraineeSelectionModalOpen(false)} className="font-bold">Annulla</Button>
              <Button 
                onClick={handleConfirmTraineeSelection} 
                disabled={selectedTraineesForImport.length === 0}
                className="bg-blue-600 hover:bg-blue-700 text-white font-black px-10 rounded-xl h-12 shadow-lg"
              >
                Aggiungi {selectedTraineesForImport.length} Selezionati
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODALE GESTIONE LAVORAZIONE (OPERATIVA) */}
        <Dialog open={!!viewingOperationalId} onOpenChange={(open) => !open && setViewingOperationalId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg">
                  <ListTodo className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Lavorazione Pratica {selectedOperationalContract?.id}</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-blue-600 mt-1">Gestione checklist e avanzamento operativo</p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-50/30">
              <div className="p-10 space-y-12">
                
                {/* Sezione Assegnazione Team */}
                <div className="max-w-5xl animate-in slide-in-from-top-2">
                  <Card className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden border-l-4 border-l-blue-600">
                    <CardHeader className="bg-slate-50/80 border-b py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-600 text-white rounded-xl shadow-sm"><Users className="h-5 w-5" /></div>
                        <div>
                          <CardTitle className="text-sm font-black uppercase tracking-tight">Assegnazione Team Operativo</CardTitle>
                          <CardDescription className="text-[10px] font-bold uppercase">Membri incaricati della pratica</CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {allUsers.filter(u => u.role === 'ufficio' || u.role === 'superadmin').map(u => (
                          <div 
                            key={u.id} 
                            className={cn(
                              "flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer hover:bg-slate-50",
                              (selectedOperationalContract?.globalAssignedToIds || []).includes(u.id) ? "border-blue-600 bg-blue-50 ring-1 ring-blue-100" : "border-slate-100"
                            )}
                            onClick={() => toggleAssignment(selectedOperationalContract!.id, u.id)}
                          >
                            <Checkbox checked={(selectedOperationalContract?.globalAssignedToIds || []).includes(u.id)} onCheckedChange={() => toggleAssignment(selectedOperationalContract!.id, u.id)} />
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs font-black text-slate-700 uppercase truncate">{u.name}</span>
                              <span className="text-[8px] font-bold text-muted-foreground uppercase">{u.role}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Separator />

                {/* Checklist Globale */}
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b pb-3">
                    <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2">
                      <ShieldCheck className="h-5 w-5 text-blue-600" /> Checklist Amministrativa Globale
                    </h4>
                    <Button variant="ghost" size="sm" className="h-8 text-[10px] font-black uppercase text-blue-600 hover:bg-blue-50" onClick={() => { setTargetTemplateContractId(selectedOperationalContract!.id); setTargetTemplateItemIdx('global'); setIsTemplateModalOpen(true); }}>
                      <FolderPlus className="h-3 w-3 mr-1.5" /> Importa Template
                    </Button>
                  </div>
                  <div className="grid gap-3">
                    <div className="flex gap-2 max-w-2xl mb-2">
                      <Input placeholder="Aggiungi nuovo compito amministrativo..." className="h-11 rounded-xl shadow-inner border-none bg-white" value={newCheckLabels[`${selectedOperationalContract?.id}-global`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedOperationalContract?.id}-global`]: e.target.value })} />
                      <Button onClick={() => handleAddCustomCheck(selectedOperationalContract!.id, 'global')} className="h-11 w-11 p-0 rounded-xl bg-blue-600"><Plus className="h-5 w-5" /></Button>
                    </div>
                    {selectedOperationalContract?.globalChecklist?.map((item, cIdx) => (
                      <div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all group", item.completed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100 shadow-sm")}>
                        <Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(selectedOperationalContract!.id, 'global', item.id)} />
                        <div className="flex-1">
                          <p className={cn("text-xs font-bold uppercase", item.completed && "line-through text-slate-400")}>{item.label}</p>
                          {item.completed && item.completedAt && (
                            <p className="text-[8px] font-black text-green-600 uppercase mt-0.5">{item.completedBy} • {item.completedAt}</p>
                          )}
                        </div>
                        <div className="flex gap-1 opacity-40 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, 'global', cIdx, 'up')}><ChevronUp className="h-3 w-3" /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, 'global', cIdx, 'down')}><ChevronDown className="h-3 w-3" /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveCheckItem(selectedOperationalContract!.id, 'global', item.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                {/* Checklist per Servizio */}
                <div className="space-y-8">
                  <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2">
                    <Layers className="h-5 w-5 text-blue-600" /> Checklist Tecniche per Prestazione
                  </h4>
                  {selectedOperationalContract?.items?.map((item, idx) => (
                    <Card key={idx} className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden group/item border-l-4 border-l-blue-600/30">
                      <div className="p-6 bg-slate-50/80 border-b flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="p-2.5 bg-white rounded-xl border text-blue-600 shadow-sm"><Briefcase className="h-5 w-5" /></div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-black uppercase text-slate-800 leading-none">{item.name}</span>
                              <Badge variant="outline" className="w-fit text-[8px] font-black uppercase h-4 px-1">{item.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                            </div>
                            <div className="flex gap-2 mt-1">
                              <Button variant="ghost" size="sm" className="h-6 text-[8px] font-black uppercase text-blue-600 p-0" onClick={() => { setTargetTemplateContractId(selectedOperationalContract!.id); setTargetTemplateItemIdx(idx); setIsTemplateModalOpen(true); }}>
                                <FolderPlus className="h-2.5 w-2.5 mr-1" /> Importa Template Tecnico
                              </Button>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          {getStatusBadge(item.status || 'pending')}
                          <Select value={item.status} onValueChange={(v) => {
                            if (v === 'suspended') { 
                              setTargetSuspensionContractId(selectedOperationalContract!.id); 
                              setTargetSuspensionItemIdx(idx); 
                              setIsSuspensionModalOpen(true); 
                            } else {
                              const next = JSON.parse(JSON.stringify(selectedOperationalContract!.items));
                              next[idx].status = v;
                              updateJob(selectedOperationalContract!.id, { items: next });
                            }
                          }}>
                            <SelectTrigger className="h-9 w-32 text-[10px] font-black uppercase rounded-xl"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">In attesa</SelectItem>
                              <SelectItem value="in_progress">In corso</SelectItem>
                              <SelectItem value="completed">Eseguito</SelectItem>
                              <SelectItem value="suspended">Sospeso</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      
                      {item.status === 'suspended' && item.suspensionInfo && (
                        <div className="px-8 py-4 bg-orange-50/50 border-b border-orange-100 flex items-start gap-4">
                          <div className="p-2 bg-white rounded-xl shadow-sm text-orange-600 border border-orange-100">
                            <AlertTriangle className="h-5 w-5" />
                          </div>
                          <div className="space-y-1">
                            <p className="text-[10px] font-black uppercase text-orange-700 tracking-widest">Servizio Sospeso</p>
                            <p className="text-sm font-bold text-orange-900 leading-tight italic">"{item.suspensionInfo.reason}"</p>
                            <p className="text-[8px] font-black text-orange-400 uppercase mt-1">Segnalata il {item.suspensionInfo.date}</p>
                          </div>
                        </div>
                      )}

                      <div className="p-8 space-y-4">
                        <div className="flex gap-2 max-w-xl mb-4">
                          <Input placeholder="Nuovo compito tecnico..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedOperationalContract?.id}-${idx}`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedOperationalContract?.id}-${idx}`]: e.target.value })} />
                          <Button size="sm" className="h-10 w-10 p-0 rounded-xl bg-blue-600" onClick={() => handleAddCustomCheck(selectedOperationalContract!.id, idx)}><Plus className="h-4 w-4" /></Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {item.operationalChecklist?.map((chk, chkIdx) => (
                            <div key={chk.id} className={cn("flex items-center gap-3 p-4 rounded-2xl border group/chk transition-all", chk.completed ? "bg-green-50/20 border-green-100" : "bg-white border-slate-100 shadow-sm")}>
                              <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklistItem(selectedOperationalContract!.id, idx, chk.id)} />
                              <div className="flex-1">
                                <p className={cn("text-[10px] font-black uppercase leading-tight", chk.completed && "line-through text-slate-400")}>{chk.label}</p>
                                {chk.completed && chk.completedAt && (
                                  <p className="text-[7px] font-bold text-green-600 uppercase mt-0.5">OK il {chk.completedAt}</p>
                                )}
                              </div>
                              <div className="flex gap-0.5 opacity-0 group-hover/chk:opacity-100 transition-opacity">
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, idx, chkIdx, 'up')}><ChevronUp className="h-3 w-3" /></Button>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, idx, chkIdx, 'down')}><ChevronDown className="h-3 w-3" /></Button>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleRemoveCheckItem(selectedOperationalContract!.id, idx, chk.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0">
              <Button variant="outline" onClick={() => setViewingOperationalId(null)} className="font-bold rounded-2xl h-12 px-10">Chiudi Lavorazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Selezione Template Checklist */}
        <Dialog open={isTemplateModalOpen} onOpenChange={(open) => { setIsTemplateModalOpen(open); if(!open) { setTargetTemplateContractId(null); setTargetTemplateItemIdx(null); } }}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <DialogTitle className="text-2xl font-black uppercase flex items-center gap-3"><ListTodo className="h-8 w-8 text-primary" /> Seleziona Template</DialogTitle>
              <DialogDescription className="font-bold text-[10px] uppercase text-primary">Scegli una checklist predefinita da importare</DialogDescription>
            </DialogHeader>
            <div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto">
              {checklistTemplates.map(tpl => (
                <Card key={tpl.id} className="p-5 rounded-2xl border-2 border-transparent bg-slate-50/50 hover:bg-white hover:border-primary/20 hover:shadow-md transition-all cursor-pointer group" onClick={() => handleImportChecklistTemplate(tpl)}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-black uppercase text-sm text-slate-800">{tpl.name}</h4>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">{tpl.items.length} voci incluse</p>
                    </div>
                    <Plus className="h-5 w-5 text-slate-300 group-hover:text-primary transition-colors" />
                  </div>
                </Card>
              ))}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end">
              <Button variant="ghost" onClick={() => setIsTemplateModalOpen(false)} className="font-bold">Annulla</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Sospensione */}
        <Dialog open={isSuspensionModalOpen} onOpenChange={setIsSuspensionModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 bg-amber-50 border-b border-amber-100">
              <div className="flex items-center gap-4"><div className="p-3 bg-amber-100 text-amber-600 rounded-2xl shadow-sm"><AlertTriangle className="h-8 w-8" /></div><div><DialogTitle className="text-xl font-black text-amber-900">Blocco Lavorazione</DialogTitle></div></div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Descrivi l'impedimento tecnico *</Label>
                <Textarea placeholder="Indica il motivo della sospensione (es. mancano dati corsisti, planimetria non leggibile...)" className="min-h-[150px] rounded-2xl border-slate-200 bg-slate-50 font-medium" value={suspensionData || ""} onChange={e=>setSuspensionReason(e.target.value)} />
              </div>
            </div>
            <DialogFooter className="p-8 bg-slate-50 border-t flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={()=>{setIsSuspensionModalOpen(false); setTargetSuspensionContractId(null);}} className="font-bold">Annulla</Button>
              <Button onClick={handleConfirmSuspension} disabled={!suspensionData.trim()} className="bg-amber-600 hover:bg-amber-700 text-white font-black px-10 rounded-xl shadow-lg h-12">Invia Segnalazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Gestione Incassi */}
        <Dialog open={!!viewingPaymentsId} onOpenChange={(open) => !open && setViewingPaymentsId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-green-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg">
                  <Banknote className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Gestione Finanziaria {selectedPaymentContract?.id}</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-green-600 mt-1">Monitoraggio incassi e piano rateale</p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-50/30">
              <div className="p-10 space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card className="p-6 bg-white border-none shadow-sm rounded-3xl">
                    <p className="text-[10px] font-black uppercase text-slate-400 mb-1">Totale Contratto (Lordo)</p>
                    <p className="text-2xl font-black text-slate-800">€{paymentStats.total.toLocaleString('it-IT')}</p>
                  </Card>
                  <Card className="p-6 bg-green-50 border-none shadow-sm rounded-3xl">
                    <p className="text-[10px] font-black uppercase text-green-600 mb-1">Totale Incassato</p>
                    <p className="text-2xl font-black text-green-700">€{paymentStats.paid.toLocaleString('it-IT')}</p>
                  </Card>
                  <Card className="p-6 bg-primary/5 border-none shadow-sm rounded-3xl">
                    <p className="text-[10px] font-black uppercase text-primary mb-1">Residuo da Incassare</p>
                    <p className="text-2xl font-black text-primary">€{paymentStats.residual.toLocaleString('it-IT')}</p>
                  </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                  <div className="space-y-6">
                    <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 border-b pb-3">
                      <Wallet className="h-5 w-5 text-green-600" /> Storico Incassi e Registrazione
                    </h4>
                    
                    {isAdminOrOffice && (
                      <Card className="p-6 rounded-[2rem] bg-white border-none shadow-md space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase ml-1">Importo (€)</Label>
                            <input 
                              type="number" 
                              step="0.01" 
                              value={newPaymentAmount} 
                              onChange={e=>setNewPaymentAmount(e.target.value)} 
                              className="w-full h-11 px-3 rounded-xl bg-slate-50 border-none shadow-inner font-black text-green-600" 
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase ml-1">Data</Label>
                            <input 
                              type="date" 
                              value={newPaymentDate} 
                              onChange={e=>setNewPaymentDate(e.target.value)} 
                              className="w-full h-11 px-3 rounded-xl bg-slate-50 border-none shadow-inner" 
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase ml-1">Metodo</Label>
                          <Select value={newPaymentMethod} onValueChange={setNewPaymentMethod}>
                            <SelectTrigger className="h-11 rounded-xl font-bold uppercase text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="bonifico">Bonifico Bancario</SelectItem>
                              <SelectItem value="assegno">Assegno</SelectItem>
                              <SelectItem value="contanti">Contanti</SelectItem>
                              <SelectItem value="carta">Carta di Credito</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase ml-1">Note Incasso</Label>
                          <Input value={newPaymentNote} onChange={e=>setNewPaymentNote(e.target.value)} placeholder="es. Saldo fattura..." className="h-11 rounded-xl bg-slate-50" />
                        </div>
                        <Button onClick={handleAddPaymentEntry} disabled={!newPaymentAmount} className="w-full h-12 bg-green-600 hover:bg-green-700 text-white font-black rounded-xl gap-2 shadow-lg">
                          <Plus className="h-5 w-5" /> Registra Pagamento
                        </Button>
                      </Card>
                    )}

                    <div className="space-y-3">
                      <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Storico Movimenti</h5>
                      <div className="space-y-2">
                        {selectedPaymentContract?.initialPayment && selectedPaymentContract.initialPayment > 0 && (
                          <div className="flex items-center justify-between p-4 bg-green-50/50 rounded-2xl border border-green-100 shadow-sm">
                            <div>
                              <p className="text-xs font-black text-green-700 uppercase">€{selectedPaymentContract.initialPayment.toLocaleString('it-IT')} - Acconto alla stipula</p>
                              <p className="text-[9px] font-bold text-slate-400">{selectedPaymentContract.startDate}</p>
                            </div>
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          </div>
                        )}
                        {selectedPaymentContract?.payments?.map(p => (
                          <div key={p.id} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm group">
                            <div>
                              <p className="text-xs font-black text-slate-700 uppercase">€{p.amount.toLocaleString('it-IT')} - {p.method}</p>
                              <p className="text-[9px] font-bold text-slate-400">{p.date} {p.note && `• ${p.note}`}</p>
                            </div>
                            {isAdminOrOffice && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemovePaymentEntry(p.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between border-b pb-3">
                      <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2">
                        <CalendarDays className="h-5 w-5 text-green-600" /> Piano di Ammortamento
                      </h4>
                      {isAdminOrOffice && (
                        <Button variant="ghost" size="sm" className="h-8 text-[10px] font-black uppercase text-green-600 hover:bg-green-50" onClick={handleAddInstallment}>
                          <Plus className="h-3.5 w-3.5 mr-1.5" /> Aggiungi Rata
                        </Button>
                      )}
                    </div>
                    <div className="space-y-4">
                      {selectedPaymentContract?.installments?.map((inst, idx) => (
                        <Card key={idx} className={cn("p-5 rounded-[1.5rem] border-2 transition-all group", inst.paid ? "bg-green-50/50 border-green-200" : "bg-white border-transparent shadow-sm")}>
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                              <Checkbox checked={inst.paid} onCheckedChange={() => isAdminOrOffice && handleToggleInstallmentPaid(idx)} disabled={!isAdminOrOffice} />
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                  <Label className="text-[8px] font-black uppercase text-slate-400">Scadenza</Label>
                                  <Input type="text" value={inst.date} onChange={e => handleUpdateInstallment(idx, { date: e.target.value })} disabled={!isAdminOrOffice} className="h-8 w-28 text-[10px] font-bold p-2 bg-slate-50 border-none" />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-[8px] font-black uppercase text-slate-400">Importo (€)</Label>
                                  <Input type="number" step="0.01" value={inst.amount} onChange={e => handleUpdateInstallment(idx, { amount: parseFloat(e.target.value)||0 })} disabled={!isAdminOrOffice} className="h-8 w-24 text-[10px] font-black p-2 bg-slate-50 border-none text-green-600" />
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              {inst.paid && (
                                <div className="text-right">
                                  <p className="text-[8px] font-black text-green-600 uppercase">Incassata il</p>
                                  <p className="text-[10px] font-bold text-slate-600">{inst.paidDate}</p>
                                </div>
                              )}
                              {isAdminOrOffice && (
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemoveInstallment(idx)}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0">
              <Button variant="outline" onClick={() => setViewingPaymentsId(null)} className="font-bold rounded-2xl h-12 px-10">Chiudi Gestione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Visualizzazione Contratto */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">{selectedViewContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1 tracking-widest">Dettaglio Pratica Contrattuale</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintContract}>
                    <Printer className="h-4 w-4" /> Stampa Contratto
                  </Button>
                  <Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px] flex items-center shadow-sm", selectedViewContract?.status === 'active' ? "bg-green-600" : "bg-slate-400")}>{selectedViewContract?.status}</Badge>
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
                            <p className="font-black text-lg text-slate-800 uppercase">{selectedViewClient?.name}</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase">{selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">P.IVA: {selectedViewClient?.vatNumber}</p>
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline Pratica</h4>
                          <div className="grid grid-cols-1 gap-4">
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Data di Stipula</p><p className="font-bold text-xs">{selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p></div>
                            <div>
                              <p className="text-[9px] font-black text-primary uppercase">Scadenza Tecnica Lavorazione</p>
                              <p className="font-black text-xs text-red-600">{selectedViewContract?.technicalDeadline ? format(parseISO(selectedViewContract.technicalDeadline), 'dd-MM-yyyy') : 'NON DEFINITA'}</p>
                            </div>
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Creato Da</p><p className="font-bold text-xs uppercase text-primary">{allUsers.find(u=>u.id===selectedViewContract?.createdBy)?.name}</p></div>
                          </div>
                        </Card>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <div className="flex items-center justify-between border-b pb-2">
                            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><MessageSquare className="h-3 w-3" /> Note Comunicazioni Ufficio</h4>
                            {isAdminOrOffice ? (
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-6 text-[8px] font-black uppercase text-primary gap-1"
                                onClick={handleSaveDetailNotes}
                                disabled={isSavingNotes}
                              >
                                {isSavingNotes ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                                Salva Note
                              </Button>
                            ) : (
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="h-6 rounded-lg font-black text-[8px] uppercase gap-1 border-blue-600 text-blue-600 bg-blue-50/50"
                                onClick={() => setIsIntegrationModalOpen(true)}
                              >
                                <RefreshCw className="h-2.5 w-2.5" /> Aggiungi Integrazione
                              </Button>
                            )}
                          </div>
                          <div className="space-y-4">
                            {isAdminOrOffice ? (
                              <Textarea 
                                className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner text-xs font-medium p-4"
                                value={detailOfficeNotes}
                                onChange={(e) => setDetailOfficeNotes(e.target.value)}
                                placeholder="Inserisci qui le comunicazioni per l'ufficio..."
                              />
                            ) : (
                              <div className="p-4 bg-slate-50 rounded-2xl border border-dashed text-xs font-medium text-slate-600 italic whitespace-pre-wrap">
                                {selectedViewContract?.officeNotes || "Nessuna nota aggiuntiva acquisita."}
                              </div>
                            )}

                            {selectedViewContract?.integrations && selectedViewContract.integrations.length > 0 && (
                              <div className="space-y-3 mt-4">
                                <p className="text-[9px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2">
                                  <RefreshCw className="h-3 w-3" /> Integrazioni Consulente
                                </p>
                                {selectedViewContract.integrations.map((int) => (
                                  <div key={int.id} className="p-4 bg-blue-50/30 rounded-2xl border border-blue-100/50 space-y-2 group/int">
                                    <div className="flex justify-between items-center">
                                      <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-black text-blue-700 uppercase">{int.authorName}</span>
                                        <span className="text-[8px] font-bold text-slate-400">{int.createdAt}</span>
                                      </div>
                                      {isAdminOrOffice && (
                                        <div className="flex gap-1 opacity-0 group-hover/int:opacity-100 transition-opacity">
                                          <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-6 w-6 text-blue-600 hover:bg-blue-100"
                                            onClick={() => { setEditingIntegrationId(int.id); setEditIntegrationMessage(int.message); }}
                                          >
                                            <Edit2 className="h-3 w-3" />
                                          </Button>
                                          <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-6 w-6 text-destructive hover:bg-red-100"
                                            onClick={() => handleDeleteIntegration(int.id)}
                                          >
                                            <Trash2 className="h-3 w-3" />
                                          </Button>
                                        </div>
                                      )}
                                    </div>
                                    {editingIntegrationId === int.id ? (
                                      <div className="space-y-2 pt-1 animate-in fade-in slide-in-from-top-1">
                                        <Textarea 
                                          className="min-h-[80px] text-xs bg-white"
                                          value={editIntegrationMessage}
                                          onChange={e => setEditIntegrationMessage(e.target.value)}
                                        />
                                        <div className="flex justify-end gap-2">
                                          <Button variant="ghost" size="sm" className="h-7 text-[9px] uppercase font-bold" onClick={() => setEditingIntegrationId(null)}>Annulla</Button>
                                          <Button size="sm" className="h-7 text-[9px] uppercase font-black" onClick={() => handleUpdateIntegration(int.id)}>Salva</Button>
                                        </div>
                                      </div>
                                    ) : (
                                      <p className="text-xs font-medium text-slate-700 italic">"{int.message}"</p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                            
                            {selectedViewContract?.resolutions && selectedViewContract.resolutions.length > 0 && (
                              <div className="space-y-3 mt-4">
                                <p className="text-[9px] font-black uppercase text-green-700 tracking-widest flex items-center gap-2">
                                  <PlayCircle className="h-3 w-3" /> Risoluzioni Sospensioni
                                </p>
                                {selectedViewContract.resolutions.map((res) => (
                                  <div key={res.id} className="p-4 bg-green-50/30 rounded-2xl border border-green-100/50 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[10px] font-black text-green-700 uppercase">{res.authorName}</span>
                                      <span className="text-[8px] font-bold text-slate-400">{res.createdAt}</span>
                                    </div>
                                    <p className="text-xs font-medium text-slate-700 italic">"{res.message}"</p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <div className="flex items-center justify-between border-b pb-2">
                            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><Paperclip className="h-3 w-3" /> Documenti Allegati</h4>
                            {isAdminOrOffice && (
                              <>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="h-6 rounded-lg font-black text-[8px] uppercase gap-1 border-primary text-primary"
                                  onClick={() => detailAttachmentInputRef.current?.click()}
                                  disabled={isUploadingAttachment}
                                >
                                  {isUploadingAttachment ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <Upload className="h-2.5 w-2.5" />}
                                  Aggiungi
                                </Button>
                                <input type="file" className="hidden" ref={detailAttachmentInputRef} onChange={handleUploadDetailAttachment} />
                              </>
                            )}
                          </div>
                          <div className="space-y-6">
                            <div className="space-y-2">
                              {selectedViewContract?.attachments && selectedViewContract.attachments.length > 0 ? (
                                selectedViewContract.attachments.map((file, i) => (
                                  <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors group">
                                    <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => file.url && window.open(file.url, '_blank')}>
                                      <div className="p-2 bg-white rounded-lg border text-primary shadow-sm">
                                        <FileText className="h-4 w-4" />
                                      </div>
                                      <div className="flex flex-col">
                                        <span className="text-xs font-bold text-slate-700 truncate max-w-[180px]">{file.name}</span>
                                        <span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span>
                                      </div>
                                    </div>
                                    <div className="flex gap-1">
                                      <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => file.url && window.open(file.url, '_blank')}><Download className="h-4 w-4" /></Button>
                                      {isAdminOrOffice && (
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => handleRemoveDetailAttachment(i)}><Trash2 className="h-4 w-4" /></Button>
                                      )}
                                    </div>
                                  </div>
                                ))
                              ) : (
                                <p className="text-[10px] italic text-muted-foreground text-center py-4">Nessun allegato presente.</p>
                              )}
                            </div>

                            {selectedViewContract?.integrations?.some(int => int.attachments && int.attachments.length > 0) && (
                              <div className="space-y-3 mt-4">
                                <p className="text-[9px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2">
                                  <RefreshCw className="h-3 w-3" /> Documenti Integrativi
                                </p>
                                <div className="space-y-2">
                                  {selectedViewContract.integrations.flatMap(int => (int.attachments || []).map(file => ({ ...file, integrationId: int.id, createdAt: int.createdAt }))).map((file, i) => (
                                    <div key={i} className="flex items-center justify-between p-3 bg-blue-50/30 rounded-xl hover:bg-blue-100/30 transition-colors group">
                                      <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => window.open(file.url, '_blank')}>
                                        <div className="p-2 bg-white rounded-lg border text-blue-600 shadow-sm">
                                          <FileText className="h-4 w-4" />
                                        </div>
                                        <div className="flex flex-col">
                                          <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span>
                                          <span className="text-[9px] font-black text-slate-400 uppercase">Aggiunto il {file.createdAt}</span>
                                        </div>
                                      </div>
                                      <div className="flex gap-1">
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => window.open(file.url, '_blank')}><Download className="h-4 w-4" /></Button>
                                        {isAdminOrOffice && (
                                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => handleDeleteIntegrationAttachment(file.integrationId, file.url)}><Trash2 className="h-4 w-4" /></Button>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {selectedViewContract?.resolutions?.some(res => res.files && res.files.length > 0) && (
                              <div className="space-y-3 mt-4">
                                <p className="text-[9px] font-black uppercase text-green-700 tracking-widest flex items-center gap-2">
                                  <PlayCircle className="h-3 w-3" /> Documenti post-sospensione
                                </p>
                                <div className="space-y-2">
                                  {selectedViewContract.resolutions.flatMap(res => res.files).map((file, i) => (
                                    <div key={i} className="flex items-center justify-between p-3 bg-green-50/30 rounded-xl hover:bg-green-100/30 transition-colors group cursor-pointer" onClick={() => window.open(file.url, '_blank')}>
                                      <div className="flex items-center gap-3">
                                        <div className="p-2 bg-white rounded-lg border text-green-700 shadow-sm">
                                          <FileText className="h-4 w-4" />
                                        </div>
                                        <div className="flex flex-col">
                                          <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span>
                                          <span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span>
                                        </div>
                                      </div>
                                      <Download className="h-4 w-4 text-slate-400 group-hover:text-green-700" />
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </Card>
                      </div>

                      <div className="space-y-6">
                        <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 px-2"><Layers className="h-4 w-4 text-primary" /> Prestazioni e Partecipanti</h4>
                        {selectedViewContract?.items?.map((item, idx) => (
                          <Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden">
                            <div className="p-6 bg-slate-50/50 flex items-center justify-between border-b">
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-black text-sm text-slate-800 uppercase">{item.name}</p>
                                  <Badge variant="outline" className="w-fit text-[7px] font-black uppercase h-4 px-1">{item.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                                </div>
                                <p className="text-[9px] font-bold text-muted-foreground uppercase">Quantità: {item.qty} • Prezzo: €{item.price.toLocaleString('it-IT')}</p>
                              </div>
                              <Badge variant="outline" className="font-black text-[9px] uppercase">{item.status}</Badge>
                            </div>
                            {item.trainees && item.trainees.length > 0 && (
                              <div className="p-6 space-y-4">
                                <p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Elenco Corsisti ({item.trainees.length})</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {item.trainees.map((t, tIdx) => (
                                    <div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-1 border border-slate-100">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                          <span className="font-black text-xs text-slate-700 uppercase">{t.name}</span>
                                          <Badge variant="outline" className="w-fit text-[7px] h-3.5 px-1 uppercase bg-white">{t.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                                        </div>
                                        {t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}
                                      </div>
                                      <div className="grid grid-cols-2 gap-2 text-[9px] font-bold text-slate-500 uppercase"><span>Mansione: {t.jobRole || 'N/D'}</span><span className="text-right">{t.birthPlace}, {t.birthDate ? format(parseISO(t.birthDate), 'dd-MM-yyyy') : '—'}</span></div>
                                      <div className="pt-1 mt-1 border-t border-slate-200 flex items-center gap-3">{t.email && <span className="text-[9px] flex items-center gap-1 lowercase"><Mail className="h-2.5 w-2.5" /> {t.email}</span>}{t.phone && <span className="text-[9px] flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {t.phone}</span>}</div>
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
                            {currentLogo && <img src={currentLogo} alt="Logo" width="160" className="mb-4 object-contain" />}
                            <h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings.name}</h2>
                            <div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">
                              Sede Legale: {companySettings.legalAddress} {companySettings.zip} {companySettings.city} ({companySettings.province})<br />
                              P.IVA {companySettings.vatNumber} - Numero Verde {companySettings.phone}<br />
                              Email: {companySettings.email} - Web: {companySettings.website}
                            </div>
                          </div>
                          <div className="text-right space-y-1">
                            <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Contratto Servizi</h1>
                            <p className="text-sm font-black text-primary uppercase tracking-widest">Protocollo: {selectedViewContract?.id}</p>
                            <p className="text-[10px] font-bold text-slate-400">Data Sottoscrizione: {selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-12 mb-12">
                          <div className="space-y-3">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3>
                            <div className="space-y-1">
                              <p className="text-lg font-black text-slate-800 uppercase">{selectedViewClient?.name}</p>
                              <p className="text-[10px] font-medium text-slate-600">Sede Operativa: {selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p>
                              <p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {selectedViewClient?.vatNumber}</p>
                              <p className="text-[10px] font-medium text-slate-600">Email: {selectedViewClient?.email}</p>
                            </div>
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
                                  <p className="text-[10px] font-medium text-slate-500 mt-1">{companySettings.name}</p>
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
                                  const billableQty = item.trainees && item.trainees.length > 0 ? item.trainees.filter(t => !t.isFree).length : item.qty;
                                  const adjType = selectedViewContract.adjustmentType || 'none';
                                  const adjPerc = selectedViewContract.adjustmentPercentage || 0;
                                  const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                                  const itemAdjustedTotal = (item.price * billableQty) * adjFactor;

                                  return (
                                    <TableRow key={idx} className="border-b border-slate-100" style={{ pageBreakInside: 'avoid' }}>
                                      <TableCell className="py-4">
                                        <div className="flex items-center gap-2 mb-1">
                                          <p className="font-black text-[11px] uppercase text-slate-800 leading-tight">{item.name}</p>
                                          <Badge variant="outline" className="w-fit text-[7px] font-black uppercase border-slate-200">{item.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                                        </div>
                                        <p className="text-[8px] text-primary font-bold uppercase">{serviceInfo?.category} • {serviceInfo?.subcategory}</p>
                                      </TableCell>
                                      <TableCell className="text-center font-bold text-xs">{item.qty}</TableCell>
                                      <TableCell className="text-right font-medium text-xs">€{item.price.toLocaleString('it-IT')}</TableCell>
                                      <TableCell className="text-right font-black text-primary text-xs pr-6">€{itemAdjustedTotal.toLocaleString('it-IT')}</TableCell>
                                    </TableRow>
                                  );
                                })}
                              </TableBody>
                            </Table>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-8 mb-16" style={{ pageBreakInside: 'avoid' }}>
                          <div className="space-y-4">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Modalità di Pagamento</h3>
                            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 shadow-inner">
                              <p className="text-[10px] font-black uppercase text-slate-700">{selectedViewContract?.paymentMethod?.replace('_', ' ')}</p>
                              {selectedViewContract?.paymentMethod === 'bonifico' && (
                                <div className="mt-2 space-y-1">
                                  <p className="text-[9px] text-slate-500 font-bold uppercase">Coordinate Bancarie {companySettings.name}</p>
                                  <p className="text-xs font-mono font-bold text-primary">{companySettings.iban}</p>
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
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                              <span>Totale Servizi (Imponibile)</span>
                              <span>€{selectedViewContract?.value?.toLocaleString('it-IT')}</span>
                            </div>
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                              <span>IVA Totale</span>
                              <span>
                                {(() => {
                                  const adjType = selectedViewContract?.adjustmentType || 'none';
                                  const adjPerc = selectedViewContract?.adjustmentPercentage || 0;
                                  const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                                  const vats = (selectedViewContract?.items || []).reduce((acc, it) => {
                                    const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : it.qty;
                                    const itemTaxable = (it.price * billableCount) * adjFactor;
                                    return acc + (itemTaxable * (it.taxRate || 0) / 100);
                                  }, 0);
                                  return `€${vats.toLocaleString('it-IT')}`;
                                })()}
                              </span>
                            </div>
                            <div className="h-px bg-slate-200 my-2"></div>
                            <div className="flex justify-between text-lg font-black text-primary">
                              <span>TOTALE CONTRATTO</span>
                              <span>
                                {(() => {
                                  const taxable = selectedViewContract?.value || 0;
                                  const adjType = selectedViewContract?.adjustmentType || 'none';
                                  const adjPerc = selectedViewContract?.adjustmentPercentage || 0;
                                  const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                                  const vats = (selectedViewContract?.items || []).reduce((acc, it) => {
                                    const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : it.qty;
                                    const itemTaxable = (it.price * billableCount) * adjFactor;
                                    return acc + (itemTaxable * (it.taxRate || 0) / 100);
                                  }, 0);
                                  return `€${(taxable + vats).toLocaleString('it-IT')}`;
                                })()}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200" style={{ pageBreakInside: 'avoid' }}>
                          <div className="flex-1">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest text-center">Il Committente (Sottoscrizione Digitale)</p>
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
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">Per Accettazione {companySettings.name}</p>
                            <p className="text-sm font-black text-slate-800 uppercase">{allUsers.find(u => u.id === selectedViewContract?.createdBy)?.name}</p>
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
                              <div key={sIdx} className="mb-10 space-y-4" style={{ pageBreakInside: 'avoid' }}>
                                <div className="p-3 bg-slate-50 border-l-4 border-primary">
                                  <div className="flex items-center gap-3">
                                    <p className="text-[9px] font-black uppercase text-primary">Servizio Formativo</p>
                                    <Badge variant="outline" className="w-fit text-[7px] font-black uppercase h-4 px-1 bg-white">{item.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                                  </div>
                                  <p className="text-sm font-black text-slate-800 uppercase">{item.name}</p>
                                </div>
                                <Table className="border rounded-xl">
                                  <TableHeader className="bg-slate-100">
                                    <TableRow>
                                      <TableHead className="font-black text-[8px] uppercase">Nominativo</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Tipo</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Luogo e Data Nascita</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Mansione</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Contatti</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {item.trainees?.map((t, tIdx) => (
                                      <TableRow key={tIdx} className="border-b border-slate-100">
                                        <TableCell className="font-black text-[10px] uppercase py-3">{t.name} {t.isFree && <span className="ml-2 text-[7px] text-green-600">(OMAGGIO)</span>}</TableCell>
                                        <TableCell><Badge variant="outline" className="w-fit text-[7px] font-black uppercase">{t.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge></TableCell>
                                        <TableCell className="text-[9px] font-medium text-slate-600 uppercase">{t.birthPlace}, {t.birthDate ? format(parseISO(t.birthDate), 'dd-MM-yyyy') : '—'}</TableCell>
                                        <TableCell className="text-[9px] font-bold text-slate-700 uppercase">{t.jobRole}</TableCell>
                                        <TableCell>
                                          <div className="flex flex-col text-[8px] text-slate-500 gap-0.5">
                                            <span className="flex items-center gap-1 lowercase"><Mail className="h-2.5 w-2.5" /> {t.email}</span>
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

        {/* Modal Integrazione (Consulente/Capo Area) */}
        <Dialog open={isIntegrationModalOpen} onOpenChange={setIsIntegrationModalOpen}>
          <DialogContent className="sm:max-w-[650px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-blue-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg">
                  <RefreshCw className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black">Integrazione Pratica</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-blue-600 mt-1">
                    Protocollo: {selectedViewContract?.id} • Aggiungi Indicazioni
                  </p>
                </div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Indicazioni Integrative per la Lavorazione *</Label>
                <Textarea 
                  placeholder="Descrivi qui i chiarimenti richiesti o nuove istruzioni tecniche per l'ufficio..."
                  className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner p-4 font-medium"
                  value={integrationMessage}
                  onChange={e => setIntegrationMessage(e.target.value)}
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Documentazione Integrativa</Label>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-8 rounded-lg font-black text-[9px] uppercase border-primary text-primary gap-2"
                    onClick={() => integrationFileInputRef.current?.click()}
                  >
                    <Upload className="h-3 w-3" /> Aggiungi File
                  </Button>
                  <input 
                    type="file" 
                    multiple 
                    className="hidden" 
                    ref={integrationFileInputRef} 
                    onChange={handleIntegrationFileChange}
                  />
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {integrationFiles.map((f, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-primary" />
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-700 truncate max-w-[200px]">{f.name}</span>
                          <span className="text-[9px] font-black text-slate-400 uppercase">{f.size}</span>
                        </div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7 text-destructive"
                        onClick={() => setIntegrationFiles(prev => prev.filter((_, idx) => idx !== i))}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" onClick={() => setIsIntegrationModalOpen(false)} className="font-bold rounded-xl h-12 px-8">Annulla</Button>
              <Button 
                onClick={handleSaveIntegration} 
                disabled={!integrationMessage.trim() || isSavingIntegration}
                className="font-black px-12 rounded-xl h-14 bg-blue-600 text-white shadow-lg shadow-blue-200 gap-2"
              >
                {isSavingIntegration ? <Loader2 className="h-5 w-5 animate-spin" /> : <RefreshCw className="h-5 w-5" />}
                Salva Integrazione
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODALE GESTIONE LAVORAZIONE (OPERATIVA) */}
        <Dialog open={!!viewingOperationalId} onOpenChange={(open) => !open && setViewingOperationalId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg">
                  <ListTodo className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Lavorazione Pratica {selectedOperationalContract?.id}</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-blue-600 mt-1">Gestione checklist e avanzamento operativo</p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-50/30">
              <div className="p-10 space-y-12">
                
                {/* Sezione Assegnazione Team */}
                <div className="max-w-5xl animate-in slide-in-from-top-2">
                  <Card className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden">
                    <CardHeader className="bg-slate-50/80 border-b py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-600 text-white rounded-xl shadow-sm"><Users className="h-5 w-5" /></div>
                        <div>
                          <CardTitle className="text-sm font-black uppercase tracking-tight">Assegnazione Team Operativo</CardTitle>
                          <CardDescription className="text-[10px] font-bold uppercase">Membri incaricati della pratica</CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {allUsers.filter(u => u.role === 'ufficio' || u.role === 'superadmin').map(u => (
                          <div 
                            key={u.id} 
                            className={cn(
                              "flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer hover:bg-slate-50",
                              (selectedOperationalContract?.globalAssignedToIds || []).includes(u.id) ? "border-blue-600 bg-blue-50 ring-1 ring-blue-100" : "border-slate-100"
                            )}
                            onClick={() => toggleAssignment(selectedOperationalContract!.id, u.id)}
                          >
                            <Checkbox checked={(selectedOperationalContract?.globalAssignedToIds || []).includes(u.id)} onCheckedChange={() => toggleAssignment(selectedOperationalContract!.id, u.id)} />
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs font-black text-slate-700 uppercase truncate">{u.name}</span>
                              <span className="text-[8px] font-bold text-muted-foreground uppercase">{u.role}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Separator />

                {/* Checklist Globale */}
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b pb-3">
                    <h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><ShieldCheck className="h-4 w-4" /> Checklist Amministrativa Globale</h4>
                    <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-primary" onClick={() => { setTargetTemplateContractId(selectedOperationalContract!.id); setTargetTemplateItemIdx('global'); setIsTemplateModalOpen(true); }}><FolderPlus className="h-3 w-3 mr-1" /> Importa Template</Button>
                  </div>
                  <div className="space-y-3">
                    <div className="flex gap-2 max-w-2xl">
                      <Input placeholder="Nuovo compito..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedOperationalContract?.id}-global`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedOperationalContract?.id}-global`]: e.target.value })} />
                      <Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(selectedOperationalContract!.id, 'global')}><Plus className="h-4 w-4" /></Button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {selectedOperationalContract?.globalChecklist?.map((item, cIdx) => (
                        <div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all shadow-sm group", item.completed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100")}>
                          <Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(selectedOperationalContract!.id, 'global', item.id)} />
                          <div className="flex-1">
                            <p className={cn("text-xs font-bold uppercase", item.completed && "line-through text-slate-400")}>{item.label}</p>
                            {item.completed && item.completedAt && (
                              <p className="text-[8px] font-black text-green-600 uppercase mt-0.5">{item.completedBy} • {item.completedAt}</p>
                            )}
                          </div>
                          <div className="flex gap-1 opacity-0 group-hover/opacity-100 transition-opacity">
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, 'global', cIdx, 'up')}><ChevronUp className="h-3 w-3" /></Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, 'global', cIdx, 'down')}><ChevronDown className="h-3 w-3" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveCheckItem(selectedOperationalContract!.id, 'global', item.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Checklist per Servizio */}
                <div className="space-y-8">
                  <h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest px-2">Checklist Tecniche per Prestazione</h4>
                  {selectedOperationalContract?.items?.map((item, idx) => (
                    <Card key={idx} className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden group/item border-l-4 border-l-blue-600/30">
                      <div className="p-6 bg-slate-50/80 border-b flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="p-2.5 bg-white rounded-xl border text-blue-600 shadow-sm"><Briefcase className="h-5 w-5" /></div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-black uppercase text-slate-800 leading-none">{item.name}</span>
                              <Badge variant="outline" className="w-fit text-[8px] font-black uppercase h-4 px-1">{item.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                            </div>
                            <div className="flex gap-2 mt-1">
                              <Button variant="ghost" size="sm" className="h-6 text-[8px] font-black uppercase text-blue-600 p-0" onClick={() => { setTargetTemplateContractId(selectedOperationalContract!.id); setTargetTemplateItemIdx(idx); setIsTemplateModalOpen(true); }}>
                                <FolderPlus className="h-2.5 w-2.5 mr-1" /> Importa Template Tecnico
                              </Button>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          {getStatusBadge(item.status || 'pending')}
                          <Select value={item.status} onValueChange={(v) => {
                            if (v === 'suspended') { 
                              setTargetSuspensionContractId(selectedOperationalContract!.id); 
                              setTargetSuspensionItemIdx(idx); 
                              setIsSuspensionModalOpen(true); 
                            } else {
                              const next = JSON.parse(JSON.stringify(selectedOperationalContract!.items));
                              next[idx].status = v;
                              updateJob(selectedOperationalContract!.id, { items: next });
                            }
                          }}>
                            <SelectTrigger className="h-9 w-32 text-[10px] font-black uppercase rounded-xl"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">In attesa</SelectItem>
                              <SelectItem value="in_progress">In corso</SelectItem>
                              <SelectItem value="completed">Eseguito</SelectItem>
                              <SelectItem value="suspended">Sospeso</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      
                      {item.status === 'suspended' && item.suspensionInfo && (
                        <div className="px-8 py-4 bg-orange-50/50 border-b border-orange-100 flex items-start gap-4">
                          <div className="p-2 bg-white rounded-xl shadow-sm text-orange-600 border border-orange-100">
                            <AlertTriangle className="h-5 w-5" />
                          </div>
                          <div className="space-y-1">
                            <p className="text-[10px] font-black uppercase text-orange-700 tracking-widest">Servizio Sospeso</p>
                            <p className="text-sm font-bold text-orange-900 leading-tight italic">"{item.suspensionInfo.reason}"</p>
                            <p className="text-[8px] font-black text-orange-400 uppercase mt-1">Segnalata il {item.suspensionInfo.date}</p>
                          </div>
                        </div>
                      )}

                      <div className="p-8 space-y-4">
                        <div className="flex gap-2 max-w-xl mb-4">
                          <Input placeholder="Nuovo compito tecnico..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedOperationalContract?.id}-${idx}`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedOperationalContract?.id}-${idx}`]: e.target.value })} />
                          <Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(selectedOperationalContract!.id, idx)}><Plus className="h-4 w-4" /></Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {item.operationalChecklist?.map((chk, chkIdx) => (
                            <div key={chk.id} className={cn("flex items-center gap-3 p-4 rounded-2xl border group/chk transition-all", chk.completed ? "bg-green-50/20 border-green-100" : "bg-white border-slate-100 shadow-sm")}>
                              <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklistItem(selectedOperationalContract!.id, idx, chk.id)} />
                              <div className="flex-1">
                                <p className={cn("text-[10px] font-black uppercase leading-tight", chk.completed && "line-through text-slate-400")}>{chk.label}</p>
                                {chk.completed && chk.completedAt && (
                                  <p className="text-[7px] font-bold text-green-600 uppercase mt-0.5">OK il {chk.completedAt}</p>
                                )}
                              </div>
                              <div className="flex gap-0.5 opacity-0 group-hover/chk:opacity-100 transition-opacity">
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, idx, chkIdx, 'up')}><ChevronUp className="h-3 w-3" /></Button>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, idx, chkIdx, 'down')}><ChevronDown className="h-3 w-3" /></Button>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleRemoveCheckItem(selectedOperationalContract!.id, idx, chk.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0">
              <Button variant="outline" onClick={() => setViewingOperationalId(null)} className="font-bold rounded-2xl h-12 px-10">Chiudi Lavorazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Selezione Template Checklist */}
        <Dialog open={isTemplateModalOpen} onOpenChange={(open) => { setIsTemplateModalOpen(open); if(!open) { setTargetTemplateContractId(null); setTargetTemplateItemIdx(null); } }}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <DialogTitle className="text-2xl font-black uppercase flex items-center gap-3"><ListTodo className="h-8 w-8 text-primary" /> Seleziona Template</DialogTitle>
              <DialogDescription className="font-bold text-[10px] uppercase text-primary">Scegli una checklist predefinita da importare</DialogDescription>
            </DialogHeader>
            <div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto">
              {checklistTemplates.map(tpl => (
                <Card key={tpl.id} className="p-5 rounded-2xl border-2 border-transparent bg-slate-50/50 hover:bg-white hover:border-primary/20 hover:shadow-md transition-all cursor-pointer group" onClick={() => handleImportChecklistTemplate(tpl)}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-black uppercase text-sm text-slate-800">{tpl.name}</h4>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">{tpl.items.length} voci incluse</p>
                    </div>
                    <Plus className="h-5 w-5 text-slate-300 group-hover:text-primary transition-colors" />
                  </div>
                </Card>
              ))}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end">
              <Button variant="ghost" onClick={() => setIsTemplateModalOpen(false)} className="font-bold">Annulla</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Sospensione */}
        <Dialog open={isSuspensionModalOpen} onOpenChange={setIsSuspensionModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 bg-amber-50 border-b border-amber-100">
              <div className="flex items-center gap-4"><div className="p-3 bg-amber-100 text-amber-600 rounded-2xl shadow-sm"><AlertTriangle className="h-8 w-8" /></div><div><DialogTitle className="text-xl font-black text-amber-900">Blocco Lavorazione</DialogTitle></div></div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Descrivi l'impedimento tecnico *</Label>
                <Textarea placeholder="Indica il motivo della sospensione (es. mancano dati corsisti, planimetria non leggibile...)" className="min-h-[150px] rounded-2xl border-slate-200 bg-slate-50 font-medium" value={suspensionData || ""} onChange={e=>setSuspensionReason(e.target.value)} />
              </div>
            </div>
            <DialogFooter className="p-8 bg-slate-50 border-t flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={()=>{setIsSuspensionModalOpen(false); setTargetSuspensionContractId(null);}} className="font-bold">Annulla</Button>
              <Button onClick={handleConfirmSuspension} disabled={!suspensionData.trim()} className="bg-amber-600 hover:bg-amber-700 text-white font-black px-10 rounded-xl shadow-lg h-12">Invia Segnalazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Gestione Incassi */}
        <Dialog open={!!viewingPaymentsId} onOpenChange={(open) => !open && setViewingPaymentsId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-green-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg">
                  <Banknote className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Gestione Finanziaria {selectedPaymentContract?.id}</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-green-600 mt-1">Monitoraggio incassi e piano rateale</p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-50/30">
              <div className="p-10 space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card className="p-6 bg-white border-none shadow-sm rounded-3xl">
                    <p className="text-[10px] font-black uppercase text-slate-400 mb-1">Totale Contratto (Lordo)</p>
                    <p className="text-2xl font-black text-slate-800">€{paymentStats.total.toLocaleString('it-IT')}</p>
                  </Card>
                  <Card className="p-6 bg-green-50 border-none shadow-sm rounded-3xl">
                    <p className="text-[10px] font-black uppercase text-green-600 mb-1">Totale Incassato</p>
                    <p className="text-2xl font-black text-green-700">€{paymentStats.paid.toLocaleString('it-IT')}</p>
                  </Card>
                  <Card className="p-6 bg-primary/5 border-none shadow-sm rounded-3xl">
                    <p className="text-[10px] font-black uppercase text-primary mb-1">Residuo da Incassare</p>
                    <p className="text-2xl font-black text-primary">€{paymentStats.residual.toLocaleString('it-IT')}</p>
                  </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                  <div className="space-y-6">
                    <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 border-b pb-3">
                      <Wallet className="h-5 w-5 text-green-600" /> Storico Incassi e Registrazione
                    </h4>
                    
                    {isAdminOrOffice && (
                      <Card className="p-6 rounded-[2rem] bg-white border-none shadow-md space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase ml-1">Importo (€)</Label>
                            <input 
                              type="number" 
                              step="0.01" 
                              value={newPaymentAmount} 
                              onChange={e=>setNewPaymentAmount(e.target.value)} 
                              className="w-full h-11 px-3 rounded-xl bg-slate-50 border-none shadow-inner font-black text-green-600" 
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase ml-1">Data</Label>
                            <input 
                              type="date" 
                              value={newPaymentDate} 
                              onChange={e=>setNewPaymentDate(e.target.value)} 
                              className="w-full h-11 px-3 rounded-xl bg-slate-50 border-none shadow-inner" 
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase ml-1">Metodo</Label>
                          <Select value={newPaymentMethod} onValueChange={setNewPaymentMethod}>
                            <SelectTrigger className="h-11 rounded-xl font-bold uppercase text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="bonifico">Bonifico Bancario</SelectItem>
                              <SelectItem value="assegno">Assegno</SelectItem>
                              <SelectItem value="contanti">Contanti</SelectItem>
                              <SelectItem value="carta">Carta di Credito</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase ml-1">Note Incasso</Label>
                          <Input value={newPaymentNote} onChange={e=>setNewPaymentNote(e.target.value)} placeholder="es. Saldo fattura..." className="h-11 rounded-xl bg-slate-50" />
                        </div>
                        <Button onClick={handleAddPaymentEntry} disabled={!newPaymentAmount} className="w-full h-12 bg-green-600 hover:bg-green-700 text-white font-black rounded-xl gap-2 shadow-lg">
                          <Plus className="h-5 w-5" /> Registra Pagamento
                        </Button>
                      </Card>
                    )}

                    <div className="space-y-3">
                      <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Storico Movimenti</h5>
                      <div className="space-y-2">
                        {selectedPaymentContract?.initialPayment && selectedPaymentContract.initialPayment > 0 && (
                          <div className="flex items-center justify-between p-4 bg-green-50/50 rounded-2xl border border-green-100 shadow-sm">
                            <div>
                              <p className="text-xs font-black text-green-700 uppercase">€{selectedPaymentContract.initialPayment.toLocaleString('it-IT')} - Acconto alla stipula</p>
                              <p className="text-[9px] font-bold text-slate-400">{selectedPaymentContract.startDate}</p>
                            </div>
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          </div>
                        )}
                        {selectedPaymentContract?.payments?.map(p => (
                          <div key={p.id} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm group">
                            <div>
                              <p className="text-xs font-black text-slate-700 uppercase">€{p.amount.toLocaleString('it-IT')} - {p.method}</p>
                              <p className="text-[9px] font-bold text-slate-400">{p.date} {p.note && `• ${p.note}`}</p>
                            </div>
                            {isAdminOrOffice && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemovePaymentEntry(p.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between border-b pb-3">
                      <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2">
                        <CalendarDays className="h-5 w-5 text-green-600" /> Piano di Ammortamento
                      </h4>
                      {isAdminOrOffice && (
                        <Button variant="ghost" size="sm" className="h-8 text-[10px] font-black uppercase text-green-600 hover:bg-green-50" onClick={handleAddInstallment}>
                          <Plus className="h-3.5 w-3.5 mr-1.5" /> Aggiungi Rata
                        </Button>
                      )}
                    </div>
                    <div className="space-y-4">
                      {selectedPaymentContract?.installments?.map((inst, idx) => (
                        <Card key={idx} className={cn("p-5 rounded-[1.5rem] border-2 transition-all group", inst.paid ? "bg-green-50/50 border-green-200" : "bg-white border-transparent shadow-sm")}>
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                              <Checkbox checked={inst.paid} onCheckedChange={() => isAdminOrOffice && handleToggleInstallmentPaid(idx)} disabled={!isAdminOrOffice} />
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                  <Label className="text-[8px] font-black uppercase text-slate-400">Scadenza</Label>
                                  <Input type="text" value={inst.date} onChange={e => handleUpdateInstallment(idx, { date: e.target.value })} disabled={!isAdminOrOffice} className="h-8 w-28 text-[10px] font-bold p-2 bg-slate-50 border-none" />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-[8px] font-black uppercase text-slate-400">Importo (€)</Label>
                                  <Input type="number" step="0.01" value={inst.amount} onChange={e => handleUpdateInstallment(idx, { amount: parseFloat(e.target.value)||0 })} disabled={!isAdminOrOffice} className="h-8 w-24 text-[10px] font-black p-2 bg-slate-50 border-none text-green-600" />
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              {inst.paid && (
                                <div className="text-right">
                                  <p className="text-[8px] font-black text-green-600 uppercase">Incassata il</p>
                                  <p className="text-[10px] font-bold text-slate-600">{inst.paidDate}</p>
                                </div>
                              )}
                              {isAdminOrOffice && (
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemoveInstallment(idx)}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0">
              <Button variant="outline" onClick={() => setViewingPaymentsId(null)} className="font-bold rounded-2xl h-12 px-10">Chiudi Gestione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Visualizzazione Contratto */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">{selectedViewContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1 tracking-widest">Dettaglio Pratica Contrattuale</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintContract}>
                    <Printer className="h-4 w-4" /> Stampa Contratto
                  </Button>
                  <Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px] flex items-center shadow-sm", selectedViewContract?.status === 'active' ? "bg-green-600" : "bg-slate-400")}>{selectedViewContract?.status}</Badge>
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
                            <p className="font-black text-lg text-slate-800 uppercase">{selectedViewClient?.name}</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase">{selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">P.IVA: {selectedViewClient?.vatNumber}</p>
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline Pratica</h4>
                          <div className="grid grid-cols-1 gap-4">
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Data di Stipula</p><p className="font-bold text-xs">{selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p></div>
                            <div>
                              <p className="text-[9px] font-black text-primary uppercase">Scadenza Tecnica Lavorazione</p>
                              <p className="font-black text-xs text-red-600">{selectedViewContract?.technicalDeadline ? format(parseISO(selectedViewContract.technicalDeadline), 'dd-MM-yyyy') : 'NON DEFINITA'}</p>
                            </div>
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Creato Da</p><p className="font-bold text-xs uppercase text-primary">{allUsers.find(u=>u.id===selectedViewContract?.createdBy)?.name}</p></div>
                          </div>
                        </Card>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <div className="flex items-center justify-between border-b pb-2">
                            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><MessageSquare className="h-3 w-3" /> Note Comunicazioni Ufficio</h4>
                            {isAdminOrOffice ? (
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-6 text-[8px] font-black uppercase text-primary gap-1"
                                onClick={handleSaveDetailNotes}
                                disabled={isSavingNotes}
                              >
                                {isSavingNotes ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                                Salva Note
                              </Button>
                            ) : (
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="h-6 rounded-lg font-black text-[8px] uppercase gap-1 border-blue-600 text-blue-600 bg-blue-50/50"
                                onClick={() => setIsIntegrationModalOpen(true)}
                              >
                                <RefreshCw className="h-2.5 w-2.5" /> Aggiungi Integrazione
                              </Button>
                            )}
                          </div>
                          <div className="space-y-4">
                            {isAdminOrOffice ? (
                              <Textarea 
                                className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner text-xs font-medium p-4"
                                value={detailOfficeNotes}
                                onChange={(e) => setDetailOfficeNotes(e.target.value)}
                                placeholder="Inserisci qui le comunicazioni per l'ufficio..."
                              />
                            ) : (
                              <div className="p-4 bg-slate-50 rounded-2xl border border-dashed text-xs font-medium text-slate-600 italic whitespace-pre-wrap">
                                {selectedViewContract?.officeNotes || "Nessuna nota aggiuntiva acquisita."}
                              </div>
                            )}

                            {selectedViewContract?.integrations && selectedViewContract.integrations.length > 0 && (
                              <div className="space-y-3 mt-4">
                                <p className="text-[9px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2">
                                  <RefreshCw className="h-3 w-3" /> Integrazioni Consulente
                                </p>
                                {selectedViewContract.integrations.map((int) => (
                                  <div key={int.id} className="p-4 bg-blue-50/30 rounded-2xl border border-blue-100/50 space-y-2 group/int">
                                    <div className="flex justify-between items-center">
                                      <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-black text-blue-700 uppercase">{int.authorName}</span>
                                        <span className="text-[8px] font-bold text-slate-400">{int.createdAt}</span>
                                      </div>
                                      {isAdminOrOffice && (
                                        <div className="flex gap-1 opacity-0 group-hover/int:opacity-100 transition-opacity">
                                          <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-6 w-6 text-blue-600 hover:bg-blue-100"
                                            onClick={() => { setEditingIntegrationId(int.id); setEditIntegrationMessage(int.message); }}
                                          >
                                            <Edit2 className="h-3 w-3" />
                                          </Button>
                                          <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-6 w-6 text-destructive hover:bg-red-100"
                                            onClick={() => handleDeleteIntegration(int.id)}
                                          >
                                            <Trash2 className="h-3 w-3" />
                                          </Button>
                                        </div>
                                      )}
                                    </div>
                                    {editingIntegrationId === int.id ? (
                                      <div className="space-y-2 pt-1 animate-in fade-in slide-in-from-top-1">
                                        <Textarea 
                                          className="min-h-[80px] text-xs bg-white"
                                          value={editIntegrationMessage}
                                          onChange={e => setEditIntegrationMessage(e.target.value)}
                                        />
                                        <div className="flex justify-end gap-2">
                                          <Button variant="ghost" size="sm" className="h-7 text-[9px] uppercase font-bold" onClick={() => setEditingIntegrationId(null)}>Annulla</Button>
                                          <Button size="sm" className="h-7 text-[9px] uppercase font-black" onClick={() => handleUpdateIntegration(int.id)}>Salva</Button>
                                        </div>
                                      </div>
                                    ) : (
                                      <p className="text-xs font-medium text-slate-700 italic">"{int.message}"</p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                            
                            {selectedViewContract?.resolutions && selectedViewContract.resolutions.length > 0 && (
                              <div className="space-y-3 mt-4">
                                <p className="text-[9px] font-black uppercase text-green-700 tracking-widest flex items-center gap-2">
                                  <PlayCircle className="h-3 w-3" /> Risoluzioni Sospensioni
                                </p>
                                {selectedViewContract.resolutions.map((res) => (
                                  <div key={res.id} className="p-4 bg-green-50/30 rounded-2xl border border-green-100/50 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[10px] font-black text-green-700 uppercase">{res.authorName}</span>
                                      <span className="text-[8px] font-bold text-slate-400">{res.createdAt}</span>
                                    </div>
                                    <p className="text-xs font-medium text-slate-700 italic">"{res.message}"</p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <div className="flex items-center justify-between border-b pb-2">
                            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><Paperclip className="h-3 w-3" /> Documenti Allegati</h4>
                            {isAdminOrOffice && (
                              <>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="h-6 rounded-lg font-black text-[8px] uppercase gap-1 border-primary text-primary"
                                  onClick={() => detailAttachmentInputRef.current?.click()}
                                  disabled={isUploadingAttachment}
                                >
                                  {isUploadingAttachment ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <Upload className="h-2.5 w-2.5" />}
                                  Aggiungi
                                </Button>
                                <input type="file" className="hidden" ref={detailAttachmentInputRef} onChange={handleUploadDetailAttachment} />
                              </>
                            )}
                          </div>
                          <div className="space-y-6">
                            <div className="space-y-2">
                              {selectedViewContract?.attachments && selectedViewContract.attachments.length > 0 ? (
                                selectedViewContract.attachments.map((file, i) => (
                                  <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors group">
                                    <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => file.url && window.open(file.url, '_blank')}>
                                      <div className="p-2 bg-white rounded-lg border text-primary shadow-sm">
                                        <FileText className="h-4 w-4" />
                                      </div>
                                      <div className="flex flex-col">
                                        <span className="text-xs font-bold text-slate-700 truncate max-w-[180px]">{file.name}</span>
                                        <span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span>
                                      </div>
                                    </div>
                                    <div className="flex gap-1">
                                      <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => file.url && window.open(file.url, '_blank')}><Download className="h-4 w-4" /></Button>
                                      {isAdminOrOffice && (
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => handleRemoveDetailAttachment(i)}><Trash2 className="h-4 w-4" /></Button>
                                      )}
                                    </div>
                                  </div>
                                ))
                              ) : (
                                <p className="text-[10px] italic text-muted-foreground text-center py-4">Nessun allegato presente.</p>
                              )}
                            </div>

                            {selectedViewContract?.integrations?.some(int => int.attachments && int.attachments.length > 0) && (
                              <div className="space-y-3 mt-4">
                                <p className="text-[9px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2">
                                  <RefreshCw className="h-3 w-3" /> Documenti Integrativi
                                </p>
                                <div className="space-y-2">
                                  {selectedViewContract.integrations.flatMap(int => (int.attachments || []).map(file => ({ ...file, integrationId: int.id, createdAt: int.createdAt }))).map((file, i) => (
                                    <div key={i} className="flex items-center justify-between p-3 bg-blue-50/30 rounded-xl hover:bg-blue-100/30 transition-colors group">
                                      <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => window.open(file.url, '_blank')}>
                                        <div className="p-2 bg-white rounded-lg border text-blue-600 shadow-sm">
                                          <FileText className="h-4 w-4" />
                                        </div>
                                        <div className="flex flex-col">
                                          <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span>
                                          <span className="text-[9px] font-black text-slate-400 uppercase">Aggiunto il {file.createdAt}</span>
                                        </div>
                                      </div>
                                      <div className="flex gap-1">
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => window.open(file.url, '_blank')}><Download className="h-4 w-4" /></Button>
                                        {isAdminOrOffice && (
                                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => handleDeleteIntegrationAttachment(file.integrationId, file.url)}><Trash2 className="h-4 w-4" /></Button>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {selectedViewContract?.resolutions?.some(res => res.files && res.files.length > 0) && (
                              <div className="space-y-3 mt-4">
                                <p className="text-[9px] font-black uppercase text-green-700 tracking-widest flex items-center gap-2">
                                  <PlayCircle className="h-3 w-3" /> Documenti post-sospensione
                                </p>
                                <div className="space-y-2">
                                  {selectedViewContract.resolutions.flatMap(res => res.files).map((file, i) => (
                                    <div key={i} className="flex items-center justify-between p-3 bg-green-50/30 rounded-xl hover:bg-green-100/30 transition-colors group cursor-pointer" onClick={() => window.open(file.url, '_blank')}>
                                      <div className="flex items-center gap-3">
                                        <div className="p-2 bg-white rounded-lg border text-green-700 shadow-sm">
                                          <FileText className="h-4 w-4" />
                                        </div>
                                        <div className="flex flex-col">
                                          <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span>
                                          <span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span>
                                        </div>
                                      </div>
                                      <Download className="h-4 w-4 text-slate-400 group-hover:text-green-700" />
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </Card>
                      </div>

                      <div className="space-y-6">
                        <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 px-2"><Layers className="h-4 w-4 text-primary" /> Prestazioni e Partecipanti</h4>
                        {selectedViewContract?.items?.map((item, idx) => (
                          <Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden">
                            <div className="p-6 bg-slate-50/50 flex items-center justify-between border-b">
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-black text-sm text-slate-800 uppercase">{item.name}</p>
                                  <Badge variant="outline" className="w-fit text-[7px] font-black uppercase h-4 px-1">{item.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                                </div>
                                <p className="text-[9px] font-bold text-muted-foreground uppercase">Quantità: {item.qty} • Prezzo: €{item.price.toLocaleString('it-IT')}</p>
                              </div>
                              <Badge variant="outline" className="font-black text-[9px] uppercase">{item.status}</Badge>
                            </div>
                            {item.trainees && item.trainees.length > 0 && (
                              <div className="p-6 space-y-4">
                                <p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Elenco Corsisti ({item.trainees.length})</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {item.trainees.map((t, tIdx) => (
                                    <div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-1 border border-slate-100">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                          <span className="font-black text-xs text-slate-700 uppercase">{t.name}</span>
                                          <Badge variant="outline" className="w-fit text-[7px] h-3.5 px-1 uppercase bg-white">{t.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                                        </div>
                                        {t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}
                                      </div>
                                      <div className="grid grid-cols-2 gap-2 text-[9px] font-bold text-slate-500 uppercase"><span>Mansione: {t.jobRole || 'N/D'}</span><span className="text-right">{t.birthPlace}, {t.birthDate ? format(parseISO(t.birthDate), 'dd-MM-yyyy') : '—'}</span></div>
                                      <div className="pt-1 mt-1 border-t border-slate-200 flex items-center gap-3">{t.email && <span className="text-[9px] flex items-center gap-1 lowercase"><Mail className="h-2.5 w-2.5" /> {t.email}</span>}{t.phone && <span className="text-[9px] flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {t.phone}</span>}</div>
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
                            {currentLogo && <img src={currentLogo} alt="Logo" width="160" className="mb-4 object-contain" />}
                            <h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings.name}</h2>
                            <div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">
                              Sede Legale: {companySettings.legalAddress} {companySettings.zip} {companySettings.city} ({companySettings.province})<br />
                              P.IVA {companySettings.vatNumber} - Numero Verde {companySettings.phone}<br />
                              Email: {companySettings.email} - Web: {companySettings.website}
                            </div>
                          </div>
                          <div className="text-right space-y-1">
                            <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Contratto Servizi</h1>
                            <p className="text-sm font-black text-primary uppercase tracking-widest">Protocollo: {selectedViewContract?.id}</p>
                            <p className="text-[10px] font-bold text-slate-400">Data Sottoscrizione: {selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-12 mb-12">
                          <div className="space-y-3">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3>
                            <div className="space-y-1">
                              <p className="text-lg font-black text-slate-800 uppercase">{selectedViewClient?.name}</p>
                              <p className="text-[10px] font-medium text-slate-600">Sede Operativa: {selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p>
                              <p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {selectedViewClient?.vatNumber}</p>
                              <p className="text-[10px] font-medium text-slate-600">Email: {selectedViewClient?.email}</p>
                            </div>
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
                                  <p className="text-[10px] font-medium text-slate-500 mt-1">{companySettings.name}</p>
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
                                  const adjType = selectedViewContract.adjustmentType || 'none';
                                  const adjPerc = selectedViewContract.adjustmentPercentage || 0;
                                  const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                                  const itemAdjustedTotal = (item.price * billableQty) * adjFactor;

                                  return (
                                    <TableRow key={idx} className="border-b border-slate-100" style={{ pageBreakInside: 'avoid' }}>
                                      <TableCell className="py-4">
                                        <div className="flex items-center gap-2 mb-1">
                                          <p className="font-black text-[11px] uppercase text-slate-800 leading-tight">{item.name}</p>
                                          <Badge variant="outline" className="w-fit text-[7px] font-black uppercase border-slate-200">{item.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                                        </div>
                                        <p className="text-[8px] text-primary font-bold uppercase">{serviceInfo?.category} • {serviceInfo?.subcategory}</p>
                                      </TableCell>
                                      <TableCell className="text-center font-bold text-xs">{item.qty}</TableCell>
                                      <TableCell className="text-right font-medium text-xs">€{item.price.toLocaleString('it-IT')}</TableCell>
                                      <TableCell className="text-right font-black text-primary text-xs pr-6">€{itemAdjustedTotal.toLocaleString('it-IT')}</TableCell>
                                    </TableRow>
                                  );
                                })}
                              </TableBody>
                            </Table>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-8 mb-16" style={{ pageBreakInside: 'avoid' }}>
                          <div className="space-y-4">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Modalità di Pagamento</h3>
                            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 shadow-inner">
                              <p className="text-[10px] font-black uppercase text-slate-700">{selectedViewContract?.paymentMethod?.replace('_', ' ')}</p>
                              {selectedViewContract?.paymentMethod === 'bonifico' && (
                                <div className="mt-2 space-y-1">
                                  <p className="text-[9px] text-slate-500 font-bold uppercase">Coordinate Bancarie {companySettings.name}</p>
                                  <p className="text-xs font-mono font-bold text-primary">{companySettings.iban}</p>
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
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                              <span>Totale Servizi (Imponibile)</span>
                              <span>€{selectedViewContract?.value?.toLocaleString('it-IT')}</span>
                            </div>
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                              <span>IVA Totale</span>
                              <span>
                                {(() => {
                                  const adjType = selectedViewContract?.adjustmentType || 'none';
                                  const adjPerc = selectedViewContract?.adjustmentPercentage || 0;
                                  const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                                  const vats = (selectedViewContract?.items || []).reduce((acc, it) => {
                                    const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : it.qty;
                                    const itemTaxable = (it.price * billableCount) * adjFactor;
                                    return acc + (itemTaxable * (it.taxRate || 0) / 100);
                                  }, 0);
                                  return `€${vats.toLocaleString('it-IT')}`;
                                })()}
                              </span>
                            </div>
                            <div className="h-px bg-slate-200 my-2"></div>
                            <div className="flex justify-between text-lg font-black text-primary">
                              <span>TOTALE CONTRATTO</span>
                              <span>
                                {(() => {
                                  const taxable = selectedViewContract?.value || 0;
                                  const adjType = selectedViewContract?.adjustmentType || 'none';
                                  const adjPerc = selectedViewContract?.adjustmentPercentage || 0;
                                  const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                                  const vats = (selectedViewContract?.items || []).reduce((acc, it) => {
                                    const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : it.qty;
                                    const itemTaxable = (it.price * billableCount) * adjFactor;
                                    return acc + (itemTaxable * (it.taxRate || 0) / 100);
                                  }, 0);
                                  return `€${(taxable + vats).toLocaleString('it-IT')}`;
                                })()}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200" style={{ pageBreakInside: 'avoid' }}>
                          <div className="flex-1">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest text-center">Il Committente (Sottoscrizione Digitale)</p>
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
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">Per Accettazione {companySettings.name}</p>
                            <p className="text-sm font-black text-slate-800 uppercase">{allUsers.find(u => u.id === selectedViewContract?.createdBy)?.name}</p>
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
                              <div key={sIdx} className="mb-10 space-y-4" style={{ pageBreakInside: 'avoid' }}>
                                <div className="p-3 bg-slate-50 border-l-4 border-primary">
                                  <div className="flex items-center gap-3">
                                    <p className="text-[9px] font-black uppercase text-primary">Servizio Formativo</p>
                                    <Badge variant="outline" className="w-fit text-[7px] font-black uppercase h-4 px-1 bg-white">{item.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                                  </div>
                                  <p className="text-sm font-black text-slate-800 uppercase">{item.name}</p>
                                </div>
                                <Table className="border rounded-xl">
                                  <TableHeader className="bg-slate-100">
                                    <TableRow>
                                      <TableHead className="font-black text-[8px] uppercase">Nominativo</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Tipo</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Luogo e Data Nascita</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Mansione</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Contatti</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {item.trainees?.map((t, tIdx) => (
                                      <TableRow key={tIdx} className="border-b border-slate-100">
                                        <TableCell className="font-black text-[10px] uppercase py-3">{t.name} {t.isFree && <span className="ml-2 text-[7px] text-green-600">(OMAGGIO)</span>}</TableCell>
                                        <TableCell><Badge variant="outline" className="w-fit text-[7px] font-black uppercase">{t.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge></TableCell>
                                        <TableCell className="text-[9px] font-medium text-slate-600 uppercase">{t.birthPlace}, {t.birthDate ? format(parseISO(t.birthDate), 'dd-MM-yyyy') : '—'}</TableCell>
                                        <TableCell className="text-[9px] font-bold text-slate-700 uppercase">{t.jobRole}</TableCell>
                                        <TableCell>
                                          <div className="flex flex-col text-[8px] text-slate-500 gap-0.5">
                                            <span className="flex items-center gap-1 lowercase"><Mail className="h-2.5 w-2.5" /> {t.email}</span>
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

        {/* Modal Integrazione (Consulente/Capo Area) */}
        <Dialog open={isIntegrationModalOpen} onOpenChange={setIsIntegrationModalOpen}>
          <DialogContent className="sm:max-w-[650px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-blue-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg">
                  <RefreshCw className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black">Integrazione Pratica</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-blue-600 mt-1">
                    Protocollo: {selectedViewContract?.id} • Aggiungi Indicazioni
                  </p>
                </div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Indicazioni Integrative per la Lavorazione *</Label>
                <Textarea 
                  placeholder="Descrivi qui i chiarimenti richiesti o nuove istruzioni tecniche per l'ufficio..."
                  className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner p-4 font-medium"
                  value={integrationMessage}
                  onChange={e => setIntegrationMessage(e.target.value)}
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Documentazione Integrativa</Label>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-8 rounded-lg font-black text-[9px] uppercase border-primary text-primary gap-2"
                    onClick={() => integrationFileInputRef.current?.click()}
                  >
                    <Upload className="h-3 w-3" /> Aggiungi File
                  </Button>
                  <input 
                    type="file" 
                    multiple 
                    className="hidden" 
                    ref={integrationFileInputRef} 
                    onChange={handleIntegrationFileChange}
                  />
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {integrationFiles.map((f, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-primary" />
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-700 truncate max-w-[200px]">{f.name}</span>
                          <span className="text-[9px] font-black text-slate-400 uppercase">{f.size}</span>
                        </div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7 text-destructive"
                        onClick={() => setIntegrationFiles(prev => prev.filter((_, idx) => idx !== i))}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" onClick={() => setIsIntegrationModalOpen(false)} className="font-bold rounded-xl h-12 px-8">Annulla</Button>
              <Button 
                onClick={handleSaveIntegration} 
                disabled={!integrationMessage.trim() || isSavingIntegration}
                className="font-black px-12 rounded-xl h-14 bg-blue-600 text-white shadow-lg shadow-blue-200 gap-2"
              >
                {isSavingIntegration ? <Loader2 className="h-5 w-5 animate-spin" /> : <RefreshCw className="h-5 w-5" />}
                Salva Integrazione
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODALE GESTIONE LAVORAZIONE (OPERATIVA) */}
        <Dialog open={!!viewingOperationalId} onOpenChange={(open) => !open && setViewingOperationalId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg">
                  <ListTodo className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Lavorazione Pratica {selectedOperationalContract?.id}</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-blue-600 mt-1">Gestione checklist e avanzamento operativo</p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-50/30">
              <div className="p-10 space-y-12">
                
                {/* Sezione Assegnazione Team */}
                <div className="max-w-5xl animate-in slide-in-from-top-2">
                  <Card className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden">
                    <CardHeader className="bg-slate-50/80 border-b py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-600 text-white rounded-xl shadow-sm"><Users className="h-5 w-5" /></div>
                        <div>
                          <CardTitle className="text-sm font-black uppercase tracking-tight">Assegnazione Team Operativo</CardTitle>
                          <CardDescription className="text-[10px] font-bold uppercase">Membri incaricati della pratica</CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {allUsers.filter(u => u.role === 'ufficio' || u.role === 'superadmin').map(u => (
                          <div 
                            key={u.id} 
                            className={cn(
                              "flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer hover:bg-slate-50",
                              (selectedOperationalContract?.globalAssignedToIds || []).includes(u.id) ? "border-blue-600 bg-blue-50 ring-1 ring-blue-100" : "border-slate-100"
                            )}
                            onClick={() => toggleAssignment(selectedOperationalContract!.id, u.id)}
                          >
                            <Checkbox checked={(selectedOperationalContract?.globalAssignedToIds || []).includes(u.id)} onCheckedChange={() => toggleAssignment(selectedOperationalContract!.id, u.id)} />
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs font-black text-slate-700 uppercase truncate">{u.name}</span>
                              <span className="text-[8px] font-bold text-muted-foreground uppercase">{u.role}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Separator />

                {/* Checklist Globale */}
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b pb-3">
                    <h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><ShieldCheck className="h-4 w-4" /> Checklist Amministrativa Globale</h4>
                    <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-primary" onClick={() => { setTargetTemplateContractId(selectedOperationalContract!.id); setTargetTemplateItemIdx('global'); setIsTemplateModalOpen(true); }}><FolderPlus className="h-3 w-3 mr-1" /> Importa Template</Button>
                  </div>
                  <div className="space-y-3">
                    <div className="flex gap-2 max-w-2xl">
                      <Input placeholder="Nuovo compito..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedOperationalContract?.id}-global`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedOperationalContract?.id}-global`]: e.target.value })} />
                      <Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(selectedOperationalContract!.id, 'global')}><Plus className="h-4 w-4" /></Button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {selectedOperationalContract?.globalChecklist?.map((item, cIdx) => (
                        <div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all shadow-sm group", item.completed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100")}>
                          <Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(selectedOperationalContract!.id, 'global', item.id)} />
                          <div className="flex-1">
                            <p className={cn("text-xs font-bold uppercase", item.completed && "line-through text-slate-400")}>{item.label}</p>
                            {item.completed && item.completedAt && (
                              <p className="text-[8px] font-black text-green-600 uppercase mt-0.5">{item.completedBy} • {item.completedAt}</p>
                            )}
                          </div>
                          <div className="flex gap-1 opacity-0 group-hover/opacity-100 transition-opacity">
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, 'global', cIdx, 'up')}><ChevronUp className="h-3 w-3" /></Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, 'global', cIdx, 'down')}><ChevronDown className="h-3 w-3" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveCheckItem(selectedOperationalContract!.id, 'global', item.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Checklist per Servizio */}
                <div className="space-y-8">
                  <h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest px-2">Checklist Tecniche per Prestazione</h4>
                  {selectedOperationalContract?.items?.map((item, idx) => (
                    <Card key={idx} className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden group/item border-l-4 border-l-blue-600/30">
                      <div className="p-6 bg-slate-50/80 border-b flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="p-2.5 bg-white rounded-xl border text-blue-600 shadow-sm"><Briefcase className="h-5 w-5" /></div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-black uppercase text-slate-800 leading-none">{item.name}</span>
                              <Badge variant="outline" className="w-fit text-[8px] font-black uppercase h-4 px-1">{item.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                            </div>
                            <div className="flex gap-2 mt-1">
                              <Button variant="ghost" size="sm" className="h-6 text-[8px] font-black uppercase text-blue-600 p-0" onClick={() => { setTargetTemplateContractId(selectedOperationalContract!.id); setTargetTemplateItemIdx(idx); setIsTemplateModalOpen(true); }}>
                                <FolderPlus className="h-2.5 w-2.5 mr-1" /> Importa Template Tecnico
                              </Button>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          {getStatusBadge(item.status || 'pending')}
                          <Select value={item.status} onValueChange={(v) => {
                            if (v === 'suspended') { 
                              setTargetSuspensionContractId(selectedOperationalContract!.id); 
                              setTargetSuspensionItemIdx(idx); 
                              setIsSuspensionModalOpen(true); 
                            } else {
                              const next = JSON.parse(JSON.stringify(selectedOperationalContract!.items));
                              next[idx].status = v;
                              updateJob(selectedOperationalContract!.id, { items: next });
                            }
                          }}>
                            <SelectTrigger className="h-9 w-32 text-[10px] font-black uppercase rounded-xl"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">In attesa</SelectItem>
                              <SelectItem value="in_progress">In corso</SelectItem>
                              <SelectItem value="completed">Eseguito</SelectItem>
                              <SelectItem value="suspended">Sospeso</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      
                      {item.status === 'suspended' && item.suspensionInfo && (
                        <div className="px-8 py-4 bg-orange-50/50 border-b border-orange-100 flex items-start gap-4">
                          <div className="p-2 bg-white rounded-xl shadow-sm text-orange-600 border border-orange-100">
                            <AlertTriangle className="h-5 w-5" />
                          </div>
                          <div className="space-y-1">
                            <p className="text-[10px] font-black uppercase text-orange-700 tracking-widest">Servizio Sospeso</p>
                            <p className="text-sm font-bold text-orange-900 leading-tight italic">"{item.suspensionInfo.reason}"</p>
                            <p className="text-[8px] font-black text-orange-400 uppercase mt-1">Segnalata il {item.suspensionInfo.date}</p>
                          </div>
                        </div>
                      )}

                      <div className="p-8 space-y-4">
                        <div className="flex gap-2 max-w-xl mb-4">
                          <Input placeholder="Nuovo compito tecnico..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedOperationalContract?.id}-${idx}`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedOperationalContract?.id}-${idx}`]: e.target.value })} />
                          <Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(selectedOperationalContract!.id, idx)}><Plus className="h-4 w-4" /></Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {item.operationalChecklist?.map((chk, chkIdx) => (
                            <div key={chk.id} className={cn("flex items-center gap-3 p-4 rounded-2xl border group/chk transition-all", chk.completed ? "bg-green-50/20 border-green-100" : "bg-white border-slate-100 shadow-sm")}>
                              <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklistItem(selectedOperationalContract!.id, idx, chk.id)} />
                              <div className="flex-1">
                                <p className={cn("text-[10px] font-black uppercase leading-tight", chk.completed && "line-through text-slate-400")}>{chk.label}</p>
                                {chk.completed && chk.completedAt && (
                                  <p className="text-[7px] font-bold text-green-600 uppercase mt-0.5">OK il {chk.completedAt}</p>
                                )}
                              </div>
                              <div className="flex gap-0.5 opacity-0 group-hover/chk:opacity-100 transition-opacity">
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, idx, chkIdx, 'up')}><ChevronUp className="h-3 w-3" /></Button>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, idx, chkIdx, 'down')}><ChevronDown className="h-3 w-3" /></Button>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleRemoveCheckItem(selectedOperationalContract!.id, idx, chk.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0">
              <Button variant="outline" onClick={() => setViewingOperationalId(null)} className="font-bold rounded-2xl h-12 px-10">Chiudi Lavorazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Selezione Template Checklist */}
        <Dialog open={isTemplateModalOpen} onOpenChange={(open) => { setIsTemplateModalOpen(open); if(!open) { setTargetTemplateContractId(null); setTargetTemplateItemIdx(null); } }}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <DialogTitle className="text-2xl font-black uppercase flex items-center gap-3"><ListTodo className="h-8 w-8 text-primary" /> Seleziona Template</DialogTitle>
              <DialogDescription className="font-bold text-[10px] uppercase text-primary">Scegli una checklist predefinita da importare</DialogDescription>
            </DialogHeader>
            <div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto">
              {checklistTemplates.map(tpl => (
                <Card key={tpl.id} className="p-5 rounded-2xl border-2 border-transparent bg-slate-50/50 hover:bg-white hover:border-primary/20 hover:shadow-md transition-all cursor-pointer group" onClick={() => handleImportChecklistTemplate(tpl)}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-black uppercase text-sm text-slate-800">{tpl.name}</h4>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">{tpl.items.length} voci incluse</p>
                    </div>
                    <Plus className="h-5 w-5 text-slate-300 group-hover:text-primary transition-colors" />
                  </div>
                </Card>
              ))}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end">
              <Button variant="ghost" onClick={() => setIsTemplateModalOpen(false)} className="font-bold">Annulla</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Sospensione */}
        <Dialog open={isSuspensionModalOpen} onOpenChange={setIsSuspensionModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 bg-amber-50 border-b border-amber-100">
              <div className="flex items-center gap-4"><div className="p-3 bg-amber-100 text-amber-600 rounded-2xl shadow-sm"><AlertTriangle className="h-8 w-8" /></div><div><DialogTitle className="text-xl font-black text-amber-900">Blocco Lavorazione</DialogTitle></div></div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Descrivi l'impedimento tecnico *</Label>
                <Textarea placeholder="Indica il motivo della sospensione (es. mancano dati corsisti, planimetria non leggibile...)" className="min-h-[150px] rounded-2xl border-slate-200 bg-slate-50 font-medium" value={suspensionData || ""} onChange={e=>setSuspensionReason(e.target.value)} />
              </div>
            </div>
            <DialogFooter className="p-8 bg-slate-50 border-t flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={()=>{setIsSuspensionModalOpen(false); setTargetSuspensionContractId(null);}} className="font-bold">Annulla</Button>
              <Button onClick={handleConfirmSuspension} disabled={!suspensionData.trim()} className="bg-amber-600 hover:bg-amber-700 text-white font-black px-10 rounded-xl shadow-lg h-12">Invia Segnalazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Gestione Incassi */}
        <Dialog open={!!viewingPaymentsId} onOpenChange={(open) => !open && setViewingPaymentsId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-green-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg">
                  <Banknote className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Gestione Finanziaria {selectedPaymentContract?.id}</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-green-600 mt-1">Monitoraggio incassi e piano rateale</p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-50/30">
              <div className="p-10 space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card className="p-6 bg-white border-none shadow-sm rounded-3xl">
                    <p className="text-[10px] font-black uppercase text-slate-400 mb-1">Totale Contratto (Lordo)</p>
                    <p className="text-2xl font-black text-slate-800">€{paymentStats.total.toLocaleString('it-IT')}</p>
                  </Card>
                  <Card className="p-6 bg-green-50 border-none shadow-sm rounded-3xl">
                    <p className="text-[10px] font-black uppercase text-green-600 mb-1">Totale Incassato</p>
                    <p className="text-2xl font-black text-green-700">€{paymentStats.paid.toLocaleString('it-IT')}</p>
                  </Card>
                  <Card className="p-6 bg-primary/5 border-none shadow-sm rounded-3xl">
                    <p className="text-[10px] font-black uppercase text-primary mb-1">Residuo da Incassare</p>
                    <p className="text-2xl font-black text-primary">€{paymentStats.residual.toLocaleString('it-IT')}</p>
                  </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                  <div className="space-y-6">
                    <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 border-b pb-3">
                      <Wallet className="h-5 w-5 text-green-600" /> Storico Incassi e Registrazione
                    </h4>
                    
                    {isAdminOrOffice && (
                      <Card className="p-6 rounded-[2rem] bg-white border-none shadow-md space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase ml-1">Importo (€)</Label>
                            <input 
                              type="number" 
                              step="0.01" 
                              value={newPaymentAmount} 
                              onChange={e=>setNewPaymentAmount(e.target.value)} 
                              className="w-full h-11 px-3 rounded-xl bg-slate-50 border-none shadow-inner font-black text-green-600" 
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase ml-1">Data</Label>
                            <input 
                              type="date" 
                              value={newPaymentDate} 
                              onChange={e=>setNewPaymentDate(e.target.value)} 
                              className="w-full h-11 px-3 rounded-xl bg-slate-50 border-none shadow-inner" 
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase ml-1">Metodo</Label>
                          <Select value={newPaymentMethod} onValueChange={setNewPaymentMethod}>
                            <SelectTrigger className="h-11 rounded-xl font-bold uppercase text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="bonifico">Bonifico Bancario</SelectItem>
                              <SelectItem value="assegno">Assegno</SelectItem>
                              <SelectItem value="contanti">Contanti</SelectItem>
                              <SelectItem value="carta">Carta di Credito</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase ml-1">Note Incasso</Label>
                          <Input value={newPaymentNote} onChange={e=>setNewPaymentNote(e.target.value)} placeholder="es. Saldo fattura..." className="h-11 rounded-xl bg-slate-50" />
                        </div>
                        <Button onClick={handleAddPaymentEntry} disabled={!newPaymentAmount} className="w-full h-12 bg-green-600 hover:bg-green-700 text-white font-black rounded-xl gap-2 shadow-lg">
                          <Plus className="h-5 w-5" /> Registra Pagamento
                        </Button>
                      </Card>
                    )}

                    <div className="space-y-3">
                      <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Storico Movimenti</h5>
                      <div className="space-y-2">
                        {selectedPaymentContract?.initialPayment && selectedPaymentContract.initialPayment > 0 && (
                          <div className="flex items-center justify-between p-4 bg-green-50/50 rounded-2xl border border-green-100 shadow-sm">
                            <div>
                              <p className="text-xs font-black text-green-700 uppercase">€{selectedPaymentContract.initialPayment.toLocaleString('it-IT')} - Acconto alla stipula</p>
                              <p className="text-[9px] font-bold text-slate-400">{selectedPaymentContract.startDate}</p>
                            </div>
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          </div>
                        )}
                        {selectedPaymentContract?.payments?.map(p => (
                          <div key={p.id} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm group">
                            <div>
                              <p className="text-xs font-black text-slate-700 uppercase">€{p.amount.toLocaleString('it-IT')} - {p.method}</p>
                              <p className="text-[9px] font-bold text-slate-400">{p.date} {p.note && `• ${p.note}`}</p>
                            </div>
                            {isAdminOrOffice && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemovePaymentEntry(p.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between border-b pb-3">
                      <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2">
                        <CalendarDays className="h-5 w-5 text-green-600" /> Piano di Ammortamento
                      </h4>
                      {isAdminOrOffice && (
                        <Button variant="ghost" size="sm" className="h-8 text-[10px] font-black uppercase text-green-600 hover:bg-green-50" onClick={handleAddInstallment}>
                          <Plus className="h-3.5 w-3.5 mr-1.5" /> Aggiungi Rata
                        </Button>
                      )}
                    </div>
                    <div className="space-y-4">
                      {selectedPaymentContract?.installments?.map((inst, idx) => (
                        <Card key={idx} className={cn("p-5 rounded-[1.5rem] border-2 transition-all group", inst.paid ? "bg-green-50/50 border-green-200" : "bg-white border-transparent shadow-sm")}>
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                              <Checkbox checked={inst.paid} onCheckedChange={() => isAdminOrOffice && handleToggleInstallmentPaid(idx)} disabled={!isAdminOrOffice} />
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                  <Label className="text-[8px] font-black uppercase text-slate-400">Scadenza</Label>
                                  <Input type="text" value={inst.date} onChange={e => handleUpdateInstallment(idx, { date: e.target.value })} disabled={!isAdminOrOffice} className="h-8 w-28 text-[10px] font-bold p-2 bg-slate-50 border-none" />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-[8px] font-black uppercase text-slate-400">Importo (€)</Label>
                                  <Input type="number" step="0.01" value={inst.amount} onChange={e => handleUpdateInstallment(idx, { amount: parseFloat(e.target.value)||0 })} disabled={!isAdminOrOffice} className="h-8 w-24 text-[10px] font-black p-2 bg-slate-50 border-none text-green-600" />
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              {inst.paid && (
                                <div className="text-right">
                                  <p className="text-[8px] font-black text-green-600 uppercase">Incassata il</p>
                                  <p className="text-[10px] font-bold text-slate-600">{inst.paidDate}</p>
                                </div>
                              )}
                              {isAdminOrOffice && (
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemoveInstallment(idx)}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0">
              <Button variant="outline" onClick={() => setViewingPaymentsId(null)} className="font-bold rounded-2xl h-12 px-10">Chiudi Gestione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Visualizzazione Contratto */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">{selectedViewContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1 tracking-widest">Dettaglio Pratica Contrattuale</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintContract}>
                    <Printer className="h-4 w-4" /> Stampa Contratto
                  </Button>
                  <Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px] flex items-center shadow-sm", selectedViewContract?.status === 'active' ? "bg-green-600" : "bg-slate-400")}>{selectedViewContract?.status}</Badge>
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
                            <p className="font-black text-lg text-slate-800 uppercase">{selectedViewClient?.name}</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase">{selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">P.IVA: {selectedViewClient?.vatNumber}</p>
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline Pratica</h4>
                          <div className="grid grid-cols-1 gap-4">
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Data di Stipula</p><p className="font-bold text-xs">{selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p></div>
                            <div>
                              <p className="text-[9px] font-black text-primary uppercase">Scadenza Tecnica Lavorazione</p>
                              <p className="font-black text-xs text-red-600">{selectedViewContract?.technicalDeadline ? format(parseISO(selectedViewContract.technicalDeadline), 'dd-MM-yyyy') : 'NON DEFINITA'}</p>
                            </div>
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Creato Da</p><p className="font-bold text-xs uppercase text-primary">{allUsers.find(u=>u.id===selectedViewContract?.createdBy)?.name}</p></div>
                          </div>
                        </Card>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <div className="flex items-center justify-between border-b pb-2">
                            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><MessageSquare className="h-3 w-3" /> Note Comunicazioni Ufficio</h4>
                            {isAdminOrOffice ? (
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-6 text-[8px] font-black uppercase text-primary gap-1"
                                onClick={handleSaveDetailNotes}
                                disabled={isSavingNotes}
                              >
                                {isSavingNotes ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                                Salva Note
                              </Button>
                            ) : (
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="h-6 rounded-lg font-black text-[8px] uppercase gap-1 border-blue-600 text-blue-600 bg-blue-50/50"
                                onClick={() => setIsIntegrationModalOpen(true)}
                              >
                                <RefreshCw className="h-2.5 w-2.5" /> Aggiungi Integrazione
                              </Button>
                            )}
                          </div>
                          <div className="space-y-4">
                            {isAdminOrOffice ? (
                              <Textarea 
                                className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner text-xs font-medium p-4"
                                value={detailOfficeNotes}
                                onChange={(e) => setDetailOfficeNotes(e.target.value)}
                                placeholder="Inserisci qui le comunicazioni per l'ufficio..."
                              />
                            ) : (
                              <div className="p-4 bg-slate-50 rounded-2xl border border-dashed text-xs font-medium text-slate-600 italic whitespace-pre-wrap">
                                {selectedViewContract?.officeNotes || "Nessuna nota aggiuntiva acquisita."}
                              </div>
                            )}

                            {selectedViewContract?.integrations && selectedViewContract.integrations.length > 0 && (
                              <div className="space-y-3 mt-4">
                                <p className="text-[9px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2">
                                  <RefreshCw className="h-3 w-3" /> Integrazioni Consulente
                                </p>
                                {selectedViewContract.integrations.map((int) => (
                                  <div key={int.id} className="p-4 bg-blue-50/30 rounded-2xl border border-blue-100/50 space-y-2 group/int">
                                    <div className="flex justify-between items-center">
                                      <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-black text-blue-700 uppercase">{int.authorName}</span>
                                        <span className="text-[8px] font-bold text-slate-400">{int.createdAt}</span>
                                      </div>
                                      {isAdminOrOffice && (
                                        <div className="flex gap-1 opacity-0 group-hover/int:opacity-100 transition-opacity">
                                          <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-6 w-6 text-blue-600 hover:bg-blue-100"
                                            onClick={() => { setEditingIntegrationId(int.id); setEditIntegrationMessage(int.message); }}
                                          >
                                            <Edit2 className="h-3 w-3" />
                                          </Button>
                                          <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-6 w-6 text-destructive hover:bg-red-100"
                                            onClick={() => handleDeleteIntegration(int.id)}
                                          >
                                            <Trash2 className="h-3 w-3" />
                                          </Button>
                                        </div>
                                      )}
                                    </div>
                                    {editingIntegrationId === int.id ? (
                                      <div className="space-y-2 pt-1 animate-in fade-in slide-in-from-top-1">
                                        <Textarea 
                                          className="min-h-[80px] text-xs bg-white"
                                          value={editIntegrationMessage}
                                          onChange={e => setEditIntegrationMessage(e.target.value)}
                                        />
                                        <div className="flex justify-end gap-2">
                                          <Button variant="ghost" size="sm" className="h-7 text-[9px] uppercase font-bold" onClick={() => setEditingIntegrationId(null)}>Annulla</Button>
                                          <Button size="sm" className="h-7 text-[9px] uppercase font-black" onClick={() => handleUpdateIntegration(int.id)}>Salva</Button>
                                        </div>
                                      </div>
                                    ) : (
                                      <p className="text-xs font-medium text-slate-700 italic">"{int.message}"</p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                            
                            {selectedViewContract?.resolutions && selectedViewContract.resolutions.length > 0 && (
                              <div className="space-y-3 mt-4">
                                <p className="text-[9px] font-black uppercase text-green-700 tracking-widest flex items-center gap-2">
                                  <PlayCircle className="h-3 w-3" /> Risoluzioni Sospensioni
                                </p>
                                {selectedViewContract.resolutions.map((res) => (
                                  <div key={res.id} className="p-4 bg-green-50/30 rounded-2xl border border-green-100/50 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[10px] font-black text-green-700 uppercase">{res.authorName}</span>
                                      <span className="text-[8px] font-bold text-slate-400">{res.createdAt}</span>
                                    </div>
                                    <p className="text-xs font-medium text-slate-700 italic">"{res.message}"</p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <div className="flex items-center justify-between border-b pb-2">
                            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><Paperclip className="h-3 w-3" /> Documenti Allegati</h4>
                            {isAdminOrOffice && (
                              <>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="h-6 rounded-lg font-black text-[8px] uppercase gap-1 border-primary text-primary"
                                  onClick={() => detailAttachmentInputRef.current?.click()}
                                  disabled={isUploadingAttachment}
                                >
                                  {isUploadingAttachment ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <Upload className="h-2.5 w-2.5" />}
                                  Aggiungi
                                </Button>
                                <input type="file" className="hidden" ref={detailAttachmentInputRef} onChange={handleUploadDetailAttachment} />
                              </>
                            )}
                          </div>
                          <div className="space-y-6">
                            <div className="space-y-2">
                              {selectedViewContract?.attachments && selectedViewContract.attachments.length > 0 ? (
                                selectedViewContract.attachments.map((file, i) => (
                                  <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors group">
                                    <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => file.url && window.open(file.url, '_blank')}>
                                      <div className="p-2 bg-white rounded-lg border text-primary shadow-sm">
                                        <FileText className="h-4 w-4" />
                                      </div>
                                      <div className="flex flex-col">
                                        <span className="text-xs font-bold text-slate-700 truncate max-w-[180px]">{file.name}</span>
                                        <span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span>
                                      </div>
                                    </div>
                                    <div className="flex gap-1">
                                      <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => file.url && window.open(file.url, '_blank')}><Download className="h-4 w-4" /></Button>
                                      {isAdminOrOffice && (
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => handleRemoveDetailAttachment(i)}><Trash2 className="h-4 w-4" /></Button>
                                      )}
                                    </div>
                                  </div>
                                ))
                              ) : (
                                <p className="text-[10px] italic text-muted-foreground text-center py-4">Nessun allegato presente.</p>
                              )}
                            </div>

                            {selectedViewContract?.integrations?.some(int => int.attachments && int.attachments.length > 0) && (
                              <div className="space-y-3 mt-4">
                                <p className="text-[9px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2">
                                  <RefreshCw className="h-3 w-3" /> Documenti Integrativi
                                </p>
                                <div className="space-y-2">
                                  {selectedViewContract.integrations.flatMap(int => (int.attachments || []).map(file => ({ ...file, integrationId: int.id, createdAt: int.createdAt }))).map((file, i) => (
                                    <div key={i} className="flex items-center justify-between p-3 bg-blue-50/30 rounded-xl hover:bg-blue-100/30 transition-colors group">
                                      <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => window.open(file.url, '_blank')}>
                                        <div className="p-2 bg-white rounded-lg border text-blue-600 shadow-sm">
                                          <FileText className="h-4 w-4" />
                                        </div>
                                        <div className="flex flex-col">
                                          <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span>
                                          <span className="text-[9px] font-black text-slate-400 uppercase">Aggiunto il {file.createdAt}</span>
                                        </div>
                                      </div>
                                      <div className="flex gap-1">
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => window.open(file.url, '_blank')}><Download className="h-4 w-4" /></Button>
                                        {isAdminOrOffice && (
                                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => handleDeleteIntegrationAttachment(file.integrationId, file.url)}><Trash2 className="h-4 w-4" /></Button>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {selectedViewContract?.resolutions?.some(res => res.files && res.files.length > 0) && (
                              <div className="space-y-3 mt-4">
                                <p className="text-[9px] font-black uppercase text-green-700 tracking-widest flex items-center gap-2">
                                  <PlayCircle className="h-3 w-3" /> Documenti post-sospensione
                                </p>
                                <div className="space-y-2">
                                  {selectedViewContract.resolutions.flatMap(res => res.files).map((file, i) => (
                                    <div key={i} className="flex items-center justify-between p-3 bg-green-50/30 rounded-xl hover:bg-green-100/30 transition-colors group cursor-pointer" onClick={() => window.open(file.url, '_blank')}>
                                      <div className="flex items-center gap-3">
                                        <div className="p-2 bg-white rounded-lg border text-green-700 shadow-sm">
                                          <FileText className="h-4 w-4" />
                                        </div>
                                        <div className="flex flex-col">
                                          <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span>
                                          <span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span>
                                        </div>
                                      </div>
                                      <Download className="h-4 w-4 text-slate-400 group-hover:text-green-700" />
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </Card>
                      </div>

                      <div className="space-y-6">
                        <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 px-2"><Layers className="h-4 w-4 text-primary" /> Prestazioni e Partecipanti</h4>
                        {selectedViewContract?.items?.map((item, idx) => (
                          <Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden">
                            <div className="p-6 bg-slate-50/50 flex items-center justify-between border-b">
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-black text-sm text-slate-800 uppercase">{item.name}</p>
                                  <Badge variant="outline" className="w-fit text-[7px] font-black uppercase h-4 px-1">{item.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                                </div>
                                <p className="text-[9px] font-bold text-muted-foreground uppercase">Quantità: {item.qty} • Prezzo: €{item.price.toLocaleString('it-IT')}</p>
                              </div>
                              <Badge variant="outline" className="font-black text-[9px] uppercase">{item.status}</Badge>
                            </div>
                            {item.trainees && item.trainees.length > 0 && (
                              <div className="p-6 space-y-4">
                                <p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Elenco Corsisti ({item.trainees.length})</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {item.trainees.map((t, tIdx) => (
                                    <div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-1 border border-slate-100">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                          <span className="font-black text-xs text-slate-700 uppercase">{t.name}</span>
                                          <Badge variant="outline" className="w-fit text-[7px] h-3.5 px-1 uppercase bg-white">{t.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                                        </div>
                                        {t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}
                                      </div>
                                      <div className="grid grid-cols-2 gap-2 text-[9px] font-bold text-slate-500 uppercase"><span>Mansione: {t.jobRole || 'N/D'}</span><span className="text-right">{t.birthPlace}, {t.birthDate ? format(parseISO(t.birthDate), 'dd-MM-yyyy') : '—'}</span></div>
                                      <div className="pt-1 mt-1 border-t border-slate-200 flex items-center gap-3">{t.email && <span className="text-[9px] flex items-center gap-1 lowercase"><Mail className="h-2.5 w-2.5" /> {t.email}</span>}{t.phone && <span className="text-[9px] flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {t.phone}</span>}</div>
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
                            {currentLogo && <img src={currentLogo} alt="Logo" width="160" className="mb-4 object-contain" />}
                            <h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings.name}</h2>
                            <div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">
                              Sede Legale: {companySettings.legalAddress} {companySettings.zip} {companySettings.city} ({companySettings.province})<br />
                              P.IVA {companySettings.vatNumber} - Numero Verde {companySettings.phone}<br />
                              Email: {companySettings.email} - Web: {companySettings.website}
                            </div>
                          </div>
                          <div className="text-right space-y-1">
                            <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Contratto Servizi</h1>
                            <p className="text-sm font-black text-primary uppercase tracking-widest">Protocollo: {selectedViewContract?.id}</p>
                            <p className="text-[10px] font-bold text-slate-400">Data Sottoscrizione: {selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-12 mb-12">
                          <div className="space-y-3">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3>
                            <div className="space-y-1">
                              <p className="text-lg font-black text-slate-800 uppercase">{selectedViewClient?.name}</p>
                              <p className="text-[10px] font-medium text-slate-600">Sede Operativa: {selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p>
                              <p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {selectedViewClient?.vatNumber}</p>
                              <p className="text-[10px] font-medium text-slate-600">Email: {selectedViewClient?.email}</p>
                            </div>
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
                                  <p className="text-[10px] font-medium text-slate-500 mt-1">{companySettings.name}</p>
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
                                  const billableQty = item.trainees && item.trainees.length > 0 ? item.trainees.filter(t => !t.isFree).length : item.qty;
                                  const adjType = selectedViewContract.adjustmentType || 'none';
                                  const adjPerc = selectedViewContract.adjustmentPercentage || 0;
                                  const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                                  const itemAdjustedTotal = (item.price * billableQty) * adjFactor;

                                  return (
                                    <TableRow key={idx} className="border-b border-slate-100" style={{ pageBreakInside: 'avoid' }}>
                                      <TableCell className="py-4">
                                        <div className="flex items-center gap-2 mb-1">
                                          <p className="font-black text-[11px] uppercase text-slate-800 leading-tight">{item.name}</p>
                                          <Badge variant="outline" className="w-fit text-[7px] font-black uppercase border-slate-200">{item.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                                        </div>
                                        <p className="text-[8px] text-primary font-bold uppercase">{serviceInfo?.category} • {serviceInfo?.subcategory}</p>
                                      </TableCell>
                                      <TableCell className="text-center font-bold text-xs">{item.qty}</TableCell>
                                      <TableCell className="text-right font-medium text-xs">€{item.price.toLocaleString('it-IT')}</TableCell>
                                      <TableCell className="text-right font-black text-primary text-xs pr-6">€{itemAdjustedTotal.toLocaleString('it-IT')}</TableCell>
                                    </TableRow>
                                  );
                                })}
                              </TableBody>
                            </Table>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-8 mb-16" style={{ pageBreakInside: 'avoid' }}>
                          <div className="space-y-4">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Modalità di Pagamento</h3>
                            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 shadow-inner">
                              <p className="text-[10px] font-black uppercase text-slate-700">{selectedViewContract?.paymentMethod?.replace('_', ' ')}</p>
                              {selectedViewContract?.paymentMethod === 'bonifico' && (
                                <div className="mt-2 space-y-1">
                                  <p className="text-[9px] text-slate-500 font-bold uppercase">Coordinate Bancarie {companySettings.name}</p>
                                  <p className="text-xs font-mono font-bold text-primary">{companySettings.iban}</p>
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
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                              <span>Totale Servizi (Imponibile)</span>
                              <span>€{selectedViewContract?.value?.toLocaleString('it-IT')}</span>
                            </div>
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                              <span>IVA Totale</span>
                              <span>
                                {(() => {
                                  const adjType = selectedViewContract?.adjustmentType || 'none';
                                  const adjPerc = selectedViewContract?.adjustmentPercentage || 0;
                                  const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                                  const vats = (selectedViewContract?.items || []).reduce((acc, it) => {
                                    const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : it.qty;
                                    const itemTaxable = (it.price * billableCount) * adjFactor;
                                    return acc + (itemTaxable * (it.taxRate || 0) / 100);
                                  }, 0);
                                  return `€${vats.toLocaleString('it-IT')}`;
                                })()}
                              </span>
                            </div>
                            <div className="h-px bg-slate-200 my-2"></div>
                            <div className="flex justify-between text-lg font-black text-primary">
                              <span>TOTALE CONTRATTO</span>
                              <span>
                                {(() => {
                                  const taxable = selectedViewContract?.value || 0;
                                  const adjType = selectedViewContract?.adjustmentType || 'none';
                                  const adjPerc = selectedViewContract?.adjustmentPercentage || 0;
                                  const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                                  const vats = (selectedViewContract?.items || []).reduce((acc, it) => {
                                    const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : it.qty;
                                    const itemTaxable = (it.price * billableCount) * adjFactor;
                                    return acc + (itemTaxable * (it.taxRate || 0) / 100);
                                  }, 0);
                                  return `€${(taxable + vats).toLocaleString('it-IT')}`;
                                })()}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200" style={{ pageBreakInside: 'avoid' }}>
                          <div className="flex-1">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest text-center">Il Committente (Sottoscrizione Digitale)</p>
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
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">Per Accettazione {companySettings.name}</p>
                            <p className="text-sm font-black text-slate-800 uppercase">{allUsers.find(u => u.id === selectedViewContract?.createdBy)?.name}</p>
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
                              <div key={sIdx} className="mb-10 space-y-4" style={{ pageBreakInside: 'avoid' }}>
                                <div className="p-3 bg-slate-50 border-l-4 border-primary">
                                  <div className="flex items-center gap-3">
                                    <p className="text-[9px] font-black uppercase text-primary">Servizio Formativo</p>
                                    <Badge variant="outline" className="w-fit text-[7px] font-black uppercase h-4 px-1 bg-white">{item.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                                  </div>
                                  <p className="text-sm font-black text-slate-800 uppercase">{item.name}</p>
                                </div>
                                <Table className="border rounded-xl">
                                  <TableHeader className="bg-slate-100">
                                    <TableRow>
                                      <TableHead className="font-black text-[8px] uppercase">Nominativo</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Tipo</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Luogo e Data Nascita</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Mansione</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Contatti</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {item.trainees?.map((t, tIdx) => (
                                      <TableRow key={tIdx} className="border-b border-slate-100">
                                        <TableCell className="font-black text-[10px] uppercase py-3">{t.name} {t.isFree && <span className="ml-2 text-[7px] text-green-600">(OMAGGIO)</span>}</TableCell>
                                        <TableCell><Badge variant="outline" className="w-fit text-[7px] font-black uppercase">{t.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge></TableCell>
                                        <TableCell className="text-[9px] font-medium text-slate-600 uppercase">{t.birthPlace}, {t.birthDate ? format(parseISO(t.birthDate), 'dd-MM-yyyy') : '—'}</TableCell>
                                        <TableCell className="text-[9px] font-bold text-slate-700 uppercase">{t.jobRole}</TableCell>
                                        <TableCell>
                                          <div className="flex flex-col text-[8px] text-slate-500 gap-0.5">
                                            <span className="flex items-center gap-1 lowercase"><Mail className="h-2.5 w-2.5" /> {t.email}</span>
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

        {/* Modal Integrazione (Consulente/Capo Area) */}
        <Dialog open={isIntegrationModalOpen} onOpenChange={setIsIntegrationModalOpen}>
          <DialogContent className="sm:max-w-[650px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-blue-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg">
                  <RefreshCw className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black">Integrazione Pratica</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-blue-600 mt-1">
                    Protocollo: {selectedViewContract?.id} • Aggiungi Indicazioni
                  </p>
                </div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Indicazioni Integrative per la Lavorazione *</Label>
                <Textarea 
                  placeholder="Descrivi qui i chiarimenti richiesti o nuove istruzioni tecniche per l'ufficio..."
                  className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner p-4 font-medium"
                  value={integrationMessage}
                  onChange={e => setIntegrationMessage(e.target.value)}
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Documentazione Integrativa</Label>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-8 rounded-lg font-black text-[9px] uppercase border-primary text-primary gap-2"
                    onClick={() => integrationFileInputRef.current?.click()}
                  >
                    <Upload className="h-3 w-3" /> Aggiungi File
                  </Button>
                  <input 
                    type="file" 
                    multiple 
                    className="hidden" 
                    ref={integrationFileInputRef} 
                    onChange={handleIntegrationFileChange}
                  />
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {integrationFiles.map((f, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-primary" />
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-700 truncate max-w-[200px]">{f.name}</span>
                          <span className="text-[9px] font-black text-slate-400 uppercase">{f.size}</span>
                        </div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7 text-destructive"
                        onClick={() => setIntegrationFiles(prev => prev.filter((_, idx) => idx !== i))}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" onClick={() => setIsIntegrationModalOpen(false)} className="font-bold rounded-xl h-12 px-8">Annulla</Button>
              <Button 
                onClick={handleSaveIntegration} 
                disabled={!integrationMessage.trim() || isSavingIntegration}
                className="font-black px-12 rounded-xl h-14 bg-blue-600 text-white shadow-lg shadow-blue-200 gap-2"
              >
                {isSavingIntegration ? <Loader2 className="h-5 w-5 animate-spin" /> : <RefreshCw className="h-5 w-5" />}
                Salva Integrazione
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODALE GESTIONE LAVORAZIONE (OPERATIVA) */}
        <Dialog open={!!viewingOperationalId} onOpenChange={(open) => !open && setViewingOperationalId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg">
                  <ListTodo className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Lavorazione Pratica {selectedOperationalContract?.id}</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-blue-600 mt-1">Gestione checklist e avanzamento operativo</p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-50/30">
              <div className="p-10 space-y-12">
                
                {/* Sezione Assegnazione Team */}
                <div className="max-w-5xl animate-in slide-in-from-top-2">
                  <Card className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden">
                    <CardHeader className="bg-slate-50/80 border-b py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-600 text-white rounded-xl shadow-sm"><Users className="h-5 w-5" /></div>
                        <div>
                          <CardTitle className="text-sm font-black uppercase tracking-tight">Assegnazione Team Operativo</CardTitle>
                          <CardDescription className="text-[10px] font-bold uppercase">Membri incaricati della pratica</CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {allUsers.filter(u => u.role === 'ufficio' || u.role === 'superadmin').map(u => (
                          <div 
                            key={u.id} 
                            className={cn(
                              "flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer hover:bg-slate-50",
                              (selectedOperationalContract?.globalAssignedToIds || []).includes(u.id) ? "border-blue-600 bg-blue-50 ring-1 ring-blue-100" : "border-slate-100"
                            )}
                            onClick={() => toggleAssignment(selectedOperationalContract!.id, u.id)}
                          >
                            <Checkbox checked={(selectedOperationalContract?.globalAssignedToIds || []).includes(u.id)} onCheckedChange={() => toggleAssignment(selectedOperationalContract!.id, u.id)} />
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs font-black text-slate-700 uppercase truncate">{u.name}</span>
                              <span className="text-[8px] font-bold text-muted-foreground uppercase">{u.role}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Separator />

                {/* Checklist Globale */}
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b pb-3">
                    <h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><ShieldCheck className="h-4 w-4" /> Checklist Amministrativa Globale</h4>
                    <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-primary" onClick={() => { setTargetTemplateContractId(selectedOperationalContract!.id); setTargetTemplateItemIdx('global'); setIsTemplateModalOpen(true); }}><FolderPlus className="h-3 w-3 mr-1" /> Importa Template</Button>
                  </div>
                  <div className="space-y-3">
                    <div className="flex gap-2 max-w-2xl">
                      <Input placeholder="Nuovo compito..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedOperationalContract?.id}-global`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedOperationalContract?.id}-global`]: e.target.value })} />
                      <Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(selectedOperationalContract!.id, 'global')}><Plus className="h-4 w-4" /></Button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {selectedOperationalContract?.globalChecklist?.map((item, cIdx) => (
                        <div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all shadow-sm group", item.completed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100")}>
                          <Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(selectedOperationalContract!.id, 'global', item.id)} />
                          <div className="flex-1">
                            <p className={cn("text-xs font-bold uppercase", item.completed && "line-through text-slate-400")}>{item.label}</p>
                            {item.completed && item.completedAt && (
                              <p className="text-[8px] font-black text-green-600 uppercase mt-0.5">{item.completedBy} • {item.completedAt}</p>
                            )}
                          </div>
                          <div className="flex gap-1 opacity-0 group-hover/opacity-100 transition-opacity">
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, 'global', cIdx, 'up')}><ChevronUp className="h-3 w-3" /></Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, 'global', cIdx, 'down')}><ChevronDown className="h-3 w-3" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveCheckItem(selectedOperationalContract!.id, 'global', item.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Checklist per Servizio */}
                <div className="space-y-8">
                  <h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest px-2">Checklist Tecniche per Prestazione</h4>
                  {selectedOperationalContract?.items?.map((item, idx) => (
                    <Card key={idx} className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden group/item border-l-4 border-l-blue-600/30">
                      <div className="p-6 bg-slate-50/80 border-b flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="p-2.5 bg-white rounded-xl border text-blue-600 shadow-sm"><Briefcase className="h-5 w-5" /></div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-black uppercase text-slate-800 leading-none">{item.name}</span>
                              <Badge variant="outline" className="w-fit text-[8px] font-black uppercase h-4 px-1">{item.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                            </div>
                            <div className="flex gap-2 mt-1">
                              <Button variant="ghost" size="sm" className="h-6 text-[8px] font-black uppercase text-blue-600 p-0" onClick={() => { setTargetTemplateContractId(selectedOperationalContract!.id); setTargetTemplateItemIdx(idx); setIsTemplateModalOpen(true); }}>
                                <FolderPlus className="h-2.5 w-2.5 mr-1" /> Importa Template Tecnico
                              </Button>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          {getStatusBadge(item.status || 'pending')}
                          <Select value={item.status} onValueChange={(v) => {
                            if (v === 'suspended') { 
                              setTargetSuspensionContractId(selectedOperationalContract!.id); 
                              setTargetSuspensionItemIdx(idx); 
                              setIsSuspensionModalOpen(true); 
                            } else {
                              const next = JSON.parse(JSON.stringify(selectedOperationalContract!.items));
                              next[idx].status = v;
                              updateJob(selectedOperationalContract!.id, { items: next });
                            }
                          }}>
                            <SelectTrigger className="h-9 w-32 text-[10px] font-black uppercase rounded-xl"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">In attesa</SelectItem>
                              <SelectItem value="in_progress">In corso</SelectItem>
                              <SelectItem value="completed">Eseguito</SelectItem>
                              <SelectItem value="suspended">Sospeso</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      
                      {item.status === 'suspended' && item.suspensionInfo && (
                        <div className="px-8 py-4 bg-orange-50/50 border-b border-orange-100 flex items-start gap-4">
                          <div className="p-2 bg-white rounded-xl shadow-sm text-orange-600 border border-orange-100">
                            <AlertTriangle className="h-5 w-5" />
                          </div>
                          <div className="space-y-1">
                            <p className="text-[10px] font-black uppercase text-orange-700 tracking-widest">Servizio Sospeso</p>
                            <p className="text-sm font-bold text-orange-900 leading-tight italic">"{item.suspensionInfo.reason}"</p>
                            <p className="text-[8px] font-black text-orange-400 uppercase mt-1">Segnalata il {item.suspensionInfo.date}</p>
                          </div>
                        </div>
                      )}

                      <div className="p-8 space-y-4">
                        <div className="flex gap-2 max-w-xl mb-4">
                          <Input placeholder="Nuovo compito tecnico..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedOperationalContract?.id}-${idx}`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedOperationalContract?.id}-${idx}`]: e.target.value })} />
                          <Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(selectedOperationalContract!.id, idx)}><Plus className="h-4 w-4" /></Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {item.operationalChecklist?.map((chk, chkIdx) => (
                            <div key={chk.id} className={cn("flex items-center gap-3 p-4 rounded-2xl border group/chk transition-all", chk.completed ? "bg-green-50/20 border-green-100" : "bg-white border-slate-100 shadow-sm")}>
                              <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklistItem(selectedOperationalContract!.id, idx, chk.id)} />
                              <div className="flex-1">
                                <p className={cn("text-[10px] font-black uppercase leading-tight", chk.completed && "line-through text-slate-400")}>{chk.label}</p>
                                {chk.completed && chk.completedAt && (
                                  <p className="text-[7px] font-bold text-green-600 uppercase mt-0.5">OK il {chk.completedAt}</p>
                                )}
                              </div>
                              <div className="flex gap-0.5 opacity-0 group-hover/chk:opacity-100 transition-opacity">
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, idx, chkIdx, 'up')}><ChevronUp className="h-3 w-3" /></Button>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, idx, chkIdx, 'down')}><ChevronDown className="h-3 w-3" /></Button>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleRemoveCheckItem(selectedOperationalContract!.id, idx, chk.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0">
              <Button variant="outline" onClick={() => setViewingOperationalId(null)} className="font-bold rounded-2xl h-12 px-10">Chiudi Lavorazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Selezione Template Checklist */}
        <Dialog open={isTemplateModalOpen} onOpenChange={(open) => { setIsTemplateModalOpen(open); if(!open) { setTargetTemplateContractId(null); setTargetTemplateItemIdx(null); } }}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <DialogTitle className="text-2xl font-black uppercase flex items-center gap-3"><ListTodo className="h-8 w-8 text-primary" /> Seleziona Template</DialogTitle>
              <DialogDescription className="font-bold text-[10px] uppercase text-primary">Scegli una checklist predefinita da importare</DialogDescription>
            </DialogHeader>
            <div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto">
              {checklistTemplates.map(tpl => (
                <Card key={tpl.id} className="p-5 rounded-2xl border-2 border-transparent bg-slate-50/50 hover:bg-white hover:border-primary/20 hover:shadow-md transition-all cursor-pointer group" onClick={() => handleImportChecklistTemplate(tpl)}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-black uppercase text-sm text-slate-800">{tpl.name}</h4>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">{tpl.items.length} voci incluse</p>
                    </div>
                    <Plus className="h-5 w-5 text-slate-300 group-hover:text-primary transition-colors" />
                  </div>
                </Card>
              ))}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end">
              <Button variant="ghost" onClick={() => setIsTemplateModalOpen(false)} className="font-bold">Annulla</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Sospensione */}
        <Dialog open={isSuspensionModalOpen} onOpenChange={setIsSuspensionModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 bg-amber-50 border-b border-amber-100">
              <div className="flex items-center gap-4"><div className="p-3 bg-amber-100 text-amber-600 rounded-2xl shadow-sm"><AlertTriangle className="h-8 w-8" /></div><div><DialogTitle className="text-xl font-black text-amber-900">Blocco Lavorazione</DialogTitle></div></div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Descrivi l'impedimento tecnico *</Label>
                <Textarea placeholder="Indica il motivo della sospensione (es. mancano dati corsisti, planimetria non leggibile...)" className="min-h-[150px] rounded-2xl border-slate-200 bg-slate-50 font-medium" value={suspensionData || ""} onChange={e=>setSuspensionReason(e.target.value)} />
              </div>
            </div>
            <DialogFooter className="p-8 bg-slate-50 border-t flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={()=>{setIsSuspensionModalOpen(false); setTargetSuspensionContractId(null);}} className="font-bold">Annulla</Button>
              <Button onClick={handleConfirmSuspension} disabled={!suspensionData.trim()} className="bg-amber-600 hover:bg-amber-700 text-white font-black px-10 rounded-xl shadow-lg h-12">Invia Segnalazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Gestione Incassi */}
        <Dialog open={!!viewingPaymentsId} onOpenChange={(open) => !open && setViewingPaymentsId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-green-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg">
                  <Banknote className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Gestione Finanziaria {selectedPaymentContract?.id}</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-green-600 mt-1">Monitoraggio incassi e piano rateale</p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-50/30">
              <div className="p-10 space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card className="p-6 bg-white border-none shadow-sm rounded-3xl">
                    <p className="text-[10px] font-black uppercase text-slate-400 mb-1">Totale Contratto (Lordo)</p>
                    <p className="text-2xl font-black text-slate-800">€{paymentStats.total.toLocaleString('it-IT')}</p>
                  </Card>
                  <Card className="p-6 bg-green-50 border-none shadow-sm rounded-3xl">
                    <p className="text-[10px] font-black uppercase text-green-600 mb-1">Totale Incassato</p>
                    <p className="text-2xl font-black text-green-700">€{paymentStats.paid.toLocaleString('it-IT')}</p>
                  </Card>
                  <Card className="p-6 bg-primary/5 border-none shadow-sm rounded-3xl">
                    <p className="text-[10px] font-black uppercase text-primary mb-1">Residuo da Incassare</p>
                    <p className="text-2xl font-black text-primary">€{paymentStats.residual.toLocaleString('it-IT')}</p>
                  </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                  <div className="space-y-6">
                    <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 border-b pb-3">
                      <Wallet className="h-5 w-5 text-green-600" /> Storico Incassi e Registrazione
                    </h4>
                    
                    {isAdminOrOffice && (
                      <Card className="p-6 rounded-[2rem] bg-white border-none shadow-md space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase ml-1">Importo (€)</Label>
                            <input 
                              type="number" 
                              step="0.01" 
                              value={newPaymentAmount} 
                              onChange={e=>setNewPaymentAmount(e.target.value)} 
                              className="w-full h-11 px-3 rounded-xl bg-slate-50 border-none shadow-inner font-black text-green-600" 
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase ml-1">Data</Label>
                            <input 
                              type="date" 
                              value={newPaymentDate} 
                              onChange={e=>setNewPaymentDate(e.target.value)} 
                              className="w-full h-11 px-3 rounded-xl bg-slate-50 border-none shadow-inner" 
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase ml-1">Metodo</Label>
                          <Select value={newPaymentMethod} onValueChange={setNewPaymentMethod}>
                            <SelectTrigger className="h-11 rounded-xl font-bold uppercase text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="bonifico">Bonifico Bancario</SelectItem>
                              <SelectItem value="assegno">Assegno</SelectItem>
                              <SelectItem value="contanti">Contanti</SelectItem>
                              <SelectItem value="carta">Carta di Credito</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase ml-1">Note Incasso</Label>
                          <Input value={newPaymentNote} onChange={e=>setNewPaymentNote(e.target.value)} placeholder="es. Saldo fattura..." className="h-11 rounded-xl bg-slate-50" />
                        </div>
                        <Button onClick={handleAddPaymentEntry} disabled={!newPaymentAmount} className="w-full h-12 bg-green-600 hover:bg-green-700 text-white font-black rounded-xl gap-2 shadow-lg">
                          <Plus className="h-5 w-5" /> Registra Pagamento
                        </Button>
                      </Card>
                    )}

                    <div className="space-y-3">
                      <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Storico Movimenti</h5>
                      <div className="space-y-2">
                        {selectedPaymentContract?.initialPayment && selectedPaymentContract.initialPayment > 0 && (
                          <div className="flex items-center justify-between p-4 bg-green-50/50 rounded-2xl border border-green-100 shadow-sm">
                            <div>
                              <p className="text-xs font-black text-green-700 uppercase">€{selectedPaymentContract.initialPayment.toLocaleString('it-IT')} - Acconto alla stipula</p>
                              <p className="text-[9px] font-bold text-slate-400">{selectedPaymentContract.startDate}</p>
                            </div>
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          </div>
                        )}
                        {selectedPaymentContract?.payments?.map(p => (
                          <div key={p.id} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm group">
                            <div>
                              <p className="text-xs font-black text-slate-700 uppercase">€{p.amount.toLocaleString('it-IT')} - {p.method}</p>
                              <p className="text-[9px] font-bold text-slate-400">{p.date} {p.note && `• ${p.note}`}</p>
                            </div>
                            {isAdminOrOffice && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemovePaymentEntry(p.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between border-b pb-3">
                      <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2">
                        <CalendarDays className="h-5 w-5 text-green-600" /> Piano di Ammortamento
                      </h4>
                      {isAdminOrOffice && (
                        <Button variant="ghost" size="sm" className="h-8 text-[10px] font-black uppercase text-green-600 hover:bg-green-50" onClick={handleAddInstallment}>
                          <Plus className="h-3.5 w-3.5 mr-1.5" /> Aggiungi Rata
                        </Button>
                      )}
                    </div>
                    <div className="space-y-4">
                      {selectedPaymentContract?.installments?.map((inst, idx) => (
                        <Card key={idx} className={cn("p-5 rounded-[1.5rem] border-2 transition-all group", inst.paid ? "bg-green-50/50 border-green-200" : "bg-white border-transparent shadow-sm")}>
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                              <Checkbox checked={inst.paid} onCheckedChange={() => isAdminOrOffice && handleToggleInstallmentPaid(idx)} disabled={!isAdminOrOffice} />
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                  <Label className="text-[8px] font-black uppercase text-slate-400">Scadenza</Label>
                                  <Input type="text" value={inst.date} onChange={e => handleUpdateInstallment(idx, { date: e.target.value })} disabled={!isAdminOrOffice} className="h-8 w-28 text-[10px] font-bold p-2 bg-slate-50 border-none" />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-[8px] font-black uppercase text-slate-400">Importo (€)</Label>
                                  <Input type="number" step="0.01" value={inst.amount} onChange={e => handleUpdateInstallment(idx, { amount: parseFloat(e.target.value)||0 })} disabled={!isAdminOrOffice} className="h-8 w-24 text-[10px] font-black p-2 bg-slate-50 border-none text-green-600" />
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              {inst.paid && (
                                <div className="text-right">
                                  <p className="text-[8px] font-black text-green-600 uppercase">Incassata il</p>
                                  <p className="text-[10px] font-bold text-slate-600">{inst.paidDate}</p>
                                </div>
                              )}
                              {isAdminOrOffice && (
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemoveInstallment(idx)}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0">
              <Button variant="outline" onClick={() => setViewingPaymentsId(null)} className="font-bold rounded-2xl h-12 px-10">Chiudi Gestione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Hidden Inputs for Wizard File Management */}
        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*,.pdf" onChange={handleTraineeAiScan} />
        <input type="file" className="hidden" ref={traineeExcelInputRef} accept=".xlsx,.xls" onChange={(e) => targetTraineeItemIdx !== null && handleTraineeExcelImport(e, targetTraineeItemIdx)} />
        <input type="file" className="hidden" ref={attachmentInputRef} onChange={handleUploadAttachment} />
        <input type="file" className="hidden" ref={detailAttachmentInputRef} onChange={handleUploadDetailAttachment} />
        <input type="file" className="hidden" ref={resolutionFileInputRef} multiple onChange={handleFileChange} />
        <input type="file" className="hidden" ref={integrationFileInputRef} multiple onChange={handleIntegrationFileChange} />
      </div>
    </DashboardLayout>
  );
}
