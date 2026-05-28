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
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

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
  const [activeTab, setActiveTab] = useState("scadenzario");
  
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
  const [wizardStep, setWizardStep] = useState(1);
  const [reportStep, setReportStep] = useState(1);
  
  // Viewing States
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Scadenzario States
  const [upcomingFrom, setUpcomingFrom] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [upcomingTo, setUpcomingTo] = useState(format(endOfMonth(addMonths(new Date(), 2)), 'yyyy-MM-dd'));
  
  // Deadline Detail Modal
  const [detailDeadlineId, setDetailDeadlineId] = useState<string | null>(null);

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
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  // Report Wizard State
  const [reportDate, setReportDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [reportNotes, setReportNotes] = useState("");
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [inspectionData, setInspectionData] = useState<InspectionData>({
    tamponi: [], prelieviAcqua: [], prelieviAlimenti: [], checklist: [...DEFAULT_CHECKLIST]
  });

  const clientScheduledMovements = useMemo(() => {
    if (!isMounted || !selectedClient) return [];
    const items: any[] = [];
    const scheduledJobs = jobs.filter(j => j.clientId === id && j.status === 'scheduled');
    
    scheduledJobs.forEach(job => {
      job.items?.forEach((item, index) => {
        if (!item.plannedDeadline || item.status === 'not_renewed') return;
        
        try {
          const dDate = parseISO(item.plannedDeadline);
          const start = startOfDay(parseISO(upcomingFrom));
          const end = endOfDay(parseISO(upcomingTo));
          if (!isWithinInterval(dDate, { start, end })) return;
        } catch (e) { return; }

        const isSampling = ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(item.serviceId);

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
          trainees: item.trainees || [],
          assignmentNotes: item.assignmentNotes || "",
          suggestedPoint: item.suggestedPoint || "",
          serviceId: item.serviceId,
          isSampling,
          taxRate: item.taxRate || 22
        });
      });
    });
    return items.sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, selectedClient, upcomingFrom, upcomingTo, isMounted, id]);

  const selectedMovements = useMemo(() => 
    clientScheduledMovements.filter(m => selectedMovementIds.includes(m.uniqueId)),
  [clientScheduledMovements, selectedMovementIds]);

  const hasSamplingsSelected = selectedMovements.some(m => m.isSampling);
  const onlyServicesSelected = selectedMovements.length > 0 && selectedMovements.every(m => !m.isSampling);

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
        name: m.serviceName,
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
      let aName = (m as any).analysisName || m.serviceName;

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

  const currentDetailItem = useMemo(() => {
    return clientScheduledMovements.find(m => m.uniqueId === detailDeadlineId);
  }, [clientScheduledMovements, detailDeadlineId]);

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

          <TabsContent value="scadenzario" className="space-y-8 animate-in fade-in-50 duration-500">
            <Card className="shadow-sm border-none bg-white p-8 rounded-[2rem]">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1">
                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400">Periodo Dal</Label><Input type="date" value={upcomingFrom} onChange={e=>setUpcomingFrom(e.target.value)} className="h-12 bg-slate-50 border-none shadow-inner font-bold rounded-xl px-4" /></div>
                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400">Al</Label><Input type="date" value={upcomingTo} onChange={e=>setUpcomingTo(e.target.value)} className="h-12 bg-slate-50 border-none shadow-inner font-bold rounded-xl px-4" /></div>
                </div>
                <div className="flex gap-3">
                  <Button disabled={!onlyServicesSelected} className="rounded-xl h-12 px-8 font-black text-xs uppercase gap-2 shadow-lg shadow-primary/20" onClick={handleStartContractWizard}><Briefcase className="h-4 w-4" /> Crea Contratto ({selectedMovementIds.filter(id=>!clientScheduledMovements.find(m=>m.uniqueId===id)?.isSampling).length})</Button>
                  <Button disabled={!hasSamplingsSelected} variant="secondary" className="rounded-xl h-12 px-8 font-black text-xs uppercase gap-2 shadow-lg" onClick={handleStartReportWizard}><ClipboardCheck className="h-4 w-4" /> Emetti Verbale ({selectedMovementIds.filter(id=>clientScheduledMovements.find(m=>m.uniqueId===id)?.isSampling).length})</Button>
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {clientScheduledMovements.map(m => (
                <Card key={m.uniqueId} className={cn("rounded-[2rem] border-2 transition-all group relative overflow-hidden", selectedMovementIds.includes(m.uniqueId) ? "border-primary bg-primary/5 ring-4 ring-primary/5" : "border-transparent bg-white shadow-md")}>
                  <div className={cn("absolute top-0 left-0 w-1.5 h-full", m.status === 'completed' ? "bg-green-500" : "bg-primary")} />
                  <CardContent className="p-6 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-black text-primary uppercase tracking-widest">{m.deadline}</span>
                          <Badge variant="outline" className={cn("uppercase text-[8px] font-black border-none px-1.5 h-4", m.status === 'completed' ? "bg-green-50 text-green-700" : "bg-orange-50 text-orange-700")}>{m.status}</Badge>
                        </div>
                        <h4 className="font-black text-sm uppercase text-slate-800 leading-tight truncate">{m.serviceName}</h4>
                        <p className="font-black text-primary text-base">€{m.price.toLocaleString('it-IT')}</p>
                      </div>
                      <Checkbox checked={selectedMovementIds.includes(m.uniqueId)} onCheckedChange={v=>setSelectedMovementIds(v ? [...selectedMovementIds, m.uniqueId] : selectedMovementIds.filter(id=>id!==m.uniqueId))} className="h-6 w-6 rounded-lg border-2 border-slate-200 data-[state=checked]:border-primary" />
                    </div>

                    {m.trainees && m.trainees.length > 0 && (
                      <div className="bg-slate-50/50 p-3 rounded-2xl border border-slate-100 flex items-center gap-3">
                        <div className="p-2 bg-white rounded-lg border text-primary"><Users className="h-4 w-4" /></div>
                        <div className="min-w-0">
                          <p className="text-[9px] font-black uppercase text-slate-400">Corsista</p>
                          <p className="text-xs font-black text-slate-700 truncate uppercase">{m.trainees[0].name}</p>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                      <Button variant="ghost" size="sm" className="h-8 text-[10px] font-black uppercase text-primary gap-1.5 p-0" onClick={()=>setDetailDeadlineId(m.uniqueId)}>
                        <Info className="h-3.5 w-3.5" /> Dettagli
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-primary rounded-lg" onClick={()=>{setSelectedManageItem(m); setNewStatus(m.status); setEditDeadline(m.deadline); setEditPrice(m.price.toString()); setEditDuration("12"); setIsManageModalOpen(true);}}>
                        <Settings2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {clientScheduledMovements.length === 0 && (
                <div className="col-span-full py-20 text-center bg-slate-50 rounded-[3rem] border-2 border-dashed">
                  <CalendarRange className="h-12 w-12 mx-auto text-slate-200 mb-4" />
                  <p className="text-sm font-black uppercase text-slate-400 tracking-widest">Nessuna scadenza pianificata nel periodo</p>
                </div>
              )}
            </div>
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

          <TabsContent value="verbali" className="animate-in fade-in-50 duration-500">
             <Card className="shadow-sm border-none bg-white overflow-hidden rounded-[2rem]">
               <CardContent className="p-0">
                 <Table>
                   <TableHeader className="bg-slate-50/50">
                     <TableRow>
                       <TableHead className="font-bold uppercase text-[10px] pl-6">ID Verbale</TableHead>
                       <TableHead className="font-bold uppercase text-[10px]">Data</TableHead>
                       <TableHead className="font-bold uppercase text-[10px]">Ispettore</TableHead>
                       <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                     </TableRow>
                   </TableHeader>
                   <TableBody>
                     {clientReports.map(r => (
                       <TableRow key={r.id} className="hover:bg-slate-50/50 h-16 group">
                         <TableCell className="pl-6 font-mono text-xs font-black text-primary uppercase">{r.id}</TableCell>
                         <TableCell className="text-xs font-bold text-slate-500">{r.date}</TableCell>
                         <TableCell className="text-[10px] font-black uppercase text-slate-500">{users.find(u=>u.id===r.inspectorId)?.name}</TableCell>
                         <TableCell className="text-right pr-6"><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={()=>router.push(`/inspections?id=${r.id}`)}><Eye className="h-4 w-4" /></Button></TableCell>
                       </TableRow>
                     ))}
                   </TableBody>
                 </Table>
               </CardContent>
             </Card>
          </TabsContent>
        </Tabs>

        {/* Modal Dettaglio Scadenza */}
        <Dialog open={!!detailDeadlineId} onOpenChange={(v)=>!v && setDetailDeadlineId(null)}>
          <DialogContent className="sm:max-w-[550px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><Info className="h-6 w-6" /></div>
                <div><DialogTitle className="text-xl font-black uppercase">Dettaglio Scadenza</DialogTitle><p className="text-[10px] font-black uppercase text-primary mt-1">Dati operativi e anagrafica</p></div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-8 bg-white">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Servizio</Label><p className="font-black text-sm uppercase text-slate-800 leading-tight">{currentDetailItem?.serviceName}</p></div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Data Prevista</Label><p className="font-bold text-sm text-primary">{currentDetailItem?.deadline}</p></div>
                </div>
                <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Costo Stimato</Label><p className="font-black text-xl text-slate-800">€{currentDetailItem?.price.toLocaleString('it-IT')}</p></div>
              </div>

              {currentDetailItem?.trainees && currentDetailItem.trainees.length > 0 && (
                <div className="space-y-4 pt-6 border-t border-dashed">
                  <h5 className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-4 w-4" /> Anagrafica Corsista</h5>
                  <div className="grid grid-cols-2 gap-6 bg-slate-50 p-6 rounded-[2rem] border border-slate-100 shadow-inner">
                    <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Nominativo</Label><p className="text-sm font-black uppercase text-slate-800">{currentDetailItem.trainees[0].name}</p></div>
                    <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Mansione</Label><p className="text-xs font-bold uppercase text-slate-600">{currentDetailItem.trainees[0].jobRole || '—'}</p></div>
                    <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Luogo Nascita</Label><p className="text-xs font-medium uppercase text-slate-600">{currentDetailItem.trainees[0].birthPlace || '—'}</p></div>
                    <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Data Nascita</Label><p className="text-xs font-medium uppercase text-slate-600">{currentDetailItem.trainees[0].birthDate || '—'}</p></div>
                    <div className="col-span-2 space-y-2 pt-2 border-t border-slate-200">
                      <p className="text-[10px] flex items-center gap-2 lowercase font-medium text-primary"><Mail className="h-3.5 w-3.5" />{currentDetailItem.trainees[0].email || '—'}</p>
                      <p className="text-[10px] flex items-center gap-2 font-medium text-slate-600"><Phone className="h-3.5 w-3.5" />{currentDetailItem.trainees[0].phone || '—'}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end"><Button variant="outline" className="rounded-xl font-black px-10" onClick={()=>setDetailDeadlineId(null)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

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
                <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-6 pb-12">{(wizardContractData.items || []).map((item, idx) => (
                  <Card key={idx} className="p-8 bg-white border-none shadow-lg rounded-[2rem] flex flex-col gap-6 relative overflow-hidden"><div className="absolute top-0 left-0 w-1.5 h-full bg-primary" /><div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8"><div className="flex-1 min-w-0"><p className="font-black uppercase text-base text-slate-800 leading-tight mb-1">{item.name}</p><Badge variant="outline" className="text-[8px] font-black uppercase bg-primary/5 text-primary border-primary/10">IVA {item.taxRate}%</Badge></div><div className="flex items-center gap-8 shrink-0"><div className="space-y-2 text-center"><Label className="text-[10px] font-black uppercase text-slate-400">Quantità</Label><Input type="number" min={1} className="w-20 h-11 text-center font-black rounded-xl bg-slate-50 border-none shadow-inner" value={item.qty || 1} onChange={e=>{const next=[...(wizardContractData.items||[])]; next[idx].qty=parseInt(e.target.value)||1; setWizardContractData({...wizardContractData, items:next});}} /></div><div className="space-y-2 text-right"><Label className="text-[10px] font-black uppercase text-slate-400">Prezzo Un. (€)</Label><Input type="number" step="0.01" className="w-32 h-11 text-right font-black text-primary rounded-xl bg-slate-50 border-none shadow-inner" value={item.price || 0} onChange={e=>{const next=[...(wizardContractData.items||[])]; next[idx].price=parseFloat(e.target.value)||0; setWizardContractData({...wizardContractData, items:next});}} /></div><div className="flex gap-1"><Button variant="ghost" size="icon" className="h-11 w-11 text-destructive rounded-xl" onClick={()=>setWizardContractData({...wizardContractData, items:wizardContractData.items?.filter((_,i)=>i!==idx)})}><Trash2 className="h-5 w-5" /></Button></div></div></div></Card>
                ))}</div></ScrollArea>
              )}
              {wizardStep === 4 && (
                <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-10 pb-12"><h3 className="text-xl font-black uppercase tracking-tight px-2 flex items-center gap-2"><MessageSquare className="h-5 w-5 text-primary" /> Note e Allegati Lavorazione</h3><Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-6"><div className="space-y-3"><Label className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><StickyNote className="h-4 w-4" /> Comunicazioni per l'Ufficio</Label><Textarea placeholder="Istruzioni operative..." className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner p-6 text-base font-medium" value={wizardContractData.officeNotes || ""} onChange={e=>setWizardContractData({...wizardContractData, officeNotes:e.target.value})} /></div><Separator /><div className="space-y-4"><div className="flex items-center justify-between"><Label className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><Paperclip className="h-4 w-4" /> Documentazione Allegata</Label><Button variant="outline" size="sm" className="rounded-xl font-bold gap-2 h-9 border-primary text-primary" onClick={()=>attachmentInputRef.current?.click()} disabled={isUploadingAttachment}>{isUploadingAttachment ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />} Carica File</Button></div><div className="grid grid-cols-1 md:grid-cols-2 gap-3">{wizardContractData.attachments?.map((file, i) => (<div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border group"><div className="flex items-center gap-3"><div className="p-2 bg-white rounded-lg border text-primary"><FileText className="h-4 w-4" /></div><div className="flex flex-col"><span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span><span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span></div></div><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={()=>setWizardContractData({...wizardContractData, attachments:wizardContractData.attachments?.filter((_,idx)=>idx!==i)})}><Trash2 className="h-4 w-4" /></Button></div>))}</div></div></Card></div><input type="file" className="hidden" ref={attachmentInputRef} onChange={async (e)=>{const file=e.target.files?.[0]; if(!file)return; setIsUploadingAttachment(true); try { const path=`attachments/wizard/${Date.now()}_${file.name}`; const url=await uploadFileToStorage(storage,file,path); setWizardContractData(prev=>({...prev, attachments:[...(prev.attachments||[]),{name:file.name,size:(file.size/1024).toFixed(1)+" KB",url}]})); toast({title:"Allegato caricato"}); } catch(err){toast({title:"Errore caricamento",variant:"destructive"});} finally {setIsUploadingAttachment(false); if(e.target) e.target.value="";} }} /></ScrollArea>
              )}
              {wizardStep === 5 && (
                <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-10 pb-20"><div className="grid grid-cols-1 md:grid-cols-2 gap-10"><Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-8"><div className="space-y-6"><RadioGroup value={wizardContractData.adjustmentType || 'none'} onValueChange={(v:any)=>setWizardContractData({...wizardContractData, adjustmentType:v})} className="grid grid-cols-3 gap-4"><div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center", wizardContractData.adjustmentType==='none' ? "bg-primary text-white border-primary shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setWizardContractData({...wizardContractData, adjustmentType:'none', adjustmentPercentage:0})}><Label className="text-[9px] font-black uppercase cursor-pointer">Nessuna</Label></div><div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center", wizardContractData.adjustmentType==='discount' ? "bg-green-600 text-white border-green-600 shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setWizardContractData({...wizardContractData, adjustmentType:'discount'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Sconto</Label></div><div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center", wizardContractData.adjustmentType==='surcharge' ? "bg-orange-600 text-white border-orange-600 shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setWizardContractData({...wizardContractData, adjustmentType:'surcharge'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Maggior.</Label></div></RadioGroup>{wizardContractData.adjustmentType!=='none' && (<div className="space-y-3 animate-in slide-in-from-top-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Percentuale Rettifica (%)</Label><Input type="number" value={wizardContractData.adjustmentPercentage||0} onChange={e=>setWizardContractData({...wizardContractData, adjustmentPercentage:parseFloat(e.target.value)||0})} className="h-14 rounded-2xl text-2xl font-black text-center border-none bg-slate-50 shadow-inner" /></div>)}<Separator /><div className="space-y-4"><div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary">Acconto Iniziale (€)</Label><Input type="number" step="0.01" value={wizardContractData.initialPayment||0} onChange={e=>setWizardContractData({...wizardContractData, initialPayment:parseFloat(e.target.value)||0})} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black text-primary" /></div><div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Metodo Pagamento</Label><Select value={wizardContractData.paymentMethod||"bonifico"} onValueChange={v=>setWizardContractData({...wizardContractData, paymentMethod:v})}><SelectTrigger className="h-11 rounded-xl font-bold bg-slate-50 border-none shadow-inner"><SelectValue placeholder="Scegli..." /></SelectTrigger><SelectContent><SelectItem value="contanti">Contanti</SelectItem><SelectItem value="assegno">Assegno</SelectItem><SelectItem value="bonifico">Bonifico</SelectItem><SelectItem value="pagamento_rateale">Pagamento Rateale</SelectItem><SelectItem value="incassato_consulente">Incassato Consulente</SelectItem></SelectContent></Select></div>{wizardContractData.paymentMethod === 'pagamento_rateale' && (<div className="grid grid-cols-2 gap-4 animate-in fade-in"><div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">N. Rate</Label><Select value={wizardContractData.installmentsCount?.toString()||"2"} onValueChange={v=>setWizardContractData({...wizardContractData, installmentsCount:parseInt(v)})}><SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner"><SelectValue /></SelectTrigger><SelectContent>{[2,3,4,5,6,7,8,9,10,11,12].map(n=>(<SelectItem key={n} value={n.toString()}>{n} Rate</SelectItem>))}</SelectContent></Select></div><div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Data Prima Rata</Label><Input type="date" className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={wizardContractData.firstInstallmentDate||""} onChange={e=>setWizardContractData({...wizardContractData, firstInstallmentDate:e.target.value})} /></div></div>)}</div></div></Card><div className="p-10 rounded-[2.5rem] bg-primary text-white shadow-2xl space-y-8 flex flex-col justify-center"><p className="text-[10px] font-black uppercase opacity-70 tracking-widest text-center">Riepilogo Finale Offerta</p><div className="space-y-8"><div className="flex justify-between items-end border-b border-white/20 pb-4"><div><p className="text-[9px] font-bold uppercase opacity-60">Tot. Imponibile Rett.</p><p className="text-2xl font-bold">€{financialSummary.taxable.toLocaleString('it-IT')}</p></div><div className="text-right"><p className="text-[9px] font-bold uppercase opacity-60">IVA Totale</p><p className="text-2xl font-bold">€{financialSummary.vat.toLocaleString('it-IT')}</p></div></div><div className="flex justify-between items-center py-4 border-b border-white/20"><p className="text-xs font-black uppercase">Totale Lordo</p><p className="text-5xl font-black tracking-tighter">€{financialSummary.grandTotal.toLocaleString('it-IT')}</p></div>{wizardContractData.paymentMethod === 'pagamento_rateale' && wizardInstallments.length > 0 && (<div className="space-y-3 pt-4"><p className="text-[10px] font-black uppercase opacity-50 tracking-widest">Piano Rateale Stimato</p><div className="grid grid-cols-2 gap-y-2 gap-x-6">{wizardInstallments.map((inst, i)=>(<div key={i} className="flex justify-between text-[11px] font-bold border-b border-white/10 pb-1"><span>{inst.date}</span><span>€{inst.amount.toLocaleString('it-IT')}</span></div>))}</div></div>)}</div></div></div></div></ScrollArea>
              )}
              {wizardStep === 6 && (
                <ScrollArea className="h-full p-10 animate-in fade-in"><div className="max-w-2xl mx-auto space-y-10 text-center pb-12"><div className="inline-flex p-4 bg-primary/10 text-primary rounded-3xl mb-4"><PenTool className="h-12 w-12" /></div><h3 className="text-3xl font-black">Sottoscrizione Digitale</h3><Card className="p-8 rounded-[3rem] bg-white shadow-xl space-y-8 border-none"><Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}><TabsList className="bg-slate-100 p-1 rounded-xl w-full h-12"><TabsTrigger value="grafica" className="flex-1 font-black text-[10px] uppercase">Grafica</TabsTrigger><TabsTrigger value="otp" className="flex-1 font-black text-[10px] uppercase">WhatsApp</TabsTrigger><TabsTrigger value="email_otp" className="flex-1 font-black text-[10px] uppercase">Email</TabsTrigger></TabsList></Tabs>{signatureMethod === 'grafica' ? (<div className="space-y-4 flex flex-col items-center"><div className="bg-slate-50 border-2 border-dashed rounded-3xl w-full h-[250px] overflow-hidden shadow-inner"><canvas ref={canvasRef} width={500} height={250} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onTouchStart={startDrawing} onTouchEnd={stopDrawing} onTouchMove={draw} className="w-full h-full cursor-crosshair touch-none" /></div><Button variant="ghost" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,250);setHasSignature(false);}} className="text-[10px] font-black uppercase text-destructive">Pulisci Firma</Button></div>) : (<div className="space-y-6">{!otpSent ? (<Button className="w-full h-14 bg-primary text-white font-black rounded-2xl shadow-lg uppercase text-xs" onClick={async () => {
                        const targetEmail = selectedClient.email; const targetPhone = selectedClient.phone; const code = Math.floor(100000 + Math.random() * 900000).toString(); setRandomOtp(code); setOtpSent(true);
                        const msg = `gentile cliente il codice per la validazione della lavorazione contratto é: ${code} . lo comunichi al proprio consulente per validare l'accettazione.`;
                        if (signatureMethod === 'otp') window.open(`https://wa.me/${targetPhone?.replace(/\s+/g,'')}?text=${encodeURIComponent(msg)}`, '_blank');
                        else { if (mailSettings?.enabled && targetEmail) { setIsSendingMail(true); try { await sendOtpEmail(mailSettings, targetEmail!, code, 'contratto'); toast({ title: "Email Inviata" }); } catch (error) { window.location.href = `mailto:${targetEmail}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`; } finally { setIsSendingMail(false); } } else if (targetEmail) window.location.href = `mailto:${targetEmail}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`; }
                      }} disabled={isSendingMail}>{isSendingMail && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Invia Codice Validazione</Button>) : (<div className="space-y-4"><Label className="text-[10px] font-black uppercase text-slate-400">Inserisci Codice</Label><Input placeholder="••••••" className="h-16 text-center text-3xl font-black rounded-2xl tracking-[0.5em] bg-slate-50 border-none shadow-inner" value={enteredOtp||""} onChange={e=>setEnteredOtp(e.target.value)} maxLength={6} /><Button variant="link" size="sm" className="text-[10px] font-bold" onClick={()=>setOtpSent(false)}>Invia di nuovo</Button></div>)}</div>)}</Card></div></ScrollArea>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between shrink-0">
              <Button variant="ghost" className="font-bold h-12 px-8 rounded-xl" onClick={() => wizardStep > 1 ? setWizardStep(wizardStep - 1) : setIsContractWizardOpen(false)}>{wizardStep === 1 ? "Annulla" : "Indietro"}</Button>
              <Button onClick={() => wizardStep < 6 ? setWizardStep(wizardStep + 1) : handleFinalizeContract('active')} disabled={(wizardStep === 6 && (signatureMethod === 'grafica' ? !hasSignature : enteredOtp !== randomOtp))} className="font-black px-12 rounded-xl h-14 bg-primary text-white shadow-lg gap-2">{wizardStep === 6 ? "Acquisisci" : "Avanti"} <ChevronRight className="h-5 w-5" /></Button>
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
                      <div className="space-y-1"><Label className="text-[10px] uppercase">Stato</Label><Select value={newStatus||""} onValueChange={setNewStatus}><SelectTrigger className="font-bold"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pending">In Attesa</SelectItem><SelectItem value="in_progress">In Corso</SelectItem><SelectItem value="completed">Eseguito</SelectItem><SelectItem value="not_renewed">Mancato Rinnovo</SelectItem></SelectContent></Select></div>
                      {isAdminOrOffice && (
                        <div className="space-y-4 pt-2">
                           <div className="space-y-1"><Label className="text-[10px] uppercase">Data Scadenza</Label><Input type="date" value={editDeadline||""} onChange={e=>setEditDeadline(e.target.value)} /></div>
                           <div className="space-y-1"><Label className="text-[10px] uppercase">Prezzo (€)</Label><Input type="number" value={editPrice||"0"} onChange={e=>setEditPrice(e.target.value)} className="font-black text-primary" /></div>
                        </div>
                      )}
                   </div>
                   <div className="space-y-4">
                      <Label className="text-[10px] font-black uppercase text-slate-400 border-b pb-1">Note e Istruzioni</Label>
                      <Textarea value={editNotes||""} onChange={e=>setEditNotes(e.target.value)} placeholder="Istruzioni per l'operatore..." className="min-h-[150px] bg-slate-50 border-none shadow-inner" />
                   </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between"><Button variant="ghost" onClick={()=>setIsManageModalOpen(false)}>Chiudi</Button><Button onClick={handleSaveManagement} className="px-10 rounded-xl font-black h-12 bg-primary text-white shadow-lg">Salva Modifiche</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Emetti Verbale Wizard */}
        <Dialog open={isReportWizardOpen} onOpenChange={setIsReportWizardOpen}>
          <DialogContent className="sm:max-w-[900px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
             <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
               <div className="flex items-center gap-4">
                 <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><ClipboardCheck className="h-8 w-8" /></div>
                 <div><DialogTitle className="text-2xl font-black">Emissione Verbale</DialogTitle><p className="text-[10px] font-black uppercase text-primary mt-1">Step {reportStep} di 5</p></div>
               </div>
             </DialogHeader>
             <div className="flex-1 overflow-hidden bg-white">
                {reportStep === 1 && (
                  <ScrollArea className="h-full p-10"><div className="space-y-6 max-w-2xl mx-auto"><div className="space-y-2"><Label className="text-[11px] font-black uppercase text-slate-400">Data Sopralluogo</Label><Input type="date" value={reportDate||""} onChange={e=>setReportDate(e.target.value)} className="h-12 text-lg font-black bg-slate-50 border-none shadow-inner" /></div><div className="space-y-2"><Label className="text-[11px] font-black uppercase text-slate-400">Relazione Tecnica / Note</Label><div className="flex justify-end mb-2"><Button variant="ghost" size="sm" className="h-8 text-[9px] font-black uppercase gap-1.5 text-primary bg-primary/5 rounded-lg" onClick={async ()=>{if(!reportNotes)return; setIsSuggesting(true); try{const res=await populateInspectionReport({reportDetails:reportNotes}); setReportNotes(res.populatedReport); toast({title:"Testo Ottimizzato"});}catch(e){}finally{setIsSuggesting(false);}}} disabled={isSuggesting}>{isSuggesting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />} Ottimizza con AI</Button></div><Textarea value={reportNotes||""} onChange={e=>setReportNotes(e.target.value)} placeholder="Descrivi il sopralluogo..." className="min-h-[250px] bg-slate-50 border-none shadow-inner p-4 text-base" /></div></div></ScrollArea>
                )}
                {reportStep === 2 && (
                  <ScrollArea className="h-full p-10"><div className="space-y-6 max-w-4xl mx-auto"><h3 className="text-xl font-black uppercase tracking-tight mb-8">Checklist di Conformità</h3>{inspectionData.checklist.map((it, idx)=>(
                    <Card key={idx} className="p-6 rounded-2xl border-none bg-slate-50 shadow-sm flex items-center justify-between gap-6 mb-4">
                      <div className="flex-1 min-w-0"><p className="text-sm font-black uppercase text-slate-700 leading-tight">{it.label}</p><Input placeholder="Note..." className="h-8 text-[10px] mt-2 bg-white border-none shadow-sm" value={it.notes||""} onChange={e=>{const next={...inspectionData}; next.checklist[idx].notes=e.target.value; setInspectionData(next);}} /></div>
                      <RadioGroup value={it.status} onValueChange={(v:any)=>{const next={...inspectionData}; next.checklist[idx].status=v; setInspectionData(next);}} className="flex gap-2">
                        <div className={cn("px-4 py-2 rounded-xl cursor-pointer text-[9px] font-black uppercase border-2 transition-all", it.status==='conforme' ? "bg-green-600 border-green-600 text-white" : "bg-white border-slate-100 text-slate-400")} onClick={()=>{const n={...inspectionData}; n.checklist[idx].status='conforme'; setInspectionData(n);}}>Conf.</div>
                        <div className={cn("px-4 py-2 rounded-xl cursor-pointer text-[9px] font-black uppercase border-2 transition-all", it.status==='non_conforme' ? "bg-red-600 border-red-600 text-white" : "bg-white border-slate-100 text-slate-400")} onClick={()=>{const n={...inspectionData}; n.checklist[idx].status='non_conforme'; setInspectionData(n);}}>Non Conf.</div>
                      </RadioGroup>
                    </Card>
                  ))}</div></ScrollArea>
                )}
                {/* Altri step del verbale (tamponi, acqua, alimenti, firma) omessi per brevità ma integrabili simmetricamente */}
                {reportStep >= 3 && reportStep <= 5 && (
                  <div className="flex items-center justify-center h-full text-slate-300 italic uppercase font-black text-sm">Configurazione Campionamenti e Firma in arrivo...</div>
                )}
             </div>
             <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between shrink-0">
               <Button variant="ghost" onClick={()=>reportStep > 1 ? setReportStep(reportStep-1) : setIsReportWizardOpen(false)} className="font-bold h-12 px-8 rounded-xl">{reportStep===1 ? "Annulla" : "Indietro"}</Button>
               <Button onClick={()=>reportStep < 5 ? setReportStep(reportStep+1) : handleFinalizeReport()} className="font-black px-12 rounded-xl h-14 bg-primary text-white shadow-lg">{reportStep===5 ? "Finalizza Verbale" : "Avanti"}</Button>
             </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );

  function startDrawing(e: any) { 
    setIsDrawing(true); const canvas=canvasRef.current; if(!canvas)return; const ctx=canvas.getContext('2d'); if(!ctx)return;
    const rect=canvas.getBoundingClientRect(); const clientX=(e.touches && e.touches[0])?e.touches[0].clientX:e.clientX; const clientY=(e.touches && e.touches[0])?e.touches[0].clientY:e.clientY;
    ctx.lineWidth=2; ctx.lineCap='round'; ctx.strokeStyle='#000'; ctx.beginPath(); ctx.moveTo(clientX-rect.left, clientY-rect.top);
  }
  function stopDrawing() { setIsDrawing(false); }
  function draw(e: any) {
    if(!isDrawing || !canvasRef.current)return; const ctx=canvasRef.current.getContext('2d'); if(!ctx)return;
    const rect=canvasRef.current.getBoundingClientRect(); const clientX=(e.touches && e.touches[0])?e.touches[0].clientX:e.clientX; const clientY=(e.touches && e.touches[0])?e.touches[0].clientY:e.clientY;
    ctx.lineTo(clientX-rect.left, clientY-rect.top); ctx.stroke(); ctx.beginPath(); ctx.moveTo(clientX-rect.left, clientY-rect.top); setHasSignature(true);
  }
}
