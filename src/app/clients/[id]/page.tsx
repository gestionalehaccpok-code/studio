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
  Percent,
  ListTodo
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select";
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
  { label: "Corretta disposizione e conservazione degli alimenti", status: 'conforme', notes: "" },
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

  const isCapoArea = useMemo(() => currentUserProfile?.role === 'capo area', [currentUserProfile]);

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

  const activePlans = useMemo(() => workPlans.filter(p => p.status !== 'completed' && (isAdminOrOffice || p.createdBy === currentUserProfile?.id)), [workPlans, isAdminOrOffice, currentUserProfile]);

  const clientScheduledMovements = useMemo(() => {
    if (!isMounted || !selectedClient) return [];
    const items: any[] = [];
    const scheduledJobs = jobs.filter(j => j.clientId === id && j.status === 'scheduled');
    
    scheduledJobs.forEach(job => {
      job.items?.forEach((item, index) => {
        if (!item.plannedDeadline || item.status === 'completed' || item.status === 'not_renewed') return;
        
        try {
          const dDate = parseISO(item.plannedDeadline);
          const start = startOfDay(parseISO(upcomingFrom));
          const end = endOfDay(parseISO(upcomingTo));
          if (!isWithinInterval(dDate, { start, end })) return;
        } catch (e) { return; }

        items.push({
          uniqueId: `${job.id}-${index}`,
          jobId: job.id, 
          itemIndex: index,
          clientName: selectedClient.name,
          serviceName: item.name, 
          deadline: item.plannedDeadline, 
          status: item.status,
          price: item.price || 0,
          traineeName: item.trainees?.[0]?.name,
          assignmentNotes: item.assignmentNotes || "",
          suggestedPoint: item.suggestedPoint || "",
          serviceId: item.serviceId,
          trainees: item.trainees || [],
          taxRate: item.taxRate || 22
        });
      });
    });
    return items.sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, selectedClient, upcomingFrom, upcomingTo, isMounted, id]);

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

  const handleStartContractWizard = () => {
    if (!selectedClient) return;
    const selectedMovements = clientScheduledMovements.filter(m => selectedMovementIds.includes(m.uniqueId));
    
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
        operationalChecklist: []
      }))
    });
    setWizardStep(3);
    setIsContractWizardOpen(true);
  };

  const handleStartReportWizard = () => {
    if (!selectedClient) return;
    const selectedMovements = clientScheduledMovements.filter(m => selectedMovementIds.includes(m.uniqueId));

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

  const handleSaveManagement = () => {
    if (!selectedManageItem || !currentUserProfile) return;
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
        const isSameTrainee = (!traineeId && (!it.trainees || it.trainees.length === 0)) || (traineeId && it.trainees?.[0]?.id === traineeId);
        const isFuture = it.plannedDeadline > currentDeadlineStr;
        return !(isSameService && isSameTrainee && isFuture && it.status === 'pending');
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
            nextItems[i] = { ...nextItems[i], plannedDeadline: format(addMonths(newBaseDate, duration * occurrenceCount), 'yyyy-MM-dd'), suggestedPoint: editSuggestedPoint, duration: duration };
            occurrenceCount++;
          }
        }
      }
    }
    
    updateJob(job.id, { items: nextItems });
    setIsManageModalOpen(false);
    toast({ title: "Scadenza Aggiornata" });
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
      if (mailSettings?.enabled && selectedClient.email) {
        sendDocumentNotificationEmail(mailSettings, selectedClient.email, newContract.id, 'contratto', selectedClient.name || "Cliente", window.location.origin).catch(e => console.error(e));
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
    if (mailSettings?.enabled && selectedClient.email) {
      sendDocumentNotificationEmail(mailSettings, selectedClient.email, reportId, 'verbale', selectedClient.name || "Cliente", window.location.origin).catch(e => console.error(e));
    }
    setIsReportWizardOpen(false);
    setSelectedMovementIds([]);
    toast({ title: "Verbale Finalizzato" });
  };

  if (!isMounted || !selectedClient) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><Building2 className="h-8 w-8" /></div>
            <div>
              <h1 className="text-3xl font-black tracking-tighter uppercase">{selectedClient.name}</h1>
              <p className="text-muted-foreground font-medium text-sm flex items-center gap-2"><MapPin className="h-4 w-4" /> {selectedClient.address}, {selectedClient.city} ({selectedClient.province})</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="rounded-xl h-11 px-6 font-bold" onClick={() => router.push('/clients')}><ChevronLeft className="h-4 w-4 mr-2" /> Torna alla lista</Button>
            <Button onClick={handleSaveClient} className="rounded-xl shadow-lg h-11 px-8 gap-2 font-black"><Save className="h-4 w-4" /> Salva Anagrafica</Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl overflow-x-auto">
            <TabsTrigger value="info" className="rounded-lg gap-2 font-bold px-6">Anagrafica</TabsTrigger>
            <TabsTrigger value="scadenzario" className="rounded-lg gap-2 font-bold px-6">Scadenzario</TabsTrigger>
            <TabsTrigger value="contratti" className="rounded-lg gap-2 font-bold px-6">Contratti</TabsTrigger>
            <TabsTrigger value="verbali" className="rounded-lg gap-2 font-bold px-6">Verbali Ispezione</TabsTrigger>
            <TabsTrigger value="organigramma" className="rounded-lg gap-2 font-bold px-6">Organigramma</TabsTrigger>
            <TabsTrigger value="documenti" className="rounded-lg gap-2 font-bold px-6">Documenti</TabsTrigger>
          </TabsList>

          <TabsContent value="info" className="animate-in fade-in-50 duration-500">
            <Card className="border-none shadow-sm"><CardContent className="p-10"><ClientForm formData={formData} setFormData={setFormData} isEdit /></CardContent></Card>
          </TabsContent>

          <TabsContent value="scadenzario" className="space-y-6 animate-in fade-in-50 duration-500">
            <Card className="shadow-sm border-none bg-white p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400">Dal</Label><Input type="date" value={upcomingFrom} onChange={e=>setUpcomingFrom(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner font-bold" /></div>
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400">Al</Label><Input type="date" value={upcomingTo} onChange={e=>setUpcomingTo(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner font-bold" /></div>
                <div className="flex gap-2">
                  <Button disabled={selectedMovementIds.length === 0} className="flex-1 rounded-xl h-10 font-black text-[10px] uppercase gap-2" onClick={handleStartContractWizard}><Briefcase className="h-4 w-4" /> Crea Contratto ({selectedMovementIds.length})</Button>
                  <Button disabled={selectedMovementIds.length === 0} variant="secondary" className="flex-1 rounded-xl h-10 font-black text-[10px] uppercase gap-2" onClick={handleStartReportWizard}><ClipboardCheck className="h-4 w-4" /> Emetti Verbale</Button>
                </div>
              </div>
            </Card>

            <Card className="shadow-sm border-none bg-white overflow-hidden rounded-[2rem]">
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-slate-50/50">
                    <TableRow>
                      <TableHead className="w-12 text-center py-4"><Checkbox checked={selectedMovementIds.length === clientScheduledMovements.length && clientScheduledMovements.length > 0} onCheckedChange={v=>setSelectedMovementIds(v ? clientScheduledMovements.map(m=>m.uniqueId) : [])} /></TableHead>
                      <TableHead className="font-bold uppercase text-[10px] pl-4">Scadenza</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Stato</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Prestazione / Corsista</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Costo</TableHead>
                      <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {clientScheduledMovements.map(m => (
                      <TableRow key={m.uniqueId} className="hover:bg-slate-50/50 h-16 group">
                        <TableCell className="text-center"><Checkbox checked={selectedMovementIds.includes(m.uniqueId)} onCheckedChange={v=>setSelectedMovementIds(v ? [...selectedMovementIds, m.uniqueId] : selectedMovementIds.filter(id=>id!==m.uniqueId))} /></TableCell>
                        <TableCell className="pl-4 font-black text-primary text-sm">{formatDisplayDate(m.deadline)}</TableCell>
                        <TableCell><Badge variant="outline" className={cn("uppercase text-[9px] font-black border-none px-2 h-5", m.status === 'in_progress' ? "bg-blue-50 text-blue-700" : "bg-orange-50 text-orange-700")}>{m.status}</Badge></TableCell>
                        <TableCell>
                           <div className="flex flex-col">
                             <span className="text-xs font-bold text-slate-700 uppercase">{m.serviceName}</span>
                             {m.traineeName && <span className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1 mt-0.5"><Users className="h-2.5 w-2.5" /> {m.traineeName}</span>}
                           </div>
                        </TableCell>
                        <TableCell className="font-black text-slate-800 text-sm">€{m.price.toLocaleString('it-IT')}</TableCell>
                        <TableCell className="text-right pr-6">
                           <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                             <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={()=>openManageModal(m)}><Settings2 className="h-4 w-4" /></Button>
                             {isAdminOrOffice && (
                               <AlertDialog>
                                 <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger>
                                 <AlertDialogContent className="rounded-3xl border-none shadow-2xl"><AlertDialogHeader><AlertDialogTitle className="text-2xl font-black">Elimina Movimento</AlertDialogTitle><AlertDialogDescription>Sei sicuro di voler rimuovere definitivamente questa scadenza?</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2"><AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel><AlertDialogAction onClick={() => { const job = jobs.find(j => j.id === m.jobId); if (job?.items) { const next = [...job.items]; next.splice(m.itemIndex, 1); updateJob(job.id, { items: next }); toast({title:"Eliminato"}); } }} className="bg-red-600 rounded-xl font-black">Elimina</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
                               </AlertDialog>
                             )}
                           </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ... Altre Tab (Contratti, Verbali, Organigramma, Documenti) ... */}
          <TabsContent value="contratti" className="animate-in fade-in-50 duration-500">
             <Card className="shadow-sm border-none bg-white overflow-hidden rounded-[2rem]">
               <CardContent className="p-0">
                 <Table>
                   <TableHeader className="bg-slate-50/50">
                     <TableRow>
                       <TableHead className="font-bold uppercase text-[10px] pl-6">ID Pratica</TableHead>
                       <TableHead className="font-bold uppercase text-[10px]">Data Stipula</TableHead>
                       <TableHead className="font-bold uppercase text-[10px]">Tipo</TableHead>
                       <TableHead className="font-bold uppercase text-[10px]">Valore Lordo</TableHead>
                       <TableHead className="font-bold uppercase text-[10px]">Stato</TableHead>
                       <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                     </TableRow>
                   </TableHeader>
                   <TableBody>
                     {clientContracts.map(c => (
                       <TableRow key={c.id} className="hover:bg-slate-50/50 h-16 group">
                         <TableCell className="pl-6 font-black text-primary text-sm uppercase">{c.id}</TableCell>
                         <TableCell className="text-xs font-bold text-slate-500">{formatDisplayDate(c.startDate)}</TableCell>
                         <TableCell className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{c.type}</TableCell>
                         <TableCell className="font-black text-slate-800">€{calculateTotalLordoForContract(c).toLocaleString('it-IT')}</TableCell>
                         <TableCell><Badge className={cn("uppercase text-[9px] font-black", c.status === 'active' ? "bg-green-600" : "bg-slate-400")}>{c.status}</Badge></TableCell>
                         <TableCell className="text-right pr-6"><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={()=>setViewingContractId(c.id)}><Eye className="h-4 w-4" /></Button></TableCell>
                       </TableRow>
                     ))}
                   </TableBody>
                 </Table>
               </CardContent>
             </Card>
          </TabsContent>
        </Tabs>

        {/* Wizard Crea Contratto */}
        <Dialog open={isContractWizardOpen} onOpenChange={v=>!v && setIsContractWizardOpen(false)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 rounded-[2.5rem] border-none shadow-2xl overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><Briefcase className="h-8 w-8" /></div>
                  <div><DialogTitle className="text-2xl font-black">Wizard Contratto</DialogTitle><p className="text-xs text-primary font-bold uppercase">Step {wizardStep} di 6</p></div>
                </div>
                <div className="flex gap-1.5">{[1,2,3,4,5,6].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full", s <= wizardStep ? "bg-primary" : "bg-slate-200")} />))}</div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden bg-slate-50/30">
              {wizardStep === 3 && (
                <ScrollArea className="h-full p-8">
                  <div className="max-w-4xl mx-auto space-y-6">
                    {(wizardContractData.items || []).map((item, idx) => (
                      <Card key={idx} className="p-6 rounded-[1.5rem] bg-white border-none shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
                        <div className="flex justify-between items-center mb-4">
                          <p className="font-black uppercase text-sm">{item.name}</p>
                          <div className="flex gap-2">
                             <Input type="number" value={item.price} onChange={e=>{const next=[...(wizardContractData.items||[])]; next[idx].price=parseFloat(e.target.value)||0; setWizardContractData({...wizardContractData, items:next});}} className="w-24 h-8 text-right font-black text-primary bg-slate-50 border-none" />
                             <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={()=>{const next=wizardContractData.items?.filter((_,i)=>i!==idx); setWizardContractData({...wizardContractData, items:next});}}><Trash2 className="h-4 w-4" /></Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              )}
              {/* ... Altri Step del Wizard Contratto ... */}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between shrink-0">
              <Button variant="ghost" onClick={()=>setWizardStep(wizardStep-1)} disabled={wizardStep===3}>Indietro</Button>
              <Button onClick={()=>wizardStep < 6 ? setWizardStep(wizardStep+1) : handleFinalizeContract('active')} className="px-10 rounded-xl font-black">{wizardStep === 6 ? "Acquisisci" : "Avanti"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Gestione Scadenza */}
        <Dialog open={isManageModalOpen} onOpenChange={setIsManageModalOpen}>
          <DialogContent className="sm:max-w-[700px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0"><div className="flex items-center gap-4"><div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><Settings2 className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black tracking-tight">Gestione Scadenza</DialogTitle></div></div></DialogHeader>
            <ScrollArea className="max-h-[70vh]">
              <div className="p-10 space-y-8 bg-white">
                <div className="grid grid-cols-2 gap-8">
                   <div className="space-y-4">
                      <Label className="text-[10px] font-black uppercase text-slate-400 border-b pb-1">Parametri Operativi</Label>
                      <div className="space-y-1"><Label className="text-[10px] uppercase">Stato</Label><Select value={newStatus} onValueChange={setNewStatus}><SelectTrigger className="font-bold"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pending">In Attesa</SelectItem><SelectItem value="in_progress">In Corso</SelectItem><SelectItem value="completed">Eseguito</SelectItem><SelectItem value="not_renewed">Mancato Rinnovo</SelectItem></SelectContent></Select></div>
                      {isAdminOrOffice && (
                        <div className="space-y-4 pt-2">
                           <div className="space-y-1"><Label className="text-[10px] uppercase">Data Scadenza</Label><Input type="date" value={editDeadline} onChange={e=>setEditDeadline(e.target.value)} /></div>
                           <div className="space-y-1"><Label className="text-[10px] uppercase">Prezzo (€)</Label><Input type="number" value={editPrice} onChange={e=>setEditPrice(e.target.value)} className="font-black text-primary" /></div>
                        </div>
                      )}
                   </div>
                   <div className="space-y-4">
                      <Label className="text-[10px] font-black uppercase text-slate-400 border-b pb-1">Note e Istruzioni</Label>
                      <Textarea value={editNotes} onChange={e=>setEditNotes(e.target.value)} placeholder="Istruzioni per l'operatore..." className="min-h-[150px] bg-slate-50 border-none shadow-inner" />
                   </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between"><Button variant="ghost" onClick={()=>setIsManageModalOpen(false)}>Chiudi</Button><Button onClick={handleSaveManagement} className="px-10 rounded-xl font-black">Salva Modifiche</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}

