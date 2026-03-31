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
  FolderPlus
} from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, addMonths, addDays, differenceInDays, isWithinInterval, startOfDay, endOfDay, isValid } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Contract, Client, TraineeInfo, ContractLineItem, Service, Installment, PaymentEntry, PaymentStatus, OperationalChecklistItem, User, Quote, TaxDocument, ChecklistTemplate } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useQuotes } from "@/lib/contexts/QuotesContext";
import { useUser, useStorage } from "@/firebase";
import { cn } from "@/lib/utils";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";
import { sendOtpEmail } from "@/app/lib/mail-actions";
import ClientForm from "@/components/clients/ClientForm";
import * as XLSX from 'xlsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const IBAN_CHEMICHAL = "IT26T0542441990000000155732";

const DEFAULT_GLOBAL_CHECKLIST: OperationalChecklistItem[] = [
  { id: 'CHK-G-1', label: 'Verifica completezza dati anagrafici e fiscali', completed: false },
  { id: 'CHK-G-2', label: 'Verifica presenza firme e validazione OTP', completed: false },
  { id: 'CHK-G-3', label: 'Predisposizione faldone digitale cliente', completed: false },
];

export default function ContrattiPage() {
  const { jobs: allJobs, isLoading: isJobsLoading, addJob, updateJob, deleteJob, deleteJobs } = useJobs();
  const { clients: allClients, isLoading: isClientsLoading, addClient } = useClients();
  const { users: allUsers, isLoading: isUsersLoading } = useUsers();
  const { services: catalogServices, categories, mailSettings, checklistTemplates } = useServices();
  const { addNotification } = useNotifications();
  const { quotes, updateQuote } = useQuotes();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  
  // Filters State
  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  
  // Paginazione
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [activeListTab, setActiveListTab] = useState<"active" | "drafts" | "archived">("active");
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [viewingPaymentsId, setViewingPaymentsId] = useState<string | null>(null);
  const [viewingOperationalId, setViewingOperationalId] = useState<string | null>(null);

  // States for Checklist Management
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [targetTemplateItemIdx, setTargetTemplateItemIdx] = useState<number | 'global' | null>(null);
  const [newCheckLabels, setNewCheckLabels] = useState<Record<string, string>>({});
  const [editingCheckId, setEditingCheckId] = useState<string | null>(null);
  const [editingCheckLabel, setEditingCheckLabel] = useState("");

  const calculateBusinessDeadline = (startDateStr?: string) => {
    if (!startDateStr) return format(addMonths(new Date(), 1), 'yyyy-MM-dd');
    try {
      let date = parseISO(startDateStr);
      if (!isValid(date)) return format(addMonths(new Date(), 1), 'yyyy-MM-dd');
      let count = 0;
      while (count < 15) {
        date = addDays(date, 1);
        if (date.getDay() !== 0 && date.getDay() !== 6) {
          count++;
        }
      }
      return format(date, 'yyyy-MM-dd');
    } catch (e) {
      return format(addMonths(new Date(), 1), 'yyyy-MM-dd');
    }
  };

  // Wizard State
  const [wizardStep, setStep] = useState(1);
  const [isCreatingNewClient, setIsCreatingNewClient] = useState(false);
  const [showQuoteSearch, setShowQuoteSearch] = useState(false);
  const [quoteSearch, setQuoteSearch] = useState("");
  const [newClientData, setNewClientData] = useState<Partial<Client>>({ name: "", vatNumber: "", email: "", city: "", address: "", assignedUserIds: [] });
  const [newContractData, setNewContractData] = useState<Partial<Contract>>({
    clientId: "",
    title: "",
    type: "consulenza",
    startDate: format(new Date(), 'yyyy-MM-dd'),
    technicalDeadline: calculateBusinessDeadline(format(new Date(), 'yyyy-MM-dd')),
    items: [],
    clauses: [],
    value: 0,
    initialPayment: 0,
    officeNotes: "",
    attachments: [],
    adjustmentType: 'none',
    adjustmentPercentage: 0,
    paymentMethod: "bonifico",
    paymentProofName: "",
    installmentsCount: 1,
    globalAssignedToIds: []
  });

  // Payment Management States
  const [newPaymentAmount, setNewPaymentAmount] = useState<string>("");
  const [newPaymentDate, setNewPaymentDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [newPaymentMethod, setNewPaymentMethod] = useState<string>("bonifico");
  const [newPaymentNote, setNewPaymentNote] = useState<string>("");
  const [isUploadingFiscal, setIsUploadingFiscal] = useState(false);
  const [targetFiscalType, setTargetFiscalType] = useState<'pro-forma' | 'fattura' | null>(null);

  // Signature States
  const [signatureMethod, setSignatureMethod] = useState<'grafica' | 'otp' | 'email_otp'>('grafica');
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [randomOtp, setRandomOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [isSendingMail, setIsSendingMail] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [clientSearch, setClientSearch] = useState("");
  const [selectedWizardCategory, setSelectedWizardCategory] = useState<string>("all");
  const [serviceSearch, setServiceSearch] = useState("");

  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const traineeExcelInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const fiscalDocInputRef = useRef<HTMLInputElement>(null);

  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({
    name: "",
    jobRole: "",
    birthPlace: "",
    birthDate: "",
    email: "",
    phone: "",
    isFree: false
  });

  const [editingTraineeId, setEditingTraineeId] = useState<{ itemId: number, traineeId: string } | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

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

  const adjustedTotal = useMemo(() => {
    const base = (newContractData.items || []).reduce((acc, item) => acc + (item.price * (item.trainees?.filter(t => !t.isFree).length || item.qty)), 0);
    const perc = newContractData.adjustmentPercentage || 0;
    if (newContractData.adjustmentType === 'discount') return base * (1 - perc / 100);
    if (newContractData.adjustmentType === 'surcharge') return base * (1 + perc / 100);
    return base;
  }, [newContractData.items, newContractData.adjustmentType, newContractData.adjustmentPercentage]);

  const vatAmount = useMemo(() => adjustedTotal * 0.22, [adjustedTotal]);
  const grandTotal = useMemo(() => adjustedTotal + vatAmount, [adjustedTotal, vatAmount]);

  const filteredJobs = useMemo(() => {
    if (!isMounted || !currentUserProfile || isJobsLoading || isClientsLoading || isUsersLoading) return [];
    let baseJobs = allJobs;
    if (!isAdminOrOffice) {
      const myIds = myIdentityAliases;
      const managedConsultantIds = currentUserProfile.managedConsultantIds || [];
      const teamEmails = allUsers.filter(u => managedConsultantIds.includes(u.id)).map(u => u.email.toLowerCase());
      const teamAliases = allUsers.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedConsultantIds.includes(u.id)).map(u => u.id);
      const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));
      baseJobs = allJobs.filter(j => (allClients.find(c => c.id === j.clientId)?.assignedUserIds || []).some(id => fullTeamIds.includes(id)) || fullTeamIds.includes(j.createdBy || ""));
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
      const totalCollected = (j.initialPayment || 0) + (j.payments || []).reduce((acc, p) => acc + p.amount, 0) + (j.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
      const totalDue = (j.value || 0) + ((j.value || 0) * 0.22);
      const residual = Math.max(0, totalDue - totalCollected);
      let matchesPayment = paymentStatusFilter === "all" || j.paymentStatus === paymentStatusFilter;
      if (paymentStatusFilter === 'insoluto') matchesPayment = residual > 0.01 && differenceInDays(new Date(), parseISO(j.startDate)) > 60;
      else if (paymentStatusFilter === 'saldato') matchesPayment = residual < 0.01;
      else if (paymentStatusFilter === 'da_incassare') matchesPayment = residual > 0.01;
      let matchesDate = true;
      if (dateFrom || dateTo) {
        const jDate = parseISO(j.startDate);
        matchesDate = isWithinInterval(jDate, { start: dateFrom ? startOfDay(parseISO(dateFrom)) : startOfDay(new Date(0)), end: dateTo ? endOfDay(parseISO(dateTo)) : endOfDay(new Date(8640000000000000)) });
      }
      return matchesProtocol && matchesClient && matchesCreator && matchesPayment && matchesDate;
    }).sort((a, b) => b.id.localeCompare(a.id));
  }, [allJobs, allClients, isMounted, protocolFilter, clientFilter, creatorFilter, paymentStatusFilter, dateFrom, dateTo, activeListTab, currentUserProfile, myIdentityAliases, allUsers, isAdminOrOffice, isJobsLoading, isClientsLoading, isUsersLoading]);

  const paginatedJobs = useMemo(() => filteredJobs.slice((currentPage - 1) * pageSize, currentPage * pageSize), [filteredJobs, currentPage, pageSize]);
  const totalPages = Math.ceil(filteredJobs.length / pageSize);

  useEffect(() => { setCurrentPage(1); }, [protocolFilter, clientFilter, creatorFilter, paymentStatusFilter, dateFrom, dateTo, activeListTab, pageSize]);

  const wizardInstallments = useMemo(() => {
    if (!newContractData.installmentsCount || newContractData.installmentsCount <= 1) return [];
    const residual = grandTotal - (newContractData.initialPayment || 0);
    const amountPerInst = parseFloat((residual / newContractData.installmentsCount).toFixed(2));
    const list: Installment[] = [];
    let currentStartDate = parseISO(newContractData.startDate || format(new Date(), 'yyyy-MM-dd'));
    for (let i = 0; i < newContractData.installmentsCount; i++) {
      list.push({ date: format(currentStartDate, 'dd-MM-yyyy'), amount: i === newContractData.installmentsCount - 1 ? residual - (amountPerInst * (newContractData.installmentsCount - 1)) : amountPerInst, paid: false });
      currentStartDate = addMonths(currentStartDate, 1);
    }
    return list;
  }, [newContractData.installmentsCount, newContractData.initialPayment, grandTotal, newContractData.startDate]);

  const handleNextStep = () => {
    if (wizardStep === 1) {
      if (isCreatingNewClient) {
        if (!newClientData.name || !newClientData.vatNumber || !newClientData.email) { toast({ title: "Attenzione", description: "Compila i dati obbligatori.", variant: "destructive" }); return; }
        const cId = `CLI-${Date.now()}`;
        addClient({ ...newClientData, id: cId, assignedUserIds: [currentUserProfile!.id], createdAt: new Date().toISOString(), isArchived: false, documents: [], isLegalSameAsOperating: true } as Client);
        setNewContractData({ ...newContractData, clientId: cId });
        setIsCreatingNewClient(false);
      } else if (!newContractData.clientId) { toast({ title: "Attenzione", description: "Seleziona un cliente.", variant: "destructive" }); return; }
    }
    if (wizardStep === 2 && (!newContractData.items || newContractData.items.length === 0)) { toast({ title: "Attenzione", description: "Seleziona almeno un servizio.", variant: "destructive" }); return; }
    setStep(prev => prev + 1);
  };

  const handleImportQuote = (quote: Quote) => {
    let finalClientId = quote.clientId;
    if (!allClients.find(c => c.id === quote.clientId || (c.vatNumber === quote.vatNumber && quote.vatNumber))) {
      const newId = `CLI-${Date.now()}`;
      addClient({ id: newId, name: quote.clientName, vatNumber: quote.vatNumber || "", email: quote.email || "", phone: quote.phone || "", address: quote.address || "", city: quote.city || "", province: (quote.province || "").toUpperCase().substring(0, 2), isLegalSameAsOperating: true, assignedUserIds: [currentUserProfile!.id], contractIds: [], documents: [], isArchived: false, createdAt: new Date().toISOString() } as Client);
      finalClientId = newId;
    } else {
      finalClientId = allClients.find(c => c.id === quote.clientId || c.vatNumber === quote.vatNumber)?.id || quote.clientId;
    }
    setNewContractData({ ...newContractData, clientId: finalClientId, items: quote.items.map(item => ({ ...item, status: 'pending', trainees: item.trainees || [], operationalChecklist: item.operationalChecklist || [] })), adjustmentType: quote.adjustmentType || 'none', adjustmentPercentage: quote.adjustmentPercentage || 0, officeNotes: `Importato da preventivo ${quote.id}. ${quote.notes || ""}`, value: quote.value });
    updateQuote(quote.id, { status: 'converted' });
    setStep(3); setShowQuoteSearch(false); toast({ title: "Preventivo Importato" });
  };

  const handleSaveContract = (status: 'active' | 'draft') => {
    if (!currentUserProfile) return;
    let finalSignature: any = null;
    if (signatureMethod === 'grafica' && hasSignature) finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL('image/png') };
    else if ((signatureMethod === 'otp' || signatureMethod === 'email_otp') && enteredOtp === randomOtp) finalSignature = { method: signatureMethod, otpDetails: { code: randomOtp, timestamp: new Date().toISOString() } };
    
    const finalContract: Contract = { ...newContractData, id: editingJobId || `PRT-${format(new Date(), 'yyyy')}-${(allJobs.length + 1).toString().padStart(4, '0')}`, status, value: adjustedTotal, technicalDeadline: newContractData.technicalDeadline || calculateBusinessDeadline(newContractData.startDate), createdBy: newContractData.createdBy || currentUserProfile.id, paymentStatus: status === 'draft' ? 'non_saldato' : ((newContractData.initialPayment || 0) >= grandTotal ? 'saldato' : (wizardInstallments.length > 0 ? 'pagamento_rateale' : 'da_incassare')), installments: wizardInstallments, signature: finalSignature || newContractData.signature || null, globalStatus: newContractData.globalStatus || 'pending', globalChecklist: newContractData.globalChecklist || DEFAULT_GLOBAL_CHECKLIST, globalAssignedToIds: newContractData.globalAssignedToIds || [] } as Contract;
    
    if (editingJobId) updateJob(editingJobId, JSON.parse(JSON.stringify(finalContract)));
    else addJob(JSON.parse(JSON.stringify(finalContract)));
    if (status === 'active') addNotification({ title: "Nuovo Contratto Ricevuto", message: `Acquisita nuova pratica ${finalContract.id} per il cliente ${allClients.find(c=>c.id===finalContract.clientId)?.name || 'N/D'}.`, type: 'status_change', metadata: { contractId: finalContract.id, clientId: finalContract.clientId, authorId: currentUserProfile.id } });
    setIsNewJobOpen(false); resetWizard(); toast({ title: status === 'active' ? "Contratto Acquisito" : "Bozza Salvata" });
  };

  const handleToggleChecklistItem = (contractId: string, itemIdx: number | 'global', checklistId: string) => {
    const job = allJobs.find(j => j.id === contractId);
    if (!job || !currentUserProfile) return;
    let updatedItems = JSON.parse(JSON.stringify(job.items || []));
    let updatedGlobal = JSON.parse(JSON.stringify(job.globalChecklist || []));
    if (itemIdx === 'global') {
      updatedGlobal = updatedGlobal.map((chk: any) => chk.id === checklistId ? { ...chk, completed: !chk.completed, completedAt: !chk.completed ? format(new Date(), 'dd/MM/yyyy HH:mm') : null, completedBy: !chk.completed ? currentUserProfile.name : null } : chk);
    } else {
      const item = updatedItems[itemIdx];
      item.operationalChecklist = (item.operationalChecklist || []).map((chk: any) => chk.id === checklistId ? { ...chk, completed: !chk.completed, completedAt: !chk.completed ? format(new Date(), 'dd/MM/yyyy HH:mm') : null, completedBy: !chk.completed ? currentUserProfile.name : null } : chk);
      const total = item.operationalChecklist.length;
      const done = item.operationalChecklist.filter((c: any) => c.completed).length;
      if (item.status !== 'suspended') item.status = done === total && total > 0 ? 'completed' : done > 0 ? 'in_progress' : 'pending';
    }
    const all = [...updatedGlobal, ...updatedItems.flatMap((i: any) => i.operationalChecklist || [])];
    const doneCount = all.filter((c: any) => c.completed).length;
    const newGlobalStatus = doneCount === all.length ? 'completed' : doneCount > 0 ? 'in_progress' : 'pending';
    updateJob(contractId, { items: updatedItems, globalChecklist: updatedGlobal, globalStatus: newGlobalStatus });
  };

  const handleAddCustomCheck = (contractId: string, itemIdx: number | 'global') => {
    const key = `${contractId}-${itemIdx}`;
    const label = newCheckLabels[key];
    if (!label?.trim()) return;
    const job = allJobs.find(j => j.id === contractId);
    if (!job) return;
    const newCheck = { id: `CHK-${Date.now()}`, label: label.trim(), completed: false };
    if (itemIdx === 'global') updateJob(contractId, { globalChecklist: [...(job.globalChecklist || []), newCheck] });
    else {
      const nextItems = JSON.parse(JSON.stringify(job.items));
      nextItems[itemIdx].operationalChecklist = [...(nextItems[itemIdx].operationalChecklist || []), newCheck];
      updateJob(contractId, { items: nextItems });
    }
    setNewCheckLabels({ ...newCheckLabels, [key]: "" });
  };

  const handleImportChecklistTemplate = (template: ChecklistTemplate) => {
    if (!viewingOperationalId || targetTemplateItemIdx === null) return;
    const job = allJobs.find(j => j.id === viewingOperationalId);
    if (!job) return;
    const newItems = template.items.map(l => ({ id: `CHK-TPL-${Math.random()}`, label: l, completed: false }));
    if (targetTemplateItemIdx === 'global') updateJob(viewingOperationalId, { globalChecklist: [...(job.globalChecklist || []), ...newItems] });
    else {
      const nextItems = JSON.parse(JSON.stringify(job.items));
      nextItems[targetTemplateItemIdx].operationalChecklist = [...(nextItems[targetTemplateItemIdx].operationalChecklist || []), ...newItems];
      updateJob(viewingOperationalId, { items: nextItems });
    }
    setIsTemplateModalOpen(false); setTargetTemplateItemIdx(null); toast({ title: "Template Importato" });
  };

  // Payment Management Functions
  const handleAddPayment = () => {
    const job = allJobs.find(j => j.id === viewingPaymentsId);
    if (!job || !newPaymentAmount) return;

    const newPayment: PaymentEntry = {
      id: `PAY-${Date.now()}`,
      date: newPaymentDate,
      amount: parseFloat(newPaymentAmount),
      method: newPaymentMethod,
      note: newPaymentNote
    };

    const updatedPayments = [...(job.payments || []), newPayment];
    const totalDue = (job.value || 0) * 1.22;
    const totalPaid = (job.initialPayment || 0) + updatedPayments.reduce((acc, p) => acc + p.amount, 0) + (job.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    
    let newStatus: PaymentStatus = 'parziale';
    if (totalPaid >= totalDue - 0.01) newStatus = 'saldato';
    else if (totalPaid <= 0) newStatus = 'non_saldato';

    updateJob(job.id, { payments: updatedPayments, paymentStatus: newStatus });
    setNewPaymentAmount("");
    setNewPaymentNote("");
    toast({ title: "Incasso registrato" });
  };

  const handleToggleInstallment = (idx: number) => {
    const job = allJobs.find(j => j.id === viewingPaymentsId);
    if (!job || !job.installments) return;

    const nextInstallments = [...job.installments];
    const isPaid = !nextInstallments[idx].paid;
    nextInstallments[idx] = { 
      ...nextInstallments[idx], 
      paid: isPaid,
      paidDate: isPaid ? format(new Date(), 'dd-MM-yyyy') : undefined
    };

    const totalDue = (job.value || 0) * 1.22;
    const totalPaid = (job.initialPayment || 0) + (job.payments || []).reduce((acc, p) => acc + p.amount, 0) + nextInstallments.filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    
    let newStatus: PaymentStatus = 'pagamento_rateale';
    if (totalPaid >= totalDue - 0.01) newStatus = 'saldato';

    updateJob(job.id, { installments: nextInstallments, paymentStatus: newStatus });
    toast({ title: isPaid ? "Rata incassata" : "Rata riaperta" });
  };

  const handleUploadFiscalDoc = async (e: React.ChangeEvent<HTMLInputElement>, type: 'pro-forma' | 'fattura') => {
    const file = e.target.files?.[0];
    const job = allJobs.find(j => j.id === viewingPaymentsId);
    if (!file || !job) return;

    setIsUploadingFiscal(true);
    try {
      const fileName = `${Date.now()}_${file.name}`;
      const path = `contracts/${job.id}/fiscal/${fileName}`;
      const url = await uploadFileToStorage(storage, file, path);

      const newDoc: TaxDocument = {
        id: `TAX-${Date.now()}`,
        name: file.name,
        type,
        url,
        uploadedAt: format(new Date(), 'dd-MM-yyyy HH:mm')
      };

      updateJob(job.id, { taxDocuments: [...(job.taxDocuments || []), newDoc] });
      toast({ title: "Documento caricato" });
    } catch (err) {
      toast({ title: "Errore caricamento", variant: "destructive" });
    } finally {
      setIsUploadingFiscal(false);
    }
  };

  const resetWizard = () => {
    setStep(1); setClientSearch(""); setShowQuoteSearch(false); setEditingJobId(null);
    setNewContractData({ clientId: "", title: "", type: "consulenza", startDate: format(new Date(), 'yyyy-MM-dd'), items: [], attachments: [], adjustmentType: 'none', adjustmentPercentage: 0, paymentMethod: "bonifico", initialPayment: 0, installmentsCount: 1, globalAssignedToIds: [] });
    setSignatureMethod('grafica'); setHasSignature(false); setOtpSent(false); setEnteredOtp("");
  };

  const selectedOperationalContract = useMemo(() => allJobs.find(j => j.id === viewingOperationalId), [allJobs, viewingOperationalId]);
  const selectedPaymentContract = useMemo(() => allJobs.find(j => j.id === viewingPaymentsId), [allJobs, viewingPaymentsId]);

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Gestione Contratti</h1><p className="text-muted-foreground font-medium">Gestione ed archiviazione delle commesse contrattuali.</p></div>
          <Button onClick={() => setIsNewJobOpen(true)} className="gap-2 rounded-xl shadow-lg h-11 px-6"><Plus className="h-4 w-4" /> Nuovo Contratto</Button>
        </div>

        {isJobsLoading ? <div className="flex items-center justify-center h-64 bg-white rounded-3xl"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : (
          <div className="space-y-6">
            <Card className="p-6 shadow-sm border-none bg-white"><div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-end"><div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Protocollo</Label><Input placeholder="PRT-..." value={protocolFilter} onChange={e=>setProtocolFilter(e.target.value)} /></div><div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Cliente</Label><Input placeholder="Filtra azienda..." value={clientFilter} onChange={e=>setClientFilter(e.target.value)} /></div><div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Stato Incassi</Label><Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}><SelectTrigger><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem><SelectItem value="saldato">Saldato</SelectItem><SelectItem value="da_incassare">Da Incassare</SelectItem><SelectItem value="insoluto">Insoluto</SelectItem></SelectContent></Select></div><Button variant="ghost" onClick={() => { setProtocolFilter(""); setClientFilter(""); setPaymentStatusFilter("all"); setDateFrom(""); setDateTo(""); }}>Reset</Button></div></Card>
            
            <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6">
              <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
                <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><ClipboardList className="h-4 w-4" /> Contratti Attivi</TabsTrigger>
                <TabsTrigger value="drafts" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><Save className="h-4 w-4" /> Bozze</TabsTrigger>
                <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><History className="h-4 w-4" /> Archivio</TabsTrigger>
              </TabsList>
              <Card className="shadow-sm border-none bg-white overflow-hidden"><CardContent className="p-0"><Table><TableHeader><TableRow className="bg-slate-50/50 h-12"><TableHead className="pl-6 uppercase text-[10px]">ID Contratto</TableHead><TableHead className="uppercase text-[10px]">Cliente</TableHead><TableHead className="uppercase text-[10px]">Valore Lordo</TableHead><TableHead className="uppercase text-[10px]">Incassi</TableHead><TableHead className="uppercase text-[10px] w-[120px]">Progress</TableHead><TableHead className="text-right pr-6 uppercase text-[10px]">Azioni</TableHead></TableRow></TableHeader><TableBody>{paginatedJobs.map((job) => {
                const canArchive = job.globalStatus === 'completed' && job.paymentStatus === 'saldato' && job.status !== 'archived';
                return (
                  <TableRow key={job.id} className="hover:bg-slate-50/50 transition-colors h-16 group">
                    <TableCell className="pl-6 font-black text-primary uppercase text-sm">{job.id}</TableCell>
                    <TableCell className="font-bold text-xs uppercase">{allClients.find(c=>c.id===job.clientId)?.name}</TableCell>
                    <TableCell className="font-black text-slate-800">€{((job.value || 0) * 1.22).toLocaleString('it-IT')}</TableCell>
                    <TableCell><Badge variant="outline" className={cn("text-[8px] uppercase font-black", job.paymentStatus === 'saldato' ? "bg-green-50 text-green-700" : "bg-slate-50")}>{job.paymentStatus?.replace('_', ' ')}</Badge></TableCell>
                    <TableCell><Progress value={((job.globalChecklist?.filter(c=>c.completed).length || 0) + (job.items?.reduce((acc, i)=>acc+(i.operationalChecklist?.filter(c=>c.completed).length || 0), 0) || 0)) / ((job.globalChecklist?.length || 0) + (job.items?.reduce((acc, i)=>acc+(i.operationalChecklist?.filter(c=>c.completed).length || 0), 0) || 1)) * 100} className="h-1.5" /></TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(job.id)} title="Visualizza Documento"><Eye className="h-4 w-4" /></Button>
                        {isAdminOrOffice && (
                          <>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => setViewingOperationalId(job.id)} title="Lavorazione Ufficio"><ListTodo className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => setViewingPaymentsId(job.id)} title="Gestione Finanziaria"><Banknote className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600" onClick={() => { setEditingJobId(job.id); setNewContractData({...job}); setIsNewJobOpen(true); setStep(1); }} title="Modifica Contratto"><Pencil className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="icon" className={cn("h-8 w-8", canArchive ? "text-amber-600" : "text-slate-300 opacity-50")} disabled={!canArchive} onClick={() => updateJob(job.id, { status: 'archived' })} title="Archivia Pratica"><Archive className="h-4 w-4" /></Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" title="Elimina Definitivamente"><Trash2 className="h-4 w-4" /></Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                <AlertDialogHeader>
                                  <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                  <AlertDialogTitle className="text-2xl font-black">Elimina Contratto</AlertDialogTitle>
                                  <AlertDialogDescription>Sei sicuro di voler eliminare definitivamente il contratto <strong>{job.id}</strong>? Questa azione non può essere annullata.</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
                                  <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => deleteJob(job.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )}}</TableBody></Table></CardContent></Card>
            </Tabs>
          </div>
        )}

        {/* Modal Gestione Finanziaria */}
        <Dialog open={!!viewingPaymentsId} onOpenChange={(open) => !open && setViewingPaymentsId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-100 text-green-600 rounded-2xl shadow-sm"><Banknote className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black uppercase">Gestione Finanziaria: {selectedPaymentContract?.id}</DialogTitle>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{allClients.find(c=>c.id===selectedPaymentContract?.clientId)?.name}</p>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden bg-slate-50/30">
              <ScrollArea className="h-full p-10">
                <div className="max-w-5xl mx-auto space-y-10 pb-20">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card className="p-6 bg-white border-none shadow-sm text-center space-y-1">
                      <p className="text-[10px] font-black uppercase text-slate-400">Totale Contratto (Lordo)</p>
                      <p className="text-2xl font-black text-slate-800">€{((selectedPaymentContract?.value || 0) * 1.22).toLocaleString('it-IT')}</p>
                    </Card>
                    <Card className="p-6 bg-white border-none shadow-sm text-center space-y-1">
                      <p className="text-[10px] font-black uppercase text-green-600">Totale Incassato</p>
                      <p className="text-2xl font-black text-green-600">
                        €{((selectedPaymentContract?.initialPayment || 0) + 
                           (selectedPaymentContract?.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                           (selectedPaymentContract?.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0)).toLocaleString('it-IT')}
                      </p>
                    </Card>
                    <Card className="p-6 bg-primary text-white border-none shadow-sm text-center space-y-1">
                      <p className="text-[10px] font-black uppercase opacity-70">Residuo da Incassare</p>
                      <p className="text-2xl font-black">
                        €{Math.max(0, ((selectedPaymentContract?.value || 0) * 1.22) - 
                          ((selectedPaymentContract?.initialPayment || 0) + 
                           (selectedPaymentContract?.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                           (selectedPaymentContract?.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0))).toLocaleString('it-IT')}
                      </p>
                    </Card>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                    <div className="space-y-6">
                      <h4 className="text-xs font-black uppercase text-slate-500 border-b pb-2 flex items-center gap-2"><Wallet className="h-4 w-4" /> Registra Incasso Rapido</h4>
                      <Card className="p-6 bg-white border-none shadow-md rounded-[2rem] space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-black uppercase text-slate-400">Importo (€)</Label>
                            <Input type="number" step="0.01" className="h-11 font-black text-primary" value={newPaymentAmount} onChange={e=>setNewPaymentAmount(e.target.value)} />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-black uppercase text-slate-400">Data Incasso</Label>
                            <Input type="date" className="h-11" value={newPaymentDate} onChange={e=>setNewPaymentDate(e.target.value)} />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-black uppercase text-slate-400">Note Incasso</Label>
                          <Input placeholder="es. Saldo fattura..." className="h-11" value={newPaymentNote} onChange={e=>setNewPaymentNote(e.target.value)} />
                        </div>
                        <Button className="w-full h-12 rounded-xl font-black gap-2" onClick={handleAddPayment} disabled={!newPaymentAmount}><Plus className="h-4 w-4" /> Aggiungi Pagamento</Button>
                      </Card>

                      <h4 className="text-xs font-black uppercase text-slate-500 border-b pb-2 flex items-center gap-2 mt-10"><History className="h-4 w-4" /> Storico Movimenti</h4>
                      <div className="space-y-3">
                        {selectedPaymentContract?.payments?.map((p, idx) => (
                          <div key={idx} className="p-4 bg-white rounded-2xl shadow-sm flex items-center justify-between group">
                            <div className="flex items-center gap-4">
                              <div className="p-2 bg-green-50 text-green-600 rounded-xl"><Check className="h-4 w-4" /></div>
                              <div><p className="font-black text-sm">€{p.amount.toLocaleString('it-IT')}</p><p className="text-[10px] font-bold text-slate-400 uppercase">{p.date} • {p.method}</p></div>
                            </div>
                            <Button variant="ghost" size="icon" className="text-destructive opacity-0 group-hover:opacity-100" onClick={() => {
                              const job = selectedPaymentContract;
                              const next = (job.payments || []).filter(x => x.id !== p.id);
                              updateJob(job.id, { payments: next });
                            }}><Trash2 className="h-4 w-4" /></Button>
                          </div>
                        ))}
                        {selectedPaymentContract?.initialPayment && selectedPaymentContract.initialPayment > 0 && (
                          <div className="p-4 bg-primary/5 border border-primary/10 rounded-2xl shadow-sm flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="p-2 bg-white text-primary rounded-xl"><Briefcase className="h-4 w-4" /></div>
                              <div><p className="font-black text-sm text-primary">€{selectedPaymentContract.initialPayment.toLocaleString('it-IT')}</p><p className="text-[10px] font-black text-primary/60 uppercase">Acconto alla Stipula</p></div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-6">
                      <h4 className="text-xs font-black uppercase text-slate-500 border-b pb-2 flex items-center gap-2"><Clock className="h-4 w-4" /> Piano Rateale</h4>
                      <div className="space-y-3">
                        {selectedPaymentContract?.installments?.map((inst, idx) => (
                          <Card key={idx} className={cn("p-5 rounded-2xl border-2 transition-all flex items-center justify-between", inst.paid ? "bg-green-50 border-green-100" : "bg-white border-transparent")}>
                            <div className="flex items-center gap-4">
                              <Checkbox checked={inst.paid} onCheckedChange={() => handleToggleInstallment(idx)} />
                              <div><p className={cn("font-black text-sm", inst.paid && "line-through text-slate-400")}>€{inst.amount.toLocaleString('it-IT')}</p><p className="text-[10px] font-bold text-slate-400 uppercase">Scadenza: {inst.date}</p></div>
                            </div>
                            {inst.paid && inst.paidDate && <Badge variant="outline" className="bg-white text-green-600 border-green-200 text-[8px] font-black uppercase">Incassata il {inst.paidDate}</Badge>}
                          </Card>
                        ))}
                        {(!selectedPaymentContract?.installments || selectedPaymentContract.installments.length === 0) && (
                          <div className="p-10 text-center border-2 border-dashed rounded-[2.5rem] bg-slate-50/50"><p className="text-xs font-black uppercase text-slate-400">Nessun piano rateale attivo</p></div>
                        )}
                      </div>

                      <h4 className="text-xs font-black uppercase text-slate-500 border-b pb-2 flex items-center gap-2 mt-10"><FileBadge className="h-4 w-4" /> Documenti Fiscali Emessi</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-3">
                          <Button variant="outline" className="w-full h-12 rounded-xl font-black gap-2 border-dashed border-2" onClick={() => { setTargetFiscalType('pro-forma'); fiscalDocInputRef.current?.click(); }} disabled={isUploadingFiscal}>
                            {isUploadingFiscal ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Pro-Forma
                          </Button>
                          {selectedPaymentContract?.taxDocuments?.filter(d => d.type === 'pro-forma').map(doc => (
                            <div key={doc.id} className="p-3 bg-white rounded-xl shadow-sm flex items-center justify-between group">
                              <span className="text-[10px] font-bold uppercase truncate pr-2">{doc.name}</span>
                              <div className="flex gap-1">
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={() => window.open(doc.url, '_blank')}><Eye className="h-3.5 w-3.5" /></Button>
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive opacity-0 group-hover:opacity-100" onClick={() => {
                                  const job = selectedPaymentContract;
                                  const next = (job.taxDocuments || []).filter(x => x.id !== doc.id);
                                  updateJob(job.id, { taxDocuments: next });
                                }}><Trash2 className="h-3.5 w-3.5" /></Button>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="space-y-3">
                          <Button variant="outline" className="w-full h-12 rounded-xl font-black gap-2 border-dashed border-2 text-primary" onClick={() => { setTargetFiscalType('fattura'); fiscalDocInputRef.current?.click(); }} disabled={isUploadingFiscal}>
                            {isUploadingFiscal ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Fattura Acc.
                          </Button>
                          {selectedPaymentContract?.taxDocuments?.filter(d => d.type === 'fattura').map(doc => (
                            <div key={doc.id} className="p-3 bg-primary/5 rounded-xl border border-primary/10 shadow-sm flex items-center justify-between group">
                              <span className="text-[10px] font-black text-primary uppercase truncate pr-2">{doc.name}</span>
                              <div className="flex gap-1">
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={() => window.open(doc.url, '_blank')}><Eye className="h-3.5 w-3.5" /></Button>
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive opacity-0 group-hover:opacity-100" onClick={() => {
                                  const job = selectedPaymentContract;
                                  const next = (job.taxDocuments || []).filter(x => x.id !== doc.id);
                                  updateJob(job.id, { taxDocuments: next });
                                }}><Trash2 className="h-3.5 w-3.5" /></Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" onClick={() => setViewingPaymentsId(null)} className="font-bold rounded-xl px-10 h-12">Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Hidden inputs for file management */}
        <input type="file" className="hidden" ref={fiscalDocInputRef} accept=".pdf" onChange={(e) => targetFiscalType && handleUploadFiscalDoc(e, targetFiscalType)} />

        <Dialog open={!!viewingOperationalId} onOpenChange={(open) => !open && setViewingOperationalId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50"><div className="flex items-center justify-between"><div className="flex items-center gap-4"><div className="p-3 bg-blue-100 text-blue-600 rounded-2xl shadow-sm"><ListTodo className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Lavorazione Ufficio: {selectedOperationalContract?.id}</DialogTitle></div></div></div></DialogHeader>
            <div className="flex-1 overflow-hidden bg-slate-50/30">
              <ScrollArea className="h-full p-10"><div className="max-w-5xl mx-auto space-y-10 pb-20">
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b pb-3"><h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Checklist Operativa</h4><Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-primary hover:bg-primary/10" onClick={() => { setTargetTemplateItemIdx('global'); setIsTemplateModalOpen(true); }}><FolderPlus className="h-3 w-3 mr-1" /> Importa Template</Button></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="col-span-full flex gap-2"><Input placeholder="Aggiungi compito..." className="h-10 text-xs" value={newCheckLabels[`${viewingOperationalId}-global`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${viewingOperationalId}-global`]: e.target.value })} /><Button onClick={() => handleAddCustomCheck(viewingOperationalId!, 'global')}><Plus className="h-4 w-4" /></Button></div>
                    {selectedOperationalContract?.globalChecklist?.map(item => (
                      <Card key={item.id} className={cn("p-4 rounded-2xl border-2 transition-all flex items-center gap-4", item.completed ? "bg-green-50 border-green-100" : "bg-white border-transparent")}>
                        <Checkbox checked={item.completed} onCheckedChange={()=>handleToggleChecklistItem(viewingOperationalId!, 'global', item.id)} /><p className={cn("text-xs font-bold uppercase flex-1", item.completed && "line-through text-slate-400")}>{item.label}</p>
                      </Card>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {selectedOperationalContract?.items?.map((item, idx) => (
                    <Card key={idx} className="border-none shadow-md overflow-hidden bg-white rounded-[2rem]">
                      <div className="p-5 bg-slate-50 border-b flex items-center justify-between"><div className="flex flex-col"><span className="text-[11px] font-black uppercase text-slate-800 leading-none">{item.name}</span><Button variant="ghost" size="sm" className="h-6 text-[8px] font-black uppercase text-primary p-0" onClick={() => { setTargetTemplateItemIdx(idx); setIsTemplateModalOpen(true); }}><FolderPlus className="h-2.5 w-2.5 mr-1" /> Importa Template</Button></div></div>
                      <div className="p-6 space-y-4">
                        <div className="flex gap-2"><Input placeholder="Aggiungi compito..." className="h-8 text-[10px]" value={newCheckLabels[`${viewingOperationalId}-${idx}`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${viewingOperationalId}-${idx}`]: e.target.value })} /><Button size="sm" onClick={() => handleAddCustomCheck(viewingOperationalId!, idx)}><Plus className="h-3 w-3" /></Button></div>
                        {item.operationalChecklist?.map(chk => (
                          <div key={chk.id} className={cn("flex items-center gap-3 p-3 rounded-xl border", chk.completed ? "bg-green-50 border-green-100" : "bg-white border-slate-100")}><Checkbox checked={chk.completed} onCheckedChange={()=>handleToggleChecklistItem(viewingOperationalId!, idx, chk.id)} /><span className={cn("text-[10px] font-black uppercase flex-1", chk.completed && "line-through text-slate-400")}>{chk.label}</span></div>
                        ))}
                      </div>
                    </Card>
                  ))}
                </div>
              </div></ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" onClick={() => setViewingOperationalId(null)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isTemplateModalOpen} onOpenChange={setIsTemplateModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50"><DialogTitle className="text-2xl font-black uppercase flex items-center gap-3"><ListTodo className="h-8 w-8 text-primary" /> Seleziona Template</DialogTitle></DialogHeader>
            <div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto">
              {checklistTemplates.map(tpl => (<Card key={tpl.id} className="p-5 rounded-2xl border-2 border-transparent bg-slate-50/50 hover:bg-white hover:border-primary/20 hover:shadow-md transition-all cursor-pointer group" onClick={() => handleImportChecklistTemplate(tpl)}><div className="flex items-center justify-between"><div><h4 className="font-black uppercase text-sm text-slate-800">{tpl.name}</h4><p className="text-[10px] font-bold text-muted-foreground uppercase">{tpl.items.length} voci</p></div><Plus className="h-5 w-5 text-slate-300 group-hover:text-primary transition-colors" /></div></Card>))}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="ghost" onClick={() => setIsTemplateModalOpen(false)}>Annulla</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
