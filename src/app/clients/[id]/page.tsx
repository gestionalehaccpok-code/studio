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
  if (!selectedClient) return <DashboardLayout><div className="flex flex-col items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /><p className="mt-4 font-black uppercase text-xs text-slate-400">Caricamento Cliente...</p></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-white shadow-sm" onClick={() => router.push('/clients')}><ArrowLeft className="h-6 w-6" /></Button>
            <div>
              <div className="flex items-center gap-3"><h1 className="text-3xl font-black tracking-tighter uppercase">{selectedClient.name}</h1><Badge className="bg-primary/5 text-primary border-primary/20 font-black uppercase text-[10px]">{selectedClient.id}</Badge></div>
              <p className="text-muted-foreground font-medium text-sm flex items-center gap-2 mt-1"><MapPin className="h-3.5 w-3.5" /> {selectedClient.address}, {selectedClient.city} ({selectedClient.province})</p>
            </div>
          </div>
          <div className="flex gap-2">
            {activeTab === 'info' && (
              <Button onClick={handleSaveClient} className="gap-2 rounded-xl h-11 px-8 font-black shadow-lg shadow-primary/20">
                <Check className="h-4 w-4" /> Salva Modifiche
              </Button>
            )}
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <Card className="bg-white border-none shadow-sm rounded-[2rem] overflow-hidden">
            <TabsList className="bg-transparent h-16 p-0 border-b w-full justify-start px-8 overflow-x-auto overflow-y-hidden">
              <TabsTrigger value="info" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">Anagrafica</TabsTrigger>
              <TabsTrigger value="scadenzario" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">Scadenzario</TabsTrigger>
              <TabsTrigger value="contratti" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">Contratti</TabsTrigger>
              <TabsTrigger value="verbali" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">Verbali</TabsTrigger>
              <TabsTrigger value="haccp" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">HACCP</TabsTrigger>
              <TabsTrigger value="sicurezza" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">Sicurezza</TabsTrigger>
            </TabsList>
          </Card>

          <div className="min-h-[60vh]">
            <TabsContent value="info" className="m-0 focus-visible:ring-0">
              <Card className="border-none shadow-sm bg-white rounded-[3rem] p-12">
                <ClientForm formData={formData} setFormData={setFormData} hideAssignment={currentUserProfile?.role === 'consulente'} isEdit />
              </Card>
            </TabsContent>

            <TabsContent value="scadenzario" className="m-0 focus-visible:ring-0">
              <div className="space-y-12">
                {selectedMovementIds.length > 0 && (
                  <Card className="p-6 border-none bg-primary text-white shadow-xl rounded-[2.5rem] animate-in slide-in-from-top-4">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-white/20 rounded-2xl shadow-inner"><Layers className="h-6 w-6" /></div>
                        <div><p className="text-xl font-black">{selectedMovementIds.length} Scadenze Selezionate</p><p className="text-[10px] font-bold uppercase opacity-70">Azioni rapide per la generazione documenti</p></div>
                      </div>
                      <div className="flex gap-3">
                        <Button variant="ghost" onClick={() => setSelectedMovementIds([])} className="text-white hover:bg-white/10 font-bold px-6 h-12 rounded-xl border border-white/20">Annulla</Button>
                        <Button onClick={handleStartReportWizard} className="bg-orange-500 hover:bg-orange-600 text-white font-black px-8 h-14 rounded-xl shadow-lg gap-2"><ClipboardCheck className="h-5 w-5" /> Crea Verbale</Button>
                        <Button onClick={handleStartContractWizard} className="bg-white text-primary hover:bg-slate-100 font-black px-10 h-14 rounded-xl shadow-lg gap-2"><FileBadge className="h-5 w-5" /> Crea Contratto</Button>
                      </div>
                    </div>
                  </Card>
                )}

                <Card className="p-6 border-none bg-white shadow-sm rounded-3xl">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-3"><div className="p-2 bg-primary/10 text-primary rounded-lg"><Calendar className="h-5 w-5" /></div><h3 className="text-sm font-black uppercase tracking-widest text-slate-800">Filtro Scadenzario Attivo</h3></div>
                    <div className="flex items-end gap-4">
                      <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Dal</Label><Input type="date" value={upcomingFrom} onChange={e=>setUpcomingFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner w-40" /></div>
                      <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Al</Label><Input type="date" value={upcomingTo} onChange={e=>setUpcomingTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner w-40" /></div>
                    </div>
                  </div>
                </Card>

                {(() => {
                  const clientScheduledJobs = jobs.filter(j => j.clientId === selectedClient.id && j.status === 'scheduled');
                  const allMovements = clientScheduledJobs.flatMap(j => (j.items || []).map((it, idx) => ({ 
                    ...it, 
                    uniqueId: `${j.id}-${idx}`, 
                    jobId: j.id, 
                    itemIndex: idx, 
                    deadline: it.plannedDeadline || "",
                    traineeName: it.trainees && it.trainees.length > 0 ? it.trainees[0].name : null,
                    traineeDetails: it.trainees && it.trainees.length > 0 ? it.trainees[0] : null,
                    clientName: selectedClient.name,
                    clientId: selectedClient.id,
                    serviceName: it.name,
                    suggestedPoint: it.suggestedPoint || ""
                  })));
                  const filtered = allMovements.filter(m => {
                    if (!m.deadline || m.status === 'completed' || m.status === 'not_renewed') return false;
                    const d = parseISO(m.deadline);
                    return isWithinInterval(d, { start: startOfDay(parseISO(upcomingFrom)), end: endOfDay(parseISO(upcomingTo)) });
                  }).sort((a, b) => a.deadline.localeCompare(b.deadline));

                  const isSampling = (sid: string) => ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(sid);
                  const standard = filtered.filter(m => !isSampling(m.serviceId));
                  const tech = filtered.filter(m => isSampling(m.serviceId));

                  const List = ({ items, title, icon: Icon, color }: any) => (
                    <div className="space-y-4">
                      <div className="flex items-center gap-3 px-2"><div className={cn("p-2 rounded-lg", color)}><Icon className="h-5 w-5" /></div><h3 className="text-lg font-black uppercase tracking-tight">{title} ({items.length})</h3></div>
                      <div className="grid grid-cols-1 gap-3">{items.map((m:any) => (
                        <Card key={m.uniqueId} className={cn("p-5 border-none shadow-sm bg-white hover:ring-2 ring-primary/5 transition-all rounded-2xl flex items-center justify-between group", m.status === 'suspended' && "bg-orange-50/50 ring-1 ring-orange-200")}>
                          <div className="flex items-center gap-6 flex-1">
                            <Checkbox checked={m.uniqueId && selectedMovementIds.includes(m.uniqueId)} onCheckedChange={(v) => setSelectedMovementIds(v ? [...selectedMovementIds, m.uniqueId] : selectedMovementIds.filter(id => id !== m.uniqueId))} className="h-6 w-6 rounded-lg border-2" />
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <p className="font-black text-xs text-slate-800 uppercase leading-tight">{m.name}</p>
                                {m.status === 'suspended' && <Badge className="bg-orange-600 text-[8px] h-4 uppercase font-black">Sospeso</Badge>}
                              </div>
                              {m.traineeName && (
                                <p className="text-[10px] text-primary font-black flex items-center gap-1.5 uppercase mt-1">
                                  <Users className="h-3 w-3" /> Corsista: {m.traineeName}
                                </p>
                              )}
                              {m.suggestedPoint && (
                                <p className="text-[10px] text-blue-600 font-black flex items-center gap-1.5 uppercase mt-1">
                                  <MapPin className="h-3 w-3" /> Punto: {m.suggestedPoint}
                                </p>
                              )}
                              <div className="flex items-center gap-4 mt-2">
                                <p className="text-[10px] text-primary font-black flex items-center gap-1.5 uppercase">
                                  <Calendar className="h-3 w-3" /> Scadenza: {formatDisplayDate(m.deadline)}
                                </p>
                                <span className="text-[10px] font-black text-slate-400 uppercase">Valore: €{m.price?.toLocaleString('it-IT')}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {m.status === 'suspended' && (
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-10 w-10 text-green-600 hover:bg-green-50 animate-pulse" 
                                onClick={() => { setTargetResolveItem(m); setIsResolveModalOpen(true); }} 
                                title="Risolvi Sospensione"
                              >
                                <PlayCircle className="h-5 w-5" />
                              </Button>
                            )}
                            {m.status === 'pending' && (
                              <Button variant="ghost" size="icon" className="h-10 w-10 text-purple-600 hover:bg-purple-50" onClick={() => setItemToPlan(m)} title="Pianifica Intervento"><CalendarPlus className="h-5 w-5" /></Button>
                            )}
                            <Button variant="ghost" size="icon" className="h-10 w-10 text-primary" onClick={() => openManageModal(m)}><Eye className="h-5 w-5" /></Button>
                            <Button variant="ghost" size="icon" className="h-10 w-10 text-amber-600" onClick={() => { setTargetRectifyItem(m); setIsRectifyModalOpen(true); }} title="Richiedi Rettifica"><FileEdit className="h-4 w-4" /></Button>
                          </div>
                        </Card>
                      ))}</div>
                    </div>
                  );

                  return (
                    <div className="space-y-12">
                      <List items={standard} title="Servizi Professionali" icon={Briefcase} color="bg-primary/10 text-primary" />
                      <List items={tech} title="Campionamenti Tecnici" icon={FlaskConical} color="bg-orange-50 text-orange-600" />
                    </div>
                  );
                })()}

                <Separator />

                <div className="space-y-8 pb-10">
                  <Card className="p-6 border-none bg-slate-50 shadow-inner rounded-3xl">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="flex items-center gap-3"><div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg"><History className="h-5 w-5" /></div><h3 className="text-sm font-black uppercase text-slate-800">Archivio Lavorazioni Completate</h3></div>
                      <div className="flex flex-wrap items-end gap-4">
                        <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Area</Label><Select value={historyCategory} onValueChange={setHistoryCategory}><SelectTrigger className="h-10 rounded-xl bg-white w-44 text-xs font-bold uppercase"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutte le aree</SelectItem>{catalogCategories.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}<SelectItem value="sampling">Campionamenti</SelectItem></SelectContent></Select></div>
                        <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Dal</Label><Input type="date" value={historyFrom} onChange={e=>setHistoryFrom(e.target.value)} className="h-10 rounded-xl bg-white w-40" /></div>
                        <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Al</Label><Input type="date" value={historyTo} onChange={e=>setHistoryTo(e.target.value)} className="h-10 rounded-xl bg-white w-40" /></div>
                      </div>
                    </div>
                  </Card>

                  {(() => {
                    const clientScheduledJobs = jobs.filter(j => j.clientId === selectedClient.id && j.status === 'scheduled');
                    const completed = clientScheduledJobs.flatMap(j => (j.items || []).map((it, idx) => ({ ...it, uniqueId: `${j.id}-${idx}`, jobId: j.id, itemIndex: idx, deadline: it.plannedDeadline || "", category: ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(it.serviceId) ? 'sampling' : (catalogServices.find(s=>s.id===it.serviceId)?.category || 'Altro') })))
                      .filter(m => {
                        if ((m.status !== 'completed' && m.status !== 'not_renewed') || !m.deadline) return false;
                        const d = parseISO(m.deadline);
                        return isWithinInterval(d, { start: startOfDay(parseISO(historyFrom)), end: endOfDay(parseISO(historyTo)) }) && (historyCategory === 'all' || m.category === historyCategory);
                      }).sort((a, b) => b.deadline.localeCompare(a.deadline));

                    return (
                      <div className="grid grid-cols-1 gap-3">{completed.map(m => (
                        <Card key={m.uniqueId} className="p-5 border-none shadow-sm bg-white/60 rounded-2xl flex items-center justify-between group hover:bg-white transition-all">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className={cn("font-bold text-xs uppercase leading-tight", m.status === 'completed' ? "text-slate-500 line-through" : "text-red-400")}>{m.name}</p>
                              <Badge variant="outline" className={cn("text-[8px] font-black uppercase px-2 h-4 border-none", m.status === 'completed' ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600")}>{m.status === 'completed' ? 'ESEGUITO' : 'NON RINNOVATO'}</Badge>
                            </div>
                            <div className="flex items-center gap-4 mt-2">
                              <p className="text-[10px] text-slate-400 font-bold flex items-center gap-1.5 uppercase"><CheckCircle className="h-3 w-3" /> {m.status === 'completed' ? 'Evaso il:' : 'Chiuso il:'} {formatDisplayDate(m.deadline)}</p>
                              <span className="text-[10px] font-black text-slate-400 uppercase">Prezzo: €{m.price?.toLocaleString('it-IT')}</span>
                            </div>
                          </div>
                          <Button variant="ghost" size="icon" className="h-10 w-10 text-primary opacity-0 group-hover:opacity-100" onClick={() => openManageModal(m)}><Eye className="h-5 w-5" /></Button>
                        </Card>
                      ))}</div>
                    );
                  })()}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="contratti" className="m-0 focus-visible:ring-0">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{clientContracts.map(c => (
                <Card key={c.id} className="p-6 border-none shadow-sm bg-white hover:ring-2 ring-primary/5 transition-all rounded-[2rem] flex flex-col gap-6">
                  <div className="flex items-center justify-between"><div className="p-3 bg-slate-50 text-primary rounded-2xl border"><FileBadge className="h-6 w-6" /></div><Badge variant="outline" className={cn("text-[8px] font-black uppercase", c.status === 'active' ? "bg-green-600" : "bg-slate-400")}>{c.status}</Badge></div>
                  <div className="space-y-2"><p className="font-black text-sm text-slate-800 uppercase tracking-tighter">{c.id}</p><div className="flex justify-between"><div><p className="text-[9px] font-black text-slate-400 uppercase">Valore</p><p className="text-sm font-black text-slate-700">€{calculateTotalLordoForContract(c).toLocaleString('it-IT')}</p></div><div className="text-right"><p className="text-[9px] font-black text-slate-400 uppercase">Stato</p><Badge className="bg-blue-600 text-[8px] h-4">{c.paymentStatus}</Badge></div></div></div>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10" onClick={() => router.push(`/contracts?client=${encodeURIComponent(selectedClient.name)}`)}><Settings2 className="h-4 w-4" /> Gestione</Button>
                    <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 border-primary text-primary" onClick={() => setViewingContractId(c.id)}><Eye className="h-4 w-4" /> Anteprima</Button>
                  </div>
                </Card>
              ))}</div>
            </TabsContent>

            <TabsContent value="verbali" className="m-0 focus-visible:ring-0">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{clientReports.map(r => (
                <Card key={r.id} className="p-6 border-none shadow-sm bg-white hover:ring-2 ring-primary/5 transition-all rounded-[2rem] flex flex-col gap-6">
                  <div className="flex items-center justify-between"><div className="p-3 bg-slate-50 text-primary rounded-2xl border"><ClipboardCheck className="h-6 w-6" /></div><Badge variant="outline" className="text-8px] font-black uppercase">{r.status}</Badge></div>
                  <div className="space-y-1"><p className="font-black text-sm text-slate-800 uppercase tracking-tighter">{r.id}</p><p className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1.5"><Calendar className="h-3 w-3" /> {formatDisplayDate(r.date)}</p></div>
                  <div className="grid grid-cols-2 gap-2 mt-4">
                    <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10" onClick={() => router.push(`/inspections?client=${encodeURIComponent(selectedClient.name)}`)}><Settings2 className="h-4 w-4" /> Gestione</Button>
                    <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 border-primary text-primary" onClick={() => setViewingReport(r)}><Eye className="h-4 w-4" /> Anteprima</Button>
                  </div>
                </Card>
              ))}</div>
            </TabsContent>

            <TabsContent value="haccp" className="m-0 focus-visible:ring-0"><DocumentSection section="haccp" formData={formData} selectedClient={selectedClient} isUploading={isUploading} setIsUploading={setIsUploading} handleInputChange={(f:any, v:any)=>setFormData(prev=>({...prev, [f]:v}))} updateClient={updateClient} toast={toast} newHaccpCategory={newHaccpCategory} setNewHaccpCategory={setNewHaccpCategory} newSafetyCategory={newSafetyCategory} setNewSafetyCategory={setNewSafetyCategory} haccpDocInputRef={haccpDocInputRef} safetyDocInputRef={safetyDocInputRef} storage={storage} /></TabsContent>
            <TabsContent value="sicurezza" className="m-0 focus-visible:ring-0"><DocumentSection section="sicurezza" formData={formData} selectedClient={selectedClient} isUploading={isUploading} setIsUploading={setIsUploading} handleInputChange={(f:any, v:any)=>setFormData(prev=>({...prev, [f]:v}))} updateClient={updateClient} toast={toast} newHaccpCategory={newHaccpCategory} setNewHaccpCategory={setNewHaccpCategory} newSafetyCategory={newSafetyCategory} setNewSafetyCategory={setNewSafetyCategory} haccpDocInputRef={haccpDocInputRef} safetyDocInputRef={safetyDocInputRef} storage={storage} /></TabsContent>
          </div>
        </Tabs>

        {/* Wizard Nuovo Contratto Sincronizzato con Contratti */}
        <Dialog open={isContractWizardOpen} onOpenChange={(open) => { setIsContractWizardOpen(open); if(!open) resetWizardState(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><PlusCircle className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">Emissione Nuova Pratica</DialogTitle>
                    <p className="text-xs text-primary font-bold uppercase">Step {wizardStep} di 6</p>
                  </div>
                </div>
                <div className="flex gap-1.5">{[1,2,3,4,5,6].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= wizardStep ? "bg-primary" : "bg-slate-200")} />))}</div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-hidden bg-slate-50/30">
              {wizardStep === 2 && (
                <div className="flex h-full overflow-hidden">
                  <div className="w-72 border-r bg-white p-6 space-y-4">
                    <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Categorie Catalogo</Label>
                    <ScrollArea className="h-full">
                      <div className="space-y-1 pr-4">
                        <Button variant={selectedWizardCategory === 'all' ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left whitespace-normal" onClick={() => { setSelectedWizardCategory('all'); setSelectedWizardSubcategory('all'); }}>Tutte le categorie</Button>
                        {catalogCategories.map(cat => (<Button key={cat.id} variant={selectedWizardCategory === cat.name ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left whitespace-normal" onClick={() => { setSelectedWizardCategory(cat.name); setSelectedWizardSubcategory('all'); }}>{cat.name}</Button>))}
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
                          <Button variant={selectedWizardSubcategory === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory('all')} className="h-7 text-[9px] font-black uppercase rounded-full">Tutte</Button>
                          {catalogCategories.find(c => c.name === selectedWizardCategory)?.subcategories.map((sub, idx) => (
                            <Button key={idx} variant={selectedWizardSubcategory === sub ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory(sub)} className="h-7 text-[9px] font-black uppercase rounded-full">{sub}</Button>
                          ))}
                        </div>
                      )}
                    </div>
                    <ScrollArea className="flex-1 p-8 bg-slate-50/30">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {catalogServices.filter(s => (selectedWizardCategory === 'all' || s.category === selectedWizardCategory) && (selectedWizardSubcategory === 'all' || s.subcategory === selectedWizardSubcategory) && s.name.toLowerCase().includes(serviceSearch.toLowerCase())).map(service => (
                          <Card key={service.id} className={cn("p-5 cursor-pointer border-2 transition-all hover:shadow-md rounded-3xl", (wizardContractData.items || []).some(i=>i.serviceId===service.id) ? "border-primary bg-primary/5" : "border-transparent bg-white shadow-sm")} onClick={() => handleAddServiceToWizard(service)}>
                            <div className="flex justify-between items-center">
                              <div className="space-y-1"><p className="font-black uppercase text-xs text-slate-800 leading-tight">{service.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{service.category} • €{service.price.toLocaleString('it-IT')}</p></div>
                              {(wizardContractData.items || []).some(i=>i.serviceId===service.id) ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <Plus className="h-4 w-4 text-slate-300" />}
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
                    <h3 className="text-xl font-black uppercase tracking-tight px-2 flex items-center gap-2"><Layers className="h-4 w-4 text-primary" /> Configurazione Righe Pratica</h3>
                    {(wizardContractData.items || []).map((item, idx) => {
                      const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                      const isFormazione = serviceInfo?.type === 'formazione' || item.name.toLowerCase().includes('corso');

                      return (
                        <Card key={idx} className="p-8 bg-white border-none shadow-lg rounded-[2rem] flex flex-col gap-8 relative overflow-hidden">
                          <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
                          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
                            <div className="flex-1 min-w-0">
                              <p className="font-black uppercase text-base text-slate-800 mb-1">{item.name}</p>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-[8px] font-black uppercase bg-primary/5 text-primary border-primary/10">IVA {item.taxRate}%</Badge>
                                <span className="text-[9px] font-bold text-muted-foreground uppercase opacity-50">• {serviceInfo?.category || 'Altro'}</span>
                              </div>
                              <RadioGroup 
                                value={item.trainingType || 'nuova'} 
                                onValueChange={(v: 'nuova' | 'rinnovo') => {
                                  const next = [...(wizardContractData.items || [])];
                                  next[idx].trainingType = v;
                                  setWizardContractData({ ...wizardContractData, items: next });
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
                              <div className="space-y-2 text-center"><Label className="text-[10px] font-black uppercase text-slate-400">Quantità</Label><input type="number" min={1} className="w-20 h-11 text-center font-black rounded-xl bg-slate-50 border-none shadow-inner" value={item.qty || 1} onChange={e=>{const next=[...(wizardContractData.items||[])]; next[idx].qty=parseInt(e.target.value)||1; setWizardContractData({...wizardContractData, items:next});}} /></div>
                              <div className="space-y-2 text-right"><Label className="text-[10px] font-black uppercase text-slate-400">Prezzo Un. (€)</Label><div className="relative"><Euro className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" /><Input type="number" step="0.01" className="w-32 h-11 text-right font-black text-primary rounded-xl bg-slate-50 border-none shadow-inner pl-9" value={item.price || 0} onChange={e=>{const next=[...(wizardContractData.items||[])]; next[idx].price=parseFloat(e.target.value)||0; setWizardContractData({...wizardContractData, items:next});}} /></div></div>
                              <div className="flex gap-1"><Button variant="ghost" size="icon" className="h-11 w-11 text-primary hover:bg-primary/5 rounded-xl" onClick={()=>handleDuplicateItemInWizard(idx)}><Copy className="h-5 w-5" /></Button><Button variant="ghost" size="icon" className="h-11 w-11 text-destructive hover:bg-red-50 rounded-xl" onClick={()=>setWizardContractData({...wizardContractData, items:wizardContractData.items?.filter((_,i)=>i!==idx)})}><Trash2 className="h-5 w-5" /></Button></div>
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
                                    {isScanningTrainees ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />} AI Scan
                                  </Button>
                                  <Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-blue-600 text-blue-600" onClick={() => { setTargetSelectionItemIdx(idx); setIsTraineeSelectionModalOpen(true); }}>
                                    <Import className="h-3 w-3" /> Copia
                                  </Button>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[250px] overflow-y-auto pr-2">
                                {item.trainees?.map((t, tIdx) => (
                                  <div key={t.id || tIdx} className="p-3 bg-slate-50 rounded-2xl border flex items-center justify-between group/t hover:bg-white transition-all">
                                    <div className="min-w-0 pr-2">
                                      <div className="flex items-center gap-2">
                                        <p className="text-xs font-black uppercase truncate">{t.name}</p>
                                        <Badge variant="outline" className="text-[7px] h-3.5 px-1 uppercase bg-white">{t.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                                        {t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}
                                      </div>
                                      <p className="text-[9px] font-bold text-muted-foreground uppercase">{t.jobRole} • {t.birthPlace} ({formatDisplayDate(t.birthDate)})</p>
                                      <div className="flex gap-3 mt-1">
                                        {t.email && <span className="text-[8px] font-medium text-primary lowercase flex items-center gap-1"><Mail className="h-2 w-2" /> {t.email}</span>}
                                        {t.phone && <span className="text-[8px] font-medium text-slate-500 flex items-center gap-1"><Phone className="h-2 w-2" /> {t.phone}</span>}
                                      </div>
                                    </div>
                                    <div className="flex gap-1 opacity-0 group-hover/t:opacity-100 transition-opacity">
                                      <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={() => { setTraineeForm({...t}); setEditingTraineeId({ itemIdx: idx, traineeId: t.id! }); }}><Edit2 className="h-3 w-3" /></Button>
                                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => {
                                        const next = [...(wizardContractData.items || [])];
                                        next[idx].trainees = next[idx].trainees?.filter((_, ti) => ti !== tIdx);
                                        next[idx].qty = next[idx].trainees?.length || 0;
                                        setWizardContractData({...wizardContractData, items: next});
                                      }}><X className="h-3 w-3" /></Button>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              <div className={cn("p-5 rounded-3xl border border-dashed transition-all", editingTraineeId?.itemIdx === idx ? "bg-primary/5 border-primary/30" : "bg-slate-50/50 border-slate-200")}>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase">Nominativo</Label><Input className="h-9 text-xs" value={traineeForm.name || ""} onChange={e=>setTraineeForm({...traineeForm, name:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase">Mansione</Label><Input className="h-9 text-xs" value={traineeForm.jobRole || ""} onChange={e=>setTraineeForm({...traineeForm, jobRole:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase">Tipo Corso</Label>
                                    <RadioGroup value={traineeForm.trainingType || 'nuova'} onValueChange={(v: any) => setTraineeForm({...traineeForm, trainingType: v})} className="flex gap-3 h-9 items-center">
                                      <div className="flex items-center space-x-1.5"><RadioGroupItem value="nuova" id={`trn-new-${idx}`} /><Label htmlFor={`trn-new-${idx}`} className="text-[9px] font-black uppercase cursor-pointer">Nuovo</Label></div>
                                      <div className="flex items-center space-x-1.5"><RadioGroupItem value="rinnovo" id={`trn-renew-${idx}`} /><Label htmlFor={`trn-renew-${idx}`} className="text-[9px] font-black uppercase cursor-pointer">Rinnovo</Label></div>
                                    </RadioGroup>
                                  </div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase">Luogo Nascita</Label><Input className="h-9 text-xs" value={traineeForm.birthPlace || ""} onChange={e=>setTraineeForm({...traineeForm, birthPlace:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Data Nascita</Label><Input type="date" className="h-9 text-xs" value={traineeForm.birthDate || ""} onChange={e=>setTraineeForm({...traineeForm, birthDate:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Email</Label><Input type="email" className="h-9 text-xs" value={traineeForm.email || ""} onChange={e=>setTraineeForm({...traineeForm, email:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Telefono</Label><Input className="h-9 text-xs" value={traineeForm.phone || ""} onChange={e=>setTraineeForm({...traineeForm, phone:e.target.value})} /></div>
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
                      <div className="space-y-3"><Label className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><StickyNote className="h-4 w-4" /> Comunicazioni per l'Ufficio</Label><Textarea placeholder="Istruzioni operative..." className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner p-6 text-base font-medium" value={wizardContractData.officeNotes || ""} onChange={e=>setWizardContractData({...wizardContractData, officeNotes:e.target.value})} /></div>
                      <Separator /><div className="space-y-4"><div className="flex items-center justify-between"><Label className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><Paperclip className="h-4 w-4" /> Documentazione Allegata</Label><Button variant="outline" size="sm" className="rounded-xl font-bold gap-2 h-9 border-primary text-primary" onClick={()=>attachmentInputRef.current?.click()} disabled={isUploadingAttachment}>{isUploadingAttachment ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />} Carica File</Button></div><div className="grid grid-cols-1 md:grid-cols-2 gap-3">{wizardContractData.attachments?.map((file, i) => (<div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border group"> <div className="flex items-center gap-3"><div className="p-2 bg-white rounded-lg border text-primary"><FileText className="h-4 w-4" /></div><div className="flex flex-col"><span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span><span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span></div></div><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={()=>setWizardContractData({...wizardContractData, attachments:wizardContractData.attachments?.filter((_,idx)=>idx!==i)})}><Trash2 className="h-4 w-4" /></Button></div>))}</div></div>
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
                          <RadioGroup value={wizardContractData.adjustmentType || 'none'} onValueChange={(v:any)=>setWizardContractData({...wizardContractData, adjustmentType:v})} className="grid grid-cols-3 gap-4">
                            <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center", wizardContractData.adjustmentType === 'none' ? "bg-primary text-white border-primary shadow-md" : "bg-slate-50 border-transparent")} onClick={()=>setWizardContractData({...wizardContractData, adjustmentType:'none', adjustmentPercentage:0})}><Label className="text-[9px] font-black uppercase cursor-pointer">Nessuna</Label></div>
                            <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center", wizardContractData.adjustmentType === 'discount' ? "bg-green-600 text-white border-green-600 shadow-md" : "bg-slate-50 border-transparent")} onClick={()=>setWizardContractData({...wizardContractData, adjustmentType:'discount'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Sconto</Label></div>
                            <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center", wizardContractData.adjustmentType === 'surcharge' ? "bg-orange-600 text-white border-orange-600 shadow-md" : "bg-slate-50 border-transparent")} onClick={()=>setWizardContractData({...wizardContractData, adjustmentType:'surcharge'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Maggior.</Label></div>
                          </RadioGroup>
                          {wizardContractData.adjustmentType !== 'none' && (
                            <div className="space-y-3 animate-in slide-in-from-top-2">
                              <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Percentuale Rettifica (%)</Label>
                              <Input type="number" value={wizardContractData.adjustmentPercentage || 0} onChange={e=>setWizardContractData({...wizardContractData, adjustmentPercentage: parseFloat(e.target.value)||0})} className="h-14 rounded-2xl text-2xl font-black text-center border-none bg-slate-50 shadow-inner" />
                            </div>
                          )}
                          <Separator /><div className="space-y-4"><div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary">Acconto Iniziale (€)</Label><Input type="number" step="0.01" value={wizardContractData.initialPayment || 0} onChange={e=>setWizardContractData({...wizardContractData, initialPayment:parseFloat(e.target.value)||0})} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black text-primary" /></div>
                            <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Metodo Pagamento</Label><Select value={wizardContractData.paymentMethod || "bonifico"} onValueChange={v=>setWizardContractData({...wizardContractData, paymentMethod:v})}><SelectTrigger className="h-11 rounded-xl font-bold bg-slate-50 border-none shadow-inner"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="bonifico">Bonifico Bancario</SelectItem><SelectItem value="assegno">Assegno</SelectItem><SelectItem value="contanti">Contanti</SelectItem><SelectItem value="carta">Carta di Credito</SelectItem><SelectItem value="pagamento_rateale">Pagamento Rateale</SelectItem></SelectContent></Select></div>
                          </div>
                          {wizardContractData.paymentMethod === 'pagamento_rateale' && (
                            <div className="grid grid-cols-2 gap-4 animate-in fade-in">
                              <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase text-slate-400">N. Rate Residue</Label>
                                <Select value={wizardContractData.installmentsCount?.toString() || "2"} onValueChange={v=>setWizardContractData({...wizardContractData, installmentsCount:parseInt(v)})}>
                                  <SelectTrigger className="h-11 rounded-xl font-bold bg-slate-50 border-none shadow-inner"><SelectValue /></SelectTrigger>
                                  <SelectContent>{[2,3,4,5,6,7,8,9,10,11,12].map(n=>(<SelectItem key={n} value={n.toString()}>{n} Rate</SelectItem>))}</SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Data Prima Rata</Label><Input type="date" value={wizardContractData.firstInstallmentDate || ""} onChange={e=>setWizardContractData({...wizardContractData, firstInstallmentDate: e.target.value})} className="h-11 rounded-xl font-bold bg-slate-50 border-none shadow-inner" /></div>
                            </div>
                          )}
                          </div>
                        </div>
                      </Card>
                      <div className="p-10 rounded-[2.5rem] bg-primary text-white shadow-2xl space-y-10 flex flex-col justify-center"><p className="text-[10px] font-black uppercase opacity-70 tracking-widest text-center">Riepilogo Proposta Economica</p><div className="space-y-8"><div className="flex justify-between items-end border-b border-white/20 pb-4"><div><p className="text-[9px] font-bold uppercase opacity-60">Imponibile Rett.</p><p className="text-3xl font-bold">€{financialSummary.taxable.toLocaleString('it-IT')}</p></div><div className="text-right"><p className="text-[9px] font-bold uppercase opacity-60">IVA Totale</p><p className="text-3xl font-bold">€{financialSummary.vat.toLocaleString('it-IT')}</p></div></div><div className="flex justify-between items-center py-4 border-b border-white/20"><p className="text-xs font-black uppercase">Totale Lordo</p><p className="text-5xl font-black tracking-tighter">€{financialSummary.grandTotal.toLocaleString('it-IT')}</p></div>{wizardContractData.paymentMethod === 'pagamento_rateale' && wizardInstallments.length > 0 && (<div className="space-y-3 pt-4"><p className="text-[10px] font-black uppercase opacity-50 tracking-widest">Piano Rateale Stimato</p><div className="grid grid-cols-2 gap-y-2 gap-x-6">{wizardInstallments.map((inst, i)=>(<div key={i} className="flex justify-between text-[11px] font-bold border-b border-white/10 pb-1"><span>{inst.date}</span><span>€{inst.amount.toLocaleString('it-IT')}</span></div>))}</div></div>)}</div></div>
                    </div>
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 6 && (
                <ScrollArea className="h-full p-10 animate-in fade-in">
                  <div className="max-w-2xl mx-auto space-y-10 text-center pb-12">
                    <div className="inline-flex p-4 bg-primary/10 text-primary rounded-3xl mb-4"><PenTool className="h-12 w-12" /></div>
                    <h3 className="text-3xl font-black">Sottoscrizione Digitale</h3>
                    <Card className="p-8 rounded-[3rem] bg-white shadow-xl space-y-8 border-none"><Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}><TabsList className="bg-slate-100 p-1 rounded-xl w-full"><TabsTrigger value="grafica" className="flex-1 font-black text-[10px] uppercase">Grafica</TabsTrigger><TabsTrigger value="otp" className="flex-1 font-black text-[10px] uppercase">WhatsApp</TabsTrigger><TabsTrigger value="email_otp" className="flex-1 font-black text-[10px] uppercase">Email</TabsTrigger></TabsList></Tabs>{signatureMethod === 'grafica' ? (<div className="space-y-4 flex flex-col items-center"><div className="bg-slate-50 border-2 border-dashed rounded-3xl w-full h-[250px] overflow-hidden shadow-inner"><canvas ref={canvasRef} width={500} height={250} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={stopDrawing} className="w-full h-full cursor-crosshair touch-none" /></div><Button variant="ghost" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,250);setHasSignature(false);}} className="text-[10px] font-black uppercase text-destructive">Pulisci Firma</Button></div>) : (<div className="space-y-6">{!otpSent ? (<Button className="w-full h-14 bg-primary text-white font-black rounded-2xl" onClick={()=>handleSendOtp(signatureMethod)} disabled={isSendingMail}>{isSendingMail && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Invia Codice Validazione</Button>) : (<div className="space-y-4"><Label className="text-[10px] font-black uppercase">Inserisci Codice</Label><Input placeholder="••••••" className="h-16 text-center text-3xl font-black rounded-2xl tracking-[0.5em] bg-slate-50 border-none shadow-inner" value={enteredOtp} onChange={e=>setEnteredOtp(e.target.value)} maxLength={6} /><Button variant="link" size="sm" className="text-[10px] font-bold" onClick={()=>setOtpSent(false)}>Invia di nuovo</Button></div>)}</div>)}</Card>
                  </div>
                </ScrollArea>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0"><div className="flex gap-2"><Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => wizardStep > 2 ? setWizardStep(wizardStep - 1) : setIsContractWizardOpen(false)}>Indietro</Button>{wizardStep < 6 && <Button variant="outline" onClick={()=>handleFinalizeContract('draft')} className="font-bold h-12 px-8 rounded-2xl bg-white shadow-sm gap-2"><Save className="h-4 w-4" /> Bozza</Button>}</div><Button onClick={() => wizardStep < 6 ? setWizardStep(wizardStep + 1) : handleFinalizeContract('active')} disabled={(wizardStep === 6 && (signatureMethod === 'grafica' ? !hasSignature : enteredOtp !== randomOtp))} className="font-black px-12 rounded-2xl h-14 bg-primary text-white shadow-lg shadow-primary/20 gap-2">{wizardStep < 6 ? "Prosegui" : "Acquisisci Contratto"} <ChevronRight className="h-5 w-5" /></Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Wizard Nuovo Verbale da Scadenzario */}
        <Dialog open={isReportWizardOpen} onOpenChange={(open) => { setIsReportWizardOpen(open); if(!open) resetReportWizardState(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-orange-500 text-white rounded-2xl shadow-lg">
                    <ClipboardCheck className="h-8 w-8" />
                  </div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">Emissione Verbale Ispezione</DialogTitle>
                    <p className="text-xs text-orange-600 font-bold uppercase">Step {reportStep} di 5</p>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  {[1,2,3,4,5].map(s => (
                    <div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= reportStep ? "bg-orange-500" : "bg-slate-200")} />
                  ))}
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-hidden bg-slate-50/30">
              {reportStep === 1 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-10 pb-12">
                    <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-8">
                      <div className="space-y-4">
                        <Label className="text-[11px] font-black uppercase text-primary tracking-widest flex items-center gap-2">
                          <Calendar className="h-4 w-4" /> Data del Sopralluogo
                        </Label>
                        <Input type="date" value={reportDate} onChange={e=>setReportDate(e.target.value)} className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner font-black text-primary text-xl px-6" />
                      </div>
                      
                      <Separator className="bg-slate-100" />
                      
                      <div className="space-y-4">
                        <p className="text-sm font-black text-slate-500 uppercase tracking-widest px-1">Committente</p>
                        <div className="p-6 bg-slate-50 rounded-[2rem] border flex items-center gap-6 shadow-inner">
                          <div className="p-3 bg-white rounded-2xl shadow-sm text-primary border"><Building2 className="h-8 w-8" /></div>
                          <div>
                            <p className="font-black text-xl uppercase text-slate-800">{selectedClient.name}</p>
                            <p className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-1.5 mt-1">
                              <MapPin className="h-3.5 w-3.5" /> {selectedClient.address}, {selectedClient.city} ({selectedClient.province})
                            </p>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </div>
                </ScrollArea>
              )}

              {reportStep === 2 && (
                <ScrollArea className="h-full p-10">
                  <div className="space-y-6 max-w-4xl mx-auto">
                    <h3 className="text-xl font-black uppercase tracking-tight px-2 flex items-center gap-2 mb-4">
                      <ListChecks className="h-5 w-5 text-primary" /> Checklist di Conformità
                    </h3>
                    {inspectionData.checklist.map((item, idx) => (
                      <Card key={idx} className="rounded-[2.5rem] border-none shadow-lg bg-white overflow-hidden group hover:ring-2 ring-primary/5 transition-all">
                        <CardContent className="p-8 flex flex-col md:flex-row items-center justify-between gap-8">
                          <div className="flex-1 space-y-3 w-full">
                            <p className="text-base font-black uppercase text-slate-800 leading-tight">{item.label}</p>
                            <Input placeholder="Osservazioni..." className="h-10 text-[11px] font-medium bg-slate-50 border-none shadow-inner rounded-xl px-4" value={item.notes || ""} onChange={e=>{const nl=[...inspectionData.checklist]; nl[idx].notes=e.target.value; setInspectionData({...inspectionData, checklist:nl});}} />
                          </div>
                          <RadioGroup value={item.status} onValueChange={v=>{const nl=[...inspectionData.checklist]; nl[idx].status=v as any; setInspectionData({...inspectionData, checklist:nl});}} className="flex gap-3 shrink-0">
                            <div className={cn("px-6 py-3 rounded-2xl cursor-pointer border-2 transition-all text-center min-w-[120px]", item.status==='conforme'?"bg-green-600 border-green-600 text-white shadow-lg":"bg-white border-slate-100 text-slate-400")} onClick={()=>{const nl=[...inspectionData.checklist]; nl[idx].status='conforme'; setInspectionData({...inspectionData, checklist:nl});}}>
                              <Label className="text-[10px] font-black uppercase cursor-pointer tracking-widest">OK</Label>
                            </div>
                            <div className={cn("px-6 py-3 rounded-2xl cursor-pointer border-2 transition-all text-center min-w-[120px]", item.status==='non_conforme'?"bg-red-600 border-red-600 text-white shadow-lg":"bg-white border-slate-100 text-slate-400")} onClick={()=>{const nl=[...inspectionData.checklist]; nl[idx].status='non_conforme'; setInspectionData({...inspectionData, checklist:nl});}}>
                              <Label className="text-[10px] font-black uppercase cursor-pointer tracking-widest">NO</Label>
                            </div>
                          </RadioGroup>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              )}

              {reportStep === 3 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-5xl mx-auto space-y-12 pb-20">
                    <div className="space-y-6">
                      <div className="flex items-center justify-between border-b pb-3">
                        <h4 className="text-sm font-black uppercase text-primary tracking-widest flex items-center gap-2">
                          <FlaskConical className="h-5 w-5" /> Tamponi Ambientali ({inspectionData.tamponi.length})
                        </h4>
                        <Button variant="outline" size="sm" className="rounded-xl h-10 px-6 font-black uppercase text-[10px] border-primary text-primary" onClick={()=>setInspectionData({...inspectionData, tamponi:[...inspectionData.tamponi, {id:`T-${Date.now()}`, analysisId:"", analysisName:"", time:format(new Date(), 'HH:mm'), description:"", pointDescription:""}]})}>
                          <Plus className="h-4 w-4 mr-1.5" /> Aggiungi
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {inspectionData.tamponi.map((t, i) => (
                          <Card key={t.id} className="p-8 rounded-[2.5rem] bg-white shadow-xl border-none relative group animate-in zoom-in-95">
                            <Button variant="ghost" size="icon" className="absolute top-4 right-4 h-10 w-10 text-destructive bg-red-50 hover:bg-red-100 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setInspectionData({ ...inspectionData, tamponi: inspectionData.tamponi.filter(item => item.id !== t.id) })}>
                              <Trash2 className="h-5 w-5" />
                            </Button>
                            <div className="space-y-6">
                              <div className="space-y-2">
                                <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Tipologia Analisi</Label>
                                <Select value={t.analysisId} onValueChange={v=>{const n=inspectionSettings.tamponi.find(x=>x.id===v)?.name||""; const nl=[...inspectionData.tamponi]; nl[i]={...nl[i], analysisId:v, analysisName:n}; setInspectionData({...inspectionData, tamponi:nl});}}>
                                  <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-xs"><SelectValue placeholder="Seleziona analisi..." /></SelectTrigger>
                                  <SelectContent><ScrollArea className="h-48">{inspectionSettings.tamponi.map(a=>(<SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>))}</ScrollArea></SelectContent>
                                </Select>
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Punto di Prelievo</Label>
                                  <Input value={t.pointDescription || ""} onChange={e=>{const nl=[...inspectionData.tamponi]; nl[i].pointDescription=e.target.value; setInspectionData({...inspectionData, tamponi:nl});}} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner text-xs" />
                                </div>
                                <div className="space-y-2">
                                  <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Ora</Label>
                                  <Input type="time" value={t.time || ""} onChange={e=>{const nl=[...inspectionData.tamponi]; nl[i].time=e.target.value; setInspectionData({...inspectionData, tamponi:nl});}} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold" />
                                </div>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-center justify-between border-b pb-3">
                        <h4 className="text-sm font-black uppercase text-blue-600 tracking-widest flex items-center gap-2">
                          <Droplets className="h-5 w-5" /> Prelievi Acqua ({inspectionData.prelieviAcqua.length})
                        </h4>
                        <Button variant="outline" size="sm" className="rounded-xl h-10 px-6 font-black uppercase text-[10px] border-blue-200 text-blue-600" onClick={()=>setInspectionData({...inspectionData, prelieviAcqua:[...inspectionData.prelieviAcqua, {id:`W-${Date.now()}`, analysisId:"", analysisName:"", time:format(new Date(), 'HH:mm'), temperature: "0", description:"", pointDescription:""}]})}>
                          <Plus className="h-4 w-4 mr-1.5" /> Aggiungi
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {inspectionData.prelieviAcqua.map((w, i) => (
                          <Card key={w.id} className="p-8 rounded-[2.5rem] bg-white shadow-xl border-none relative group animate-in zoom-in-95">
                            <Button variant="ghost" size="icon" className="absolute top-4 right-4 h-10 w-10 text-destructive bg-red-50 hover:bg-red-100 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setInspectionData({ ...inspectionData, prelieviAcqua: inspectionData.prelieviAcqua.filter(item => item.id !== w.id) })}>
                              <Trash2 className="h-5 w-5" />
                            </Button>
                            <div className="space-y-6">
                              <div className="space-y-2">
                                <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Tipologia Analisi</Label>
                                <Select value={w.analysisId} onValueChange={v=>{const n=inspectionSettings.acqua.find(x=>x.id===v)?.name||""; const nl=[...inspectionData.prelieviAcqua]; nl[i]={...nl[i], analysisId:v, analysisName:n}; setInspectionData({...inspectionData, prelieviAcqua:nl});}}>
                                  <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-xs"><SelectValue placeholder="Seleziona analisi..." /></SelectTrigger>
                                  <SelectContent><ScrollArea className="h-48">{inspectionSettings.acqua.map(a=>(<SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>))}</ScrollArea></SelectContent>
                                </Select>
                              </div>
                              <div className="grid grid-cols-3 gap-4">
                                <div className="space-y-2">
                                  <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Punto</Label>
                                  <Input value={w.pointDescription || ""} onChange={e=>{const nl=[...inspectionData.prelieviAcqua]; nl[i].pointDescription=e.target.value; setInspectionData({...inspectionData, prelieviAcqua:nl});}} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner text-xs" />
                                </div>
                                <div className="space-y-2">
                                  <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Temp (&deg;C)</Label>
                                  <Input type="number" step="0.1" value={w.temperature || ""} onChange={e=>{const nl=[...inspectionData.prelieviAcqua]; nl[i].temperature=e.target.value; setInspectionData({...inspectionData, prelieviAcqua:nl});}} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-black text-blue-600" />
                                </div>
                                <div className="space-y-2">
                                  <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Ora</Label>
                                  <Input type="time" value={w.time || ""} onChange={e=>{const nl=[...inspectionData.prelieviAcqua]; nl[i].time=e.target.value; setInspectionData({...inspectionData, prelieviAcqua:nl});}} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold" />
                                </div>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-center justify-between border-b pb-3">
                        <h4 className="text-sm font-black uppercase text-orange-600 tracking-widest flex items-center gap-2">
                          <Pizza className="h-5 w-5" /> Prelievi Alimenti ({inspectionData.prelieviAlimenti.length})
                        </h4>
                        <Button variant="outline" size="sm" className="rounded-xl h-10 px-6 font-black uppercase text-[10px] border-orange-200 text-orange-600" onClick={()=>setInspectionData({...inspectionData, prelieviAlimenti:[...inspectionData.prelieviAlimenti, {id:`A-${Date.now()}`, analysisId:"", analysisName:"", time:format(new Date(), 'HH:mm'), description:"", pointDescription:""}]})}>
                          <Plus className="h-4 w-4 mr-1.5" /> Aggiungi
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {inspectionData.prelieviAlimenti.map((a, i) => (
                          <Card key={a.id} className="p-8 rounded-[2.5rem] bg-white shadow-xl border-none relative group animate-in zoom-in-95">
                            <Button variant="ghost" size="icon" className="absolute top-4 right-4 h-10 w-10 text-destructive bg-red-50 hover:bg-red-100 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setInspectionData({ ...inspectionData, prelieviAlimenti: inspectionData.prelieviAlimenti.filter(item => item.id !== a.id) })}>
                              <Trash2 className="h-5 w-5" />
                            </Button>
                            <div className="space-y-6">
                              <div className="space-y-2">
                                <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Tipologia Analisi</Label>
                                <Select value={a.analysisId} onValueChange={v=>{const n=inspectionSettings.alimenti.find(x=>x.id===v)?.name||""; const nl=[...inspectionData.prelieviAlimenti]; nl[i]={...nl[i], analysisId:v, analysisName:n}; setInspectionData({...inspectionData, prelieviAlimenti:nl});}}>
                                  <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-xs"><SelectValue placeholder="Seleziona analisi..." /></SelectTrigger>
                                  <SelectContent><ScrollArea className="h-48">{inspectionSettings.alimenti.map(al=>(<SelectItem key={al.id} value={al.id}>{al.name}</SelectItem>))}</ScrollArea></SelectContent>
                                </Select>
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Punto di Prelievo</Label>
                                  <Input value={a.pointDescription || ""} onChange={e=>{const nl=[...inspectionData.prelieviAlimenti]; nl[i].pointDescription=e.target.value; setInspectionData({...inspectionData, prelieviAlimenti:nl});}} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner text-xs" />
                                </div>
                                <div className="space-y-2">
                                  <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Ora</Label>
                                  <Input type="time" value={a.time || ""} onChange={e=>{const nl=[...inspectionData.prelieviAlimenti]; nl[i].time=e.target.value; setInspectionData({...inspectionData, prelieviAlimenti:nl});}} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold" />
                                </div>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  </div>
                </ScrollArea>
              )}

              {reportStep === 4 && (
                <div className="h-full p-10 flex flex-col gap-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-2xl font-black uppercase tracking-tight text-slate-800">Relazione Tecnica e Note</h3>
                      <p className="text-xs text-muted-foreground font-medium uppercase mt-1">Usa l'IA per trasformare i tuoi appunti in un verbale professionale.</p>
                    </div>
                    <Button variant="outline" className="rounded-2xl font-black uppercase text-[11px] gap-2 h-12 px-6 bg-white shadow-lg hover:bg-primary/5 transition-all" onClick={()=>handleAiPopulate(reportNotes)} disabled={isSuggesting}>
                      {isSuggesting?<Loader2 className="h-4 w-4 animate-spin text-primary"/>:<Wand2 className="h-4 w-4 text-primary" />} Ottimizza con AI
                    </Button>
                  </div>
                  <Textarea placeholder="Scrivi qui i tuoi appunti, le prescrizioni tecniche o i chiarimenti forniti al cliente..." className="flex-1 text-lg p-10 border-none bg-white rounded-[3rem] shadow-2xl resize-none font-medium italic leading-relaxed" value={reportNotes || ""} onChange={e=>setReportNotes(e.target.value)} />
                </div>
              )}

              {reportStep === 5 && (
                <div className="h-full p-10 flex flex-col items-center justify-center space-y-10 animate-in fade-in duration-500 text-center">
                  <div className="p-5 bg-primary/10 rounded-[2rem] text-primary shadow-inner">
                    <PenTool className="h-14 w-14" />
                  </div>
                  <div>
                    <h3 className="text-3xl font-black tracking-tight text-slate-900">Sottoscrizione Digitale</h3>
                    <p className="text-muted-foreground font-medium mt-2">Scegli la modalità di firma per validare il sopralluogo tecnico.</p>
                  </div>
                  
                  <Card className="w-full max-w-lg p-10 rounded-[3rem] shadow-2xl border-none bg-white space-y-10">
                    <Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}>
                      <TabsList className="bg-slate-100 p-1.5 rounded-2xl w-full h-14">
                        <TabsTrigger value="grafica" className="flex-1 font-black text-xs uppercase rounded-xl">Firma Grafica</TabsTrigger>
                        <TabsTrigger value="otp" className="flex-1 font-black text-xs uppercase rounded-xl">OTP WhatsApp</TabsTrigger>
                        <TabsTrigger value="email_otp" className="flex-1 font-black text-xs uppercase rounded-xl">OTP Email</TabsTrigger>
                      </TabsList>
                    </Tabs>

                    {signatureMethod === 'grafica' ? (
                      <div className="space-y-6 flex flex-col items-center">
                        <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2.5rem] w-full h-[280px] overflow-hidden shadow-inner relative">
                          <canvas ref={canvasRef} width={500} height={280} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={stopDrawing} className="w-full h-full cursor-crosshair touch-none" />
                          {!hasSignature && <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 flex-col gap-2"><PenTool className="h-10 w-10" /><span className="text-[10px] font-black uppercase tracking-widest">Firma qui</span></div>}
                        </div>
                        <Button variant="ghost" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,280);setHasSignature(false);}} className="text-[10px] uppercase font-black text-destructive tracking-widest hover:bg-red-50">Pulisci Firma</Button>
                      </div>
                    ) : (
                      <div className="space-y-8">
                        {!otpSent ? (
                          <div className="space-y-6 text-left">
                            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 flex items-start gap-4">
                              <Info className="h-5 w-5 text-primary mt-0.5" />
                              <p className="text-xs font-medium text-slate-600 leading-relaxed">Verrà inviato un codice di 6 cifre per confermare la presa visione digitale del verbale.</p>
                            </div>
                            <Button className="w-full h-16 bg-primary text-white font-black rounded-2xl shadow-xl shadow-primary/20 text-lg uppercase tracking-tight" onClick={()=>handleSendOtp(signatureMethod)} disabled={isSendingMail}>
                              {isSendingMail && <Loader2 className="h-6 w-6 animate-spin mr-3" />} Invia Codice
                            </Button>
                          </div>
                        ) : (
                          <div className="space-y-6">
                            <Label className="text-[10px] uppercase font-black text-slate-400 tracking-widest">Inserisci Codice Ricevuto</Label>
                            <Input placeholder="••••••" className="h-20 text-center text-5xl font-black rounded-[2rem] tracking-[0.5em] shadow-inner bg-slate-50 border-none text-primary" value={enteredOtp || ""} onChange={e=>setEnteredOtp(e.target.value)} maxLength={6} />
                            {enteredOtp === randomOtp && <div className="text-green-600 font-black text-sm uppercase flex items-center justify-center gap-2"><CheckCircle2 className="h-5 w-5" /> Validato</div>}
                            <Button variant="link" size="sm" className="text-[11px] uppercase font-black text-slate-400" onClick={()=>setOtpSent(false)}><RotateCcw className="h-3 w-3 mr-1.5" /> Invia nuovo codice</Button>
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                </div>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" className="font-bold rounded-[1.5rem] h-12 px-10" onClick={() => reportStep > 1 ? setReportStep(reportStep - 1) : setIsReportWizardOpen(false)}>Indietro</Button>
              <Button onClick={() => reportStep < 5 ? setReportStep(reportStep + 1) : handleFinalizeReport()} disabled={reportStep === 5 && (signatureMethod === 'grafica' ? !hasSignature : enteredOtp !== randomOtp)} className="font-black px-14 rounded-[1.5rem] h-14 bg-primary text-white shadow-xl shadow-primary/20 gap-2 hover:scale-105 transition-all text-lg">
                {reportStep < 5 ? "Prosegui" : "Finalizza Verbale"} <ChevronRight className="h-6 w-6" />
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODALE GESTIONE SCADENZA */}
        <Dialog open={isManageModalOpen} onOpenChange={(open) => !open && setIsManageModalOpen(false)}>
          <DialogContent className="sm:max-w-[750px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4"><div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Settings2 className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Gestione Tecnica Scadenza</DialogTitle><p className="text-[10px] font-black uppercase text-primary mt-1">{selectedManageItem?.jobId} • {selectedManageItem?.clientName}</p></div></div>
            </DialogHeader>
            <ScrollArea className="max-h-[70vh]">
              <div className="p-8 space-y-8 bg-white">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 border-b pb-2 tracking-widest">Informazioni Operative</h4>
                    <div className="space-y-4">
                      <div className="space-y-1"><Label className="text-[10px] uppercase">Prestazione</Label><p className="font-bold text-slate-800 uppercase text-sm leading-tight">{selectedManageItem?.serviceName}</p></div>
                      {isAdminOrOffice ? (
                        <>
                          <div className="space-y-2"><Label className="text-[10px] uppercase text-slate-400">Data Scadenza</Label><Input type="date" value={editDeadline || ""} onChange={e=>setEditDeadline(e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" /></div>
                          <div className="space-y-2"><Label className="text-[10px] uppercase text-slate-400">Costo (€)</Label><Input type="number" value={editPrice || 0} onChange={e=>setEditPrice(e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black text-primary" /></div>
                          <div className="space-y-2">
                            <Label className="text-[10px] uppercase text-blue-600">Punto di Prelievo Suggerito</Label>
                            <Input value={editSuggestedPoint || ""} onChange={e=>setEditSuggestedPoint(e.target.value)} className="h-11 rounded-xl bg-blue-50/50 border-none shadow-inner font-medium" />
                          </div>
                        </>
                      ) : <div className="space-y-1"><Label className="text-[10px] uppercase">Data Prevista</Label><p className="font-black text-primary text-sm">{formatDisplayDate(selectedManageItem?.deadline)}</p></div>}
                    </div>
                  </div>
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 border-b pb-2 tracking-widest">Stato e Note</h4>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase text-slate-400">Stato Operativo</Label>
                        <Select value={newStatus} onValueChange={setNewStatus} disabled={!isAdminOrOffice}>
                          <SelectTrigger className="h-11 rounded-xl font-bold">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending" className="font-bold uppercase text-xs">In Attesa</SelectItem>
                            <SelectItem value="in_progress" className="font-bold uppercase text-xs">In Lavorazione</SelectItem>
                            <SelectItem value="completed" className="font-bold uppercase text-xs text-emerald-600">Eseguito</SelectItem>
                            <SelectItem value="not_renewed" className="font-bold uppercase text-xs text-destructive">Non Rinnovato</SelectItem>
                            <SelectItem value="suspended" className="font-bold uppercase text-xs text-orange-600">Sospeso</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2"><Label className="text-[10px] uppercase font-black text-slate-400">Note / Istruzioni</Label><Textarea disabled={!isAdminOrOffice} value={editNotes || ""} onChange={e=>setEditNotes(e.target.value)} placeholder="Annotazioni..." className="min-h-[120px] bg-slate-50 border-none shadow-inner rounded-xl" /></div>
                    </div>
                  </div>
                </div>
                {selectedManageItem?.traineeDetails && (
                  <div className="space-y-4 pt-4 border-t border-dashed">
                    <h4 className="text-[10px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><Users className="h-3 w-3" /> Dati Anagrafici Corsista</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-6 rounded-[2rem] border border-slate-100 shadow-inner">
                      <div className="space-y-1"><Label className="text-[9px] uppercase text-muted-foreground font-black tracking-widest">Nominativo</Label><p className="text-sm font-black uppercase text-slate-800">{selectedManageItem.traineeDetails.name}</p></div>
                      <div className="space-y-1"><Label className="text-[9px] uppercase text-muted-foreground font-black tracking-widest">Mansione</Label><p className="text-xs font-bold uppercase text-slate-600">{selectedManageItem.traineeDetails.jobRole || 'N/D'}</p></div>
                      <div className="space-y-1"><Label className="text-[9px] uppercase text-muted-foreground font-black tracking-widest">Luogo e Data Nascita</Label><p className="text-xs font-medium uppercase text-slate-600">{selectedManageItem.traineeDetails.birthPlace || 'N/D'} • {selectedManageItem.traineeDetails.birthDate ? formatDisplayDate(selectedManageItem.traineeDetails.birthDate) : 'N/D'}</p></div>
                      <div className="space-y-1"><Label className="text-[9px] uppercase text-muted-foreground font-black tracking-widest">Contatti</Label><div className="flex flex-col gap-1 mt-1">{selectedManageItem.traineeDetails.email && (<span className="text-[10px] font-medium flex items-center gap-1.5 text-primary lowercase"><Mail className="h-3 w-3" /> {selectedManageItem.traineeDetails.email}</span>)}{selectedManageItem.traineeDetails.phone && (<span className="text-[10px] font-medium flex items-center gap-1.5 text-slate-600"><Phone className="h-3 w-3" /> {selectedManageItem.traineeDetails.phone}</span>)}</div></div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between shrink-0"><Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={()=>setIsManageModalOpen(false)}>Chiudi</Button>{isAdminOrOffice && <Button onClick={handleSaveManagement} className="font-black px-12 rounded-xl h-14 bg-primary text-white shadow-lg shadow-primary/20">Salva Modifiche</Button>}</DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Motivazione Sospensione */}
        <Dialog open={isSuspensionModalOpen} onOpenChange={setIsSuspensionModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 bg-amber-50 border-b border-amber-100">
              <div className="flex items-center gap-4"><div className="p-3 bg-amber-100 text-amber-600 rounded-2xl shadow-sm"><AlertTriangle className="h-8 w-8" /></div><div><DialogTitle className="text-xl font-black text-amber-900">Motivazione Blocco</DialogTitle></div></div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Descrivi l'impedimento tecnico *</Label>
                <Textarea placeholder="Indica il motivo per cui la riga deve essere sospesa..." className="min-h-[150px] rounded-2xl border-slate-200 bg-slate-50 font-medium" value={suspensionReason || ""} onChange={e=>setSuspensionReason(e.target.value)} />
              </div>
            </div>
            <DialogFooter className="p-8 bg-slate-50 border-t flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={()=>{setIsSuspensionModalOpen(false); setTargetSuspensionItem(null);}} className="font-black">Annulla</Button>
              <Button onClick={handleConfirmSuspension} disabled={!suspensionReason.trim()} className="bg-amber-600 hover:bg-amber-700 text-white font-black px-10 rounded-xl shadow-lg h-12">Conferma Sospensione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Risoluzione Sospensione */}
        <Dialog open={isResolveModalOpen} onOpenChange={setIsResolveModalOpen}>
          <DialogContent className="sm:max-w-[650px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-green-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg"><PlayCircle className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black">Risolvi Sospensione</DialogTitle><p className="text-[10px] font-black uppercase text-green-600 mt-1">Sblocco Pratica {targetResolveItem?.jobId}</p></div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3"><Label className="text-[10px] font-black uppercase">Relazione di Sblocco *</Label><Textarea placeholder="Descrivi la risoluzione e le indicazioni per la ripresa dei lavori..." className="min-h-[150px] rounded-2xl bg-slate-50 border-none shadow-inner p-4 font-medium" value={resolveMessage || ""} onChange={e => setResolveMessage(e.target.value)} /></div>
              <div className="space-y-4">
                <div className="flex items-center justify-between"><Label className="text-[10px] font-black uppercase">Documentazione Integrativa</Label><Button variant="outline" size="sm" className="h-8 rounded-lg font-black text-[9px] uppercase gap-2" onClick={() => resolutionFileInputRef.current?.click()}><Upload className="h-3 w-3" /> Aggiungi File</Button><input type="file" multiple className="hidden" ref={resolutionFileInputRef} onChange={handleResolveFileChange} /></div>
                <div className="grid grid-cols-1 gap-2">
                  {resolveFiles.map((f, i) => (<div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border group"><div className="flex items-center gap-3"><FileText className="h-4 w-4 text-primary" /><div className="flex flex-col"><span className="text-xs font-bold truncate max-w-[200px]">{f.name}</span><span className="text-[9px] font-black text-slate-400">{f.size}</span></div></div><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setResolveFiles(prev => prev.filter((_, idx) => idx !== i))}><Trash2 className="h-3.5 w-3.5" /></Button></div>))}
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" className="font-bold h-12 px-8" onClick={() => setIsResolveModalOpen(false)}>Annulla</Button><Button onClick={handleConfirmResolution} disabled={!resolveMessage.trim() || isResolving} className="font-black px-12 h-14 bg-green-600 text-white shadow-lg gap-2">{isResolving ? <Loader2 className="h-5 w-5 animate-spin" /> : <PlayCircle className="h-5 w-5" />} Conferma Sblocco</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODALE VISUALIZZAZIONE CONTRATTO */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div><DialogTitle className="text-2xl font-black tracking-tight">{selectedViewContract?.id}</DialogTitle><p className="font-bold text-[10px] uppercase text-primary mt-1 tracking-widest">Dettaglio Pratica Contrattuale</p></div>
                </div>
                <div className="flex gap-3"><Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintContract}><Printer className="h-4 w-4" /> Stampa Contratto</Button><Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px] flex items-center shadow-sm", selectedViewContract?.status === 'active' ? "bg-green-600" : "bg-slate-400")}>{selectedViewContract?.status}</Badge></div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <Tabs defaultValue="info" className="flex-1 flex flex-col min-h-0">
                <div className="px-8 border-b bg-white"><TabsList className="bg-transparent border-none p-0 h-14"><TabsTrigger value="info" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Informazioni Operative</TabsTrigger><TabsTrigger value="preview" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Anteprima Documento</TabsTrigger></TabsList></div>
                <TabsContent value="info" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0"><ScrollArea className="flex-1"><div className="p-10 max-w-4xl mx-auto space-y-10 pb-20"><div className="grid grid-cols-1 md:grid-cols-2 gap-8"><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><Building2 className="h-3 w-3" /> Anagrafica Cliente</h4><div><p className="font-black text-lg text-slate-800 uppercase">{selectedViewClient?.name}</p><p className="text-[10px] font-bold text-slate-500 uppercase">{selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p></div></Card><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline Pratica</h4><div className="grid grid-cols-1 gap-4"><div><p className="text-[9px] font-black text-slate-400 uppercase">Data di Stipula</p><p className="font-bold text-xs">{selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p></div><div><p className="text-[9px] font-black text-slate-400 uppercase">Creato Da</p><p className="font-bold text-xs uppercase text-primary">{users.find(u=>u.id===selectedViewContract?.createdBy)?.name}</p></div></div></Card></div><div className="space-y-6"><h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 px-2"><Layers className="h-4 w-4 text-primary" /> Prestazioni e Partecipanti</h4>{selectedViewContract?.items?.map((item, idx) => (<Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden"><div className="p-6 bg-slate-50/50 flex items-center justify-between border-b"><div><p className="font-black text-sm text-slate-800 uppercase">{item.name}</p><p className="text-[9px] font-bold text-muted-foreground uppercase">Quantità: {item.qty} • Prezzo: €{item.price.toLocaleString('it-IT')}</p></div><Badge variant="outline" className="font-black text-[9px] uppercase">{item.status}</Badge></div>{item.trainees && item.trainees.length > 0 && (<div className="p-6 space-y-4"><p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Elenco Corsisti ({item.trainees.length})</p><div className="grid grid-cols-1 md:grid-cols-2 gap-3">{item.trainees.map((t, tIdx) => (
                    <div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-1 border border-slate-100">
                      <div className="flex items-center justify-between">
                        <span className="font-black text-xs text-slate-700 uppercase">{t.name}</span>
                        {t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[9px] font-bold text-slate-500 uppercase"><span>Mansione: {t.jobRole || 'N/D'}</span><span className="text-right">{t.birthPlace}, {t.birthDate ? formatDisplayDate(t.birthDate) : '—'}</span></div>
                    </div>))}</div></div>)}</Card>))}</div>
                    {/* Sezione Integrazioni e Risoluzioni */}
                    <div className="space-y-6 pt-6">
                      <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 px-2"><MessageCircle className="h-4 w-4 text-blue-600" /> Storico Comunicazioni</h4>
                      
                      {selectedViewContract?.integrations && selectedViewContract.integrations.length > 0 && (
                        <div className="space-y-3">
                          <p className="text-[9px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2 px-2"><RefreshCw className="h-3 w-3" /> Integrazioni Consulente</p>
                          {selectedViewContract.integrations.map((int) => (
                            <div key={int.id} className="p-4 bg-blue-50/30 rounded-2xl border border-blue-100/50 space-y-2 relative group/int">
                              <div className="flex justify-between items-center">
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-black text-blue-700 uppercase">{int.authorName}</span>
                                  <span className="text-[8px] font-bold text-slate-400">{int.createdAt}</span>
                                </div>
                                {isAdminOrOffice && (
                                  <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive opacity-0 group-hover/int:opacity-100 transition-opacity" onClick={() => handleDeleteIntegration(selectedViewContract.id, int.id)}>
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                )}
                              </div>
                              <p className="text-xs font-medium text-slate-700 italic">"{int.message}"</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {selectedViewContract?.resolutions && selectedViewContract.resolutions.length > 0 && (
                        <div className="space-y-3">
                          <p className="text-[9px] font-black uppercase text-green-600 tracking-widest flex items-center gap-2 px-2"><ShieldCheck className="h-3 w-3" /> Storico Risoluzioni Sospensioni</p>
                          {selectedViewContract.resolutions.map((res) => (
                            <div key={res.id} className="p-4 bg-green-50/30 rounded-2xl border border-green-100/50 space-y-2 relative group/res">
                              <div className="flex justify-between items-center">
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-black text-green-700 uppercase">{res.authorName}</span>
                                  <span className="text-[8px] font-bold text-slate-400">{res.createdAt}</span>
                                </div>
                                {isAdminOrOffice && (
                                  <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive opacity-0 group-hover/res:opacity-100 transition-opacity" onClick={() => handleDeleteResolution(selectedViewContract.id, res.id)}>
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                )}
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
                    </div>
                  </div></ScrollArea></TabsContent>
                <TabsContent value="preview" className="flex-1 overflow-hidden m-0 p-0 bg-slate-200/50 data-[state=active]:flex data-[state=active]:flex-col min-h-0"><ScrollArea className="flex-1 w-full"><div className="p-10 flex flex-col items-center pb-20"><div id="contract-graphical-view" className="w-full max-w-[210mm] bg-white shadow-2xl p-[10mm] min-h-[297mm] text-slate-800 flex flex-col font-serif relative box-border"><div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10"><div className="space-y-2">{companySettings.logoUrl && <img src={companySettings.logoUrl} alt="Logo" width="160" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings.name}</h2><div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">Sede Legale: {companySettings.legalAddress}, {companySettings.city} ({companySettings.province})<br />P.IVA {companySettings.vatNumber} - Numero Verde {companySettings.phone}<br />Email: {companySettings.email} - Web: {companySettings.website}</div></div><div className="text-right space-y-1"><h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Contratto Servizi</h1><p className="text-sm font-black text-primary uppercase tracking-widest">Protocollo: {selectedViewContract?.id}</p><p className="text-[10px] font-bold text-slate-400">Data Sottoscrizione: {selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p></div></div><div className="grid grid-cols-2 gap-12 mb-12"><div className="space-y-3"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3><div className="space-y-1"><p className="text-lg font-black text-slate-800 uppercase">{selectedViewClient?.name}</p><p className="text-[10px] font-medium text-slate-600">Sede Operativa: {selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p><p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {selectedViewClient?.vatNumber}</p></div></div><div className="space-y-3 text-right"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Incaricato</h3>{(() => { const creator = users.find(u => u.id === selectedViewContract?.createdBy); return (<><p className="text-sm font-black text-slate-800 uppercase">{creator?.name}</p><p className="text-[10px] font-medium text-slate-500 mt-1">{companySettings.name}</p></>); })()}</div></div><div className="space-y-6 mb-12"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Oggetto della Commissione</h3><div className="border rounded-xl overflow-hidden shadow-sm"><table style={{ width: '100%', borderCollapse: 'collapse' }}><thead style={{ background: '#f8fafc' }}><tr><th style={{ textAlign: 'left', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>Descrizione Servizio</th><th style={{ textAlign: 'center', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>Qtà</th><th style={{ textAlign: 'right', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>IVA %</th><th style={{ textAlign: 'right', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>Prezzo Un.</th><th style={{ textAlign: 'right', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>Totale Riga</th></tr></thead><tbody>{selectedViewContract?.items?.map((item, idx) => { const billableQty = item.trainees && item.trainees.length > 0 ? item.trainees.filter(t => !t.isFree).length : item.qty; const adjType = selectedViewContract.adjustmentType || 'none'; const adjPerc = selectedViewContract.adjustmentPercentage || 0; const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1); const itemTaxable = (item.price * billableQty) * adjFactor; return (<tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}><td style={{ padding: '12px', fontSize: '11px', fontWeight: 'bold' }}>{item.name}</td><td style={{ padding: '12px', fontSize: '11px', textAlign: 'center' }}>{item.qty}</td><td style={{ padding: '12px', fontSize: '11px', textAlign: 'right' }}>{item.taxRate ?? 22}%</td><td style={{ padding: '12px', fontSize: '11px', textAlign: 'right' }}>€{item.price.toLocaleString('it-IT')}</td><td style={{ padding: '12px', fontSize: '11px', textAlign: 'right', fontWeight: 'bold', color: '#456BB8' }}>€{itemTaxable.toLocaleString('it-IT')}</td></tr>); })}</tbody></table></div></div><div className="grid grid-cols-2 gap-8 mb-16" style={{ pageBreakInside: 'avoid' }}><div className="space-y-4"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Modalità di Pagamento</h3><div className="p-4 bg-slate-50 rounded-xl border border-slate-200 shadow-inner"><p className="text-[10px] font-black uppercase text-slate-700">{selectedViewContract?.paymentMethod?.replace('_', ' ')}</p>{selectedViewContract?.paymentMethod === 'bonifico' && (<div className="mt-2 space-y-1"><p className="text-[9px] text-slate-500 font-bold uppercase">Coordinate Bancarie {companySettings.name}</p><p className="text-xs font-mono font-bold text-primary">{companySettings.iban}</p></div>)}</div></div><div className="space-y-2 bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-inner h-fit self-end"><div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest"><span>Imponibile Lordo</span><span>€{selectedViewContract?.value?.toLocaleString('it-IT')}</span></div><div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest"><span>IVA Totale</span><span>{(() => { const adjType = selectedViewContract?.adjustmentType || 'none'; const adjPerc = selectedViewContract?.adjustmentPercentage || 0; const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1); const vats = (selectedViewContract?.items || []).reduce((acc, it) => { const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : it.qty; const itemTaxable = (it.price * billableCount) * adjFactor; return acc + (itemTaxable * (it.taxRate ?? 22) / 100); }, 0); return `€${vats.toLocaleString('it-IT')}`; })()}</span></div><div className="h-px bg-slate-200 my-2"></div><div className="flex justify-between text-lg font-black text-primary"><span>TOTALE CONTRATTO</span><span>{(() => { const taxable = selectedViewContract?.value || 0; const adjType = selectedViewContract?.adjustmentType || 'none'; const adjPerc = selectedViewContract?.adjustmentPercentage || 0; const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1); const vats = (selectedViewContract?.items || []).reduce((acc, it) => { const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : it.qty; const itemTaxable = (it.price * billableCount) * adjFactor; return acc + (itemTaxable * (it.taxRate ?? 22) / 100); }, 0); return `€${(taxable + vats).toLocaleString('it-IT')}`; })()}</span></div></div></div><div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200"><div className="flex-1"><p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest text-center">Il Committente (Sottoscrizione Digitale)</p>{selectedViewContract?.signature?.data && <img src={selectedViewContract.signature.data} alt="Firma" className="h-16 object-contain" />}{selectedViewContract?.signature?.method === 'otp' && (<div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center gap-2"><CheckCircle className="h-3 w-3" /> Validato tramite OTP WhatsApp il {selectedViewContract.signature.otpDetails?.timestamp && format(parseISO(selectedViewContract.signature.otpDetails.timestamp), 'dd-MM-yyyy HH:mm')}</div>)}{selectedViewContract?.signature?.method === 'email_otp' && (<div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center gap-2"><CheckCircle className="h-3 w-3" /> Validato tramite OTP Email il {selectedViewContract.signature.otpDetails?.timestamp && format(parseISO(selectedViewContract.signature.otpDetails.timestamp), 'dd-MM-yyyy HH:mm')}</div>)}</div><div className="flex-1 text-right"><p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">Per Accettazione {companySettings.name}</p><p className="text-sm font-black text-slate-800 uppercase">{users.find(u => u.id === selectedViewContract?.createdBy)?.name}</p></div></div>{selectedViewContract?.items?.some(i => i.trainees && i.trainees.length > 0) && (<div className="mt-20 pt-20 border-t-2 border-slate-100 page-break-before"><div className="flex justify-between items-center mb-8"><h2 className="text-xl font-black uppercase text-slate-900 tracking-tight">Allegato A: Elenco Partecipanti</h2><Badge variant="outline" className="font-bold">Contratto: {selectedViewContract.id}</Badge></div><p className="text-[10px] text-slate-500 mb-6 font-medium italic">Il presente allegato costituisce parte integrante della commissione di servizio sopra identificata.</p>{selectedViewContract.items.filter(i => i.trainees && i.trainees.length > 0).map((item, sIdx) => (<div key={sIdx} className="mb-10 space-y-4" style={{ pageBreakInside: 'avoid' }}><div className="p-3 bg-slate-50 border-l-4 border-primary"><p className="text-[9px] font-black uppercase text-primary">Servizio Formativo</p><p className="text-sm font-black text-slate-800 uppercase">{item.name}</p></div><Table className="border rounded-xl"><TableHeader className="bg-slate-100"><TableRow><TableHead className="font-black text-[8px] uppercase">Nominativo</TableHead><TableHead className="font-black text-[8px] uppercase">Tipo</TableHead><TableHead className="font-black text-[8px] uppercase">Luogo e Data Nascita</TableHead><TableHead className="font-black text-[8px] uppercase">Mansione</TableHead><TableHead className="font-black text-[8px] uppercase">Contatti</TableHead></TableRow></TableHeader><TableBody>{item.trainees?.map((t, tIdx) => (<TableRow key={tIdx} className="border-b border-slate-100"><TableCell className="font-black text-[10px] uppercase py-3">{t.name} {t.isFree && <span className="ml-2 text-[7px] text-green-600">(OMAGGIO)</span>}</TableCell><TableCell><Badge variant="outline" className="w-fit text-[7px] font-black uppercase">{t.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge></TableCell><TableCell className="text-[9px] font-medium text-slate-600 uppercase">{t.birthPlace}, {t.birthDate ? formatDisplayDate(t.birthDate) : '—'}</TableCell><TableCell className="text-[9px] font-bold text-slate-700 uppercase">{t.jobRole}</TableCell><TableCell><div className="flex flex-col text-[8px] text-slate-500 gap-0.5"><span className="flex items-center gap-1 lowercase"><Mail className="h-2.5 w-2.5" /> {t.email}</span><span className="flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {t.phone}</span></div></TableCell></TableRow>))}</TableBody></Table></div>))}</div>)}</div></div><ScrollBar orientation="vertical" /></ScrollArea></TabsContent>
              </Tabs>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal Selezione Corsisti */}
        <Dialog open={isTraineeSelectionModalOpen} onOpenChange={(open) => { setIsTraineeSelectionModalOpen(open); if(!open) setSelectedTraineesForImport([]); }}>
          <DialogContent className="sm:max-w-[600px] h-[80vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0"><div className="flex items-center gap-4"><div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><Import className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Copia Corsisti</DialogTitle></div></div></DialogHeader>
            <div className="flex-1 overflow-y-auto p-8"><div className="space-y-4">
              {availableSelectionTrainees.map((entry) => (
                <div key={entry.id} className={cn("flex items-center space-x-3 p-3 rounded-xl border cursor-pointer", selectedTraineesForImport.some(st => st.trainee.name === entry.trainee.name) ? "border-blue-600 bg-blue-50" : "bg-white")} onClick={() => { const isSelected = selectedTraineesForImport.some(st => st.trainee.name === entry.trainee.name); if (isSelected) setSelectedTraineesForImport(prev => prev.filter(st => st.trainee.name !== entry.trainee.name)); else setSelectedTraineesForImport(prev => [...prev, entry]); }}>
                  <Checkbox checked={selectedTraineesForImport.some(st => st.trainee.name === entry.trainee.name)} /><div className="flex flex-col"><span className="text-xs font-black uppercase">{entry.trainee.name}</span><span className="text-[9px] font-bold text-muted-foreground uppercase">{entry.source}</span></div>
                </div>
              ))}
            </div></div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between shrink-0"><Button variant="ghost" onClick={() => setIsTraineeSelectionModalOpen(false)}>Annulla</Button><Button onClick={handleConfirmTraineeSelection} className="bg-blue-600 text-white font-black px-10 h-12 rounded-xl">Conferma Selezione</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Preview Verbale */}
        <Dialog open={!!viewingReport} onOpenChange={(open) => !open && setViewingReport(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><ClipboardCheck className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">{viewingReport?.id}</DialogTitle>
                  <p className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Verbale Ispezione Tecnica</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={() => viewingReport && downloadPdf('inspection-report-pdf', `Verbale_${viewingReport.id}.pdf`)} disabled={isExporting}>
                  {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Esporta PDF
                </Button>
                <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintReport}>
                  <Printer className="h-4 w-4" /> Stampa
                </Button>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-100/50">
              <div className="p-10 flex flex-col items-center pb-20">
                <div id="inspection-report-pdf" className="w-full max-w-[210mm] bg-white shadow-2xl p-[15mm] min-h-[297mm] border border-slate-200 relative rounded-lg text-slate-800 box-border font-serif">
                  <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                  <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                    <div className="space-y-2">
                      {companySettings.logoUrl && <img src={companySettings.logoUrl} alt="Logo" width="140" className="mb-4 object-contain" />}
                      <h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings.name}</h2>
                      <p className="text-[10px] font-bold leading-relaxed text-slate-500 max-w-[250px]">{companySettings.legalAddress} {companySettings.zip} {companySettings.city} ({companySettings.province})<br />P.IVA {companySettings.vatNumber} - Numero Verde {companySettings.phone}</p>
                    </div>
                    <div className="text-right space-y-1">
                      <h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900 leading-none">Verbale Ispezione</h1>
                      <p className="text-sm font-black text-primary mt-4">Protocollo: {viewingReport?.id}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Data Sopralluogo: {formatDisplayDate(viewingReport?.date)}</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-12 mb-12">
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Azienda Ispezionata</h3>
                      <div>
                        <p className="text-lg font-black text-slate-800 uppercase leading-tight">{selectedClient.name}</p>
                        <p className="text-xs text-slate-500 font-medium uppercase mt-1">{selectedClient.address}, {selectedClient.city} ({selectedClient.province})</p>
                      </div>
                    </div>
                    <div className="space-y-3 text-right">
                      <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Incaricato Tecnico</h3>
                      <p className="text-sm font-black text-slate-800 uppercase">{users.find(u => u.id === viewingReport?.inspectorId)?.name}</p>
                      <p className="text-[10px] font-medium text-slate-400 uppercase">{companySettings.name}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-8 mb-12">
                    <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Esiti della Verifica Ispettiva</h3>
                    <div className="grid gap-3">
                      {viewingReport?.inspectionData?.checklist.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100" style={{pageBreakInside: 'avoid'}}>
                          <div className="flex-1 pr-4">
                            <span className="text-xs font-bold text-slate-700 uppercase leading-tight">{item.label}</span>
                            {item.notes && <p className="text-[10px] text-slate-400 mt-1 italic">"{item.notes}"</p>}
                          </div>
                          <Badge variant={item.status === 'conforme' ? 'default' : 'destructive'} className="uppercase text-[8px] font-black h-5 px-2">
                            {item.status === 'conforme' ? 'CONFORME' : 'NON CONFORME'}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>

                  {viewingReport?.inspectionData && (
                    <div className="space-y-8 mb-12">
                      <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Campionamenti e Prelievi Effettuati</h3>
                      <div className="grid gap-8">
                        {viewingReport.inspectionData.tamponi?.length > 0 && (
                          <div className="space-y-3" style={{pageBreakInside: 'avoid'}}>
                            <p className="text-[9px] font-black uppercase text-slate-400 tracking-[0.1em] flex items-center gap-2">
                              <FlaskConical className="h-3.5 w-3.5" /> Tamponi Ambientali
                            </p>
                            <Table className="border rounded-xl overflow-hidden">
                              <TableHeader className="bg-slate-50">
                                <TableRow>
                                  <TableHead className="text-[9px] font-black uppercase py-4">Protocollo Analisi</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase">Punto di Prelievo</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase text-right pr-6">Ora</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {viewingReport.inspectionData.tamponi.map((t, i) => (
                                  <TableRow key={i} className="border-b border-slate-50">
                                    <TableCell className="text-[10px] font-bold text-primary uppercase py-3">{t.analysisName}</TableCell>
                                    <TableCell className="text-[10px] font-medium uppercase text-slate-600">{t.pointDescription}</TableCell>
                                    <TableCell className="text-[10px] font-black text-right pr-6">{t.time}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}

                        {viewingReport.inspectionData.prelieviAcqua?.length > 0 && (
                          <div className="space-y-3" style={{pageBreakInside: 'avoid'}}>
                            <p className="text-[9px] font-black uppercase text-blue-500 tracking-[0.1em] flex items-center gap-2">
                              <Droplets className="h-3.5 w-3.5" /> Prelievi Acqua
                            </p>
                            <Table className="border rounded-xl overflow-hidden">
                              <TableHeader className="bg-blue-50/50">
                                <TableRow>
                                  <TableHead className="text-[9px] font-black uppercase py-4">Protocollo Analisi</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase">Punto di Prelievo</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase text-center">Temp.</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase text-right pr-6">Ora</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {viewingReport.inspectionData.prelieviAcqua.map((w, i) => (
                                  <TableRow key={i} className="border-b border-slate-50">
                                    <TableCell className="text-[10px] font-bold text-blue-700 uppercase py-3">{w.analysisName}</TableCell>
                                    <TableCell className="text-[10px] font-medium uppercase text-slate-600">{w.pointDescription}</TableCell>
                                    <TableCell className="text-[10px] font-black text-center text-blue-600">{w.temperature}&deg;C</TableCell>
                                    <TableCell className="text-[10px] font-black text-right pr-6">{w.time}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}

                        {viewingReport.inspectionData.prelieviAlimenti?.length > 0 && (
                          <div className="space-y-3" style={{pageBreakInside: 'avoid'}}>
                            <p className="text-[9px] font-black uppercase text-orange-500 tracking-[0.1em] flex items-center gap-2">
                              <Pizza className="h-3.5 w-3.5" /> Prelievi Matrici Alimentari
                            </p>
                            <Table className="border rounded-xl overflow-hidden">
                              <TableHeader className="bg-orange-50/50">
                                <TableRow>
                                  <TableHead className="text-[9px] font-black uppercase py-4">Protocollo Analisi</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase">Punto di Prelievo</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase text-right pr-6">Ora</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {viewingReport.inspectionData.prelieviAlimenti.map((a, i) => (
                                  <TableRow key={i} className="border-b border-slate-50">
                                    <TableCell className="text-[10px] font-bold text-orange-700 uppercase py-3">{a.analysisName}</TableCell>
                                    <TableCell className="text-[10px] font-medium uppercase text-slate-600">{a.pointDescription}</TableCell>
                                    <TableCell className="text-[10px] font-black text-right pr-6">{a.time}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="space-y-4 mb-12" style={{pageBreakInside: 'avoid'}}>
                    <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Relazione Tecnica e Prescrizioni</h3>
                    <div className="text-xs font-medium leading-relaxed text-slate-600 whitespace-pre-wrap p-8 bg-slate-50 rounded-2xl border border-slate-100 italic shadow-inner">
                      {viewingReport?.content || "Nessuna nota tecnica inserita nel verbale."}
                    </div>
                  </div>
                  
                  <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200" style={{pageBreakInside: 'avoid'}}>
                    <div className="flex-1">
                      <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest text-center">Firma per presa visione del Committente</p>
                      <div className="flex flex-col items-center">
                        {viewingReport?.signature?.data && <img src={viewingReport.signature.data} alt="Firma" className="h-20 object-contain" />}
                        {viewingReport?.signature?.method === 'otp' && (
                          <div className="text-[9px] font-black text-green-600 italic p-4 bg-green-50 rounded-2xl border border-green-100 shadow-sm flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 shrink-0" /> 
                            Validato tramite OTP WhatsApp il {viewingReport.signature.otpDetails?.timestamp && format(parseISO(viewingReport.signature.otpDetails.timestamp), 'dd-MM-yyyy HH:mm')}
                          </div>
                        )}
                        {viewingReport?.signature?.method === 'email_otp' && (
                          <div className="text-[9px] font-black text-green-600 italic p-4 bg-green-50 rounded-2xl border border-green-100 shadow-sm flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 shrink-0" /> 
                            Validato tramite OTP Email il {viewingReport.signature.otpDetails?.timestamp && format(parseISO(viewingReport.signature.otpDetails.timestamp), 'dd-MM-yyyy HH:mm')}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex-1 text-right">
                      <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">L'Incaricato Tecnico {companySettings.name}</p>
                      <p className="text-sm font-black text-slate-800 uppercase">{users.find(u => u.id === viewingReport?.inspectorId)?.name}</p>
                      <p className="text-[10px] font-bold text-slate-400 mt-1 italic">Generato digitalmente da Vinsystem 2.0 AI</p>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0 flex justify-end">
              <Button variant="outline" className="font-black rounded-2xl px-12 h-12 uppercase text-[10px] tracking-widest shadow-sm bg-white" onClick={() => setViewingReport(null)}>Chiudi Anteprima</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Richiesta Rettifica Scadenza */}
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

        {/* Modal Selezione Piano di Lavoro */}
        <Dialog open={!!itemToPlan} onOpenChange={(open) => !open && setItemToPlan(null)}>
          <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-purple-50/50"><div className="flex items-center gap-4"><div className="p-3 bg-purple-600 text-white rounded-2xl shadow-lg"><CalendarPlus className="h-8 w-8" /></div><div><DialogTitle className="text-xl font-black">Pianifica Intervento</DialogTitle><p className="text-[10px] font-bold uppercase text-purple-600 mt-1">Seleziona il piano di destinazione</p></div></div></DialogHeader>
            <div className="p-8 space-y-4 bg-white max-h-[60vh] overflow-y-auto">
              {activePlans.length > 0 ? (
                <div className="grid gap-3">
                  {activePlans.map(plan => (
                    <Button key={plan.id} variant="outline" className="justify-between h-auto py-4 rounded-2xl px-5 border-slate-100 hover:border-purple-600 hover:bg-purple-50 group text-left" onClick={() => handleAddToPlan(plan.id)}>
                      <div className="flex flex-col min-w-0 pr-4"><span className="font-black text-xs uppercase text-slate-800 group-hover:text-purple-700 truncate">{plan.title}</span><span className="text-[9px] font-bold text-muted-foreground uppercase mt-1">{plan.startDate} — {plan.endDate}</span></div>
                      <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-purple-600 transition-all shrink-0" />
                    </Button>
                  ))}
                </div>
              ) : <div className="text-center py-10 space-y-4"><div className="p-4 bg-slate-50 rounded-full w-fit mx-auto"><CalendarRange className="h-8 w-8 text-slate-200" /></div><p className="text-xs font-bold text-slate-400 uppercase px-6 leading-relaxed">Nessun piano di lavoro attivo trovato.</p></div>}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-center shrink-0"><Button variant="ghost" onClick={() => setItemToPlan(null)} className="font-black text-xs uppercase rounded-xl h-10 px-8">Annulla</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*,.pdf" onChange={handleTraineeAiScan} />
        <input type="file" className="hidden" ref={traineeExcelInputRef} accept=".xlsx,.xls" onChange={(e) => targetTraineeItemIdx !== null && handleTraineeExcelImport(e, targetTraineeItemIdx)} />
        <input type="file" className="hidden" ref={attachmentInputRef} onChange={handleUploadAttachment} />
      </div>
    </DashboardLayout>
  );

  async function handleAiPopulate(notes: string) {
    if (!notes) return;
    setIsSuggesting(true);
    try { const res = await populateInspectionReport({ reportDetails: notes }); setReportNotes(res.populatedReport); }
    catch (e) { toast({ title: "Errore AI", variant: "destructive" }); }
    finally { setIsSuggesting(false); }
  }
}

function DocumentSection({ section, formData, selectedClient, isUploading, setIsUploading, handleInputChange, updateClient, toast, newHaccpCategory, setNewHaccpCategory, newSafetyCategory, setNewSafetyCategory, haccpDocInputRef, safetyDocInputRef, storage }: any) {
  const isHaccp = section === 'haccp';
  const categoriesList = isHaccp ? HACCP_CATEGORIES : SAFETY_CATEGORIES;
  const currentCategory = isHaccp ? newHaccpCategory : newSafetyCategory;
  const setCategory = isHaccp ? setNewHaccpCategory : setNewSafetyCategory;
  const inputRef = isHaccp ? haccpDocInputRef : safetyDocInputRef;
  
  const [expiryDate, setExpiryDate] = useState<string>("");
  const [hasNoExpiry, setHasNoExpiry] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>("");

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedClient) return;
    setIsUploading(true);
    try {
      const category = isHaccp ? newHaccpCategory : newSafetyCategory;
      const path = `clients/${selectedClient.id}/${section}/${Date.now()}_${file.name}`;
      const url = await uploadFileToStorage(storage, file, path);
      const newDoc: ClientDocument = { 
        id: `DOC-${Date.now()}`, 
        name: file.name, 
        size: (file.size / 1024).toFixed(1) + " KB", 
        url, 
        uploadedAt: format(new Date(), 'dd-MM-yyyy HH:mm'), 
        category, 
        section,
        expiryDate: hasNoExpiry ? undefined : expiryDate,
        hasNoExpiry
      };
      const updatedDocs = [...(formData.documents || []), newDoc];
      handleInputChange('documents', updatedDocs);
      updateClient(selectedClient.id, { documents: updatedDocs });
      toast({ title: "Documento Caricato" });
      setExpiryDate("");
      setHasNoExpiry(false);
    } catch (err) { toast({ title: "Errore Caricamento", variant: "destructive" }); }
    finally { setIsUploading(false); }
  };

  const today = startOfDay(new Date());

  const filteredDocs = useMemo(() => {
    const docs = (formData.documents || []).filter((d: any) => d.section === section);
    if (!searchTerm.trim()) return docs;
    return docs.filter((d: any) => d.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [formData.documents, section, searchTerm]);

  return (
    <div className="space-y-8">
      <Card className="p-8 border-none bg-white shadow-sm rounded-[2.5rem]">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-end">
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase text-slate-400">1. Tipo Documento</Label>
            <Select value={currentCategory} onValueChange={setCategory}>
              <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold uppercase text-[10px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categoriesList.map(cat => <SelectItem key={cat} value={cat} className="font-bold uppercase text-[10px]">{cat}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase text-slate-400">2. Scadenza</Label>
            <div className="flex flex-col gap-2">
              <Input 
                type="date" 
                disabled={hasNoExpiry} 
                value={expiryDate || ""} 
                onChange={e => setExpiryDate(e.target.value)} 
                className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" 
              />
              <div className="flex items-center space-x-2 px-1">
                <Checkbox id="no-expiry" checked={hasNoExpiry} onCheckedChange={(v) => setHasNoExpiry(!!v)} />
                <Label htmlFor="no-expiry" className="text-[9px] font-black uppercase cursor-pointer text-slate-500">Documento senza scadenza</Label>
              </div>
            </div>
          </div>

          <div className="space-y-2 lg:col-span-2">
            <Label className="text-[10px] font-black uppercase text-slate-400">3. File PDF</Label>
            <Button variant="outline" className="w-full h-11 border-dashed border-2 rounded-xl gap-2 font-black text-[11px] uppercase border-primary/30 text-primary hover:bg-primary/5" onClick={() => inputRef.current?.click()} disabled={isUploading}>
              {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-3 w-3" />} Carica Documento
            </Button>
            <input type="file" className="hidden" ref={inputRef} accept=".pdf" onChange={handleUpload} />
          </div>
        </div>
      </Card>

      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <h4 className="text-sm font-black uppercase text-slate-800 tracking-tight">Archivio Documentale {section.toUpperCase()}</h4>
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
            <Input 
              placeholder="Filtra per nome documento..." 
              className="h-10 pl-9 rounded-xl border-none bg-white shadow-sm text-xs" 
              value={searchTerm || ""}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-10">
          {categoriesList.map(category => {
            const docs = filteredDocs.filter((d: any) => d.category === category);
            if (docs.length === 0) return null;
            return (
              <div key={category} className="space-y-4">
                <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">{category} ({docs.length})</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {docs.map((doc: any) => {
                    const isExpired = !doc.hasNoExpiry && doc.expiryDate && isBefore(parseISO(doc.expiryDate), today);
                    
                    return (
                      <Card key={doc.id} className={cn(
                        "p-5 border-none shadow-sm flex flex-col gap-4 group rounded-[1.5rem] transition-all hover:shadow-md",
                        isExpired ? "bg-red-50 ring-1 ring-red-100" : "bg-white"
                      )}>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={cn("p-2.5 rounded-xl shrink-0", isExpired ? "bg-white text-red-600 shadow-sm" : "bg-slate-50 text-primary")}>
                              <FileText className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-black text-slate-700 uppercase truncate leading-tight">{doc.name}</p>
                              <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">{doc.size} • {doc.uploadedAt}</p>
                            </div>
                          </div>
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => window.open(doc.url, '_blank')}><Eye className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => { 
                              const next = formData.documents?.filter((d:any) => d.id !== doc.id); 
                              handleInputChange('documents', next); 
                              updateClient(selectedClient!.id, { documents: next }); 
                              toast({ title: "Documento Rimosso" }); 
                            }}><Trash2 className="h-4 w-4" /></Button>
                          </div>
                        </div>

                        <Separator className={isExpired ? "bg-red-100" : "bg-slate-50"} />

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {doc.hasNoExpiry ? (
                              <Badge variant="outline" className="text-[8px] font-black uppercase h-5 bg-white border-slate-200 text-slate-400">
                                <InfinityIcon className="h-2 w-2 mr-1" /> Senza Scadenza
                              </Badge>
                            ) : doc.expiryDate ? (
                              <Badge variant={isExpired ? "destructive" : "outline"} className={cn("text-[8px] font-black uppercase h-5 gap-1.5", !isExpired && "bg-white border-primary/20 text-primary")}>
                                {isExpired ? <AlertTriangle className="h-2 w-2" /> : <Calendar className="h-2 w-2" />}
                                Scadenza: {formatDisplayDate(doc.expiryDate)}
                              </Badge>
                            ) : (
                              <span className="text-[8px] font-bold text-slate-300 uppercase italic">Data non inserita</span>
                            )}
                          </div>
                          {isExpired && <span className="text-[9px] font-black text-red-600 uppercase animate-pulse">SCADUTO</span>}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {filteredDocs.length === 0 && searchTerm && (
            <div className="py-20 text-center bg-slate-50 rounded-[2.5rem] border-2 border-dashed">
              <p className="text-sm font-black uppercase text-slate-300">Nessun documento trovato per "{searchTerm}"</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
