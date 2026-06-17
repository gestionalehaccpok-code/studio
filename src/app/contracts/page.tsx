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
  History as HistoryIcon,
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
  Zap,
  MapPin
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
import { format, parseISO, addMonths, startOfDay, endOfDay, isValid, isPast, isWithinInterval, differenceInDays } from "date-fns";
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
import { populateInspectionReport } from "@/ai/flows/ai-inspection-report-populator";
import { sendOtpEmail, sendDocumentNotificationEmail } from "@/app/lib/mail-actions";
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
  const resolutionFileInputRef = useRef<HTMLInputElement>(null);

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

  const [isRectifyModalOpen, setIsRectifyModalOpen] = useState(false);
  const [rectifyReason, setRectifyReason] = useState("");
  const [targetRectifyItem, setTargetRectifyItem] = useState<any>(null);
  const [isSendingRectify, setIsSendingRectify] = useState(false);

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

  const accessibleClients = useMemo(() => {
    if (!currentUserProfile || isClientsLoading) return [];
    if (isAdminOrOffice) return allClients.filter(c => !c.isArchived);
    const fullTeamIds = Array.from(new Set([...myIdentityAliases, ...(currentUserProfile.managedConsultantIds || [])]));
    return allClients.filter(c => !c.isArchived && (c.assignedUserIds || []).some(uid => fullTeamIds.includes(uid)));
  }, [allClients, currentUserProfile, isAdminOrOffice, myIdentityAliases, isClientsLoading]);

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

  const wizardInstallments = useMemo(() => {
    if (newContractData.paymentMethod !== 'pagamento_rateale' || !newContractData.installmentsCount || newContractData.installmentsCount < 2) return [];
    const residual = financialSummary.grandTotal - (newContractData.initialPayment || 0);
    const amountPerInst = parseFloat((residual / newContractData.installmentsCount).toFixed(2));
    const list: Installment[] = [];
    let currentStartDate = parseISO(newContractData.firstInstallmentDate || newContractData.startDate || format(new Date(), 'yyyy-MM-dd'));
    for (let i = 0; i < newContractData.installmentsCount; i++) {
      list.push({ 
        date: format(currentStartDate, 'dd-MM-yyyy'), 
        amount: i === newInstallmentsCount - 1 ? parseFloat((residual - (amountPerInst * (newInstallmentsCount - 1))).toFixed(2)) : amountPerInst, 
        paid: false 
      });
      currentStartDate = addMonths(currentStartDate, 1);
    }
    return list;
  }, [newContractData.paymentMethod, newContractData.installmentsCount, newContractData.initialPayment, financialSummary.grandTotal, newContractData.startDate, newContractData.firstInstallmentDate, newInstallmentsCount]);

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
      const nextItems = job.items ? JSON.parse(JSON.stringify(job.items)) : [];
      if (nextItems[itemIdx as number]) {
        nextItems[itemIdx as number].operationalChecklist = [...(nextItems[itemIdx as number].operationalChecklist || []), newCheck];
        updateJob(contractId, { items: nextItems });
      }
    }

    setNewCheckLabels({ ...newCheckLabels, [key]: "" });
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

  const handleToggleAssignment = (contractId: string, userId: string) => {
    const job = allJobs.find(j => j.id === contractId);
    if (!job) return;
    const current = job.globalAssignedToIds || [];
    const next = current.includes(userId) ? current.filter(id => id !== userId) : [...current, userId];
    updateJob(job.id, { globalAssignedToIds: next });
  };

  const handleSaveDetailNotes = () => {
    if (!selectedViewContract) return;
    setIsSavingNotes(true);
    updateJob(selectedViewContract.id, { officeNotes: detailOfficeNotes, technicalDeadline: detailTechnicalDeadline });
    setTimeout(() => { setIsSavingNotes(false); toast({ title: "Dati aggiornati" }); }, 500);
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
    } catch (err) { toast({ title: "Errore caricamento", variant: "destructive" }); }
    finally { setIsUploadingAttachment(false); if (detailAttachmentInputRef.current) detailAttachmentInputRef.current.value = ""; }
  };

  const handleIntegrationFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newList = [...newIntegrationFiles];
    for (let i = 0; i < files.length; i++) {
      newList.push({ name: files[i].name, size: (files[i].size / 1024).toFixed(1) + " KB", file: files[i] });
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
      const newEntry: IntegrationEntry = { id: `INT-${Date.now()}`, message: newIntegrationMessage.trim(), authorId: currentUserProfile.id, authorName: currentUserProfile.name, createdAt: format(new Date(), 'dd-MM-yyyy HH:mm'), attachments: uploadedAttachments };
      const nextIntegrations = [...(selectedViewContract.integrations || []), newEntry];
      updateJob(selectedViewContract.id, { integrations: nextIntegrations });
      toast({ title: "Integrazione Aggiunta" });
      setIsIntegrationModalOpen(false); setNewIntegrationMessage(""); setNewIntegrationFiles([]);
    } catch (err) { toast({ title: "Errore caricamento", variant: "destructive" }); }
    finally { setIsUploadingIntegration(false); }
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
      const resolution: ResolutionEntry = { id: `RES-${Date.now()}`, message: resolutionMessage.trim(), files: uploadedFiles, authorId: currentUserProfile.id, authorName: currentUserProfile.name, createdAt: format(new Date(), 'dd-MM-yyyy HH:mm') };
      const nextItems = (job.items || []).map(it => it.status === 'suspended' ? { ...it, status: 'in_progress' as const } : it);
      const nextResolutions = [...(job.resolutions || []), resolution];
      updateJob(resolutionContractId, { items: nextItems, resolutions: nextResolutions, globalStatus: job.globalStatus === 'pending' ? 'in_progress' : job.globalStatus });
      toast({ title: "Sospensione Risolta" });
      setIsResolveModalOpen(false); setResolutionMessage(""); setResolutionFiles([]); setResolutionContractId(null);
    } catch (err) { toast({ title: "Errore", variant: "destructive" }); }
    finally { setIsResolving(false); }
  };

  const handleConfirmSuspension = () => {
    if (targetContractId === null || targetItemIdx === null || !suspensionData.trim() || !currentUserProfile) return;
    const job = allJobs.find(j => j.id === targetContractId);
    if (!job || !job.items) return;
    const nextItems = JSON.parse(JSON.stringify(job.items));
    nextItems[targetItemIdx] = { ...nextItems[targetItemIdx], status: 'suspended', suspensionInfo: { reason: suspensionData.trim(), date: format(new Date(), 'dd-MM-yyyy HH:mm'), authorId: currentUserProfile.id } };
    updateJob(targetContractId, { items: nextItems });
    const client = allClients.find(c => c.id === job.clientId);
    addNotification({ title: "Sospensione Lavorazione", message: `SEGNALAZIONE SOSPENSIONE:\nProtocollo: ${job.id}\nCliente: ${client?.name || 'N/D'}\nMotivazione: ${suspensionData.trim()}`, type: 'suspension', metadata: { contractId: job.id, clientId: job.clientId, clientName: client?.name, reason: suspensionData.trim(), authorId: currentUserProfile.id, authorName: currentUserProfile.name, consultantId: job.createdBy } });
    setIsSuspensionModalOpen(false); setTargetContractId(null); setTargetItemIdx(null); setSuspensionReason(""); toast({ title: "Sospensione Segnalata" });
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
          setTraineeForm({ ...traineeForm, name: extracted.name || "", birthPlace: extracted.birthPlace || "", birthDate: extracted.birthDate || "", email: extracted.email || traineeForm.email, phone: extracted.phone || traineeForm.phone });
          toast({ title: "Dati Estratti" });
        }
      } catch (err) { toast({ title: "Errore AI", variant: "destructive" }); }
      finally { setIsScanningTrainees(false); if (traineeFileInputRef.current) traineeFileInputRef.current.value = ""; }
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
    if (traineeExcelInputRef.current) traineeExcelInputRef.current.value = "";
  };

  const handleNextStep = () => {
    if (wizardStep === 1) {
      if (clientType === 'existing' && !newContractData.clientId) return toast({ title: "Scegli un cliente" });
      if (clientType === 'manual' && (!newClientData.name || !newClientData.email)) return toast({ title: "Dati obbligatori mancanti" });
    }
    setStep(wizardStep + 1);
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
      targetClientId = newId; targetClientName = newClientData.name || ""; targetClientEmail = newClientData.email || "";
    } else {
      const client = allClients.find(c => c.id === targetClientId);
      targetClientName = client?.name || ""; targetClientEmail = client?.email || "";
    }
    
    let finalSignature: any = null;
    if (status === 'active') {
      if (signatureMethod === 'grafica' && hasSignature) finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL('image/png') };
      else if ((signatureMethod === 'otp' || signatureMethod === 'email_otp') && enteredOtp === randomOtp) finalSignature = { method: signatureMethod, otpDetails: { code: randomOtp, timestamp: new Date().toISOString() } };
    }
    const uniqueId = editingJobId || `PRT-${format(new Date(), 'yyyyMMdd-HHmmss')}`;
    const startDate = status === 'active' ? format(new Date(), 'yyyy-MM-dd') : (newContractData.startDate || format(new Date(), 'yyyy-MM-dd'));

    const finalContract: Contract = { ...newContractData, id: uniqueId, clientId: targetClientId!, status, startDate, value: financialSummary.taxable, createdBy: newContractData.createdBy || currentUserProfile.id, paymentStatus: status === 'draft' ? 'da_incassare' : ((newContractData.initialPayment || 0) >= financialSummary.grandTotal - 0.01 ? 'saldato' : (wizardInstallments.length > 0 ? 'pagamento_rateale' : 'da_incassare')), installments: wizardInstallments, signature: finalSignature || newContractData.signature || null } as Contract;
    
    if (editingJobId) updateJob(editingJobId, JSON.parse(JSON.stringify(finalContract)));
    else addJob(JSON.parse(JSON.stringify(finalContract)));

    if (status === 'active') {
      addNotification({ title: "Nuovo Contratto Acquisito", message: `Nuova pratica ${finalContract.id} per ${targetClientName || 'N/D'}.`, type: 'system', metadata: { contractId: finalContract.id, clientName: targetClientName } });
      setLastAcquiredContractId(uniqueId); setLastAcquiredClientName(targetClientName); setLastAcquiredClientEmail(targetClientEmail); setIsPostAcquisitionModalOpen(true);
    }
    setIsNewJobOpen(false); resetWizard(); toast({ title: status === 'active' ? "Contratto Salvato" : "Bozza Salvata" });
  };

  const handlePrintContract = () => {
    const content = document.getElementById('contract-graphical-view');
    if (!content) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map(style => style.outerHTML).join('');
    printWindow.document.write(`<html><head><title>Stampa Contratto</title>${styles}</head><body>${content.outerHTML}<script>window.onload=()=>{setTimeout(()=>{window.print();window.close();},500);};</script></body></html>`);
    printWindow.document.close();
  };

  const resetWizard = () => {
    setStep(1); setEditingJobId(null); setClientSearch(""); setClientCreationMode("existing");
    setNewClientData({ name: "", vatNumber: "", email: "", city: "", address: "", province: "", assignedUserIds: [] });
    setNewContractData({ clientId: "", title: "", type: "consulenza", startDate: format(new Date(), 'yyyy-MM-dd'), firstInstallmentDate: format(new Date(), 'yyyy-MM-dd'), items: [], clauses: [], value: 0, initialPayment: 0, paymentMethod: "bonifico", installmentsCount: 2, globalAssignedToIds: [], attachments: [], officeNotes: "", adjustmentType: 'none', adjustmentPercentage: 0, technicalDeadline: format(new Date(), 'yyyy-MM-dd') });
    setSignatureMethod('grafica'); setHasSignature(false); setOtpSent(false); setEnteredOtp("");
  };

  const filteredJobs = useMemo(() => {
    if (!isMounted || !currentUserProfile || isJobsLoading || isClientsLoading || isUsersLoading) return [];
    let baseJobs = allJobs.filter(j => j.status !== 'scheduled');
    if (!isAdminOrOffice) {
      const fullTeamIds = Array.from(new Set([...myIdentityAliases, ...(currentUserProfile.managedConsultantIds || [])]));
      baseJobs = baseJobs.filter(j => {
        const client = allClients.find(c => c.id === j.clientId);
        return fullTeamIds.includes(j.createdBy || "") || (client?.assignedUserIds || []).some(uid => fullTeamIds.includes(uid));
      });
    }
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
      return matchesProtocol && matchesClient && matchesCreator && matchesPayment && matchesProcessing;
    }).sort((a, b) => b.startDate.localeCompare(a.startDate));
  }, [allJobs, allClients, isMounted, protocolFilter, clientFilter, creatorFilter, paymentStatusFilter, processingStatusFilter, activeListTab, currentUserProfile, myIdentityAliases, isAdminOrOffice, isJobsLoading, isClientsLoading, isUsersLoading]);

  const paginatedJobs = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredJobs.slice(startIndex, startIndex + pageSize);
  }, [filteredJobs, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredJobs.length / pageSize);

  const startDrawing = (e: any) => { 
    setIsDrawing(true); const canvas = canvasRef.current; if (!canvas) return; const ctx = canvas.getContext('2d'); if (!ctx) return;
    const rect = canvas.getBoundingClientRect(); const clientX = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX; const clientY = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#000'; ctx.beginPath(); ctx.moveTo(clientX - rect.left, clientY - rect.top);
  };
  const stopDrawing = () => { setIsDrawing(false); };
  const draw = (e: any) => {
    if(!isDrawing || !canvasRef.current) return; const ctx = canvasRef.current.getContext('2d'); if(!ctx) return;
    const rect = canvasRef.current.getBoundingClientRect(); const clientX = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX; const clientY = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
    ctx.lineTo(clientX - rect.left, clientY - rect.top); ctx.stroke(); ctx.beginPath(); ctx.moveTo(clientX - rect.left, clientY - rect.top); setHasSignature(true);
  };

  const handleToggleChecklist = (cid: string, iIdx: number | 'global', chid: string) => handleToggleChecklistItem(cid, iIdx, chid);

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div><h1 className="text-3xl font-black tracking-tighter">Gestione Contratti</h1><p className="text-muted-foreground font-medium text-sm">Archiviazione e monitoraggio delle commesse contrattuali.</p></div>
          <Button onClick={() => { resetWizard(); setIsNewJobOpen(true); }} className="gap-2 rounded-xl shadow-lg h-11 px-6"><PlusCircle className="h-4 w-4" /> Nuovo Contratto</Button>
        </div>

        <Card className="p-6 shadow-sm border-none bg-white">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-end">
            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-muted-foreground">Protocollo</Label><Input placeholder="PRV-..." value={protocolFilter} onChange={e=>setProtocolFilter(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-muted-foreground">Committente</Label><Input placeholder="Filtra azienda..." value={clientFilter} onChange={e=>setClientFilter(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-muted-foreground">Stato Lavorazione</Label><Select value={processingStatusFilter} onValueChange={setProcessingStatusFilter}><SelectTrigger className="h-10 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase"><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti gli stati</SelectItem><SelectItem value="in_progress">In Corso</SelectItem><SelectItem value="completed">Eseguito</SelectItem><SelectItem value="suspended">Sospeso</SelectItem><SelectItem value="not_assigned">Da Prendere in Carico</SelectItem></SelectContent></Select></div>
            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-muted-foreground">Stato Incassi</Label><Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}><SelectTrigger className="h-10 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase"><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti gli stati</SelectItem><SelectItem value="saldato">Saldato</SelectItem><SelectItem value="parziale">Parziale</SelectItem><SelectItem value="da_incassare">Da Incassare</SelectItem><SelectItem value="insoluto">Insoluto</SelectItem></SelectContent></Select></div>
          </div>
        </Card>

        <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><ClipboardList className="h-4 w-4" /> Contratti Attivi</TabsTrigger>
            <TabsTrigger value="drafts" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><Save className="h-4 w-4" /> Bozze</TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><HistoryIcon className="h-4 w-4" /> Archivio</TabsTrigger>
          </TabsList>
          <Card className="shadow-sm border-none bg-white overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow className="bg-slate-50/50 h-12"><TableHead className="font-black uppercase text-[10px] pl-6 w-[120px]">Data / Protocollo</TableHead><TableHead className="font-bold uppercase text-[10px]">Committente</TableHead><TableHead className="font-bold uppercase text-[10px]">Consulente</TableHead><TableHead className="uppercase text-[10px] w-[180px]">Lavorazione</TableHead><TableHead className="uppercase text-[10px] w-[150px]">Pagamento / Lordo</TableHead><TableHead className="text-right pr-6 uppercase text-[10px]">Azioni</TableHead></TableRow></TableHeader>
                <TableBody>
                  {paginatedJobs.map((job) => {
                    const client = allClients.find(c => c.id === job.clientId);
                    const totalChecks = (job.globalChecklist?.length || 0) + (job.items?.flatMap(i => i.operationalChecklist || []).length || 0);
                    const doneChecks = (job.globalChecklist?.filter(c => c.completed).length || 0) + (job.items?.flatMap(i => i.operationalChecklist || []).filter(c => c.completed).length || 0);
                    const progress = totalChecks > 0 ? Math.round((doneChecks / totalChecks) * 100) : 0;
                    return (
                      <TableRow key={job.id} className="hover:bg-slate-50/50 h-20">
                        <TableCell className="pl-6"><div className="flex flex-col"><span className="text-[10px] font-bold text-slate-400">Stipula: {job.startDate ? format(parseISO(job.startDate), 'dd-MM-yy') : '—'}</span><span className="font-black text-primary text-sm uppercase">{job.id}</span></div></TableCell>
                        <TableCell><span className="font-black text-sm uppercase text-slate-800 leading-tight">{client?.name || job.clientName}</span></TableCell>
                        <TableCell><span className="text-[10px] font-black uppercase text-slate-500">{users.find(u=>u.id===job.createdBy)?.name || 'N/D'}</span></TableCell>
                        <TableCell><div className="flex flex-col gap-1.5 w-full max-w-[140px]"><div className="flex justify-between items-center text-[9px] font-black uppercase text-slate-400"><span>Status</span><span className="text-primary">{progress}%</span></div><Progress value={progress} className="h-1.5" /></div></TableCell>
                        <TableCell><div className="flex flex-col gap-1"><span className="font-black text-xs">€{calculateTotalLordoForContract(job).toLocaleString('it-IT')}</span><Badge variant="outline" className="text-[8px] font-black uppercase bg-slate-50 border-slate-200">{job.paymentStatus?.replace('_',' ')}</Badge></div></TableCell>
                        <TableCell className="text-right pr-6"><Button variant="ghost" size="icon" className="h-9 w-9 text-primary rounded-xl" onClick={() => setViewingContractId(job.id)}><Eye className="h-5 w-5" /></Button></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Tabs>

        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4"><div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">{selectedViewContract?.id}</DialogTitle><p className="font-bold text-[10px] uppercase text-primary mt-1">Dettaglio Pratica Contrattuale</p></div></div>
                <div className="flex gap-3"><Button variant="outline" className="rounded-xl font-black text-[10px] h-10 px-5 shadow-sm bg-white" onClick={handlePrintContract}><Printer className="h-4 w-4 mr-2" /> Stampa</Button><Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px] flex items-center shadow-sm", selectedViewContract?.status === 'active' ? "bg-green-600" : "bg-slate-400")}>{selectedViewContract?.status}</Badge></div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              {selectedViewContract ? (
                <Tabs defaultValue="management" className="flex-1 flex flex-col min-h-0">
                  <div className="px-8 border-b bg-white shrink-0"><TabsList className="bg-transparent border-none p-0 h-14"><TabsTrigger value="management" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px]">Lavorazione Ufficio</TabsTrigger><TabsTrigger value="info" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px]">Dettagli Tecnici</TabsTrigger><TabsTrigger value="finance" className="data-[state=active]:border-b-2 border-green-600 rounded-none h-14 px-6 font-bold uppercase text-[10px] text-green-700">Gestione Finanziaria</TabsTrigger></TabsList></div>
                  <TabsContent value="management" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                    <ScrollArea className="flex-1 p-10"><div className="max-w-5xl mx-auto space-y-12 pb-12">
                      <div className="space-y-6"><div className="flex items-center justify-between border-b pb-3"><h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Checklist Amministrativa Globale</h4></div><div className="space-y-3"><div className="flex gap-2 max-w-2xl"><Input placeholder="Nuovo compito..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedViewContract?.id}-global`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedViewContract?.id}-global`]: e.target.value })} /><Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(selectedViewContract!.id, 'global')}><Plus className="h-4 w-4" /></Button></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{selectedViewContract?.globalChecklist?.map((item) => (<div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border group", item.completed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100 shadow-sm")}><Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklist(selectedViewContract!.id, 'global', item.id)} /><div className="flex-1"><p className={cn("text-xs font-bold uppercase", item.completed && "line-through text-slate-400")}>{item.label}</p>{item.completed && item.completedAt && (<p className="text-[8px] font-black text-green-600 uppercase mt-0.5">{item.completedBy} • {item.completedAt}</p>)}</div><Button variant="ghost" size="icon" className="h-6 w-6 text-destructive opacity-0 group-hover:opacity-100" onClick={() => handleRemoveCheckItem(selectedViewContract!.id, 'global', item.id)}><Trash2 className="h-3.5 w-3.5" /></Button></div>))}</div></div></div>
                      <div className="space-y-8"><h4 className="text-[11px] font-black uppercase text-slate-500 border-b pb-3">Checklist Tecnica per Prestazione</h4>{selectedViewContract?.items?.map((item, idx) => (<Card key={idx} className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden group/item border-l-4 border-l-primary/20"><div className="p-5 bg-slate-50/80 border-b flex items-center justify-between"><div className="flex items-center gap-4"><div className="p-2 bg-white rounded-xl border text-primary shadow-sm"><Briefcase className="h-5 w-5" /></div><span className="text-sm font-black uppercase text-slate-800">{item.name}</span></div><Select value={item.status} onValueChange={(v) => { if (v === 'suspended') { setTargetContractId(selectedViewContract!.id); setTargetItemIdx(idx); setIsSuspensionModalOpen(true); } else { const next = JSON.parse(JSON.stringify(selectedViewContract!.items)); next[idx].status = v; updateJob(selectedViewContract!.id, { items: next }); } }}><SelectTrigger className="h-9 w-40 text-[10px] font-black uppercase rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pending">In attesa</SelectItem><SelectItem value="in_progress">In corso</SelectItem><SelectItem value="completed">Eseguito</SelectItem><SelectItem value="suspended">Sospeso</SelectItem></SelectContent></Select></div><div className="p-8 space-y-4"><div className="flex gap-2 max-w-2xl mb-4"><Input placeholder="Aggiungi compito specifico per questo servizio..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedViewContract?.id}-idx-${idx}`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedViewContract?.id}-idx-${idx}`]: e.target.value })} onKeyDown={e=>e.key==='Enter' && handleAddCustomCheck(selectedViewContract!.id, idx)} /><Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(selectedViewContract!.id, idx)}><Plus className="h-4 w-4" /></Button></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{item.operationalChecklist?.map((chk) => (<div key={chk.id} className={cn("flex items-center gap-3 p-4 rounded-2xl border group/chk transition-all", chk.completed ? "bg-green-50/20 border-green-100" : "bg-white border-slate-100 shadow-sm")}><Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklist(selectedViewContract!.id, idx, chk.id)} /><div className="flex-1"><p className={cn("text-[10px] font-black uppercase leading-tight", chk.completed && "line-through text-slate-400")}>{chk.label}</p></div><Button variant="ghost" size="icon" className="h-6 w-6 text-destructive opacity-0 group-hover/chk:opacity-100" onClick={() => handleRemoveCheckItem(selectedViewContract!.id, idx, chk.id)}><Trash2 className="h-3.5 w-3.5" /></Button></div>))}</div></div></Card>))}</div>
                    </div></ScrollArea>
                  </TabsContent>
                  <TabsContent value="info" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0"><ScrollArea className="flex-1 p-10"><div className="max-w-5xl mx-auto space-y-10 pb-20"><div className="grid grid-cols-1 md:grid-cols-2 gap-8"><Card className="p-8 rounded-[2.5rem] border-none shadow-xl bg-white space-y-6"><h4 className="text-[11px] font-black uppercase text-primary tracking-widest border-b pb-2 flex items-center gap-2"><Building2 className="h-4 w-4" /> Anagrafica Cliente</h4><div className="space-y-6"><div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Ragione Sociale</Label><p className="font-black text-xl text-slate-800 uppercase">{selectedViewClient?.name}</p></div><div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Sede Operativa</Label><p className="text-xs font-medium text-slate-600 uppercase">{selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p></div></div></Card><Card className="p-8 rounded-[2.5rem] border-none shadow-xl bg-white space-y-6"><h4 className="text-[11px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><HistoryIcon className="h-4 w-4" /> Note Originali Pratica</h4><div className="p-4 bg-slate-50 rounded-2xl border border-dashed text-xs font-medium text-slate-600 italic whitespace-pre-wrap">"{selectedViewContract?.officeNotes || "Nessuna nota."}"</div></Card></div></div></ScrollArea></TabsContent>
                </Tabs>
              ) : <div className="flex-1 flex items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" className="rounded-xl font-black px-10 h-12 uppercase text-[10px]" onClick={() => setViewingContractId(null)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}

export default function ContrattiPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
      <ContrattiContent />
    </Suspense>
  );
}
