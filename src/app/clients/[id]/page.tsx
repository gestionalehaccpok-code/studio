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
  CalendarDays,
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
  CheckCircle2,
  PlusCircle,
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
  PlayCircle,
  ListChecks,
  MessageCircle,
  MessageSquare,
  ShieldCheck,
  CornerDownRight,
  Percent,
  ListTodo,
  Sparkles,
  Send,
  LayoutGrid,
  Thermometer,
  ListIcon,
  FolderPlus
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
import { format, parseISO, startOfMonth, endOfMonth, addMonths, isWithinInterval, startOfDay, endOfDay, isBefore, isValid } from "date-fns";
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
    const parsed = parseISO(dateStr);
    if (isValid(parsed)) {
      return format(parsed, 'dd-MM-yyyy');
    }
    if (dateStr.includes('-')) {
      const parts = dateStr.split('-');
      if (parts[0].length === 4) return `${parts[2]}-${parts[1]}-${parts[0]}`;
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
  const { services: catalogServices, categories: catalogCategories, mailSettings, companySettings, inspectionSettings, checklistTemplates, documentCategories } = useServices();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  const [formData, setFormData] = useState<Partial<Client>>({});
  const [activeTab, setActiveTab] = useState("scadenzario");
  
  // Documenti Aziendali State
  const [docSearch, setDocSearch] = useState("");
  const [isUploadDocModalOpen, setIsUploadDocModalOpen] = useState(false);
  const [uploadCategory, setUploadCategory] = useState("");
  const [uploadSubcategory, setUploadSubcategory] = useState("");
  const [uploadExpiry, setUploadExpiry] = useState("");
  const [uploadHasNoExpiry, setUploadHasNoExpiry] = useState(false);
  const [selectedDocFiles, setSelectedDocFiles] = useState<File[]>([]);
  const [isUploadingDocs, setIsUploadingDocs] = useState(false);

  // States per date inizializzati a stringa vuota per evitare errori di idratazione
  const [upcomingFrom, setUpcomingFrom] = useState("");
  const [upcomingTo, setUpcomingTo] = useState("");
  const [completedFrom, setCompletedFrom] = useState("");
  const [completedTo, setCompletedTo] = useState("");
  const [reportDate, setReportDate] = useState("");

  useEffect(() => {
    setIsMounted(true);
    const now = new Date();
    setUpcomingFrom(format(startOfMonth(now), 'yyyy-MM-dd'));
    setUpcomingTo(format(endOfMonth(addMonths(now, 2)), 'yyyy-MM-dd'));
    setCompletedFrom(format(startOfMonth(addMonths(now, -1)), 'yyyy-MM-dd'));
    setCompletedTo(format(now, 'yyyy-MM-dd'));
    setReportDate(format(now, 'yyyy-MM-dd'));
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const selectedClient = useMemo(() => clients.find(c => c.id === id), [clients, id]);

  const clientContracts = useMemo(() => {
    return jobs.filter(j => j.clientId === id && j.status !== 'scheduled');
  }, [jobs, id]);

  const clientReports = useMemo(() => {
    return reports.filter(r => r.clientId === id);
  }, [reports, id]);

  const filteredDocs = useMemo(() => {
    if (!selectedClient?.documents) return [];
    const term = docSearch.toLowerCase().trim();
    return selectedClient.documents.filter(d => 
      d.name.toLowerCase().includes(term) || 
      d.category.toLowerCase().includes(term) ||
      (d.subcategory || "").toLowerCase().includes(term)
    ).sort((a,b) => b.uploadedAt.localeCompare(a.uploadedAt));
  }, [selectedClient?.documents, docSearch]);

  const docsByCategory = useMemo(() => {
    const grouped: Record<string, ClientDocument[]> = {};
    filteredDocs.forEach(doc => {
      if (!grouped[doc.category]) grouped[doc.category] = [];
      grouped[doc.category].push(doc);
    });
    return grouped;
  }, [filteredDocs]);

  useEffect(() => {
    if (selectedClient) setFormData({ ...selectedClient });
  }, [selectedClient]);

  const handleSaveClient = () => {
    if (!formData.name || !selectedClient) return;
    updateClient(selectedClient.id, JSON.parse(JSON.stringify(formData)));
    toast({ title: "Anagrafica Aggiornata" });
  };

  const handleUploadDocs = async () => {
    if (!selectedClient || selectedDocFiles.length === 0 || !uploadCategory) return;
    setIsUploadingDocs(true);
    try {
      const newDocs: ClientDocument[] = [];
      for (const file of selectedDocFiles) {
        const path = `clients/${selectedClient.id}/documents/${Date.now()}_${file.name}`;
        const url = await uploadFileToStorage(storage, file, path);
        newDocs.push({
          id: `DOC-${Date.now()}-${Math.random()}`,
          name: file.name,
          size: (file.size / 1024).toFixed(1) + " KB",
          url,
          uploadedAt: format(new Date(), 'dd-MM-yyyy HH:mm'),
          category: uploadCategory,
          subcategory: uploadSubcategory,
          expiryDate: uploadHasNoExpiry ? undefined : uploadExpiry,
          hasNoExpiry: uploadHasNoExpiry
        } as ClientDocument);
      }
      const currentDocs = selectedClient.documents || [];
      updateClient(selectedClient.id, { documents: [...currentDocs, ...newDocs] });
      toast({ title: "Documenti Caricati", description: `Aggiunti ${newDocs.length} documenti.` });
      setIsUploadDocModalOpen(false);
      setSelectedDocFiles([]);
      setUploadCategory("");
      setUploadSubcategory("");
      setUploadExpiry("");
      setUploadHasNoExpiry(false);
    } catch (err) {
      toast({ title: "Errore Caricamento", variant: "destructive" });
    } finally {
      setIsUploadingDocs(false);
    }
  };

  const [selectedMovementIds, setSelectedMovementIds] = useState<string[]>([]);
  const [isContractWizardOpen, setIsContractWizardOpen] = useState(false);
  const [isReportWizardOpen, setIsReportWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [reportStep, setReportStep] = useState(1);
  
  const [completedTypeFilter, setCompletedTypeFilter] = useState("all");

  const [detailDeadlineId, setDetailDeadlineId] = useState<string | null>(null);
  const [itemToPlan, setItemToPlan] = useState<any>(null);

  const [isRectifyModalOpen, setIsRectifyModalOpen] = useState(false);
  const [rectifyReason, setRectifyReason] = useState("");
  const [targetRectifyItem, setTargetRectifyItem] = useState<any>(null);
  const [isSendingRectify, setIsSendingRectify] = useState(false);

  const [isPostAcquisitionModalOpen, setIsPostAcquisitionModalOpen] = useState(false);
  const [lastAcquiredContractId, setLastAcquiredContractId] = useState<string | null>(null);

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

  const [serviceSearch, setServiceSearch] = useState("");
  const [selectedWizardCategory, setSelectedWizardCategory] = useState<string>("all");
  const [selectedWizardSubcategory, setSelectedWizardSubcategory] = useState<string>("all");

  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({ name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false, trainingType: 'nuova' });
  const [editingTraineeId, setEditingTraineeId] = useState<{ itemIdx: number, traineeId: string } | null>(null);
  const [isScanningTrainees, setIsScanningTrainees] = useState(false);
  const [targetTraineeItemIdx, setTargetTraineeItemIdx] = useState<number | null>(null);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);

  const [signatureMethod, setSignatureMethod] = useState<'grafica' | 'otp' | 'email_otp'>('grafica');
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [randomOtp, setRandomOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [isSendingMail, setIsSendingMail] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const traineeExcelInputRef = useRef<HTMLInputElement>(null);

  const [reportNotes, setReportNotes] = useState("");
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [inspectionData, setInspectionData] = useState<InspectionData>({
    tamponi: [], prelieviAcqua: [], prelieviAlimenti: [], checklist: [...DEFAULT_CHECKLIST]
  });

  const clientScheduledMovements = useMemo(() => {
    if (!isMounted || !selectedClient || !upcomingFrom || !upcomingTo) return [];
    const items: any[] = [];
    const scheduledJobs = jobs.filter(j => j.clientId === id && j.status === 'scheduled');
    
    scheduledJobs.forEach(job => {
      job.items?.forEach((item, index) => {
        if (!item.plannedDeadline || item.status === 'not_renewed' || item.status === 'completed') return;
        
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
          clientId: id,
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
          analysisId: item.analysisId,
          analysisName: item.analysisName,
          isSampling,
          taxRate: item.taxRate || 22,
          isPlannedInWorkPlan: workPlans.some(p => p.status !== 'completed' && p.itemIds?.includes(`${job.id}-${index}`))
        });
      });
    });
    return items.sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, selectedClient, upcomingFrom, upcomingTo, isMounted, id, workPlans]);

  const clientCompletedMovements = useMemo(() => {
    if (!isMounted || !selectedClient || !completedFrom || !completedTo) return [];
    const items: any[] = [];
    const scheduledJobs = jobs.filter(j => j.clientId === id && j.status === 'scheduled');
    
    scheduledJobs.forEach(job => {
      job.items?.forEach((item, index) => {
        if (item.status !== 'completed' || !item.plannedDeadline) return;
        
        const isSampling = ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(item.serviceId);

        if (completedTypeFilter === 'service' && isSampling) return;
        if (completedTypeFilter === 'sampling' && !isSampling) return;
        
        try {
          const dDate = parseISO(item.plannedDeadline);
          const start = startOfDay(parseISO(completedFrom));
          const end = endOfDay(parseISO(completedTo));
          if (!isWithinInterval(dDate, { start, end })) return;
        } catch (e) { return; }

        items.push({
          uniqueId: `${job.id}-${index}`,
          jobId: job.id, 
          itemIndex: index,
          clientId: id,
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
  }, [jobs, selectedClient, completedFrom, completedTo, completedTypeFilter, isMounted, id]);

  const currentDetailItem = useMemo(() => {
    const all = [...clientScheduledMovements, ...clientCompletedMovements];
    return all.find(m => m.uniqueId === detailDeadlineId);
  }, [clientScheduledMovements, clientCompletedMovements, detailDeadlineId]);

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
    const sel = clientScheduledMovements.filter(m => selectedMovementIds.includes(m.uniqueId));
    
    setWizardContractData({
      ...wizardContractData,
      clientId: selectedClient.id,
      items: sel.map(m => ({ 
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
    setWizardStep(1);
    setIsContractWizardOpen(true);
  };

  const handleStartReportWizard = () => {
    if (!selectedClient) return;
    const sel = clientScheduledMovements.filter(m => selectedMovementIds.includes(m.uniqueId));
    const initialInspectionData: InspectionData = { tamponi: [], prelieviAcqua: [], prelieviAlimenti: [], checklist: [...DEFAULT_CHECKLIST] };
    
    sel.forEach(m => {
      const aId = m.analysisId || "";
      let aName = m.analysisName || m.serviceName;
      if (m.serviceId === 'TAMPONI') {
        const found = inspectionSettings.tamponi.find(opt => opt.id === aId);
        if (found) aName = found.name;
        initialInspectionData.tamponi.push({ id: `T-${Date.now()}-${Math.random()}`, analysisId: aId, analysisName: aName, time: format(new Date(), 'HH:mm'), description: "", pointDescription: m.suggestedPoint || "" });
      } else if (m.serviceId === 'ACQUA') {
        const found = inspectionSettings.acqua.find(opt => opt.id === aId);
        if (found) aName = found.name;
        initialInspectionData.prelieviAcqua.push({ id: `W-${Date.now()}-${Math.random()}`, analysisId: aId, analysisName: aName, time: format(new Date(), 'HH:mm'), temperature: "", description: "", pointDescription: m.suggestedPoint || "" });
      } else if (m.serviceId === 'ALIMENTI') {
        const found = inspectionSettings.alimenti.find(opt => opt.id === aId);
        if (found) aName = found.name;
        initialInspectionData.prelieviAlimenti.push({ id: `A-${Date.now()}-${Math.random()}`, analysisId: aId, analysisName: aName, time: format(new Date(), 'HH:mm'), description: "", pointDescription: m.suggestedPoint || "" });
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
      setLastAcquiredContractId(uniqueId);
      setIsPostAcquisitionModalOpen(true);
    }

    // Aggiornamento stato scadenze a "in lavorazione"
    const selMovements = clientScheduledMovements.filter(m => selectedMovementIds.includes(m.uniqueId));
    const jobUpdates: Record<string, number[]> = {};
    selMovements.forEach(m => {
      if (!jobUpdates[m.jobId]) jobUpdates[m.jobId] = [];
      jobUpdates[m.jobId].push(m.itemIndex);
    });
    Object.entries(jobUpdates).forEach(([jobId, indices]) => {
      const originalJob = jobs.find(j => j.id === jobId);
      if (originalJob && originalJob.items) {
        const nextItems = [...originalJob.items];
        indices.forEach(idx => {
          if (nextItems[idx]) nextItems[idx] = { ...nextItems[idx], status: 'in_progress' };
        });
        updateJob(jobId, { items: nextItems });
      }
    });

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

    // Aggiornamento stato scadenze a "in lavorazione"
    const selMovements = clientScheduledMovements.filter(m => selectedMovementIds.includes(m.uniqueId));
    const jobUpdates: Record<string, number[]> = {};
    selMovements.forEach(m => {
      if (!jobUpdates[m.jobId]) jobUpdates[m.jobId] = [];
      jobUpdates[m.jobId].push(m.itemIndex);
    });
    Object.entries(jobUpdates).forEach(([jobId, indices]) => {
      const originalJob = jobs.find(j => j.id === jobId);
      if (originalJob && originalJob.items) {
        const nextItems = [...originalJob.items];
        indices.forEach(idx => {
          if (nextItems[idx]) nextItems[idx] = { ...nextItems[idx], status: 'in_progress' };
        });
        updateJob(jobId, { items: nextItems });
      }
    });

    setIsReportWizardOpen(false);
    setSelectedMovementIds([]);
    toast({ title: "Verbale Finalizzato" });
  };

  const handleAddToPlan = (planId: string) => {
    if (!itemToPlan) return;
    const plan = workPlans.find(p => p.id === planId);
    if (!plan) return;
    const currentIds = plan.itemIds || [];
    if (currentIds.includes(itemToPlan.uniqueId)) {
      toast({ title: "Già presente", description: "Questa scadenza è già inserita nel piano selezionato.", variant: "destructive" });
      return;
    }
    updateWorkPlan(planId, { itemIds: [...currentIds, itemToPlan.uniqueId] });
    setItemToPlan(null);
    toast({ title: "Scadenza Aggiunta", description: `Inserita nel piano: ${plan.title}` });
  };

  const handleSendRectification = async () => {
    if (!rectifyReason.trim() || !targetRectifyItem || !currentUserProfile) return;
    setIsSendingRectify(true);
    try {
      const msg = `RICHIESTA RETTIFICA SCADENZA:\nProtocollo: ${targetRectifyItem.jobId}\nCliente: ${targetRectifyItem.clientName}\nServizio: ${targetRectifyItem.serviceName}\nData Attuale: ${formatDisplayDate(targetRectifyItem.deadline)}\n\nMotivazione: ${rectifyReason.trim()}`;
      addNotification({ title: "Richiesta Rettifica Scadenza", message: msg, type: 'rectification', metadata: { contractId: targetRectifyItem.jobId, clientId: targetRectifyItem.clientId, clientName: targetRectifyItem.clientName, serviceName: targetRectifyItem.serviceName, deadline: targetRectifyItem.deadline, reason: rectifyReason.trim(), authorId: currentUserProfile.id, authorName: currentUserProfile.name } });
      setIsRectifyModalOpen(false); setRectifyReason(""); setTargetRectifyItem(null);
      toast({ title: "Richiesta Inviata" });
    } catch (err) { toast({ title: "Errore Invio", variant: "destructive" }); }
    finally { setIsSendingRectify(false); }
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
        const nextItems = [...(wizardContractData.items || [])];
        nextItems[itemIdx].trainees = [...(nextItems[itemIdx].trainees || []), ...imported];
        nextItems[itemIdx].qty = nextItems[itemIdx].trainees.length;
        setWizardContractData({ ...wizardContractData, items: nextItems });
        toast({ title: "Importazione Completata", description: `Caricati ${imported.length} corsisti.` });
      }
    };
    reader.readAsBinaryString(file);
    if(traineeExcelInputRef.current) traineeExcelInputRef.current.value="";
  };

  const handleSendOtp = async (method: 'otp' | 'email_otp') => {
    if (!selectedClient) return;
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomOtp(code);
    setOtpSent(true);
    const msg = `gentile cliente il codice per la validazione della lavorazione verbale ispezione é: ${code} . lo comunichi al proprio consulente per validare l'accettazione.`;
    if (method === 'otp') {
      if (selectedClient.phone) window.open(`https://wa.me/${selectedClient.phone.replace(/\s+/g, '')}?text=${encodeURIComponent(msg)}`, '_blank');
    } else {
      if (selectedClient.email) {
        if (mailSettings?.enabled) {
          setIsSendingMail(true);
          try { await sendOtpEmail(mailSettings, selectedClient.email, code, 'verbale'); toast({ title: "Email inviata" }); }
          catch (error) { window.location.href = `mailto:${selectedClient.email}?subject=Codice Validazione Verbale&body=${encodeURIComponent(msg)}`; }
          finally { setIsSendingMail(false); }
        } else {
          window.location.href = `mailto:${selectedClient.email}?subject=Codice Validazione Verbale&body=${encodeURIComponent(msg)}`;
        }
      }
    }
  };

  const activePlans = useMemo(() => workPlans.filter(p => p.status !== 'completed' && p.createdBy === currentUserProfile?.id), [workPlans, currentUserProfile]);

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
            <TabsTrigger value="documenti" className="rounded-lg gap-2 font-bold px-6">Documenti Aziendali</TabsTrigger>
            <TabsTrigger value="scadenzario" className="rounded-lg gap-2 font-bold px-6">Scadenzario</TabsTrigger>
            <TabsTrigger value="contratti" className="rounded-lg gap-2 font-bold px-6">Contratti</TabsTrigger>
            <TabsTrigger value="verbali" className="rounded-lg gap-2 font-bold px-6">Verbali Ispezione</TabsTrigger>
          </TabsList>

          <TabsContent value="info" className="animate-in fade-in-50 duration-500">
            <Card className="border-none shadow-sm"><CardContent className="p-10"><ClientForm formData={formData} setFormData={setFormData} hideAssignment={currentUserProfile?.role === 'consulente'} isEdit /></CardContent></Card>
          </TabsContent>

          <TabsContent value="documenti" className="space-y-6 animate-in fade-in-50 duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input 
                  placeholder="Cerca tra i documenti..." 
                  className="pl-9 h-11 rounded-xl bg-white border-none shadow-sm"
                  value={docSearch}
                  onChange={e => setDocSearch(e.target.value)}
                />
              </div>
              <Button onClick={() => setIsUploadDocModalOpen(true)} className="rounded-xl h-11 px-6 gap-2">
                <Upload className="h-4 w-4" /> Carica Documenti
              </Button>
            </div>

            <div className="space-y-12">
              {Object.entries(docsByCategory).sort((a,b) => a[0].localeCompare(b[0])).map(([category, catDocs]) => (
                <div key={category} className="space-y-4">
                  <div className="flex items-center gap-3 px-2">
                     <div className="p-2 bg-primary/10 text-primary rounded-xl shadow-sm"><FolderPlus className="h-5 w-5" /></div>
                     <h3 className="text-xl font-black uppercase tracking-tight text-slate-800">{category}</h3>
                     <Badge variant="secondary" className="font-black text-[10px]">{catDocs.length}</Badge>
                  </div>
                  <Card className="border-none shadow-sm overflow-hidden rounded-[2.5rem]">
                    <CardContent className="p-0">
                      <Table>
                        <TableHeader className="bg-slate-50/50">
                          <TableRow>
                            <TableHead className="font-bold uppercase text-[10px] pl-6">Documento</TableHead>
                            <TableHead className="font-bold uppercase text-[10px]">Sottocategoria</TableHead>
                            <TableHead className="font-bold uppercase text-[10px]">Data Caricamento</TableHead>
                            <TableHead className="font-bold uppercase text-[10px]">Scadenza</TableHead>
                            <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {catDocs.map(doc => {
                            const expired = !doc.hasNoExpiry && doc.expiryDate && isBefore(parseISO(doc.expiryDate), startOfDay(new Date()));
                            return (
                              <TableRow key={doc.id} className={cn("hover:bg-slate-50/50 h-16 group transition-colors", expired && "bg-red-50/30")}>
                                <TableCell className="pl-6">
                                  <div className="flex items-center gap-3">
                                    <div className="p-2 bg-slate-100 rounded-lg text-slate-500">
                                      <FileText className="h-4 w-4" />
                                    </div>
                                    <span className="font-bold text-xs text-slate-700 truncate max-w-[200px]">{doc.name}</span>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <span className="text-[10px] font-bold text-slate-400 uppercase">{doc.subcategory || '—'}</span>
                                </TableCell>
                                <TableCell className="text-[10px] font-bold text-slate-500">{doc.uploadedAt}</TableCell>
                                <TableCell>
                                  {doc.hasNoExpiry ? (
                                    <Badge variant="outline" className="bg-slate-50 text-slate-400 border-none text-[8px] font-black uppercase">Senza Scadenza</Badge>
                                  ) : (
                                    <div className="flex items-center gap-2">
                                      <span className={cn("text-[10px] font-black", expired ? "text-red-600" : "text-slate-600")}>
                                        {doc.expiryDate ? formatDisplayDate(doc.expiryDate) : '—'}
                                      </span>
                                      {expired && <AlertTriangle className="h-3 w-3 text-red-600" />}
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell className="text-right pr-6">
                                  <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => window.open(doc.url, '_blank')}><Eye className="h-4 w-4" /></Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => {
                                      const nextDocs = selectedClient.documents?.filter(d => d.id !== doc.id) || [];
                                      updateClient(selectedClient.id, { documents: nextDocs });
                                      if (doc.url.includes('firebasestorage')) deleteFileFromStorage(storage, doc.url);
                                      toast({ title: "Documento eliminato" });
                                    }}><Trash2 className="h-4 w-4" /></Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </div>
              ))}
              {filteredDocs.length === 0 && (
                 <div className="py-24 text-center bg-white rounded-[2.5rem] border border-dashed">
                   <FileText className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                   <p className="text-sm font-black uppercase text-slate-400">Nessun documento trovato</p>
                 </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="scadenzario" className="space-y-12 animate-in fade-in-50 duration-500">
            <div className="space-y-6">
              <div className="flex items-center gap-3 px-2">
                <div className="p-2 bg-primary text-white rounded-xl shadow-sm"><CalendarDays className="h-5 w-5" /></div>
                <h3 className="text-xl font-black uppercase tracking-tight text-slate-800">Scadenze Future</h3>
              </div>
              <Card className="shadow-sm border-none bg-white p-8 rounded-[2.5rem]">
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

              <div className="grid grid-cols-1 gap-4">
                {clientScheduledMovements.map(m => (
                  <Card key={m.uniqueId} className={cn("rounded-[2rem] border-2 transition-all group relative overflow-hidden w-full", selectedMovementIds.includes(m.uniqueId) ? "border-primary bg-primary/5 ring-4 ring-primary/5" : "border-transparent bg-white shadow-md")}>
                    <div className={cn("absolute top-0 left-0 w-1.5 h-full", m.status === 'completed' ? "bg-green-500" : "bg-primary")} />
                    <CardContent className="p-6">
                      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                        <div className="flex items-center gap-6 flex-1 min-w-0">
                          <Checkbox checked={selectedMovementIds.includes(m.uniqueId)} onCheckedChange={v=>setSelectedMovementIds(v ? [...selectedMovementIds, m.uniqueId] : selectedMovementIds.filter(id=>id!==m.uniqueId))} className="h-6 w-6 rounded-lg border-2 border-slate-200 data-[state=checked]:border-primary shrink-0" />
                          <div className="space-y-1 flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black text-primary uppercase tracking-widest">{formatDisplayDate(m.deadline)}</span>
                              <Badge variant="outline" className={cn("uppercase text-[8px] font-black border-none px-1.5 h-4", m.status === 'completed' ? "bg-green-50 text-green-700" : m.status === 'in_progress' ? "bg-blue-50 text-blue-700" : "bg-orange-50 text-orange-700")}>{m.status.replace('_', ' ')}</Badge>
                              {m.isPlannedInWorkPlan && <Badge variant="secondary" className="bg-purple-50 text-purple-700 text-[8px] font-black h-4 px-1.5 gap-1"><ClipboardCheck className="h-2 w-2" /> Pianificato</Badge>}
                            </div>
                            <h4 className="font-black text-base uppercase text-slate-800 leading-tight truncate">{m.serviceName}</h4>
                            {m.traineeName && <p className="text-[10px] font-black text-slate-400 uppercase flex items-center gap-1.5"><Users className="h-3 w-3" /> Corsista: {m.traineeName}</p>}
                          </div>
                        </div>

                        <div className="flex items-center gap-8 shrink-0">
                          <div className="text-right">
                            <p className="text-[9px] font-black uppercase text-slate-400">Importo</p>
                            <p className="font-black text-primary text-xl">€{m.price.toLocaleString('it-IT')}</p>
                          </div>
                          <div className="flex items-center gap-2 border-l pl-8">
                            <Button variant="ghost" size="icon" className="h-10 w-10 text-primary hover:bg-primary/5 rounded-xl" onClick={()=>setDetailDeadlineId(m.uniqueId)} title="Dettagli Anagrafici"><Info className="h-5 w-5" /></Button>
                            <Button variant="ghost" size="icon" className="h-10 w-10 text-purple-600 hover:bg-purple-50 rounded-xl" onClick={()=>setItemToPlan(m)} title="Paggiungi al Piano"><CalendarPlus className="h-5 w-5" /></Button>
                            <Button variant="ghost" size="icon" className="h-10 w-10 text-amber-600 hover:bg-amber-50 rounded-xl" onClick={()=>{setTargetRectifyItem(m); setIsRectifyModalOpen(true);}} title="Richiedi Rettifica"><FileEdit className="h-5 w-5" /></Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            <div className="space-y-6 pt-10 border-t border-dashed">
              <div className="flex items-center gap-3 px-2">
                <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-sm"><History className="h-5 w-5" /></div>
                <h3 className="text-xl font-black uppercase tracking-tight text-slate-800">Storico Interventi Eseguiti</h3>
              </div>
              <Card className="shadow-sm border-none bg-white p-8 rounded-[2.5rem]">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-end">
                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400">Dal</Label><Input type="date" value={completedFrom} onChange={e=>setCompletedFrom(e.target.value)} className="h-12 bg-slate-50 border-none shadow-inner font-bold rounded-xl px-4" /></div>
                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400">Al</Label><Input type="date" value={completedTo} onChange={e=>setCompletedTo(e.target.value)} className="h-12 bg-slate-50 border-none shadow-inner font-bold rounded-xl px-4" /></div>
                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400">Tipologia</Label>
                    <Select value={completedTypeFilter} onValueChange={setCompletedTypeFilter}>
                      <SelectTrigger className="h-12 bg-slate-50 border-none shadow-inner rounded-xl font-bold"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tutte le prestazioni</SelectItem>
                        <SelectItem value="service">Solo Servizi Professionali</SelectItem>
                        <SelectItem value="sampling">Solo Campionamenti Tecnici</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button variant="ghost" onClick={()=>{setCompletedTypeFilter('all'); setCompletedFrom(format(startOfMonth(addMonths(new Date(), -1)), 'yyyy-MM-dd')); setCompletedTo(format(new Date(), 'yyyy-MM-dd'));}} className="h-12 font-black uppercase text-[10px] gap-2"><X className="h-4 w-4" /> Reset</Button>
                </div>
              </Card>

              <div className="grid grid-cols-1 gap-4">
                {clientCompletedMovements.map(m => (
                  <Card key={m.uniqueId} className="rounded-[2.5rem] border-2 border-transparent bg-white shadow-md transition-all group overflow-hidden w-full">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500" />
                    <CardContent className="p-6">
                      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                        <div className="flex items-center gap-6 flex-1 min-w-0">
                          <div className="p-4 bg-emerald-50 text-emerald-600 rounded-3xl shrink-0"><CheckCircle2 className="h-6 w-6" /></div>
                          <div className="space-y-1 flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Eseguito il: {formatDisplayDate(m.deadline)}</span>
                              <Badge className="bg-emerald-100 text-emerald-800 text-[8px] font-black uppercase px-2 h-4 border-none">Completato</Badge>
                            </div>
                            <h4 className="font-black text-base uppercase text-slate-800 leading-tight truncate">{m.serviceName}</h4>
                            {m.traineeName && <p className="text-[10px] font-black text-slate-400 uppercase flex items-center gap-1.5"><Users className="h-3 w-3" /> Corsista: {m.traineeName}</p>}
                          </div>
                        </div>

                        <div className="flex items-center gap-8 shrink-0">
                          <div className="text-right">
                            <p className="text-[9px] font-black uppercase text-slate-400">Valore Commessa</p>
                            <p className="font-black text-slate-800 text-xl">€{m.price.toLocaleString('it-IT')}</p>
                          </div>
                          <div className="flex items-center gap-2 border-l pl-8">
                            <Button variant="ghost" size="icon" className="h-11 w-11 text-primary hover:bg-primary/5 rounded-2xl" onClick={()=>setDetailDeadlineId(m.uniqueId)} title="Visualizza Dettagli"><Info className="h-6 w-6" /></Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>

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
                         <TableCell className="text-right pr-6"><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={()=>router.push(`/contracts?id=${c.id}`)}><Eye className="h-4 w-4" /></Button></TableCell>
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
                         <TableCell className="text-xs font-bold text-slate-600">{r.date}</TableCell>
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

        <Dialog open={!!detailDeadlineId} onOpenChange={(v)=>!v && setDetailDeadlineId(null)}>
          <DialogContent className="sm:max-w-[600px] rounded-[3rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-10 border-b bg-slate-50/50">
              <div className="flex items-center gap-5">
                <div className="p-4 bg-primary text-white rounded-2xl shadow-xl"><Info className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black uppercase tracking-tight">Dettaglio Operativo</DialogTitle><p className="text-[11px] font-black uppercase text-primary mt-1 tracking-widest">Informazioni tecniche e anagrafica corsisti</p></div>
              </div>
            </DialogHeader>
            <div className="p-10 space-y-10 bg-white">
              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Servizio / Analisi</Label><p className="font-black text-lg uppercase text-slate-800 leading-tight">{currentDetailItem?.serviceName}</p></div>
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Data Esecuzione / Prevista</Label><p className="font-black text-lg text-primary">{formatDisplayDate(currentDetailItem?.deadline)}</p></div>
              </div>
              
              <div className="space-y-4 pt-6 border-t border-dashed">
                <div className="flex items-center justify-between"><h5 className="text-[11px] font-black uppercase text-slate-700 tracking-widest flex items-center gap-2"><ListTodo className="h-4 w-4 text-primary" /> Note Operative</h5><Badge variant="outline" className="bg-slate-50 font-black text-[9px]">€ {currentDetailItem?.price.toLocaleString('it-IT')}</Badge></div>
                <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100 shadow-inner italic text-sm text-slate-600">
                  {currentDetailItem?.assignmentNotes || "Nessuna istruzione specifica inserita dall'ufficio."}
                  {currentDetailItem?.suggestedPoint && (<div className="mt-4 pt-4 border-t border-slate-200 not-italic"><span className="text-[9px] font-black uppercase text-blue-600 block mb-1">Punto di prelievo suggerito</span><span className="text-xs font-black uppercase text-blue-800">{currentDetailItem.suggestedPoint}</span></div>)}
                </div>
              </div>

              {currentDetailItem?.trainees && currentDetailItem.trainees.length > 0 && (
                <div className="space-y-5 pt-4">
                  <h5 className="text-[11px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-4 w-4" /> Anagrafica Partecipante</h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-primary/[0.03] p-8 rounded-[2.5rem] border border-primary/5 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-5"><Users className="h-20 w-20" /></div>
                    <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Nominativo</Label><p className="text-base font-black uppercase text-slate-800">{currentDetailItem.trainees[0].name}</p></div>
                    <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Mansione</Label><p className="text-xs font-bold uppercase text-slate-600">{currentDetailItem.trainees[0].jobRole || '—'}</p></div>
                    <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Luogo Nascita</Label><p className="text-xs font-medium uppercase text-slate-600">{currentDetailItem.trainees[0].birthPlace || '—'}</p></div>
                    <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Data Nascita</Label><p className="text-xs font-medium uppercase text-slate-600">{currentDetailItem.trainees[0].birthDate || '—'}</p></div>
                    <div className="col-span-full pt-4 mt-2 border-t border-primary/10 flex flex-col gap-2">
                      {currentDetailItem.trainees[0].email && <p className="text-[10px] flex items-center gap-2 lowercase font-bold text-primary"><Mail className="h-3.5 w-3.5" />{currentDetailItem.trainees[0].email}</p>}
                      {currentDetailItem.trainees[0].phone && <p className="text-[10px] flex items-center gap-2 font-bold text-slate-600"><Phone className="h-3.5 w-3.5" />{currentDetailItem.trainees[0].phone}</p>}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end"><Button variant="outline" className="rounded-xl font-black px-12 h-11 uppercase text-[10px] tracking-widest shadow-sm bg-white" onClick={()=>setDetailDeadlineId(null)}>Chiudi Dettaglio</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Wizard Crea Contratto */}
        <Dialog open={isContractWizardOpen} onOpenChange={v=>!v && setIsContractWizardOpen(false)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 rounded-[2.5rem] border-none shadow-2xl overflow-hidden">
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
              {wizardStep === 1 && (
                 <div className="flex h-full overflow-hidden flex-col bg-white">
                    <div className="p-10 flex flex-col items-center justify-center text-center space-y-4">
                      <div className="p-4 bg-primary/10 text-primary rounded-3xl"><Building2 className="h-12 w-12" /></div>
                      <h3 className="text-2xl font-black uppercase tracking-tight">Contratto per {selectedClient.name}</h3>
                      <p className="text-muted-foreground font-medium max-w-md">Hai selezionato {wizardContractData.items?.length} prestazioni dallo scadenzario. Clicca su avanti per configurare i dettagli o aggiungere altri servizi.</p>
                    </div>
                 </div>
              )}
              {wizardStep === 2 && (
                 <div className="flex h-full overflow-hidden flex-col bg-white">
                    <div className="p-6 border-b space-y-4">
                      <div className="flex flex-wrap gap-2 items-center">
                        <Badge variant="outline" className="text-[10px] font-black uppercase text-slate-400 mr-2">Sottocategorie:</Badge>
                        <Button variant={selectedWizardSubcategory === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory('all')} className="h-8 text-[9px] font-black uppercase rounded-xl">Tutte</Button>
                        {selectedWizardCategory !== 'all' && catalogCategories.find(c => c.name === selectedWizardCategory)?.subcategories.map((sub, idx) => (
                          <Button key={idx} variant={selectedWizardSubcategory === sub ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory(sub)} className="h-8 text-[9px] font-black uppercase rounded-xl">{sub}</Button>
                        ))}
                      </div>
                      <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Cerca prestazione aggiuntiva..." className="pl-9 h-11 rounded-xl bg-slate-50 border-none shadow-inner" value={serviceSearch} onChange={e=>setServiceSearch(e.target.value)} /></div>
                    </div>
                    <div className="flex-1 flex overflow-hidden">
                      <div className="w-72 border-r p-6 space-y-4 shrink-0">
                        <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Categorie</Label>
                        <ScrollArea className="h-full"><div className="space-y-1 pr-4"><Button variant={selectedWizardCategory === 'all' ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl" onClick={() => { setSelectedWizardCategory('all'); setSelectedWizardSubcategory('all'); }}>Tutte le categorie</Button>{catalogCategories.map(cat => (<Button key={cat.id} variant={selectedWizardCategory === cat.name ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl" onClick={() => { setSelectedWizardCategory(cat.name); setSelectedWizardSubcategory('all'); }}>{cat.name}</Button>))}</div></ScrollArea>
                      </div>
                      <ScrollArea className="flex-1 p-8 bg-slate-50/30">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{catalogServices.filter(s => (selectedWizardCategory === 'all' || s.category === selectedWizardCategory) && (selectedWizardSubcategory === 'all' || s.subcategory === selectedWizardSubcategory) && s.name.toLowerCase().includes(serviceSearch.toLowerCase())).map(service => (<Card key={service.id} className={cn("p-5 cursor-pointer border-2 transition-all rounded-3xl", (wizardContractData.items || []).some(i=>i.serviceId===service.id) ? "border-primary bg-primary/5" : "border-transparent bg-white shadow-sm")} onClick={() => {
                          const items = wizardContractData.items || [];
                          if (items.some(i=>i.serviceId===service.id)) setWizardContractData({...wizardContractData, items: items.filter(i=>i.serviceId!==service.id)});
                          else {
                            const checklist = service.defaultChecklistId ? checklistTemplates.find(t => t.id === service.defaultChecklistId)?.items.map(label => ({ id: `CHK-TPL-${Math.random()}`, label, completed: false } as OperationalChecklistItem)) : [];
                            setWizardContractData({...wizardContractData, items: [...items, { serviceId: service.id, name: service.name, qty: 1, price: service.price, taxRate: service.taxRate ?? 22, status: 'pending', trainingType: 'nuova', operationalChecklist: checklist, trainees: [] }]});
                          }
                        }}><div className="flex justify-between items-center"><div className="space-y-1"><p className="font-black uppercase text-xs text-slate-800 leading-tight">{service.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{service.category} • €{service.price.toLocaleString('it-IT')}</p></div>{(wizardContractData.items || []).some(i=>i.serviceId===service.id) ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <Plus className="h-4 w-4 text-slate-300" />}</div></Card>))}</div></ScrollArea>
                    </div>
                 </div>
              )}
              {wizardStep === 3 && (
                <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-6 pb-12">{(wizardContractData.items || []).map((item, idx) => {
                  const isFormazione = item.name.toLowerCase().includes('corso');
                  return (
                    <Card key={idx} className="p-8 bg-white border-none shadow-lg rounded-[2rem] flex flex-col gap-6 relative overflow-hidden group">
                      <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
                      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
                        <div className="flex-1 min-w-0">
                          <p className="font-black uppercase text-base text-slate-800 mb-1">{item.name}</p>
                          <Badge variant="outline" className="text-[8px] font-black uppercase bg-primary/5 text-primary border-primary/10">IVA {item.taxRate || 22}%</Badge>
                          <RadioGroup value={item.trainingType || 'nuova'} onValueChange={(v:any)=>{const next=[...(wizardContractData.items||[])]; next[idx].trainingType=v; setWizardContractData({...wizardContractData, items:next});}} className="flex gap-4 mt-3"><div className="flex items-center space-x-2"><RadioGroupItem value="nuova" id={`new-${idx}`} /><Label htmlFor={`new-${idx}`} className="text-[10px] font-black uppercase cursor-pointer">Nuovo</Label></div><div className="flex items-center space-x-2"><RadioGroupItem value="rinnovo" id={`renew-${idx}`} /><Label htmlFor={`renew-${idx}`} className="text-[10px] font-black uppercase cursor-pointer">Rinnovo</Label></div></RadioGroup>
                        </div>
                        <div className="flex items-center gap-8 shrink-0">
                          <div className="space-y-2 text-center"><Label className="text-[10px] font-black uppercase text-slate-400">Quantità</Label><input type="number" min={1} className="w-20 h-11 text-center font-black rounded-xl bg-slate-50 border-none shadow-inner" value={item.qty || 1} onChange={e=>{const next=[...(wizardContractData.items||[])]; next[idx].qty=parseInt(e.target.value)||1; setWizardContractData({...wizardContractData, items:next});}} /></div>
                          <div className="space-y-2 text-right"><Label className="text-[10px] font-black uppercase text-slate-400">Prezzo Un. (€)</Label><Input type="number" step="0.01" className="w-32 h-11 text-right font-black text-primary rounded-xl bg-slate-50 border-none shadow-inner" value={item.price || 0} onChange={e=>{const next=[...(wizardContractData.items||[])]; next[idx].price=parseFloat(e.target.value)||0; setWizardContractData({...wizardContractData, items:next});}} /></div>
                          <div className="flex gap-1"><Button variant="ghost" size="icon" className="h-11 w-11 text-primary hover:bg-primary/5 rounded-xl" onClick={()=>{const n=[...(wizardContractData.items||[])]; const dupe=JSON.parse(JSON.stringify(n[idx])); n.splice(idx+1,0,dupe); setWizardContractData({...wizardContractData, items:n});}}><Copy className="h-5 w-5" /></Button><Button variant="ghost" size="icon" className="h-11 w-11 text-destructive hover:bg-red-50 rounded-xl" onClick={()=>setWizardContractData({...wizardContractData, items:wizardContractData.items?.filter((_,i)=>i!==idx)})}><Trash2 className="h-5 w-5" /></Button></div>
                        </div>
                      </div>
                      {isFormazione && (
                        <div className="pt-6 border-t border-dashed space-y-6">
                          <div className="flex items-center justify-between"><h5 className="text-[10px] font-black uppercase text-primary flex items-center gap-2"><Users className="h-4 w-4" /> Gestione Partecipanti ({item.trainees?.length || 0})</h5><div className="flex gap-2"><Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-green-600 text-green-600" onClick={()=>{setTargetTraineeItemIdx(idx); traineeExcelInputRef.current?.click();}}><FileSpreadsheet className="h-3 w-3" /> Excel</Button><Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-primary text-primary" onClick={()=>{setTargetTraineeItemIdx(idx); traineeFileInputRef.current?.click();}} disabled={isScanningTrainees}>{isScanningTrainees ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />} AI Scan</Button></div></div>
                          <div className="p-6 rounded-3xl border border-dashed bg-slate-50/50 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Nominativo</Label><Input className="h-9 text-xs" value={traineeForm.name || ""} onChange={e=>setTraineeForm({...traineeForm, name:e.target.value})} /></div>
                              <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Luogo Nascita</Label><Input className="h-9 text-xs" value={traineeForm.birthPlace || ""} onChange={e=>setTraineeForm({...traineeForm, birthPlace:e.target.value})} /></div>
                              <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Data Nascita</Label><Input type="date" className="h-9 text-xs" value={traineeForm.birthDate || ""} onChange={e=>setTraineeForm({...traineeForm, birthDate:e.target.value})} /></div>
                              <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Email</Label><Input type="email" className="h-9 text-xs" value={traineeForm.email || ""} onChange={e=>setTraineeForm({...traineeForm, email:e.target.value})} /></div>
                              <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Telefono</Label><Input className="h-9 text-xs" value={traineeForm.phone || ""} onChange={e=>setTraineeForm({...traineeForm, phone:e.target.value})} /></div>
                            </div>
                            <Button size="sm" className="w-full font-black uppercase text-[10px] h-10 rounded-xl" onClick={()=>handleAddOrUpdateTrainee(idx)}>{editingTraineeId?.itemIdx===idx ? "Salva Modifica" : "Aggiungi Partecipante"}</Button>
                          </div>
                          {item.trainees && item.trainees.length > 0 && (<div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-2">{item.trainees.map((t, tIdx) => (<div key={tIdx} className="p-3 bg-white rounded-xl border flex items-center justify-between group/t transition-all"><div className="min-w-0 pr-2"><div className="flex items-center gap-2"><p className="text-xs font-black uppercase truncate">{t.name}</p>{t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}</div><p className="text-[8px] font-bold text-slate-400 uppercase">{t.jobRole} • {t.birthPlace} ({t.birthDate})</p></div><div className="flex gap-1 opacity-0 group-hover/t:opacity-100"><Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={()=>{setTraineeForm({...t}); setEditingTraineeId({itemIdx:idx, traineeId:t.id!});}}><Edit2 className="h-3 w-3" /></Button><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={()=>{const n=[...(wizardContractData.items||[])]; n[idx].trainees=n[idx].trainees?.filter((_,ti)=>ti!==tIdx); n[idx].qty=n[idx].trainees?.length||0; setWizardContractData({...wizardContractData, items:n});}}><Trash2 className="h-3.5 w-3.5" /></Button></div></div>))}</div>)}
                        </div>
                      )}
                    </Card>
                  );})}</div></ScrollArea>
              )}
              {wizardStep === 4 && (
                <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-10 pb-12"><h3 className="text-xl font-black uppercase tracking-tight px-2 flex items-center gap-2"><MessageSquare className="h-5 w-5 text-primary" /> Note e Allegati Lavorazione</h3><Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-6"><div className="space-y-3"><Label className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><StickyNote className="h-4 w-4" /> Comunicazioni per l'Ufficio</Label><Textarea placeholder="Istruzioni operative..." className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner p-6 text-base font-medium" value={wizardContractData.officeNotes || ""} onChange={e=>setWizardContractData({...wizardContractData, officeNotes:e.target.value})} /></div><Separator /><div className="space-y-4"><div className="flex items-center justify-between"><Label className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><Paperclip className="h-4 w-4" /> Documentazione Allegata</Label><Button variant="outline" size="sm" className="rounded-xl font-bold gap-2 h-9 border-primary text-primary" onClick={()=>attachmentInputRef.current?.click()} disabled={isUploadingAttachment}>{isUploadingAttachment ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />} Carica File</Button></div><div className="grid grid-cols-1 md:grid-cols-2 gap-3">{wizardContractData.attachments?.map((file, i) => (<div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border group"><div className="flex items-center gap-3"><div className="p-2 bg-white rounded-lg border text-primary"><FileText className="h-4 w-4" /></div><div className="flex flex-col"><span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span><span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span></div></div><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={()=>setWizardContractData({...wizardContractData, attachments:wizardContractData.attachments?.filter((_,idx)=>idx!==i)})}><Trash2 className="h-4 w-4" /></Button></div>))}</div></div></Card></div><input type="file" className="hidden" ref={attachmentInputRef} onChange={async (e)=>{const file=e.target.files?.[0]; if(!file)return; setIsUploadingAttachment(true); try { const path=`attachments/wizard/${Date.now()}_${file.name}`; const url=await uploadFileToStorage(storage,file,path); setWizardContractData(prev=>({...prev, attachments:[...(prev.attachments||[]),{name:file.name,size:(file.size/1024).toFixed(1)+" KB",url}]})); toast({title:"Allegato caricato"}); } catch(err){toast({title:"Errore caricamento",variant:"destructive"});} finally {setIsUploadingAttachment(false); if(e.target) e.target.value="";} }} /></ScrollArea>
              )}
              {wizardStep === 5 && (
                <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-10 pb-20"><div className="grid grid-cols-1 md:grid-cols-2 gap-10"><Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-8"><div className="space-y-6"><RadioGroup value={wizardContractData.adjustmentType || 'none'} onValueChange={(v:any)=>setWizardContractData({...wizardContractData, adjustmentType:v})} className="grid grid-cols-3 gap-4"><div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center", wizardContractData.adjustmentType==='none' ? "bg-primary text-white border-primary shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setWizardContractData({...wizardContractData, adjustmentType:'none', adjustmentPercentage:0})}><Label className="text-[9px] font-black uppercase cursor-pointer">Nessuna</Label></div><div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center", wizardContractData.adjustmentType==='discount' ? "bg-green-600 text-white border-green-600 shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setWizardContractData({...wizardContractData, adjustmentType:'discount'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Sconto</Label></div><div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center", wizardContractData.adjustmentType==='surcharge' ? "bg-orange-600 text-white border-orange-600 shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setWizardContractData({...wizardContractData, adjustmentType:'surcharge'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Maggior.</Label></div></RadioGroup>{wizardContractData.adjustmentType!=='none' && (<div className="space-y-3 animate-in slide-in-from-top-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Percentuale Rettifica (%)</Label><Input type="number" value={wizardContractData.adjustmentPercentage||0} onChange={e=>setWizardContractData({...wizardContractData, adjustmentPercentage:parseFloat(e.target.value)||0})} className="h-14 rounded-2xl text-2xl font-black text-center border-none bg-slate-50 shadow-inner" /></div>)}<Separator /><div className="space-y-4"><div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary">Acconto Iniziale (€)</Label><Input type="number" step="0.01" value={wizardContractData.initialPayment||0} onChange={e=>setWizardContractData({...wizardContractData, initialPayment:parseFloat(e.target.value)||0})} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black text-primary" /></div><div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Metodo Pagamento</Label><Select value={wizardContractData.paymentMethod||"bonifico"} onValueChange={v=>setWizardContractData({...wizardContractData, paymentMethod:v})}><SelectTrigger className="h-11 rounded-xl font-bold bg-slate-50 border-none shadow-inner"><SelectValue placeholder="Scegli..." /></SelectTrigger><SelectContent><SelectItem value="bonifico">Bonifico</SelectItem><SelectItem value="contanti">Contanti</SelectItem><SelectItem value="assegno">Assegno</SelectItem><SelectItem value="woocommerce">Woocommerce</SelectItem><SelectItem value="stripe">Stripe</SelectItem><SelectItem value="ts_pay">TsPay</SelectItem><SelectItem value="pagamento_rateale">Pagamento Rateale</SelectItem><SelectItem value="incassato_consulente">Incassato Consulente</SelectItem></SelectContent></Select></div>{wizardContractData.paymentMethod === 'pagamento_rateale' && (<div className="grid grid-cols-2 gap-4 animate-in fade-in"><div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">N. Rate</Label><Select value={wizardContractData.installmentsCount?.toString()||"2"} onValueChange={v=>setWizardContractData({...wizardContractData, installmentsCount:parseInt(v)})}><SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner"><SelectValue /></SelectTrigger><SelectContent>{[2,3,4,5,6,7,8,9,10,11,12].map(n=>(<SelectItem key={n} value={n.toString()}>{n} Rate</SelectItem>))}</SelectContent></Select></div><div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Data Prima Rata</Label><Input type="date" className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={wizardContractData.firstInstallmentDate||""} onChange={e=>setWizardContractData({...wizardContractData, firstInstallmentDate:e.target.value})} /></div></div>)}</div></div></Card><div className="p-10 rounded-[2.5rem] bg-primary text-white shadow-2xl space-y-8 flex flex-col justify-center"><p className="text-[10px] font-black uppercase opacity-70 tracking-widest text-center">Riepilogo Finale Offerta</p><div className="space-y-8"><div className="flex justify-between items-end border-b border-white/20 pb-4"><div><p className="text-[9px] font-bold uppercase opacity-60">Tot. Imponibile Rett.</p><p className="text-2xl font-bold">€{financialSummary.taxable.toLocaleString('it-IT')}</p></div><div className="text-right"><p className="text-[9px] font-bold uppercase opacity-60">IVA Totale</p><p className="text-2xl font-bold">€{financialSummary.vat.toLocaleString('it-IT')}</p></div></div><div className="flex justify-between items-center py-4 border-b border-white/20"><p className="text-xs font-black uppercase">Totale Lordo</p><p className="text-5xl font-black tracking-tighter">€{financialSummary.grandTotal.toLocaleString('it-IT')}</p></div>{wizardContractData.paymentMethod === 'pagamento_rateale' && wizardInstallments.length > 0 && (<div className="space-y-3 pt-4"><p className="text-[10px] font-black uppercase opacity-50 tracking-widest">Piano Rateale Stimato</p><div className="grid grid-cols-2 gap-y-2 gap-x-6">{wizardInstallments.map((inst, i)=>(<div key={i} className="flex justify-between text-[11px] font-bold border-b border-white/10 pb-1"><span>{inst.date}</span><span>€{inst.amount.toLocaleString('it-IT')}</span></div>))}</div></div>)}</div></div></div></div></ScrollArea>
              )}
              {wizardStep === 6 && (
                <ScrollArea className="h-full p-10 animate-in fade-in"><div className="max-w-2xl mx-auto space-y-10 text-center pb-12"><div className="inline-flex p-4 bg-primary/10 text-primary rounded-3xl mb-4"><PenTool className="h-12 w-12" /></div><h3 className="text-3xl font-black">Sottoscrizione Digitale</h3><Card className="p-8 rounded-[3rem] bg-white shadow-xl space-y-8 border-none"><Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}><TabsList className="bg-slate-100 p-1 rounded-xl w-full"><TabsTrigger value="grafica" className="flex-1 font-black text-[10px] uppercase">Grafica</TabsTrigger><TabsTrigger value="otp" className="flex-1 font-black text-[10px] uppercase">WhatsApp</TabsTrigger><TabsTrigger value="email_otp" className="flex-1 font-black text-[10px] uppercase">Email</TabsTrigger></TabsList></Tabs>{signatureMethod === 'grafica' ? (<div className="space-y-4 flex flex-col items-center"><div className="bg-slate-50 border-2 border-dashed rounded-3xl w-full h-[250px] overflow-hidden shadow-inner"><canvas ref={canvasRef} width={500} height={250} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onTouchStart={startDrawing} onTouchEnd={stopDrawing} onTouchMove={draw} className="w-full h-full cursor-crosshair touch-none" /></div><Button variant="ghost" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,250);setHasSignature(false);}} className="text-[10px] font-black uppercase text-destructive">Pulisci Firma</Button></div>) : (<div className="space-y-6">{!otpSent ? (<Button className="w-full h-14 bg-primary text-white font-black rounded-2xl shadow-lg uppercase text-xs" onClick={async () => {
                        const targetEmail = selectedClient.email; const targetPhone = selectedClient.phone; const code = Math.floor(100000 + Math.random() * 900000).toString(); setRandomOtp(code); setOtpSent(true);
                        const msg = `gentile cliente il codice per la validazione della lavorazione contratto é: ${code} . lo comunichi al proprio consulente per validare l'accettazione.`;
                        if (signatureMethod === 'otp') window.open(`https://wa.me/${targetPhone?.replace(/\s+/g,'')}?text=${encodeURIComponent(msg)}`, '_blank');
                        else { if (mailSettings?.enabled && targetEmail) { setIsSendingMail(true); try { await sendOtpEmail(mailSettings, targetEmail!, code, 'contratto'); toast({ title: "Email Inviata" }); } catch (error) { window.location.href = `mailto:${targetEmail}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`; } finally { setIsSendingMail(false); } } else if (targetEmail) window.location.href = `mailto:${targetEmail}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`; }
                      }} disabled={isSendingMail}>{isSendingMail && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Invia Codice Validazione</Button>) : (<div className="space-y-4"><Label className="text-[10px] font-black uppercase">Inserisci Codice</Label><Input placeholder="••••••" className="h-16 text-center text-3xl font-black rounded-2xl tracking-[0.5em] bg-slate-50 border-none shadow-inner" value={enteredOtp||""} onChange={e=>setEnteredOtp(e.target.value)} maxLength={6} /><Button variant="link" size="sm" className="text-[10px] font-bold" onClick={()=>setOtpSent(false)}>Invia di nuovo</Button></div>)}</div>)}</Card></div></ScrollArea>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between shrink-0">
              <Button variant="ghost" className="font-bold h-12 px-8 rounded-xl" onClick={() => wizardStep > 1 ? setWizardStep(wizardStep - 1) : setIsContractWizardOpen(false)}>{wizardStep === 1 ? "Annulla" : "Indietro"}</Button>
              <Button onClick={() => wizardStep < 6 ? setWizardStep(wizardStep + 1) : handleFinalizeContract('active')} disabled={(wizardStep === 6 && (signatureMethod === 'grafica' ? !hasSignature : enteredOtp !== randomOtp))} className="font-black px-12 rounded-xl h-14 bg-primary text-white shadow-lg gap-2">{wizardStep === 6 ? "Acquisisci" : "Avanti"} <ChevronRight className="h-5 w-5" /></Button>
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

        {/* Modal Aggiungi al Piano */}
        <Dialog open={!!itemToPlan} onOpenChange={(open) => !open && setItemToPlan(null)}>
          <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-purple-50/50"><div className="flex items-center gap-4"><div className="p-3 bg-purple-600 text-white rounded-2xl shadow-lg"><CalendarPlus className="h-8 w-8" /></div><div><DialogTitle className="text-xl font-black">Pianifica Intervento</DialogTitle><p className="text-[10px] font-bold uppercase text-purple-600 mt-1">Seleziona il piano di destinazione</p></div></div></DialogHeader>
            <div className="p-8 space-y-4 bg-white max-h-[60vh] overflow-y-auto">
              {activePlans.length > 0 ? (
                <div className="grid gap-3">{activePlans.map(plan => (<Button key={plan.id} variant="outline" className="justify-between h-auto py-4 rounded-2xl px-5 border-slate-100 hover:border-purple-600 hover:bg-purple-50 group text-left" onClick={() => handleAddToPlan(plan.id)}><div className="flex flex-col min-w-0 pr-4"><span className="font-black text-xs uppercase text-slate-800 group-hover:text-purple-700 truncate">{plan.title}</span><span className="text-[9px] font-bold text-muted-foreground uppercase mt-1">{plan.startDate} — {plan.endDate}</span></div><ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-purple-600 transition-all shrink-0" /></Button>))}</div>
              ) : (<div className="text-center py-10 space-y-4"><div className="p-4 bg-slate-50 rounded-full w-fit mx-auto"><CalendarRange className="h-8 w-8 text-slate-200" /></div><p className="text-xs font-bold text-slate-400 uppercase px-6 leading-relaxed">Nessun piano di lavoro attivo trovato.</p></div>)}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-center shrink-0"><Button variant="ghost" onClick={() => setItemToPlan(null)} className="font-black text-xs uppercase rounded-xl h-10 px-8">Annulla</Button></DialogFooter>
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
                <Button className="h-14 rounded-2xl font-black uppercase text-xs gap-3 bg-primary shadow-lg shadow-primary/20" onClick={async () => { if (lastAcquiredContractId && selectedClient.email) { await sendDocumentNotificationEmail(mailSettings, selectedClient.email, lastAcquiredContractId, 'contratto', selectedClient.name, window.location.origin); toast({ title: "Link Inviato" }); } setIsPostAcquisitionModalOpen(false); }}>
                  <Send className="h-5 w-5" /> Invia Link al Cliente
                </Button>
                <Button variant="ghost" className="h-12 rounded-xl font-bold uppercase text-[10px] text-slate-400" onClick={() => setIsPostAcquisitionModalOpen(false)}>Invia in seguito</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal Emetti Verbale Wizard */}
        <Dialog open={isReportWizardOpen} onOpenChange={setIsReportWizardOpen}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
             <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
               <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                    <ClipboardCheck className="h-8 w-8" />
                  </div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">Emissione Verbale Ispezione</DialogTitle>
                    <p className="text-xs text-primary font-bold uppercase">Step {reportStep} di 5</p>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  {[1,2,3,4,5].map(s => (
                    <div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= reportStep ? "bg-primary" : "bg-slate-200")} />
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
                        <div className="space-y-6">
                          <Label className="text-[11px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-2">
                            <Building2 className="h-4 w-4" /> Committente Selezionato
                          </Label>
                          <div className="p-6 rounded-[2rem] border-2 border-primary bg-primary/5 ring-2 ring-primary/10 flex items-center justify-between">
                            <div className="min-w-0 pr-4">
                              <p className="font-black text-sm uppercase text-slate-800 truncate">{selectedClient.name}</p>
                              <p className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1.5 mt-1">
                                <MapPin className="h-3.5 w-3.5" /> {selectedClient.address}, {selectedClient.city} ({selectedClient.province})
                              </p>
                            </div>
                            <CheckCircle2 className="h-6 w-6 text-primary" />
                          </div>
                        </div>
                      </Card>
                    </div>
                  </ScrollArea>
                )}
                {reportStep === 2 && (
                  <ScrollArea className="h-full p-10">
                    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
                      <h3 className="text-xl font-black uppercase tracking-tight px-2 flex items-center gap-2 mb-4">
                        <ListChecks className="h-5 w-5 text-primary" /> Checklist di Conformità
                      </h3>
                      {inspectionData.checklist.map((item, idx) => (
                        <Card key={idx} className="rounded-[2rem] border-none shadow-lg bg-white overflow-hidden group hover:ring-2 ring-primary/5 transition-all">
                          <CardContent className="p-8 flex flex-col md:flex-row items-center justify-between gap-8">
                            <div className="flex-1 space-y-3 w-full">
                              <p className="text-base font-black uppercase text-slate-800 leading-tight">{item.label}</p>
                              <Input placeholder="Aggiungi osservazioni..." className="h-10 text-[11px] font-medium bg-slate-50 border-none shadow-inner rounded-xl px-4" value={item.notes || ""} onChange={(e) => { const nl = [...inspectionData.checklist]; nl[idx].notes = e.target.value; setInspectionData({...inspectionData, checklist: nl}); }} />
                            </div>
                            <RadioGroup value={item.status} onValueChange={(v: any) => { const nl = [...inspectionData.checklist]; nl[idx].status = v; setInspectionData({...inspectionData, checklist: nl}); }} className="flex gap-3 shrink-0">
                              <div className={cn("px-6 py-3 rounded-2xl cursor-pointer border-2 transition-all text-center min-w-[120px]", item.status === 'conforme' ? "bg-green-600 border-green-600 text-white shadow-lg" : "bg-white border-slate-100 text-slate-400")} onClick={() => { const nl = [...inspectionData.checklist]; nl[idx].status = 'conforme'; setInspectionData({...inspectionData, checklist: nl}); }}>
                                <Label className="text-[10px] font-black uppercase cursor-pointer tracking-widest">Conforme</Label>
                              </div>
                              <div className={cn("px-6 py-3 rounded-2xl cursor-pointer border-2 transition-all text-center min-w-[120px]", item.status === 'non_conforme' ? "bg-red-600 border-red-600 text-white shadow-lg" : "bg-white border-slate-100 text-slate-400")} onClick={() => { const nl = [...inspectionData.checklist]; nl[idx].status = 'non_conforme'; setInspectionData({...inspectionData, checklist: nl}); }}>
                                <Label className="text-[10px] font-black uppercase cursor-pointer tracking-widest">Non Conf.</Label>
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
                          <Button variant="outline" size="sm" className="rounded-xl h-10 px-6 font-black uppercase text-[10px] gap-2 border-primary text-primary" onClick={() => setInspectionData({ ...inspectionData, tamponi: [...inspectionData.tamponi, { id: `T-${Date.now()}-${Math.random()}`, analysisId: "", analysisName: "", time: format(new Date(), 'HH:mm'), description: "", pointDescription: "" }] })}>
                            <Plus className="h-4 w-4" /> Aggiungi Tampone
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {inspectionData.tamponi.map((t, i) => (
                            <Card key={t.id} className="p-8 rounded-[2rem] bg-white shadow-xl border-none relative group animate-in zoom-in-95">
                              <Button variant="ghost" size="icon" className="absolute top-4 right-4 h-10 w-10 text-destructive bg-red-50 hover:bg-red-100 rounded-xl" onClick={() => setInspectionData({ ...inspectionData, tamponi: inspectionData.tamponi.filter(item => item.id !== t.id) })}>
                                <Trash2 className="h-5 w-5" />
                              </Button>
                              <div className="space-y-6">
                                <div className="space-y-2">
                                  <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Tipologia Analisi</Label>
                                  <Select value={t.analysisId} onValueChange={(v) => { const name = inspectionSettings.tamponi.find(x => x.id === v)?.name || ""; const nl = [...inspectionData.tamponi]; nl[i] = { ...nl[i], analysisId: v, analysisName: name }; setInspectionData({ ...inspectionData, tamponi: nl }); }}>
                                    <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-xs"><SelectValue placeholder="Seleziona analisi..." /></SelectTrigger>
                                    <SelectContent>{inspectionSettings.tamponi.map(a => <SelectItem key={a.id} value={a.id} className="font-bold text-xs">{a.name}</SelectItem>)}</SelectContent>
                                  </Select>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Punto</Label>
                                    <Input placeholder="es. Bancone..." value={t.pointDescription || ""} onChange={(e) => { const nl = [...inspectionData.tamponi]; nl[i].pointDescription = e.target.value; setInspectionData({ ...inspectionData, tamponi: nl }); }} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-medium text-xs" />
                                  </div>
                                  <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Ora</Label>
                                    <Input type="time" value={t.time || ""} onChange={(e) => { const nl = [...inspectionData.tamponi]; nl[i].time = e.target.value; setInspectionData({ ...inspectionData, tamponi: nl }); }} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-xs" />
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
                          <Button variant="outline" size="sm" className="rounded-xl h-10 px-6 font-black uppercase text-[10px] gap-2 border-blue-200 text-blue-600" onClick={() => setInspectionData({ ...inspectionData, prelieviAcqua: [...inspectionData.prelieviAcqua, { id: `W-${Date.now()}-${Math.random()}`, analysisId: "", analysisName: "", time: format(new Date(), 'HH:mm'), temperature: "", description: "", pointDescription: "" }] })}>
                            <Plus className="h-4 w-4" /> Aggiungi Acqua
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {inspectionData.prelieviAcqua.map((w, i) => (
                            <Card key={w.id} className="p-8 rounded-[2rem] bg-white shadow-xl border-none relative group animate-in zoom-in-95">
                              <Button variant="ghost" size="icon" className="absolute top-4 right-4 h-10 w-10 text-destructive bg-red-50 hover:bg-red-100 rounded-xl" onClick={() => setInspectionData({ ...inspectionData, prelieviAcqua: inspectionData.prelieviAcqua.filter(item => item.id !== w.id) })}>
                                <Trash2 className="h-5 w-5" />
                              </Button>
                              <div className="space-y-6">
                                <div className="space-y-2">
                                  <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Tipologia Analisi</Label>
                                  <Select value={w.analysisId} onValueChange={(v) => { const name = inspectionSettings.acqua.find(x => x.id === v)?.name || ""; const nl = [...inspectionData.prelieviAcqua]; nl[i] = { ...nl[i], analysisId: v, analysisName: name }; setInspectionData({ ...inspectionData, prelieviAcqua: nl }); }}>
                                    <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-xs"><SelectValue placeholder="Seleziona analisi..." /></SelectTrigger>
                                    <SelectContent>{inspectionSettings.acqua.map(a => <SelectItem key={a.id} value={a.id} className="font-bold text-xs">{a.name}</SelectItem>)}</SelectContent>
                                  </Select>
                                </div>
                                <div className="grid grid-cols-3 gap-4">
                                  <div className="col-span-1 space-y-2">
                                    <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Punto</Label>
                                    <Input placeholder="es. Cucina..." value={w.pointDescription || ""} onChange={(e) => { const nl = [...inspectionData.prelieviAcqua]; nl[i].pointDescription = e.target.value; setInspectionData({ ...inspectionData, prelieviAcqua: nl }); }} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-medium text-xs" />
                                  </div>
                                  <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Temp. (&deg;C)</Label>
                                    <Input type="number" step="0.1" placeholder="0.0" value={w.temperature || ""} onChange={(e) => { const nl = [...inspectionData.prelieviAcqua]; nl[i].temperature = e.target.value; setInspectionData({ ...inspectionData, prelieviAcqua: nl }); }} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black text-blue-600 text-xs" />
                                  </div>
                                  <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Ora</Label>
                                    <Input type="time" value={w.time || ""} onChange={(e) => { const nl = [...inspectionData.prelieviAcqua]; nl[i].time = e.target.value; setInspectionData({ ...inspectionData, prelieviAcqua: nl }); }} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-xs" />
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
                          <Button variant="outline" size="sm" className="rounded-xl h-10 px-6 font-black uppercase text-[10px] gap-2 border-orange-200 text-orange-600" onClick={() => setInspectionData({ ...inspectionData, prelieviAlimenti: [...inspectionData.prelieviAlimenti, { id: `A-${Date.now()}-${Math.random()}`, analysisId: "", analysisName: "", time: format(new Date(), 'HH:mm'), description: "", pointDescription: "" }] })}>
                            <Plus className="h-4 w-4" /> Aggiungi Alimento
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {inspectionData.prelieviAlimenti.map((a, i) => (
                            <Card key={a.id} className="p-8 rounded-[2rem] bg-white shadow-xl border-none relative group animate-in zoom-in-95">
                              <Button variant="ghost" size="icon" className="absolute top-4 right-4 h-10 w-10 text-destructive bg-red-50 hover:bg-red-100 rounded-xl" onClick={() => setInspectionData({ ...inspectionData, prelieviAlimenti: inspectionData.prelieviAlimenti.filter(item => item.id !== a.id) })}>
                                <Trash2 className="h-5 w-5" />
                              </Button>
                              <div className="space-y-6">
                                <div className="space-y-2">
                                  <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Tipologia Analisi</Label>
                                  <Select value={a.analysisId} onValueChange={(v) => { const name = inspectionSettings.alimenti.find(x => x.id === v)?.name || ""; const nl = [...inspectionData.prelieviAlimenti]; nl[i] = { ...nl[i], analysisId: v, analysisName: name }; setInspectionData({ ...inspectionData, prelieviAlimenti: nl }); }}>
                                    <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-xs"><SelectValue placeholder="Seleziona analisi..." /></SelectTrigger>
                                    <SelectContent>{inspectionSettings.alimenti.map(al => <SelectItem key={al.id} value={al.id} className="font-bold text-xs">{al.name}</SelectItem>)}</SelectContent>
                                  </Select>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Punto</Label>
                                    <Input placeholder="es. Frigo n.1..." value={a.pointDescription || ""} onChange={(e) => { const nl = [...inspectionData.prelieviAlimenti]; nl[i].pointDescription = e.target.value; setInspectionData({ ...inspectionData, prelieviAlimenti: nl }); }} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-medium text-xs" />
                                  </div>
                                  <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Ora</Label>
                                    <Input type="time" value={a.time || ""} onChange={(e) => { const nl = [...inspectionData.prelieviAlimenti]; nl[i].time = e.target.value; setInspectionData({ ...inspectionData, prelieviAlimenti: nl }); }} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-xs" />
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
                      <div><h3 className="text-2xl font-black uppercase tracking-tight text-slate-800">Relazione Tecnica e Note</h3><p className="text-xs text-muted-foreground font-medium uppercase mt-1">Usa l'IA per trasformare i tuoi appunti in un verbale professionale.</p></div>
                      <Button variant="outline" className="rounded-2xl font-black uppercase text-[11px] gap-2 h-12 px-6 bg-white shadow-lg" onClick={() => {if(reportNotes) handleAiPopulate(reportNotes)}} disabled={isSuggesting}>{isSuggesting ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <Wand2 className="h-4 w-4 text-primary" />} Ottimizza con AI Assistant</Button>
                    </div>
                    <Textarea placeholder="Scrivi qui i tuoi appunti o le prescrizioni tecniche..." className="flex-1 text-lg p-10 border-none bg-white rounded-[3rem] shadow-2xl resize-none font-medium leading-relaxed" value={reportNotes} onChange={(e) => setReportNotes(e.target.value)} />
                  </div>
                )}
                {reportStep === 5 && (
                  <ScrollArea className="h-full p-10">
                    <div className="max-w-2xl mx-auto space-y-10 text-center pb-12">
                      <div className="inline-flex p-5 bg-primary/10 text-primary rounded-[2rem] mb-4 shadow-inner"><PenTool className="h-14 w-14" /></div>
                      <h3 className="text-3xl font-black tracking-tight text-slate-900">Sottoscrizione Digitale</h3>
                      <Card className="p-10 rounded-[3rem] bg-white shadow-2xl space-y-10 border-none">
                        <Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}><TabsList className="bg-slate-100 p-1.5 rounded-2xl w-full h-14"><TabsTrigger value="grafica" className="flex-1 font-black text-xs uppercase rounded-xl">Firma Grafica</TabsTrigger><TabsTrigger value="otp" className="flex-1 font-black text-xs uppercase rounded-xl">WhatsApp</TabsTrigger><TabsTrigger value="email_otp" className="flex-1 font-black text-xs uppercase rounded-xl">Email</TabsTrigger></TabsList></Tabs>
                        {signatureMethod === 'grafica' ? (
                          <div className="space-y-6 flex flex-col items-center">
                            <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2.5rem] w-full h-[280px] overflow-hidden shadow-inner relative"><canvas ref={canvasRef} width={500} height={280} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={stopDrawing} className="w-full h-full cursor-crosshair touch-none" />{!hasSignature && <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 flex-col gap-2"><PenTool className="h-10 w-10" /><span className="text-[10px] font-black uppercase tracking-widest">Firma qui</span></div>}</div>
                            <Button variant="ghost" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,280);setHasSignature(false);}} className="text-[10px] font-black uppercase text-destructive tracking-widest">Pulisci Firma</Button>
                          </div>
                        ) : (
                          <div className="space-y-8">
                            {!otpSent ? (<Button className="w-full h-16 bg-primary text-white font-black rounded-2xl shadow-xl text-lg uppercase tracking-tight" onClick={() => handleSendOtp(signatureMethod)} disabled={isSendingMail}>{isSendingMail && <Loader2 className="h-6 w-6 animate-spin mr-3" />}Invia Codice Validazione</Button>) : (<div className="space-y-6"><Label className="text-[10px] uppercase font-black text-slate-400">Inserisci Codice</Label><Input placeholder="••••••" className="h-20 text-center text-5xl font-black rounded-[2rem] tracking-[0.5em] shadow-inner bg-slate-50 border-none text-primary" value={enteredOtp} onChange={e=>setEnteredOtp(e.target.value)} maxLength={6} /><Button variant="link" size="sm" className="text-[11px] uppercase font-black text-slate-400" onClick={() => setOtpSent(false)}>Invia un nuovo codice</Button></div>)}
                          </div>
                        )}
                      </Card>
                    </div>
                  </ScrollArea>
                )}
             </div>
             <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between shrink-0">
               <Button variant="ghost" onClick={()=>reportStep > 1 ? setReportStep(reportStep-1) : setIsReportWizardOpen(false)} className="font-bold h-12 px-8 rounded-xl">{reportStep===1 ? "Annulla" : "Indietro"}</Button>
               <Button onClick={()=>reportStep < 5 ? setReportStep(reportStep+1) : handleFinalizeReport()} disabled={(reportStep === 5 && (signatureMethod === 'grafica' ? !hasSignature : enteredOtp !== randomOtp))} className="font-black px-12 rounded-xl h-14 bg-primary text-white shadow-lg shadow-primary/20 gap-2">{reportStep===5 ? "Finalizza Verbale" : "Avanti"} <ChevronRight className="h-6 w-6" /></Button>
             </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Caricamento Documenti Aziendali */}
        <Dialog open={isUploadDocModalOpen} onOpenChange={setIsUploadDocModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2.5rem] p-0 border-none shadow-2xl overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><Upload className="h-8 w-8" /></div>
                <DialogTitle className="text-2xl font-black">Carica Documenti</DialogTitle>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6">
              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Categoria Documento</Label>
                  <Select value={uploadCategory} onValueChange={(v) => { setUploadCategory(v); setUploadSubcategory(""); }}>
                    <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue placeholder="Scegli..." /></SelectTrigger>
                    <SelectContent>
                      {documentCategories.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Sottocategoria</Label>
                  <Select value={uploadSubcategory} onValueChange={setUploadSubcategory} disabled={!uploadCategory}>
                    <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue placeholder="Scegli..." /></SelectTrigger>
                    <SelectContent>
                      {documentCategories.find(c => c.name === uploadCategory)?.subcategories.map((s, i) => (
                        <SelectItem key={i} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-4 pt-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Data di Scadenza</Label>
                    <div className="flex items-center space-x-2">
                      <Checkbox id="no-expiry" checked={uploadHasNoExpiry} onCheckedChange={(v) => setUploadHasNoExpiry(!!v)} />
                      <Label htmlFor="no-expiry" className="text-[10px] font-black uppercase cursor-pointer">Senza scadenza</Label>
                    </div>
                  </div>
                  {!uploadHasNoExpiry && (
                    <Input type="date" value={uploadExpiry} onChange={e => setUploadExpiry(e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" />
                  )}
                </div>
                <div className="space-y-2 pt-4">
                  <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Seleziona File (PDF)</Label>
                  <Input 
                    type="file" 
                    multiple 
                    accept=".pdf" 
                    className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold cursor-pointer"
                    onChange={e => setSelectedDocFiles(Array.from(e.target.files || []))}
                  />
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setIsUploadDocModalOpen(false)} className="font-bold">Annulla</Button>
              <Button onClick={handleUploadDocs} disabled={isUploadingDocs || selectedDocFiles.length === 0 || !uploadCategory} className="font-black px-10 h-12 rounded-xl shadow-lg">
                {isUploadingDocs ? <Loader2 className="h-4 w-4 animate-spin" /> : "Carica File"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*,.pdf" onChange={handleTraineeAiScan} />
        <input type="file" className="hidden" ref={traineeExcelInputRef} accept=".xlsx,.xls" onChange={(e)=>targetTraineeItemIdx!==null && handleTraineeExcelImport(e, targetTraineeItemIdx)} />
      </div>
    </DashboardLayout>
  );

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
    if(!isDrawing || !canvasRef.current)return; const ctx=canvasRef.current.getContext('2d'); if(!ctx)return;
    const rect=canvasRef.current.getBoundingClientRect(); const clientX=(e.touches && e.touches[0])?e.touches[0].clientX:e.clientX; const clientY=(e.touches && e.touches[0])?e.touches[0].clientY:e.clientY;
    ctx.lineTo(clientX-rect.left, clientY-rect.top); ctx.stroke(); ctx.beginPath(); ctx.moveTo(clientX-rect.left, clientY-rect.top); setHasSignature(true);
  }
}
