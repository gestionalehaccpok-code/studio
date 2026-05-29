"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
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
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  CheckCircle2, 
  Mail,
  PlusCircle,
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
  Info,
  Archive,
  Pencil,
  Wallet,
  FileBadge,
  ShieldCheck,
  Send,
  LayoutGrid,
  FileSpreadsheet,
  MoreVertical,
  ChevronUp,
  ChevronDown,
  FolderPlus,
  User,
  CalendarDays,
  StickyNote,
  CopyPlus,
  PlayCircle,
  RotateCcw,
  Import,
  ArrowUpDown,
  MoveUp,
  MoveDown,
  MessageCircle,
  CornerDownRight,
  FileEdit,
  Settings2,
  Sparkles,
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
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, addMonths, isWithinInterval, startOfDay, endOfDay, startOfMonth, endOfMonth, isValid } from "date-fns";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";
import ClientForm from "@/components/clients/ClientForm";
import * as XLSX from 'xlsx';
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { sendOtpEmail, sendDocumentNotificationEmail } from "@/app/lib/mail-actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Alert, AlertDescription } from "@/components/ui/alert";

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

function ContrattiContent() {
  const { jobs: allJobs, isLoading: isJobsLoading, addJob, updateJob, deleteJob } = useJobs();
  const { clients: allClients, isLoading: isClientsLoading, addClient, updateClient } = useClients();
  const { quotes, isLoading: isQuotesLoading } = useQuotes();
  const { users, isLoading: isUsersLoading } = useUsers();
  const { services: catalogServices, categories, checklistTemplates, mailSettings, companySettings } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();
  const searchParams = useSearchParams();

  const [isMounted, setIsMounted] = useState(false);
  
  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const traineeExcelInputRef = useRef<HTMLInputElement>(null);
  const wizardAttachmentInputRef = useRef<HTMLInputElement>(null);
  const detailAttachmentInputRef = useRef<HTMLInputElement>(null);
  const integrationFileInputRef = useRef<HTMLInputElement>(null);
  const resolutionFileInputRef = useRef<HTMLInputElement>(null);

  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [processingStatusFilter, setProcessingStatusFilter] = useState("all");
  const [dateFrom, setStartDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [activeListTab, setActiveListTab] = useState<"active" | "drafts" | "archived">("active");
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [viewingPaymentsId, setViewingPaymentsId] = useState<string | null>(null);
  const [viewingOperationalId, setViewingOperationalId] = useState<string | null>(null);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);

  // AI Proposals States
  const [isAiProposalOpen, setIsAiProposalOpen] = useState(false);
  const [proposedItems, setProposedItems] = useState<any[]>([]);
  const [selectedProposalIds, setSelectedProposalIds] = useState<string[]>([]);

  // States for Integrazioni
  const [isIntegrationModalOpen, setIsIntegrationModalOpen] = useState(false);
  const [newIntegrationMessage, setNewIntegrationMessage] = useState("");
  const [newIntegrationFiles, setNewIntegrationFiles] = useState<Array<{ name: string, size: string, file: File }>>([]);
  const [isUploadingIntegration, setIsUploadingIntegration] = useState(false);

  // States for Risoluzione Sospensioni
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [resolutionMessage, setResolutionMessage] = useState("");
  const [resolutionFiles, setResolutionFiles] = useState<Array<{ name: string, size: string, file: File }>>([]);
  const [isResolving, setIsResolving] = useState(false);
  const [targetResolveContractId, setTargetResolveContractId] = useState<string | null>(null);

  // Rettifiche States
  const [isRectifyModalOpen, setIsRectifyModalOpen] = useState(false);
  const [rectifyReason, setRectifyReason] = useState("");
  const [targetRectifyItem, setTargetRectifyItem] = useState<any>(null);
  const [isSendingRectify, setIsSendingRectify] = useState(false);

  // States for detail view
  const [detailTechnicalDeadline, setDetailTechnicalDeadline] = useState("");
  const [detailOfficeNotes, setDetailOfficeNotes] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [isSendingPublicLink, setIsSendingPublicLink] = useState(false);

  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [targetTemplateContractId, setTargetTemplateContractId] = useState<string | null>(null);
  const [targetTemplateItemIdx, setTargetTemplateItemIdx] = useState<number | 'global' | null>(null);

  const [newCheckLabels, setNewCheckLabels] = useState<Record<string, string>>({});

  const [isSuspensionModalOpen, setIsSuspensionModalOpen] = useState(false);
  const [suspensionData, setSuspensionReason] = useState("");
  const [targetContractId, setTargetContractId] = useState<string | null>(null);
  const [targetItemIdx, setTargetItemIdx] = useState<number | null>(null);

  const [wizardStep, setStep] = useState(1);
  const [clientType, setClientType] = useState<"existing" | "manual" | "quote">("existing");
  const [clientSearch, setClientSearch] = useState("");
  const [quoteSearch, setQuoteSearch] = useState("");
  const [selectedWizardCategory, setSelectedWizardCategory] = useState<string>("all");
  const [selectedWizardSubcategory, setSelectedWizardSubcategory] = useState<string>("all");
  const [serviceSearch, setServiceSearch] = useState("");
  
  const [isPostAcquisitionModalOpen, setIsPostAcquisitionModalOpen] = useState(false);
  const [lastAcquiredContractId, setLastAcquiredContractId] = useState<string | null>(null);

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

  const [isTraineeSelectionModalOpen, setIsTraineeSelectionModalOpen] = useState(false);
  const [targetSelectionItemIdx, setTargetSelectionItemIdx] = useState<number | null>(null);
  const [selectedTraineesForImport, setSelectedTraineesForImport] = useState<Array<{ source: string, trainee: TraineeInfo }>>([]);

  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({ name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false, trainingType: 'nuova' });
  const [editingTraineeId, setEditingTraineeId] = useState<{ itemIdx: number, traineeId: string } | null>(null);
  const [isScanningTrainees, setIsScanningTrainees] = useState(false);
  const [targetTraineeItemIdx, setTargetTraineeItemIdx] = useState<number | null>(null);

  const [newPaymentAmount, setNewPaymentAmount] = useState<string>("");
  const [newPaymentDate, setNewPaymentDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [newPaymentMethod, setNewPaymentMethod] = useState<string>("bonifico");
  const [newPaymentNote, setNewPaymentNote] = useState<string>("");

  const [signatureMethod, setSignatureMethod] = useState<'grafica' | 'otp' | 'email_otp'>('grafica');
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [randomOtp, setRandomOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [isSendingMail, setIsSendingMail] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted) {
      const clientName = searchParams.get('client');
      if (clientName) setClientFilter(clientName);
      const docId = searchParams.get('id');
      if (docId) setViewingContractId(docId);
    }
  }, [isMounted, searchParams]);

  const currentUserProfile = useMemo(() => {
    if (!authUser || !users.length) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const myIdentityAliases = useMemo(() => {
    if (!authUser || !users.length) return [];
    const email = authUser.email?.toLowerCase();
    return users
      .filter(u => u.email.toLowerCase() === email || u.id === authUser.uid)
      .map(u => u.id);
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    if (!currentUserProfile) return false;
    return currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio' || currentUserProfile.email === 'vinsystem@chemichal.net';
  }, [currentUserProfile]);

  const getPaymentBadge = (status?: string) => {
    switch (status) {
      case 'saldato': return <Badge className="bg-green-600 text-[8px] h-4 uppercase font-black">Saldato</Badge>;
      case 'parziale': return <Badge className="bg-blue-50 text-[8px] h-4 uppercase font-black">Parziale</Badge>;
      case 'pagamento_rateale': return <Badge className="bg-purple-600 text-[8px] h-4 uppercase font-black">Rateale</Badge>;
      case 'da_incassare': return <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50 text-[8px] h-4 uppercase font-black">Da Incassare</Badge>;
      case 'insoluto': return <Badge variant="destructive" className="text-[8px] h-4 uppercase font-black">Insoluto</Badge>;
      default: return <Badge variant="secondary" className="text-[8px] h-4 uppercase font-black">Non Saldato</Badge>;
    }
  };

  const accessibleClientsForWizard = useMemo(() => {
    if (!currentUserProfile || isClientsLoading) return [];
    if (isAdminOrOffice) return allClients.filter(c => !c.isArchived);
    const myIds = myIdentityAliases;
    const managedConsultantIds = currentUserProfile.managedConsultantIds || [];
    const teamEmails = users.filter(u => managedConsultantIds.includes(u.id)).map(u => u.email.toLowerCase());
    const teamAliases = users.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedConsultantIds.includes(u.id)).map(u => u.id);
    const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));
    return allClients.filter(c => !c.isArchived && (c.assignedUserIds || []).some(uid => fullTeamIds.includes(uid)));
  }, [allClients, currentUserProfile, isAdminOrOffice, myIdentityAliases, users, isClientsLoading]);

  const availableQuotesToImport = useMemo(() => {
    if (!currentUserProfile || isQuotesLoading) return [];
    let base = quotes.filter(q => q.status !== 'accepted');
    if (!isAdminOrOffice) {
      base = base.filter(q => q.createdBy === currentUserProfile.id);
    }
    return base;
  }, [quotes, currentUserProfile, isAdminOrOffice, isQuotesLoading]);

  const selectedViewContract = useMemo(() => allJobs.find(j => j.id === viewingContractId), [allJobs, viewingContractId]);
  const selectedViewClient = useMemo(() => allClients.find(c => c.id === selectedViewContract?.clientId), [allClients, selectedViewContract]);
  const selectedPaymentContract = useMemo(() => allJobs.find(j => j.id === viewingPaymentsId), [allJobs, viewingPaymentsId]);
  const selectedOperationalContract = useMemo(() => allJobs.find(j => j.id === viewingOperationalId), [allJobs, viewingOperationalId]);

  useEffect(() => {
    if (selectedViewContract) {
      setDetailTechnicalDeadline(selectedViewContract.technicalDeadline || "");
      setDetailOfficeNotes(selectedViewContract.officeNotes || "");
    }
  }, [selectedViewContract]);

  const paymentStats = useMemo(() => {
    if (!selectedPaymentContract) return { total: 0, paid: 0, residual: 0 };
    const total = calculateTotalLordoForContract(selectedPaymentContract);
    const initial = selectedPaymentContract.initialPayment || 0;
    const directPayments = (selectedPaymentContract.payments || []).reduce((acc, p) => acc + p.amount, 0);
    const installmentsPaid = (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((iAcc, i) => iAcc + i.amount, 0);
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
      const billableCount = (item.trainees && item.trainees.length > 0) ? item.trainees.filter(t => !t.isFree).length : (item.qty || 1);
      const itemBase = item.price * billableCount;
      const itemAdjustedTaxable = itemBase * adjFactor;
      const itemVat = itemAdjustedTaxable * ((item.taxRate ?? 22) / 100);
      totalTaxable += itemAdjustedTaxable;
      totalVat += itemVat;
    });
    return { taxable: totalTaxable, vat: totalVat, grandTotal: totalTaxable + totalVat };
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
      const teamEmails = users.filter(u => managedIds.includes(u.id)).map(u => u.email.toLowerCase());
      const teamAliases = users.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedIds.includes(u.id)).map(u => u.id);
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
    else baseJobs = baseJobs.filter(j => j.status !== 'active' && j.status !== 'draft');

    return baseJobs.filter(j => {
      const client = allClients.find(c => c.id === j.clientId);
      const matchesProtocol = !protocolFilter || j.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const matchesClient = !clientFilter || client?.name.toLowerCase().includes(clientFilter.toLowerCase());
      const matchesCreator = creatorFilter === "all" || j.createdBy === creatorFilter;
      const matchesPayment = paymentStatusFilter === "all" || j.paymentStatus === paymentStatusFilter;
      let matchesProcessing = true;
      if (processingStatusFilter !== 'all') {
        const totalChecks = (j.globalChecklist?.length || 0) + (j.items?.reduce((acc, it) => acc + (it.operationalChecklist?.length || 0), 0) || 0);
        const doneChecks = (j.globalChecklist?.filter(c => c.completed).length || 0) + (j.items?.reduce((acc, it) => acc + (it.operationalChecklist?.filter(c => c.completed).length || 0), 0) || 0);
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
          matchesDate = isWithinInterval(jDate, { start: dateFrom ? startOfDay(parseISO(dateFrom)) : startOfDay(new Date(0)), end: dateTo ? endOfDay(parseISO(dateTo)) : endOfDay(new Date(8640000000000000)) });
        } catch (e) { matchesDate = true; }
      }
      return matchesProtocol && matchesClient && matchesCreator && matchesPayment && matchesDate && matchesProcessing;
    }).sort((a, b) => b.id.localeCompare(a.id));
  }, [allJobs, allClients, isMounted, protocolFilter, clientFilter, creatorFilter, paymentStatusFilter, processingStatusFilter, dateFrom, dateTo, activeListTab, currentUserProfile, myIdentityAliases, users, isAdminOrOffice, isJobsLoading, isClientsLoading, isUsersLoading]);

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

  const checkScheduledDeadlines = (clientId: string) => {
    const now = new Date();
    const startRange = startOfMonth(now);
    const endRange = endOfMonth(addMonths(now, 2));

    const foundItems: any[] = [];
    allJobs.filter(j => j.clientId === clientId && j.status === 'scheduled').forEach(job => {
      job.items?.forEach((item, index) => {
        const isSampling = ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(item.serviceId);
        if (!isSampling && item.status === 'pending' && item.plannedDeadline) {
          try {
            const dDate = parseISO(item.plannedDeadline);
            if (isValid(dDate) && isWithinInterval(dDate, { start: startRange, end: endRange })) {
              foundItems.push({
                ...item,
                jobId: job.id,
                itemIndex: index,
                uniqueId: `${job.id}-${index}`
              });
            }
          } catch(e) {}
        }
      });
    });

    if (foundItems.length > 0) {
      setProposedItems(foundItems);
      setSelectedProposalIds(foundItems.map(i => i.uniqueId));
      setIsAiProposalOpen(true);
    }
  };

  const handleAddProposedItems = () => {
    const selected = proposedItems.filter(i => selectedProposalIds.includes(i.uniqueId));
    const currentItems = newContractData.items || [];
    
    const nextItems = [...currentItems];
    selected.forEach(p => {
      if (!nextItems.some(existing => existing.serviceId === p.serviceId && existing.name === p.name)) {
        const srv = catalogServices.find(s => s.id === p.serviceId);
        const checklist = srv?.defaultChecklistId ? checklistTemplates.find(t => t.id === srv.defaultChecklistId)?.items.map(label => ({ id: `CHK-TPL-${Math.random()}-${Date.now()}`, label, completed: false } as OperationalChecklistItem)) : [];
        
        nextItems.push({
          serviceId: p.serviceId,
          name: p.name,
          qty: 1,
          price: p.price,
          taxRate: p.taxRate || 22,
          status: 'pending',
          trainingType: 'nuova',
          operationalChecklist: checklist,
          trainees: p.trainees || []
        });
      }
    });
    
    setNewContractData({ ...newContractData, items: nextItems });
    setIsAiProposalOpen(false);
    toast({ title: "Servizi Aggiunti", description: `${selected.length} scadenze inserite nel contratto.` });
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
      finally { setIsScanningTrainees(false); }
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
  };

  const availableSelectionTrainees = useMemo(() => {
    const list: Array<{ id: string, source: string, trainee: TraineeInfo }> = [];
    const client = allClients.find(c => c.id === newContractData.clientId);
    if (client?.orgChart) {
      client.orgChart.forEach((m, idx) => {
        list.push({ id: `ORG-${idx}-${m.name}`, source: 'Organigramma Cliente', trainee: { name: m.name, jobRole: m.role, email: m.email || "", phone: m.phone || "", birthPlace: "", birthDate: "", isFree: false, trainingType: 'nuova' } });
      });
    }
    (newContractData.items || []).forEach((item, idx) => {
      if (idx === targetSelectionItemIdx) return;
      item.trainees?.forEach((t, tIdx) => {
        list.push({ id: `ROW-${idx}-${tIdx}-${t.name}`, source: `Riga ${idx + 1}: ${item.name}`, trainee: { ...t, id: undefined } });
      });
    });
    return list;
  }, [newContractData.clientId, newContractData.items, targetSelectionItemIdx, allClients]);

  const handleConfirmTraineeSelection = () => {
    if (targetSelectionItemIdx === null || selectedTraineesForImport.length === 0) return;
    const nextItems = [...(newContractData.items || [])];
    const currentTrainees = [...(nextItems[targetSelectionItemIdx].trainees || [])];
    const currentNames = new Set(currentTrainees.map(t => t.name.toLowerCase().trim()));
    const traineesToAdd = selectedTraineesForImport.filter(entry => !currentNames.has(entry.trainee.name.toLowerCase().trim())).map(entry => ({ ...entry.trainee, id: `T-IMPORT-${Date.now()}-${Math.random()}` }));
    if (traineesToAdd.length > 0) {
      nextItems[targetSelectionItemIdx].trainees = [...currentTrainees, ...traineesToAdd];
      nextItems[targetSelectionItemIdx].qty = nextItems[targetSelectionItemIdx].trainees.length;
      setNewContractData({ ...newContractData, items: nextItems });
      toast({ title: "Corsisti Importati" });
    }
    setIsTraineeSelectionModalOpen(false); setTargetSelectionItemIdx(null); setSelectedTraineesForImport([]);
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

  const toggleAssignment = (contractId: string, userId: string) => {
    const job = allJobs.find(j => j.id === contractId);
    if (!job) return;
    const current = job.globalAssignedToIds || [];
    const next = current.includes(userId) 
      ? current.filter(id => id !== userId) 
      : [...current, userId];
    updateJob(job.id, { globalAssignedToIds: next });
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

  const handleImportChecklistTemplate = (template: ChecklistTemplate) => {
    const targetId = viewingOperationalId || targetTemplateContractId;
    if (!targetId) return;
    const job = allJobs.find(j => j.id === targetId);
    if (!job) return;

    const newItems = template.items.map(label => ({ id: `CHK-TPL-${Math.random()}-${Date.now()}`, label, completed: false } as OperationalChecklistItem));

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

  const handleSaveContract = async (status: 'active' | 'draft') => {
    if (!currentUserProfile) return;
    let targetClientId = newContractData.clientId;
    if (clientType === 'manual' && !editingJobId) {
      const newId = `CLI-${Date.now()}`;
      const clientPayload: Client = { ...newClientData, id: newId, assignedUserIds: [currentUserProfile.id], createdAt: new Date().toISOString(), contractIds: [], documents: [], orgChart: [], isArchived: false, isLegalSameAsOperating: true, legalRepresentative: "" } as Client;
      await addClient(JSON.parse(JSON.stringify(clientPayload)));
      targetClientId = newId;
    }
    
    if (clientType === 'manual' && currentUserProfile.role === 'consulente') {
      const client = allClients.find(c => c.id === targetClientId);
      if (client && !(client.assignedUserIds || []).includes(currentUserProfile.id)) {
        const nextIds = [...(client.assignedUserIds || []), currentUserProfile.id];
        updateClient(client.id, { assignedUserIds: nextIds });
      }
    }

    let finalSignature: any = null;
    if (status === 'active') {
      if (signatureMethod === 'grafica' && hasSignature) finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL('image/png') };
      else if ((signatureMethod === 'otp' || signatureMethod === 'email_otp') && enteredOtp === randomOtp) finalSignature = { method: signatureMethod, otpDetails: { code: randomOtp, timestamp: new Date().toISOString() } };
    }
    const uniqueId = editingJobId || `PRT-${format(new Date(), 'yyyyMMdd-HHmmss')}`;
    
    const isTransitioningFromDraft = status === 'active' && (!editingJobId || newContractData.status === 'draft');

    const finalContract: Contract = { 
      ...newContractData, 
      id: uniqueId, 
      clientId: targetClientId!, 
      status, 
      startDate: isTransitioningFromDraft 
        ? format(new Date(), 'yyyy-MM-dd HH:mm') 
        : (newContractData.startDate || format(new Date(), 'yyyy-MM-dd')), 
      value: adjustedTotal, 
      createdBy: newContractData.createdBy || currentUserProfile.id, 
      paymentStatus: status === 'draft' ? 'non_saldato' : ((newContractData.initialPayment || 0) >= grandTotal - 0.01 ? 'saldato' : (wizardInstallments.length > 0 ? 'pagamento_rateale' : 'da_incassare')), 
      installments: wizardInstallments, 
      signature: finalSignature || newContractData.signature || null, 
      globalStatus: newContractData.globalStatus || 'pending', 
      globalChecklist: newContractData.globalChecklist || [], 
      globalAssignedToIds: newContractData.globalAssignedToIds || [] 
    } as Contract;
    
    const cleanData = JSON.parse(JSON.stringify(finalContract));
    if (editingJobId) updateJob(editingJobId, cleanData);
    else {
      addJob(cleanData);
      if (status === 'active') {
        const client = allClients.find(c => c.id === targetClientId) || newClientData;
        addNotification({ title: "Nuova Pratica Acquisita", message: `È stato acquisito un nuovo contratto (${uniqueId}) per il cliente ${client?.name}.`, type: 'system', metadata: { contractId: uniqueId, clientId: targetClientId, clientName: client?.name, authorId: currentUserProfile.id, authorName: currentUserProfile.name } });
        
        // Update original scheduled items status to in_progress
        if (selectedProposalIds.length > 0) {
          const updatesByJob: Record<string, number[]> = {};
          proposedItems.filter(p => selectedProposalIds.includes(p.uniqueId)).forEach(p => {
            if (!updatesByJob[p.jobId]) updatesByJob[p.jobId] = [];
            updatesByJob[p.jobId].push(p.itemIndex);
          });
          Object.entries(updatesByJob).forEach(([jobId, indices]) => {
            const originalJob = allJobs.find(j => j.id === jobId);
            if (originalJob && originalJob.items) {
              const nextItems = [...originalJob.items];
              indices.forEach(idx => {
                if (nextItems[idx]) nextItems[idx] = { ...nextItems[idx], status: 'in_progress' };
              });
              updateJob(jobId, { items: nextItems });
            }
          });
        }
        
        setLastAcquiredContractId(uniqueId);
        setIsPostAcquisitionModalOpen(true);
      }
    }
    setIsNewJobOpen(false); resetWizard(); toast({ title: status === 'active' ? "Contratto Salvato" : "Bozza Salvata" });
  };

  const handleImportQuote = (quote: Quote) => {
    setNewContractData({
      ...newContractData,
      clientId: quote.clientId || "",
      items: quote.items.map(item => {
        const srv = catalogServices.find(s => s.id === item.serviceId);
        const checklist = srv?.defaultChecklistId ? checklistTemplates.find(t => t.id === srv.defaultChecklistId)?.items.map(label => ({ id: `CHK-TPL-${Math.random()}-${Date.now()}`, label, completed: false } as OperationalChecklistItem)) : [];
        return { ...item, operationalChecklist: checklist, status: 'pending' };
      }),
      adjustmentType: quote.adjustmentType,
      adjustmentPercentage: quote.adjustmentPercentage,
      value: quote.value
    });
    setClientType('existing');
    if (quote.clientId) checkScheduledDeadlines(quote.clientId);
    toast({ title: "Preventivo Importato", description: `Caricate ${quote.items.length} prestazioni.` });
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

  const handleRemoveInstallment = (idx: number) => {
    if (!selectedPaymentContract) return;
    const nextInst = [...(selectedPaymentContract.installments || [])];
    nextInst.splice(idx, 1);
    updateJob(selectedPaymentContract.id, { installments: nextInst });
    toast({ title: "Rata rimosso dal piano" });
  };

  const handleToggleInstallmentPaid = (instIdx: number) => {
    if (!selectedPaymentContract) return;
    const nextInst = [...(selectedPaymentContract.installments || [])];
    const isDone = !nextInst[instIdx].paid;
    nextInst[instIdx] = { ...nextInst[instIdx], paid: isDone, paidDate: isDone ? format(new Date(), 'dd-MM-yyyy') : undefined };
    const totalPaid = (selectedPaymentContract.initialPayment || 0) + (selectedPaymentContract.payments || []).reduce((acc, p) => acc + p.amount, 0) + nextInst.filter(i => i.paid).reduce((acc, i) => i.amount + acc, 0);
    const newStatus = totalPaid >= calculateTotalLordoForContract(selectedPaymentContract) - 0.01 ? 'saldato' : 'parziale';
    updateJob(selectedPaymentContract.id, { installments: nextInst, paymentStatus: newStatus as PaymentStatus });
    toast({ title: isDone ? "Rata Saldata" : "Rata Ripristinata" });
  };

  const handleAddPaymentEntry = () => {
    if (!selectedPaymentContract || !newPaymentAmount) return;
    const amount = parseFloat(newPaymentAmount);
    if (isNaN(amount) || amount <= 0) return;
    const nextPayments = [...(selectedPaymentContract.payments || []), { id: `PAY-${Date.now()}`, date: newPaymentDate, amount, method: newPaymentMethod, note: newPaymentNote }];
    const totalPaid = (selectedPaymentContract.initialPayment || 0) + nextPayments.reduce((acc, p) => acc + p.amount, 0) + (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((acc, i) => i.amount, 0);
    const newStatus = totalPaid >= calculateTotalLordoForContract(selectedPaymentContract) - 0.01 ? 'saldato' : 'parziale';
    updateJob(selectedPaymentContract.id, { payments: nextPayments, paymentStatus: newStatus as PaymentStatus });
    setNewPaymentAmount(""); setNewPaymentNote(""); toast({ title: "Pagamento Registrato" });
  };

  const handleRemovePaymentEntry = (payId: string) => {
    if (!selectedPaymentContract) return;
    const nextPayments = (selectedPaymentContract.payments || []).filter(p => p.id !== payId);
    const totalPaid = (selectedPaymentContract.initialPayment || 0) + nextPayments.reduce((acc, p) => acc + p.amount, 0) + (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((iAcc, i) => i.amount + iAcc, 0);
    const currentGrandTotal = calculateTotalLordoForContract(selectedPaymentContract);
    const newStatus = totalPaid >= currentGrandTotal - 0.01 ? 'saldato' : totalPaid > 0 ? 'parziale' : 'da_incassare';
    updateJob(selectedPaymentContract.id, { payments: nextPayments, paymentStatus: newStatus as PaymentStatus });
    toast({ title: "Movimento rimosso" });
  };

  const handleUploadWizardAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setIsUploadingIntegration(true);
    try {
      const path = `attachments/new/${Date.now()}_${file.name}`;
      const url = await uploadFileToStorage(storage, file, path);
      
      setNewContractData(prev => ({
        ...prev,
        attachments: [...(prev.attachments || []), { 
          name: file.name, 
          size: (file.size / 1024).toFixed(1) + " KB", 
          url 
        }]
      }));
      toast({ title: "Allegato caricato" });
    } catch (err) {
      toast({ title: "Errore caricamento", variant: "destructive" });
    } finally {
      setIsUploadingIntegration(false);
      if (wizardAttachmentInputRef.current) wizardAttachmentInputRef.current.value = "";
    }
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
    if (!selectedViewContract || !newIntegrationMessage.trim() || !currentUserProfile) return;
    
    setIsUploadingIntegration(true);
    try {
      const uploadedAttachments = [];
      for (const item of newIntegrationFiles) {
        const path = `contracts/${selectedViewContract.id}/integrations/${Date.now()}_${item.name}`;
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

      const nextIntegrations = [...(selectedViewContract.integrations || []), newEntry];
      updateJob(selectedViewContract.id, { integrations: nextIntegrations });
      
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

  const handleManualSendPublicLink = async (contractId: string) => {
    const contract = allJobs.find(j => j.id === contractId);
    if (!contract || !mailSettings?.enabled) return;
    
    const client = allClients.find(c => c.id === contract.clientId);
    if (!client?.email) {
      toast({ title: "Attenzione", description: "Il cliente non ha un indirizzo email configurato.", variant: "destructive" });
      return;
    }

    setIsSendingPublicLink(true);
    try {
      await sendDocumentNotificationEmail(mailSettings, client.email, contract.id, 'contratto', client.name || "Cliente", window.location.origin);
      toast({ title: "Link Inviato", description: `Il link pubblico è stato inviato a ${client.email}` });
    } catch (e) {
      toast({ title: "Errore Invio", variant: "destructive" });
    } finally {
      setIsSendingPublicLink(false);
    }
  };

  const handleResolutionFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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
    if (!targetResolveContractId || !resolutionMessage.trim() || !currentUserProfile) return;
    
    setIsResolving(true);
    try {
      const job = allJobs.find(j => j.id === targetResolveContractId);
      if (!job) throw new Error("Pratica non trovata");

      const uploadedFiles = [];
      for (const item of resolutionFiles) {
        const path = `contracts/${job.id}/resolutions/${Date.now()}_${item.name}`;
        const url = await uploadFileToStorage(storage, item.file, path);
        uploadedFiles.push({ name: item.name, size: item.size, url });
      }

      const newResolution: ResolutionEntry = {
        id: `RES-${Date.now()}`,
        message: resolutionMessage.trim(),
        authorId: currentUserProfile.id,
        authorName: currentUserProfile.name,
        createdAt: format(new Date(), 'dd-MM-yyyy HH:mm'),
        files: uploadedFiles
      };

      const nextItems = (job.items || []).map(it => {
        if (it.status === 'suspended') return { ...it, status: 'in_progress' as const };
        return it;
      });

      const nextResolutions = [...(job.resolutions || []), newResolution];

      updateJob(job.id, { 
        items: nextItems, 
        resolutions: nextResolutions,
        globalStatus: job.globalStatus === 'pending' ? 'in_progress' : job.globalStatus
      });

      toast({ title: "Sospensione Risolta" });
      setIsResolveModalOpen(false);
      setResolutionMessage("");
      setResolutionFiles([]);
      setTargetResolveContractId(null);
    } catch (err) {
      toast({ title: "Errore", description: "Impossibile caricare i file di risoluzione.", variant: "destructive" });
    } finally {
      setIsResolving(false);
    }
  };

  const handleSendRectification = async () => {
    if (!rectifyReason.trim() || !targetRectifyItem || !currentUserProfile) return;
    
    setIsSendingRectify(true);
    try {
      const msgText = `RICHIESTA RETTIFICA SCADENZA:\nProtocollo: ${targetRectifyItem.jobId}\nCliente: ${targetRectifyItem.clientName}\nServizio: ${targetRectifyItem.serviceName}\nData Attuale: ${targetRectifyItem.deadline}\n\nMotivazione: ${rectifyReason.trim()}`;

      addNotification({
        title: "Richiesta Rettifica Scadenza",
        message: msgText,
        type: 'rectification',
        metadata: {
          contractId: targetRectifyItem.jobId,
          clientId: targetRectifyItem.clientId,
          clientName: targetRectifyItem.clientName,
          serviceName: targetRectifyItem.serviceName,
          deadline: targetRectifyItem.deadline,
          reason: rectifyReason.trim(),
          authorId: currentUserProfile.id,
          authorName: currentUserProfile.name
        }
      });

      setIsRectifyModalOpen(false);
      setRectifyReason("");
      setTargetRectifyItem(null);
      toast({ title: "Richiesta Inviata" });
    } catch (err) { toast({ title: "Errore Invio", variant: "destructive" }); }
    finally { setIsSendingRectify(false); }
  };

  const resetWizard = () => {
    setStep(1); setEditingJobId(null); setClientSearch(""); setQuoteSearch(""); setClientType("existing");
    setNewClientData({ name: "", vatNumber: "", email: "", city: "", address: "", province: "", assignedUserIds: [] });
    setNewContractData({ clientId: "", title: "", type: "consulenza", startDate: format(new Date(), 'yyyy-MM-dd'), firstInstallmentDate: format(new Date(), 'yyyy-MM-dd'), items: [], clauses: [], value: 0, initialPayment: 0, paymentMethod: "bonifico", installmentsCount: 1, globalAssignedToIds: [], attachments: [], officeNotes: "", adjustmentType: 'none', adjustmentPercentage: 0, technicalDeadline: format(addWorkingDays(new Date(), 15), 'yyyy-MM-dd') });
    setSignatureMethod('grafica'); setHasSignature(false); setOtpSent(false); setEnteredOtp("");
    setTraineeForm({ name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "", isFree: false, trainingType: 'nuova' });
    setEditingTraineeId(null); setSelectedWizardCategory("all"); setSelectedWizardSubcategory("all");
    setProposedItems([]); setSelectedProposalIds([]); setIsAiProposalOpen(false);
  };

  const handleNextStep = () => {
    if (wizardStep === 1) {
      if ((clientType === 'existing' || clientType === 'quote') && !newContractData.clientId) { toast({ title: "Attenzione", description: "Seleziona un cliente o un preventivo.", variant: "destructive" }); return; }
      if (clientType === 'manual' && (!newClientData.name || !newClientData.email || !newClientData.vatNumber)) { toast({ title: "Attenzione", description: "Compila i dati obbligatori.", variant: "destructive" }); return; }
    }
    if (wizardStep === 2 && (!newContractData.items || newContractData.items.length === 0)) { toast({ title: "Attenzione", description: "Seleziona almeno un servizio.", variant: "destructive" }); return; }
    setStep(prev => prev + 1);
  };

  const handlePrintContract = () => {
    const content = document.getElementById('contract-graphical-view');
    if (!content) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map(style => style.outerHTML).join('');
    printWindow.document.write(`<html><head><title>Stampa Contratto</title>${styles}<style>@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&family=PT+Sans:wght@400;700&display=swap');body { background: white !important; padding: 0 !important; margin: 0 !important; font-family: 'PT Sans', serif; }#contract-graphical-view { box-shadow: none !important; border: none !important; margin: 0 auto !important; width: 210mm !important; padding: 10mm !important; box-sizing: border-box !important; min-height: 297mm !important;}@page { size: A4; margin: 10mm; }@media print {.no-print { display: none !important; }body { -webkit-print-color-adjust: exact; background: white !important; }tr { page-break-inside: avoid !important; }thead { display: table-header-group; }tfoot { display: table-footer-group; }.page-break-before { page-break-before: always; }.card-no-break { page-break-inside: avoid !important; }#contract-graphical-view { box-shadow: none !important; border: none !important; margin: 0 !important; width: 100% !important;padding: 0 !important;}}</style></head><body>${content.outerHTML}<script>window.onload=()=>{setTimeout(()=>{window.print();window.close();},500);};</script></body></html>`);
    printWindow.document.close();
  };

  const handleSaveDetailNotes = () => {
    if (!selectedViewContract) return;
    setIsSavingNotes(true);
    updateJob(selectedViewContract.id, { technicalDeadline: detailTechnicalDeadline, officeNotes: detailOfficeNotes });
    setTimeout(() => { setIsSavingNotes(false); toast({ title: "Dati pratica salvati" }); }, 500);
  };

  const handleDuplicateItemInWizard = (idx: number) => {
    const next = [...(newContractData.items || [])];
    const itemToDuplicate = JSON.parse(JSON.stringify(next[idx]));
    next.splice(idx + 1, 0, itemToDuplicate);
    setNewContractData({ ...newContractData, items: next });
    toast({ title: "Riga Duplicata" });
  };

  const startDrawing = (e: any) => { 
    setIsDrawing(true); const canvas = canvasRef.current; if (!canvas) return; const ctx = canvas.getContext('2d'); if (!ctx) return;
    const rect = canvas.getBoundingClientRect(); const clientX = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX; const clientY = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#000'; ctx.beginPath(); ctx.moveTo(clientX - rect.left, clientY - rect.top);
  };
  const stopDrawing = () => { setIsDrawing(false); };
  const draw = (e: any) => {
    if (!isDrawing || !canvasRef.current) return; const ctx = canvasRef.current.getContext('2d'); if (!ctx) return;
    const rect = canvasRef.current.getBoundingClientRect(); const clientX = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX; const clientY = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
    ctx.lineTo(clientX - rect.left, clientY - rect.top); ctx.stroke(); ctx.beginPath(); ctx.moveTo(clientX - rect.left, clientY - rect.top); setHasSignature(true);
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
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Lavorazione</Label><Select value={processingStatusFilter} onValueChange={setProcessingStatusFilter}><SelectTrigger className="h-10 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase"><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti gli stati</SelectItem><SelectItem value="in_progress" className="text-blue-600 font-bold uppercase text-[10px]">In Corso</SelectItem><SelectItem value="completed" className="text-green-600 font-bold uppercase text-[10px]">Eseguito</SelectItem><SelectItem value="suspended" className="text-orange-600 font-bold uppercase text-[10px]">Sospeso</SelectItem><SelectItem value="not_assigned" className="text-slate-600 font-bold uppercase text-[10px]">Da Prendere in Carico</SelectItem></SelectContent></Select></div>
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Stato Incassi</Label><Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}><SelectTrigger className="h-10 bg-slate-50 border-none shadow-inner rounded-xl"><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem><SelectItem value="saldato">Saldato</SelectItem><SelectItem value="parziale">Parziale</SelectItem><SelectItem value="pagamento_rateale">Rateale</SelectItem><SelectItem value="da_incassare">Da Incassare</SelectItem><SelectItem value="insoluto">Insoluto</SelectItem></SelectContent></Select></div>
                {isAdminOrOffice ? (<div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Consulente Emittente</Label><Select value={creatorFilter} onValueChange={setCreatorFilter}><SelectTrigger className="h-10 bg-slate-50 border-none shadow-inner rounded-xl"><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti i consulenti</SelectItem>{users.filter(u => u.role !== 'ufficio').map(u => (<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}</SelectContent></Select></div>) : <div />}
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Data Stipula Dal</Label><Input type="date" value={dateFrom} onChange={e=>setStartDateFrom(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl" /></div>
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Al</Label><Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl" /></div>
                <div className="flex justify-end"><Button variant="ghost" size="sm" className="text-[10px] font-black uppercase gap-2 h-9" onClick={() => { setProtocolFilter(""); setClientFilter(""); setCreatorFilter("all"); setPaymentStatusFilter("all"); setProcessingStatusFilter("all"); setStartDateFrom(""); setDateTo(""); }}><X className="h-3 w-3" /> Reset Filtri</Button></div>
              </div>
            </Card>
            <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6">
              <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl"><TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><ClipboardList className="h-4 w-4" /> Contratti Attivi</TabsTrigger><TabsTrigger value="drafts" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><Save className="h-4 w-4" /> Bozze</TabsTrigger><TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><History className="h-4 w-4" /> Archivio</TabsTrigger></TabsList>
              <Card className="shadow-sm border-none bg-white overflow-hidden"><CardContent className="p-0"><Table><TableHeader><TableRow className="bg-slate-50/50 h-12"><TableHead className="font-bold uppercase text-[10px] pl-6">ID Contratto</TableHead><TableHead className="uppercase text-[10px]">Cliente</TableHead><TableHead className="uppercase text-[10px]">Consulente</TableHead><TableHead className="uppercase text-[10px] w-[180px]">Incassi</TableHead><TableHead className="uppercase text-[10px] w-[150px]">Avanzamento Globale</TableHead><TableHead className="text-right pr-6 uppercase text-[10px]">Azioni</TableHead></TableRow></TableHeader><TableBody>{paginatedJobs.map((job) => {
                const totalChecks = (job.globalChecklist?.length || 0) + (job.items?.flatMap(i => i.operationalChecklist || []).length || 0);
                const doneChecks = (job.globalChecklist?.filter(c => c.completed).length || 0) + (job.items?.flatMap(i => i.operationalChecklist || []).filter(c => c.completed).length || 0);
                const progress = totalChecks > 0 ? Math.round((doneChecks / totalChecks) * 100) : 0;
                const isSuspended = job.items?.some(i => i.status === 'suspended');
                const client = allClients.find(c => c.id === job.clientId);
                const consultantId = client?.assignedUserIds?.find(id => {
                  const u = users.find(x => x.id === id);
                  return u && (u.role === 'consulente' || u.role === 'capo area');
                });
                const consultant = users.find(u => u.id === consultantId);

                return (
                  <TableRow key={job.id} className={cn("hover:bg-slate-50/50 transition-colors h-16 group", isSuspended && "bg-orange-50/80 border-orange-200")}><TableCell className="pl-6"><div className="flex flex-col"><div className="flex items-center gap-2"><span className="font-black text-primary uppercase text-sm">{job.id}</span>{isSuspended && <AlertTriangle className="h-3.5 w-3.5 text-orange-600" />}</div>{(job.globalAssignedToIds || []).length > 0 && <Badge variant="outline" className="w-fit bg-blue-50 text-blue-700 text-[8px] font-black uppercase px-1.5 h-4 mt-1"><UserCheck className="h-2 w-2 mr-1" /> Presa in carico</Badge>}</div></TableCell><TableCell className="font-bold text-xs uppercase">{client?.name}</TableCell><TableCell>
                    <div className="flex flex-col gap-0.5">{consultant ? (<span className="text-[10px] font-black uppercase text-slate-600">{consultant.name}</span>) : <span className="text-[10px] font-black text-red-400 uppercase italic">Non assegnato</span>}</div>
                  </TableCell><TableCell><div className="flex flex-col"><span className="font-black text-xs text-slate-800">€{calculateTotalLordoForContract(job).toLocaleString('it-IT')}</span>{getPaymentBadge(job.paymentStatus)}</div></TableCell><TableCell><div className="space-y-2"><div className="flex justify-between items-center text-[9px] font-black uppercase text-slate-400"><span>Status</span><span className="text-primary font-bold">{progress}%</span></div><Progress value={progress} className="h-1.5 shadow-inner" /></div></TableCell><TableCell className="text-right pr-6"><div className="flex justify-end gap-1">
                    {isAdminOrOffice && (activeListTab === 'active' || activeListTab === 'drafts') && job.paymentStatus === 'saldato' && progress === 100 && (
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500" onClick={() => { updateJob(job.id, { status: 'archiviata' }); toast({ title: "Contratto Archiviato" }); }} title="Archivia"><Archive className="h-4 w-4" /></Button>
                    )}
                    {isSuspended && !isAdminOrOffice && (
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-orange-600 animate-pulse" onClick={() => { setTargetResolveContractId(job.id); setIsResolveModalOpen(true); }} title="Risolvi Sospensione">
                        <PlayCircle className="h-4 w-4" />
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(job.id)} title="Dettaglio"><Eye className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => setViewingPaymentsId(job.id)} title="Incassi"><Banknote className="h-4 w-4" /></Button>{isAdminOrOffice && (<Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => setViewingOperationalId(job.id)} title="Lavorazione"><ListTodo className="h-4 w-4" /></Button>)}
                    
                    {(activeListTab !== 'active' || isAdminOrOffice) && (
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600" onClick={() => { setEditingJobId(job.id); setNewContractData({...job}); setIsNewJobOpen(true); }} title="Modifica">
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}

                    {isAdminOrOffice && (<AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger><AlertDialogContent className="rounded-3xl border-none shadow-2xl"><AlertDialogHeader><AlertDialogTitle className="text-2xl font-black">Elimina Contratto</AlertDialogTitle><AlertDialogDescription>Sei sicuro di voler eliminare definitivamente il contratto <strong>{job.id}</strong>? Questa azione non può essere annullata.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2"><AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel><AlertDialogAction onClick={() => { deleteJob(job.id); toast({ title: "Contratto Eliminato" }); }} className="bg-red-600 hover:bg-red-700 rounded-xl font-black">Elimina</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>)}
                  </div></TableCell></TableRow>
                );
              })}</TableBody></Table><div className="p-6 border-t bg-slate-50/30 flex flex-col md:flex-row items-center justify-between gap-4"><div className="text-xs font-bold text-slate-500">Mostrati {paginatedJobs.length} di {filteredJobs.length} contratti</div><div className="flex items-center gap-2"><Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}><ChevronsLeft className="h-4 w-4" /></Button><Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4" /></Button><div className="flex items-center gap-1 mx-2"><span className="text-xs font-black text-primary">{currentPage}</span><span className="text-xs font-bold text-slate-400">/</span><span className="text-xs font-bold text-slate-400">{totalPages || 1}</span></div><Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages || totalPages === 0}><ChevronRight className="h-4 w-4" /></Button><Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || totalPages === 0}><ChevronsRight className="h-4 w-4" /></Button></div></div></CardContent></Card>
            </Tabs>
          </div>
        )}

        <Suspense fallback={null}>
          <Dialog open={isNewJobOpen} onOpenChange={(open) => { setIsNewJobOpen(open); if(!open) resetWizard(); }}>
            <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
              <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0"><div className="flex items-center justify-between"><div className="flex items-center gap-4"><div className="p-3 bg-primary text-white rounded-2xl shadow-lg">{editingJobId ? <Edit2 className="h-8 w-8" /> : <PlusCircle className="h-8 w-8" />}</div><div><DialogTitle className="text-2xl font-black">{editingJobId ? 'Modifica Pratica' : 'Emissione Nuova Pratica'}</DialogTitle><p className="text-xs text-primary font-bold uppercase">Step {wizardStep} di 6</p></div></div><div className="flex gap-1.5">{[1,2,3,4,5,6].map(s => ( <div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= wizardStep ? "bg-primary" : "bg-slate-200")} />))}</div></div></DialogHeader>
              <div className="flex-1 overflow-hidden bg-slate-50/30">
                {wizardStep === 1 && (
                  <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-10 pb-12"><RadioGroup value={clientType} onValueChange={(v:any)=>setClientType(v)} className="grid grid-cols-3 gap-6"><Card className={cn("p-8 cursor-pointer border-2 transition-all shadow-sm rounded-[2rem]", clientType === 'existing' ? "border-primary bg-primary/5" : "bg-white")} onClick={()=>setClientType('existing')}><div className="flex flex-col items-center text-center gap-4"><div className={cn("p-4 rounded-2xl", clientType === 'existing' ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><Building2 className="h-8 w-8" /></div><div><Label className="font-black uppercase text-sm cursor-pointer">Cliente Esistente</Label></div></div></Card><Card className={cn("p-8 cursor-pointer border-2 transition-all shadow-sm rounded-[2rem]", clientType === 'quote' ? "border-primary bg-primary/5" : "bg-white")} onClick={()=>setClientType('quote')}><div className="flex flex-col items-center text-center gap-4"><div className={cn("p-4 rounded-2xl", clientType === 'quote' ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><FileBadge className="h-8 w-8" /></div><div><Label className="font-black uppercase text-sm cursor-pointer">Da Preventivo</Label></div></div></Card><Card className={cn("p-8 cursor-pointer border-2 transition-all shadow-sm rounded-[2rem]", clientType === 'manual' ? "border-primary bg-primary/5" : "bg-white")} onClick={()=>setClientType('manual')}><div className="flex flex-col items-center text-center gap-4"><div className={cn("p-4 rounded-2xl", clientType === 'manual' ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><UserPlus className="h-8 w-8" /></div><div><Label className="font-black uppercase text-sm cursor-pointer">Nuovo Cliente</Label></div></div></Card></RadioGroup>{clientType === 'existing' && (<div className="space-y-6 animate-in fade-in"><div className="relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" /><Input placeholder="Cerca tra i tuoi clienti..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e => setClientSearch(e.target.value)} /></div>{clientSearch.trim().length >= 2 && (<div className="grid grid-cols-1 md:grid-cols-2 gap-4">{accessibleClientsForWizard.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).slice(0, 10).map(c => (
                    <Card key={c.id} className={cn("p-6 border-2 cursor-pointer transition-all rounded-3xl", newContractData.clientId === c.id ? "border-primary bg-primary/5" : "bg-white")} onClick={() => { setNewContractData({...newContractData, clientId: c.id}); checkScheduledDeadlines(c.id); }}><div><p className="font-black uppercase text-slate-800">{c.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{c.address}, {c.city}</p></div>{newContractData.clientId === c.id && <CheckCircle2 className="h-5 w-5 text-primary" />}</Card>
                  ))}</div>)}</div>)}{clientType === 'quote' && (<div className="space-y-6 animate-in fade-in"><div className="relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" /><Input placeholder="Cerca preventivo..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={quoteSearch} onChange={e => setQuoteSearch(e.target.value)} /></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{availableQuotesToImport.filter(q => q.clientName.toLowerCase().includes(quoteSearch.toLowerCase()) || q.id.toLowerCase().includes(quoteSearch.toLowerCase())).slice(0, 10).map(q => (
                    <Card key={q.id} className={cn("p-6 border-2 cursor-pointer transition-all rounded-3xl", newContractData.clientId === q.clientId ? "border-primary bg-primary/5" : "bg-white")} onClick={() => handleImportQuote(q)}><div><p className="font-black uppercase text-slate-800">{q.clientName}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{q.id} • €{q.value.toLocaleString('it-IT')}</p></div>{newContractData.clientId === q.clientId && <CheckCircle2 className="h-5 w-5 text-primary" />}</Card>
                  ))}</div></div>)}{clientType === 'manual' && (<div className="bg-white p-10 rounded-[2.5rem] shadow-xl space-y-8"><ClientForm formData={newClientData} setFormData={setNewClientData} hideAssignment /></div>)}</div></ScrollArea>
                )}
                {wizardStep === 2 && (
                  <div className="flex h-full overflow-hidden flex-col">
                    <div className="p-6 border-b bg-white space-y-4 shrink-0">
                      <div className="flex flex-wrap gap-2 items-center">
                        <Badge variant="outline" className="text-[10px] font-black uppercase text-slate-400 mr-2">Sottocategorie:</Badge>
                        <Button variant={selectedWizardSubcategory === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory('all')} className="h-8 text-[9px] font-black uppercase rounded-xl">Tutte</Button>
                        {selectedWizardCategory !== 'all' && categories.find(c => c.name === selectedWizardCategory)?.subcategories.map((sub, idx) => (
                          <Button key={idx} variant={selectedWizardSubcategory === sub ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory(sub)} className="h-8 text-[9px] font-black uppercase rounded-xl">{sub}</Button>
                        ))}
                      </div>
                      <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Cerca servizio..." className="pl-9 h-11 rounded-xl bg-slate-50 border-none shadow-inner" value={serviceSearch} onChange={e=>setServiceSearch(e.target.value)} /></div>
                    </div>
                    <div className="flex-1 flex overflow-hidden">
                      <div className="w-72 border-r bg-white p-6 space-y-4 shrink-0">
                        <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Categorie</Label>
                        <ScrollArea className="h-full"><div className="space-y-1 pr-4"><Button variant={selectedWizardCategory === 'all' ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl" onClick={() => { setSelectedWizardCategory('all'); setSelectedWizardSubcategory('all'); }}>Tutte le categorie</Button>{categories.map(cat => (<Button key={cat.id} variant={selectedWizardCategory === cat.name ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl" onClick={() => { setSelectedWizardCategory(cat.name); setSelectedWizardSubcategory('all'); }}>{cat.name}</Button>))}</div></ScrollArea>
                      </div>
                      <ScrollArea className="flex-1 p-8 bg-slate-50/30">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{catalogServices.filter(s => (selectedWizardCategory === 'all' || s.category === selectedWizardCategory) && (selectedWizardSubcategory === 'all' || s.subcategory === selectedWizardSubcategory) && s.name.toLowerCase().includes(serviceSearch.toLowerCase())).map(service => (<Card key={service.id} className={cn("p-5 cursor-pointer border-2 transition-all rounded-3xl", (newContractData.items || []).some(i=>i.serviceId===service.id) ? "border-primary bg-primary/5" : "border-transparent bg-white shadow-sm")} onClick={() => {
                          const items = newContractData.items || [];
                          if (items.some(i=>i.serviceId===service.id)) setNewContractData({...newContractData, items: items.filter(i=>i.serviceId!==service.id)});
                          else {
                            const checklist = service.defaultChecklistId ? checklistTemplates.find(t => t.id === service.defaultChecklistId)?.items.map(label => ({ id: `CHK-TPL-${Math.random()}-${Date.now()}`, label, completed: false } as OperationalChecklistItem)) : [];
                            setNewContractData({...newContractData, items: [...items, { serviceId: service.id, name: service.name, qty: 1, price: service.price, taxRate: service.taxRate ?? 22, status: 'pending', trainingType: 'nuova', operationalChecklist: checklist }]});
                          }
                        }}><div className="flex justify-between items-center"><div className="space-y-1"><p className="font-black uppercase text-xs text-slate-800 leading-tight">{service.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{service.category} • €{service.price.toLocaleString('it-IT')}</p></div>{(newContractData.items || []).some(i=>i.serviceId===service.id) ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <Plus className="h-4 w-4 text-slate-300" />}</div></Card>))}</div>
                      </ScrollArea>
                    </div>
                  </div>
                )}
                {wizardStep === 3 && (
                  <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-6 pb-12"><div className="flex items-center justify-between px-2 mb-4"><h3 className="text-xl font-black uppercase tracking-tight flex items-center gap-2"><Layers className="h-4 w-4 text-primary" /> Configurazione Righe Pratica</h3><Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 border-primary text-primary" onClick={() => setIsTraineeSelectionModalOpen(true)}><Import className="h-4 w-4" /> Copia Partecipanti</Button></div>{(newContractData.items || []).map((item, idx) => {
                    const isFormazione = item.name.toLowerCase().includes('corso');
                    return (
                      <Card key={idx} className="p-8 bg-white border-none shadow-lg rounded-[2rem] flex flex-col gap-8 relative overflow-hidden"><div className="absolute top-0 left-0 w-1.5 h-full bg-primary" /><div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8"><div className="flex-1 min-w-0"><p className="font-black uppercase text-base text-slate-800 mb-1">{item.name}</p><div className="flex items-center gap-2"><Badge variant="outline" className="text-[8px] font-black uppercase bg-primary/5 text-primary border-primary/10">IVA {item.taxRate || 22}%</Badge></div><RadioGroup value={item.trainingType || 'nuova'} onValueChange={(v:any)=>setNewContractData({...newContractData, items: (newContractData.items||[]).map((it,i)=>i===idx ? {...it, trainingType:v} : it)})} className="flex gap-4 mt-3"><div className="flex items-center space-x-2"><RadioGroupItem value="nuova" id={`new-${idx}`} /><Label htmlFor={`new-${idx}`} className="text-[10px] font-black uppercase cursor-pointer">Nuovo</Label></div><div className="flex items-center space-x-2"><RadioGroupItem value="rinnovo" id={`renew-${idx}`} /><Label htmlFor={`renew-${idx}`} className="text-[10px] font-black uppercase cursor-pointer">Rinnovo</Label></div></RadioGroup></div><div className="flex items-center gap-8 shrink-0"><div className="space-y-2 text-center"><Label className="text-[10px] font-black uppercase text-slate-400">Quantità</Label><input type="number" min={1} className="w-20 h-11 text-center font-black rounded-xl bg-slate-50 border-none shadow-inner" value={item.qty || 1} onChange={e=>{const next=[...(newContractData.items||[])]; next[idx].qty=parseInt(e.target.value)||1; setNewContractData({...newContractData, items:next});}} /></div><div className="space-y-2 text-right"><Label className="text-[10px] font-black uppercase text-slate-400">Prezzo Un. (€)</Label><Input type="number" step="0.01" className="w-32 h-11 text-right font-black text-primary rounded-xl bg-slate-50 border-none shadow-inner" value={item.price || 0} onChange={e=>{const next=[...(newContractData.items||[])]; next[idx].price=parseFloat(e.target.value)||0; setNewContractData({...newContractData, items:next});}} /></div><div className="flex gap-1"><Button variant="ghost" size="icon" className="h-11 w-11 text-primary hover:bg-primary/5 rounded-xl" onClick={()=>handleDuplicateItemInWizard(idx)}><Copy className="h-5 w-5" /></Button><Button variant="ghost" size="icon" className="h-11 w-11 text-destructive hover:bg-red-50 rounded-xl" onClick={()=>setNewContractData({...newContractData, items:newContractData.items?.filter((_,i)=>i!==idx)})}><Trash2 className="h-5 w-5" /></Button></div></div></div>{isFormazione && (<div className="pt-6 border-t border-dashed space-y-6"><div className="flex items-center justify-between"><h5 className="text-[10px] font-black uppercase text-primary flex items-center gap-2"><Users className="h-4 w-4" /> Gestione Partecipanti ({item.trainees?.length || 0})</h5><div className="flex gap-2"><Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-green-600 text-green-600" onClick={() => { setTargetTraineeItemIdx(idx); traineeExcelInputRef.current?.click(); }}><FileSpreadsheet className="h-3 w-3" /> Excel</Button><Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-primary text-primary" onClick={() => { setTargetTraineeItemIdx(idx); traineeFileInputRef.current?.click(); }} disabled={isScanningTrainees}>{isScanningTrainees ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />} AI Scan</Button><Button variant="outline" size="sm" className="h-8 rounded-bold text-[10px] uppercase gap-2 border-blue-600 text-blue-600" onClick={() => { setTargetSelectionItemIdx(idx); setIsTraineeSelectionModalOpen(true); }}><Import className="h-3 w-3" /> Copia</Button></div></div><div className="p-6 rounded-3xl border border-dashed bg-slate-50/50 space-y-4"><div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"><div className="space-y-1"><Label className="text-[9px] uppercase font-black">Nominativo</Label><Input className="h-9 text-xs" value={traineeForm.name || ""} onChange={e=>setTraineeForm({...traineeForm, name:e.target.value})} /></div><div className="space-y-1"><Label className="text-[9px] uppercase font-black">Luogo Nascita</Label><Input className="h-9 text-xs" value={traineeForm.birthPlace || ""} onChange={e=>setTraineeForm({...traineeForm, birthPlace:e.target.value})} /></div><div className="space-y-1"><Label className="text-[9px] uppercase font-black">Data Nascita</Label><Input type="date" className="h-9 text-xs" value={traineeForm.birthDate || ""} onChange={e=>setTraineeForm({...traineeForm, birthDate:e.target.value})} /></div><div className="space-y-1"><Label className="text-[9px] uppercase font-black">Mansione</Label><Input className="h-9 text-xs" value={traineeForm.jobRole || ""} onChange={e=>setTraineeForm({...traineeForm, jobRole:e.target.value})} /></div><div className="space-y-1"><Label className="text-[9px] uppercase font-black">Email</Label><Input type="email" className="h-9 text-xs" value={traineeForm.email || ""} onChange={e=>setTraineeForm({...traineeForm, email:e.target.value})} /></div><div className="space-y-1"><Label className="text-[9px] uppercase font-black">Telefono</Label><Input className="h-9 text-xs" value={traineeForm.phone || ""} onChange={e=>setTraineeForm({...traineeForm, phone:e.target.value})} /></div></div><Button size="sm" className="w-full font-black uppercase text-[10px] h-10 rounded-xl" onClick={() => handleAddOrUpdateTrainee(idx)}>{editingTraineeId?.itemIdx === idx ? "Salva Modifica" : "Aggiungi Partecipante"}</Button></div>{item.trainees && item.trainees.length > 0 && (<div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-2">{item.trainees.map((t, tIdx) => (<div key={tIdx} className="p-3 bg-white rounded-xl border flex items-center justify-between group/t hover:ring-2 ring-primary/5 transition-all"><div className="min-w-0 pr-2"><div className="flex items-center gap-2"><p className="text-xs font-black uppercase truncate">{t.name}</p>{t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}</div><p className="text-[8px] font-bold text-slate-400 uppercase">{t.jobRole || "—"} • {t.birthPlace || "—"} ({t.birthDate || "—"})</p></div><div className="flex gap-1 opacity-0 group-hover/t:opacity-100"><Button variant="ghost" size="icon" className="h-7 w-7 text-primary rounded-lg" onClick={()=>{setTraineeForm({...t}); setEditingTraineeId({itemIdx:idx, traineeId:t.id!});}}><Edit2 className="h-3 w-3" /></Button><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive rounded-lg" onClick={()=>{const n=[...(newContractData.items||[])]; n[idx].trainees=n[idx].trainees?.filter((_,ti)=>ti!==tIdx); n[idx].qty=n[idx].trainees?.length||0; setNewContractData({...newContractData, items: n});}}><Trash2 className="h-3.5 w-3.5" /></Button></div></div>))}</div>)}</div>)}</Card>
                    );})}</div></ScrollArea>
                )}
                {wizardStep === 4 && (
                  <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-10 pb-12"><h3 className="text-xl font-black uppercase tracking-tight px-2 flex items-center gap-2"><MessageSquare className="h-5 w-5 text-primary" /> Note e Allegati Lavorazione</h3><Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-6"><div className="space-y-3"><Label className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><StickyNote className="h-4 w-4" /> Comunicazioni per l'Ufficio</Label><Textarea placeholder="Istruzioni operative..." className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner p-6 text-base font-medium" value={newContractData.officeNotes || ""} onChange={e=>setNewContractData({...newContractData, officeNotes:e.target.value})} /></div><Separator /><div className="space-y-4"><div className="flex items-center justify-between"><Label className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><Paperclip className="h-4 w-4" /> Documentazione Allegata</Label><Button variant="outline" size="sm" className="rounded-xl font-bold gap-2 border-primary text-primary" onClick={() => wizardAttachmentInputRef.current?.click()} disabled={isUploadingIntegration}>{isUploadingIntegration ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />} Carica File</Button><input type="file" className="hidden" ref={wizardAttachmentInputRef} onChange={handleUploadWizardAttachment} /></div><div className="grid grid-cols-1 md:grid-cols-2 gap-3">{newContractData.attachments?.map((file, i) => (<div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border group"><div className="flex items-center gap-3"><div className="p-2 bg-white rounded-lg border text-primary"><FileText className="h-4 w-4" /></div><div className="flex flex-col"><span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span><span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span></div></div><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={()=>setNewContractData({...newContractData, attachments:newContractData.attachments?.filter((_,idx)=>idx!==i)})}><Trash2 className="h-4 w-4" /></Button></div>))}</div></div></Card></div></ScrollArea>
                )}
                {wizardStep === 5 && (
                  <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-10 pb-20"><div className="grid grid-cols-1 md:grid-cols-2 gap-10"><Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-8">
                    <div className="space-y-6">
                      <RadioGroup value={newContractData.adjustmentType || 'none'} onValueChange={(v:any)=>setNewContractData({...newContractData, adjustmentType:v})} className="grid grid-cols-3 gap-4">
                        <div className={cn("p-4 border-2 rounded-2xl cursor-pointer transition-all", newContractData.adjustmentType === 'none' ? "bg-primary text-white border-primary shadow-md" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'none', adjustmentPercentage:0})}><Label className="text-[9px] font-black uppercase cursor-pointer">Nessuna</Label></div>
                        <div className={cn("p-4 border-2 rounded-2xl cursor-pointer transition-all", newContractData.adjustmentType === 'discount' ? "bg-green-600 text-white border-green-600 shadow-md" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'discount'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Sconto</Label></div>
                        <div className={cn("p-4 border-2 rounded-2xl cursor-pointer transition-all", newContractData.adjustmentType === 'surcharge' ? "bg-orange-600 text-white border-orange-600 shadow-md" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'surcharge'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Maggior.</Label></div>
                      </RadioGroup>
                      {newContractData.adjustmentType !== 'none' && (<div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Percentuale Rettifica (%)</Label><Input type="number" value={newContractData.adjustmentPercentage || 0} onChange={e=>setNewContractData({...newContractData, adjustmentPercentage:parseFloat(e.target.value)||0})} className="h-12 rounded-2xl text-xl font-black text-center border-none bg-slate-50 shadow-inner" /></div>)}
                      <Separator /><div className="space-y-4"><div className="grid grid-cols-1 gap-4">
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary">Acconto Iniziale (€)</Label><Input type="number" step="0.01" value={newContractData.initialPayment || 0} onChange={e=>setNewContractData({...newContractData, initialPayment:parseFloat(e.target.value)||0})} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black text-primary" /></div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase text-slate-400">Metodo Pagamento</Label>
                          <Select value={newContractData.paymentMethod || "bonifico"} onValueChange={v=>setNewContractData({...newContractData, paymentMethod:v})}>
                            <SelectTrigger className="h-11 rounded-xl font-bold bg-slate-50 border-none shadow-inner"><SelectValue placeholder="Scegli..." /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="bonifico">Bonifico</SelectItem>
                              <SelectItem value="contanti">Contanti</SelectItem>
                              <SelectItem value="assegno">Assegno</SelectItem>
                              <SelectItem value="woocommerce">Woocommerce</SelectItem>
                              <SelectItem value="stripe">Stripe</SelectItem>
                              <SelectItem value="ts_pay">TS Pay</SelectItem>
                              <SelectItem value="pagamento_rateale">Pagamento Rateale</SelectItem>
                              <SelectItem value="incassato_consulente">Incassato Consulente</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        {newContractData.paymentMethod === 'pagamento_rateale' && (
                          <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2">
                            <div className="space-y-2">
                              <Label className="text-[10px] font-black uppercase text-slate-400">N. Rate</Label>
                              <Select value={newContractData.installmentsCount?.toString() || "2"} onValueChange={v=>setNewContractData({...newContractData, installmentsCount: parseInt(v)})}>
                                <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  {[2,3,4,5,6,7,8,9,10,11,12].map(n=>(<SelectItem key={n} value={n.toString()}>{n} Rate</SelectItem>))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Data Prima Rata</Label><Input type="date" className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={newContractData.firstInstallmentDate || ""} onChange={e=>setNewContractData({...newContractData, firstInstallmentDate: e.target.value})} /></div>
                          </div>
                        )}
                      </div></div>
                    </div>
                  </Card><div className="p-10 rounded-[2.5rem] bg-primary text-white shadow-2xl space-y-8 flex flex-col justify-center"><p className="text-[10px] font-black uppercase opacity-70 tracking-widest text-center">Riepilogo Finale Offerta</p><div className="space-y-8"><div className="flex justify-between items-end border-b border-white/20 pb-4"><div><p className="text-[9px] font-bold uppercase opacity-60">Tot. Imponibile Rett.</p><p className="text-2xl font-bold">€{financialSummary.taxable.toLocaleString('it-IT')}</p></div><div className="text-right"><p className="text-[9px] font-bold uppercase opacity-60">IVA Totale</p><p className="text-2xl font-bold">€{financialSummary.vat.toLocaleString('it-IT')}</p></div></div><div className="flex justify-between items-center py-4 border-b border-white/20"><p className="text-xs font-black uppercase">Totale Lordo</p><p className="text-5xl font-black tracking-tighter">€{financialSummary.grandTotal.toLocaleString('it-IT')}</p></div>{newContractData.paymentMethod === 'pagamento_rateale' && wizardInstallments.length > 0 && (<div className="space-y-3 pt-4"><p className="text-[10px] font-black uppercase opacity-50 tracking-widest">Piano Rateale Stimato</p><div className="grid grid-cols-2 gap-y-2 gap-x-6">{wizardInstallments.map((inst, i)=>(<div key={i} className="flex justify-between text-[11px] font-bold border-b border-white/10 pb-1"><span>{inst.date}</span><span>€{inst.amount.toLocaleString('it-IT')}</span></div>))}</div></div>)}</div></div></div></div></ScrollArea>
                )}
                {wizardStep === 6 && (
                  <ScrollArea className="h-full p-10 animate-in fade-in"><div className="max-w-2xl mx-auto space-y-10 text-center pb-12"><div className="inline-flex p-4 bg-primary/10 text-primary rounded-3xl mb-4"><PenTool className="h-12 w-12" /></div><h3 className="text-3xl font-black">Sottoscrizione Digitale</h3><Card className="p-8 rounded-[3rem] bg-white shadow-xl space-y-8 border-none"><Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}><TabsList className="bg-slate-100 p-1 rounded-xl w-full"><TabsTrigger value="grafica" className="flex-1 font-black text-[10px] uppercase">Grafica</TabsTrigger><TabsTrigger value="otp" className="flex-1 font-black text-[10px] uppercase">WhatsApp</TabsTrigger><TabsTrigger value="email_otp" className="flex-1 font-black text-[10px] uppercase">Email</TabsTrigger></TabsList></Tabs>{signatureMethod === 'grafica' ? (<div className="space-y-4 flex flex-col items-center"><div className="bg-slate-50 border-2 border-dashed rounded-3xl w-full h-[250px] overflow-hidden shadow-inner"><canvas ref={canvasRef} width={500} height={250} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onTouchStart={startDrawing} onTouchEnd={stopDrawing} onTouchMove={draw} className="w-full h-full cursor-crosshair touch-none" /></div><Button variant="ghost" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,250);setHasSignature(false);}} className="text-[10px] font-black uppercase text-destructive">Pulisci Firma</Button></div>) : (<div className="space-y-6">{!otpSent ? (<Button className="w-full h-14 bg-primary text-white font-black rounded-2xl shadow-lg" onClick={async () => {
                        const client = allClients.find(c => c.id === newContractData.clientId);
                        const targetEmail = clientType === 'existing' ? client?.email : newClientData.email;
                        const targetPhone = clientType === 'existing' ? client?.phone : newClientData.phone;
                        const code = Math.floor(100000 + Math.random() * 900000).toString();
                        setRandomOtp(code); setOtpSent(true);
                        const msg = `gentile cliente il codice per la validazione della lavorazione contratto é: ${code} . lo comunichi al proprio consulente per validare l'accettazione.`;
                        if (signatureMethod === 'otp') window.open(`https://wa.me/${targetPhone?.replace(/\s+/g,'')}?text=${encodeURIComponent(msg)}`, '_blank');
                        else { if (mailSettings?.enabled && targetEmail) { setIsSendingMail(true); try { await sendOtpEmail(mailSettings, targetEmail!, code, 'contratto'); toast({ title: "Email Inviata" }); } catch (error) { window.location.href = `mailto:${targetEmail}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`; } finally { setIsSendingMail(false); } } else if (targetEmail) window.location.href = `mailto:${targetEmail}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`; }
                      }} disabled={isSendingMail}>{isSendingMail && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Invia Codice Validazione</Button>) : (<div className="space-y-4"><Label className="text-[10px] font-black uppercase">Inserisci Codice</Label><Input placeholder="••••••" className="h-16 text-center text-3xl font-black rounded-2xl tracking-[0.5em] bg-slate-50 border-none shadow-inner" value={enteredOtp} onChange={e=>setEnteredOtp(e.target.value)} maxLength={6} /><Button variant="link" size="sm" className="text-[10px] font-bold" onClick={()=>setOtpSent(false)}>Invia di nuovo</Button></div>)}</div>)}</Card></div></ScrollArea>
                )}
              </div>
              <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0"><div className="flex gap-2"><Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => wizardStep > 1 ? setStep(wizardStep - 1) : setIsNewJobOpen(false)}>{wizardStep === 1 ? "Annulla" : "Indietro"}</Button>{wizardStep < 6 && <Button variant="outline" onClick={()=>handleSaveContract('draft')} className="font-bold h-12 px-8 rounded-2xl bg-white shadow-sm gap-2"><Save className="h-4 w-4" /> Bozza</Button>}</div><Button onClick={() => wizardStep < 6 ? handleNextStep() : handleSaveContract('active')} disabled={(wizardStep === 6 && (signatureMethod === 'grafica' ? !hasSignature : enteredOtp !== randomOtp)) || (wizardStep === 1 && (clientType === 'existing' || clientType === 'quote') && !newContractData.clientId)} className="font-black px-12 rounded-2xl h-14 bg-primary text-white shadow-lg shadow-primary/20 gap-2">{wizardStep < 6 ? "Prosegui" : (editingJobId ? "Salva Modifiche" : "Acquisisci Contratto")} <ChevronRight className="h-5 w-5" /></Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </Suspense>

        <Dialog open={isAiProposalOpen} onOpenChange={setIsAiProposalOpen}>
          <DialogContent className="sm:max-w-[700px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-primary/5">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg animate-pulse">
                  <Sparkles className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black uppercase tracking-tight">AI Assistant: Scadenze Rilevate</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-primary mt-1 tracking-widest">Pianificazione Periodo: {format(new Date(), 'MMMM')} — {format(addMonths(new Date(), 2), 'MMMM')}</p>
                </div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <Alert className="bg-blue-50 border-blue-100 rounded-2xl">
                <Info className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-xs font-medium text-blue-800">
                  L'AI ha rilevato <strong>{proposedItems.length} prestazioni in attesa</strong> nello scadenzario per questo cliente nei prossimi 3 mesi. Desideri includerle in questa pratica contrattuale?
                </AlertDescription>
              </Alert>
              <ScrollArea className="max-h-[40vh] pr-4">
                <div className="grid gap-3">
                  {proposedItems.map((item) => (
                    <div key={item.uniqueId} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all cursor-pointer group", selectedProposalIds.includes(item.uniqueId) ? "border-primary bg-primary/5" : "border-slate-100")} onClick={() => setSelectedProposalIds(prev => prev.includes(item.uniqueId) ? prev.filter(id => id !== item.uniqueId) : [...prev, item.uniqueId])}>
                      <Checkbox checked={selectedProposalIds.includes(item.uniqueId)} onCheckedChange={() => {}} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-black text-xs uppercase text-slate-800 truncate">{item.name}</p>
                          <span className="font-black text-xs text-primary">€{item.price.toLocaleString('it-IT')}</span>
                        </div>
                        <div className="flex items-center gap-3 mt-1.5">
                          <span className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1"><Calendar className="h-2.5 w-2.5" /> Scadenza: {format(parseISO(item.plannedDeadline), 'dd/MM/yyyy')}</span>
                          <span className="text-[9px] font-black text-blue-600 uppercase bg-blue-50 px-1.5 rounded-full border border-blue-100">In Attesa</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setIsAiProposalOpen(false)} className="font-bold">Salta</Button>
              <Button onClick={handleAddProposedItems} disabled={selectedProposalIds.length === 0} className="font-black px-10 h-12 rounded-xl bg-primary text-white shadow-lg gap-2">
                <Zap className="h-4 w-4" /> Aggiungi Selezionate ({selectedProposalIds.length})
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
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
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={() => viewingContractId && handleManualSendPublicLink(viewingContractId)} disabled={isSendingPublicLink}>
                    {isSendingPublicLink ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Invio Link Contratto
                  </Button>
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintContract}>
                    <Printer className="h-4 w-4" /> Stampa Contratto
                  </Button>
                  <Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px] flex items-center shadow-sm", selectedViewContract?.status === 'active' ? "bg-green-600" : "bg-slate-400")}>{selectedViewContract?.status}</Badge>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              {selectedViewContract ? (
                <Tabs defaultValue="info" className="flex-1 flex flex-col min-h-0">
                  <div className="px-8 border-b bg-white shrink-0"><TabsList className="bg-transparent border-none p-0 h-14"><TabsTrigger value="info" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Dettagli Tecnici</TabsTrigger><TabsTrigger value="preview" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Anteprima Documento</TabsTrigger></TabsList></div>
                  <TabsContent value="info" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0"><ScrollArea className="flex-1 p-10"><div className="max-w-4xl mx-auto space-y-10 pb-20"><div className="grid grid-cols-1 md:grid-cols-2 gap-8"><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><Building2 className="h-3 w-3" /> Anagrafica Cliente</h4><div><p className="font-black text-lg text-slate-800 uppercase leading-tight">{selectedViewClient?.name}</p><p className="text-[10px] font-bold text-slate-500 uppercase mt-1">{selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p></div></Card><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline Pratica</h4><div className="grid grid-cols-1 gap-4"><div className="grid grid-cols-2 gap-4"><div><p className="text-[9px] font-black text-slate-400 uppercase">Data di Stipula</p><p className="font-bold text-xs">{selectedViewContract.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p></div><div className="space-y-1"><p className="text-[9px] font-black text-primary uppercase">Scadenza Tecnica</p>{isAdminOrOffice ? (
                                  <div className="flex gap-2">
                                    <Input 
                                      type="date" 
                                      className="h-7 text-[10px] font-black border-primary/20 bg-primary/5 rounded px-1 w-full shadow-inner"
                                      value={detailTechnicalDeadline || ""}
                                      onChange={(e) => setDetailTechnicalDeadline(e.target.value)}
                                    />
                                    <Button size="icon" variant="ghost" className="h-7 w-7 text-primary shrink-0 rounded-lg" onClick={handleSaveDetailNotes}><Save className="h-3.5 w-3.5" /></Button>
                                  </div>
                                ) : (
                                  <p className="font-black text-xs text-primary">{detailTechnicalDeadline ? format(parseISO(detailTechnicalDeadline), 'dd-MM-yyyy') : 'N/D'}</p>
                                )}</div></div><div><p className="text-[9px] font-black text-slate-400 uppercase">Creato Da</p><p className="font-bold text-xs uppercase text-primary">{users.find(u=>u.id===selectedViewContract.createdBy)?.name}</p></div></div></Card></div><div className="grid grid-cols-1 gap-8"><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><div className="flex items-center justify-between border-b pb-2"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><MessageSquare className="h-3 w-3" /> Note e Comunicazioni Ufficio</h4><Button variant="outline" size="sm" className="h-7 rounded-lg font-black text-[9px] uppercase border-primary text-primary hover:bg-primary/5 gap-2" onClick={() => setIsIntegrationModalOpen(true)}><Plus className="h-3 w-3" /> Integra Pratica</Button></div><div className="space-y-4"><div className="p-4 bg-slate-50 rounded-2xl border border-dashed text-xs font-medium text-slate-600 italic whitespace-pre-wrap">{selectedViewContract?.officeNotes || "Nessuna nota originale acquisita."}</div>{selectedViewContract?.attachments && selectedViewContract.attachments.length > 0 && (<div className="space-y-2 pt-2"><p className="text-[9px] font-black uppercase text-primary tracking-widest flex items-center gap-2 px-1"><Paperclip className="h-3 w-3" /> Allegati Originali Pratica</p><div className="grid grid-cols-1 md:grid-cols-2 gap-2">{selectedViewContract.attachments.map((file: any, fIdx: number) => (<Button key={fIdx} variant="ghost" size="sm" className="h-9 px-3 text-[10px] font-bold bg-slate-50 border rounded-xl hover:bg-slate-100 justify-start" onClick={() => file.url && window.open(file.url, '_blank')}><FileText className="h-4 w-4 mr-2 text-primary" /> <span className="truncate">{file.name}</span></Button>))}</div></div>)}{selectedViewContract?.integrations && selectedViewContract.integrations.length > 0 && (<div className="space-y-3 pt-2"><p className="text-[9px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2"><RefreshCw className="h-3 w-3" /> Storico Integrazioni</p>{selectedViewContract.integrations.map((int: IntegrationEntry) => (
                                  <div key={int.id} className="p-4 bg-blue-50/30 rounded-2xl border border-blue-100/50 space-y-2 relative group/int"><div className="flex justify-between items-center"><div className="flex items-center gap-2"><span className="text-[10px] font-black text-blue-700 uppercase">{int.authorName}</span><span className="text-[8px] font-bold text-slate-400">{int.createdAt}</span></div></div><p className="text-xs font-medium text-slate-700 italic">"{int.message}"</p>{int.attachments && int.attachments.length > 0 && (<div className="flex flex-wrap gap-2 pt-1">{int.attachments.map((file, fIdx) => (<Button key={fIdx} variant="ghost" size="sm" className="h-7 px-2 text-[8px] font-bold bg-white border rounded-lg hover:bg-blue-50" onClick={() => window.open(file.url, '_blank')}><Paperclip className="h-3 w-3 mr-1" /> {file.name}</Button>))}</div>)}</div>))}</div>)}
                                  {selectedViewContract?.resolutions && selectedViewContract.resolutions.length > 0 && (
                                    <div className="space-y-3 pt-6 border-t border-dashed mt-6">
                                      <p className="text-[9px] font-black uppercase text-green-600 tracking-widest flex items-center gap-2">
                                        <ShieldCheck className="h-3 w-3" /> Storico Risoluzioni Sospensioni
                                      </p>
                                      {selectedViewContract.resolutions.map((res: ResolutionEntry) => (
                                        <div key={res.id} className="p-4 bg-green-50/30 rounded-2xl border border-green-100/50 space-y-2">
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
                                                <Button key={fIdx} variant="ghost" size="sm" className="h-7 px-2 text-[8px] font-bold bg-white border border-green-100 rounded-lg hover:bg-green-50" onClick={() => window.open(file.url, '_blank')}>
                                                  <Paperclip className="h-3 w-3 mr-1 text-green-600" /> {file.name}
                                                </Button>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                  </div></Card></div><div className="space-y-6"><h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 px-2"><Layers className="h-4 w-4 text-primary" /> Prestazioni e Partecipanti</h4>{selectedViewContract.items?.map((item: ContractLineItem, idx: number) => {
                                 const isFormazione = item.name.toLowerCase().includes('corso');
                                 return (
                                   <Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden"><div className="p-6 bg-slate-50/50 flex items-center justify-between border-b"><div><p className="font-black text-sm text-slate-800 uppercase leading-tight">{item.name}</p><p className="text-[9px] font-bold text-muted-foreground uppercase mt-1">Quantità: {item.qty} • Prezzo Un: €{item.price.toLocaleString('it-IT')} • IVA: {item.taxRate}%</p></div><Badge variant="outline" className="font-black text-[9px] uppercase bg-white">{item.status}</Badge></div>{isFormazione && item.trainees && item.trainees.length > 0 && (<div className="p-6 space-y-4 bg-white"><p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Anagrafica Partecipanti ({item.trainees.length})</p><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{item.trainees.map((t, tIdx) => (
                                    <div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-2 border border-slate-100"><div className="flex items-center justify-between"><span className="font-black text-xs text-slate-800 uppercase">{t.name}</span>{t.isFree && <Badge className="bg-green-600 text-[7px] h-3.5">OMAGGIO</Badge>}</div><div className="grid grid-cols-2 gap-y-2 gap-x-4 text-[9px] font-bold text-slate-500 uppercase"><div className="flex flex-col gap-0.5"><span className="text-[7px] opacity-40">Mansione</span><span>{t.jobRole || '—'}</span></div><div className="flex flex-col gap-0.5"><span className="text-[7px] opacity-40">Data Nascita</span><span>{t.birthDate || '—'}</span></div><div className="flex flex-col gap-0.5"><span className="text-[7px] opacity-40">Luogo Nascita</span><span>{t.birthPlace || '—'}</span></div><div className="flex flex-col gap-0.5"><span className="text-[7px] opacity-40">Contatti</span><span className="truncate">{t.email || t.phone || '—'}</span></div></div></div>))}</div></div>)}</Card>
                                 );
                              })}</div></div></ScrollArea></TabsContent>
                  <TabsContent value="preview" className="flex-1 overflow-hidden m-0 p-0 bg-slate-200/50 data-[state=active]:flex data-[state=active]:flex-col min-h-0"><ScrollArea className="flex-1 w-full"><div className="p-10 flex flex-col items-center pb-20"><div id="contract-graphical-view" className="w-full max-w-[210mm] bg-white shadow-2xl p-[10mm] min-h-[297mm] text-slate-800 flex flex-col font-serif relative box-border rounded-lg"><div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10"><div className="space-y-2">{currentLogo && <img src={currentLogo} alt="Logo" width="160" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings.name}</h2><div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">Sede Legale: {companySettings.legalAddress}, {companySettings.city} ({companySettings.province})<br />P.IVA {companySettings.vatNumber} - Numero Verde {companySettings.phone}<br />Email: {companySettings.email} - Web: {companySettings.website}</div></div><div className="text-right space-y-1"><h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Contratto Servizi</h1><p className="text-sm font-black text-primary uppercase leading-tight mt-4">Protocollo: {selectedViewContract.id}</p><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Stipula: {selectedViewContract.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p></div></div><div className="grid grid-cols-2 gap-12 mb-12"><div className="space-y-3"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Spett.le Committente</h3><div className="space-y-1"><p className="text-lg font-black text-slate-800 uppercase leading-tight">{selectedViewClient?.name}</p><p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {selectedViewClient?.vatNumber}</p><p className="text-[10px] font-medium text-slate-600">Sede Operativa: {selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p></div></div><div className="space-y-3 text-right"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Riferimento Tecnico</h3><p className="text-sm font-black text-slate-800 uppercase">{users.find(u => u.id === selectedViewContract.createdBy)?.name}</p><p className="text-[10px] font-medium text-slate-500 mt-1">{companySettings.name}</p></div></div><div className="space-y-6 mb-12"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Oggetto della Commissione</h3><div className="border rounded-xl overflow-hidden shadow-sm"><Table><TableHeader className="bg-slate-50"><TableRow><TableHead className="font-black text-[9px] uppercase text-slate-700 py-4">Descrizione Servizio / Area</TableHead><TableHead className="font-black text-[9px] uppercase text-center">Qtà</TableHead><TableHead className="font-black text-[9px] uppercase text-right">Unitario</TableHead><TableHead className="font-black text-[9px] uppercase text-center">IVA</TableHead><TableHead className="font-black text-[9px] uppercase text-right pr-6">Totale</TableHead></TableRow></TableHeader><TableBody>{selectedViewContract.items?.map((item, idx) => {
                                    const adjType = selectedViewContract.adjustmentType || 'none';
                                    const adjPerc = selectedViewContract.adjustmentPercentage || 0;
                                    const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                                    const billableCount = (item.trainees && item.trainees.length > 0) ? item.trainees.filter(t => !t.isFree).length : (item.qty || 1);
                                    const rigaTaxable = (item.price * billableCount) * adjFactor;
                                    return (
                                      <TableRow key={idx} className="border-b border-slate-100" style={{ pageBreakInside: 'avoid' }}><TableCell className="py-4"><p className="font-black text-[11px] uppercase text-slate-800 leading-tight">{item.name}</p></TableCell><TableCell className="text-center font-bold text-xs">{item.qty}</TableCell><TableCell className="text-right font-medium text-xs">€{item.price.toLocaleString('it-IT')}</TableCell><TableCell className="text-center font-bold text-xs">{item.taxRate}%</TableCell><TableCell className="text-right font-black text-primary text-xs pr-6">€{rigaTaxable.toLocaleString('it-IT')}</TableCell></TableRow>
                                    );
                                  })}</TableBody></Table></div></div><div className="grid grid-cols-2 gap-8 mb-16" style={{ pageBreakInside: 'avoid' }}><div className="space-y-4"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Modalità di Pagamento</h3><div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 shadow-inner space-y-4"><div className="space-y-1"><p className="text-[10px] font-black uppercase text-slate-700">{selectedViewContract.paymentMethod?.replace('_', ' ')}</p>{selectedViewContract.paymentMethod === 'bonifico' && <p className="text-[9px] font-mono font-bold text-primary break-all">{companySettings.iban}</p>}</div><div className="space-y-2">{selectedViewContract.initialPayment && selectedViewContract.initialPayment > 0 && (<div className="flex justify-between items-center text-[9px] font-bold text-slate-500 uppercase"><span>Acconto Iniziale</span><span className="text-slate-700">€{selectedViewContract.initialPayment.toLocaleString('it-IT')}</span></div>)}{selectedViewContract.installments?.map((inst, i) => (<div key={i} className="flex justify-between items-center text-[9px] font-medium text-slate-400 uppercase"><span>Rata {i+1} ({inst.date})</span><span>€{inst.amount.toLocaleString('it-IT')}</span></div>))}</div></div></div><div className="space-y-2 bg-slate-50 p-8 rounded-2xl border border-slate-200 shadow-inner h-fit self-end"><div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest"><span>Totale Imponibile</span><span>€{selectedViewContract.value?.toLocaleString('it-IT')}</span></div><div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest"><span>IVA Totale</span><span>{(() => {
                                  const adjType = selectedViewContract?.adjustmentType || 'none';
                                  const adjPerc = selectedViewContract?.adjustmentPercentage || 0;
                                  const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                                  const vats = (selectedViewContract?.items || []).reduce((acc, it) => {
                                    const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : (it.qty || 1);
                                    const rigaTaxable = (it.price * billableCount) * adjFactor;
                                    return acc + (rigaTaxable * (it.taxRate ?? 22) / 100);
                                  }, 0);
                                  return `€${vats.toLocaleString('it-IT')}`;
                                })()}</span></div><div className="h-px bg-slate-200 my-2"></div><div className="flex justify-between text-lg font-black text-primary"><span>TOTALE CONTRATTO</span><span>{(() => {
                                  const taxable = selectedViewContract.value || 0;
                                  const adjType = selectedViewContract?.adjustmentType || 'none';
                                  const adjPerc = selectedViewContract?.adjustmentPercentage || 0;
                                  const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                                  const vats = (selectedViewContract?.items || []).reduce((acc, it) => {
                                    const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : (it.qty || 1);
                                    const rigaTaxable = (it.price * billableCount) * adjFactor;
                                    return acc + (rigaTaxable * (it.taxRate ?? 22) / 100);
                                  }, 0);
                                  return `€${(taxable + vats).toLocaleString('it-IT')}`;
                                })()}</span></div></div></div><div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200" style={{ pageBreakInside: 'avoid' }}><div className="flex-1 text-center"><p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest text-center">Il Committente (Sottoscrizione Digitale)</p>{selectedViewContract.signature?.data && <img src={selectedViewContract.signature.data} alt="Firma" className="h-16 mx-auto object-contain" />}{selectedViewContract.signature?.method === 'otp' && <p className="text-[9px] font-black text-green-600 italic">Validato via OTP WhatsApp il {selectedViewContract.signature.otpDetails?.timestamp && format(parseISO(selectedViewContract.signature.otpDetails.timestamp), 'dd-MM-yyyy HH:mm')}</p>}{selectedViewContract.signature?.method === 'email_otp' && <p className="text-[9px] font-black text-green-600 italic">Validato via OTP Email il {selectedViewContract.signature.otpDetails?.timestamp && format(parseISO(selectedViewContract.signature.otpDetails.timestamp), 'dd-MM-yyyy HH:mm')}</p>}</div><div className="flex-1 text-right"><p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">Per Accettazione {companySettings.name}</p><p className="text-sm font-black text-slate-800 uppercase">{users.find(u => u.id === selectedViewContract.createdBy)?.name}</p></div></div>{selectedViewContract.items?.some(i => i.trainees && i.trainees.length > 0) && (<div className="mt-20 pt-20 border-t-2 border-slate-100 page-break-before"><h2 className="text-xl font-black uppercase text-slate-900 tracking-tight mb-8">Allegato A: Elenco Partecipanti Corsi di Formazione</h2>{selectedViewContract.items.filter(i => i.trainees && i.trainees.length > 0).map((item, sIdx) => (<div key={sIdx} className="mb-10 space-y-4" style={{ pageBreakInside: 'avoid' }}><div className="p-3 bg-slate-50 border-l-4 border-primary"><p className="text-[9px] font-black uppercase text-primary">Servizio Formativo</p><p className="text-sm font-black text-slate-800 uppercase">{item.name}</p></div><Table className="border rounded-xl"><TableHeader className="bg-slate-100"><TableRow><TableHead className="font-black text-[8px] uppercase">Nominativo</TableHead><TableHead className="font-black text-[8px] uppercase">Dati Anagrafici (Luogo/Data Nascita)</TableHead><TableHead className="font-black text-[8px] uppercase">Mansione Aziendale</TableHead><TableHead className="font-black text-[8px] uppercase">Contatti</TableHead></TableRow></TableHeader><TableBody>{item.trainees?.map((t, tIdx) => (<TableRow key={tIdx} className="border-b border-slate-100"><TableCell className="font-black text-[10px] uppercase py-3">{t.name} {t.isFree && <span className="text-[7px] text-green-600">(OMAGGIO)</span>}</TableCell><TableCell className="text-[9px] font-medium text-slate-600 uppercase">{t.birthPlace || '—'} • {t.birthDate || '—'}</TableCell><TableCell className="text-[9px] font-bold text-slate-700 uppercase">{t.jobRole || '—'}</TableCell><TableCell className="text-[9px] font-medium text-slate-500 lowercase">{t.email || t.phone || '—'}</TableCell></TableRow>))}</TableBody></Table></div>))}</div>)}</div></div></ScrollArea></TabsContent>
                </Tabs>
              ) : (
                <div className="flex-1 flex items-center justify-center bg-white"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0 flex justify-end shrink-0"><Button variant="outline" className="font-black rounded-2xl px-10 h-12 uppercase text-[10px] tracking-widest shadow-sm bg-white" onClick={() => setViewingContractId(null)}>Chiudi Dettaglio</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isPostAcquisitionModalOpen} onOpenChange={setIsPostAcquisitionModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-10 border-b bg-green-50/50">
              <div className="flex flex-col items-center text-center gap-4">
                <div className="p-4 bg-green-600 text-white rounded-3xl shadow-lg animate-bounce">
                  <CheckCircle2 className="h-10 w-10" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black uppercase tracking-tight">Contratto Acquisito!</DialogTitle>
                  <DialogDescription className="font-bold text-[11px] uppercase text-green-700 mt-2">La pratica è stata registrata correttamente nel sistema</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="p-10 space-y-6 text-center">
              <p className="text-sm font-medium text-slate-600 leading-relaxed">Desideri inviare il <strong>Link Pubblico</strong> del contratto al cliente per la consultazione digitale immediata?</p>
              <div className="flex flex-col gap-3">
                <Button 
                  className="h-14 rounded-2xl font-black uppercase text-xs gap-3 bg-primary shadow-lg shadow-primary/20"
                  onClick={async () => {
                    if (lastAcquiredContractId) {
                      await handleManualSendPublicLink(lastAcquiredContractId);
                    }
                    setIsPostAcquisitionModalOpen(false);
                  }}
                  disabled={isSendingPublicLink}
                >
                  {isSendingPublicLink ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />} Invia Link al Cliente
                </Button>
                <Button 
                  variant="ghost" 
                  className="h-12 rounded-xl font-bold uppercase text-[10px] text-slate-400"
                  onClick={() => setIsPostAcquisitionModalOpen(false)}
                >
                  Invia in un secondo momento
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={!!viewingPaymentsId} onOpenChange={(open) => !open && setViewingPaymentsId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-green-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg"><Banknote className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Gestione Finanziaria {selectedPaymentContract?.id}</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-green-600 mt-1">Monitoraggio incassi e piano rateale</p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-50/30">
              <div className="p-10 space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card className="p-6 bg-white border-none shadow-sm rounded-3xl"><p className="text-[10px] font-black uppercase text-slate-400 mb-1">Totale Contratto (Lordo)</p><p className="text-2xl font-black text-slate-800">€{paymentStats.total.toLocaleString('it-IT')}</p></Card>
                  <Card className="p-6 bg-green-50 border-none shadow-sm rounded-3xl"><p className="text-[10px] font-black uppercase text-green-600 mb-1">Totale Incassato</p><p className="text-2xl font-black text-green-700">€{paymentStats.paid.toLocaleString('it-IT')}</p></Card>
                  <Card className="p-6 bg-primary/5 border-none shadow-sm rounded-3xl"><p className="text-[10px] font-black uppercase text-primary mb-1">Residuo da Incassare</p><p className="text-2xl font-black text-primary">€{paymentStats.residual.toLocaleString('it-IT')}</p></Card>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                  <div className="space-y-6">
                    <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 border-b pb-3"><Wallet className="h-5 w-5 text-green-600" /> Storico Incassi e Registrazione</h4>
                    {isAdminOrOffice && (
                      <Card className="p-6 rounded-[2rem] bg-white border-none shadow-md space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2"><Label className="text-[10px] font-black uppercase ml-1">Importo (€)</Label><Input type="number" step="0.01" value={newPaymentAmount || ""} onChange={e=>setNewPaymentAmount(e.target.value)} className="h-11 rounded-xl bg-slate-50 font-black text-green-600 border-none shadow-inner" /></div>
                          <div className="space-y-2"><Label className="text-[10px] font-black uppercase ml-1">Data</Label><Input type="date" value={newPaymentDate || ""} onChange={e=>setNewPaymentDate(e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase ml-1">Metodo</Label>
                          <Select value={newPaymentMethod} onValueChange={setNewPaymentMethod}>
                            <SelectTrigger className="h-11 rounded-xl font-bold uppercase text-xs border-none shadow-inner bg-slate-50"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="contanti">Contanti</SelectItem>
                              <SelectItem value="assegno">Assegno</SelectItem>
                              <SelectItem value="bonifico">Bonifico</SelectItem>
                              <SelectItem value="woocommerce">Woocommerce</SelectItem>
                              <SelectItem value="stripe">Stripe</SelectItem>
                              <SelectItem value="ts_pay">TS Pay</SelectItem>
                              <SelectItem value="pagamento_rateale">Pagamento Rateale</SelectItem>
                              <SelectItem value="incassato_consulente">Incassato Consulente</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase ml-1">Note Incasso</Label><Input value={newPaymentNote || ""} onChange={e=>setNewPaymentNote(e.target.value)} placeholder="es. Saldo fattura..." className="h-11 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                        <Button onClick={handleAddPaymentEntry} disabled={!newPaymentAmount} className="w-full h-12 bg-green-600 hover:bg-green-700 text-white font-black rounded-xl gap-2 shadow-lg"><Plus className="h-5 w-5" /> Registra Pagamento</Button>
                      </Card>
                    )}
                    <div className="space-y-3">
                      <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Storico Movimenti</h5>
                      <div className="space-y-2">
                        {selectedViewContract?.initialPayment && selectedViewContract.initialPayment > 0 && (
                          <div className="flex items-center justify-between p-4 bg-green-50/50 rounded-2xl border border-green-100 shadow-sm">
                            <div><p className="text-xs font-black text-green-700 uppercase">€{selectedViewContract.initialPayment.toLocaleString('it-IT')} - Acconto alla stipula</p><p className="text-[9px] font-bold text-slate-400">{selectedViewContract.startDate}</p></div><CheckCircle className="h-4 w-4 text-green-600" />
                          </div>
                        )}
                        {selectedPaymentContract?.payments?.map(p => (
                          <div key={p.id} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm group">
                            <div><p className="text-xs font-black text-slate-700 uppercase">€{p.amount.toLocaleString('it-IT')} - {p.method}</p><p className="text-[9px] font-bold text-slate-400">{p.date} {p.note && `• ${p.note}`}</p></div>
                            {isAdminOrOffice && (<Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity rounded-lg" onClick={() => handleRemovePaymentEntry(p.id)}><Trash2 className="h-4 w-4" /></Button>)}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-6">
                    <div className="flex items-center justify-between border-b pb-3"><h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2"><CalendarDays className="h-5 w-5 text-green-600" /> Piano di Ammortamento</h4>{isAdminOrOffice && (<Button variant="ghost" size="sm" className="h-8 text-[10px] font-black uppercase text-green-600 hover:bg-green-50" onClick={handleAddInstallment}> <Plus className="h-3.5 w-3.5 mr-1.5" /> Aggiungi Rata</Button>)}</div>
                    <div className="space-y-4">
                      {selectedPaymentContract?.installments?.map((inst, idx) => (
                        <Card key={idx} className={cn("p-5 rounded-[1.5rem] border-2 transition-all group", inst.paid ? "bg-green-50/50 border-green-200" : "bg-white border-transparent shadow-sm")}>
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                              <Checkbox checked={inst.paid} onCheckedChange={() => isAdminOrOffice && handleToggleInstallmentPaid(idx)} disabled={!isAdminOrOffice} />
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1"><Label className="text-[8px] font-black uppercase text-slate-400">Scadenza</Label><Input value={inst.date || ""} onChange={e => handleUpdateInstallment(idx, { date: e.target.value })} disabled={!isAdminOrOffice} className="h-8 w-28 text-[10px] font-bold p-2 bg-slate-50 border-none shadow-inner" /></div>
                                <div className="space-y-1">
                                  <Label className="text-[8px] font-black uppercase text-slate-400">Importo (€)</Label>
                                  <Input 
                                    type="number" 
                                    step="0.01" 
                                    value={inst.amount || 0} 
                                    onChange={e => handleUpdateInstallment(idx, { amount: parseFloat(e.target.value)||0 })} 
                                    disabled={!isAdminOrOffice} 
                                    className="h-8 w-24 text-[10px] font-black p-2 bg-slate-50 border-none text-green-600 shadow-inner" 
                                  />
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              {inst.paid && (<div className="text-right"><p className="text-[8px] font-black text-green-600 uppercase">Incassata il</p><p className="text-[10px] font-bold text-slate-600">{inst.paidDate}</p></div>)}
                              {isAdminOrOffice && (<Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity rounded-lg" onClick={() => handleRemoveInstallment(idx)}><Trash2 className="h-4 w-4" /></Button>)}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0"><Button variant="outline" onClick={() => setViewingPaymentsId(null)} className="font-bold rounded-2xl h-12 px-10">Chiudi Gestione</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={!!viewingOperationalId} onOpenChange={(open) => !open && setViewingOperationalId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><ListTodo className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black">Gestione Operativa {selectedOperationalContract?.id}</DialogTitle><p className="text-[10px] font-black uppercase text-primary mt-1">Checklist tecniche e avanzamento lavori</p></div>
              </div>
            </DialogHeader>
            <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/30">
              {selectedOperationalContract ? (
                <ScrollArea className="flex-1 p-10">
                  <div className="max-w-4xl mx-auto space-y-12 pb-12">
                    <Card className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden">
                      <CardHeader className="bg-slate-50/80 border-b py-4">
                        <div className="flex items-center gap-3">
                          <Users className="h-5 w-5 text-blue-600" />
                          <div>
                            <CardTitle className="text-sm font-black uppercase tracking-tight">Assegnazione Team Operativo</CardTitle>
                            <CardDescription className="text-[10px] font-bold uppercase">Membri incaricati della pratica</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="p-6">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          {users.filter(u => u.role === 'ufficio' || u.role === 'superadmin').map(u => (
                            <div 
                              key={u.id} 
                              className={cn("flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer", (selectedOperationalContract.globalAssignedToIds || []).includes(u.id) ? "border-blue-600 bg-blue-50" : "border-slate-100")} 
                              onClick={() => toggleAssignment(selectedOperationalContract.id, u.id)}
                            >
                              <Checkbox checked={(selectedOperationalContract.globalAssignedToIds || []).includes(u.id)} onCheckedChange={() => toggleAssignment(selectedOperationalContract.id, u.id)} />
                              <span className="text-xs font-black text-slate-700 uppercase truncate">{u.name}</span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    <div className="space-y-6">
                      <div className="flex items-center justify-between border-b pb-3">
                        <h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><ShieldCheck className="h-4 w-4" /> Checklist Globale Pratica</h4>
                        <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-primary" onClick={() => { setTargetTemplateContractId(selectedOperationalContract.id); setTargetTemplateItemIdx('global'); setIsTemplateModalOpen(true); }}><FolderPlus className="h-3 w-3 mr-1" /> Importa Template</Button>
                      </div>
                      <div className="space-y-4">
                        <div className="flex gap-2 max-w-2xl">
                          <Input placeholder="Nuovo compito..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedOperationalContract.id}-global`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedOperationalContract.id}-global`]: e.target.value })} />
                          <Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(selectedOperationalContract.id, 'global')}><Plus className="h-4 w-4" /></Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {(selectedOperationalContract.globalChecklist || []).map((item, cIdx) => (
                            <div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all shadow-sm group", item.completed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100")}>
                              <Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(selectedOperationalContract.id, 'global', item.id)} />
                              <div className="flex-1">
                                <p className={cn("text-xs font-bold uppercase", item.completed && "line-through text-slate-400")}>{item.label}</p>
                                {item.completed && item.completedAt && (
                                  <p className="text-[8px] font-black text-green-600 uppercase mt-0.5">{item.completedBy} • {item.completedAt}</p>
                                )}
                              </div>
                              <div className="flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button variant="ghost" size="icon" className="h-5 w-5 text-slate-300 hover:text-primary" onClick={() => {const list = [...(selectedOperationalContract.globalChecklist || [])]; if (cIdx > 0) { [list[cIdx], list[cIdx-1]] = [list[cIdx-1], list[cIdx]]; updateJob(selectedOperationalContract.id, { globalChecklist: list }); }}} disabled={cIdx===0}><ChevronUp className="h-3 w-3" /></Button>
                                <Button variant="ghost" size="icon" className="h-5 w-5 text-slate-300 hover:text-primary" onClick={() => {const list = [...(selectedOperationalContract.globalChecklist || [])]; if (cIdx < list.length - 1) { [list[cIdx], list[cIdx+1]] = [list[cIdx+1], list[cIdx]]; updateJob(selectedOperationalContract.id, { globalChecklist: list }); }}} disabled={cIdx=== (selectedOperationalContract.globalChecklist?.length || 1) - 1}><ChevronDown className="h-3 w-3" /></Button>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleRemoveCheckItem(selectedOperationalContract.id, 'global', item.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-8">
                      <h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest px-2">Checklist Tecniche Prestazioni</h4>
                      {selectedOperationalContract.items?.map((item, idx) => (
                        <Card key={idx} className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden group/item border-l-4 border-l-blue-500">
                          <div className="p-5 bg-slate-50/80 border-b flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <span className="text-sm font-black uppercase text-slate-800">{item.name}</span>
                              <Button variant="ghost" size="sm" className="h-6 text-[8px] font-black uppercase text-primary p-0" onClick={() => { setTargetTemplateContractId(selectedOperationalContract.id); setTargetTemplateItemIdx(idx); setIsTemplateModalOpen(true); }}><FolderPlus className="h-2.5 w-2.5 mr-1" /> Importa Template</Button>
                            </div>
                            <Select value={item.status} onValueChange={(v) => {
                              if (v === 'suspended') { setTargetContractId(selectedOperationalContract.id); setTargetItemIdx(idx); setIsSuspensionModalOpen(true); }
                              else { const next = JSON.parse(JSON.stringify(selectedOperationalContract.items)); next[idx].status = v; updateJob(selectedOperationalContract.id, { items: next }); }
                            }}>
                              <SelectTrigger className="h-9 w-40 text-[10px] font-black uppercase rounded-xl"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="pending">In attesa</SelectItem>
                                <SelectItem value="in_progress">In corso</SelectItem>
                                <SelectItem value="completed">Eseguito</SelectItem>
                                <SelectItem value="suspended">Sospeso</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="p-8 space-y-4">
                            <div className="flex gap-2 max-w-xl mb-4">
                              <Input placeholder="Nuovo compito tecnico..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedOperationalContract.id}-${idx}`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedOperationalContract.id}-${idx}`]: e.target.value })} />
                              <Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(selectedOperationalContract.id, idx)}><Plus className="h-4 w-4" /></Button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {item.operationalChecklist?.map((chk, subIdx) => (
                                <div key={chk.id} className={cn("flex items-center gap-3 p-4 rounded-2xl border group/chk transition-all", chk.completed ? "bg-green-50/20 border-green-100" : "bg-white border-slate-100 shadow-sm")}>
                                  <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklistItem(selectedOperationalContract.id, idx, chk.id)} />
                                  <div className="flex-1"><p className={cn("text-[10px] font-black uppercase leading-tight", chk.completed && "line-through text-slate-400")}>{chk.label}</p></div>
                                  <div className="flex flex-col gap-0.5 opacity-0 group-hover/chk:opacity-100 transition-opacity">
                                    <Button variant="ghost" size="icon" className="h-5 w-5 text-slate-300 hover:text-primary" onClick={() => {const nextItems = JSON.parse(JSON.stringify(selectedOperationalContract.items)); const list = nextItems[idx].operationalChecklist; if (subIdx > 0) { [list[subIdx], list[subIdx-1]] = [list[subIdx-1], list[subIdx]]; updateJob(selectedOperationalContract.id, { items: nextItems }); }}} disabled={subIdx===0}><ChevronUp className="h-3 w-3" /></Button>
                                    <Button variant="ghost" size="icon" className="h-5 w-5 text-slate-300 hover:text-primary" onClick={() => {const nextItems = JSON.parse(JSON.stringify(selectedOperationalContract.items)); const list = nextItems[idx].operationalChecklist; if (subIdx < list.length - 1) { [list[subIdx], list[subIdx+1]] = [list[subIdx+1], list[subIdx]]; updateJob(selectedOperationalContract.id, { items: nextItems }); }}} disabled={subIdx=== (item.operationalChecklist?.length || 1) - 1}><ChevronDown className="h-3 w-3" /></Button>
                                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleRemoveCheckItem(selectedOperationalContract.id, idx, chk.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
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
              ) : (
                <div className="flex-1 flex items-center justify-center bg-white"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0 flex justify-end shrink-0"><Button variant="outline" className="font-black rounded-2xl px-10 h-12 uppercase text-[10px] tracking-widest shadow-sm bg-white" onClick={() => setViewingOperationalId(null)}>Chiudi Gestione</Button></DialogFooter>
          </DialogContent>
        </Dialog>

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

        <Dialog open={isResolveModalOpen} onOpenChange={setIsResolveModalOpen}>
          <DialogContent className="sm:max-w-[650px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-green-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg"><PlayCircle className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black">Risolvi Sospensione</DialogTitle><p className="text-[10px] font-black uppercase text-green-600 mt-1">Sblocco Pratica {targetResolveContractId}</p></div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3"><Label className="text-[10px] font-black uppercase">Relazione di Sblocco *</Label><Textarea placeholder="Descrivi la risoluzione e le indicazioni per la ripresa dei lavori..." className="min-h-[150px] rounded-2xl bg-slate-50 border-none shadow-inner p-4 font-medium" value={resolutionMessage || ""} onChange={e => setResolutionMessage(e.target.value)} /></div>
              <div className="space-y-4">
                <div className="flex items-center justify-between"><Label className="text-[10px] font-black uppercase">Documentazione Integrativa</Label><Button variant="outline" size="sm" className="h-8 rounded-lg font-black text-[9px] uppercase gap-2" onClick={() => resolutionFileInputRef.current?.click()}><Upload className="h-3 w-3" /> Aggiungi File</Button><input type="file" multiple className="hidden" ref={resolutionFileInputRef} onChange={handleResolutionFileChange} /></div>
                <div className="grid grid-cols-1 gap-2">
                  {resolutionFiles.map((f, i) => (<div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border group"><div className="flex items-center gap-3"><FileText className="h-4 w-4 text-primary" /><div className="flex flex-col"><span className="text-xs font-bold truncate max-w-[200px]">{f.name}</span><span className="text-[9px] font-black text-slate-400">{f.size}</span></div></div><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive rounded-lg" onClick={() => setResolutionFiles(prev => prev.filter((_, idx) => idx !== i))}><Trash2 className="h-3.5 w-3.5" /></Button></div>))}
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" className="font-bold h-12 px-8 rounded-xl" onClick={() => setIsResolveModalOpen(false)}>Annulla</Button><Button onClick={handleResolveResolve} disabled={!resolutionMessage.trim() || isResolving} className="font-black px-12 h-14 bg-green-600 text-white shadow-lg gap-2">{isResolving ? <Loader2 className="h-5 w-5 animate-spin" /> : <PlayCircle className="h-5 w-5" />} Conferma Sblocco</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isSuspensionModalOpen} onOpenChange={setIsSuspensionModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 bg-amber-50 border-b border-amber-100">
              <div className="flex items-center gap-4"><div className="p-3 bg-amber-100 text-amber-600 rounded-2xl shadow-sm"><AlertTriangle className="h-8 w-8" /></div><div><DialogTitle className="text-xl font-black text-amber-900">Blocco Lavorazione</DialogTitle></div></div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Descrivi l'impedimento tecnico *</Label>
                <Textarea placeholder="Indica il motivo per cui la riga deve essere sospesa..." className="min-h-[150px] rounded-2xl border-slate-200 bg-slate-50 font-medium" value={suspensionData || ""} onChange={e=>setSuspensionReason(e.target.value)} />
              </div>
            </div>
            <DialogFooter className="p-8 bg-slate-50 border-t flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={()=>{setIsSuspensionModalOpen(false); setTargetContractId(null);}} className="font-black rounded-xl">Annulla</Button>
              <Button onClick={handleConfirmSuspension} disabled={!suspensionData.trim()} className="bg-amber-600 hover:bg-amber-700 text-white font-black px-10 rounded-xl shadow-lg h-12">Invia Segnalazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isTraineeSelectionModalOpen} onOpenChange={setIsTraineeSelectionModalOpen}>
          <DialogContent className="sm:max-w-[600px] h-[80vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0"><div className="flex items-center gap-4"><div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><Import className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Copia Partecipanti</DialogTitle></div></div></DialogHeader>
            <div className="flex-1 overflow-y-auto p-8"><div className="space-y-4">
              {availableSelectionTrainees.map((entry) => (
                <div key={entry.id} className={cn("flex items-center space-x-3 p-3 rounded-xl border cursor-pointer", selectedTraineesForImport.some(st => st.trainee.name === entry.trainee.name) ? "border-blue-600 bg-blue-50" : "bg-white")} onClick={() => { const isSelected = selectedTraineesForImport.some(st => st.trainee.name === entry.trainee.name); if (isSelected) setSelectedTraineesForImport(prev => prev.filter(st => st.trainee.name !== entry.trainee.name)); else setSelectedTraineesForImport(prev => [...prev, entry]); }}>
                  <Checkbox checked={selectedTraineesForImport.some(st => st.trainee.name === entry.trainee.name)} /><div className="flex flex-col"><span className="text-xs font-black uppercase">{entry.trainee.name}</span><span className="text-[9px] font-bold text-muted-foreground uppercase">{entry.source}</span></div>
                </div>
              ))}
            </div></div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between shrink-0"><Button variant="ghost" onClick={() => setIsTraineeSelectionModalOpen(false)} className="rounded-xl font-bold">Annulla</Button><Button onClick={handleConfirmTraineeSelection} className="bg-blue-600 text-white font-black px-10 h-12 rounded-xl">Conferma Selezione</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isTemplateModalOpen} onOpenChange={setIsTemplateModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <DialogTitle className="text-2xl font-black uppercase flex items-center gap-3">
                <ListTodo className="h-8 w-8 text-primary" /> Seleziona Template
              </DialogTitle>
              <DialogDescription className="font-bold text-[10px] uppercase text-primary">Scegli una checklist predefinita da importare</DialogDescription>
            </DialogHeader>
            <div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto bg-white">
              {checklistTemplates.map(tpl => (
                <Card 
                  key={tpl.id} 
                  className="p-5 rounded-2xl border-2 border-transparent bg-slate-50/50 hover:bg-white hover:border-primary/20 hover:shadow-md transition-all cursor-pointer group" 
                  onClick={() => handleImportChecklistTemplate(tpl)}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-black uppercase text-sm text-slate-800">{tpl.name}</h4>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">{tpl.items.length} voci incluse</p>
                    </div>
                    <Plus className="h-5 w-5 text-slate-300 group-hover:text-primary transition-colors" />
                  </div>
                </Card>
              ))}
              {checklistTemplates.length === 0 && (
                <div className="text-center py-10 opacity-30 italic">Nessun template checklist configurato.</div>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end">
              <Button variant="ghost" onClick={() => setIsTemplateModalOpen(false)} className="font-black">Annulla</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isIntegrationModalOpen} onOpenChange={setIsIntegrationModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-blue-50/50"><div className="flex items-center gap-4"><div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><MessageCircle className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Integra Pratica</DialogTitle><p className="text-[10px] font-bold text-blue-600 uppercase">Aggiungi commenti o allegati alla lavorazione</p></div></div></DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Commento / Integrazione *</Label><Textarea placeholder="Scrivi qui le informazioni aggiuntive..." className="min-h-[120px] rounded-2xl border-none bg-slate-50 shadow-inner p-4 font-medium" value={newIntegrationMessage || ""} onChange={e => setNewIntegrationMessage(e.target.value)} /></div>
              <div className="space-y-4"><div className="flex items-center justify-between"><Label className="text-[10px] font-black uppercase text-slate-400">Allegati Integrativi</Label><Button variant="outline" size="sm" className="h-8 rounded-lg font-black text-[9px] uppercase gap-2 border-primary text-primary" onClick={() => integrationFileInputRef.current?.click()} disabled={isUploadingIntegration}>{isUploadingIntegration ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />} Aggiungi File</Button><input type="file" multiple className="hidden" ref={integrationFileInputRef} onChange={handleIntegrationFileChange} /></div><div className="grid grid-cols-1 gap-2">{newIntegrationFiles.map((f, i) => (<div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border group"><div className="flex items-center gap-3"><FileText className="h-4 w-4 text-primary" /><div className="flex flex-col"><span className="text-xs font-bold truncate max-w-[200px]">{f.name}</span><span className="text-[9px] font-black text-slate-400">{f.size}</span></div></div><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive rounded-lg" onClick={() => setNewIntegrationFiles(prev => prev.filter((_, idx) => idx !== i))}><Trash2 className="h-3.5 w-3.5" /></Button></div>))}</div></div>
            </div>
            <DialogFooter className="p-8 border-t bg-blue-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" className="font-bold h-12 px-8 rounded-xl" onClick={() => setIsIntegrationModalOpen(false)}>Annulla</Button><Button onClick={handleSaveIntegration} disabled={!newIntegrationMessage.trim() || isUploadingIntegration} className="font-black px-12 h-14 bg-blue-600 text-white shadow-lg">{isUploadingIntegration ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />} Conferma Integrazione</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*,.pdf" onChange={handleTraineeAiScan} />
        <input type="file" className="hidden" ref={traineeExcelInputRef} accept=".xlsx,.xls" onChange={(e) => targetTraineeItemIdx !== null && handleTraineeExcelImport(e, targetTraineeItemIdx)} />
      </div>
    </DashboardLayout>
  );

  function handleConfirmSuspension() {
    if (targetContractId === null || targetItemIdx === null || !suspensionData.trim() || !currentUserProfile) return;
    const job = allJobs.find(j => j.id === targetContractId);
    if (!job || !job.items) return;
    const nextItems = JSON.parse(JSON.stringify(job.items));
    nextItems[targetItemIdx] = { ...nextItems[targetItemIdx], status: 'suspended', suspensionInfo: { reason: suspensionData.trim(), date: format(new Date(), 'dd-MM-yyyy HH:mm'), authorId: currentUserProfile.id } };
    updateJob(targetContractId, { items: nextItems });
    const client = allClients.find(c => c.id === job.clientId);
    addNotification({ title: "Sospensione Lavorazione", message: `SEGNALAZIONE SOSPENSIONE:\nProtocollo: ${job.id}\nCliente: ${client?.name || 'N/D'}\nMotivazione: ${suspensionData.trim()}`, type: 'suspension', metadata: { contractId: job.id, clientId: job.clientId, clientName: client?.name, reason: suspensionData.trim(), authorId: currentUserProfile.id, authorName: currentUserProfile.name, consultantId: job.createdBy } });
    setIsSuspensionModalOpen(false); setTargetContractId(null); setTargetItemIdx(null); setSuspensionReason(""); toast({ title: "Sospensione Segnalata" });
  }

  function handleResolveResolve() {
     if (!targetResolveContractId || !resolutionMessage.trim() || !currentUserProfile) return;
     setIsResolving(true);
     const job = allJobs.find(j => j.id === targetResolveContractId);
     if (!job) return;
     const nextItems = (job.items || []).map(it => it.status === 'suspended' ? {...it, status: 'in_progress' as const} : it);
     const newRes: ResolutionEntry = { id: `RES-${Date.now()}`, message: resolutionMessage.trim(), authorId: currentUserProfile.id, authorName: currentUserProfile.name, createdAt: format(new Date(), 'dd-MM-yyyy HH:mm'), files: [] };
     updateJob(job.id, { items: nextItems, resolutions: [...(job.resolutions||[]), newRes] });
     setIsResolveModalOpen(false); setResolutionMessage(""); setTargetResolveContractId(null); setIsResolving(false);
     toast({ title: "Sospensione Risolta" });
  }

  function handleAddInstallment() {
    if (!selectedPaymentContract) return;
    const nextInst = [...(selectedPaymentContract.installments || []), { date: format(new Date(), 'dd-MM-yyyy'), amount: 0, paid: false }];
    updateJob(selectedPaymentContract.id, { installments: nextInst });
    toast({ title: "Nuova rata aggiunta" });
  }

  function handleRemoveInstallment(idx: number) {
    if (!selectedPaymentContract) return;
    const nextInst = [...(selectedPaymentContract.installments || [])];
    nextInst.splice(idx, 1);
    updateJob(selectedPaymentContract.id, { installments: nextInst });
    toast({ title: "Rata rimossa" });
  }

  function handleUpdateInstallment(idx: number, updates: Partial<Installment>) {
    if (!selectedPaymentContract) return;
    const nextInst = [...(selectedPaymentContract.installments || [])];
    nextInst[idx] = { ...nextInst[idx], ...updates };
    updateJob(selectedPaymentContract.id, { installments: nextInst });
  }

  function handleRemovePaymentEntry(payId: string) {
    if (!selectedPaymentContract) return;
    const nextPayments = (selectedPaymentContract.payments || []).filter(p => p.id !== payId);
    updateJob(selectedPaymentContract.id, { payments: nextPayments });
    toast({ title: "Pagamento rimosso" });
  }

  function handleRemoveCheckItem(contractId: string, itemIdx: number | 'global', checkId: string) {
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
  }
}

export default function ContrattiPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
      <ContrattiContent />
    </Suspense>
  );
}