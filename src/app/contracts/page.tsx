
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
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
  FileText, 
  Paperclip, 
  ChevronRight, 
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  CheckCircle2, 
  Mail,
  PlusCircle,
  Users,
  History,
  Phone,
  MessageSquare,
  Euro,
  Edit2,
  UserPlus,
  AlertTriangle,
  Percent,
  Save,
  PenTool,
  Scan,
  RefreshCw,
  Link2,
  ArrowRight,
  ClipboardList,
  Banknote,
  Copy,
  Layers,
  CheckCircle,
  Clock,
  ListTodo,
  Info,
  Archive,
  Pencil,
  Wallet,
  FileBadge,
  ShieldCheck,
  Send,
  LayoutGrid,
  FileSpreadsheet,
  ChevronUp,
  ChevronDown,
  FolderPlus,
  User,
  CalendarDays,
  StickyNote,
  Import,
  MessageCircle,
  CornerDownRight,
  FileEdit,
  Settings2,
  Sparkles,
  PauseCircle,
  PlayCircle,
  AlertCircle,
  Flame,
  ArrowRightLeft,
  Calendar,
  Zap
} from "lucide-react";
import { useState, useEffect, useMemo, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, addMonths, startOfDay, endOfDay, isValid, isPast, isWithinInterval, differenceInDays, subMonths, startOfMonth, endOfMonth } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Contract, Client, TraineeInfo, ContractLineItem, Service, Installment, PaymentEntry, PaymentStatus, OperationalChecklistItem, IntegrationEntry, ResolutionEntry, ChecklistTemplate, Quote, SystemUser } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useQuotes } from "@/lib/contexts/QuotesContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser, useStorage } from "@/firebase";
import { cn } from "@/lib/utils";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";
import ClientForm from "@/components/clients/ClientForm";
import * as XLSX from 'xlsx';
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { sendOtpEmail, sendDocumentNotificationEmail } from "@/app/lib/mail-actions";
import { populateInspectionReport } from "@/ai/flows/ai-inspection-report-populator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const calculateTotalLordoForContract = (contract: Contract) => {
  const items = contract.items || [];
  const adjType = contract.adjustmentType || 'none';
  const adjPerc = contract.adjustmentPercentage || 0;
  const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);

  let totalTaxable = 0;
  let totalVat = 0;

  items.forEach(item => {
    const billableCount = (item.trainees && item.trainees.length > 0) 
      ? item.trainees.filter(t => !t.isFree).length 
      : (item.qty || 1);
    
    const itemBase = item.price * billableCount;
    const itemAdjustedTaxable = itemBase * adjFactor;
    const itemVat = itemAdjustedTaxable * ((item.taxRate ?? 22) / 100);

    totalTaxable += itemAdjustedTaxable;
    totalVat += itemVat;
  });

  return totalTaxable + totalVat;
};

export function ContrattiContent() {
  const { jobs: allJobs, isLoading: isJobsLoading, addJob, updateJob, deleteJob } = useJobs();
  const { clients: allClients, isLoading: isClientsLoading, addClient } = useClients();
  const { quotes, isQuotesLoading } = useQuotes();
  const { users, isLoading: isUsersLoading } = useUsers();
  const { services: catalogServices, categories, checklistTemplates, mailSettings, companySettings } = useServices();
  const { addNotification } = useNotifications();
  const { user: firebaseUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();
  const searchParams = useSearchParams();

  const [isMounted, setIsMounted] = useState(false);
  
  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const traineeExcelInputRef = useRef<HTMLInputElement>(null);
  const wizardAttachmentInputRef = useRef<HTMLInputElement>(null);
  const integrationFileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [processingStatusFilter, setProcessingStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [activeListTab, setActiveListTab] = useState<"active" | "drafts" | "archived">("active");
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [isSuspendedModalOpen, setIsSuspendedModalOpen] = useState(false);

  const [isIntegrationModalOpen, setIsIntegrationModalOpen] = useState(false);
  const [newIntegrationMessage, setNewIntegrationMessage] = useState("");
  const [newIntegrationFiles, setNewIntegrationFiles] = useState<Array<{ name: string, size: string, file: File }>>([]);
  const [isUploadingIntegration, setIsUploadingIntegration] = useState(false);

  const [isPostAcquisitionModalOpen, setIsPostAcquisitionModalOpen] = useState(false);
  const [lastAcquiredContractId, setLastAcquiredContractId] = useState<string | null>(null);
  const [lastAcquiredClientName, setLastAcquiredClientName] = useState("");
  const [lastAcquiredClientEmail, setLastAcquiredClientEmail] = useState("");

  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [targetTemplateContractId, setTargetTemplateContractId] = useState<string | null>(null);
  const [targetTemplateItemIdx, setTargetTemplateItemIdx] = useState<number | 'global' | null>(null);

  const [newCheckLabels, setNewCheckLabels] = useState<Record<string, string>>({});

  const [isSuspensionModalOpen, setIsSuspensionModalOpen] = useState(false);
  const [suspensionData, setSuspensionReason] = useState("");
  const [targetContractId, setTargetContractId] = useState<string | null>(null);
  const [targetItemIdx, setTargetItemIdx] = useState<number | null>(null);

  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [resolutionContractId, setResolutionContractId] = useState<string | null>(null);
  const [resolutionMessage, setResolutionMessage] = useState("");
  const [resolutionFiles, setResolutionFiles] = useState<Array<{ name: string, size: string, file: File }>>([]);
  const [isResolving, setIsResolving] = useState(false);
  const resolutionFileInputRef = useRef<HTMLInputElement>(null);

  const [isOverdueWarningOpen, setIsOverdueWarningOpen] = useState(false);
  const [overdueContractsForWarning, setOverdueContractsForWarning] = useState<any[]>([]);

  const [isProposedDeadlinesModalOpen, setIsProposedDeadlinesModalOpen] = useState(false);
  const [proposedDeadlines, setProposedDeadlines] = useState<any[]>([]);
  const [selectedProposedIds, setSelectedProposedIds] = useState<string[]>([]);

  const [wizardStep, setStep] = useState(1);
  const [clientType, setClientCreationMode] = useState<"existing" | "manual" | "quote">("existing");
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
    installmentsCount: 2,
    globalAssignedToIds: [],
    attachments: [],
    officeNotes: "",
    technicalDeadline: format(new Date(), 'yyyy-MM-dd')
  });

  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({ name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false, trainingType: 'nuova' });
  const [editingTraineeId, setEditingTraineeId] = useState<{ itemIdx: number, traineeId: string } | null>(null);
  const [isScanningTrainees, setIsScanningTrainees] = useState(false);
  const [targetTraineeItemIdx, setTargetTraineeItemIdx] = useState<number | null>(null);

  const [newPaymentAmount, setNewPaymentAmount] = useState<string>("");
  const [newPaymentDate, setNewPaymentDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [newPaymentMethod, setNewPaymentMethod] = useState<string>("bonifico");
  const [newPaymentNote, setNewPaymentNote] = useState<string>("");
  const [newInstallmentsCount, setNewInstallmentsCount] = useState<number>(2);
  const [newFirstInstallmentDate, setNewFirstInstallmentDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));

  const [signatureMethod, setSignatureMethod] = useState<'grafica' | 'otp' | 'email_otp'>('grafica');
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [randomOtp, setRandomOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [isSendingMail, setIsSendingMail] = useState(false);
  const [isSendingPublicLink, setIsSendingPublicLink] = useState(false);

  const [isTraineeSelectionModalOpen, setIsTraineeSelectionModalOpen] = useState(false);
  const [targetTraineeSelectionItemIdx, setTargetTraineeSelectionItemIdx] = useState<number | null>(null);
  const [selectedTraineesToImport, setSelectedTraineesToImport] = useState<TraineeInfo[]>([]);

  const [detailOfficeNotes, setDetailOfficeNotes] = useState("");
  const [detailTechnicalDeadline, setDetailTechnicalDeadline] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const detailAttachmentInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted) {
      const docId = searchParams.get('id');
      if (docId) setViewingContractId(docId);
    }
  }, [isMounted, searchParams]);

  const currentUserProfile = useMemo(() => {
    if (!firebaseUser || !users.length) return null;
    return users.find(u => u.id === firebaseUser.uid) || users.find(u => u.email.toLowerCase() === firebaseUser.email?.toLowerCase());
  }, [firebaseUser, users]);

  const myIdentityAliases = useMemo(() => {
    if (!firebaseUser || !users.length) return [];
    const email = firebaseUser.email?.toLowerCase();
    return users
      .filter(u => u.email.toLowerCase() === email || u.id === firebaseUser.uid)
      .map(u => u.id);
  }, [firebaseUser, users]);

  const isAdminOrOffice = useMemo(() => {
    if (!currentUserProfile) return false;
    return currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio' || currentUserProfile.email === 'vinsystem@chemichal.net';
  }, [currentUserProfile]);

  const getPaymentBadge = (status?: string) => {
    switch (status) {
      case 'saldato': return <Badge className="bg-green-600 text-[8px] h-4 uppercase font-black">Saldato</Badge>;
      case 'parziale': return <Badge className="bg-blue-50 text-[8px] h-4 uppercase font-black text-blue-700 border-blue-200">Parziale</Badge>;
      case 'pagamento_rateale': return <Badge className="bg-purple-600 text-[8px] h-4 uppercase font-black text-white">Rateale</Badge>;
      case 'da_incassare': return <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50 text-[8px] h-4 uppercase font-black">Da Incassare</Badge>;
      case 'insoluto': return <Badge variant="destructive" className="text-[8px] h-4 uppercase font-black">Insoluto</Badge>;
      default: return <Badge variant="secondary" className="text-[8px] h-4 uppercase font-black">N/D</Badge>;
    }
  };

  const accessibleClients = useMemo(() => {
    if (!currentUserProfile || isClientsLoading) return [];
    if (isAdminOrOffice) return allClients.filter(c => !c.isArchived);
    const fullTeamIds = Array.from(new Set([...myIdentityAliases, ...(currentUserProfile.managedConsultantIds || [])]));
    return allClients.filter(c => !c.isArchived && (c.assignedUserIds || []).some(uid => fullTeamIds.includes(uid)));
  }, [allClients, currentUserProfile, isAdminOrOffice, myIdentityAliases, isClientsLoading]);

  const availableQuotesToImport = useMemo(() => {
    if (!currentUserProfile || isQuotesLoading) return [];
    let base = quotes.filter(q => q.status !== 'converted');
    if (!isAdminOrOffice) {
      const fullTeamIds = Array.from(new Set([...myIdentityAliases, ...(currentUserProfile.managedConsultantIds || [])]));
      base = base.filter(q => fullTeamIds.includes(q.createdBy));
    }
    return base;
  }, [quotes, currentUserProfile, isAdminOrOffice, myIdentityAliases, isQuotesLoading]);

  const selectedViewContract = useMemo(() => allJobs.find(j => j.id === viewingContractId), [allJobs, viewingContractId]);
  const selectedViewClient = useMemo(() => allClients.find(c => c.id === selectedViewContract?.clientId), [allClients, selectedViewContract]);

  const paymentStats = useMemo(() => {
    if (!selectedViewContract) return { total: 0, paid: 0, residual: 0 };
    const total = calculateTotalLordoForContract(selectedViewContract);
    const initial = selectedViewContract.initialPayment || 0;
    const directPayments = (selectedViewContract.payments || []).reduce((acc, p) => acc + p.amount, 0);
    const installmentsPaid = (selectedViewContract.installments || []).filter(i => i.paid).reduce((iAcc, inst) => iAcc + inst.amount, 0);
    const paid = initial + directPayments + installmentsPaid;
    const residual = Math.max(0, total - paid);
    return { total, paid, residual };
  }, [selectedViewContract]);

  const financialSummary = useMemo(() => {
    const items = newContractData.items || [];
    const adjType = newContractData.adjustmentType || 'none';
    const adjPerc = newContractData.adjustmentPercentage || 0;
    const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
    let totalTaxable = 0;
    let totalVat = 0;
    items.forEach(item => {
      const billableCount = (item.trainees && item.trainees.length > 0) ? item.trainees.filter(t => !t.isFree).length : (item.qty || 1);
      const itemBase = item.price * billableCount;
      const itemAdjustedTaxable = itemBase * adjFactor;
      const itemVat = itemAdjustedTaxable * ((item.taxRate ?? 22) / 100);
      totalTaxable += itemAdjustedTaxable;
      totalVat += itemVat;
    });
    return { taxable: totalTaxable, vat: totalVat, grandTotal: totalTaxable + totalVat };
  }, [newContractData.items, newContractData.adjustmentType, newContractData.adjustmentPercentage]);

  const availableTraineesToCopy = useMemo(() => {
    if (targetTraineeSelectionItemIdx === null) return [];
    const traineesMap = new Map<string, TraineeInfo>();
    
    (newContractData.items || []).forEach((item, idx) => {
      if (idx === targetTraineeSelectionItemIdx) return;
      item.trainees?.forEach(t => {
        if (t.name) traineesMap.set(t.name.toLowerCase().trim(), t);
      });
    });

    const client = allClients.find(c => c.id === newContractData.clientId);
    if (client?.orgChart) {
      client.orgChart.forEach(m => {
        if (m.name) {
          traineesMap.set(m.name.toLowerCase().trim(), {
            name: m.name,
            jobRole: m.role,
            email: m.email || "",
            phone: m.phone || "",
            birthPlace: "",
            birthDate: "",
            isFree: false,
            trainingType: 'nuova'
          });
        }
      });
    }
    return Array.from(traineesMap.values()).sort((a,b) => a.name.localeCompare(b.name));
  }, [newContractData.items, newContractData.clientId, targetTraineeSelectionItemIdx, allClients]);

  const adjustedTotal = financialSummary.taxable;
  const grandTotal = financialSummary.grandTotal;
  const totalVat = financialSummary.vat;

  const filteredJobs = useMemo(() => {
    if (!isMounted || !currentUserProfile || isJobsLoading || isClientsLoading || isUsersLoading) return [];
    let baseJobs = allJobs;
    if (!isAdminOrOffice) {
      const fullTeamIds = Array.from(new Set([...myIdentityAliases, ...(currentUserProfile.managedConsultantIds || [])]));
      baseJobs = allJobs.filter(j => {
        const client = allClients.find(c => c.id === j.clientId);
        return fullTeamIds.includes(j.createdBy || "") || (client?.assignedUserIds || []).some(uid => fullTeamIds.includes(uid));
      });
    }
    
    baseJobs = baseJobs.filter(j => j.status !== 'scheduled');

    if (activeListTab === 'active') baseJobs = baseJobs.filter(j => j.status === 'active');
    else if (activeListTab === 'drafts') baseJobs = baseJobs.filter(j => j.status === 'draft');
    else baseJobs = baseJobs.filter(j => j.status === 'archiviata');

    return baseJobs.filter(j => {
      const client = allClients.find(c => c.id === j.clientId);
      const matchesProtocol = !protocolFilter || j.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const clientNameMatch = client?.name || j.clientName || "";
      const matchesClient = !clientFilter || clientNameMatch.toLowerCase().includes(clientFilter.toLowerCase());
      const matchesCreator = creatorFilter === "all" || j.createdBy === creatorFilter;
      const matchesPayment = paymentStatusFilter === "all" || j.paymentStatus === paymentStatusFilter;
      
      let matchesProcessing = true;
      if (processingStatusFilter !== 'all') {
        const totalChecks = (j.globalChecklist?.length || 0) + (j.items?.flatMap(it => it.operationalChecklist || []).length || 0);
        const doneChecks = (j.globalChecklist?.filter(c => c.completed).length || 0) + (j.items?.flatMap(it => it.operationalChecklist || []).filter(c => c.completed).length || 0);
        const progress = totalChecks > 0 ? Math.round((doneChecks / totalChecks) * 100) : 0;
        if (processingStatusFilter === 'suspended') matchesProcessing = j.items?.some(it => it.status === 'suspended') || false;
        else if (processingStatusFilter === 'completed') matchesProcessing = progress === 100;
        else if (processingStatusFilter === 'in_progress') matchesProcessing = progress >= 1 && progress < 100;
        else if (processingStatusFilter === 'not_assigned') matchesProcessing = (!j.globalAssignedToIds || j.globalAssignedToIds.length === 0);
      }

      let matchesDate = true;
      if (dateFrom || dateTo) {
        try {
          const jDate = parseISO(j.startDate);
          const start = dateFrom ? startOfDay(parseISO(dateFrom)) : new Date(0);
          const end = dateTo ? endOfDay(parseISO(dateTo)) : new Date(8640000000000000);
          matchesDate = isWithinInterval(jDate, { start, end });
        } catch (e) {
          matchesDate = true;
        }
      }

      return matchesProtocol && matchesClient && matchesCreator && matchesPayment && matchesProcessing && matchesDate;
    }).sort((a, b) => b.id.localeCompare(a.id));
  }, [allJobs, allClients, isMounted, protocolFilter, clientFilter, creatorFilter, paymentStatusFilter, processingStatusFilter, activeListTab, currentUserProfile, myIdentityAliases, isAdminOrOffice, isJobsLoading, isClientsLoading, isUsersLoading, dateFrom, dateTo]);

  const suspendedContractsList = useMemo(() => {
    if (!isMounted || !currentUserProfile || isJobsLoading) return [];
    const list: any[] = [];
    
    let baseJobs = allJobs;
    if (!isAdminOrOffice) {
      const fullTeamIds = Array.from(new Set([...myIdentityAliases, ...(currentUserProfile.managedConsultantIds || [])]));
      baseJobs = allJobs.filter(j => {
        const client = allClients.find(c => c.id === j.clientId);
        return fullTeamIds.includes(j.createdBy || "") || (client?.assignedUserIds || []).some(uid => fullTeamIds.includes(uid));
      });
    }

    baseJobs.forEach(j => {
      if (j.status === 'scheduled' || j.status === 'draft') return;
      const client = allClients.find(c => c.id === j.clientId);
      if (!client || client.isArchived) return;

      j.items?.forEach((item, index) => {
        if (item.status === 'suspended') {
          list.push({
            id: j.id,
            jobId: j.id,
            clientId: j.clientId,
            clientName: client.name,
            serviceName: item.name,
            reason: item.suspensionInfo?.reason || "Motivazione non specificata",
            date: item.suspensionInfo?.date || "N/D",
            itemIndex: index
          });
        }
      });
    });
    return list;
  }, [allJobs, allClients, isMounted, currentUserProfile, isAdminOrOffice, myIdentityAliases, isJobsLoading]);

  const paginatedJobs = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredJobs.slice(startIndex, startIndex + pageSize);
  }, [filteredJobs, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredJobs.length / pageSize);

  const wizardInstallments = useMemo(() => {
    if (newContractData.paymentMethod !== 'pagamento_rateale' || !newContractData.installmentsCount || newContractData.installmentsCount < 2) return [];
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
  }, [newContractData.paymentMethod, newContractData.installmentsCount, newContractData.initialPayment, grandTotal, newContractData.startDate, newContractData.firstInstallmentDate]);

  const handleConfirmTraineeSelection = () => {
    if (targetTraineeSelectionItemIdx === null || selectedTraineesToImport.length === 0) return;
    const nextItems = [...(newContractData.items || [])];
    const currentTrainees = [...(nextItems[targetTraineeSelectionItemIdx].trainees || [])];
    const traineesToAdd = selectedTraineesToImport.map(t => ({ ...t, id: `T-COPY-${Date.now()}-${Math.random()}` }));
    nextItems[targetTraineeSelectionItemIdx].trainees = [...currentTrainees, ...traineesToAdd];
    nextItems[targetTraineeSelectionItemIdx].qty = nextItems[targetTraineeSelectionItemIdx].trainees.length;
    setNewContractData({ ...newContractData, items: nextItems });
    setIsTraineeSelectionModalOpen(false);
    setTargetTraineeSelectionItemIdx(null);
    setSelectedTraineesToImport([]);
    toast({ title: "Partecipanti Importati" });
  };

  const handleImportQuote = (quote: Quote) => {
    setNewContractData({
      ...newContractData,
      clientId: quote.clientId || "",
      groupId: quote.id,
      items: quote.items.map(item => {
        const srv = catalogServices.find(s => s.id === item.serviceId);
        const checklist = srv?.defaultChecklistId ? checklistTemplates.find(t => t.id === srv.defaultChecklistId)?.items.map(label => ({ id: `CHK-TPL-${Math.random()}-${Date.now()}`, label, completed: false } as OperationalChecklistItem)) : [];
        return { ...item, operationalChecklist: checklist, status: 'pending' };
      }),
      adjustmentType: quote.adjustmentType,
      adjustmentPercentage: quote.adjustmentPercentage,
      value: quote.value
    });
    if (!quote.clientId) {
      setNewClientData({ name: quote.clientName, vatNumber: quote.vatNumber || "", email: quote.email || "", phone: quote.phone || "", address: quote.address || "", city: quote.city || "", province: quote.province || "" });
    }
    toast({ title: "Preventivo Importato" });
  };

  const handleNextStep = () => {
    if (wizardStep === 1) {
      if (clientType === 'existing') {
        if (!newContractData.clientId) {
          toast({ title: "Attenzione", description: "Seleziona un cliente.", variant: "destructive" });
          return;
        }
      } else if (clientType === 'quote') {
        if (!newContractData.groupId) {
          toast({ title: "Attenzione", description: "Seleziona un preventivo.", variant: "destructive" });
          return;
        }
      } else {
        if (!newClientData.name || !newClientData.email || !newClientData.vatNumber) {
          toast({ title: "Attenzione", description: "Compila i dati obbligatori.", variant: "destructive" });
          return;
        }
        setNewContractData(prev => ({
          ...prev,
          clientName: newClientData.name,
          vatNumber: newClientData.vatNumber,
          email: newClientData.email,
          phone: newClientData.phone,
          address: newClientData.address,
          city: newClientData.city,
          province: newClientData.province
        }));
      }
    }
    if (wizardStep === 2 && (!newContractData.items || newContractData.items.length === 0)) {
      toast({ title: "Attenzione", description: "Seleziona almeno un servizio.", variant: "destructive" });
      return;
    }
    setStep(prev => prev + 1);
  };

  const handleSaveContract = async (status: 'active' | 'draft') => {
    if (!currentUserProfile) return;
    let targetClientId = newContractData.clientId;
    let targetClientName = "";
    let targetClientEmail = "";

    if ((clientType === 'manual' || (clientType === 'quote' && !newContractData.clientId)) && !editingJobId) {
      const newId = `CLI-${Date.now()}`;
      const clientPayload: Client = { ...newClientData, id: newId, assignedUserIds: [currentUserProfile.id], createdAt: new Date().toISOString(), contractIds: [], documents: [], orgChart: [], isArchived: false, isLegalSameAsOperating: true, legalRepresentative: "" } as Client;
      await addClient(JSON.parse(JSON.stringify(clientPayload)));
      targetClientId = newId;
      targetClientName = newClientData.name || "";
      targetClientEmail = newClientData.email || "";
    } else {
      const client = allClients.find(c => c.id === targetClientId);
      targetClientName = client?.name || "";
      targetClientEmail = client?.email || "";
    }
    
    let finalSignature: any = null;
    if (status === 'active') {
      if (signatureMethod === 'grafica' && hasSignature) finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL('image/png') };
      else if ((signatureMethod === 'otp' || signatureMethod === 'email_otp') && enteredOtp === randomOtp) finalSignature = { method: signatureMethod, otpDetails: { code: randomOtp, timestamp: new Date().toISOString() } };
    }
    const uniqueId = editingJobId || `PRT-${format(new Date(), 'yyyyMMdd-HHmmss')}`;
    const startDate = status === 'active' ? format(new Date(), 'yyyy-MM-dd') : (newContractData.startDate || format(new Date(), 'yyyy-MM-dd'));

    const finalContract: Contract = { 
      ...newContractData, 
      id: uniqueId, 
      clientId: targetClientId!, 
      status, 
      startDate, 
      value: adjustedTotal, 
      createdBy: newContractData.createdBy || currentUserProfile.id, 
      paymentStatus: status === 'draft' ? 'da_incassare' : ((newContractData.initialPayment || 0) >= grandTotal - 0.01 ? 'saldato' : (wizardInstallments.length > 0 ? 'pagamento_rateale' : 'da_incassare')), 
      installments: wizardInstallments, 
      signature: finalSignature || newContractData.signature || null 
    } as Contract;
    
    if (editingJobId) updateJob(editingJobId, JSON.parse(JSON.stringify(finalContract)));
    else {
      addJob(JSON.parse(JSON.stringify(finalContract)));
    }

    if (status === 'active') {
      addNotification({ 
        title: "Nuovo Contratto Acquisito", 
        message: `Nuova pratica ${finalContract.id} per ${targetClientName || 'N/D'}.`, 
        type: 'system', 
        metadata: { contractId: finalContract.id, clientName: targetClientName } 
      });
      
      setLastAcquiredContractId(uniqueId);
      setLastAcquiredClientName(targetClientName);
      setLastAcquiredClientEmail(targetClientEmail);
      setIsPostAcquisitionModalOpen(true);

      const itemsWithSource = finalContract.items?.filter(it => it.sourceUniqueId);
      if (itemsWithSource && itemsWithSource.length > 0) {
        const updatesByJob: Record<string, number[]> = {};
        itemsWithSource.forEach(it => {
          const parts = it.sourceUniqueId!.split('-');
          const jobId = parts.slice(0, -1).join('-');
          const idx = parseInt(parts[parts.length - 1]);
          if (!updatesByJob[jobId]) updatesByJob[jobId] = [];
          updatesByJob[jobId].push(idx);
        });

        Object.entries(updatesByJob).forEach(([jobId, indices]) => {
          const originalJob = allJobs.find(j => j.id === jobId);
          if (originalJob && originalJob.items) {
            const nextItems = [...originalJob.items];
            indices.forEach(idx => {
              if (nextItems[idx]) {
                nextItems[idx] = { ...nextItems[idx], status: 'in_progress' };
              }
            });
            updateJob(jobId, { items: nextItems });
          }
        });
      }
    }

    setIsNewJobOpen(false); 
    resetWizard(); 
    toast({ title: status === 'active' ? "Contratto Salvato" : "Bozza Salvata" });
  };

  const handleIntegrationFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newList = [...newIntegrationFiles];
    for (let i = 0; i < files.length; i++) {
      newList.push({
        name: files[i].name,
        size: (files[i].size / 1024).toFixed(1) + " KB",
        file: files[i]
      });
    }
    setNewIntegrationFiles(newList);
  };

  const handleSaveIntegration = async () => {
    const contractToUpdateId = viewingContractId || resolutionContractId;
    if (!contractToUpdateId || !newIntegrationMessage.trim() || !currentUserProfile) return;
    
    setIsUploadingIntegration(true);
    try {
      const uploadedAttachments = [];
      for (const item of newIntegrationFiles) {
        const path = `contracts/${contractToUpdateId}/integrations/${Date.now()}_${item.name}`;
        const url = await uploadFileToStorage(storage, item.file, path);
        uploadedAttachments.push({ name: item.name, size: item.size, url });
      }

      const newEntry: IntegrationEntry = {
        id: `INT-${Date.now()}`,
        message: newIntegrationMessage.trim(),
        authorId: currentUserProfile.id,
        authorName: currentUserProfile.name,
        createdAt: format(new Date(), 'dd-MM-yyyy HH:mm'),
        attachments: uploadedAttachments
      };

      const job = allJobs.find(j => j.id === contractToUpdateId);
      if (job) {
        const nextIntegrations = [...(job.integrations || []), newEntry];
        updateJob(contractToUpdateId, { integrations: nextIntegrations });
      }
      
      toast({ title: "Integrazione Aggiunta" });
      setIsIntegrationModalOpen(false);
      setNewIntegrationMessage("");
      setNewIntegrationFiles([]);
    } catch (err) {
      toast({ title: "Errore caricamento", variant: "destructive" });
    } finally {
      setIsUploadingIntegration(false);
    }
  };

  const handleResolveSuspension = async () => {
    if (!resolutionContractId || !resolutionMessage.trim() || !currentUserProfile) return;
    setIsResolving(true);
    try {
      const job = allJobs.find(j => j.id === resolutionContractId);
      if (!job) throw new Error("Contratto non trovato");

      const uploadedFiles = [];
      for (const item of resolutionFiles) {
        const path = `resolutions/${resolutionContractId}/${Date.now()}_${item.name}`;
        const url = await uploadFileToStorage(storage, item.file, path);
        uploadedFiles.push({ name: item.name, size: item.size, url });
      }

      const resolution: ResolutionEntry = {
        id: `RES-${Date.now()}`,
        message: resolutionMessage.trim(),
        files: uploadedFiles,
        authorId: currentUserProfile.id,
        authorName: currentUserProfile.name,
        createdAt: format(new Date(), 'dd-MM-yyyy HH:mm')
      };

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

      toast({ title: "Sospensione Risolta", description: "La pratica è stata riportata in lavorazione." });
      setIsResolveModalOpen(false);
      setResolutionMessage("");
      setResolutionFiles([]);
      setResolutionContractId(null);
    } catch (err) {
      toast({ title: "Errore", description: "Impossibile caricare i file.", variant: "destructive" });
    } finally {
      setIsResolving(false);
    }
  };

  const handleAddPaymentEntry = () => {
    if (!selectedViewContract || !newPaymentAmount) return;
    const amount = parseFloat(newPaymentAmount);
    if (isNaN(amount) || amount <= 0) return;
    const newEntry: PaymentEntry = { id: `PAY-${Date.now()}`, date: newPaymentDate, amount, method: newPaymentMethod, note: newPaymentNote };
    const nextPayments = [...(selectedViewContract.payments || []), newEntry];
    const totalPaid = (selectedViewContract.initialPayment || 0) + nextPayments.reduce((acc, p) => acc + p.amount, 0) + (selectedViewContract.installments || []).filter(i => i.paid).reduce((iAcc, inst) => iAcc + inst.amount, 0);
    const newStatus = totalPaid >= calculateTotalLordoForContract(selectedViewContract) - 0.01 ? 'saldato' : 'parziale';
    updateJob(selectedViewContract.id, { payments: nextPayments, paymentStatus: newStatus as PaymentStatus });
    setNewPaymentAmount(""); setNewPaymentNote(""); toast({ title: "Pagamento Registrato" });
  };

  const handleGeneratePlanFromFinance = () => {
    if (!selectedViewContract) return;
    const total = calculateTotalLordoForContract(selectedViewContract);
    const collected = (selectedViewContract.initialPayment || 0) + (selectedViewContract.payments || []).reduce((acc, p) => acc + p.amount, 0);
    const residual = total - collected;
    
    if (residual <= 0.01) {
      toast({ title: "Residuo Zero", description: "Non c'è importo da rateizzare.", variant: "destructive" });
      return;
    }

    const amountPerInst = parseFloat((residual / newInstallmentsCount).toFixed(2));
    const list: Installment[] = [];
    let currentStartDate = parseISO(newFirstInstallmentDate || format(new Date(), 'yyyy-MM-dd'));
    
    for (let i = 0; i < newInstallmentsCount; i++) {
      list.push({ 
        date: format(currentStartDate, 'dd-MM-yyyy'), 
        amount: i === newInstallmentsCount - 1 ? parseFloat((residual - (amountPerInst * (newInstallmentsCount - 1))).toFixed(2)) : amountPerInst, 
        paid: false 
      });
      currentStartDate = addMonths(currentStartDate, 1);
    }

    updateJob(selectedViewContract.id, { 
      installments: list,
      paymentMethod: 'pagamento_rateale',
      paymentStatus: 'pagamento_rateale'
    });
    toast({ title: "Piano Rateale Generato", description: `Creato piano da ${newInstallmentsCount} rate.` });
    setNewPaymentMethod("bonifico");
  };

  const handleToggleInstallmentPaid = (instIdx: number) => {
    if (!selectedViewContract) return;
    const nextInst = [...(selectedViewContract.installments || [])];
    const isDone = !nextInst[instIdx].paid;
    nextInst[instIdx] = { ...nextInst[instIdx], paid: isDone, paidDate: isDone ? format(new Date(), 'dd-MM-yyyy') : undefined };
    const totalPaid = (selectedViewContract.initialPayment || 0) + (selectedViewContract.payments || []).reduce((acc, p) => acc + p.amount, 0) + nextInst.filter(i => i.paid).reduce((iAcc, inst) => iAcc + inst.amount, 0);
    const newStatus = totalPaid >= calculateTotalLordoForContract(selectedViewContract) - 0.01 ? 'saldato' : 'parziale';
    updateJob(selectedViewContract.id, { installments: nextInst, paymentStatus: newStatus as PaymentStatus });
    toast({ title: isDone ? "Rata Saldata" : "Rata Ripristinata" });
  };

  const handleRemovePaymentEntry = (payId: string) => {
    if (!selectedViewContract) return;
    const nextPayments = (selectedViewContract.payments || []).filter(p => p.id !== payId);
    const totalPaid = (selectedViewContract.initialPayment || 0) + nextPayments.reduce((acc, p) => acc + p.amount, 0) + (selectedViewContract.installments || []).filter(inst => inst.paid).reduce((iAcc, inst) => inst.amount + iAcc, 0);
    const currentGrandTotal = calculateTotalLordoForContract(selectedViewContract);
    const newStatus = totalPaid >= currentGrandTotal - 0.01 ? 'saldato' : totalPaid > 0 ? 'parziale' : 'da_incassare';
    updateJob(selectedViewContract.id, { payments: nextPayments, paymentStatus: newStatus as PaymentStatus });
    toast({ title: "Movimento rimosso" });
  };

  const handleAddInstallment = () => {
    if (!selectedViewContract) return;
    const nextInst = [...(selectedViewContract.installments || []), { date: format(new Date(), 'dd-MM-yyyy'), amount: 0, paid: false }];
    updateJob(selectedViewContract.id, { installments: nextInst });
    toast({ title: "Nuova rata aggiunta" });
  };

  const handleUpdateInstallment = (idx: number, updates: Partial<Installment>) => {
    if (!selectedViewContract) return;
    const nextInst = [...(selectedViewContract.installments || [])];
    nextInst[idx] = { ...nextInst[idx], ...updates };
    updateJob(selectedViewContract.id, { installments: nextInst });
  };

  const handleRemoveInstallment = (idx: number) => {
    if (!selectedViewContract) return;
    const nextInst = [...(selectedViewContract.installments || [])];
    nextInst.splice(idx, 1);
    updateJob(selectedViewContract.id, { installments: nextInst });
    toast({ title: "Rata rimosso dal piano" });
  };

  const resetWizard = () => {
    setStep(1); setEditingJobId(null); setClientSearch(""); setQuoteSearch(""); setClientCreationMode("existing");
    setNewClientData({ name: "", vatNumber: "", email: "", city: "", address: "", province: "", assignedUserIds: [] });
    setNewContractData({ clientId: "", title: "", type: "consulenza", startDate: format(new Date(), 'yyyy-MM-dd'), firstInstallmentDate: format(new Date(), 'yyyy-MM-dd'), items: [], clauses: [], value: 0, initialPayment: 0, paymentMethod: "bonifico", installmentsCount: 2, globalAssignedToIds: [], attachments: [], officeNotes: "", adjustmentType: 'none', adjustmentPercentage: 0, technicalDeadline: format(new Date(), 'yyyy-MM-dd') });
    setSignatureMethod('grafica'); setHasSignature(false); setOtpSent(false); setEnteredOtp(""); setProposedDeadlines([]); setSelectedProposedIds([]);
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
      const cIdx = subList.findIndex((c: any) => c.id === checklistId);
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

    const newCheck: OperationalChecklistItem = { id: `CHK-OFF-${Date.now()}`, label: label.trim(), completed: false };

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

  const handleImportChecklistTemplate = (template: ChecklistTemplate) => {
    if (!targetTemplateContractId || targetTemplateItemIdx === null) return;
    const job = allJobs.find(j => j.id === targetTemplateContractId);
    if (!job) return;

    const newItems = template.items.map(label => ({ id: `CHK-TPL-${Math.random()}-${Date.now()}`, label, completed: false } as OperationalChecklistItem));

    if (targetTemplateItemIdx === 'global') {
      const nextGlobal = [...(job.globalChecklist || []), ...newItems];
      updateJob(targetTemplateContractId, { globalChecklist: nextGlobal });
    } else {
      const nextItems = JSON.parse(JSON.stringify(job.items));
      nextItems[targetTemplateItemIdx].operationalChecklist = [...(nextItems[targetTemplateItemIdx].operationalChecklist || []), ...newItems];
      updateJob(targetTemplateContractId, { items: nextItems });
    }

    setIsTemplateModalOpen(false);
    setTargetTemplateItemIdx(null);
    setTargetTemplateContractId(null);
    toast({ title: "Checklist Importata" });
  };

  const handleRemoveCheckItem = (contractId: string, itemIdx: number | 'global', checkId: string) => {
    const job = allJobs.find(j => j.id === contractId);
    if (!job) return;

    if (itemIdx === 'global') {
      const nextGlobal = (job.globalChecklist || []).filter((c: any) => c.id !== checkId);
      updateJob(contractId, { globalChecklist: nextGlobal });
    } else {
      const nextItems = JSON.parse(JSON.stringify(job.items));
      nextItems[itemIdx].operationalChecklist = (nextItems[itemIdx].operationalChecklist || []).filter((c: any) => c.id !== checkId);
      updateJob(contractId, { items: nextItems });
    }
  };

  const handleMoveCheckItem = (contractId: string, itemIdx: number | 'global', checkId: string, direction: 'up' | 'down') => {
    const job = allJobs.find(j => j.id === contractId);
    if (!job) return;

    if (itemIdx === 'global') {
      const items = [...(job.globalChecklist || [])];
      const idx = items.findIndex(c => c.id === checkId);
      if (direction === 'up' && idx > 0) [items[idx], items[idx - 1]] = [items[idx - 1], items[idx]];
      if (direction === 'down' && idx < items.length - 1) [items[idx], items[idx + 1]] = [items[idx + 1], items[idx]];
      updateJob(contractId, { globalChecklist: items });
    } else {
      const nextItems = JSON.parse(JSON.stringify(job.items));
      const items = [...(nextItems[itemIdx].operationalChecklist || [])];
      const idx = items.findIndex((c: any) => c.id === checkId);
      if (direction === 'up' && idx > 0) [items[idx], items[idx - 1]] = [items[idx - 1], items[idx]];
      if (direction === 'down' && idx < items.length - 1) [items[idx], items[idx + 1]] = [items[idx + 1], items[idx]];
      nextItems[itemIdx].operationalChecklist = items;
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

  const handleConfirmSuspension = () => {
    if (targetContractId === null || targetItemIdx === null || !suspensionData.trim() || !currentUserProfile) return;
    const job = allJobs.find(j => j.id === targetContractId);
    if (!job || !job.items) return;
    
    const nextItems = JSON.parse(JSON.stringify(job.items));
    nextItems[targetItemIdx] = { 
      ...nextItems[targetItemIdx], 
      status: 'suspended', 
      suspensionInfo: { 
        reason: suspensionData.trim(), 
        date: format(new Date(), 'dd-MM-yyyy HH:mm'), 
        authorId: currentUserProfile.id 
      } 
    };
    
    updateJob(targetContractId, { items: nextItems });
    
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
    setTargetContractId(null); 
    setTargetItemIdx(null); 
    setSuspensionReason("");
    toast({ title: "Sospensione Segnalata" });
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
          toast({ title: "Dati Estratti con AI" });
        }
      } catch (err) { toast({ title: "Errore Scansione", variant: "destructive" }); }
      finally { setIsScanningTrainees(false); if(traineeFileInputRef.current) traineeFileInputRef.current.value=""; }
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
      const data = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
      const imported = data.map((row: any) => ({
        id: `TRN-XLS-${Date.now()}-${Math.random()}`,
        name: String(row['Nominativo'] || row['Nome'] || ""),
        jobRole: String(row['Mansione'] || ""),
        birthPlace: String(row['Luogo di Nascita'] || ""),
        birthDate: row['Data di Nascita'] instanceof Date ? format(row['Data di Nascita'], 'yyyy-MM-dd') : String(row['Data di Nascita'] || ""),
        email: String(row['Email'] || ""),
        phone: String(row['Telefono'] || ""),
        isFree: false, trainingType: 'nuova'
      })).filter(t => t.name);

      if (imported.length > 0) {
        const nextItems = [...(newContractData.items || [])];
        nextItems[itemIdx].trainees = [...(nextItems[itemIdx].trainees || []), ...imported];
        nextItems[itemIdx].qty = nextItems[itemIdx].trainees.length;
        setNewContractData({ ...newContractData, items: nextItems });
        toast({ title: "Importazione Completata", description: `Caricati ${imported.length} corsisti.` });
      }
    };
    reader.readAsBinaryString(file);
    if(traineeExcelInputRef.current) traineeExcelInputRef.current.value="";
  };

  function handleAiPopulate(notes: string) {
    setIsSuggesting(true);
    populateInspectionReport({ reportDetails: notes })
      .then(res => { setReportNotes(res.populatedReport); toast({ title: "Testo Ottimizzato" }); })
      .catch(() => toast({ title: "Errore AI", variant: "destructive" }))
      .finally(() => setIsSuggesting(false));
  }

  function startDrawing(e: any) { 
    setIsDrawing(true); const canvas=canvasRef.current; if(!canvas)return; const ctx=canvas.getContext('2d'); if(!ctx)return;
    const rect=canvas.getBoundingClientRect(); const clientX=(e.touches && e.touches[0])?e.touches[0].clientX:e.clientX; const clientY=(e.touches && e.touches[0])?e.touches[0].clientY:e.clientY;
    ctx.lineWidth=2; ctx.lineCap='round'; ctx.strokeStyle='#000'; ctx.beginPath(); ctx.moveTo(clientX-rect.left, clientY-rect.top);
  }
  function stopDrawing() { setIsDrawing(false); }
  function draw(e: any) {
    if(!isDrawing || !canvasRef.current) return; 
    const ctx = canvasRef.current.getContext('2d'); 
    if(!ctx) return;
    const rect = canvasRef.current.getBoundingClientRect(); 
    const clientX = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX; 
    const clientY = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
    ctx.lineTo(clientX - rect.left, clientY - rect.top); 
    ctx.stroke(); 
    ctx.beginPath(); 
    ctx.moveTo(clientX - rect.left, clientY - rect.top); 
    setHasSignature(true);
  }

  function handlePrintContract() {
    const content = document.getElementById('contract-graphical-view');
    if (!content) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map(style => style.outerHTML).join('');
    printWindow.document.write(`<html><head><title>Stampa Contratto</title>${styles}</head><body>${content.outerHTML}<script>window.onload=()=>{setTimeout(()=>{window.print();window.close();},500);};</script></body></html>`);
    printWindow.document.close();
  }

  const handleSaveDetailNotes = () => {
    if (!selectedViewContract) return;
    setIsSavingNotes(true);
    updateJob(selectedViewContract.id, { 
      officeNotes: detailOfficeNotes,
      technicalDeadline: detailTechnicalDeadline
    });
    setTimeout(() => {
      setIsSavingNotes(false);
      toast({ title: "Dati pratica aggiornati" });
    }, 500);
  };

  const handleUploadDetailAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedViewContract) return;
    
    setIsUploadingAttachment(true);
    try {
      const path = `attachments/${selectedViewContract.id}/${Date.now()}_${file.name}`;
      const url = await uploadFileToStorage(storage, file, path);
      const newAttachments = [...(selectedViewContract.attachments || []), { name: file.name, size: (file.size / 1024).toFixed(1) + " KB", url }];
      updateJob(selectedViewContract.id, { attachments: newAttachments });
      toast({ title: "Allegato caricato" });
    } catch (err) {
      toast({ title: "Errore caricamento", variant: "destructive" });
    } finally {
      setIsUploadingAttachment(false);
      if (detailAttachmentInputRef.current) detailAttachmentInputRef.current.value = "";
    }
  };

  const handleAddOrUpdateTrainee = (itemIdx: number) => {
    if (!traineeForm.name) return;
    const nextItems = [...(newContractData.items || [])];
    let nextTrainees = nextItems[itemIdx].trainees || [];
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

  const handleSelectExistingClient = (clientId: string) => {
    setNewContractData(prev => ({...prev, clientId: clientId}));
    const clientJobs = allJobs.filter(j => j.clientId === clientId && (j.status === 'active' || j.status === 'archived'));
    const now = startOfDay(new Date());
    const overdue = clientJobs.map(j => {
      const total = calculateTotalLordoForContract(j);
      const initial = j.initialPayment || 0;
      const payments = (j.payments || []).reduce((acc, p) => acc + p.amount, 0);
      const instPaid = (j.installments || []).filter(i => i.paid).reduce((acc, inst) => acc + inst.amount, 0);
      const residual = total - (initial + payments + instPaid);
      const days = differenceInDays(now, parseISO(j.startDate));
      const hasPlan = j.installments && j.installments.length > 0;
      return { id: j.id, total, residual, isOverdue: residual > 0.01 && days > 60 && !hasPlan };
    }).filter(j => j.isOverdue);
    if (overdue.length > 0) { setOverdueContractsForWarning(overdue); setIsOverdueWarningOpen(true); }
    const rangeStart = startOfMonth(subMonths(now, 1));
    const rangeEnd = endOfMonth(addMonths(now, 2));
    const proposed: any[] = [];
    allJobs.filter(j => j.clientId === clientId && j.status === 'scheduled').forEach(job => {
      job.items?.forEach((item, index) => {
        const isSampling = ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(item.serviceId);
        if (item.status === 'pending' && item.plannedDeadline && !isSampling) {
          try { const d = parseISO(item.plannedDeadline); if (isWithinInterval(d, { start: rangeStart, end: rangeEnd })) { proposed.push({ ...item, jobId: job.id, itemIndex: index, uniqueId: `${job.id}-${index}` }); } } catch(e) {}
        }
      });
    });
    if (proposed.length > 0) { setProposedDeadlines(proposed); setSelectedProposedIds(proposed.map(p => p.uniqueId)); setIsProposedDeadlinesModalOpen(true); }
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div><h1 className="text-3xl font-black tracking-tighter">Gestione Contratti</h1><p className="text-muted-foreground font-medium text-sm">Archiviazione e monitoraggio delle commesse contrattuali.</p></div>
          <Button onClick={() => { resetWizard(); setIsNewJobOpen(true); }} className="gap-2 rounded-xl shadow-lg h-11 px-6"><PlusCircle className="h-4 w-4" /> Nuovo Contratto</Button>
        </div>

        {suspendedContractsList.length > 0 && (
          <div className="animate-in fade-in slide-in-from-top-4 duration-500">
            <Card 
              onClick={() => setIsSuspendedModalOpen(true)}
              className="border-none shadow-lg bg-white rounded-[2rem] overflow-hidden border-l-8 border-l-orange-500 cursor-pointer hover:shadow-xl transition-all group"
            >
              <CardContent className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-5">
                  <div className="p-4 bg-orange-100 text-orange-600 rounded-2xl shadow-inner group-hover:scale-110 transition-transform"><PauseCircle className="h-10 w-10" /></div>
                  <div><h2 className="text-xl font-black uppercase tracking-tight text-slate-800">Lavorazioni Sospese</h2><p className="text-sm font-medium text-slate-500 uppercase tracking-widest mt-1">Ci sono {suspendedContractsList.length} blocchi tecnici da risolvere</p></div>
                </div>
                <div className="flex items-center gap-4"><Badge className="bg-orange-500 text-white font-black text-lg px-4 h-10 shadow-md animate-pulse">{suspendedContractsList.length}</Badge><ChevronRight className="h-8 w-8 text-slate-300 group-hover:text-orange-500 transition-colors" /></div>
              </CardContent>
            </Card>
          </div>
        )}

        <Card className="p-6 shadow-sm border-none bg-white">
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
              <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Protocollo</Label><Input placeholder="PRT-..." value={protocolFilter} onChange={e=>setProtocolFilter(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl" /></div>
              <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Cliente (Ragione Sociale)</Label><Input placeholder="Filtra azienda..." value={clientFilter} onChange={e=>setClientFilter(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl" /></div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Stato Lavorazione</Label>
                <Select value={processingStatusFilter} onValueChange={setProcessingStatusFilter}>
                  <SelectTrigger className="h-10 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase"><SelectValue placeholder="Tutti" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti gli stati</SelectItem>
                    <SelectItem value="in_progress">In Corso</SelectItem>
                    <SelectItem value="completed">Eseguito</SelectItem>
                    <SelectItem value="suspended">Sospeso</SelectItem>
                    <SelectItem value="not_assigned">Da Prendere in Carico</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Stato Incassi</Label>
                <Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}>
                  <SelectTrigger className="h-10 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase"><SelectValue placeholder="Tutti" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti gli stati</SelectItem>
                    <SelectItem value="saldato">Saldato</SelectItem>
                    <SelectItem value="parziale">Parziale</SelectItem>
                    <SelectItem value="da_incassare">Da Incassare</SelectItem>
                    <SelectItem value="insoluto">Insoluto</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
              <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Emittente (Team)</Label><Select value={creatorFilter} onValueChange={setCreatorFilter}><SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti i membri</SelectItem>{users.map(u => (<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}</SelectContent></Select></div>
              <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Periodo Dal</Label><Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl" /></div>
              <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Al</Label><div className="flex gap-2"><Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl flex-1" /><Button variant="ghost" size="sm" className="text-[10px] font-black uppercase gap-2 h-10" onClick={() => { setProtocolFilter(""); setClientFilter(""); setCreatorFilter("all"); setPaymentStatusFilter("all"); setProcessingStatusFilter("all"); setDateFrom(""); setDateTo(""); }}><X className="h-3 w-3" /> Reset Filtri</Button></div></div>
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
                    <TableHead className="font-black uppercase text-[10px] pl-6 w-[120px]">Data</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Protocollo</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Consulente</TableHead>
                    <TableHead className="uppercase text-[10px] w-[180px]">Totale Contratto</TableHead>
                    <TableHead className="uppercase text-[10px] w-[150px]">Stato Lavorazione</TableHead>
                    <TableHead className="text-right pr-6 uppercase text-[10px]">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedJobs.map((job) => {
                    const totalChecks = (job.globalChecklist?.length || 0) + (job.items?.flatMap(i => i.operationalChecklist || []).length || 0);
                    const doneChecks = (job.globalChecklist?.filter(c => c.completed).length || 0) + (job.items?.flatMap(i => i.operationalChecklist || []).filter(c => c.completed).length || 0);
                    const progress = totalChecks > 0 ? Math.round((doneChecks / totalChecks) * 100) : 0;
                    const isSuspended = job.items?.some(i => i.status === 'suspended');
                    const client = allClients.find(c => c.id === job.clientId);
                    const isAssigned = (job.globalAssignedToIds || []).length > 0;
                    const assignedConsultant = users.find(u => (client?.assignedUserIds || []).includes(u.id) && (u.role === 'consulente' || u.role === 'capo area'));
                    const isSaldato = job.paymentStatus === 'saldato';
                    const isCompletato = progress === 100;
                    
                    return (
                      <TableRow key={job.id} className={cn("hover:bg-slate-50/50 h-16 group", isSuspended && "bg-orange-50/80")}>
                        <TableCell className="pl-6 text-xs font-bold text-slate-500">
                          {job.startDate ? format(parseISO(job.startDate), 'dd-MM-yyyy') : '—'}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className={cn("font-black text-sm uppercase", isSuspended ? "text-orange-600" : "text-primary")}>{job.id}</span>
                            <span className="font-bold text-[11px] text-slate-700 uppercase truncate max-w-[200px]">{client?.name || job.clientName}</span>
                            <div className="flex items-center gap-2 mt-1">
                              {isAssigned ? (
                                <Badge className="bg-blue-50 text-blue-700 border-blue-100 text-[7px] font-black h-3.5 px-1 uppercase">Presa in carico</Badge>
                              ) : (
                                <Badge variant="outline" className="text-slate-400 border-slate-200 text-[7px] font-black h-3.5 px-1 uppercase">Non assegnata</Badge>
                              )}
                              {isSuspended && <Badge className="w-fit text-[7px] h-3.5 px-1 uppercase bg-orange-500 border-none shadow-sm">SOSPESO</Badge>}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-[10px] font-black uppercase text-slate-600">{assignedConsultant?.name || 'N/D'}</span>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <span className="font-black text-xs text-slate-800">€{calculateTotalLordoForContract(job).toLocaleString('it-IT')}</span>
                            {getPaymentBadge(job.paymentStatus)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1.5 w-full max-w-[120px]">
                            <div className="flex justify-between items-center text-[9px] font-black uppercase text-slate-400">
                              <span>Status</span>
                              <span className="text-primary">{progress}%</span>
                            </div>
                            <Progress value={progress} className="h-1.5" />
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1">
                            {isAdminOrOffice && isSaldato && isCompletato && activeListTab === 'active' && (
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-slate-500" 
                                onClick={() => updateJob(job.id, { status: 'archiviata' })} 
                                title="Archivia"
                              >
                                <Archive className="h-4 w-4" />
                              </Button>
                            )}
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-primary" 
                              onClick={() => setViewingContractId(job.id)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {(isAdminOrOffice || (job.status === 'draft' && job.createdBy === currentUserProfile?.id)) && (
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-slate-600" 
                                onClick={() => { 
                                  setEditingJobId(job.id); 
                                  setNewContractData({...job}); 
                                  setIsNewJobOpen(true); 
                                }}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                            )}
                            {isAdminOrOffice && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" title="Elimina Pratica"><Trash2 className="h-4 w-4" /></Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl">
                                  <AlertDialogHeader>
                                    <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                    <AlertDialogTitle className="text-2xl font-black">Elimina Pratica</AlertDialogTitle>
                                    <AlertDialogDescription>Sei sicuro di voler eliminare definitivamente la pratica <strong>{job.id}</strong>? Questa azione rimuoverà tutti i dati associati e non può essere annullata.</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-[2.5rem] border-t flex gap-2">
                                    <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => { deleteJob(job.id); toast({ title: "Contratto Eliminato" }); }} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina Definitivamente</AlertDialogAction>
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
              <div className="p-6 border-t bg-slate-50/30 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4"><div className="text-xs font-bold text-slate-500">Mostrati {paginatedJobs.length} di {filteredJobs.length} contratti</div><div className="flex items-center gap-2"><Label className="text-[10px] font-black uppercase text-slate-400">Righe:</Label><Select value={pageSize.toString()} onValueChange={(v) => { setPageSize(parseInt(v)); setCurrentPage(1); }}><SelectTrigger className="h-8 w-20 bg-white border-none shadow-sm font-bold text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="20">20</SelectItem><SelectItem value="50">50</SelectItem><SelectItem value="100">100</SelectItem></SelectContent></Select></div></div>
                <div className="flex items-center gap-2"><Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}><ChevronsLeft className="h-4 w-4" /></Button><Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4" /></Button><div className="flex items-center gap-1 mx-2"><span className="text-xs font-black text-primary">{currentPage}</span><span className="text-xs font-bold text-slate-400">/</span><span className="text-xs font-bold text-slate-400">{totalPages || 1}</span></div><Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages || totalPages === 0}><ChevronRight className="h-4 w-4" /></Button><Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || totalPages === 0}><ChevronsRight className="h-4 w-4" /></Button></div>
              </div>
            </CardContent>
          </Card>
        </Tabs>

        {/* Modal Wizard Nuovo/Modifica Preventivo */}
        <Suspense fallback={null}>
          <Dialog open={isNewJobOpen} onOpenChange={(open) => { setIsNewJobOpen(open); if(!open) resetWizard(); }}>
            <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
              <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                      {editingJobId ? <Edit2 className="h-8 w-8" /> : <PlusCircle className="h-8 w-8" />}
                    </div>
                    <div>
                      <DialogTitle className="text-2xl font-black">{editingJobId ? 'Modifica Contratto' : 'Nuovo Contratto'}</DialogTitle>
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
                      <RadioGroup value={clientType} onValueChange={(v:any)=>setClientCreationMode(v)} className="grid grid-cols-3 gap-6">
                        <Card className={cn("p-8 cursor-pointer border-2 transition-all shadow-sm rounded-[2rem]", clientType === 'existing' ? "border-primary bg-primary/5" : "bg-white")} onClick={()=>setClientCreationMode('existing')}>
                          <div className="flex flex-col items-center text-center gap-4">
                            <div className={cn("p-4 rounded-2xl", clientType === 'existing' ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><Building2 className="h-8 w-8" /></div>
                            <div><Label className="font-black uppercase text-sm cursor-pointer">Cliente Esistente</Label></div>
                          </div>
                        </Card>
                        <Card className={cn("p-8 cursor-pointer border-2 transition-all shadow-sm rounded-[2rem]", clientType === 'quote' ? "border-primary bg-primary/5" : "bg-white")} onClick={()=>setClientCreationMode('quote')}>
                          <div className="flex flex-col items-center text-center gap-4">
                            <div className={cn("p-4 rounded-2xl", clientType === 'quote' ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><FileBadge className="h-8 w-8" /></div>
                            <div><Label className="font-black uppercase text-sm cursor-pointer">Da Preventivo</Label></div>
                          </div>
                        </Card>
                        <Card className={cn("p-8 cursor-pointer border-2 transition-all shadow-sm rounded-[2rem]", clientType === 'manual' ? "border-primary bg-primary/5" : "bg-white")} onClick={()=>setClientCreationMode('manual')}>
                          <div className="flex flex-col items-center text-center gap-4">
                            <div className={cn("p-4 rounded-2xl", clientType === 'manual' ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><UserPlus className="h-8 w-8" /></div>
                            <div><Label className="font-black uppercase text-sm cursor-pointer">Nuovo Cliente</Label></div>
                          </div>
                        </Card>
                      </RadioGroup>

                      {clientType === 'existing' && (
                        <div className="space-y-6 animate-in fade-in">
                          <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                            <Input placeholder="Cerca tra i tuoi clienti..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e => setClientSearch(e.target.value)} />
                          </div>
                          {clientSearch.trim().length >= 2 && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {accessibleClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                                <Card key={c.id} className={cn("p-6 border-2 cursor-pointer transition-all rounded-3xl", newContractData.clientId === c.id ? "border-primary bg-primary/5" : "bg-white")} onClick={() => handleSelectExistingClient(c.id)}>
                                  <div>
                                    <p className="font-black uppercase text-slate-800">{c.name}</p>
                                    <p className="text-[10px] font-bold text-muted-foreground uppercase">{c.address}, {c.city}</p>
                                  </div>
                                  {newContractData.clientId === c.id && <CheckCircle2 className="h-5 w-5 text-primary" />}
                                </Card>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {clientType === 'quote' && (
                        <div className="space-y-6 animate-in fade-in">
                          <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                            <Input placeholder="Cerca preventivo..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={quoteSearch} onChange={e => setQuoteSearch(e.target.value)} />
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {availableQuotesToImport.filter(q => q.clientName.toLowerCase().includes(quoteSearch.toLowerCase()) || q.id.toLowerCase().includes(quoteSearch.toLowerCase())).map(q => (
                              <Card key={q.id} className={cn("p-6 border-2 cursor-pointer transition-all rounded-3xl", newContractData.groupId === q.id ? "border-primary bg-primary/5" : "bg-white")} onClick={() => handleImportQuote(q)}>
                                <div>
                                  <p className="font-black uppercase text-slate-800">{q.clientName}</p>
                                  <p className="text-[10px] font-bold text-muted-foreground uppercase">{q.id} • €{q.value.toLocaleString('it-IT')}</p>
                                </div>
                                {newContractData.groupId === q.id && <CheckCircle2 className="h-5 w-5 text-primary" />}
                              </Card>
                            ))}
                          </div>
                        </div>
                      )}

                      {clientType === 'manual' && (
                        <div className="bg-white p-10 rounded-[2.5rem] shadow-xl space-y-8">
                          <ClientForm formData={newClientData} setFormData={setNewClientData} hideAssignment />
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                )}
                
                {wizardStep === 2 && (
                  <div className="flex h-full overflow-hidden flex-col bg-white">
                    <div className="p-6 border-b space-y-4">
                      <div className="flex flex-wrap gap-2 items-center">
                        <Badge variant="outline" className="text-[10px] font-black uppercase text-slate-400 mr-2">Sottocategorie:</Badge>
                        <Button variant={selectedWizardSubcategory === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory('all')} className="h-8 text-[9px] font-black uppercase rounded-xl">Tutte</Button>
                        {selectedWizardCategory !== 'all' && categories.find(c => c.name === selectedWizardCategory)?.subcategories.map((sub, idx) => (
                          <Button key={idx} variant={selectedWizardSubcategory === sub ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory(sub)} className="h-8 text-[9px] font-black uppercase rounded-xl">{sub}</Button>
                        ))}
                      </div>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Cerca servizio..." className="pl-9 h-11 rounded-xl bg-slate-50 border-none shadow-inner" value={serviceSearch} onChange={e=>setServiceSearch(e.target.value)} />
                      </div>
                    </div>
                    <div className="flex-1 flex overflow-hidden">
                      <div className="w-72 border-r p-6 space-y-4 shrink-0">
                        <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Categorie</Label>
                        <ScrollArea className="h-full">
                          <div className="space-y-1 pr-4">
                            <Button variant={selectedWizardCategory === 'all' ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left leading-tight whitespace-normal" onClick={() => { setSelectedWizardCategory('all'); setSelectedWizardSubcategory('all'); }}>Tutte le categorie</Button>
                            {categories.map(cat => (
                              <Button key={cat.id} variant={selectedWizardCategory === cat.name ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left leading-tight whitespace-normal" onClick={() => { setSelectedWizardCategory(cat.name); setSelectedWizardSubcategory('all'); }}>{cat.name}</Button>
                            ))}
                          </div>
                        </ScrollArea>
                      </div>
                      <ScrollArea className="flex-1 p-8 bg-slate-50/30">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {catalogServices.filter(s => (selectedWizardCategory === 'all' || s.category === selectedWizardCategory) && (selectedWizardSubcategory === 'all' || s.subcategory === selectedWizardSubcategory) && s.name.toLowerCase().includes(serviceSearch.toLowerCase())).map(service => (
                            <Card 
                              key={service.id} 
                              className={cn("p-5 cursor-pointer border-2 transition-all rounded-3xl", newContractData.items?.some(i=>i.serviceId===service.id) ? "border-primary bg-primary/5" : "border-transparent bg-white shadow-sm")} 
                              onClick={() => { 
                                const items = newContractData.items || []; 
                                if (items.some(i=>i.serviceId===service.id)) {
                                  setNewContractData({...newContractData, items: items.filter(i=>i.serviceId!==service.id)});
                                } else {
                                  const checklist = service.defaultChecklistId ? checklistTemplates.find(t => t.id === service.defaultChecklistId)?.items.map(label => ({ id: `CHK-TPL-${Math.random()}`, label, completed: false } as OperationalChecklistItem)) : [];
                                  setNewContractData({...newContractData, items: [...items, { serviceId: service.id, name: service.name, qty: 1, price: service.price, taxRate: service.taxRate ?? 22, status: 'pending', trainingType: 'nuova', operationalChecklist: checklist, trainees: [] }]});
                                }
                              }}
                            >
                              <div className="flex justify-between items-center">
                                <div className="space-y-1">
                                  <p className="font-black uppercase text-xs text-slate-800 leading-tight">{service.name}</p>
                                  <p className="text-[10px] font-bold text-muted-foreground uppercase">{service.category} • €{service.price.toLocaleString('it-IT')}</p>
                                </div>
                                {newContractData.items?.some(i=>i.serviceId===service.id) ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <PlusCircle className="h-4 w-4 text-slate-300" />}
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
                    <div className="max-w-4xl mx-auto space-y-6 pb-12">
                      {(newContractData.items || []).map((item, idx) => {
                        const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                        const isFormazione = serviceInfo?.type === 'formazione' || item.name.toLowerCase().includes('corso');
                        return (
                          <Card key={idx} className="p-8 bg-white border-none shadow-lg rounded-[2rem] flex flex-col gap-6 relative overflow-hidden group">
                            <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
                            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
                              <div className="flex-1 min-w-0"><p className="font-black uppercase text-base text-slate-800 leading-tight mb-1">{item.name}</p><Badge variant="outline" className="text-[8px] font-black uppercase bg-primary/5 text-primary">IVA {item.taxRate || 22}%</Badge></div>
                              <div className="flex items-center gap-8 shrink-0">
                                <div className="space-y-2 text-center">
                                  <Label className="text-[10px] font-black uppercase text-slate-400">Quantità</Label>
                                  <input type="number" min={1} className="w-20 h-11 text-center font-black rounded-xl bg-slate-50 border-none shadow-inner" value={item.qty || 1} onChange={e=>{const next=[...(newContractData.items||[])]; next[idx].qty=parseInt(e.target.value)||1; setNewContractData({...newContractData, items:next});}} />
                                </div>
                                <div className="space-y-2 text-right">
                                  <Label className="text-[10px] font-black uppercase text-slate-400">Prezzo Un. (€)</Label>
                                  <Input type="number" step="0.01" className="w-32 h-11 text-right font-black text-primary rounded-xl bg-slate-50 border-none shadow-inner pl-9" value={item.price || 0} onChange={e=>{const next=[...(newContractData.items||[])]; next[idx].price=parseFloat(e.target.value)||0; setNewContractData({...newContractData, items:next});}} />
                                </div>
                                <div className="flex gap-1">
                                  <Button variant="ghost" size="icon" className="h-11 w-11 text-primary hover:bg-primary/5 rounded-xl" onClick={()=>{const n=[...(newContractData.items||[])]; const dupe=JSON.parse(JSON.stringify(n[idx])); n.splice(idx+1,0,dupe); setNewContractData({...newContractData, items:n});}}><Copy className="h-5 w-5" /></Button>
                                  <Button variant="ghost" size="icon" className="h-11 w-11 text-destructive hover:bg-red-50 rounded-xl" onClick={()=>setNewContractData({...newContractData, items:newContractData.items?.filter((_,i)=>i!==idx)})}><Trash2 className="h-5 w-5" /></Button>
                                </div>
                              </div>
                            </div>
                            {isFormazione && (
                              <div className="pt-6 border-t border-dashed space-y-6">
                                <div className="flex items-center justify-between">
                                  <h5 className="text-[10px] font-black uppercase text-primary flex items-center gap-2"><Users className="h-4 w-4" /> Gestione Partecipanti ({item.trainees?.length || 0})</h5>
                                  <div className="flex gap-2">
                                    <Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-green-600 text-green-600" onClick={()=>{setTargetTraineeItemIdx(idx); traineeExcelInputRef.current?.click();}}><FileSpreadsheet className="h-3 w-3" /> Excel</Button>
                                    <Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-primary text-primary" onClick={()=>{setTargetTraineeItemIdx(idx); traineeFileInputRef.current?.click();}} disabled={isScanningTrainees}>{isScanningTrainees ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />} Scan AI</Button>
                                    <Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-blue-600 text-blue-600" onClick={() => { setTargetTraineeSelectionItemIdx(idx); setIsTraineeSelectionModalOpen(true); }}><Copy className="h-3 w-3" /> Copia</Button>
                                  </div>
                                </div>
                                <div className="p-6 rounded-3xl border border-dashed bg-slate-50/50 space-y-4">
                                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Nominativo</Label><Input className="h-9 text-xs" value={traineeForm.name || ""} onChange={e=>setTraineeForm({...traineeForm, name:e.target.value})} /></div>
                                    <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Luogo Nascita</Label><Input className="h-9 text-xs" value={traineeForm.birthPlace || ""} onChange={e=>setTraineeForm({...traineeForm, birthPlace:e.target.value})} /></div>
                                    <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Data Nascita</Label><Input type="date" className="h-9 text-xs" value={traineeForm.birthDate || ""} onChange={e=>setTraineeForm({...traineeForm, birthDate:e.target.value})} /></div>
                                    <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Mansione</Label><Input className="h-9 text-xs" value={traineeForm.jobRole || ""} onChange={e=>setTraineeForm({...traineeForm, jobRole:e.target.value})} /></div>
                                    <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Email</Label><Input type="email" className="h-9 text-xs" value={traineeForm.email || ""} onChange={e=>setTraineeForm({...traineeForm, email:e.target.value})} /></div>
                                    <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Telefono</Label><Input className="h-9 text-xs" value={traineeForm.phone || ""} onChange={e=>setTraineeForm({...traineeForm, phone:e.target.value})} /></div>
                                  </div>
                                  <Button size="sm" className="w-full font-black uppercase text-[10px] h-10 rounded-xl" onClick={()=>handleAddOrUpdateTrainee(idx)}>{editingTraineeId?.itemIdx===idx ? "Salva Modifica" : "Aggiungi Partecipante"}</Button>
                                </div>
                                {item.trainees && item.trainees.length > 0 && (
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-2">
                                    {item.trainees.map((t, tIdx) => (
                                      <div key={tIdx} className="p-3 bg-white rounded-xl border flex items-center justify-between group/t transition-all">
                                        <div className="min-w-0 pr-2">
                                          <p className="text-xs font-black uppercase truncate">{t.name}</p>
                                          <p className="text-[8px] font-bold text-slate-400 uppercase">{t.jobRole} • {t.birthPlace} ({t.birthDate})</p>
                                        </div>
                                        <div className="flex gap-1 opacity-0 group-hover/t:opacity-100">
                                          <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={()=>{setTraineeForm({...t}); setEditingTraineeId({itemIdx:idx, traineeId:t.id!});}}><Edit2 className="h-3 w-3" /></Button>
                                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={()=>{const n=[...(newContractData.items||[])]; n[idx].trainees=n[idx].trainees?.filter((_,ti)=>ti!==tIdx); n[idx].qty=n[idx].trainees?.length||0; setNewContractData({...newContractData, items:n});}}><Trash2 className="h-3.5 w-3.5" /></Button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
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
                      <h3 className="text-xl font-black uppercase tracking-tight px-2 flex items-center gap-2">
                        <MessageSquare className="h-5 w-5 text-primary" /> Note e Allegati
                      </h3>
                      <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-6">
                        <div className="space-y-3">
                          <Label className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><StickyNote className="h-4 w-4" /> Comunicazioni per l'Ufficio</Label>
                          <Textarea placeholder="Istruzioni operative..." className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner p-6 text-base font-medium" value={newContractData.officeNotes || ""} onChange={e=>setNewContractData({...newContractData, officeNotes:e.target.value})} />
                        </div>
                        <Separator />
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <Label className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><Paperclip className="h-4 w-4" /> Documentazione Allegata</Label>
                            <Button variant="outline" size="sm" className="rounded-xl font-bold gap-2 border-primary text-primary" onClick={() => wizardAttachmentInputRef.current?.click()} disabled={isUploadingIntegration}>{isUploadingIntegration ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />} Carica File</Button>
                            <input type="file" className="hidden" ref={wizardAttachmentInputRef} onChange={async (e) => { const file = e.target.files?.[0]; if(!file) return; setIsUploadingIntegration(true); try { const path = `attachments/wizard/${Date.now()}_${file.name}`; const url = await uploadFileToStorage(storage, file, path); setNewContractData(prev => ({ ...prev, attachments: [...(prev.attachments || []), { name: file.name, size: (file.size / 1024).toFixed(1) + " KB", url }] })); toast({ title: "Allegato caricato" }); } catch(err){toast({title:"Errore caricamento", variant:"destructive"});} finally {setIsUploadingIntegration(false);}}} />
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {newContractData.attachments?.map((file, i) => (
                              <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border group">
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-white rounded-lg border text-primary"><FileText className="h-4 w-4" /></div>
                                  <div className="flex flex-col">
                                    <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span>
                                    <span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span>
                                  </div>
                                </div>
                                <Button variant="ghost" size="icon" className="h-4 w-4 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={()=>setNewContractData({...newContractData, attachments:newContractData.attachments?.filter((_,idx)=>idx!==i)})}><Trash2 className="h-4 w-4" /></Button>
                              </div>
                            ))}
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
                          <div className="space-y-6">
                            <RadioGroup 
                              value={newContractData.adjustmentType || 'none'} 
                              onValueChange={(v:any)=>setNewContractData({...newContractData, adjustmentType:v})} 
                              className="grid grid-cols-3 gap-4"
                            >
                              <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", newContractData.adjustmentType === 'none' ? "bg-primary text-white border-primary shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'none', adjustmentPercentage:0})}><Label className="text-[9px] font-black uppercase cursor-pointer">Nessuna</Label></div>
                              <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", newContractData.adjustmentType === 'discount' ? "bg-green-600 text-white border-green-600 shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'discount'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Sconto</Label></div>
                              <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", newContractData.adjustmentType === 'surcharge' ? "bg-orange-600 text-white border-orange-600 shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'surcharge'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Maggior.</Label></div>
                            </RadioGroup>
                            
                            {newContractData.adjustmentType!=='none' && (
                              <div className="space-y-3 animate-in slide-in-from-top-2">
                                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Percentuale Rettifica (%)</Label>
                                <Input type="number" value={newContractData.adjustmentPercentage||0} onChange={e=>setNewContractData({...newContractData, adjustmentPercentage:parseFloat(e.target.value)||0})} className="h-14 rounded-2xl text-2xl font-black text-center border-none bg-slate-50 shadow-inner" />
                              </div>
                            )}
                            
                            <Separator />
                            
                            <div className="space-y-4">
                              <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase text-primary">Acconto Iniziale (€)</Label>
                                <Input type="number" step="0.01" value={newContractData.initialPayment||0} onChange={e=>setNewContractData({...newContractData, initialPayment:parseFloat(e.target.value)||0})} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black text-primary" />
                              </div>
                              <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase text-slate-400">Metodo Pagamento</Label>
                                <Select value={newContractData.paymentMethod||"bonifico"} onValueChange={v=>setNewContractData({...newContractData, paymentMethod:v})}>
                                  <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue placeholder="Scegli..." /></SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="bonifico">Bonifico</SelectItem>
                                    <SelectItem value="contanti">Contanti</SelectItem>
                                    <SelectItem value="assegno">Assegno</SelectItem>
                                    <SelectItem value="pagamento_rateale">Piano Rateale</SelectItem>
                                    <SelectItem value="woocommerce">Woocommerce</SelectItem>
                                    <SelectItem value="stripe">Stripe</SelectItem>
                                    <SelectItem value="ts_pay">TS Pay</SelectItem>
                                    <SelectItem value="incassato_consulente">Incasso consulente</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              
                              {newContractData.paymentMethod === 'pagamento_rateale' && (
                                <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2">
                                  <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase text-slate-400">N. Rate</Label>
                                    <Select value={newContractData.installmentsCount?.toString() || "2"} onValueChange={v => setNewContractData({...newContractData, installmentsCount: parseInt(v)})}>
                                      <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue /></SelectTrigger>
                                      <SelectContent>{[2,3,4,5,6,7,8,9,10,11,12].map(n => (<SelectItem key={n} value={n.toString()}>{n} Rate</SelectItem>))}</SelectContent>
                                    </Select>
                                  </div>
                                  <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase text-slate-400">Data Prima Rata</Label>
                                    <Input type="date" className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={newFirstInstallmentDate} onChange={e => setNewFirstInstallmentDate(e.target.value)} />
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </Card>
                        
                        <div className="p-10 rounded-[2.5rem] bg-primary text-white shadow-2xl space-y-8 flex flex-col justify-center">
                          <p className="text-[10px] font-black uppercase opacity-70 tracking-widest text-center">Riepilogo Finale Offerta</p>
                          <div className="space-y-6">
                            <div className="flex justify-between items-end border-b border-white/20 pb-4">
                              <div><p className="text-[9px] font-bold uppercase opacity-60">Tot. Imponibile Rett.</p><p className="text-2xl font-bold">€{adjustedTotal.toLocaleString('it-IT')}</p></div>
                              <div className="text-right"><p className="text-[9px] font-bold uppercase opacity-60">IVA Totale</p><p className="text-2xl font-bold">€{totalVat.toLocaleString('it-IT')}</p></div>
                            </div>
                            <div className="flex justify-between items-center pt-2">
                              <p className="text-xs font-black uppercase tracking-widest">Totale Lordo</p>
                              <p className="text-5xl font-black tracking-tighter">€{grandTotal.toLocaleString('it-IT')}</p>
                            </div>
                            {newContractData.paymentMethod === 'pagamento_rateale' && wizardInstallments.length > 0 && (
                              <div className="space-y-3 pt-6 border-t border-white/20">
                                <p className="text-[10px] font-black uppercase opacity-50 tracking-widest text-center">Prospetto Piano Rateale</p>
                                <div className="grid gap-2">
                                  {wizardInstallments.map((inst, i) => (
                                    <div key={i} className="flex justify-between text-[11px] font-bold bg-white/10 p-2 rounded-lg">
                                      <span>{i+1} Rata ({inst.date})</span>
                                      <span>€{inst.amount.toLocaleString('it-IT')}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </ScrollArea>
                )}
                {wizardStep === 6 && (
                  <ScrollArea className="h-full p-10 animate-in fade-in"><div className="max-w-2xl mx-auto space-y-10 text-center pb-12"><div className="inline-flex p-4 bg-primary/10 text-primary rounded-3xl mb-4"><PenTool className="h-12 w-12" /></div><h3 className="text-3xl font-black">Sottoscrizione Digitale</h3><Card className="p-8 rounded-[3rem] bg-white shadow-xl space-y-8 border-none"><Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}><TabsList className="bg-slate-100 p-1 rounded-xl w-full"><TabsTrigger value="grafica" className="flex-1 font-black text-[10px] uppercase">Grafica</TabsTrigger><TabsTrigger value="otp" className="flex-1 font-black text-[10px] uppercase">WhatsApp</TabsTrigger><TabsTrigger value="email_otp" className="flex-1 font-black text-[10px] uppercase">Email</TabsTrigger></TabsList></Tabs>{signatureMethod === 'grafica' ? (<div className="space-y-4 flex flex-col items-center"><div className="bg-slate-50 border-2 border-dashed rounded-3xl w-full h-[250px] overflow-hidden shadow-inner relative"><canvas ref={canvasRef} width={500} height={250} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onTouchStart={startDrawing} onTouchEnd={stopDrawing} onTouchMove={draw} className="w-full h-full cursor-crosshair touch-none" />{!hasSignature && <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 flex-col gap-2"><PenTool className="h-10 w-10" /> <span className="text-[10px] font-black uppercase tracking-widest">Firma qui</span></div>}</div><Button variant="ghost" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,250);setHasSignature(false);}} className="text-[10px] font-black uppercase text-destructive">Pulisci Firma</Button></div>) : (<div className="space-y-6">{!otpSent ? (<Button className="w-full h-14 bg-primary text-white font-black rounded-2xl shadow-lg" onClick={async () => { const client = allClients.find(c => c.id === newContractData.clientId); const targetEmail = clientType === 'existing' ? client?.email : newClientData.email; const targetPhone = clientType === 'existing' ? client?.phone : newClientData.phone; const code = Math.floor(100000 + Math.random() * 900000).toString(); setRandomOtp(code); setOtpSent(true); const msg = `Gentile cliente, il codice per la validazione della lavorazione contratto è: ${code}. Lo comunichi al proprio consulente per validare l'accettazione.`; if (signatureMethod === 'otp') { window.open(`https://wa.me/${targetPhone?.replace(/\s+/g,'')}?text=${encodeURIComponent(msg)}`, '_blank'); } else { if (mailSettings?.enabled && targetEmail) { setIsSendingMail(true); try { await sendOtpEmail(mailSettings, targetEmail!, code, 'contratto'); toast({ title: "Email Inviata" }); } catch (error) { window.location.href = `mailto:${targetEmail}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`; } finally { setIsSendingMail(false); } } else if (targetEmail) { window.location.href = `mailto:${targetEmail}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`; } } }} disabled={isSendingMail}>{isSendingMail && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Invia Codice Validazione</Button>) : (<div className="space-y-4"><Label className="text-[10px] font-black uppercase">Inserisci Codice</Label><Input placeholder="••••••" className="h-16 text-center text-3xl font-black rounded-2xl tracking-[0.5em] bg-slate-50 border-none shadow-inner" value={enteredOtp} onChange={e => setEnteredOtp(e.target.value)} maxLength={6} /><Button variant="link" size="sm" className="text-[10px] font-bold" onClick={() => setOtpSent(false)}>Invia di nuovo</Button></div>)}</div>)}</Card></div></ScrollArea>
                )}
              </div>
              <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
                <Button variant="ghost" onClick={() => wizardStep > 1 ? setStep(wizardStep - 1) : setIsNewJobOpen(false)} className="font-bold rounded-2xl h-12 px-8">
                  {wizardStep === 1 ? "Annulla" : "Indietro"}
                </Button>
                <div className="flex gap-3">
                  {wizardStep >= 2 && (
                    <Button variant="outline" onClick={() => handleSaveContract('draft')} className="font-bold h-12 px-6 rounded-xl border-primary text-primary gap-2">
                      <Save className="h-4 w-4" /> Salva in Bozza
                    </Button>
                  )}
                  <Button 
                    onClick={() => wizardStep < 6 ? handleNextStep() : handleSaveContract('active')} 
                    disabled={(wizardStep === 6 && (signatureMethod === 'grafica' ? !hasSignature : enteredOtp !== randomOtp)) || (wizardStep === 1 && (clientType === 'existing' ? !newContractData.clientId : (clientType === 'quote' ? !newContractData.groupId : (!newClientData.name || !newClientData.email || !newClientData.vatNumber))))} 
                    className="font-black px-12 rounded-xl h-14 bg-primary text-white shadow-lg gap-2"
                  >
                    {wizardStep === 6 ? (editingJobId ? "Aggiorna" : "Acquisisci") : "Avanti"} <ChevronRight className="h-5 w-5" />
                  </Button>
                </div>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </Suspense>

        {/* Modal Dettaglio Pratica Unificata */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div><DialogTitle className="text-2xl font-black tracking-tight">{selectedViewContract?.id}</DialogTitle><p className="font-bold text-[10px] uppercase text-primary mt-1 tracking-widest">Dettaglio Pratica Contrattuale</p></div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={() => viewingContractId && (async () => { const contract = allJobs.find(j => j.id === viewingContractId); const client = allClients.find(c => c.id === contract?.clientId); if (!client?.email || !mailSettings?.enabled) return; setIsSendingPublicLink(true); try { await sendDocumentNotificationEmail(mailSettings, client.email, contract!.id, 'contratto', client.name, window.location.origin); toast({ title: "Link Inviato" }); } catch (e) { toast({ title: "Errore Invio", variant: "destructive" }); } finally { setIsSendingPublicLink(false); } })()} disabled={isSendingPublicLink}>{isSendingPublicLink ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Invia Link Contratto</Button>
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintContract}><Printer className="h-4 w-4" /> Stampa Contratto</Button>
                  <Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px] flex items-center shadow-sm", selectedViewContract?.status === 'active' ? "bg-green-600" : "bg-slate-400")}>{selectedViewContract?.status}</Badge>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              {selectedViewContract ? (
                <Tabs defaultValue="info" className="flex-1 flex flex-col min-h-0">
                  <div className="px-8 border-b bg-white shrink-0">
                    <TabsList className="bg-transparent border-none p-0 h-14">
                      <TabsTrigger value="info" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Dettagli Tecnici</TabsTrigger>
                      {isAdminOrOffice && (
                        <TabsTrigger value="management" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Lavorazione Ufficio</TabsTrigger>
                      )}
                      <TabsTrigger value="finance" className="data-[state=active]:border-b-2 border-green-600 rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest text-green-700">Gestione Finanziaria</TabsTrigger>
                      <TabsTrigger value="preview" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Anteprima Documento</TabsTrigger>
                    </TabsList>
                  </div>
                  
                  <TabsContent value="info" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                    <ScrollArea className="flex-1 p-4 md:p-10">
                      <div className="max-w-5xl mx-auto space-y-10 pb-20">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <Card className="p-8 rounded-[2.5rem] border-none shadow-xl bg-white space-y-6 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-6 opacity-5"><Building2 className="h-24 w-24" /></div>
                            <h4 className="text-[11px] font-black uppercase text-primary tracking-[0.2em] border-b pb-2 flex items-center gap-2"><Building2 className="h-4 w-4" /> Anagrafica Cliente</h4>
                            <div className="space-y-6">
                              <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Ragione Sociale</Label><p className="font-black text-xl text-slate-800 uppercase leading-tight">{selectedViewClient?.name}</p></div>
                              <div className="grid grid-cols-2 gap-6"><div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">P.IVA / C.F.</Label><p className="text-xs font-bold text-slate-700">{selectedViewClient?.vatNumber || '—'}</p></div><div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Codice SDI</Label><p className="text-xs font-black text-primary font-mono">{selectedViewClient?.sdi || '—'}</p></div></div>
                              <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Sede Operativa</Label><p className="text-xs font-medium text-slate-600 uppercase">{selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p></div>
                              <div className="grid grid-cols-2 gap-6"><div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Email PEC</Label><p className="text-[10px] font-bold text-slate-700 lowercase truncate">{selectedViewClient?.pec || '—'}</p></div><div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Email Ordinaria</Label><p className="text-[10px] font-bold text-primary lowercase truncate">{selectedViewClient?.email || '—'}</p></div></div>
                            </div>
                          </Card>
                          <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline Pratica</h4>
                            <div className="grid grid-cols-1 gap-4">
                              <div className="grid grid-cols-2 gap-4">
                                <div><p className="text-[9px] font-black text-slate-400 uppercase">Data Stipula</p><p className="font-bold text-xs">{selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p></div>
                                <div className="space-y-1"><p className="text-[9px] font-black text-primary uppercase">Scadenza Tecnica</p>{isAdminOrOffice ? (<div className="flex gap-2"><Input type="date" className="h-7 text-[10px] font-black border-primary/20 bg-primary/5 rounded px-1 w-full shadow-inner" value={detailTechnicalDeadline} onChange={(e) => setDetailTechnicalDeadline(e.target.value)} /><Button size="icon" variant="ghost" className="h-7 w-7 text-primary shrink-0 rounded-lg" onClick={handleSaveDetailNotes}><Save className="h-3.5 w-3.5" /></Button></div>) : (<p className="font-black text-xs text-primary">{detailTechnicalDeadline ? format(parseISO(detailTechnicalDeadline), 'dd-MM-yyyy') : 'N/D'}</p>)}</div>
                              </div>
                            </div>
                          </Card>
                        </div>
                        
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <div className="flex items-center justify-between border-b pb-2">
                            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><MessageSquare className="h-3 w-3" /> Note e Comunicazioni Ufficio</h4>
                            <Button variant="outline" size="sm" className="h-7 rounded-lg font-black text-[9px] uppercase border-primary text-primary hover:bg-primary/5 gap-2" onClick={() => setIsIntegrationModalOpen(true)}><Plus className="h-3 w-3" /> Integra Pratica</Button>
                          </div>
                          <div className="space-y-4">
                            <div className="p-4 bg-slate-50 rounded-2xl border border-dashed text-xs font-medium text-slate-600 italic whitespace-pre-wrap leading-relaxed">"{selectedViewContract?.officeNotes || "Nessuna nota originale."}"</div>
                            {selectedViewContract?.attachments && selectedViewContract.attachments.length > 0 && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                {selectedViewContract.attachments.map((file: any, fIdx: number) => (
                                  <Button key={fIdx} variant="ghost" size="sm" className="h-9 px-3 text-[10px] font-bold bg-slate-50 border rounded-xl hover:bg-slate-100 justify-start" onClick={() => file.url && window.open(file.url, '_blank')}><FileText className="h-4 w-4 mr-2 text-primary" /> <span className="truncate">{file.name}</span></Button>
                                ))}
                              </div>
                            )}
                            {selectedViewContract?.integrations && selectedViewContract.integrations.length > 0 && (
                              <div className="space-y-3 pt-2">
                                <p className="text-[9px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2 px-1"><RefreshCw className="h-3 w-3" /> Storico Integrazioni Team</p>
                                {selectedViewContract.integrations.map((int: IntegrationEntry) => (
                                  <div key={int.id} className="p-4 bg-blue-50/30 rounded-2xl border border-blue-100/50 space-y-2 relative group/int">
                                    <div className="flex justify-between items-center">
                                      <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-black text-blue-700 uppercase">{int.authorName}</span>
                                        <span className="text-[8px] font-bold text-slate-400">{int.createdAt}</span>
                                      </div>
                                    </div>
                                    <p className="text-xs font-medium text-slate-700 italic">"{int.message}"</p>
                                    {int.attachments && int.attachments.length > 0 && (
                                      <div className="flex flex-wrap gap-2 pt-1">
                                        {int.attachments.map((file, fIdx) => (
                                          <Button key={fIdx} variant="ghost" size="sm" className="h-7 px-2 text-[8px] font-bold bg-white border rounded-lg hover:bg-blue-50" onClick={() => window.open(file.url, '_blank')}>
                                            <Paperclip className="h-3 w-3 mr-1" /> {file.name}
                                          </Button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                            {selectedViewContract?.resolutions && selectedViewContract.resolutions.length > 0 && (
                              <div className="space-y-3 mt-6 pt-6 border-t border-dashed">
                                <p className="text-[9px] font-black uppercase text-green-600 tracking-widest flex items-center gap-2 px-1"><ShieldCheck className="h-3 w-3" /> Storico Risoluzioni Sospensioni</p>
                                {selectedViewContract.resolutions.map((res: ResolutionEntry) => (
                                  <div key={res.id} className="p-4 bg-green-50/30 rounded-2xl border border-green-100/50 space-y-2 group/res">
                                    <div className="flex justify-between items-center">
                                      <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-black text-green-700 uppercase">{res.authorName}</span>
                                        <span className="text-[8px] font-bold text-slate-400">{res.createdAt}</span>
                                      </div>
                                      <Badge variant="outline" className="text-[7px] font-black uppercase border-green-200 text-green-600 bg-white shadow-sm">Sblocco</Badge>
                                    </div>
                                    <p className="text-xs font-medium text-slate-700 italic leading-relaxed">"{res.message}"</p>
                                    {res.files && res.files.length > 0 && (
                                      <div className="flex flex-wrap gap-2 pt-1">
                                        {res.files.map((file, fIdx) => (
                                          <Button key={fIdx} variant="ghost" size="sm" className="h-7 px-2 text-[8px] font-bold bg-white border border-green-100 rounded-lg hover:bg-blue-50" onClick={() => window.open(file.url, '_blank')}>
                                            <Paperclip className="h-3 w-3 mr-1 text-green-600" /> {file.name}
                                          </Button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </Card>

                        <div className="space-y-6">
                          <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 px-2">
                            <Layers className="h-4 w-4 text-primary" /> Prestazioni e Partecipanti</h4>
                          {selectedViewContract.items?.map((item: ContractLineItem, idx: number) => {
                            const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                            const isFormazione = serviceInfo?.type === 'formazione' || item.name.toLowerCase().includes('corso');
                            return (
                              <Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden">
                                <div className="p-6 bg-slate-50/50 flex items-center justify-between border-b">
                                  <div>
                                    <p className="font-black text-sm text-slate-800 uppercase leading-tight">{item.name}</p>
                                    <p className="text-[9px] font-bold text-muted-foreground uppercase mt-1">
                                      Quantità: {item.qty} &bull; Prezzo Un: €{item.price.toLocaleString('it-IT')} &bull; IVA: {item.taxRate}%
                                    </p>
                                  </div>
                                  <Badge variant="outline" className="font-black text-[9px] uppercase bg-white">{item.status}</Badge>
                                </div>
                                {isFormazione && item.trainees && item.trainees.length > 0 && (
                                  <div className="p-6 space-y-4 bg-white">
                                    <p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2">
                                      <Users className="h-3.5 w-3.5" /> Anagrafica Partecipanti ({item.trainees.length})
                                    </p>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                      {item.trainees.map((t, tIdx) => (
                                        <div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-2 border border-slate-100">
                                          <div className="flex items-center justify-between">
                                            <span className="font-black text-xs text-slate-800 uppercase">{t.name}</span>
                                            {t.isFree && <Badge className="bg-green-600 text-[7px] h-3.5">OMAGGIO</Badge>}
                                          </div>
                                          <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-[9px] font-bold text-slate-500 uppercase">
                                            <div className="flex flex-col gap-0.5"><span className="text-[7px] opacity-40">Mansione</span><span>{t.jobRole || '—'}</span></div>
                                            <div className="flex flex-col gap-0.5"><span className="text-[7px] opacity-40">Data Nascita</span><span>{t.birthDate || '—'}</span></div>
                                            <div className="flex flex-col gap-0.5"><span className="text-[7px] opacity-40">Luogo Nascita</span><span>{t.birthPlace || '—'}</span></div>
                                            <div className="flex flex-col gap-0.5"><span className="text-[7px] opacity-40">Contatti</span><span className="truncate">{t.email || t.phone || '—'}</span></div>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </Card>
                            );
                          })}
                        </div>
                      </div>
                    </ScrollArea>
                  </TabsContent>

                  {isAdminOrOffice && (
                    <TabsContent value="management" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                      <ScrollArea className="flex-1 p-4 md:p-10"><div className="max-w-5xl mx-auto space-y-12 pb-12"><Card className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden"><CardHeader className="bg-slate-50/80 border-b py-4"><div className="flex items-center gap-3"><div className="p-2 bg-blue-600 text-white rounded-xl shadow-sm"><Users className="h-5 w-5" /></div><div><CardTitle className="text-sm font-black uppercase tracking-tight">Assegnazione Team Operativo</CardTitle><CardDescription className="text-[10px] font-bold uppercase">Membri incaricati della pratica</CardDescription></div></div></CardHeader><CardContent className="p-6"><div className="grid grid-cols-2 md:grid-cols-4 gap-4">{users.filter(u => u.role === 'ufficio' || u.role === 'superadmin').map(u => (<div key={u.id} className={cn("flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer hover:bg-slate-50", (selectedViewContract?.globalAssignedToIds || []).includes(u.id) ? "border-blue-600 bg-blue-50" : "border-slate-100")} onClick={() => toggleAssignment(selectedViewContract!.id, u.id)}><Checkbox checked={(selectedViewContract?.globalAssignedToIds || []).includes(u.id)} onCheckedChange={() => toggleAssignment(selectedViewContract!.id, u.id)} /><div className="flex flex-col min-w-0"><span className="text-xs font-black text-slate-700 uppercase truncate">{u.name}</span><span className="text-[8px] font-bold text-muted-foreground uppercase">{u.role}</span></div></div>))}</div></CardContent></Card><div className="space-y-6"><div className="flex items-center justify-between border-b pb-3"><h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><ShieldCheck className="h-4 w-4" /> Checklist Amministrativa Globale</h4><Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-primary" onClick={() => { setTargetTemplateContractId(selectedViewContract!.id); setTargetTemplateItemIdx('global'); setIsTemplateModalOpen(true); }}><FolderPlus className="h-3 w-3 mr-1" /> Importa Template</Button></div><div className="space-y-3"><div className="flex gap-2 max-w-2xl"><Input placeholder="Nuovo compito..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedViewContract?.id}-global`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedViewContract?.id}-global`]: e.target.value })} /><Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(selectedViewContract!.id, 'global')}><Plus className="h-4 w-4" /></Button></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{selectedViewContract?.globalChecklist?.map((item) => (
                        <div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all shadow-sm group", item.completed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100")}>
                          <Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(selectedViewContract!.id, 'global', item.id)} />
                          <div className="flex-1"><p className={cn("text-xs font-bold uppercase", item.completed && "line-through text-slate-400")}>{item.label}</p>{item.completed && item.completedAt && (<p className="text-[8px] font-black text-green-600 uppercase mt-0.5">{item.completedBy} • {item.completedAt}</p>)}</div>
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-primary" onClick={() => handleMoveCheckItem(selectedViewContract!.id, 'global', item.id, 'up')}><ChevronUp className="h-3 w-3" /></Button><Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-primary" onClick={() => handleMoveCheckItem(selectedViewContract!.id, 'global', item.id, 'down')}><ChevronDown className="h-3 w-3" /></Button><Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleRemoveCheckItem(selectedViewContract!.id, 'global', item.id)}><Trash2 className="h-3.5 w-3.5" /></Button></div>
                        </div>))}</div></div></div><div className="space-y-8"><h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest px-2">Checklist Tecniche per Prestazione</h4>{selectedViewContract?.items?.map((item, idx) => (<Card key={idx} className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden group/item border-l-4 border-l-primary/20"><div className="p-5 bg-slate-50/80 border-b flex items-center justify-between"><div className="flex items-center gap-4"><div className="p-2 bg-white rounded-xl border text-primary shadow-sm"><Briefcase className="h-5 w-5" /></div><div><span className="text-sm font-black uppercase text-slate-800 leading-none">{item.name}</span><div className="flex gap-2 mt-1"><Button variant="ghost" size="sm" className="h-6 text-[8px] font-black uppercase text-primary p-0" onClick={() => { setTargetTemplateContractId(selectedViewContract!.id); setTargetTemplateItemIdx(idx); setIsTemplateModalOpen(true); }}><FolderPlus className="h-2.5 w-2.5 mr-1" /> Importa Template Tecnico</Button></div></div></div><Select value={item.status} onValueChange={(v) => { if (v === 'suspended') { setTargetContractId(selectedViewContract!.id); setTargetItemIdx(idx); setIsSuspensionModalOpen(true); } else { const next = JSON.parse(JSON.stringify(selectedViewContract!.items)); next[idx].status = v; updateJob(selectedViewContract!.id, { items: next }); } }}><SelectTrigger className="h-9 w-40 text-[10px] font-black uppercase rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pending">In attesa</SelectItem><SelectItem value="in_progress">In corso</SelectItem><SelectItem value="completed">Eseguito</SelectItem><SelectItem value="suspended">Sospeso</SelectItem></SelectContent></Select></div><div className="p-8 space-y-4"><div className="flex gap-2 max-xl mb-4"><Input placeholder="Nuovo compito tecnico..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedViewContract?.id}-idx-${idx}`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedViewContract?.id}-idx-${idx}`]: e.target.value })} /><Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(selectedViewContract!.id, idx)}><Plus className="h-4 w-4" /></Button></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{item.operationalChecklist?.map((chk) => (<div key={chk.id} className={cn("flex items-center gap-3 p-4 rounded-2xl border group/chk transition-all", chk.completed ? "bg-green-50/20 border-green-100" : "bg-white border-slate-100 shadow-sm")}><Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklistItem(selectedViewContract!.id, idx, chk.id)} /><div className="flex-1"><p className={cn("text-[10px] font-black uppercase leading-tight", chk.completed && "line-through text-slate-400")}>{chk.label}</p>{chk.completed && chk.completedAt && <p className="text-[7px] font-bold text-green-600 uppercase italic">Eseguito il {chk.completedAt}</p>}</div><div className="flex items-center gap-1 opacity-0 group-hover/chk:opacity-100 transition-opacity"><Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-primary" onClick={() => handleMoveCheckItem(selectedViewContract!.id, idx, chk.id, 'up')}><ChevronUp className="h-3 w-3" /></Button><Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-primary" onClick={() => handleMoveCheckItem(selectedViewContract!.id, idx, chk.id, 'down')}><ChevronDown className="h-3 w-3" /></Button><Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleRemoveCheckItem(selectedViewContract!.id, idx, chk.id)}><Trash2 className="h-3.5 w-3.5" /></Button></div></div>))}</div></div></Card>))}</div></div></ScrollArea>
                    </TabsContent>
                  )}

                  <TabsContent value="finance" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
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
                            <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 border-b pb-3"><Wallet className="h-5 w-5 text-green-600" /> Storico Incassi e Registrazione</h4>
                            {isAdminOrOffice && (
                              <Card className="p-6 rounded-[2rem] bg-white border-none shadow-md space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase ml-1">Importo (€)</Label>
                                    <Input type="number" step="0.01" value={newPaymentAmount} onChange={e=>setNewPaymentAmount(e.target.value)} className="h-11 rounded-xl bg-slate-50 font-black text-green-600" disabled={newPaymentMethod === 'pagamento_rateale'} />
                                  </div>
                                  <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase ml-1">Data</Label>
                                    <Input type="date" value={newPaymentDate} onChange={e=>setNewPaymentDate(e.target.value)} className="h-11 rounded-xl bg-slate-50" disabled={newPaymentMethod === 'pagamento_rateale'} />
                                  </div>
                                </div>
                                <div className="space-y-2">
                                  <Label className="text-[10px] font-black uppercase ml-1">Metodo</Label>
                                  <Select value={newPaymentMethod} onValueChange={setNewPaymentMethod}>
                                    <SelectTrigger className="h-11 rounded-xl font-bold uppercase text-xs"><SelectValue placeholder="Scegli..." /></SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="contanti">Contanti</SelectItem>
                                      <SelectItem value="assegno">Assegno</SelectItem>
                                      <SelectItem value="bonifico">Bonifico</SelectItem>
                                      <SelectItem value="pagamento_rateale">Piano Rateale</SelectItem>
                                      <SelectItem value="woocommerce">Woocommerce</SelectItem>
                                      <SelectItem value="stripe">Stripe</SelectItem>
                                      <SelectItem value="ts_pay">TS Pay</SelectItem>
                                      <SelectItem value="incassato_consulente">Incasso consulente</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                {newPaymentMethod === 'pagamento_rateale' && (
                                  <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2">
                                    <div className="space-y-2">
                                      <Label className="text-[10px] font-black uppercase text-slate-400">N. Rate</Label>
                                      <Select value={newInstallmentsCount.toString()} onValueChange={v => setNewInstallmentsCount(parseInt(v))}>
                                        <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue /></SelectTrigger>
                                        <SelectContent>{[2,3,4,5,6,7,8,9,10,11,12].map(n => (<SelectItem key={n} value={n.toString()}>{n} Rate</SelectItem>))}</SelectContent>
                                      </Select>
                                    </div>
                                    <div className="space-y-2">
                                      <Label className="text-[10px] font-black uppercase text-slate-400">Data Prima Rata</Label>
                                      <Input type="date" className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={newFirstInstallmentDate} onChange={e => setNewFirstInstallmentDate(e.target.value)} />
                                    </div>
                                  </div>
                                )}
                                <div className="space-y-2">
                                  <Label className="text-[10px] font-black uppercase ml-1">Note Incasso</Label>
                                  <Input value={newPaymentNote} onChange={e=>setNewPaymentNote(e.target.value)} placeholder="es. Saldo fattura..." className="h-11 rounded-xl bg-slate-50" />
                                </div>
                                <Button onClick={newPaymentMethod === 'pagamento_rateale' ? handleGeneratePlanFromFinance : handleAddPaymentEntry} disabled={newPaymentMethod !== 'pagamento_rateale' && !newPaymentAmount} className="w-full h-12 bg-green-600 hover:bg-green-700 text-white font-black rounded-xl gap-2 shadow-lg">
                                  {newPaymentMethod === 'pagamento_rateale' ? <RefreshCw className="h-5 w-5" /> : <PlusCircle className="h-5 w-5" />}
                                  {newPaymentMethod === 'pagamento_rateale' ? "Genera Piano Rateale" : "Registra Pagamento"}
                                </Button>
                              </Card>
                            )}
                            <div className="space-y-3">
                              <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Storico Movimenti</h5>
                              <div className="space-y-2">
                                {selectedViewContract?.initialPayment && selectedViewContract.initialPayment > 0 && (<div className="flex items-center justify-between p-4 bg-green-50/50 rounded-2xl border border-green-100 shadow-sm"><div><p className="text-xs font-black text-green-700 uppercase">€{selectedViewContract.initialPayment.toLocaleString('it-IT')} - Acconto alla stipula</p><p className="text-[9px] font-bold text-slate-400">{selectedViewContract.startDate}</p></div><CheckCircle className="h-4 w-4 text-green-600" /></div>)}
                                {selectedViewContract?.payments?.map(p => (
                                  <div key={p.id} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm group">
                                    <div>
                                      <p className="text-xs font-black text-slate-700 uppercase">€{p.amount.toLocaleString('it-IT')} - {p.method}</p>
                                      <p className="text-[9px] font-bold text-slate-400">{p.date} {p.note && ` &bull; ${p.note}`}</p>
                                    </div>
                                    {isAdminOrOffice && (<Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity rounded-lg" onClick={() => handleRemovePaymentEntry(p.id)}><Trash2 className="h-4 w-4" /></Button>)}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                          <div className="space-y-6">
                            <div className="flex items-center justify-between border-b pb-3"><h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2"><CalendarDays className="h-5 w-5 text-green-600" /> Piano di Ammortamento</h4>{isAdminOrOffice && (<Button variant="ghost" size="sm" className="h-8 text-[10px] font-black uppercase text-green-600 hover:bg-green-50" onClick={handleAddInstallment}><Plus className="h-3.5 w-3.5 mr-1.5" /> Aggiungi Rata</Button>)}</div>
                            <div className="space-y-4">
                              {selectedViewContract?.installments?.map((inst, idx) => (
                                <Card key={idx} className={cn("p-5 rounded-[1.5rem] border-2 transition-all group", inst.paid ? "bg-green-50/50 border-green-200" : "bg-white border-transparent shadow-sm")}>
                                  <div className="flex items-center justify-between gap-4">
                                    <div className="flex items-center gap-4">
                                      <Checkbox checked={inst.paid} onCheckedChange={() => isAdminOrOffice && handleToggleInstallmentPaid(idx)} disabled={!isAdminOrOffice} />
                                      <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1"><Label className="text-[8px] font-black uppercase text-slate-400">Scadenza</Label><Input type="text" value={inst.date} onChange={e => handleUpdateInstallment(idx, { date: e.target.value })} disabled={!isAdminOrOffice} className="h-8 w-28 text-[10px] font-bold p-2 bg-slate-50 border-none" /></div>
                                        <div className="space-y-1"><Label className="text-[8px] font-black uppercase text-slate-400">Importo (€)</Label><Input type="number" step="0.01" value={inst.amount} onChange={e => handleUpdateInstallment(idx, { amount: parseFloat(e.target.value)||0 })} disabled={!isAdminOrOffice} className="h-8 w-24 text-[10px] font-black p-2 bg-slate-50 border-none text-green-600" /></div>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-3">{inst.paid && (<div className="text-right"><p className="text-[8px] font-black text-green-600 uppercase">Incassata il</p><p className="text-[10px] font-bold text-slate-600">{inst.paidDate}</p></div>)}{isAdminOrOffice && (<Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemoveInstallment(idx)}><Trash2 className="h-4 w-4" /></Button>)}</div>
                                  </div>
                                </Card>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </ScrollArea>
                  </TabsContent>

                  <TabsContent value="preview" className="flex-1 overflow-hidden m-0 p-0 bg-slate-200/50 data-[state=active]:flex data-[state=active]:flex-col min-h-0"><ScrollArea className="flex-1 w-full"><div className="p-4 md:p-10 flex flex-col items-center pb-20"><div id="contract-graphical-view" className="w-full max-w-[210mm] bg-white shadow-2xl p-[10mm] min-h-[297mm] text-slate-800 flex flex-col font-serif relative box-border rounded-lg"><div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10"><div className="space-y-2">{companySettings.logoUrl && <img src={companySettings.logoUrl} alt="Logo" width="160" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings.name}</h2><div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">Sede Legale: {companySettings.legalAddress}, {companySettings.city} ({companySettings.province})<br />P.IVA {companySettings.vatNumber} - Numero Verde {companySettings.phone}<br />Email: {companySettings.email} - Web: {companySettings.website}</div></div><div className="text-right space-y-1"><h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Contratto Servizi</h1><p className="text-sm font-black text-primary uppercase">Protocollo: {selectedViewContract?.id}</p><p className="text-[10px] font-bold text-slate-400">Data Sottoscrizione: {selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p></div></div><div className="grid grid-cols-2 gap-12 mb-12"><div className="space-y-3"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3><div className="space-y-1"><p className="text-lg font-black text-slate-800 uppercase">{selectedViewClient?.name}</p><p className="text-[10px] font-medium text-slate-600">Sede Operativa: {selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p><p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {selectedViewClient?.vatNumber}</p><p className="text-[10px] font-medium text-slate-600">Email: {selectedViewClient?.email}</p></div></div><div className="space-y-3 text-right"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Incaricato</h3>{(() => { const creator = users.find(u => u.id === selectedViewContract?.createdBy); return (<><p className="text-sm font-black text-slate-800 uppercase">{creator?.name}</p><p className="text-[9px] font-medium text-slate-400 lowercase">{creator?.email}</p>{creator?.phone && <p className="text-[9px] font-medium text-slate-400">{creator?.phone}</p>}<p className="text-[10px] font-medium text-slate-500 mt-1">{companySettings.name} - Divisione Commerciale</p></>); })()}</div></div><div className="space-y-6 mb-12"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Oggetto della Commissione</h3><div className="border rounded-xl overflow-hidden shadow-sm"><Table><TableHeader className="bg-slate-50"><TableRow><TableHead className="font-black text-[9px] uppercase text-slate-700 py-4">Descrizione Servizio / Area</TableHead><TableHead className="font-black text-[9px] uppercase text-center text-slate-700">Costo</TableHead><TableHead className="font-black text-[9px] uppercase text-center text-slate-700">Quantità</TableHead><TableHead className="font-black text-[9px] uppercase text-center text-slate-700">IVA</TableHead><TableHead className="font-black text-[9px] uppercase text-center text-slate-700">Sconto (%)</TableHead><TableHead className="font-black text-[9px] uppercase text-right text-slate-700 pr-6">Totale Riga</TableHead></TableRow></TableHeader><TableBody>{selectedViewContract?.items?.map((item: ContractLineItem, idx: number) => { const billableQty = item.trainees && item.trainees.length > 0 ? item.trainees.filter(t => !t.isFree).length : item.qty; const adjType = selectedViewContract.adjustmentType || 'none'; const adjPerc = selectedViewContract.adjustmentPercentage || 0; const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1); const rigaTaxable = (item.price * billableQty) * adjFactor; return (<TableRow key={idx} className="border-b border-slate-100" style={{ pageBreakInside: 'avoid' }}><TableCell className="py-4"><p className="font-black text-[11px] uppercase text-slate-800 leading-tight mb-1">{item.name}</p></TableCell><TableCell className="text-center font-bold text-xs">€{item.price.toLocaleString('it-IT')}</TableCell><TableCell className="text-center font-bold text-xs">{item.qty}</TableCell><TableCell className="text-center font-bold text-xs">{item.taxRate ?? 22}%</TableCell><TableCell className="text-center font-bold text-xs">{adjType === 'discount' ? adjPerc : 0}%</TableCell><TableCell className="text-right font-black text-primary text-xs pr-6">€{rigaTaxable.toLocaleString('it-IT')}</TableCell></TableRow>); })}</TableBody></Table></div></div><div className="grid grid-cols-2 gap-8 mb-16" style={{ pageBreakInside: 'avoid' }}><div className="space-y-4"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Modalità di Pagamento</h3><div className="p-4 bg-slate-50 rounded-xl border border-slate-200 shadow-inner"><p className="text-[10px] font-black uppercase text-slate-700">{selectedViewContract?.paymentMethod?.replace('_', ' ')}</p>{selectedViewContract?.paymentMethod === 'bonifico' && (<div className="mt-2 space-y-1"><p className="text-[9px] text-slate-500 font-bold uppercase">Coordinate Bancarie {companySettings.name}</p><p className="text-xs font-mono font-bold text-primary break-all">{companySettings.iban}</p></div>)}</div></div><div className="space-y-2 bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-inner h-fit self-end"><div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest"><span>Imponibile Lordo</span><span>€{(() => { const base = (selectedViewContract?.items || []).reduce((acc, it) => acc + (it.price * ((it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : (it.qty || 1))), 0); return base.toLocaleString('it-IT'); })()}</span></div>{selectedViewContract?.adjustmentType && selectedViewContract.adjustmentType !== 'none' && (<div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest"><span>{selectedViewContract.adjustmentType === 'discount' ? 'Sconto' : 'Maggiorazione'} ({selectedViewContract.adjustmentPercentage}%)</span><span>{selectedViewContract.adjustmentType === 'discount' ? '-' : '+'} €{(() => { const base = (selectedViewContract?.items || []).reduce((acc, it) => acc + (it.price * ((it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : (it.qty || 1))), 0); return (base * (selectedViewContract.adjustmentPercentage || 0) / 100).toLocaleString('it-IT'); })()}</span></div>)}<div className="flex justify-between text-[10px] font-bold text-slate-700 uppercase tracking-widest border-t pt-1 mt-1"><span>Totale Imponibile</span><span>€{selectedViewContract?.value?.toLocaleString('it-IT')}</span></div><div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest"><span>IVA Totale</span><span>{(() => { const adjType = selectedViewContract?.adjustmentType || 'none'; const adjPerc = selectedViewContract?.adjustmentPercentage || 0; const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1); const vats = (selectedViewContract?.items || []).reduce((acc, it) => { const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : (it.qty || 1); const rigaTaxable = (it.price * billableCount) * adjFactor; return acc + (rigaTaxable * (it.taxRate ?? 22) / 100); }, 0); return `€${vats.toLocaleString('it-IT')}`; })()}</span></div><div className="h-px bg-slate-200 my-2"></div><div className="flex justify-between text-lg font-black text-primary"><span>TOTALE CONTRATTO</span><span>{(() => { const totalLordo = calculateTotalLordoForContract(selectedViewContract!); return `€${totalLordo.toLocaleString('it-IT')}`; })()}</span></div></div></div><div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200" style={{ pageBreakInside: 'avoid' }}><div className="flex-1 text-center"><p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest text-center">Il Committente (Sottoscrizione Digitale)</p>{selectedViewContract?.signature?.data && <img src={selectedViewContract.signature.data} alt="Firma" className="h-16 mx-auto object-contain" />}</div><div className="flex-1 text-right"><p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">Per Accettazione {companySettings.name}</p><p className="text-sm font-black text-slate-800 uppercase">{users.find(u => u.id === selectedViewContract?.createdBy)?.name}</p></div></div></div></div></ScrollArea></TabsContent>
                </Tabs>
              ) : (
                <div className="flex-1 flex items-center justify-center bg-white"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0 flex justify-end shrink-0"><Button variant="outline" className="font-black rounded-2xl px-10 h-12 uppercase text-[10px] tracking-widest shadow-sm bg-white" onClick={() => setViewingContractId(null)}>Chiudi Dettaglio</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Elenco Sospensioni */}
        <Dialog open={isSuspendedModalOpen} onOpenChange={setIsSuspendedModalOpen}>
          <DialogContent className="sm:max-w-[850px] h-[75vh] rounded-[2.5rem] p-0 border-none shadow-2xl overflow-hidden flex flex-col">
            <DialogHeader className="p-8 border-b bg-orange-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-orange-600 text-white rounded-2xl shadow-lg">
                  <AlertTriangle className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black uppercase tracking-tight">Lavorazioni Sospese</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-orange-600 mt-1 tracking-widest">Dettaglio blocchi tecnici e motivazioni</p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-white">
              <div className="p-8 space-y-6">
                {suspendedContractsList.length > 0 ? (
                  suspendedContractsList.map((s, idx) => (
                    <Card key={`${s.jobId}-${s.itemIndex}-${idx}`} className="p-6 border-none shadow-sm bg-slate-50/50 hover:bg-slate-50 transition-all flex flex-col gap-5 rounded-[2rem] group relative">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-black text-orange-600 uppercase text-[10px] tracking-widest">{s.jobId}</span>
                            <Badge className="bg-orange-500 text-white text-[8px] h-4 border-none font-black uppercase">Sospeso</Badge>
                          </div>
                          <p className="font-black text-lg uppercase text-slate-800 truncate leading-tight">{s.clientName}</p>
                          <p className="text-[11px] font-black text-primary uppercase tracking-tight flex items-center gap-1.5">
                            <Briefcase className="h-3 w-3" /> {s.serviceName}
                          </p>
                        </div>
                        <Button 
                          size="sm" 
                          className="bg-green-600 hover:bg-green-700 text-white font-black text-[10px] uppercase h-10 px-6 rounded-xl gap-2 shadow-lg opacity-0 group-hover:opacity-100 transition-all active:scale-95" 
                          onClick={() => { setResolutionContractId(s.jobId); setIsResolveModalOpen(true); }}
                        >
                          <PlayCircle className="h-4 w-4" /> Risolvi Blocco
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-200/60">
                        <div className="space-y-1">
                          <p className="text-[9px] font-black uppercase text-slate-400 flex items-center gap-1.5 tracking-widest">
                            <Clock className="h-3 w-3" /> Data Sospensione
                          </p>
                          <p className="text-xs font-bold text-slate-700">{s.date}</p>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-[1.5rem] border border-orange-100 shadow-inner relative">
                        <div className="absolute top-3 right-4 opacity-10">
                          <MessageSquare className="h-8 w-8 text-orange-600" />
                        </div>
                        <p className="text-[9px] font-black uppercase text-orange-600 mb-2 flex items-center gap-1.5 tracking-widest">
                          <AlertCircle className="h-3 w-3" /> Motivazione del Blocco Tecnico
                        </p>
                        <p className="text-sm font-medium text-slate-600 italic leading-relaxed">
                          "{s.reason}"
                        </p>
                      </div>
                    </Card>
                  ))
                ) : (
                  <div className="py-24 text-center bg-slate-50/50 rounded-[3rem] border-2 border-dashed">
                    <div className="p-6 bg-white rounded-full w-fit mx-auto mb-4 shadow-sm">
                      <CheckCircle2 className="h-12 w-12 text-slate-200" />
                    </div>
                    <p className="text-sm font-black uppercase text-slate-400 tracking-widest">Nessuna sospensione rilevata</p>
                  </div>
                )}
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0">
              <Button variant="outline" onClick={() => setIsSuspendedModalOpen(false)} className="rounded-xl font-black uppercase text-[10px] h-10 px-8">Chiudi Vista</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Rettifica Scadenza */}
        <Dialog open={isRectifyModalOpen} onOpenChange={setIsRectifyModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-amber-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-amber-100 text-amber-600 rounded-2xl shadow-sm"><FileEdit className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black uppercase tracking-tight">Richiesta Rettifica</DialogTitle></div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white"><div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Motivazione della Variazione *</Label><Textarea placeholder="Descrivi qui il motivo dello spostamento data o della modifica prezzo..." className="min-h-[150px] rounded-xl border-none bg-slate-50 shadow-inner p-4 font-medium" value={rectifyReason || ""} onChange={e=>setRectifyReason(e.target.value)} /></div></div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={()=>setIsRectifyModalOpen(false)}>Annulla</Button><Button onClick={handleSendRectification} disabled={!rectifyReason.trim() || isSendingRectify} className="bg-amber-600 hover:bg-amber-700 text-white font-black px-10 rounded-xl h-12 shadow-lg">{isSendingRectify ? <Loader2 className="h-4 w-4 animate-spin" /> : "Invia Richiesta"}</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Post Acquisizione */}
        <Dialog open={isPostAcquisitionModalOpen} onOpenChange={setIsPostAcquisitionModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-10 border-b bg-green-50/50">
              <div className="flex flex-col items-center text-center gap-4">
                <div className="p-4 bg-green-600 text-white rounded-3xl shadow-lg animate-bounce">
                  <CheckCircle2 className="h-10 w-10" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black uppercase tracking-tight">Contratto Acquisito!</DialogTitle>
                  <p className="font-bold text-[11px] uppercase text-green-700 mt-2">Pratica registrata con successo</p>
                </div>
              </div>
            </DialogHeader>
            <div className="p-10 space-y-6 text-center">
              <p className="text-sm font-medium text-slate-600 leading-relaxed">Desideri inviare il <strong>Link Pubblico</strong> del contratto al cliente per la consultazione immediata?</p>
              <div className="flex flex-col gap-3">
                <Button className="h-14 rounded-2xl font-black uppercase text-xs gap-3 bg-primary shadow-lg shadow-primary/20" onClick={async () => { if (lastAcquiredContractId && lastAcquiredClientEmail) { await sendDocumentNotificationEmail(mailSettings, lastAcquiredClientEmail, lastAcquiredContractId, 'contratto', lastAcquiredClientName, window.location.origin); toast({ title: "Link Inviato" }); } setIsPostAcquisitionModalOpen(false); }}>
                  <Send className="h-5 w-5" /> Invia Link al Cliente
                </Button>
                <Button variant="ghost" className="h-12 rounded-xl font-bold uppercase text-[10px] text-slate-400" onClick={() => setIsPostAcquisitionModalOpen(false)}>Invia in seguito</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal Risoluzione Sospensione */}
        <Dialog open={isResolveModalOpen} onOpenChange={setIsResolveModalOpen}>
          <DialogContent className="sm:max-w-[650px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-green-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg"><PlayCircle className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black">Risoluzione Sospensione</DialogTitle><p className="text-[10px] font-black uppercase text-green-600 mt-1">Sblocco Pratica {resolutionContractId}</p></div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase">Relazione di Sblocco *</Label>
                <Textarea placeholder="Descrivi come è stata risolta la sospensione..." className="min-h-[150px] rounded-2xl bg-slate-50 border-none shadow-inner p-4 font-medium" value={resolutionMessage} onChange={e => setResolutionMessage(e.target.value)} />
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] font-black uppercase">Documentazione Integrativa</Label>
                  <Button variant="outline" size="sm" className="h-8 rounded-lg font-black text-[9px] uppercase gap-2" onClick={() => resolutionFileInputRef.current?.click()}><Upload className="h-3 w-3" /> Aggiungi File</Button>
                  <input type="file" multiple className="hidden" ref={resolutionFileInputRef} onChange={(e) => { const files = e.target.files; if (!files) return; const newList = [...resolutionFiles]; for (let i = 0; i < files.length; i++) { newList.push({ name: files[i].name, size: (files[i].size / 1024).toFixed(1) + " KB", file: files[i] }); } setResolutionFiles(newList); }} />
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {resolutionFiles.map((f, i) => (<div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border group"><div className="flex items-center gap-3"><FileText className="h-4 w-4 text-primary" /><div className="flex flex-col"><span className="text-xs font-bold truncate max-w-[200px]">{f.name}</span><span className="text-[9px] font-black text-slate-400">{f.size}</span></div></div><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive rounded-lg" onClick={() => setResolutionFiles(prev => prev.filter((_, idx) => idx !== i))}><Trash2 className="h-3.5 w-3.5" /></Button></div>))}
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-green-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" className="font-bold h-12 px-8 rounded-xl" onClick={() => setIsResolveModalOpen(false)}>Annulla</Button>
              <Button onClick={handleResolveSuspension} disabled={!resolutionMessage.trim() || isResolving} className="font-black px-12 h-14 bg-green-600 text-white shadow-lg gap-2">{isResolving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />} Conferma Sblocco</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Integrazione */}
        <Dialog open={isIntegrationModalOpen} onOpenChange={setIsIntegrationModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-blue-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><MessageCircle className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black">Integra Pratica</DialogTitle></div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400">Messaggio Integrazione *</Label>
                <Textarea placeholder="Scrivi qui..." className="min-h-[120px] rounded-2xl border-none bg-slate-50 shadow-inner p-4 font-medium" value={newIntegrationMessage} onChange={e => setNewIntegrationMessage(e.target.value)} />
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Allegati Integrativi</Label>
                  <Button variant="outline" size="sm" className="h-8 rounded-lg font-black text-[9px] uppercase gap-2 border-primary text-primary" onClick={() => integrationFileInputRef.current?.click()} disabled={isUploadingIntegration}>{isUploadingIntegration ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />} Aggiungi File</Button>
                  <input type="file" multiple className="hidden" ref={integrationFileInputRef} onChange={handleIntegrationFileChange} />
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {newIntegrationFiles.map((f, i) => (<div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border group"><div className="flex items-center gap-3"><FileText className="h-4 w-4 text-primary" /><div className="flex flex-col"><span className="text-xs font-bold truncate max-w-[200px]">{f.name}</span><span className="text-[9px] font-black text-slate-400">{f.size}</span></div></div><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive rounded-lg" onClick={() => setNewIntegrationFiles(prev => prev.filter((_, idx) => idx !== i))}><Trash2 className="h-3.5 w-3.5" /></Button></div>))}
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-blue-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" className="font-bold h-12 px-8 rounded-xl" onClick={() => setIsIntegrationModalOpen(false)}>Annulla</Button>
              <Button onClick={handleSaveIntegration} disabled={!newIntegrationMessage.trim() || isUploadingIntegration} className="font-black px-12 h-14 bg-blue-600 text-white shadow-lg">Salva Integrazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Template Checklist */}
        <Dialog open={isTemplateModalOpen} onOpenChange={setIsTemplateModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50"><DialogTitle className="text-2xl font-black uppercase flex items-center gap-3"><ListTodo className="h-8 w-8 text-primary" /> Seleziona Template</DialogTitle></DialogHeader>
            <div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto bg-white">
              {checklistTemplates.map(tpl => (
                <Card key={tpl.id} className="p-5 rounded-2xl border-2 border-transparent bg-slate-50/50 hover:bg-white hover:border-primary/20 hover:shadow-md transition-all cursor-pointer group" onClick={() => { if (!targetTemplateContractId || targetTemplateItemIdx === null) return; const job = allJobs.find(j => j.id === targetTemplateContractId); if (!job) return; const newItems = tpl.items.map(label => ({ id: `CHK-TPL-${Math.random()}-${Date.now()}`, label, completed: false } as OperationalChecklistItem)); if (targetTemplateItemIdx === 'global') updateJob(targetTemplateContractId, { globalChecklist: [...(job.globalChecklist || []), ...newItems] }); else { const nextItems = JSON.parse(JSON.stringify(job.items)); nextItems[targetTemplateItemIdx].operationalChecklist = [...(nextItems[targetTemplateItemIdx].operationalChecklist || []), ...newItems]; updateJob(targetTemplateContractId, { items: nextItems }); } setIsTemplateModalOpen(false); setTargetTemplateItemIdx(null); setTargetTemplateContractId(null); toast({ title: "Checklist Importata" }); }}>
                  <div className="flex items-center justify-between"><div><h4 className="font-black uppercase text-sm text-slate-800">{tpl.name}</h4><p className="text-[10px] font-bold text-muted-foreground uppercase">{tpl.items.length} voci incluse</p></div><Plus className="h-5 w-5 text-slate-300 group-hover:text-primary transition-colors" /></div>
                </Card>
              ))}
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={isTraineeSelectionModalOpen} onOpenChange={setIsTraineeSelectionModalOpen}>
          <DialogContent className="sm:max-w-[600px] h-[80vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0"><div className="flex items-center gap-4"><div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><Import className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Copia Partecipanti</DialogTitle></div></div></DialogHeader>
            <div className="flex-1 overflow-y-auto p-8 bg-white"><div className="space-y-4">{availableTraineesToCopy.map((t, tIdx) => (<div key={tIdx} className={cn("flex items-center space-x-3 p-4 rounded-2xl border transition-all cursor-pointer", selectedTraineesToImport.some(st => st.name === t.name) ? "border-blue-600 bg-blue-50" : "bg-white border-slate-100 hover:bg-slate-50")} onClick={() => { const isSelected = selectedTraineesToImport.some(st => st.name === t.name); if (isSelected) setSelectedTraineesToImport(prev => prev.filter(st => st.name !== t.name)); else setSelectedTraineesToImport(prev => [...prev, t]); }}><Checkbox checked={selectedTraineesToImport.some(st => st.name === t.name)} onCheckedChange={() => {}} /><div className="flex flex-col"><span className="text-sm font-black uppercase text-slate-800">{t.name}</span><span className="text-[10px] font-bold text-slate-400 uppercase">{t.jobRole}</span></div></div>))}</div></div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between shrink-0"><Button variant="ghost" onClick={() => setIsTraineeSelectionModalOpen(false)} className="rounded-xl font-bold">Annulla</Button><Button onClick={handleConfirmTraineeSelection} disabled={selectedTraineesToImport.length === 0} className="bg-blue-600 text-white font-black px-10 h-12 rounded-xl shadow-lg">Copia Selezionati ({selectedTraineesToImport.length})</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Scadenze Proposte */}
        <Dialog open={isProposedDeadlinesModalOpen} onOpenChange={setIsProposedDeadlinesModalOpen}>
          <DialogContent className="sm:max-w-[650px] max-h-[85vh] flex flex-col rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-primary/5 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg animate-pulse"><Sparkles className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black uppercase tracking-tight">AI Assistant: Scadenze Rilevate</DialogTitle></div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white flex-1 overflow-hidden flex flex-col">
              <Alert className="bg-blue-50 border-blue-100 rounded-2xl shrink-0"><Info className="h-4 w-4 text-blue-600" /><AlertDescription className="text-xs font-medium text-blue-800 leading-relaxed">Abbiamo trovato <strong>{proposedDeadlines.length} prestazioni in attesa</strong> nello scadenzario. Includerle in questo contratto?</AlertDescription></Alert>
              <ScrollArea className="flex-1 pr-4">
                <div className="grid gap-3 pb-2">
                  {proposedDeadlines.map((p) => (
                    <div key={p.uniqueId} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all cursor-pointer group", selectedProposedIds.includes(p.uniqueId) ? "border-primary bg-primary/5 shadow-sm" : "border-slate-100 hover:bg-slate-50")} onClick={() => setSelectedProposedIds(prev => prev.includes(p.uniqueId) ? prev.filter(id => id !== p.uniqueId) : [...prev, p.uniqueId])}>
                      <Checkbox checked={selectedProposedIds.includes(p.uniqueId)} onCheckedChange={() => {}} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between"><p className="font-black text-xs uppercase text-slate-800 truncate">{p.name}</p><span className="text-[10px] font-black text-primary px-2 py-0.5 bg-white rounded-lg border border-primary/10">&euro;{p.price?.toLocaleString('it-IT')}</span></div>
                        <div className="flex items-center gap-3 mt-1.5"><span className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1"><Calendar className="h-2.5 w-2.5 opacity-50" /> Scadenza: {format(parseISO(p.plannedDeadline), 'dd/MM/yyyy')}</span></div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" onClick={() => setIsProposedDeadlinesModalOpen(false)} className="font-bold">Salta</Button><Button onClick={() => { const selected = proposedDeadlines.filter(p => selectedProposedIds.includes(p.uniqueId)); const mappedItems = selected.map(p => { const srv = catalogServices.find(s => s.id === p.serviceId); const checklist = srv?.defaultChecklistId ? checklistTemplates.find(t => t.id === srv.defaultChecklistId)?.items.map(label => ({ id: `CHK-TPL-${Math.random()}-${Date.now()}`, label, completed: false } as OperationalChecklistItem)) : []; return { serviceId: p.serviceId, name: p.name, qty: 1, price: p.price || 0, taxRate: 22, status: 'pending' as const, operationalChecklist: checklist, sourceUniqueId: p.uniqueId }; }); setNewContractData(prev => ({ ...prev, items: [...(prev.items || []), ...mappedItems] })); setIsProposedDeadlinesModalOpen(false); toast({ title: "Scadenze aggiunte" }); }} disabled={selectedProposedIds.length === 0} className="font-black px-10 h-12 rounded-xl bg-primary text-white shadow-lg shadow-primary/20 gap-2 hover:scale-105 transition-transform"><Zap className="h-4 w-4" /> Includi Selezionate ({selectedProposedIds.length})</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isOverdueWarningOpen} onOpenChange={setIsOverdueWarningOpen}>
          <DialogContent className="sm:max-w-[550px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-10 border-b bg-red-50/50"><div className="flex flex-col items-center text-center gap-4"><div className="p-4 bg-red-600 text-white rounded-3xl shadow-lg animate-pulse"><AlertTriangle className="h-10 w-10" /></div><div><DialogTitle className="text-2xl font-black uppercase text-red-700 tracking-tight">Attenzione: Insoluti Rilevati!</DialogTitle></div></div></DialogHeader>
            <div className="p-10 space-y-6">
              <Alert variant="destructive" className="bg-red-50 border-red-200 text-red-800 rounded-2xl"><Info className="h-4 w-4" /><AlertDescription className="text-sm font-bold">La lavorazione di questo nuovo contratto sarà <strong>automaticamente sospesa</strong> dall'ufficio fino a quando non verranno saldate le pendenze:</AlertDescription></Alert>
              <div className="space-y-3">{overdueContractsForWarning.map(oc => (<div key={oc.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between"><div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Contratto</p><p className="font-black text-sm text-slate-800">{oc.id}</p></div><div className="text-right"><p className="text-[10px] font-black text-red-600 uppercase tracking-widest">Residuo Insoluto</p><p className="font-black text-lg text-red-600">&euro;{oc.residual.toLocaleString('it-IT')}</p></div></div>))}</div>
            </div>
            <DialogFooter className="p-8 border-t bg-red-50/50"><Button className="w-full h-12 rounded-xl font-black uppercase text-xs bg-slate-800 hover:bg-slate-900 shadow-lg" onClick={() => setIsOverdueWarningOpen(false)}>Ho Preso Visione</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Sospensione Riga */}
        <Dialog open={isSuspensionModalOpen} onOpenChange={setIsSuspensionModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-amber-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-amber-100 text-amber-600 rounded-2xl shadow-sm"><PauseCircle className="h-8 w-8" /></div>
                <DialogTitle className="text-2xl font-black uppercase">Segnala Sospensione</DialogTitle>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Motivazione del Blocco Tecnico *</Label>
                <Textarea placeholder="Descrivi dettagliatamente il motivo..." className="min-h-[150px] rounded-xl border-none bg-slate-50 shadow-inner p-4 font-medium" value={suspensionData} onChange={e => setSuspensionReason(e.target.value)} />
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-amber-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" className="font-bold rounded-xl h-12 px-8" onClick={() => setIsSuspensionModalOpen(false)}>Annulla</Button><Button onClick={handleConfirmSuspension} disabled={!suspensionData.trim()} className="bg-orange-600 hover:bg-orange-700 text-white font-black px-10 rounded-xl h-12 shadow-lg">Conferma Sospensione</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*,.pdf" onChange={handleTraineeAiScan} />
        <input type="file" className="hidden" ref={traineeExcelInputRef} accept=".xlsx,.xls" onChange={(e)=>targetTraineeItemIdx!==null && handleTraineeExcelImport(e, targetTraineeItemIdx)} />
        <input type="file" className="hidden" ref={detailAttachmentInputRef} onChange={handleUploadDetailAttachment} />
      </div>
    </DashboardLayout>
  );

  function startDrawing(e: any) { 
    setIsDrawing(true); const canvas=canvasRef.current; if(!canvas)return; const ctx=canvas.getContext('2d'); if(!ctx)return;
    const rect=canvas.getBoundingClientRect(); const clientX=(e.touches && e.touches[0])?e.touches[0].clientX:e.clientX; const clientY=(e.touches && e.touches[0])?e.touches[0].clientY:e.clientY;
    ctx.lineWidth=2; ctx.lineCap='round'; ctx.strokeStyle='#000'; ctx.beginPath(); ctx.moveTo(clientX-rect.left, clientY-rect.top);
  }
  function stopDrawing() { setIsDrawing(false); }
}

export default function ContrattiPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
      <ContrattiContent />
    </Suspense>
  );
}
