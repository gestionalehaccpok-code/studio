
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
  RotateCcw,
  ListChecks,
  Receipt
} from "lucide-react";
import { useState, useEffect, useMemo, useRef, Suspense } from "react";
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
import { sendOtpEmail, sendDocumentNotificationEmail } from "@/app/lib/mail-actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function calculateSlaDate(startDate: Date): string {
  let date = new Date(startDate);
  let daysAdded = 0;
  while (daysAdded < 15) {
    date.setDate(date.getDate() + 1);
    const day = date.getDay();
    if (day !== 0 && day !== 6) daysAdded++;
  }
  return format(date, 'yyyy-MM-dd');
}

const safeFormatDate = (dateStr?: string) => {
  if (!dateStr) return "—";
  try {
    if (dateStr.includes('-')) {
      const parts = dateStr.split('-');
      if (parts[0].length === 4) {
        const d = parseISO(dateStr);
        if (isValid(d)) return format(d, "dd-MM-yyyy");
      }
    }
    return dateStr;
  } catch (e) { return dateStr; }
};

function ContrattiContent() {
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
  const [detailTechnicalDeadline, setDetailTechnicalDeadline] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);

  // Template Import States
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [targetTemplateContractId, setTargetTemplateContractId] = useState<string | null>(null);
  const [targetTemplateItemIdx, setTargetTemplateItemIdx] = useState<number | 'global' | null>(null);

  // Checklist labels and states
  const [newCheckLabels, setNewCheckLabels] = useState<Record<string, string>>({});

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
    initialPaymentStatus: "paid",
    installmentsCount: 1,
    globalAssignedToIds: [],
    attachments: [],
    officeNotes: "",
    technicalDeadline: calculateSlaDate(new Date())
  });

  // Payment Management
  const [newPaymentAmount, setNewPaymentAmount] = useState<string>("");
  const [newPaymentDate, setNewPaymentDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [newPaymentMethod, setNewPaymentMethod] = useState<string>("bonifico");
  const [newPaymentNote, setNewPaymentNote] = useState<string>("");

  // Integration State
  const [isIntegrationModalOpen, setIsIntegrationModalOpen] = useState(false);
  const [integrationMessage, setIntegrationMessage] = useState("");
  const [integrationFiles, setIntegrationFiles] = useState<Array<{ name: string, size: string, file: File }>>([]);
  const [isSavingIntegration, setIsSavingIntegration] = useState(false);
  const [editingIntegrationId, setEditingIntegrationId] = useState<string | null>(null);
  const [editIntegrationMessage, setEditIntegrationMessage] = useState("");

  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({ name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false, trainingType: 'nuova' });
  const [editingTraineeId, setEditingTraineeId] = useState<{ itemIdx: number, traineeId: string } | null>(null);
  const [isScanningTrainees, setIsScanningTrainees] = useState(false);
  const [targetTraineeItemIdx, setTargetTraineeItemIdx] = useState<number | null>(null);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser || !allUsers.length) return null;
    return allUsers.find(u => u.id === authUser.uid) || allUsers.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, allUsers]);

  const isAdminOrOffice = useMemo(() => {
    if (!currentUserProfile) return false;
    return currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio' || currentUserProfile.email === 'vinsystem@chemichal.net';
  }, [currentUserProfile]);

  const selectedViewContract = useMemo(() => allJobs.find(j => j.id === viewingContractId), [allJobs, viewingContractId]);
  const selectedViewClient = useMemo(() => allClients.find(c => c.id === selectedViewContract?.clientId), [allClients, selectedViewContract]);
  const currentLogo = companySettings.logoUrl || PlaceHolderImages.find(img => img.id === 'chemichal-logo')?.imageUrl;
  const selectedPaymentContract = useMemo(() => allJobs.find(j => j.id === viewingPaymentsId), [allJobs, viewingPaymentsId]);

  // CALCOLI FINANZIARI
  const financialSummary = useMemo(() => {
    const items = newContractData.items || [];
    const adjType = newContractData.adjustmentType || 'none';
    const adjPerc = newContractData.adjustmentPercentage || 0;
    const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
    let taxable = 0; let vat = 0;
    items.forEach(item => {
      const billable = item.trainees?.length ? item.trainees.filter(t => !t.isFree).length : (item.qty || 1);
      const base = item.price * billable * adjFactor;
      taxable += base; vat += base * ((item.taxRate ?? 22) / 100);
    });
    return { taxable, vat, grandTotal: taxable + vat };
  }, [newContractData.items, newContractData.adjustmentType, newContractData.adjustmentPercentage]);

  const { taxable: adjustedTotal, grandTotal, vat: totalVat } = financialSummary;

  const wizardInstallments = useMemo(() => {
    if (!newContractData.installmentsCount || newContractData.installmentsCount <= 1) return [];
    const residual = grandTotal - (newContractData.initialPayment || 0);
    const amountPerInst = parseFloat((residual / newContractData.installmentsCount).toFixed(2));
    const list: Installment[] = [];
    let current = parseISO(newContractData.firstInstallmentDate || newContractData.startDate || format(new Date(), 'yyyy-MM-dd'));
    for (let i = 0; i < newContractData.installmentsCount; i++) {
      list.push({ date: format(current, 'dd-MM-yyyy'), amount: i === newContractData.installmentsCount - 1 ? parseFloat((residual - (amountPerInst * (newContractData.installmentsCount - 1))).toFixed(2)) : amountPerInst, paid: false });
      current = addMonths(current, 1);
    }
    return list;
  }, [newContractData.installmentsCount, newContractData.initialPayment, grandTotal, newContractData.startDate, newContractData.firstInstallmentDate]);

  const calculateTotalLordoForContract = (contract: Contract) => {
    const items = contract.items || [];
    const adjType = contract.adjustmentType || 'none';
    const adjPerc = contract.adjustmentPercentage || 0;
    const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
    let totalTaxable = 0;
    let totalVat = 0;
    items.forEach(item => {
      const billableCount = (item.trainees && item.trainees.length > 0) ? item.trainees.filter(t => !t.isFree).length : (item.qty || 1);
      const itemBase = item.price * billableCount;
      const itemAdjustedTaxable = itemBase * adjFactor;
      totalTaxable += itemAdjustedTaxable;
      totalVat += itemAdjustedTaxable * ((item.taxRate ?? 22) / 100);
    });
    return totalTaxable + totalVat;
  };

  const paymentStats = useMemo(() => {
    if (!selectedPaymentContract) return { total: 0, paid: 0, residual: 0 };
    const total = calculateTotalLordoForContract(selectedPaymentContract);
    const initial = selectedPaymentContract.initialPayment || 0;
    const directPayments = (selectedPaymentContract.payments || []).reduce((acc, p) => acc + p.amount, 0);
    const installmentsPaid = (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    const paid = initial + directPayments + installmentsPaid;
    return { total, paid, residual: Math.max(0, total - paid) };
  }, [selectedPaymentContract]);

  const handleToggleChecklistItem = (contractId: string, itemIdx: number | 'global', checklistId: string) => {
    const job = allJobs.find(j => j.id === contractId);
    if (!job || !currentUserProfile) return;
    let updatedItems = job.items ? JSON.parse(JSON.stringify(job.items)) : [];
    let updatedGlobalChecklist = job.globalChecklist ? JSON.parse(JSON.stringify(job.globalChecklist)) : [];
    if (itemIdx === 'global') {
      updatedGlobalChecklist = updatedGlobalChecklist.map((chk: any) => {
        if (chk.id === checklistId) {
          const isDone = !chk.completed;
          return { ...chk, completed: isDone, completedAt: isDone ? format(new Date(), 'dd-MM-yyyy HH:mm') : null, completedBy: isDone ? currentUserProfile.name : null };
        }
        return chk;
      });
    } else {
      const item = updatedItems[itemIdx];
      const subList = item.operationalChecklist || [];
      const cIdx = subList.findIndex((c: any) => c.id === checklistId);
      if (cIdx !== -1) {
        const isDone = !subList[cIdx].completed;
        subList[cIdx] = { ...subList[cIdx], completed: isDone, completedAt: isDone ? format(new Date(), 'dd-MM-yyyy HH:mm') : null, completedBy: isDone ? currentUserProfile.name : null };
        if (item.status !== 'suspended') {
          const completedCount = subList.filter((c: any) => c.completed).length;
          item.status = completedCount === subList.length ? 'completed' : completedCount > 0 ? 'in_progress' : 'pending';
        }
      }
    }
    updateJob(contractId, { items: updatedItems, globalChecklist: updatedGlobalChecklist });
  };

  const handleAddPaymentEntry = () => {
    if (!selectedPaymentContract || !newPaymentAmount) return;
    const amount = parseFloat(newPaymentAmount);
    if (isNaN(amount) || amount <= 0) return;
    const newEntry: PaymentEntry = { id: `PAY-${Date.now()}`, date: newPaymentDate, amount, method: newPaymentMethod, note: newPaymentNote };
    const nextPayments = [...(selectedPaymentContract.payments || []), newEntry];
    updateJob(selectedPaymentContract.id, { payments: nextPayments });
    setNewPaymentAmount(""); setNewPaymentNote("");
    toast({ title: "Pagamento Registrato" });
  };

  const handleToggleInstallmentPaid = (instIdx: number) => {
    if (!selectedPaymentContract) return;
    const nextInst = [...(selectedPaymentContract.installments || [])];
    const isDone = !nextInst[instIdx].paid;
    nextInst[instIdx] = { ...nextInst[instIdx], paid: isDone, paidDate: isDone ? format(new Date(), 'dd-MM-yyyy') : undefined };
    updateJob(selectedPaymentContract.id, { installments: nextInst });
    toast({ title: isDone ? "Rata Saldata" : "Stato Rata Ripristinato" });
  };

  const handleRemovePaymentEntry = (payId: string) => {
    if (!selectedPaymentContract) return;
    const nextPayments = (selectedPaymentContract.payments || []).filter(p => p.id !== payId);
    updateJob(selectedPaymentContract.id, { payments: nextPayments });
    toast({ title: "Movimento rimosso" });
  };

  const handleUploadDetailAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedViewContract) return;
    setIsUploadingAttachment(true);
    try {
      const path = `attachments/${selectedViewContract.id}/${Date.now()}_${file.name}`;
      const url = await uploadFileToStorage(storage, file, path);
      const next = [...(selectedViewContract.attachments || []), { name: file.name, size: (file.size / 1024).toFixed(1) + " KB", url }];
      updateJob(selectedViewContract.id, { attachments: next });
      toast({ title: "Allegato caricato" });
    } catch (err) { toast({ title: "Errore caricamento", variant: "destructive" }); }
    finally { setIsUploadingAttachment(false); if (detailAttachmentInputRef.current) detailAttachmentInputRef.current.value = ""; }
  };

  const handleRemoveDetailAttachment = async (index: number) => {
    if (!selectedViewContract?.attachments) return;
    const attachment = selectedViewContract.attachments[index];
    const next = selectedViewContract.attachments.filter((_, i) => i !== index);
    try {
      if (attachment.url?.includes('firebasestorage')) await deleteFileFromStorage(storage, attachment.url);
      updateJob(selectedViewContract.id, { attachments: next });
      toast({ title: "Allegato rimosso" });
    } catch (err) { toast({ title: "Errore rimozione", variant: "destructive" }); }
  };

  const handleUpdateIntegration = (id: string) => {
    if (!selectedViewContract || !editIntegrationMessage.trim()) return;
    const next = (selectedViewContract.integrations || []).map(int => int.id === id ? { ...int, message: editIntegrationMessage.trim() } : int);
    updateJob(selectedViewContract.id, { integrations: next });
    setEditingIntegrationId(null); setEditIntegrationMessage("");
    toast({ title: "Integrazione Aggiornata" });
  };

  const handleSaveDetailNotes = () => {
    if (!selectedViewContract) return;
    setIsSavingNotes(true);
    updateJob(selectedViewContract.id, { officeNotes: detailOfficeNotes, technicalDeadline: detailTechnicalDeadline });
    setTimeout(() => { setIsSavingNotes(false); toast({ title: "Dati pratica salvati" }); }, 500);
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
        const nextItems = [...(newContractData.items || [])];
        nextItems[itemIdx].trainees = [...(nextItems[itemIdx].trainees || []), ...imported];
        nextItems[itemIdx].qty = nextItems[itemIdx].trainees.length;
        setNewContractData({ ...newContractData, items: nextItems });
        toast({ title: "Importazione Completata", description: `Caricati ${imported.length} corsisti.` });
      }
    };
    reader.readAsBinaryString(file);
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

  const resetWizard = () => {
    setStep(1); setEditingJobId(null); setClientSearch(""); setQuoteSearch(""); setClientCreationMode("existing");
    setNewClientData({ name: "", vatNumber: "", email: "", city: "", address: "", province: "", assignedUserIds: [] });
    setNewContractData({ clientId: "", title: "", type: "consulenza", startDate: format(new Date(), 'yyyy-MM-dd'), firstInstallmentDate: format(new Date(), 'yyyy-MM-dd'), items: [], clauses: [], value: 0, initialPayment: 0, paymentMethod: "bonifico", installmentsCount: 1, globalAssignedToIds: [], attachments: [], officeNotes: "", adjustmentType: 'none', adjustmentPercentage: 0, technicalDeadline: calculateSlaDate(new Date()) });
  };

  const handleSaveContract = async (status: 'active' | 'draft') => {
    if (!currentUserProfile) return;
    let targetClientId = newContractData.clientId;
    if (clientCreationMode === 'manual' && !editingJobId) {
      const newId = `CLI-${Date.now()}`;
      await addClient({ ...newClientData, id: newId, assignedUserIds: [currentUserProfile.id], createdAt: new Date().toISOString(), contractIds: [], documents: [], orgChart: [], isArchived: false, isLegalSameAsOperating: true, legalRepresentative: "" } as Client);
      targetClientId = newId;
    }

    const finalContract = { 
      ...newContractData, 
      id: editingJobId || `PRT-${format(new Date(), 'yyyyMMdd-HHmmss')}`, 
      clientId: targetClientId!, 
      status, 
      value: adjustedTotal, 
      createdBy: newContractData.createdBy || currentUserProfile.id, 
      paymentStatus: status === 'draft' ? 'non_saldato' : ((newContractData.initialPayment || 0) >= grandTotal - 0.01 ? 'saldato' : (wizardInstallments.length > 0 ? 'pagamento_rateale' : 'da_incassare')), 
      installments: wizardInstallments 
    };

    if (editingJobId) updateJob(editingJobId, finalContract as Contract);
    else addJob(finalContract as Contract);
    setIsNewJobOpen(false); resetWizard();
    toast({ title: status === 'active' ? "Contratto Salvato" : "Bozza Salvata" });
  };

  const handleImportFromQuote = (quote: Quote) => {
    if (quote.clientId) { setClientCreationMode('existing'); setNewContractData({ ...newContractData, clientId: quote.clientId, items: quote.items, adjustmentType: quote.adjustmentType, adjustmentPercentage: quote.adjustmentPercentage }); }
    else { setClientCreationMode('manual'); setNewClientData({ name: quote.clientName, vatNumber: quote.vatNumber || "", email: quote.email || "", phone: quote.phone || "", address: quote.address || "", city: quote.city || "", province: quote.province || "", assignedUserIds: [currentUserProfile?.id || ""] }); setNewContractData({ ...newContractData, items: quote.items, adjustmentType: quote.adjustmentType, adjustmentPercentage: quote.adjustmentPercentage }); }
    setStep(2); toast({ title: "Dati Importati" });
  };

  const filteredJobs = useMemo(() => {
    let base = allJobs.filter(j => j.status !== 'scheduled');
    if (!isAdminOrOffice && currentUserProfile) base = base.filter(j => j.createdBy === currentUserProfile.id || (allClients.find(c=>c.id===j.clientId)?.assignedUserIds || []).includes(currentUserProfile.id));
    if (activeListTab === 'active') base = base.filter(j => j.status === 'active');
    else if (activeListTab === 'drafts') base = base.filter(j => j.status === 'draft');
    else base = base.filter(j => j.status === 'archived');
    return base.filter(j => {
      const client = allClients.find(c => c.id === j.clientId);
      return (!protocolFilter || j.id.toLowerCase().includes(protocolFilter.toLowerCase())) && (!clientFilter || client?.name.toLowerCase().includes(clientFilter.toLowerCase())) && (creatorFilter === "all" || j.createdBy === creatorFilter) && (paymentStatusFilter === "all" || j.paymentStatus === paymentStatusFilter);
    }).sort((a,b) => b.id.localeCompare(a.id));
  }, [allJobs, allClients, protocolFilter, clientFilter, creatorFilter, paymentStatusFilter, activeListTab, isAdminOrOffice, currentUserProfile]);

  const paginatedJobs = filteredJobs.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredJobs.length / pageSize);

  const handlePrintContract = () => {
    const content = document.getElementById('contract-graphical-view');
    if (!content) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map(s => s.outerHTML).join('');
    printWindow.document.write(`<html><head><title>Stampa Contratto</title>${styles}<style>@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&family=PT+Sans:wght@400;700&display=swap');body { background: white !important; padding: 0 !important; margin: 0 !important; font-family: 'PT Sans', serif; }#contract-graphical-view { box-shadow: none !important; border: none !important; margin: 0 auto !important; width: 210mm !important; padding: 10mm !important; box-sizing: border-box !important; min-height: 297mm !important;}@page { size: A4; margin: 10mm; }@media print {.no-print { display: none !important; }body { -webkit-print-color-adjust: exact; background: white !important; }#contract-graphical-view { box-shadow: none !important; border: none !important; margin: 0 !important; width: 100% !important;padding: 0 !important;}}</style></head><body>${content.outerHTML}<script>window.onload=()=>{setTimeout(()=>{window.print();window.close();},500);};</script></body></html>`);
    printWindow.document.close();
  };

  const handleImportChecklistTemplate = (template: ChecklistTemplate) => {
    if (!targetTemplateContractId || targetTemplateItemIdx === null) return;
    const job = allJobs.find(j => j.id === targetTemplateContractId); if (!job) return;
    const newItems = template.items.map(l => ({ id: `CHK-TPL-${Math.random()}`, label: l, completed: false }));
    if (targetTemplateItemIdx === 'global') updateJob(targetTemplateContractId, { globalChecklist: [...(job.globalChecklist || []), ...newItems] });
    else { const nextItems = JSON.parse(JSON.stringify(job.items)); nextItems[targetTemplateItemIdx].operationalChecklist = [...(nextItems[targetTemplateItemIdx].operationalChecklist || []), ...newItems]; updateJob(targetTemplateContractId, { items: nextItems }); }
    setIsTemplateModalOpen(false); toast({ title: "Template Importato" });
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Gestione Contratti</h1><p className="text-muted-foreground font-medium text-sm">Gestione ed archiviazione delle commesse contrattuali.</p></div>
          <div className="flex gap-2">
            <Button variant="outline" className="rounded-xl h-11 px-6 gap-2" onClick={() => { setProtocolFilter(""); setClientFilter(""); setCreatorFilter("all"); setPaymentStatusFilter("all"); setStartDateFrom(""); setDateTo(""); }}><RefreshCw className="h-4 w-4" /> Reset</Button>
            <Button onClick={() => { resetWizard(); setIsNewJobOpen(true); }} className="gap-2 rounded-xl shadow-lg h-11 px-6"><PlusCircle className="h-4 w-4" /> Nuovo Contratto</Button>
          </div>
        </div>

        <Card className="p-6 shadow-sm border-none bg-white">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-end">
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Protocollo</Label><Input placeholder="PRT-..." value={protocolFilter} onChange={e=>setProtocolFilter(e.target.value)} className="h-10 bg-slate-50 border-none rounded-xl" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Cliente</Label><Input placeholder="Filtra azienda..." value={clientFilter} onChange={e=>setClientFilter(e.target.value)} className="h-10 bg-slate-50 border-none rounded-xl" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Incassi</Label>
              <Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}><SelectTrigger className="h-10 bg-slate-50 border-none rounded-xl"><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem><SelectItem value="saldato">Saldato</SelectItem><SelectItem value="parziale">Parziale</SelectItem><SelectItem value="da_incassare">Da Incassare</SelectItem></SelectContent></Select>
            </div>
            {isAdminOrOffice && (
              <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Consulente</Label>
                <Select value={creatorFilter} onValueChange={setCreatorFilter}><SelectTrigger className="h-10 bg-slate-50 border-none rounded-xl"><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem>{allUsers.filter(u=>u.role!=='ufficio').map(u=>(<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}</SelectContent></Select>
              </div>
            )}
          </div>
        </Card>

        <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">Attivi</TabsTrigger>
            <TabsTrigger value="drafts" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">Bozze</TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">Archivio</TabsTrigger>
          </TabsList>

          <Card className="shadow-sm border-none bg-white overflow-hidden rounded-[2rem]">
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow className="bg-slate-50/50 h-12"><TableHead className="font-bold pl-6 uppercase text-[10px]">Contratto</TableHead><TableHead className="uppercase text-[10px]">Cliente</TableHead><TableHead className="uppercase text-[10px]">Valore Lordo</TableHead><TableHead className="uppercase text-[10px]">Incassi</TableHead><TableHead className="text-right pr-6 uppercase text-[10px]">Azioni</TableHead></TableRow></TableHeader>
                <TableBody>
                  {paginatedJobs.map((job) => {
                    const collected = (job.initialPayment || 0) + (job.payments || []).reduce((a, p) => a + p.amount, 0) + (job.installments || []).filter(i => i.paid).reduce((a, i) => a + i.amount, 0);
                    return (
                      <TableRow key={job.id} className="hover:bg-slate-50/50 h-16 transition-colors group">
                        <TableCell className="pl-6 font-black text-primary uppercase text-sm">{job.id}</TableCell>
                        <TableCell className="font-bold text-xs uppercase">{allClients.find(c=>c.id===job.clientId)?.name}</TableCell>
                        <TableCell className="font-black text-xs text-slate-800">€{calculateTotalLordoForContract(job).toLocaleString('it-IT')}</TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <Badge variant="outline" className="w-fit text-[8px] font-black uppercase bg-white">{job.paymentStatus}</Badge>
                            {collected > 0 && <span className="text-[8px] font-bold text-slate-400 uppercase">Incassato: €{collected.toLocaleString('it-IT')}</span>}
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(job.id)}><Eye className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => setViewingPaymentsId(job.id)}><Banknote className="h-4 w-4" /></Button>
                            {isAdminOrOffice && <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => setViewingOperationalId(job.id)}><ListTodo className="h-4 w-4" /></Button>}
                            <AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger><AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl"><AlertDialogHeader><div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div><AlertDialogTitle className="text-2xl font-black">Elimina Pratica</AlertDialogTitle><AlertDialogDescription>Azione irreversibile. Confermi l'eliminazione di <strong>{job.id}</strong>?</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-[2.5rem] border-t flex gap-2"><AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel><AlertDialogAction onClick={() => deleteJob(job.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <div className="p-6 border-t bg-slate-50/30 flex items-center justify-between">
                <div className="text-xs font-bold text-slate-500">Pagina {currentPage} di {totalPages || 1}</div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4" /></Button>
                  <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages || totalPages === 0}><ChevronRight className="h-4 w-4" /></Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </Tabs>

        {/* MODALE GESTIONE INCASSI */}
        <Dialog open={!!viewingPaymentsId} onOpenChange={(open) => !open && setViewingPaymentsId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-green-50/50 shrink-0"><div className="flex items-center gap-4"><div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg"><Banknote className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black tracking-tight">Gestione Finanziaria {selectedPaymentContract?.id}</DialogTitle><p className="text-[10px] font-black uppercase text-green-600 mt-1">Monitoraggio incassi e piano rateale</p></div></div></DialogHeader>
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
                          <div className="space-y-2"><Label className="text-[10px] font-black uppercase ml-1">Importo (€)</Label><Input type="number" step="0.01" value={newPaymentAmount} onChange={e=>setNewPaymentAmount(e.target.value)} className="h-11 rounded-xl bg-slate-50 font-black text-green-600" /></div>
                          <div className="space-y-2"><Label className="text-[10px] font-black uppercase ml-1">Data</Label><Input type="date" value={newPaymentDate} onChange={e=>setNewPaymentDate(e.target.value)} className="h-11 rounded-xl bg-slate-50" /></div>
                        </div>
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase ml-1">Metodo</Label><Select value={newPaymentMethod} onValueChange={setNewPaymentMethod}><SelectTrigger className="h-11 rounded-xl font-bold uppercase text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="bonifico">Bonifico Bancario</SelectItem><SelectItem value="assegno">Assegno</SelectItem><SelectItem value="contanti">Contanti</SelectItem><SelectItem value="carta">Carta di Credito</SelectItem></SelectContent></Select></div>
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase ml-1">Note Incasso</Label><Input value={newPaymentNote} onChange={e=>setNewPaymentNote(e.target.value)} placeholder="es. Saldo fattura..." className="h-11 rounded-xl bg-slate-50" /></div>
                        <Button onClick={handleAddPaymentEntry} disabled={!newPaymentAmount} className="w-full h-12 bg-green-600 hover:bg-green-700 text-white font-black rounded-xl gap-2 shadow-lg"><Plus className="h-5 w-5" /> Registra Pagamento</Button>
                      </Card>
                    )}
                    <div className="space-y-3">
                      <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Storico Movimenti</h5>
                      <div className="space-y-2">
                        {selectedPaymentContract?.initialPayment && selectedPaymentContract.initialPayment > 0 && (<div className="flex items-center justify-between p-4 bg-green-50/50 rounded-2xl border border-green-100 shadow-sm"><div><p className="text-xs font-black text-green-700 uppercase">€{selectedPaymentContract.initialPayment.toLocaleString('it-IT')} - Acconto alla stipula</p><p className="text-[9px] font-bold text-slate-400">{selectedPaymentContract.startDate}</p></div><CheckCircle className="h-4 w-4 text-green-600" /></div>)}
                        {selectedPaymentContract?.payments?.map(p => (<div key={p.id} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm group"><div><p className="text-xs font-black text-slate-700 uppercase">€{p.amount.toLocaleString('it-IT')} - {p.method}</p><p className="text-[9px] font-bold text-slate-400">{p.date} {p.note && `• ${p.note}`}</p></div>{isAdminOrOffice && <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={()=>handleRemovePaymentEntry(p.id)}><Trash2 className="h-4 w-4" /></Button>}</div>))}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-6">
                    <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 border-b pb-3"><CalendarDays className="h-5 w-5 text-green-600" /> Piano di Ammortamento</h4>
                    <div className="space-y-4">
                      {selectedPaymentContract?.installments?.map((inst, idx) => (
                        <Card key={idx} className={cn("p-5 rounded-[1.5rem] border-2 transition-all group", inst.paid ? "bg-green-50/50 border-green-200" : "bg-white border-transparent shadow-sm")}>
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center gap-4"><Checkbox checked={inst.paid} onCheckedChange={() => isAdminOrOffice && handleToggleInstallmentPaid(idx)} disabled={!isAdminOrOffice} /><div className="grid grid-cols-2 gap-4"><div className="space-y-1"><Label className="text-[8px] font-black uppercase text-slate-400">Scadenza</Label><Input type="text" value={inst.date} readOnly className="h-8 w-28 text-[10px] font-bold p-2 bg-slate-50 border-none" /></div><div className="space-y-1"><Label className="text-[8px] font-black uppercase text-slate-400">Importo (€)</Label><Input type="text" readOnly value={inst.amount.toLocaleString('it-IT')} className="h-8 w-24 text-[10px] font-black p-2 bg-slate-50 border-none text-green-600" /></div></div></div>
                            <div className="flex items-center gap-3">{inst.paid && (<div className="text-right"><p className="text-[8px] font-black text-green-600 uppercase">Incassata il</p><p className="text-[10px] font-bold text-slate-600">{inst.paidDate}</p></div>)}</div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0"><Button variant="outline" onClick={() => setViewingPaymentsId(null)} className="font-bold rounded-2xl h-12 px-10">Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Visualizzazione Pratica Sincronizzata */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div><DialogTitle className="text-2xl font-black tracking-tight">{selectedViewContract?.id}</DialogTitle><DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1 tracking-widest">Dettaglio Pratica Contrattuale</DialogDescription></div>
                </div>
                <div className="flex gap-3"><Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintContract}><Printer className="h-4 w-4" /> Stampa</Button><Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px]", selectedViewContract?.status === 'active' ? "bg-green-600" : "bg-slate-400")}>{selectedViewContract?.status}</Badge></div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <Tabs defaultValue="info" className="flex-1 flex flex-col min-h-0">
                <div className="px-8 border-b bg-white"><TabsList className="bg-transparent border-none p-0 h-14"><TabsTrigger value="info" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px]">Dettagli Tecnici</TabsTrigger>{isAdminOrOffice && <TabsTrigger value="management" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px]">Lavorazione Ufficio</TabsTrigger>}<TabsTrigger value="preview" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px]">Anteprima Documento</TabsTrigger></TabsList></div>
                <TabsContent value="info" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                  <ScrollArea className="flex-1 p-10"><div className="max-w-5xl mx-auto space-y-10 pb-20"><div className="grid grid-cols-1 md:grid-cols-2 gap-8"><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><Building2 className="h-3 w-3" /> Anagrafica Cliente</h4><div><p className="font-black text-lg text-slate-800 uppercase">{selectedViewClient?.name}</p><p className="text-[10px] font-bold text-slate-500 uppercase">{selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p></div></Card><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline Pratica</h4><div className="grid grid-cols-2 gap-4"><div><p className="text-[9px] font-black text-slate-400 uppercase">Sottoscrizione</p><p className="font-bold text-xs">{safeFormatDate(selectedViewContract?.startDate || "")}</p></div><div><p className="text-[9px] font-black text-primary uppercase">Scadenza Tecnica</p><p className="font-black text-xs text-primary">{safeFormatDate(selectedViewContract?.technicalDeadline || "")}</p></div></div></Card></div><div className="grid grid-cols-1 md:grid-cols-2 gap-8"><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><div className="flex items-center justify-between border-b pb-2"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><MessageSquare className="h-3 w-3" /> Note Comunicazioni Ufficio</h4></div><div className="p-4 bg-slate-50 rounded-2xl border border-dashed text-xs font-medium text-slate-600 italic whitespace-pre-wrap">{selectedViewContract?.officeNotes || "Nessuna nota acquisita in fase di contratto."}</div></Card><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><div className="flex items-center justify-between border-b pb-2"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><Paperclip className="h-3 w-3" /> Allegati Pratica</h4>{isAdminOrOffice && (<Button variant="outline" size="sm" className="h-6 rounded-lg font-black text-[8px] uppercase gap-1 border-primary text-primary" onClick={() => detailAttachmentInputRef.current?.click()} disabled={isUploadingAttachment}><Upload className="h-2.5 w-2.5" /> Aggiungi</Button>)}<input type="file" className="hidden" ref={detailAttachmentInputRef} onChange={handleUploadDetailAttachment} /></div><div className="space-y-2">{selectedViewContract?.attachments?.map((file: any, i: number) => (<div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl group"><div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => file.url && window.open(file.url, '_blank')}><FileText className="h-4 w-4 text-primary" /><div className="flex flex-col"><span className="text-xs font-bold text-slate-700 truncate max-w-[180px]">{file.name}</span><span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span></div></div>{isAdminOrOffice && <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive opacity-0 group-hover:opacity-100" onClick={()=>handleRemoveDetailAttachment(i)}><Trash2 className="h-3.5 w-3.5" /></Button>}</div>))}</div></Card></div><div className="space-y-6"><h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 px-2"><Layers className="h-4 w-4 text-primary" /> Prestazioni e Partecipanti</h4>{selectedViewContract?.items?.map((item: ContractLineItem, idx: number) => (<Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden"><div className="p-6 bg-slate-50/50 flex items-center justify-between border-b"><div><p className="font-black text-sm text-slate-800 uppercase">{item.name}</p><p className="text-[9px] font-bold text-muted-foreground uppercase">Quantità: {item.qty} • Prezzo: €{item.price.toLocaleString('it-IT')}</p></div><Badge variant="outline" className="font-black text-[9px] uppercase">{item.status}</Badge></div>{item.trainees && item.trainees.length > 0 && (<div className="p-6 space-y-4"><p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Elenco Corsisti ({item.trainees.length})</p><div className="grid grid-cols-1 md:grid-cols-2 gap-3">{item.trainees.map((t: TraineeInfo, tIdx: number) => (<div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-1 border border-slate-100"><div className="flex items-center justify-between"><span className="font-black text-xs text-slate-700 uppercase">{t.name}</span>{t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}</div><div className="grid grid-cols-2 gap-2 text-[9px] font-bold text-slate-500 uppercase"><span>Mansione: {t.jobRole || 'N/D'}</span><span className="text-right">{t.birthPlace}, {safeFormatDate(t.birthDate || "")}</span></div></div>))}</div></div>)}</Card>))}</div></div></ScrollArea>
                </TabsContent>
                <TabsContent value="management" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0"><ScrollArea className="flex-1 p-10"><div className="max-w-5xl mx-auto space-y-12"><Card className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden"><CardHeader className="bg-slate-50/80 border-b py-4"><div className="flex items-center gap-3"><div className="p-2 bg-blue-600 text-white rounded-xl shadow-sm"><Users className="h-5 w-5" /></div><div><CardTitle className="text-sm font-black uppercase tracking-tight">Assegnazione Team Operativo</CardTitle></div></div></CardHeader><CardContent className="p-6"><div className="grid grid-cols-2 md:grid-cols-4 gap-4">{allUsers.filter(u => u.role === 'ufficio' || u.role === 'superadmin').map(u => (<div key={u.id} className={cn("flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer hover:bg-slate-50", (selectedViewContract?.globalAssignedToIds || []).includes(u.id) ? "border-blue-600 bg-blue-50" : "border-slate-100")} onClick={() => {
                  const job = allJobs.find(j => j.id === selectedViewContract!.id); if (!job) return;
                  const currentIds = job.globalAssignedToIds || [];
                  const nextIds = currentIds.includes(u.id) ? currentIds.filter(id => id !== u.id) : [...currentIds, u.id];
                  updateJob(job.id, { globalAssignedToIds: nextIds });
                }}><Checkbox checked={(selectedViewContract?.globalAssignedToIds || []).includes(u.id)} /><div className="flex flex-col min-w-0"><span className="text-xs font-black text-slate-700 uppercase truncate">{u.name}</span><span className="text-[8px] font-bold text-muted-foreground uppercase">{u.role}</span></div></div>))}</div></CardContent></Card>
                  <div className="space-y-6"><div className="flex items-center justify-between border-b pb-3"><h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><ShieldCheck className="h-4 w-4" /> Checklist Amministrativa Globale</h4><Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-primary" onClick={() => { setTargetTemplateContractId(selectedViewContract!.id); setTargetTemplateItemIdx('global'); setIsTemplateModalOpen(true); }}><FolderPlus className="h-3.3 w-3.3 mr-1" /> Importa Template</Button></div><div className="space-y-3"><div className="flex gap-2 max-w-2xl"><Input placeholder="Nuovo compito..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedViewContract?.id}-global`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedViewContract?.id}-global`]: e.target.value })} /><Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => {
                    const label = newCheckLabels[`${selectedViewContract?.id}-global`]; if (!label?.trim()) return;
                    const job = allJobs.find(j => j.id === selectedViewContract!.id); if (!job) return;
                    updateJob(job.id, { globalChecklist: [...(job.globalChecklist || []), { id: `CHK-${Date.now()}`, label: label.trim(), completed: false }] });
                    setNewCheckLabels({ ...newCheckLabels, [`${selectedViewContract?.id}-global`]: "" });
                  }}><Plus className="h-4 w-4" /></Button></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{selectedViewContract?.globalChecklist?.map((item, cIdx) => (<div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all shadow-sm group", item.completed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100")}><Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(selectedViewContract!.id, 'global', item.id)} /><div className="flex-1"><p className={cn("text-xs font-bold uppercase", item.completed && "line-through text-slate-400")}>{item.label}</p>{item.completed && item.completedAt && (<p className="text-[8px] font-black text-green-600 uppercase mt-0.5">{item.completedBy} • {item.completedAt}</p>)}</div></div>))}</div></div></div>
                </div></ScrollArea></TabsContent>
                <TabsContent value="preview" className="flex-1 overflow-hidden m-0 p-0 bg-slate-200/50 data-[state=active]:flex data-[state=active]:flex-col min-h-0"><ScrollArea className="flex-1 w-full"><div className="p-10 flex flex-col items-center pb-20"><div id="contract-graphical-view" className="w-full max-w-[210mm] bg-white shadow-2xl p-[15mm] min-h-[297mm] text-slate-800 flex flex-col font-serif relative box-border rounded-lg"><div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10"><div className="space-y-2">{currentLogo && <img src={currentLogo} alt="Logo" width="160" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings.name}</h2><div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">Sede Legale: {companySettings.legalAddress}, {companySettings.city} ({companySettings.province})<br />P.IVA {companySettings.vatNumber} - Numero Verde {companySettings.phone}<br />Email: {companySettings.email} - Web: {companySettings.website}</div></div><div className="text-right space-y-1"><h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Contratto Servizi</h1><p className="text-sm font-black text-primary uppercase tracking-widest">Protocollo: {selectedViewContract?.id}</p><p className="text-[10px] font-bold text-slate-400">Data Sottoscrizione: {safeFormatDate(selectedViewContract?.startDate || "")}</p></div></div><div className="grid grid-cols-2 gap-12 mb-12"><div className="space-y-3"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3><div className="space-y-1"><p className="text-lg font-black text-slate-800 uppercase">{selectedViewClient?.name}</p><p className="text-[10px] font-medium text-slate-600">Sede Operativa: {selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p><p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {selectedViewClient?.vatNumber}</p><p className="text-[10px] font-medium text-slate-600">Email: {selectedViewClient?.email}</p></div></div><div className="space-y-3 text-right"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Incaricato</h3>{(() => { const creator = allUsers.find(u => u.id === selectedViewContract?.createdBy); return (<><p className="text-sm font-black text-slate-800 uppercase">{creator?.name}</p><p className="text-[10px] font-medium text-slate-500 mt-1">{companySettings.name}</p></>); })()}</div></div><div className="space-y-6 mb-12"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Oggetto della Commissione</h3><div className="border rounded-xl overflow-hidden shadow-sm"><table style={{ width: '100%', borderCollapse: 'collapse' }}><thead style={{ background: '#f8fafc' }}><tr><th style={{ textAlign: 'left', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>Descrizione Servizio</th><th style={{ textAlign: 'center', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>Qtà</th><th style={{ textAlign: 'right', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>IVA %</th><th style={{ textAlign: 'right', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>Prezzo Un.</th><th style={{ textAlign: 'right', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>Totale Riga</th></tr></thead><tbody>{selectedViewContract?.items?.map((item, idx) => { const billableQty = item.trainees && item.trainees.length > 0 ? item.trainees.filter(t => !t.isFree).length : (item.qty || 1); const adjType = selectedViewContract.adjustmentType || 'none'; const adjPerc = selectedViewContract.adjustmentPercentage || 0; const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1); const itemTaxable = (item.price * billableQty) * adjFactor; return (<tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}><td style={{ padding: '12px', fontSize: '11px', fontWeight: 'bold' }}>{item.name}</td><td style={{ padding: '12px', fontSize: '11px', textAlign: 'center' }}>{item.qty}</td><td style={{ padding: '12px', fontSize: '11px', textAlign: 'right' }}>{item.taxRate ?? 22}%</td><td style={{ padding: '12px', fontSize: '11px', textAlign: 'right' }}>€{item.price.toLocaleString('it-IT')}</td><td style={{ padding: '12px', fontSize: '11px', textAlign: 'right', fontWeight: 'bold', color: '#456BB8' }}>€{itemTaxable.toLocaleString('it-IT')}</td></tr>); })}</tbody></table></div></div><div className="space-y-6 mb-12" style={{ pageBreakInside: 'avoid' }}><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Piano dei Pagamenti</h3><div className="border rounded-xl overflow-hidden shadow-sm"><table style={{ width: '100%', borderCollapse: 'collapse' }}><thead style={{ background: '#f8fafc' }}><tr><th style={{ textAlign: 'left', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>Scadenza</th><th style={{ textAlign: 'center', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>Data Prevista</th><th style={{ textAlign: 'right', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>Importo</th></tr></thead><tbody>{(selectedViewContract?.initialPayment || 0) > 0 ? (<tr style={{ borderBottom: '1px solid #e2e8f0' }}><td style={{ padding: '12px', fontSize: '11px', fontWeight: 'bold' }}>Acconto alla sottoscrizione</td><td style={{ padding: '12px', fontSize: '11px', textAlign: 'center' }}>{safeFormatDate(selectedViewContract?.startDate)}</td><td style={{ padding: '12px', fontSize: '11px', textAlign: 'right', fontWeight: 'bold' }}>€{selectedViewContract?.initialPayment?.toLocaleString('it-IT')}</td></tr>) : null}{selectedViewContract?.installments?.map((inst, idx) => (<tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}><td style={{ padding: '12px', fontSize: '11px' }}>Rata n. {idx + 1}</td><td style={{ padding: '12px', fontSize: '11px', textAlign: 'center' }}>{inst.date}</td><td style={{ padding: '12px', fontSize: '11px', textAlign: 'right', fontWeight: 'bold' }}>€{inst.amount.toLocaleString('it-IT')}</td></tr>))}</tbody></table></div></div><div className="grid grid-cols-2 gap-8 mb-16" style={{ pageBreakInside: 'avoid' }}><div className="space-y-4"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Modalità di Pagamento</h3><div className="p-4 bg-slate-50 rounded-xl border border-slate-200 shadow-inner"><p className="text-[10px] font-black uppercase text-slate-700">{selectedViewContract?.paymentMethod?.replace('_', ' ')}</p>{selectedViewContract?.paymentMethod === 'bonifico' && (<div className="mt-2 space-y-1"><p className="text-[9px] text-slate-500 font-bold uppercase">Coordinate Bancarie {companySettings.name}</p><p className="text-xs font-mono font-bold text-primary">{companySettings.iban}</p></div>)}</div></div><div className="space-y-2 bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-inner h-fit self-end"><div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest"><span>Imponibile Lordo</span><span>€{selectedViewContract?.value?.toLocaleString('it-IT')}</span></div><div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest"><span>IVA Totale</span><span>{(() => { const adjType = selectedViewContract?.adjustmentType || 'none'; const adjPerc = selectedViewContract?.adjustmentPercentage || 0; const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1); const vats = (selectedViewContract?.items || []).reduce((acc, it) => { const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : it.qty; const itemTaxable = (it.price * billableCount) * adjFactor; return acc + (itemTaxable * (it.taxRate ?? 22) / 100); }, 0); return `€${vats.toLocaleString('it-IT')}`; })()}</span></div><div className="h-px bg-slate-200 my-2"></div><div className="flex justify-between text-lg font-black text-primary"><span>TOTALE CONTRATTO</span><span>{(() => { const taxable = selectedViewContract?.value || 0; const adjType = selectedViewContract?.adjustmentType || 'none'; const adjPerc = selectedViewContract?.adjustmentPercentage || 0; const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1); const vats = (selectedViewContract?.items || []).reduce((acc, it) => { const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : it.qty; const itemTaxable = (it.price * billableCount) * adjFactor; return acc + (itemTaxable * (it.taxRate ?? 22) / 100); }, 0); return `€${(taxable + vats).toLocaleString('it-IT')}`; })()}</span></div></div></div><div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200" style={{ pageBreakInside: 'avoid' }}><div className="flex-1 text-center"><p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">Firma del Committente</p>{selectedViewContract?.signature?.data && <img src={selectedViewContract.signature.data} alt="Firma" className="h-16 mx-auto object-contain" />}{selectedViewContract?.signature?.method === 'otp' && (<div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center justify-center gap-2"><CheckCircle className="h-3 w-3" /> Validato tramite OTP WhatsApp</div>)}{selectedViewContract?.signature?.method === 'email_otp' && (<div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center justify-center gap-2"><CheckCircle className="h-3 w-3" /> Validato tramite OTP Email</div>)}</div><div className="flex-1 text-right"><p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">Per Accettazione {companySettings.name}</p><p className="text-sm font-black text-slate-800 uppercase">{allUsers.find(u => u.id === selectedViewContract?.createdBy)?.name}</p></div></div></div></div></ScrollArea></TabsContent>
              </Tabs>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal Template Checklist */}
        <Dialog open={isTemplateModalOpen} onOpenChange={setIsTemplateModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden"><DialogHeader className="p-8 border-b bg-slate-50/50"><DialogTitle className="text-2xl font-black uppercase flex items-center gap-3"><ListChecks className="h-8 w-8 text-primary" /> Seleziona Template</DialogTitle></DialogHeader><div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto">{checklistTemplates.map(tpl => (<Card key={tpl.id} className="p-5 rounded-2xl border-2 border-transparent bg-slate-50/50 hover:bg-white hover:border-primary/20 hover:shadow-md transition-all cursor-pointer group" onClick={() => handleImportChecklistTemplate(tpl)}><div className="flex items-center justify-between"><div><h4 className="font-black uppercase text-sm text-slate-800">{tpl.name}</h4><p className="text-[10px] font-bold text-muted-foreground uppercase">{tpl.items.length} voci</p></div><Plus className="h-5 w-5 text-slate-300 group-hover:text-primary" /></div></Card>))}</div></DialogContent>
        </Dialog>

        {/* Wizard Creazione Contratto */}
        <Dialog open={isNewJobOpen} onOpenChange={(open) => { setIsNewJobOpen(open); if(!open) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
             <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0"><div className="flex items-center gap-4"><div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><PlusCircle className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Emissione Pratica Contrattuale</DialogTitle><p className="text-xs text-primary font-bold uppercase">Step {wizardStep} di 5</p></div></div></DialogHeader>
             <div className="flex-1 overflow-hidden bg-slate-50/30">
               {wizardStep === 1 && (
                 <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-10 pb-12">
                   <RadioGroup value={clientCreationMode} onValueChange={(v:any)=>setClientCreationMode(v)} className="grid grid-cols-2 gap-6"><Card className={cn("p-8 cursor-pointer border-2 transition-all", clientCreationMode === 'existing' ? "border-primary bg-primary/5" : "bg-white")} onClick={()=>setClientCreationMode('existing')}><div className="flex flex-col items-center text-center gap-4"><div className={cn("p-4 rounded-2xl", clientCreationMode === 'existing' ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><Building2 className="h-8 w-8" /></div><Label className="font-black uppercase text-sm cursor-pointer">Cliente Esistente</Label></div></Card><Card className={cn("p-8 cursor-pointer border-2 transition-all", clientCreationMode === 'manual' ? "border-primary bg-primary/5" : "bg-white")} onClick={()=>setClientCreationMode('manual')}><div className="flex flex-col items-center text-center gap-4"><div className={cn("p-4 rounded-2xl", clientCreationMode === 'manual' ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><UserPlus className="h-8 w-8" /></div><Label className="font-black uppercase text-sm cursor-pointer">Nuovo Cliente</Label></div></Card></RadioGroup>
                   <Separator />
                   {clientCreationMode === 'existing' ? (
                     <div className="space-y-6"><div className="relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" /><Input placeholder="Cerca cliente..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e=>setClientSearch(e.target.value)} /></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{allClients.filter(c=>c.name.toLowerCase().includes(clientSearch.toLowerCase())).slice(0, 6).map(c=>(<Card key={c.id} className={cn("p-6 border-2 cursor-pointer transition-all", newContractData.clientId === c.id ? "border-primary bg-primary/5" : "border-transparent bg-white shadow-sm")} onClick={()=>setNewContractData({...newContractData, clientId: c.id})}><p className="font-black text-xs uppercase truncate">{c.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{c.address}, {c.city}</p></Card>))}</div></div>
                   ) : (
                     <Card className="p-8 bg-white rounded-3xl shadow-xl space-y-6"><div className="flex items-center gap-3 border-b pb-4"><UserPlus className="h-5 w-5 text-primary" /><h4 className="text-sm font-black uppercase text-slate-800">Dati Anagrafici</h4></div><ClientForm formData={newClientData} setFormData={setNewClientData} hideAssignment /></Card>
                   )}
                 </div></ScrollArea>
               )}
               {wizardStep === 2 && (
                 <div className="flex h-full overflow-hidden">
                   <div className="w-72 border-r bg-white p-6 space-y-4"><Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Categorie Catalogo</Label><ScrollArea className="h-full"><div className="space-y-1 pr-4"><Button variant={selectedWizardCategory === 'all' ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold" onClick={()=>{setSelectedWizardCategory('all'); setSelectedWizardSubcategory('all');}}>Tutte le categorie</Button>{categories.map(cat=>(<Button key={cat.id} variant={selectedWizardCategory === cat.name ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold" onClick={()=>{setSelectedWizardCategory(cat.name); setSelectedWizardSubcategory('all');}}>{cat.name}</Button>))}</div></ScrollArea></div>
                   <div className="flex-1 flex flex-col min-h-0 bg-white"><div className="p-6 border-b"><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Cerca prestazione..." className="pl-9 h-11 rounded-xl bg-slate-50" value={serviceSearch} onChange={e=>setServiceSearch(e.target.value)} /></div></div><ScrollArea className="flex-1 p-8"><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{catalogServices.filter(s=>(selectedWizardCategory==='all'||s.category===selectedWizardCategory)&&s.name.toLowerCase().includes(serviceSearch.toLowerCase())).map(service=>(<Card key={service.id} className={cn("p-5 cursor-pointer border-2 transition-all", newContractData.items?.some(i=>i.serviceId===service.id)?"border-primary bg-primary/5":"bg-white")} onClick={()=>{const items = newContractData.items || []; if (items.some(i=>i.serviceId===service.id)) setNewContractData({...newContractData, items: items.filter(i=>i.serviceId!==service.id)}); else {
                     const defaultCheck = checklistTemplates.find(t=>t.id === service.defaultChecklistId);
                     const operationalChecklist = defaultCheck ? defaultCheck.items.map(l=>({id:`CHK-DEF-${Date.now()}-${Math.random()}`, label:l, completed:false})) : [];
                     setNewContractData({...newContractData, items: [...items, { serviceId: service.id, name: service.name, description: service.description, qty: 1, price: service.price, taxRate: 22, status: 'pending', operationalChecklist }]});
                   }}}> <div className="flex justify-between items-center"><div className="space-y-1"><p className="font-black uppercase text-xs">{service.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">€{service.price.toLocaleString('it-IT')}</p></div>{newContractData.items?.some(i=>i.serviceId===service.id)?<CheckCircle2 className="h-5 w-5 text-primary"/>:<ChevronRight className="h-4 w-4 opacity-30"/>}</div></Card>))}</div></ScrollArea></div>
                 </div>
               )}
               {wizardStep === 3 && (
                 <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-6 pb-12"><h3 className="text-xl font-black uppercase tracking-tight flex items-center gap-2"><Layers className="h-4 w-4 text-primary" /> Configurazione Righe Contratto</h3>{newContractData.items?.map((item, idx)=>(<Card key={idx} className="p-8 bg-white border-none shadow-lg rounded-[2rem] flex flex-col gap-6 relative group"><div className="absolute top-0 left-0 w-1.5 h-full bg-primary" /><div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8"><div className="flex-1 min-w-0"><p className="font-black uppercase text-base text-slate-800 leading-tight mb-1">{item.name}</p><p className="text-[10px] font-bold text-primary uppercase opacity-70 tracking-widest">{item.serviceId}</p></div><div className="flex items-center gap-8 shrink-0"><div className="space-y-2 text-center"><Label className="text-[10px] font-black uppercase text-slate-400">Quantità</Label><Input type="number" min={1} className="w-20 h-11 text-center font-black rounded-xl bg-slate-50" value={item.qty || 1} onChange={e=>{const next = [...(newContractData.items||[])]; next[idx].qty = parseInt(e.target.value)||1; setNewContractData({...newContractData, items:next});}} /></div><div className="space-y-2 text-right"><Label className="text-[10px] font-black uppercase text-slate-400">Prezzo Un. (€)</Label><Input type="number" step="0.01" className="w-32 h-11 text-right font-black text-primary rounded-xl bg-slate-50" value={item.price || 0} onChange={e=>{const next = [...(newContractData.items||[])]; next[idx].price = parseFloat(e.target.value)||0; setNewContractData({...newContractData, items:next});}} /></div><Button variant="ghost" size="icon" className="h-11 w-11 text-destructive hover:bg-red-50 rounded-xl" onClick={()=>setNewContractData({...newContractData, items: newContractData.items?.filter((_, i)=>i!==idx)})}><Trash2 className="h-5 w-5" /></Button></div></div><div className="space-y-3 pt-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Dettaglio / Note di Riga</Label><Textarea placeholder="Annotazioni specifiche per questo servizio..." className="min-h-[80px] rounded-xl bg-slate-50 border-none shadow-inner" value={item.itemNotes || ""} onChange={e=>{const next = [...(newContractData.items||[])]; next[idx].itemNotes = e.target.value; setNewContractData({...newContractData, items:next});}} /></div></Card>))}</div></ScrollArea>
               )}
               {wizardStep === 4 && (
                 <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-10 pb-12">
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-8"><div className="space-y-4"><Label className="text-[11px] font-black uppercase text-primary tracking-widest">Inizio Pratica</Label><Input type="date" value={newContractData.startDate} onChange={e=>{const d = e.target.value; setNewContractData({...newContractData, startDate: d, technicalDeadline: calculateSlaDate(new Date(d))});}} className="h-14 rounded-2xl bg-white border-none shadow-xl font-black text-primary text-xl px-6" /></div><div className="space-y-4"><Label className="text-[11px] font-black uppercase text-slate-400 tracking-widest">Scadenza Tecnica (SLA)</Label><div className="h-14 rounded-2xl bg-slate-100 flex items-center px-6 font-black text-slate-600 text-xl border border-slate-200">{safeFormatDate(newContractData.technicalDeadline)}</div></div></div>
                   <Card className="p-8 bg-white rounded-3xl shadow-xl space-y-8"><div className="flex items-center gap-3 border-b pb-4"><div className="p-2 bg-green-100 text-green-700 rounded-lg"><Euro className="h-5 w-5" /></div><h4 className="text-sm font-black uppercase text-slate-800">Piano Economico e Incassi</h4></div><div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                     <div className="space-y-6"><div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Acconto alla Sottoscrizione (€)</Label><Input type="number" step="0.01" className="h-12 bg-slate-50 border-none shadow-inner font-black text-lg text-green-600" value={newContractData.initialPayment} onChange={e=>setNewContractData({...newContractData, initialPayment: parseFloat(e.target.value)||0})} /></div><div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">N. Rate residue</Label><Input type="number" min={1} className="h-12 bg-slate-50 border-none shadow-inner font-black text-lg" value={newContractData.installmentsCount} onChange={e=>setNewContractData({...newContractData, installmentsCount: parseInt(e.target.value)||1})} /></div></div>
                     <div className="p-8 bg-slate-900 rounded-[2rem] text-white flex flex-col justify-center space-y-4 shadow-2xl"><p className="text-[10px] font-black uppercase text-slate-500 tracking-widest text-center">Residuo da Rateizzare</p><p className="text-4xl font-black text-center tracking-tighter">€{(grandTotal - (newContractData.initialPayment || 0)).toLocaleString('it-IT')}</p><div className="flex justify-between pt-4 border-t border-white/10"><span className="text-[9px] font-bold uppercase text-slate-400">Lordo Totale</span><span className="text-xs font-black">€{grandTotal.toLocaleString('it-IT')}</span></div></div>
                   </div></Card>
                 </div></ScrollArea>
               )}
               {wizardStep === 5 && (
                 <ScrollArea className="h-full p-10"><div className="max-w-4xl mx-auto space-y-10 pb-12">
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                     <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-8"><div className="space-y-2"><h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest border-b pb-2"><Percent className="h-4 w-4" /> Rettifiche Economiche</h4></div><div className="space-y-8">
                       <RadioGroup value={newContractData.adjustmentType || 'none'} onValueChange={(v:any)=>setNewContractData({...newContractData, adjustmentType: v})} className="grid grid-cols-3 gap-4">
                         <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center", newContractData.adjustmentType === 'none' ? "bg-primary text-white border-primary shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'none', adjustmentPercentage:0})}><Label className="text-[9px] font-black uppercase cursor-pointer">Nessuna</Label></div>
                         <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center", newContractData.adjustmentType === 'discount' ? "bg-green-600 text-white border-green-600 shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'discount'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Sconto</Label></div>
                         <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center", newContractData.adjustmentType === 'surcharge' ? "bg-orange-600 text-white border-orange-600 shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'surcharge'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Maggior.</Label></div>
                       </RadioGroup>
                       {newContractData.adjustmentType !== 'none' && (<div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Percentuale Rettifica (%)</Label><Input type="number" value={newContractData.adjustmentPercentage || 0} onChange={e=>setNewContractData({...newContractData, adjustmentPercentage: parseFloat(e.target.value)||0})} className="h-14 rounded-2xl text-2xl font-black text-center bg-slate-50 border-none shadow-inner" /></div>)}
                     </div></Card>
                     <div className="p-10 rounded-[2.5rem] bg-primary text-white shadow-2xl space-y-8 flex flex-col justify-center">
                        <p className="text-[10px] font-black uppercase opacity-70 tracking-widest text-center">Riepilogo Finale Contratto</p>
                        <div className="space-y-6">
                          <div className="flex justify-between items-end border-b border-white/20 pb-4"><div><p className="text-[9px] font-bold uppercase opacity-60">Imponibile Lordo</p><p className="text-2xl font-bold">€{adjustedTotal.toLocaleString('it-IT')}</p></div><div className="text-right"><p className="text-[9px] font-bold uppercase opacity-60">IVA (22%)</p><p className="text-2xl font-bold">€{totalVat.toLocaleString('it-IT')}</p></div></div>
                          <div className="flex justify-between items-center pt-2"><p className="text-xs font-black uppercase tracking-widest">Totale Lordo</p><p className="text-5xl font-black tracking-tighter">€{grandTotal.toLocaleString('it-IT')}</p></div>
                        </div>
                     </div>
                   </div>
                   <Card className="p-8 bg-white rounded-3xl border-none shadow-xl space-y-4"><div className="flex items-center gap-2 text-primary font-black uppercase text-[11px] tracking-widest"><MessageSquare className="h-4 w-4" /> Note e Comunicazioni Operative Ufficio</div><Textarea value={newContractData.officeNotes} onChange={e=>setNewContractData({...newContractData, officeNotes: e.target.value})} placeholder="Specifica accordi particolari o indicazioni per il personale ufficio..." className="min-h-[150px] rounded-3xl border-none bg-slate-50 shadow-inner p-8 text-base font-medium leading-relaxed" /></Card>
                 </div></ScrollArea>
               )}
             </div>
             <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
               <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={()=>wizardStep>1?setStep(wizardStep-1):setIsNewJobOpen(false)}>{wizardStep === 1 ? "Annulla" : "Indietro"}</Button>
               <div className="flex gap-3">
                 <Button variant="outline" className="font-black h-12 px-12 rounded-xl" onClick={()=>handleSaveContract('draft')}>Salva Bozza</Button>
                 {wizardStep < 5 ? (
                   <Button onClick={()=>setStep(wizardStep+1)} disabled={wizardStep===1 && !newContractData.clientId && !newClientData.name} className="font-black h-12 px-14 rounded-xl gap-2 shadow-lg">Prosegui <ArrowRight className="h-4 w-4" /></Button>
                 ) : (
                   <Button onClick={()=>handleSaveContract('active')} className="font-black h-14 px-14 rounded-xl bg-primary text-white shadow-xl shadow-primary/20 gap-2 hover:scale-105 transition-all text-lg">Finalizza Contratto <CheckCircle2 className="h-6 w-6" /></Button>
                 )}
               </div>
             </DialogFooter>
          </DialogContent>
        </Dialog>

        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*,.pdf" onChange={handleTraineeAiScan} />
        <input type="file" className="hidden" ref={traineeExcelInputRef} accept=".xlsx,.xls" onChange={(e) => targetTraineeItemIdx !== null && handleTraineeExcelImport(e, targetTraineeItemIdx)} />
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

