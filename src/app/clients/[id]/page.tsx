"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { 
  Building2, 
  ChevronLeft, 
  Loader2, 
  Briefcase, 
  ClipboardCheck, 
  Clock, 
  Calendar, 
  FlaskConical, 
  Droplets, 
  Pizza, 
  MapPin, 
  FileText, 
  Upload, 
  Eye, 
  Trash2, 
  Check, 
  ArrowLeft,
  Settings2,
  Euro,
  FileBadge,
  History,
  ListFilter,
  Search,
  Users,
  Mail,
  Phone,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  PlusCircle,
  CheckCircle2,
  Plus,
  Edit2,
  X,
  Layers,
  Wand2,
  Save,
  PenTool,
  Scan,
  FileSpreadsheet,
  Import,
  Copy,
  CalendarPlus,
  FileEdit,
  RotateCcw,
  Info,
  Download,
  FileDown,
  Printer,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  StickyNote,
  Paperclip,
  CalendarRange,
  Infinity as InfinityIcon,
  PlayCircle,
  ListChecks,
  MessageCircle,
  MessageSquare,
  ShieldCheck,
  CornerDownRight,
  Percent
} from "lucide-react";
import { useState, useMemo, useEffect, useRef, use } from "react";
import { useRouter } from "next/navigation";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useInspections } from "@/lib/contexts/InspectionsContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useWorkPlans } from "@/lib/contexts/WorkPlansContext";
import { useUser, useStorage } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { Client, ClientDocument, InspectionReport, Contract, ContractLineItem, InspectionData, ChecklistItem, TraineeInfo, Installment, Service, IntegrationEntry, ResolutionEntry, OperationalChecklistItem } from "@/lib/types";
import ClientForm from "@/components/clients/ClientForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { format, parseISO, startOfMonth, endOfMonth, addMonths, isWithinInterval, startOfDay, endOfDay, isBefore } from "date-fns";
import { cn } from "@/lib/utils";
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { populateInspectionReport } from "@/ai/flows/ai-inspection-report-populator";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { sendOtpEmail, sendDocumentNotificationEmail } from "@/app/lib/mail-actions";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { downloadPdf } from "@/lib/pdf-export";
import * as XLSX from 'xlsx';

const HACCP_CATEGORIES = ["Documenti", "Formazione", "Tamponi/Prelievi"];
const SAFETY_CATEGORIES = ["Documenti", "Formazione", "Altro"];
const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { label: "Rispetto delle procedure di autocontrollo e di sanificazione di attrezzature e locali", status: 'conforme', notes: "" },
  { label: "Rispetto delle condizioni igieniche degli operatori compreso il vestiario", status: 'conforme', notes: "" },
  { label: "Ordine e pulizia di spogliatoi e servizi igienici", status: 'conforme', notes: "" },
  { label: "Corretta disposizione e configurazione degli alimenti", status: 'conforme', notes: "" },
  { label: "Verifica della corretta tenuta della documentazione aziendale", status: 'conforme', notes: "" },
  { label: "Verifica azioni di monitoraggio contro agenti infestanti", status: 'conforme', notes: "" },
];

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
    
    const itemBase = (item.price || 0) * billableCount;
    const itemAdjustedTaxable = itemBase * adjFactor;
    const itemVat = itemAdjustedTaxable * ((item.taxRate ?? 22) / 100);

    totalTaxable += itemAdjustedTaxable;
    totalVat += itemVat;
  });

  return totalTaxable + totalVat;
};

const formatDisplayDate = (dateStr?: string) => {
  if (!dateStr) return '—';
  try {
    if (dateStr.includes('-')) {
      const parts = dateStr.split('-');
      if (parts[0].length === 4) return format(parseISO(dateStr), 'dd-MM-yyyy');
      return dateStr;
    }
    return dateStr;
  } catch (e) { return dateStr; }
};

export default function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { clients, updateClient } = useClients();
  const { jobs, updateJob, addJob } = useJobs();
  const { reports, addReport, updateReport } = useInspections();
  const { workPlans, updateWorkPlan } = useWorkPlans();
  const { addNotification } = useNotifications();
  const { services: catalogServices, categories: catalogCategories, mailSettings, companySettings, inspectionSettings, checklistTemplates } = useServices();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [formData, setFormData] = useState<Partial<Client>>({});
  const [activeTab, setActiveTab] = useState("info");
  
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    if (!currentUserProfile) return false;
    return currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio' || currentUserProfile.email === 'vinsystem@chemichal.net';
  }, [currentUserProfile]);

  const selectedClient = useMemo(() => clients.find(c => c.id === id), [clients, id]);

  const clientContracts = useMemo(() => {
    return jobs.filter(j => j.clientId === id && j.status !== 'scheduled');
  }, [jobs, id]);

  const clientReports = useMemo(() => {
    return reports.filter(r => r.clientId === id);
  }, [reports, id]);

  useEffect(() => {
    if (selectedClient) setFormData({ ...selectedClient });
  }, [selectedClient]);

  const handleSaveClient = () => {
    if (!formData.name || !selectedClient) return;
    updateClient(selectedClient.id, JSON.parse(JSON.stringify(formData)));
    toast({ title: "Anagrafica Aggiornata" });
  };

  // Selection State for Bulk Actions
  const [selectedMovementIds, setSelectedMovementIds] = useState<string[]>([]);
  
  // Wizards state
  const [isContractWizardOpen, setIsContractWizardOpen] = useState(false);
  const [isReportWizardOpen, setIsReportWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(2);
  const [reportStep, setReportStep] = useState(1);
  
  // Viewing States
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [viewingReport, setViewingReport] = useState<InspectionReport | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const selectedViewContract = useMemo(() => jobs.find(j => j.id === viewingContractId), [jobs, viewingContractId]);
  const selectedViewClient = useMemo(() => clients.find(c => c.id === selectedViewContract?.clientId), [clients, selectedViewContract]);

  // Scadenzario States
  const [upcomingFrom, setUpcomingFrom] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [upcomingTo, setUpcomingTo] = useState(format(endOfMonth(addMonths(new Date(), 3)), 'yyyy-MM-dd'));
  
  // Storico States
  const [historyFrom, setHistoryFrom] = useState(format(startOfMonth(addMonths(new Date(), -6)), 'yyyy-MM-dd'));
  const [historyTo, setHistoryTo] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [historyCategory, setHistoryCategory] = useState("all");

  // Management Modal State
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [selectedManageItem, setSelectedManageItem] = useState<any>(null);
  const [newStatus, setNewStatus] = useState<string>("");
  const [nonRenewalReason, setNonRenewalReason] = useState<string>("");
  const [editDeadline, setEditDeadline] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editDuration, setEditDuration] = useState("12");
  const [editNotes, setEditNotes] = useState("");
  const [editSuggestedPoint, setEditSuggestedPoint] = useState("");
  const [syncFuture, setSyncFuture] = useState(true);

  // Suspension States
  const [isSuspensionModalOpen, setIsSuspensionModalOpen] = useState(false);
  const [suspensionReason, setSuspensionReason] = useState("");
  const [targetSuspensionItem, setTargetSuspensionItem] = useState<any>(null);

  // Resolution States
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [resolveMessage, setResolveMessage] = useState("");
  const [resolveFiles, setResolveFiles] = useState<Array<{ name: string, size: string, file: File }>>([]);
  const [isResolving, setIsResolving] = useState(false);
  const [targetResolveItem, setTargetResolveItem] = useState<any>(null);
  const resolutionFileInputRef = useRef<HTMLInputElement>(null);

  // Rectification Modal State
  const [isRectifyModalOpen, setIsRectifyModalOpen] = useState(false);
  const [rectifyReason, setRectifyReason] = useState("");
  const [targetRectifyItem, setTargetRectifyItem] = useState<any>(null);
  const [isSendingRectify, setIsSendingRectify] = useState(false);

  // Plan Selection State
  const [itemToPlan, setItemToPlan] = useState<any>(null);

  // Wizard Contract State
  const [wizardContractData, setWizardContractData] = useState<Partial<Contract>>({
    clientId: "",
    title: "Contratto da Scadenzario",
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
    officeNotes: ""
  });

  const [selectedWizardCategory, setSelectedWizardCategory] = useState<string>("all");
  const [selectedWizardSubcategory, setSelectedWizardSubcategory] = useState<string>("all");
  const [serviceSearch, setServiceSearch] = useState("");

  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({ name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false, trainingType: 'nuova' });
  const [editingTraineeId, setEditingTraineeId] = useState<{ itemIdx: number, traineeId: string } | null>(null);
  const [isScanningTrainees, setIsScanningTrainees] = useState(false);
  const [targetTraineeItemIdx, setTargetTraineeItemIdx] = useState<number | null>(null);
  const [isTraineeSelectionModalOpen, setIsTraineeSelectionModalOpen] = useState(false);
  const [targetSelectionItemIdx, setTargetSelectionItemIdx] = useState<number | null>(null);
  const [selectedTraineesForImport, setSelectedTraineesForImport] = useState<Array<{ source: string, trainee: TraineeInfo }>>([]);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);

  // Wizard States (Signature/OTP)
  const [signatureMethod, setSignatureMethod] = useState<'grafica' | 'otp' | 'email_otp'>('grafica');
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [randomOtp, setRandomOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [isSendingMail, setIsSendingMail] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const traineeExcelInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  // Report Wizard State
  const [reportDate, setReportDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [reportNotes, setReportNotes] = useState("");
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [inspectionData, setInspectionData] = useState<InspectionData>({
    tamponi: [], prelieviAcqua: [], prelieviAlimenti: [], checklist: [...DEFAULT_CHECKLIST]
  });

  const haccpDocInputRef = useRef<HTMLInputElement>(null);
  const safetyDocInputRef = useRef<HTMLInputElement>(null);
  const [newHaccpCategory, setNewHaccpCategory] = useState(HACCP_CATEGORIES[0]);
  const [newSafetyCategory, setNewSafetyCategory] = useState(SAFETY_CATEGORIES[0]);

  const activePlans = useMemo(() => workPlans.filter(p => p.status !== 'completed' && (isAdminOrOffice || p.createdBy === currentUserProfile?.id)), [workPlans, isAdminOrOffice, currentUserProfile]);

  const availableSelectionTrainees = useMemo(() => {
    const list: Array<{ id: string, source: string, trainee: TraineeInfo }> = [];
    if (selectedClient?.orgChart) {
      selectedClient.orgChart.forEach((m, idx) => {
        list.push({ id: `ORG-${idx}-${m.name}`, source: 'Organigramma', trainee: { name: m.name, jobRole: m.role, email: m.email || "", phone: m.phone || "", birthPlace: "", birthDate: "", isFree: false, trainingType: 'nuova' } });
      });
    }
    (wizardContractData.items || []).forEach((item, idx) => {
      if (idx === targetSelectionItemIdx) return;
      item.trainees?.forEach((t, tIdx) => {
        list.push({ id: `ROW-${idx}-${tIdx}-${t.name}`, source: `Riga ${idx + 1}`, trainee: { ...t, id: undefined } });
      });
    });
    return list;
  }, [selectedClient, wizardContractData.items, targetSelectionItemIdx]);

  const financialSummary = useMemo(() => {
    const items = wizardContractData.items || [];
    const adjType = wizardContractData.adjustmentType || 'none';
    const adjPerc = wizardContractData.adjustmentPercentage || 0;
    const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);

    let totalTaxable = 0;
    let totalVat = 0;

    items.forEach(item => {
      const billableCount = (item.trainees && item.trainees.length > 0) 
        ? item.trainees.filter(t => !t.isFree).length 
        : (item.qty || 1);
      
      const itemBase = (item.price || 0) * billableCount;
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
  }, [wizardContractData.items, wizardContractData.adjustmentType, wizardContractData.adjustmentPercentage]);

  const wizardInstallments = useMemo(() => {
    const total = financialSummary.grandTotal;
    if (wizardContractData.paymentMethod !== 'pagamento_rateale' || !wizardContractData.installmentsCount || wizardContractData.installmentsCount < 2) return [];
    const residual = total - (wizardContractData.initialPayment || 0);
    const amountPerInst = parseFloat((residual / wizardContractData.installmentsCount).toFixed(2));
    const list: Installment[] = [];
    let currentStartDate = parseISO(wizardContractData.firstInstallmentDate || format(new Date(), 'yyyy-MM-dd'));
    for (let i = 0; i < wizardContractData.installmentsCount; i++) {
      list.push({ 
        date: format(currentStartDate, 'dd-MM-yyyy'), 
        amount: i === wizardContractData.installmentsCount - 1 ? parseFloat((residual - (amountPerInst * (wizardContractData.installmentsCount - 1))).toFixed(2)) : amountPerInst, 
        paid: false 
      });
      currentStartDate = addMonths(currentStartDate, 1);
    }
    return list;
  }, [wizardContractData.paymentMethod, wizardContractData.installmentsCount, wizardContractData.initialPayment, financialSummary.grandTotal, wizardContractData.firstInstallmentDate]);

  const handleAddServiceToWizard = (service: Service) => {
    const items = wizardContractData.items || [];
    if (items.some(i => i.serviceId === service.id)) {
      setWizardContractData({ ...wizardContractData, items: items.filter(i => i.serviceId !== service.id) });
    } else {
      const checklist = service.defaultChecklistId ? checklistTemplates.find(t => t.id === service.defaultChecklistId)?.items.map(label => ({ id: `CHK-TPL-${Math.random()}`, label, completed: false } as OperationalChecklistItem)) : [];
      setWizardContractData({ 
        ...wizardContractData, 
        items: [...items, { 
          serviceId: service.id, 
          name: service.name, 
          qty: 1, 
          price: service.price, 
          taxRate: service.taxRate ?? 22, 
          status: 'pending', 
          trainingType: 'nuova',
          operationalChecklist: checklist
        }] 
      });
    }
  };

  const handleDuplicateItemInWizard = (idx: number) => {
    const next = [...(wizardContractData.items || [])];
    const itemToDuplicate = JSON.parse(JSON.stringify(next[idx]));
    next.splice(idx + 1, 0, itemToDuplicate);
    setWizardContractData({ ...wizardContractData, items: next });
    toast({ title: "Riga Duplicata" });
  };

  const openManageModal = (item: any) => {
    setSelectedManageItem(item);
    setNewStatus(item.status);
    setEditDeadline(item.deadline);
    setEditPrice(item.price.toString());
    
    const service = catalogServices.find(s => s.id === item.serviceId);
    const movementDuration = item.originalItem?.duration?.toString() || (service?.duration && service.duration !== 'none' ? service.duration : "12");
    
    setEditDuration(movementDuration);
    setEditNotes(item.assignmentNotes || "");
    setEditSuggestedPoint(item.suggestedPoint || "");
    setNonRenewalReason(item.originalItem?.nonRenewalReason || "");
    setSyncFuture(true);
    setIsManageModalOpen(true);
  };

  const handleSaveManagement = () => {
    if (!selectedManageItem || !currentUserProfile) return;

    if (newStatus === 'suspended') {
      setTargetSuspensionItem(selectedManageItem);
      setIsSuspensionModalOpen(true);
      return;
    }

    const job = jobs.find(j => j.id === selectedManageItem.jobId);
    if (!job || !job.items) return;

    let nextItems = JSON.parse(JSON.stringify(job.items));
    const itemIdx = selectedManageItem.itemIndex;
    const currentItem = nextItems[itemIdx];
    
    const traineeId = currentItem.trainees?.[0]?.id;
    const serviceId = currentItem.serviceId;
    const currentDeadlineStr = currentItem.plannedDeadline;

    if (newStatus === 'not_renewed') {
      if (!nonRenewalReason.trim()) return;
      currentItem.status = 'not_renewed';
      currentItem.nonRenewalReason = nonRenewalReason.trim();
      
      nextItems = nextItems.filter((it: any, idx: number) => {
        if (idx === itemIdx) return true;
        const isSameService = it.serviceId === serviceId;
        const isSameTrainee = (!traineeId && (!it.trainees || it.trainees.length === 0)) || 
                             (traineeId && it.trainees?.[0]?.id === traineeId);
        const isFuture = it.plannedDeadline > currentDeadlineStr;
        const isPending = it.status === 'pending';
        return !(isSameService && isSameTrainee && isFuture && isPending);
      });
    } else {
      currentItem.status = newStatus as any;
    }

    currentItem.assignmentNotes = editNotes;
    currentItem.suggestedPoint = editSuggestedPoint;
    currentItem.duration = parseInt(editDuration) || 12;

    if (isAdminOrOffice) {
      currentItem.plannedDeadline = editDeadline;
      currentItem.price = parseFloat(editPrice) || 0;
      if (syncFuture && job.status === 'scheduled' && newStatus !== 'not_renewed') {
        const duration = parseInt(editDuration) || 12;
        const newBaseDate = parseISO(editDeadline);
        let occurrenceCount = 1;
        for (let i = 0; i < nextItems.length; i++) {
          if (i <= itemIdx) continue;
          if (nextItems[i].serviceId === currentItem.serviceId && (!traineeId || nextItems[i].trainees?.[0]?.id === traineeId) && nextItems[i].status === 'pending') {
            nextItems[i] = { 
              ...nextItems[i], 
              plannedDeadline: format(addMonths(newBaseDate, duration * occurrenceCount), 'yyyy-MM-dd'), 
              suggestedPoint: editSuggestedPoint,
              duration: duration
            };
            occurrenceCount++;
          }
        }
      }
    }
    
    updateJob(job.id, { items: nextItems });
    setIsManageModalOpen(false);
    toast({ title: "Scadenza Aggiornata" });
  };

  const handleConfirmSuspension = () => {
    if (!targetSuspensionItem || !suspensionReason.trim() || !currentUserProfile) return;
    const job = jobs.find(j => j.id === targetSuspensionItem.jobId);
    if (!job || !job.items) return;

    const nextItems = JSON.parse(JSON.stringify(job.items));
    const itemIdx = targetSuspensionItem.itemIndex;
    nextItems[itemIdx] = { 
      ...nextItems[itemIdx], 
      status: 'suspended', 
      suspensionInfo: { 
        reason: suspensionReason.trim(), 
        date: format(new Date(), 'dd-MM-yyyy HH:mm'), 
        authorId: currentUserProfile.id 
      } 
    };

    updateJob(job.id, { items: nextItems });
    
    const client = clients.find(c => c.id === job.clientId);
    addNotification({
      title: "Sospensione Lavorazione",
      message: `SEGNALAZIONE SOSPENSIONE:\nProtocollo: ${job.id}\nCliente: ${client?.name || 'N/D'}\nMotivazione: ${suspensionReason.trim()}`,
      type: 'suspension',
      metadata: {
        contractId: job.id,
        clientId: job.clientId,
        clientName: client?.name,
        reason: suspensionReason.trim(),
        authorId: currentUserProfile.id,
        authorName: currentUserProfile.name,
        consultantId: job.createdBy
      }
    });

    setIsSuspensionModalOpen(false);
    setIsManageModalOpen(false);
    setSuspensionReason("");
    setTargetSuspensionItem(null);
    toast({ title: "Sospensione Registrata" });
  };

  const handleResolveFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newList = [...resolveFiles];
    for (let i = 0; i < files.length; i++) {
      newList.push({
        name: files[i].name,
        size: (files[i].size / 1024).toFixed(1) + " KB",
        file: files[i]
      });
    }
    setResolveFiles(newList);
  };

  const handleConfirmResolution = async () => {
    if (!targetResolveItem || !resolveMessage.trim() || !currentUserProfile) return;
    const contractId = targetResolveItem.jobId;

    setIsResolving(true);
    try {
      const job = jobs.find(j => j.id === contractId);
      if (!job) throw new Error("Contratto non trovato");

      const uploadedFiles = [];
      for (const item of resolveFiles) {
        const path = `contracts/${contractId}/resolutions/${Date.now()}_${item.name}`;
        const url = await uploadFileToStorage(storage, item.file, path);
        uploadedFiles.push({ name: item.name, size: item.size, url });
      }

      const resolution: ResolutionEntry = {
        id: `RES-${Date.now()}`,
        message: resolveMessage.trim(),
        files: uploadedFiles,
        authorId: currentUserProfile.id,
        authorName: currentUserProfile.name,
        createdAt: format(new Date(), 'dd-MM-yyyy HH:mm')
      };

      const nextItems = (job.items || []).map((it, idx) => {
        if (idx === targetResolveItem.itemIndex) return { ...it, status: 'pending' as const };
        return it;
      });

      const nextResolutions = [...(job.resolutions || []), resolution];

      updateJob(contractId, { 
        items: nextItems, 
        resolutions: nextResolutions
      });

      toast({ title: "Sospensione Risolta" });
      setIsResolveModalOpen(false);
      setResolveMessage("");
      setResolveFiles([]);
      setTargetResolveItem(null);
    } catch (err) {
      toast({ title: "Errore", description: "Impossibile caricare i file di risoluzione.", variant: "destructive" });
    } finally {
      setIsResolving(false);
    }
  };

  const handleDeleteIntegration = (contractId: string, integrationId: string) => {
    if (!isAdminOrOffice) return;
    const job = jobs.find(j => j.id === contractId);
    if (!job) return;
    const nextInt = (job.integrations || []).filter(i => i.id !== integrationId);
    updateJob(contractId, { integrations: nextInt });
    toast({ title: "Integrazione Rimossa" });
  };

  const handleDeleteResolution = (contractId: string, resolutionId: string) => {
    if (!isAdminOrOffice) return;
    const job = jobs.find(j => j.id === contractId);
    if (!job) return;
    const nextRes = (job.resolutions || []).filter(r => r.id !== resolutionId);
    updateJob(contractId, { resolutions: nextRes });
    toast({ title: "Risoluzione Rimossa" });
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
        if (result.trainees?.length > 0) {
          const extracted = result.trainees[0];
          setTraineeForm({ ...traineeForm, name: extracted.name || "", birthPlace: extracted.birthPlace || "", birthDate: extracted.birthDate || "", email: extracted.email || traineeForm.email, phone: extracted.phone || traineeForm.phone });
          toast({ title: "Dati Estratti" });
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
        const nextItems = [...(wizardContractData.items || [])];
        nextItems[itemIdx].trainees = [...(nextItems[itemIdx].trainees || []), ...imported];
        nextItems[itemIdx].qty = nextItems[itemIdx].trainees.length;
        setWizardContractData({ ...wizardContractData, items: nextItems });
        toast({ title: "Importazione Completata", description: `Caricati ${imported.length} corsisti.` });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddOrUpdateTrainee = (itemIdx: number) => {
    if (!traineeForm.name) return;
    const nextItems = [...(wizardContractData.items || [])];
    let nextTrainees = nextItems[itemIdx].trainees || [];
    if (editingTraineeId && editingTraineeId.itemIdx === itemIdx) {
      nextTrainees = nextTrainees.map(t => t.id === editingTraineeId.traineeId ? { ...traineeForm, id: t.id } : t);
      setEditingTraineeId(null);
    } else {
      nextTrainees = [...nextTrainees, { ...traineeForm, id: `T-${Date.now()}` }];
    }
    nextItems[itemIdx].trainees = nextTrainees;
    nextItems[itemIdx].qty = nextTrainees.length;
    setWizardContractData({ ...wizardContractData, items: nextItems });
    setTraineeForm({ name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "", isFree: false, trainingType: 'nuova' });
  };

  const handleUploadAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingAttachment(true);
    try {
      const url = await uploadFileToStorage(storage, file, `attachments/${Date.now()}_${file.name}`);
      setWizardContractData({ ...wizardContractData, attachments: [...(wizardContractData.attachments || []), { name: file.name, size: (file.size / 1024).toFixed(1) + " KB", url }] });
      toast({ title: "File caricato" });
    } catch (err) { toast({ title: "Errore caricamento", variant: "destructive" }); }
    finally { setIsUploadingAttachment(false); }
  };

  const handleConfirmTraineeSelection = () => {
    if (targetSelectionItemIdx === null) return;
    const nextItems = [...(wizardContractData.items || [])];
    const currentTrainees = nextItems[targetSelectionItemIdx].trainees || [];
    const currentNames = new Set(currentTrainees.map(t => t.name.toLowerCase().trim()));
    const toAdd = selectedTraineesForImport.filter(e => !currentNames.has(e.trainee.name.toLowerCase().trim())).map(e => ({ ...e.trainee, id: `T-IMPORT-${Date.now()}-${Math.random()}` }));
    nextItems[targetSelectionItemIdx].trainees = [...currentTrainees, ...toAdd];
    nextItems[targetSelectionItemIdx].qty = nextItems[targetSelectionItemIdx].trainees.length;
    setWizardContractData({ ...wizardContractData, items: nextItems });
    setIsTraineeSelectionModalOpen(false);
    setSelectedTraineesForImport([]);
    toast({ title: "Corsisti Importati" });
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

  const handlePrintReport = () => {
    const content = document.getElementById('inspection-report-pdf');
    if (!content) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map(style => style.outerHTML).join('');
    printWindow.document.write(`<html><head><title>Stampa Verbale</title>${styles}<style>body { background: white !important; padding: 0 !important; margin: 0 !important; } #inspection-report-pdf { box-shadow: none !important; border: none !important; width: 210mm !important; padding: 10mm !important; box-sizing: border-box !important; } @page { size: A4; margin: 0; }</style></head><body>${content.outerHTML}<script>window.onload=()=>{setTimeout(()=>{window.print();window.close();},500);};</script></body></html>`);
    printWindow.document.close();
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
    } catch (err) {
      toast({ title: "Errore Invio", variant: "destructive" });
    } finally {
      setIsSendingRectify(false);
    }
  };

  const handleAddToPlan = (planId: string) => {
    if (!itemToPlan) return;
    const plan = workPlans.find(p => p.id === planId);
    if (!plan) return;
    
    const currentIds = plan.itemIds || [];
    if (currentIds.includes(itemToPlan.uniqueId)) {
      toast({ 
        title: "Già presente", 
        description: "Questa scadenza è già inserita nel piano selezionato.", 
        variant: "destructive" 
      });
      return;
    }
    
    updateWorkPlan(planId, { itemIds: [...currentIds, itemToPlan.uniqueId] });
    setItemToPlan(null);
    toast({ title: "Scadenza Aggiornata", description: `Inserita nel piano: ${plan.title}` });
  };

  const handleStartContractWizard = () => {
    if (!selectedClient) return;
    const clientScheduledJobs = jobs.filter(j => j.clientId === selectedClient.id && j.status === 'scheduled');
    const selectedMovements = clientScheduledJobs.flatMap(j => (j.items || []).map((it, idx) => ({ ...it, uniqueId: `${j.id}-${idx}` })))
      .filter(m => selectedMovementIds.includes(m.uniqueId));
    
    setWizardContractData({
      ...wizardContractData,
      clientId: selectedClient.id,
      items: selectedMovements.map(m => ({ 
        serviceId: m.serviceId,
        name: m.name,
        qty: 1,
        price: m.price || 0,
        taxRate: m.taxRate || 22,
        status: 'pending' as const,
        trainingType: 'nuova' as const,
        trainees: m.trainees || [],
        operationalChecklist: m.operationalChecklist || []
      }))
    });
    setWizardStep(3); // Salta selezione client e catalogo se arriviamo dallo scadenzario con elementi
    setIsContractWizardOpen(true);
  };

  const handleStartReportWizard = () => {
    if (!selectedClient) return;
    const clientScheduledJobs = jobs.filter(j => j.clientId === selectedClient.id && j.status === 'scheduled');
    const selectedMovements = clientScheduledJobs.flatMap(j => (j.items || []).map((it, idx) => ({ ...it, uniqueId: `${j.id}-${idx}` })))
      .filter(m => selectedMovementIds.includes(m.uniqueId));

    const initialInspectionData: InspectionData = { tamponi: [], prelieviAcqua: [], prelieviAlimenti: [], checklist: [...DEFAULT_CHECKLIST] };
    
    selectedMovements.forEach(m => {
      const aId = (m as any).analysisId || "";
      let aName = (m as any).analysisName || m.name;

      if (m.serviceId === 'TAMPONI') {
        const found = inspectionSettings.tamponi.find(opt => opt.id === aId);
        if (found) aName = found.name;
        initialInspectionData.tamponi.push({ id: `T-${Date.now()}-${Math.random()}`, analysisId: aId, analysisName: aName, time: "09:00", description: "", pointDescription: m.suggestedPoint || "" });
      } else if (m.serviceId === 'ACQUA') {
        const found = inspectionSettings.acqua.find(opt => opt.id === aId);
        if (found) aName = found.name;
        initialInspectionData.prelieviAcqua.push({ id: `W-${Date.now()}-${Math.random()}`, analysisId: aId, analysisName: aName, time: "09:00", temperature: "", description: "", pointDescription: m.suggestedPoint || "" });
      } else if (m.serviceId === 'ALIMENTI') {
        const found = inspectionSettings.alimenti.find(opt => opt.id === aId);
        if (found) aName = found.name;
        initialInspectionData.prelieviAlimenti.push({ id: `A-${Date.now()}-${Math.random()}`, analysisId: aId, analysisName: aName, time: "09:00", description: "", pointDescription: m.suggestedPoint || "" });
      }
    });

    setInspectionData(initialInspectionData);
    setReportStep(1);
    setIsReportWizardOpen(true);
  };

  const handleFinalizeContract = async (status: 'active' | 'draft' = 'active') => {
    if (!selectedClient || !currentUserProfile) return;
    let finalSignature: any = null;
    if (status === 'active') {
      if (signatureMethod === 'grafica' && hasSignature) finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL() };
      else if ((signatureMethod === 'otp' || signatureMethod === 'email_otp') && enteredOtp === randomOtp) finalSignature = { method: signatureMethod, otpDetails: { code: randomOtp, timestamp: new Date().toISOString() } };
    }

    const uniqueId = `PRT-${format(new Date(), 'yyyyMMdd-HHmmss')}`;
    const newContract: Contract = {
      ...wizardContractData,
      id: uniqueId,
      clientId: selectedClient.id,
      status: status,
      startDate: status === 'active' ? format(new Date(), 'yyyy-MM-dd HH:mm') : wizardContractData.startDate!,
      value: financialSummary.taxable,
      installments: wizardInstallments,
      createdBy: currentUserProfile.id,
      signature: finalSignature,
      paymentStatus: (wizardContractData.initialPayment || 0) >= financialSummary.grandTotal - 0.01 ? 'saldato' : (wizardInstallments.length > 0 ? 'pagamento_rateale' : 'da_incassare')
    } as Contract;

    addJob(JSON.parse(JSON.stringify(newContract)));
    if (status === 'active') {
      addNotification({ title: "Nuovo Contratto Acquisito", message: `Nuova pratica ${newContract.id} per ${selectedClient.name}.`, type: 'system', metadata: { contractId: newContract.id, clientName: selectedClient.name } });
      
      // Invio Email Notifica Link Documento
      if (mailSettings?.enabled && selectedClient.email) {
        sendDocumentNotificationEmail(
          mailSettings, 
          selectedClient.email, 
          newContract.id, 
          'contratto', 
          selectedClient.name || "Cliente", 
          window.location.origin
        ).catch(e => console.error("Errore invio email contratto:", e));
      }
    }
    setIsContractWizardOpen(false);
    setSelectedMovementIds([]);
    toast({ title: status === 'active' ? "Contratto Acquisito" : "Bozza Salvata" });
  };

  const handleFinalizeReport = async () => {
    if (!selectedClient || !currentUserProfile) return;
    let finalSignature: any = null;
    if (signatureMethod === 'grafica' && hasSignature) finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL() };
    else if ((signatureMethod === 'otp' || signatureMethod === 'email_otp') && enteredOtp === randomOtp) finalSignature = { method: signatureMethod, otpDetails: { code: randomOtp, timestamp: new Date().toISOString() } };

    const reportId = `VRB-${format(new Date(), 'yyyyMMdd-HHmmss')}`;
    const newReport: InspectionReport = {
      id: reportId, clientId: selectedClient.id, contractId: "GENERIC", date: format(parseISO(reportDate), 'dd-MM-yyyy'),
      inspectorId: currentUserProfile.id, content: reportNotes, status: 'finalized', inspectionData, signature: finalSignature
    } as InspectionReport;

    addReport(JSON.parse(JSON.stringify(newReport)));
    addNotification({ title: "Nuovo Verbale Ispezione", message: `Verbale finalizzato per ${selectedClient.name}.`, type: 'system', metadata: { contractId: reportId, clientName: selectedClient.name } });
    
    // Invio Email Notifica Link Documento
    if (mailSettings?.enabled && selectedClient.email) {
      sendDocumentNotificationEmail(
        mailSettings, 
        selectedClient.email, 
        reportId, 
        'verbale', 
        selectedClient.name || "Cliente", 
        window.location.origin
      ).catch(e => console.error("Errore invio email verbale:", e));
    }

    setIsReportWizardOpen(false);
    setSelectedMovementIds([]);
    toast({ title: "Verbale Finalizzato" });
  };

  const handleSendOtp = async (method: 'otp' | 'email_otp') => {
    if (!selectedClient) return;
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomOtp(code); setOtpSent(true);
    const msg = `Codice validazione digitale Chemichal: ${code}`;
    if (method === 'otp' && selectedClient.phone) window.open(`https://wa.me/${selectedClient.phone.replace(/\s/g,'')}?text=${encodeURIComponent(msg)}`, '_blank');
    else if (method === 'email_otp' && selectedClient.email) {
      if (mailSettings?.enabled) {
        setIsSendingMail(true);
        try { await sendOtpEmail(mailSettings, selectedClient.email, code, 'verbale'); toast({ title: "Email inviata" }); }
        catch (err) { window.location.href = `mailto:${selectedClient.email}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`; }
        finally { setIsSendingMail(false); }
      } else window.location.href = `mailto:${selectedClient.email}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`;
    }
  };

  const startDrawing = (e: any) => { 
    setIsDrawing(true); 
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
    const clientY = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#000';
    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
  };
  const stopDrawing = () => { setIsDrawing(false); };
  const draw = (e: any) => {
    if (!isDrawing || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
    const clientY = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
    ctx.lineTo(clientX - rect.left, clientY - rect.top); ctx.stroke(); ctx.beginPath(); ctx.moveTo(clientX - rect.left, clientY - rect.top); setHasSignature(true);
  };

  const resetWizardState = () => {
    setWizardStep(2);
    setWizardContractData({ clientId: id, title: "Contratto da Scadenzario", type: "consulenza", startDate: format(new Date(), 'yyyy-MM-dd'), firstInstallmentDate: format(new Date(), 'yyyy-MM-dd'), items: [], clauses: [], value: 0, adjustmentType: 'none', adjustmentPercentage: 0, initialPayment: 0, paymentMethod: "bonifico", installmentsCount: 1, globalAssignedToIds: [], attachments: [], officeNotes: "" });
    setSignatureMethod('grafica'); setHasSignature(false); setOtpSent(false); setEnteredOtp("");
  };

  const resetReportWizardState = () => {
    setReportStep(1);
    setReportDate(format(new Date(), 'yyyy-MM-dd'));
    setReportNotes("");
    setInspectionData({ tamponi: [], prelieviAcqua: [], prelieviAlimenti: [], checklist: [...DEFAULT_CHECKLIST] });
    setSignatureMethod('grafica'); setHasSignature(false); setOtpSent(false); setEnteredOtp("");
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><CalendarRange className="h-6 w-6" /></div>
            <div>
              <h1 className="text-3xl font-black tracking-tighter">Piani di Lavoro</h1>
              <p className="text-muted-foreground font-medium text-sm">Organizza e monitora le scadenze sul campo.</p>
            </div>
          </div>
          <Button onClick={() => setIsCreateModalOpen(true)} className="rounded-xl shadow-lg h-11 px-8 gap-2 font-black">
            <Plus className="h-4 w-4" /> Nuovo Piano
          </Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
            <div className="space-y-1.5 md:col-span-2">
              <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Cerca Piano (Titolo)</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Inserisci il titolo del piano..." className="pl-9 h-11 border-none bg-slate-50 shadow-inner rounded-xl" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
              </div>
            </div>
            {(isAdminOrOffice || isCapoArea) && (
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Consulente / Creatore</Label>
                <Select value={creatorFilter} onValueChange={setCreatorFilter}>
                  <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none"><SelectValue placeholder="Tutti" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">Tutti i consulenti</SelectItem>{filterableUsers.map(u => (<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}</SelectContent>
                </Select>
              </div>
            )}
          </div>
        </Card>

        <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">Piani Attivi</TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">Archivio Storico</TabsTrigger>
          </TabsList>
          <Card className="shadow-sm border-none bg-white overflow-hidden">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50 h-12">
                      <TableHead className="font-bold uppercase text-[10px] pl-6 w-[120px]">Avanzamento</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Titolo del Piano</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Periodo Operativo</TableHead>
                      {(isAdminOrOffice || isCapoArea) && (<TableHead className="font-bold uppercase text-[10px]">Creato Da</TableHead>)}
                      <TableHead className="font-bold uppercase text-[10px] text-center">Lavorazioni</TableHead>
                      <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {accessiblePlans.map(plan => {
                      const progress = plan.itemIds?.length ? Math.round(((plan.completedItemIds?.length || 0) / plan.itemIds.length) * 100) : 0;
                      const creator = users.find(u => u.id === plan.createdBy);
                      return (
                        <TableRow key={plan.id} className="hover:bg-slate-50/50 transition-colors h-16 group">
                          <TableCell className="pl-6"><div className="flex flex-col gap-1.5 w-20"><span className="text-[10px] font-black text-primary">{progress}%</span><Progress value={progress} className="h-1.5" /></div></TableCell>
                          <TableCell><span className="font-black text-sm text-slate-800 uppercase tracking-tight">{plan.title}</span></TableCell>
                          <TableCell><div className="flex items-center gap-2 text-xs font-bold text-slate-500"><Calendar className="h-3.5 w-3.5" />{plan.startDate} — {plan.endDate}</div></TableCell>
                          {(isAdminOrOffice || isCapoArea) && (<TableCell><div className="flex items-center gap-2"><Badge variant="outline" className="bg-slate-50 text-[10px] font-black uppercase border-none px-0"><User className="h-3 w-3 mr-1.5 opacity-30" />{creator?.name || 'Sistema'}</Badge></div></TableCell>)}
                          <TableCell className="text-center"><span className="font-black text-xs text-slate-700">{plan.completedItemIds?.length || 0} / {plan.itemIds?.length || 0}</span></TableCell>
                          <TableCell className="text-right pr-6">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewPlanId(plan.id)} title="Esegui/Visualizza"><Eye className="h-4 w-4" /></Button>
                              {plan.status !== 'archived' ? (
                                <><Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600" onClick={() => setActivePlanId(plan.id)} title="Componi"><Settings2 className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400" onClick={() => handleArchivePlan(plan.id, true)} title="Archivia"><Archive className="h-4 w-4" /></Button></>
                              ) : (<Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => handleArchivePlan(plan.id, false)} title="Ripristina"><RotateCcw className="h-4 w-4" /></Button>)}
                              <AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger><AlertDialogContent className="rounded-3xl border-none shadow-2xl"><AlertDialogHeader><AlertDialogTitle className="text-2xl font-black">Elimina Piano</AlertDialogTitle><AlertDialogDescription>Sei sicuro di voler eliminare definitivamente il piano "{plan.title}"? Questa azione non può essere annullata.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel><AlertDialogAction onClick={() => deleteWorkPlan(plan.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black">Elimina</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </Tabs>

        {/* Modal Creazione Piano */}
        <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
          <DialogContent className="sm:max-w-[500px] max-h-[92vh] rounded-[3rem] border-none shadow-2xl p-0 overflow-hidden flex flex-col">
            <DialogHeader className="p-10 border-b bg-slate-50/50 shrink-0"><div className="flex items-center gap-5"><div className="p-4 bg-primary text-white rounded-[1.5rem] shadow-xl"><Plus className="h-8 w-8" /></div><div><DialogTitle className="text-3xl font-black tracking-tight">Nuovo Piano</DialogTitle></div></div></DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 space-y-8 bg-white">
              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-2">Titolo del Programma</Label><Input placeholder="es. Sopralluoghi Settimana 42" className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner font-black text-lg p-6" value={newPlan.title} onChange={e => setNewPlan({...newPlan, title: e.target.value})} /></div>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-2">Inizio</Label><Input type="date" className="h-12 rounded-2xl bg-slate-50 border-none shadow-inner font-black px-4" value={newPlan.startDate} onChange={e=>setNewPlan({...newPlan, startDate: e.target.value})} /></div>
                <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-2">Fine</Label><Input type="date" className="h-12 rounded-2xl bg-slate-50 border-none shadow-inner font-black px-4" value={newPlan.endDate} onChange={e=>setNewPlan({...newPlan, endDate: e.target.value})} /></div>
              </div>
            </div>
            <DialogFooter className="p-10 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" onClick={() => setIsCreateModalOpen(false)} className="font-black uppercase text-xs rounded-2xl h-12 px-8">Annulla</Button><Button onClick={handleCreatePlan} disabled={!newPlan.title} className="font-black px-12 rounded-xl h-14 bg-primary text-white shadow-2xl gap-2">Crea Piano</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Composizione Piano */}
        <Dialog open={!!activePlanId} onOpenChange={(open) => !open && setActivePlanId(null)}>
          <DialogContent className="sm:max-w-[1200px] h-[95vh] max-h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><Settings2 className="h-8 w-8" /></div>
                  <div><DialogTitle className="text-2xl font-black">Componi Piano: {activePlan?.title}</DialogTitle><p className="text-[10px] font-black uppercase text-primary mt-1">Seleziona le scadenze dal database centrale</p></div>
                </div>
                <Button onClick={()=>setIsManualModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl gap-2 h-11 px-6 shadow-lg"><Plus className="h-4 w-4" /> Inserimento Manuale</Button>
              </div>
            </DialogHeader>
            <div className="flex-1 flex flex-col bg-slate-50/30 overflow-hidden">
              <div className="p-6 bg-white border-b space-y-6 shadow-sm shrink-0">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="relative col-span-1 md:col-span-2">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Cerca azienda o servizio..." className="pl-9 h-11 rounded-xl bg-slate-50 border-none shadow-inner" value={browserSearch} onChange={e=>setBrowserSearch(e.target.value)} />
                  </div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Dal</Label><Input type="date" className="h-9 rounded-lg border-none bg-slate-50 shadow-inner" value={browserDateFrom} onChange={e=>setBrowserDateFrom(e.target.value)} /></div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Al</Label><Input type="date" className="h-9 rounded-lg border-none bg-slate-50 shadow-inner" value={browserDateTo} onChange={e=>setBrowserDateTo(e.target.value)} /></div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Regione</Label>
                    <Select value={browserRegionFilter} onValueChange={v=>{setBrowserRegionFilter(v); setBrowserProvinceFilter('all'); setBrowserCityFilter('all');}}>
                      <SelectTrigger className="h-9 text-[10px]"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="all">Tutte</SelectItem>{REGIONS.map(r=><SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Provincia</Label>
                    <Select value={browserProvinceFilter} onValueChange={v=>{setBrowserProvinceFilter(v); setBrowserCityFilter('all');}} disabled={browserRegionFilter==='all'}>
                      <SelectTrigger className="h-9 text-[10px]"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="all">Tutte</SelectItem>{Array.from(new Set(clients.map(c=>c.province?.toUpperCase()))).filter(Boolean).sort().map(p=><SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Città</Label>
                    <Select value={browserCityFilter} onValueChange={setBrowserCityFilter} disabled={browserProvinceFilter==='all'}>
                      <SelectTrigger className="h-9 text-[10px]"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="all">Tutte</SelectItem>{Array.from(new Set(clients.map(c=>c.city))).filter(Boolean).sort().map(c=><SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Tipo Servizio / Area</Label>
                    <Select value={browserCombinedFilter} onValueChange={setBrowserCombinedFilter}>
                      <SelectTrigger className="h-9 text-[10px]"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all" className="font-bold">Tutti i Servizi</SelectItem>
                        <SelectGroup>
                          <SelectLabel className="text-[9px] uppercase opacity-50 px-2 pt-2">Categorie Standard</SelectLabel>
                          {categories.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                        </SelectGroup>
                        <SelectGroup>
                          <SelectLabel className="text-[9px] uppercase opacity-50 px-2 pt-2">Campionamenti Tecnici</SelectLabel>
                          <SelectItem value="TAMPONI">Tamponi Ambientali</SelectItem>
                          <SelectItem value="ACQUA">Prelievi Acqua</SelectItem>
                          <SelectItem value="ALIMENTI">Prelievi Alimenti</SelectItem>
                        </SelectGroup>
                        <SelectGroup>
                          <SelectLabel className="text-[9px] uppercase opacity-50 px-2 pt-2">Gestione Incassi</SelectLabel>
                          <SelectItem value="residui" className="text-blue-600 font-bold">Clienti con Residuo</SelectItem>
                          <SelectItem value="insoluti" className="text-red-600 font-bold">Clienti con Insoluti</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-blue-600">Costo Min (€)</Label><Input type="number" className="h-9 text-[10px] bg-slate-50 border-none" value={browserMinPrice} onChange={e=>setBrowserMinPrice(e.target.value)} /></div>
                  <div className="flex items-end"><Button variant="ghost" size="sm" onClick={()=>{setBrowserSearch("");setBrowserCombinedFilter("all");setBrowserRegionFilter("all");setBrowserProvinceFilter("all");setBrowserCityFilter("all");setBrowserDateFrom("");setBrowserDateTo("");setBrowserMinPrice("");setBrowserMaxPrice("");}} className="h-9 w-full text-[9px] font-black uppercase gap-2"><FilterX className="h-3 w-3" /> Reset</Button></div>
                </div>
              </div>
              <ScrollArea className="flex-1 p-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {availableMovements.map(m => (
                    <Card key={m.uniqueId} className="p-5 rounded-3xl hover:border-primary cursor-pointer transition-all bg-white group flex items-center justify-between border-2 border-transparent shadow-md hover:shadow-xl" onClick={() => { if (!activePlan) return; const currentIds = activePlan.itemIds || []; if (currentIds.includes(m.uniqueId)) return; updateWorkPlan(activePlan.id, { itemIds: [...currentIds, m.uniqueId] }); toast({ title: "Movimento Aggiunto" }); }}>
                      <div className="min-w-0 pr-4">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-black text-xs uppercase text-slate-800 truncate">{m.clientName}</p>
                          {m.financials?.overdue > 0 && <Badge className="bg-red-500 text-[7px] h-3.5 px-1 font-black">INSOLUTO</Badge>}
                          {m.financials?.residual > 0 && m.financials?.overdue === 0 && <Badge className="bg-blue-500 text-[7px] h-3.5 px-1 font-black">RESIDUO</Badge>}
                        </div>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase truncate">{m.serviceName}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-4">
                          <span className="text-[9px] font-black text-primary bg-primary/5 px-2 py-0.5 rounded-full flex items-center gap-1"><Calendar className="h-2 w-2" />{m.deadline}</span>
                          <span className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1"><MapPin className="h-2 w-2" />{m.city}</span>
                          <span className="text-[9px] font-black text-emerald-600 uppercase bg-emerald-50 px-2 py-0.5 rounded-full">€{m.price}</span>
                        </div>
                      </div>
                      <div className="h-10 w-10 rounded-2xl bg-slate-50 border flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all shadow-sm shrink-0"><Plus className="h-5 w-5" /></div>
                    </Card>
                  ))}
                  {availableMovements.length === 0 && (
                    <div className="col-span-full py-20 text-center opacity-30 italic flex flex-col items-center">
                      <Search className="h-12 w-12 mb-4" />
                      <p className="text-sm font-black uppercase">Nessuna scadenza trovata con questi filtri</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0"><Button onClick={()=>setActivePlanId(null)} className="font-black px-12 h-14 rounded-2xl bg-primary text-white shadow-lg shadow-primary/20">Salva e Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Esecuzione Piano (Visualizza Tabella) */}
        <Dialog open={!!viewPlanId} onOpenChange={(open) => !open && setViewPlanId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] max-h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-primary text-white shrink-0 shadow-lg">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white/20 text-white rounded-2xl shadow-inner"><Eye className="h-8 w-8" /></div>
                  <div><DialogTitle className="text-2xl font-black uppercase tracking-tight">{viewingPlan?.title}</DialogTitle><p className="text-[10px] font-bold uppercase opacity-70 tracking-widest">{viewingPlan?.startDate} — {viewingPlan?.endDate}</p></div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button onClick={handlePrintPlan} className="bg-white/20 hover:bg-white/30 text-white border border-white/20 font-black rounded-xl gap-2 h-10 px-4 text-xs"><Printer className="h-4 w-4" /> Stampa</Button>
                  <Button onClick={()=>setIsManualModalOpen(true)} className="bg-white/20 hover:bg-white/30 text-white border border-white/20 font-black rounded-xl gap-2 h-10 px-4 text-xs"><Plus className="h-4 w-4" /> Intervento</Button>
                  <div className="h-10 w-px bg-white/20 mx-2 hidden md:block" />
                  <div className="text-right">
                    <p className="text-2xl font-black">{viewingPlan?.completedItemIds?.length || 0}<span className="text-lg opacity-40 mx-1">/</span>{viewingPlan?.itemIds?.length || 0}</p>
                    <p className="text-[8px] font-black uppercase opacity-60 tracking-[0.2em]">Completati</p>
                  </div>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden bg-slate-50/30">
              <ScrollArea className="h-full">
                <div className="p-4 md:p-10">
                  <div className="bg-white border-none rounded-[2rem] overflow-hidden shadow-xl">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-slate-100/50 border-none h-14">
                            <TableHead className="w-12"></TableHead>
                            <TableHead className="w-12"></TableHead>
                            <TableHead className="font-black uppercase text-[10px] pl-4 text-slate-500">Cliente / Località</TableHead>
                            <TableHead className="font-black uppercase text-[10px] text-slate-500">Prestazione</TableHead>
                            <TableHead className="font-black uppercase text-[10px] text-center text-slate-500">Data Scadenza</TableHead>
                            <TableHead className="font-black uppercase text-[10px] text-right text-slate-500">Costo</TableHead>
                            <TableHead className="text-right pr-10 uppercase text-[10px] text-slate-500">Azioni</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {viewingPlanItems.map((item, idx) => (
                            <TableRow key={item.uniqueId} className={cn("h-16 transition-all hover:bg-slate-50/50 group border-b border-slate-50", item.isCompletedInPlan && "opacity-50 grayscale bg-slate-50")}>
                              <TableCell className="pl-6">
                                <Checkbox checked={item.isCompletedInPlan} onCheckedChange={() => { if (!viewingPlan) return; const current = viewingPlan.completedItemIds || []; const next = current.includes(item.uniqueId) ? current.filter(id => id !== item.uniqueId) : [...current, item.uniqueId]; updateWorkPlan(viewingPlan.id, { completedItemIds: next }); }} />
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button variant="ghost" size="icon" className="h-7 w-7 p-0 text-slate-400 hover:text-primary" onClick={()=>moveItem(viewingPlan!.id, idx, 'up')} disabled={idx===0}><ChevronUp className="h-4 w-4" /></Button>
                                  <Button variant="ghost" size="icon" className="h-7 w-7 p-0 text-slate-400 hover:text-primary" onClick={()=>moveItem(viewingPlan!.id, idx, 'down')} disabled={idx===viewingPlan!.itemIds.length-1}><ChevronDown className="h-4 w-4" /></Button>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col">
                                  <span className="font-black text-[13px] text-slate-800 uppercase leading-tight">{item.clientName}</span>
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter flex items-center gap-1.5 mt-1"><MapPin className="h-3 w-3" />{item.address}, {item.city} ({item.province})</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline" className={cn("bg-white text-[9px] font-black uppercase px-2 h-5 border-slate-200", item.isManual && "text-blue-600 border-blue-100 bg-blue-50")}>
                                  {item.serviceName}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-center">
                                <span className="font-black text-xs text-slate-600">{item.deadline}</span>
                              </TableCell>
                              <TableCell className="text-right">
                                <span className="font-black text-sm text-primary">€{item.price.toLocaleString('it-IT')}</span>
                              </TableCell>
                              <TableCell className="text-right pr-10">
                                <div className="flex justify-end gap-1.5">
                                  <Button variant="ghost" size="icon" className="h-9 w-9 text-primary hover:bg-primary/5 rounded-xl" onClick={()=>setDetailItemId(item.uniqueId)} title="Dettagli Scadenza"><Info className="h-5 w-5" /></Button>
                                  <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-red-50 rounded-xl" onClick={()=>{ if (!viewingPlan) return; updateWorkPlan(viewingPlan.id, { itemIds: viewingPlan.itemIds.filter(id=>id!==item.uniqueId), completedItemIds: viewingPlan.completedItemIds?.filter(id=>id!==item.uniqueId) }); }} title="Rimuovi dal piano"><Trash2 className="h-5 w-5" /></Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0 flex flex-col md:flex-row items-center justify-between gap-4">
              <Button variant="outline" onClick={()=>setViewPlanId(null)} className="font-black px-10 h-12 rounded-xl w-full md:w-auto">Chiudi Vista</Button>
              <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                <span className="text-[10px] font-black uppercase text-slate-400 mr-2">Evasione:</span>
                <Badge className="bg-emerald-600 text-white font-black text-xs px-6 h-10 rounded-xl shadow-lg">
                  {viewingPlan?.completedItemIds?.length} / {viewingPlan?.itemIds?.length} COMPLETATI
                </Badge>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Inserimento Manuale */}
        <Dialog open={isManualModalOpen} onOpenChange={setIsManualModalOpen}>
          <DialogContent className="sm:max-w-[500px] max-h-[92vh] rounded-[2.5rem] p-0 border-none shadow-2xl overflow-hidden flex flex-col">
            <DialogHeader className="p-8 border-b bg-blue-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><Plus className="h-8 w-8" /></div>
                <DialogTitle className="text-2xl font-black uppercase">Intervento Manuale</DialogTitle>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-8 space-y-6 bg-white">
              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Ragione Sociale <span className="text-destructive">*</span></Label><Input value={manualItemForm.clientName} onChange={e=>setManualItemForm({...manualItemForm, clientName: e.target.value})} placeholder="Nome Azienda / Cliente..." className="h-12 rounded-2xl bg-slate-50 border-none shadow-inner font-black text-lg p-6" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Città</Label><Input value={manualItemForm.city} onChange={e=>setManualItemForm({...manualItemForm, city: e.target.value})} className="h-11 rounded-xl bg-slate-50 border-none font-bold" /></div>
                <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Costo Stimato (€)</Label><Input type="number" value={manualItemForm.price} onChange={e=>setManualItemForm({...manualItemForm, price: parseFloat(e.target.value)||0})} className="h-11 rounded-xl bg-slate-50 border-none font-black text-blue-600" /></div>
              </div>
              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Indirizzo / Località</Label><Input value={manualItemForm.address} onChange={e=>setManualItemForm({...manualItemForm, address: e.target.value})} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Note Pianificazione</Label><Textarea value={manualItemForm.notes} onChange={e=>setManualItemForm({...manualItemForm, notes: e.target.value})} placeholder="Specifica i dettagli dell'intervento..." className="min-h-[120px] rounded-2xl bg-slate-50 border-none shadow-inner p-4 font-medium" /></div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" onClick={()=>setIsManualModalOpen(false)} className="font-black rounded-xl h-12 px-8">Annulla</Button><Button onClick={handleAddManualItem} disabled={!manualItemForm.clientName} className="bg-blue-600 text-white font-black px-12 rounded-xl h-14 shadow-lg shadow-blue-200">Aggiungi al Piano</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Item del Piano */}
        <Dialog open={!!detailItemId} onOpenChange={(v)=>!v && setDetailItemId(null)}>
          <DialogContent className="sm:max-w-[650px] max-h-[92vh] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden flex flex-col">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0"><div className="flex items-center gap-4"><div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><Info className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black uppercase tracking-tight">Dettaglio Scadenza</DialogTitle><p className="text-[10px] font-black uppercase text-primary mt-1">Informazioni operative per il tecnico</p></div></div></DialogHeader>
            <div className="flex-1 overflow-y-auto bg-white">
              <div className="p-10 space-y-10">
                <div className="space-y-4">
                  <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 shadow-inner space-y-6">
                    <div className="flex items-start gap-5">
                      <div className="p-4 bg-white rounded-2xl shadow-sm border text-primary shrink-0"><Building2 className="h-8 w-8" /></div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] mb-1">Committente</p>
                        <p className="font-black uppercase text-2xl text-slate-800 leading-none">{currentDetailItem?.clientName}</p>
                        <div className="flex items-center gap-3 mt-4">
                          <span className="text-xs font-black text-slate-500 uppercase flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" />{currentDetailItem?.address || '—'}, {currentDetailItem?.city}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-[11px] font-black uppercase text-primary tracking-widest border-b pb-2 flex items-center gap-2"><ListTodo className="h-4 w-4" /> Informazioni Prestazione</h4>
                  <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 space-y-8 shadow-inner">
                    <div className="space-y-1"><p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Servizio da Erogare</p><p className="font-black text-xl text-slate-800 uppercase leading-tight">{currentDetailItem?.serviceName}</p></div>
                    {currentDetailItem?.isManual ? (
                      <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Note Pianificazione</p><div className="text-sm font-medium text-slate-600 italic whitespace-pre-wrap p-4 bg-white rounded-xl border">"{currentDetailItem?.notes || "Nessuna nota specifica"}"</div></div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2"><p className="text-[9px] font-black uppercase text-blue-600 tracking-widest">Punto di Prelievo Suggerito</p><div className="text-xs font-black uppercase text-blue-700 p-3 bg-blue-50 rounded-xl border border-blue-100">{currentDetailItem?.suggestedPoint || 'Nessuna indicazione'}</div></div>
                        <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Istruzioni Operative Ufficio</p><div className="text-xs font-medium text-slate-600 italic p-3 bg-white rounded-xl border">{currentDetailItem?.assignmentNotes || 'Operatività standard'}</div></div>
                      </div>
                    )}
                  </div>
                </div>

                {currentDetailItem?.isFormazione && currentDetailItem.trainees && (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between border-b pb-2">
                      <h4 className="text-[11px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-4 w-4" /> Elenco Corsisti ({currentDetailItem.trainees.length})</h4>
                      <Badge className="bg-primary text-white font-black text-[9px] uppercase">Formazione</Badge>
                    </div>
                    <div className="grid gap-3">
                      {currentDetailItem.trainees.map((t: any, i: number) => (
                        <Card key={i} className="p-5 rounded-2xl border border-slate-100 bg-slate-50/50 flex flex-col gap-3 transition-all hover:bg-white hover:shadow-md">
                          <div className="flex items-center justify-between">
                            <span className="font-black text-sm text-slate-800 uppercase tracking-tight">{t.name}</span>
                            <Badge variant="outline" className="text-[8px] font-black h-5 uppercase bg-white border-slate-200">
                              {t.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-2 gap-4 text-[10px] font-bold text-slate-500 uppercase">
                            <div className="flex flex-col gap-0.5"><span className="text-[8px] font-black opacity-40">Luogo di Nascita</span><span>{t.birthPlace || '—'}</span></div>
                            <div className="flex flex-col gap-0.5 text-right"><span className="text-[8px] font-black opacity-40">Data di Nascita</span><span>{t.birthDate || '—'}</span></div>
                          </div>
                          <div className="flex gap-4 pt-3 mt-1 border-t border-slate-100">
                             {t.email && <span className="text-[10px] flex items-center gap-2 lowercase font-medium text-primary"><Mail className="h-3.5 w-3.5" />{t.email}</span>}
                             {t.phone && <span className="text-[10px] flex items-center gap-2 font-medium text-slate-600"><Phone className="h-3.5 w-3.5" />{t.phone}</span>}
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0 flex justify-end"><Button variant="outline" className="font-black rounded-2xl px-12 h-12 uppercase text-[10px] tracking-widest border-slate-300" onClick={()=>setDetailItemId(null)}>Chiudi Dettaglio</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}

