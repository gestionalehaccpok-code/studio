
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
  StickyNote
} from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, addMonths, addDays, differenceInDays, isWithinInterval, startOfDay, endOfDay, isValid, startOfMonth, endOfMonth } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Contract, Client, TraineeInfo, ContractLineItem, Service, Installment, PaymentEntry, PaymentStatus, OperationalChecklistItem, User as SystemUser, Quote, TaxDocument, ChecklistTemplate } from "@/lib/types";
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
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";
import ClientForm from "@/components/clients/ClientForm";
import * as XLSX from 'xlsx';
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { sendOtpEmail } from "@/app/lib/mail-actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const IBAN_CHEMICHAL = "IT26T0542441990000000155732";

const DEFAULT_GLOBAL_CHECKLIST: OperationalChecklistItem[] = [];

export default function ContrattiPage() {
  const { jobs: allJobs, isLoading: isJobsLoading, addJob, updateJob, deleteJob } = useJobs();
  const { clients: allClients, isLoading: isClientsLoading, addClient } = useClients();
  const { users: allUsers, isLoading: isUsersLoading } = useUsers();
  const { services: catalogServices, categories, checklistTemplates, mailSettings } = useServices();
  const { quotes } = useQuotes();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  const [clientSearch, setClientSearch] = useState("");
  
  // File Refs
  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const traineeExcelInputRef = useRef<HTMLInputElement>(null);
  const paymentProofInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  // Filters State
  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [activeListTab, setActiveListTab] = useState<"active" | "drafts" | "archived">("active");
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [isAddClientModalOpen, setIsAddClientModalOpen] = useState(false);
  const [isImportQuoteModalOpen, setIsImportQuoteModalOpen] = useState(false);
  
  // MODAL TRIGGER STATES
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [viewingPaymentsId, setViewingPaymentsId] = useState<string | null>(null);
  const [viewingOperationalId, setViewingOperationalId] = useState<string | null>(null);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);

  // Trainee Management
  const [isScanningTrainees, setIsScanningTrainees] = useState(false);
  const [targetTraineeItemIdx, setTargetTraineeItemIdx] = useState<number | null>(null);
  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({
    name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false
  });
  const [editingTraineeInfo, setEditingTraineeInfo] = useState<{ itemIdx: number, traineeIdx: number } | null>(null);

  // Checklist Management
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [targetTemplateItemIdx, setTargetTemplateItemIdx] = useState<number | 'global' | null>(null);
  const [newCheckLabels, setNewCheckLabels] = useState<Record<string, string>>({});
  const [editingCheckId, setEditingCheckId] = useState<string | null>(null);
  const [editingCheckLabel, setEditingCheckLabel] = useState("");

  const [isSuspensionModalOpen, setIsSuspensionModalOpen] = useState(false);
  const [suspensionData, setSuspensionReason] = useState("");
  const [targetSuspensionItemIdx, setTargetSuspensionItemIdx] = useState<number | null>(null);

  // Wizard State
  const [wizardStep, setStep] = useState(1);
  const [selectedWizardCategory, setSelectedWizardCategory] = useState<string>("all");
  const [selectedWizardSubcategory, setSelectedWizardSubcategory] = useState<string>("all");
  const [serviceSearch, setServiceSearch] = useState("");
  const [newContractData, setNewContractData] = useState<Partial<Contract>>({
    clientId: "",
    title: "",
    type: "consulenza",
    startDate: format(new Date(), 'yyyy-MM-dd'),
    items: [],
    clauses: [],
    value: 0,
    initialPayment: 0,
    paymentMethod: "bonifico",
    installmentsCount: 1,
    globalAssignedToIds: [],
    attachments: [],
    officeNotes: ""
  });

  const [wizardNewClientData, setWizardNewClientData] = useState<Partial<Client>>({
    name: "", vatNumber: "", email: "", assignedUserIds: [], orgChart: [], documents: []
  });

  const [isUploadingProof, setIsUploadingProof] = useState(false);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);

  // Payment Management
  const [newPaymentAmount, setNewPaymentAmount] = useState<string>("");
  const [newPaymentDate, setNewPaymentDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [newPaymentMethod, setNewPaymentMethod] = useState<string>("bonifico");
  const [newPaymentNote, setNewPaymentNote] = useState<string>("");
  const [genInstallmentsCount, setGenInstallmentsCount] = useState("3");

  // Signature States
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

  const isSuperadmin = useMemo(() => {
    return currentUserProfile?.role === 'superadmin';
  }, [currentUserProfile]);

  const accessibleClientsForWizard = useMemo(() => {
    if (!currentUserProfile || isClientsLoading) return [];
    if (isAdminOrOffice) return allClients.filter(c => !c.isArchived);

    const myIds = myIdentityAliases;
    const managedIds = currentUserProfile.managedConsultantIds || [];
    const fullTeamIds = Array.from(new Set([...myIds, ...managedIds]));

    return allClients.filter(c => 
      !c.isArchived && 
      (c.assignedUserIds || []).some(uid => fullTeamIds.includes(uid))
    );
  }, [allClients, currentUserProfile, isAdminOrOffice, myIdentityAliases, isClientsLoading]);

  const adjustedTotal = useMemo(() => {
    const base = (newContractData.items || []).reduce((acc, item) => {
      const billableCount = (item.trainees || []).length > 0 
        ? item.trainees!.filter(t => !t.isFree).length 
        : item.qty;
      return acc + (item.price * billableCount);
    }, 0);
    const perc = newContractData.adjustmentPercentage || 0;
    if (newContractData.adjustmentType === 'discount') return base * (1 - perc / 100);
    if (newContractData.adjustmentType === 'surcharge') return base * (1 + perc / 100);
    return base;
  }, [newContractData.items, newContractData.adjustmentType, newContractData.adjustmentPercentage]);

  const grandTotal = useMemo(() => adjustedTotal * 1.22, [adjustedTotal]);

  const filteredJobs = useMemo(() => {
    if (!isMounted || !currentUserProfile || isJobsLoading || isClientsLoading || isUsersLoading) return [];
    let baseJobs = allJobs;
    
    if (!isAdminOrOffice) {
      const myIds = myIdentityAliases;
      const managedIds = currentUserProfile.managedConsultantIds || [];
      const teamEmails = allUsers.filter(u => managedIds.includes(u.id)).map(u => u.email.toLowerCase());
      const teamAliases = allUsers.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedIds.includes(u.id)).map(u => u.id);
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
    else baseJobs = baseJobs.filter(j => j.status === 'archived');

    return baseJobs.filter(j => {
      const client = allClients.find(c => c.id === j.clientId);
      const matchesProtocol = !protocolFilter || j.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const matchesClient = !clientFilter || client?.name.toLowerCase().includes(clientFilter.toLowerCase());
      const matchesCreator = creatorFilter === "all" || j.createdBy === creatorFilter;
      const matchesPayment = paymentStatusFilter === "all" || j.paymentStatus === paymentStatusFilter;
      
      let matchesDate = true;
      if (dateFrom || dateTo) {
        try {
          const jDate = parseISO(j.startDate);
          matchesDate = isWithinInterval(jDate, { 
            start: dateFrom ? startOfDay(parseISO(dateFrom)) : startOfDay(new Date(0)), 
            end: dateTo ? endOfDay(parseISO(dateTo)) : endOfDay(new Date(8640000000000000)) 
          });
        } catch (e) {
          matchesDate = true;
        }
      }
      return matchesProtocol && matchesClient && matchesCreator && matchesPayment && matchesDate;
    }).sort((a, b) => b.id.localeCompare(a.id));
  }, [allJobs, allClients, isMounted, protocolFilter, clientFilter, creatorFilter, paymentStatusFilter, dateFrom, dateTo, activeListTab, currentUserProfile, myIdentityAliases, allUsers, isAdminOrOffice, isJobsLoading, isClientsLoading, isUsersLoading]);

  const paginatedJobs = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredJobs.slice(startIndex, startIndex + pageSize);
  }, [filteredJobs, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredJobs.length / pageSize);

  useEffect(() => {
    setCurrentPage(1);
  }, [protocolFilter, clientFilter, creatorFilter, paymentStatusFilter, dateFrom, dateTo, activeListTab, pageSize]);

  const wizardInstallments = useMemo(() => {
    if (!newContractData.installmentsCount || newContractData.installmentsCount <= 1) return [];
    const residual = grandTotal - (newContractData.initialPayment || 0);
    const amountPerInst = parseFloat((residual / newContractData.installmentsCount).toFixed(2));
    const list: Installment[] = [];
    let currentStartDate = parseISO(newContractData.startDate || format(new Date(), 'yyyy-MM-dd'));
    for (let i = 0; i < newContractData.installmentsCount; i++) {
      list.push({ 
        date: format(currentStartDate, 'dd-MM-yyyy'), 
        amount: i === newContractData.installmentsCount - 1 ? parseFloat((residual - (amountPerInst * (newContractData.installmentsCount - 1))).toFixed(2)) : amountPerInst, 
        paid: false 
      });
      currentStartDate = addMonths(currentStartDate, 1);
    }
    return list;
  }, [newContractData.installmentsCount, newContractData.initialPayment, grandTotal, newContractData.startDate]);

  const handleSaveContract = (status: 'active' | 'draft') => {
    if (!currentUserProfile) return;
    let finalSignature: any = null;
    if (status === 'active') {
      if (signatureMethod === 'grafica' && hasSignature) finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL('image/png') };
      else if ((signatureMethod === 'otp' || signatureMethod === 'email_otp') && enteredOtp === randomOtp) finalSignature = { method: signatureMethod, otpDetails: { code: randomOtp, timestamp: new Date().toISOString() } };
    }
    
    // Generazione ID univoco basato su timestamp per evitare collisioni multi-utente
    const uniqueId = editingJobId || `PRT-${format(new Date(), 'yyyyMMdd-HHmmss')}`;

    const finalContract: Contract = { 
      ...newContractData, 
      id: uniqueId, 
      status, 
      value: adjustedTotal, 
      createdBy: newContractData.createdBy || currentUserProfile.id, 
      paymentStatus: status === 'draft' ? 'non_saldato' : ((newContractData.initialPayment || 0) >= grandTotal ? 'saldato' : (wizardInstallments.length > 0 ? 'pagamento_rateale' : 'da_incassare')), 
      installments: wizardInstallments, 
      signature: finalSignature || newContractData.signature || null, 
      globalStatus: newContractData.globalStatus || 'pending', 
      globalChecklist: newContractData.globalChecklist || DEFAULT_GLOBAL_CHECKLIST, 
      globalAssignedToIds: newContractData.globalAssignedToIds || [] 
    } as Contract;
    
    if (editingJobId) updateJob(editingJobId, JSON.parse(JSON.stringify(finalContract)));
    else addJob(JSON.parse(JSON.stringify(finalContract)));
    
    setIsNewJobOpen(false); 
    resetWizard(); 
    toast({ title: status === 'active' ? "Contratto Acquisito" : "Bozza Salvata" });
  };

  const handleArchiveContract = (id: string) => {
    updateJob(id, { status: 'archived' });
    toast({ title: "Pratica Archiviata", description: "Il contratto è stato spostato nell'archivio storico." });
  };

  const handleDeleteContract = (id: string) => {
    deleteJob(id);
    toast({ title: "Contratto Eliminato", variant: "destructive" });
  };

  const handleSaveWizardNewClient = () => {
    if (!wizardNewClientData.name || !wizardNewClientData.vatNumber || !wizardNewClientData.email) {
      toast({ title: "Attenzione", description: "Compila i campi obbligatori.", variant: "destructive" });
      return;
    }
    const clientId = `CLI-${Date.now()}`;
    
    const initialAssignedIds = wizardNewClientData.assignedUserIds || [];
    if (currentUserProfile && (currentUserProfile.role === 'consulente' || currentUserProfile.role === 'capo area')) {
      if (!initialAssignedIds.includes(currentUserProfile.id)) {
        initialAssignedIds.push(currentUserProfile.id);
      }
    }

    const clientData: Client = {
      ...wizardNewClientData,
      id: clientId,
      assignedUserIds: initialAssignedIds,
      orgChart: [],
      documents: [],
      isArchived: false,
      createdAt: new Date().toISOString()
    } as Client;

    addClient(JSON.parse(JSON.stringify(clientData)));
    setNewContractData({ ...newContractData, clientId: clientId });
    setIsAddClientModalOpen(false);
    setWizardNewClientData({ name: "", vatNumber: "", email: "", assignedUserIds: [], orgChart: [], documents: [] });
    toast({ title: "Cliente Registrato e Assegnato" });
  };

  const handleImportQuote = (quote: Quote) => {
    setNewContractData({
      ...newContractData,
      clientId: quote.clientId || "",
      items: quote.items || [],
      adjustmentType: quote.adjustmentType || 'none',
      adjustmentPercentage: quote.adjustmentPercentage || 0,
      officeNotes: quote.notes || ""
    });
    setIsImportQuoteModalOpen(false);
    toast({ title: "Dati importati dal preventivo", description: `Caricate ${quote.items.length} righe servizio.` });
  };

  const handleSendOtp = async (method: 'otp' | 'email_otp') => {
    const client = allClients.find(c => c.id === newContractData.clientId);
    if (!client) return;

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomOtp(code);
    setOtpSent(true);

    const messageText = `Gentile cliente, il codice per la validazione della sottoscrizione del contratto è: ${code}. Comunichi questo codice al consulente per finalizzare la pratica digitale. Cordiali saluti, Chemichal S.p.A.`;

    if (method === 'otp') {
      if (!client.phone) return;
      window.open(`https://wa.me/${client.phone.replace(/\s+/g, '')}?text=${encodeURIComponent(messageText)}`, '_blank');
    } else {
      if (!client.email) return;
      if (mailSettings?.enabled) {
        setIsSendingMail(true);
        try {
          await sendOtpEmail(mailSettings, client.email, code, 'contratto');
          toast({ title: "Email inviata" });
        } catch (error) {
          toast({ title: "Invio fallito", variant: "destructive" });
        } finally {
          setIsSendingMail(false);
        }
      }
    }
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
          setTraineeForm({ ...traineeForm, name: extracted.name || "", birthPlace: extracted.birthPlace || "", birthDate: extracted.birthDate || "", email: extracted.email || "", phone: extracted.phone || "" });
          toast({ title: "Dati Estratti" });
        }
      } catch (err) {
        toast({ title: "Errore Scansione", variant: "destructive" });
      } finally {
        setIsScanningTrainees(false);
      }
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
      const importedTrainees = data.map((row: any) => ({
        id: `T-XLS-${Date.now()}-${Math.random()}`,
        name: String(row.nominativo || row.Nome || ""),
        jobRole: String(row.mansione || ""),
        birthPlace: String(row.luogo || ""),
        birthDate: row.data instanceof Date ? format(row.data, 'yyyy-MM-dd') : String(row.data || ""),
        email: String(row.email || ""),
        phone: String(row.telefono || ""),
        isFree: false
      })).filter(t => t.name);
      if (importedTrainees.length > 0) {
        const nextItems = [...(newContractData.items || [])];
        nextItems[itemIdx].trainees = [...(nextItems[itemIdx].trainees || []), ...importedTrainees];
        nextItems[itemIdx].qty = nextItems[itemIdx].trainees.length;
        setNewContractData({ ...newContractData, items: nextItems });
        toast({ title: "Importazione Completata" });
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleAddOrUpdateTrainee = (itemIdx: number) => {
    if (!traineeForm.name) return;
    const nextItems = [...(newContractData.items || [])];
    let trainees = nextItems[itemIdx].trainees || [];
    if (editingTraineeInfo && editingTraineeInfo.itemIdx === itemIdx) {
      trainees[editingTraineeInfo.traineeIdx] = { ...traineeForm, id: trainees[editingTraineeInfo.traineeIdx].id };
      setEditingTraineeInfo(null);
    } else {
      trainees.push({ ...traineeForm, id: `T-${Date.now()}` });
    }
    nextItems[itemIdx].trainees = trainees;
    nextItems[itemIdx].qty = trainees.length;
    setNewContractData({ ...newContractData, items: nextItems });
    setTraineeForm({ name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false });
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
      const cCount = item.operationalChecklist.filter((c: any) => c.completed).length;
      if (cCount === item.operationalChecklist.length && item.operationalChecklist.length > 0) item.status = 'completed';
      else if (cCount > 0) item.status = 'in_progress';
      else item.status = 'pending';
    }
    const all = [...updatedGlobal, ...updatedItems.flatMap((i: any) => i.operationalChecklist || [])];
    const doneCount = all.filter((c: any) => c.completed).length;
    const newGlobalStatus = doneCount === all.length ? 'completed' : doneCount > 0 ? 'in_progress' : 'pending';
    updateJob(contractId, { items: updatedItems, globalChecklist: updatedGlobal, globalStatus: newGlobalStatus });
  };

  const handleAddPayment = () => {
    const job = allJobs.find(j => j.id === viewingPaymentsId);
    if (!job || !newPaymentAmount) return;
    const newPayment: PaymentEntry = { id: `PAY-${Date.now()}`, date: newPaymentDate, amount: parseFloat(newPaymentAmount), method: newPaymentMethod, note: newPaymentNote };
    const updatedPayments = [...(job.payments || []), newPayment];
    const totalDue = (job.value || 0) * 1.22;
    const totalPaid = (job.initialPayment || 0) + updatedPayments.reduce((acc, p) => acc + p.amount, 0) + (job.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    updateJob(job.id, { payments: updatedPayments, paymentStatus: totalPaid >= totalDue - 0.01 ? 'saldato' : 'parziale' });
    setNewPaymentAmount(""); setNewPaymentNote("");
    toast({ title: "Incasso registrato" });
  };

  const handleToggleInstallment = (idx: number) => {
    const job = allJobs.find(j => j.id === viewingPaymentsId);
    if (!job || !job.installments) return;
    const next = [...job.installments];
    const isPaid = !next[idx].paid;
    next[idx] = { ...next[idx], paid: isPaid, paidDate: isPaid ? format(new Date(), 'dd-MM-yyyy') : undefined };
    const totalDue = (job.value || 0) * 1.22;
    const totalPaid = (job.initialPayment || 0) + (job.payments || []).reduce((acc, p) => acc + p.amount, 0) + next.filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    updateJob(job.id, { installments: next, paymentStatus: totalPaid >= totalDue - 0.01 ? 'saldato' : 'pagamento_rateale' });
  };

  const handleUpdateInstallment = (idx: number, field: keyof Installment, value: any) => {
    const job = allJobs.find(j => j.id === viewingPaymentsId);
    if (!job || !job.installments) return;
    const next = [...job.installments];
    next[idx] = { ...next[idx], [field]: value };
    updateJob(job.id, { installments: next });
  };

  const handleGenerateExtraInstallmentPlan = () => {
    const job = allJobs.find(j => j.id === viewingPaymentsId);
    if (!job) return;

    const count = parseInt(genInstallmentsCount);
    if (isNaN(count) || count <= 0) return;

    const totalDue = (job.value || 0) * 1.22;
    const alreadyPaid = (job.initialPayment || 0) + 
                        (job.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                        (job.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    
    const residual = Math.max(0, totalDue - alreadyPaid);
    if (residual <= 0.01) {
      toast({ title: "Saldo Completo", description: "Non ci sono pendenze da rateizzare.", variant: "destructive" });
      return;
    }

    const amountPerInst = parseFloat((residual / count).toFixed(2));
    const newInstallments: Installment[] = [];
    let currentStartDate = new Date();

    for (let i = 0; i < count; i++) {
      newInstallments.push({ 
        date: format(currentStartDate, 'dd-MM-yyyy'), 
        amount: i === count - 1 ? parseFloat((residual - (amountPerInst * (count - 1))).toFixed(2)) : amountPerInst, 
        paid: false 
      });
      currentStartDate = addMonths(currentStartDate, 1);
    }

    const mergedInstallments = [...(job.installments || []).filter(i => i.paid), ...newInstallments];
    updateJob(job.id, { installments: mergedInstallments, paymentStatus: 'pagamento_rateale' });
    toast({ title: "Piano rateale generato con successo" });
  };

  const handlePrintContract = () => {
    const content = document.getElementById('contract-graphical-view');
    if (!content) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map(style => style.outerHTML)
      .join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Stampa Contratto - ${viewingContractId}</title>
          ${styles}
          <style>
            body { background: white !important; padding: 0 !important; margin: 0 !important; font-family: serif; }
            #contract-graphical-view { 
              box-shadow: none !important; 
              border: none !important; 
              margin: 0 auto !important; 
              width: 210mm !important; 
              padding: 10mm !important; 
              box-sizing: border-box !important; 
              min-height: 297mm !important;
            }
            @page { size: A4; margin: 0; }
            @media print {
              .no-print { display: none !important; }
              body { -webkit-print-color-adjust: exact; }
              tr { page-break-inside: avoid; }
              .card-no-break { page-break-inside: avoid; }
            }
          </style>
        </head>
        <body>
          ${content.outerHTML}
          <script>
            window.onload = () => {
              setTimeout(() => {
                window.print();
                window.close();
              }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const resetWizard = () => {
    setStep(1); setEditingJobId(null); setClientSearch("");
    setNewContractData({ clientId: "", title: "", type: "consulenza", startDate: format(new Date(), 'yyyy-MM-dd'), items: [], clauses: [], value: 0, initialPayment: 0, paymentMethod: "bonifico", installmentsCount: 1, globalAssignedToIds: [], attachments: [], officeNotes: "" });
    setSignatureMethod('grafica'); setHasSignature(false); setOtpSent(false); setEnteredOtp("");
  };

  const selectedViewContract = useMemo(() => allJobs.find(j => j.id === viewingContractId), [allJobs, viewingContractId]);
  const selectedOperationalContract = useMemo(() => allJobs.find(j => j.id === viewingOperationalId), [allJobs, viewingOperationalId]);
  const selectedPaymentContract = useMemo(() => allJobs.find(j => j.id === viewingPaymentsId), [allJobs, viewingPaymentsId]);

  const paymentStats = useMemo(() => {
    if (!selectedPaymentContract) return { total: 0, paid: 0, residual: 0 };
    const total = (selectedPaymentContract.value || 0) * 1.22;
    const initial = selectedPaymentContract.initialPayment || 0;
    const directPayments = (selectedPaymentContract.payments || []).reduce((acc, p) => acc + p.amount, 0);
    const installmentsPaid = (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    const paid = initial + directPayments + installmentsPaid;
    const residual = Math.max(0, total - paid);
    return { total, paid, residual };
  }, [selectedPaymentContract]);

  const handleUploadAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setIsUploadingAttachment(true);
    try {
      const storagePath = `contract_attachments/${Date.now()}_${file.name}`;
      const url = await uploadFileToStorage(storage, file, storagePath);
      
      const newAttachment = { 
        name: file.name, 
        size: (file.size / 1024).toFixed(1) + " KB", 
        url 
      };
      
      setNewContractData({
        ...newContractData,
        attachments: [...(newContractData.attachments || []), newAttachment]
      });
      toast({ title: "Allegato caricato" });
    } catch (err) {
      toast({ title: "Errore upload", variant: "destructive" });
    } finally {
      setIsUploadingAttachment(false);
      if (attachmentInputRef.current) attachmentInputRef.current.value = "";
    }
  };

  const removeAttachment = (idx: number) => {
    const next = [...(newContractData.attachments || [])];
    next.splice(idx, 1);
    setNewContractData({ ...newContractData, attachments: next });
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Gestione Contratti</h1><p className="text-muted-foreground font-medium">Gestione ed archiviazione delle commesse contrattuali.</p></div>
          <div className="flex gap-2">
            <Button variant="outline" className="rounded-xl h-11 px-6 gap-2" onClick={() => { setProtocolFilter(""); setClientFilter(""); setCreatorFilter("all"); setPaymentStatusFilter("all"); setDateFrom(""); setDateTo(""); }}><RefreshCw className="h-4 w-4" /> Visualizza Tutto</Button>
            <Button onClick={() => { resetWizard(); setIsNewJobOpen(true); }} className="gap-2 rounded-xl shadow-lg h-11 px-6"><Plus className="h-4 w-4" /> Nuovo Contratto</Button>
          </div>
        </div>

        {isJobsLoading ? <div className="flex items-center justify-center h-64 bg-white rounded-3xl"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : (
          <div className="space-y-6">
            <Card className="p-6 shadow-sm border-none bg-white">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-6 items-end">
                {/* Prima Riga Filtri */}
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Protocollo</Label><Input placeholder="PRT-..." value={protocolFilter} onChange={e=>setProtocolFilter(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl" /></div>
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Cliente</Label><Input placeholder="Filtra azienda..." value={clientFilter} onChange={e=>setClientFilter(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl" /></div>
                
                {isAdminOrOffice ? (
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Consulente Emittente</Label>
                    <Select value={creatorFilter} onValueChange={setCreatorFilter}>
                      <SelectTrigger className="h-10 bg-slate-50 border-none shadow-inner rounded-xl"><SelectValue placeholder="Tutti" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tutti i consulenti</SelectItem>
                        {allUsers.filter(u => u.role !== 'ufficio').map(u => (
                          <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : <div />}

                {/* Seconda Riga Filtri */}
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Stato Incassi</Label><Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}><SelectTrigger className="h-10 bg-slate-50 border-none shadow-inner rounded-xl"><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem><SelectItem value="saldato">Saldato</SelectItem><SelectItem value="da_incassare">Da Incassare</SelectItem><SelectItem value="insoluto">Insoluto</SelectItem></SelectContent></Select></div>
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Data Stipula Dal</Label><Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl" /></div>
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Al</Label><Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl" /></div>

                {/* Terza Riga (Azioni) */}
                <div className="md:col-span-3 flex justify-end">
                  <Button variant="ghost" size="sm" className="text-[10px] font-black uppercase gap-2 h-9" onClick={() => { 
                    setProtocolFilter(""); 
                    setClientFilter(""); 
                    setCreatorFilter("all"); 
                    setPaymentStatusFilter("all"); 
                    setDateFrom("");
                    setDateTo("");
                  }}>
                    <X className="h-3 w-3" /> Reset Filtri
                  </Button>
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
                        <TableHead className="pl-6 uppercase text-[10px]">ID Contratto</TableHead>
                        <TableHead className="uppercase text-[10px]">Cliente</TableHead>
                        <TableHead className="uppercase text-[10px]">Consulente</TableHead>
                        <TableHead className="uppercase text-[10px]">Incassi</TableHead>
                        <TableHead className="uppercase text-[10px] w-[150px]">Avanzamento Globale</TableHead>
                        <TableHead className="text-right pr-6 uppercase text-[10px]">Azioni</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedJobs.map((job) => {
                        const creator = allUsers.find(u => u.id === job.createdBy);
                        const isTakenInCharge = (job.globalAssignedToIds || []).length > 0;
                        const totalChecks = (job.globalChecklist?.length || 0) + (job.items?.flatMap(i => i.operationalChecklist || []).length || 0);
                        const doneChecks = (job.globalChecklist?.filter(c => c.completed).length || 0) + (job.items?.flatMap(i => i.operationalChecklist || []).filter(c => c.completed).length || 0);
                        const progress = totalChecks > 0 ? Math.round((doneChecks / totalChecks) * 100) : 0;
                        const isArchivable = job.status === 'active' && progress === 100 && job.paymentStatus === 'saldato';

                        return (
                          <TableRow key={job.id} className="hover:bg-slate-50/50 h-16 group">
                            <TableCell className="pl-6">
                              <div className="flex flex-col">
                                <span className="font-black text-primary uppercase text-sm">{job.id}</span>
                                {isTakenInCharge && <Badge variant="outline" className="w-fit bg-blue-50 text-blue-700 text-[8px] font-black uppercase px-1.5 h-4 mt-1"><UserCheck className="h-2 w-2 mr-1" /> Presa in carico</Badge>}
                              </div>
                            </TableCell>
                            <TableCell className="font-bold text-xs uppercase">{allClients.find(c=>c.id===job.clientId)?.name}</TableCell>
                            <TableCell><div className="flex flex-col"><span className="text-[10px] font-black uppercase text-slate-600">{creator?.name}</span><span className="text-[9px] font-bold text-slate-400 uppercase">{creator?.role}</span></div></TableCell>
                            <TableCell><div className="flex flex-col"><span className="font-black text-xs text-slate-800">€{((job.value || 0) * 1.22).toLocaleString('it-IT')}</span><Badge variant="outline" className={cn("w-fit text-[8px] uppercase font-black h-4 mt-1", job.paymentStatus === 'saldato' ? "bg-green-50 text-green-700" : "bg-slate-50")}>{job.paymentStatus?.replace('_', ' ')}</Badge></div></TableCell>
                            <TableCell><div className="space-y-2"><div className="flex justify-between items-center"><span className="text-[9px] font-black uppercase text-slate-400">Status</span><span className="text-[9px] font-black text-primary">{progress}%</span></div><Progress value={progress} className="h-1.5 shadow-inner" /></div></TableCell>
                            <TableCell className="text-right pr-6">
                              <div className="flex justify-end gap-1">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(job.id)} title="Visualizza"><Eye className="h-4 w-4" /></Button>
                                {isAdminOrOffice && (
                                  <>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => setViewingOperationalId(job.id)} title="Lavorazione"><ListTodo className="h-4 w-4" /></Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => viewingPaymentsId && setViewingPaymentsId(job.id)} title="Incassi"><Banknote className="h-4 w-4" /></Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600" onClick={() => { setEditingJobId(job.id); setNewContractData({...job}); setIsNewJobOpen(true); }} title="Modifica"><Pencil className="h-4 w-4" /></Button>
                                    
                                    {isArchivable && isSuperadmin && (
                                      <Button variant="ghost" size="icon" className="h-8 w-8 text-amber-600" onClick={() => handleArchiveContract(job.id)} title="Archivia Pratica"><Archive className="h-4 w-4" /></Button>
                                    )}

                                    {isSuperadmin && (
                                      <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" title="Elimina Contratto"><Trash2 className="h-4 w-4" /></Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                          <AlertDialogHeader>
                                            <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                            <AlertDialogTitle className="text-2xl font-black">Elimina Pratica</AlertDialogTitle>
                                            <AlertDialogDescription>
                                              Stai per eliminare definitivamente il contratto <strong>{job.id}</strong>. Questa azione non può essere annullata. Confermi?
                                            </AlertDialogDescription>
                                          </AlertDialogHeader>
                                          <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
                                            <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDeleteContract(job.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina Definitivamente</AlertDialogAction>
                                          </AlertDialogFooter>
                                        </AlertDialogContent>
                                      </AlertDialog>
                                    )}
                                  </>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      {filteredJobs.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={6} className="h-48 text-center text-muted-foreground italic">
                            Nessun contratto trovato per i criteri selezionati.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>

                  {/* Paginazione */}
                  <div className="p-6 border-t bg-slate-50/30 flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="text-xs font-bold text-slate-500">
                        Mostrati {paginatedJobs.length} di {filteredJobs.length} contratti
                      </div>
                      <div className="flex items-center gap-2">
                        <Label className="text-[10px] uppercase font-black text-slate-400">Pagine:</Label>
                        <Select value={pageSize.toString()} onValueChange={(v) => { setPageSize(parseInt(v)); setCurrentPage(1); }}>
                          <SelectTrigger className="h-8 w-20 bg-white border-none shadow-sm font-bold text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="20">20</SelectItem>
                            <SelectItem value="50">50</SelectItem>
                            <SelectItem value="100">100</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}><ChevronsLeft className="h-4 w-4" /></Button>
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4" /></Button>
                      <div className="flex items-center gap-1 mx-2">
                        <span className="text-xs font-black text-primary">{currentPage}</span>
                        <span className="text-xs font-bold text-slate-400">/</span>
                        <span className="text-xs font-bold text-slate-400">{totalPages || 1}</span>
                      </div>
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages || totalPages === 0}><ChevronRight className="h-4 w-4" /></Button>
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || totalPages === 0}><ChevronsRight className="h-4 w-4" /></Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Tabs>
          </div>
        )}

        {/* MODALE SINTESI E ANTEPRIMA (OCCHIO) */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><FileText className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">{selectedViewContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Dettaglio Pratica Contrattuale</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintContract}>
                    <Printer className="h-4 w-4" /> Stampa Contratto
                  </Button>
                  <Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px] flex items-center", selectedViewContract?.status === 'active' ? "bg-green-600" : selectedViewContract?.status === 'draft' ? "bg-amber-500" : "bg-slate-400")}>{selectedViewContract?.status}</Badge>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <Tabs defaultValue="info" className="flex-1 flex flex-col min-h-0">
                <div className="px-8 border-b bg-white">
                  <TabsList className="bg-transparent border-none p-0 h-14">
                    <TabsTrigger value="info" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Informazioni Operative</TabsTrigger>
                    <TabsTrigger value="preview" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Anteprima Documento</TabsTrigger>
                  </TabsList>
                </div>
                
                <TabsContent value="info" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                  <ScrollArea className="flex-1">
                    <div className="p-10 max-w-4xl mx-auto space-y-10 pb-20">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><Building2 className="h-3 w-3" /> Anagrafica Cliente</h4>
                          {(() => {
                            const client = allClients.find(c => c.id === selectedViewContract?.clientId);
                            return (
                              <div>
                                <p className="font-black text-lg text-slate-800 uppercase">{client?.name}</p>
                                <p className="text-[10px] font-bold text-slate-500 uppercase">{client?.address}, {client?.city} ({client?.province})</p>
                              </div>
                            );
                          })()}
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline Pratica</h4>
                          <div className="grid grid-cols-1 gap-4">
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Data di Stipula</p><p className="font-bold text-xs">{selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p></div>
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Creato Da</p><p className="font-bold text-xs uppercase text-primary">{allUsers.find(u=>u.id===selectedViewContract?.createdBy)?.name}</p></div>
                          </div>
                        </Card>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><MessageSquare className="h-3 w-3" /> Note Comunicazioni Ufficio</h4>
                          <div className="p-4 bg-slate-50 rounded-2xl border border-dashed text-xs font-medium text-slate-600 italic whitespace-pre-wrap">
                            {selectedViewContract?.officeNotes || "Nessuna nota aggiuntiva acquisita."}
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><Paperclip className="h-3 w-3" /> Documenti Allegati</h4>
                          <div className="space-y-2">
                            {selectedViewContract?.attachments && selectedViewContract.attachments.length > 0 ? (
                              selectedViewContract.attachments.map((file, i) => (
                                <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer group" onClick={() => file.url && window.open(file.url, '_blank')}>
                                  <div className="flex items-center gap-3">
                                    <div className="p-2 bg-white rounded-lg border text-primary">
                                      <FileText className="h-4 w-4" />
                                    </div>
                                    <div className="flex flex-col">
                                      <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span>
                                      <span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span>
                                    </div>
                                  </div>
                                  <Download className="h-4 w-4 text-slate-400 group-hover:text-primary" />
                                </div>
                              ))
                            ) : (
                              <p className="text-[10px] italic text-muted-foreground text-center py-4">Nessun allegato presente.</p>
                            )}
                          </div>
                        </Card>
                      </div>

                      <div className="space-y-6">
                        <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2"><Layers className="h-4 w-4 text-primary" /> Prestazioni e Partecipanti</h4>
                        {selectedViewContract?.items?.map((item, idx) => (
                          <Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden">
                            <div className="p-6 bg-slate-50/50 flex items-center justify-between border-b">
                              <div><p className="font-black text-sm text-slate-800 uppercase">{item.name}</p><p className="text-[9px] font-bold text-muted-foreground uppercase">Quantità: {item.qty} • Prezzo: €{item.price.toLocaleString('it-IT')}</p></div>
                              <Badge variant="outline" className="font-black text-[9px] uppercase">{item.status}</Badge>
                            </div>
                            {item.trainees && item.trainees.length > 0 && (
                              <div className="p-6 space-y-4">
                                <p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Elenco Partecipanti ({item.trainees.length})</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {item.trainees.map((t, tIdx) => (
                                    <div key={t.id || tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-1 border border-slate-100">
                                      <div className="flex items-center justify-between"><span className="font-black text-xs text-slate-700 uppercase truncate">{t.name}</span>{t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}</div>
                                      <p className="text-[9px] font-bold text-muted-foreground uppercase">{t.jobRole} • {t.birthPlace} ({t.birthDate})</p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </Card>
                        ))}
                      </div>
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="preview" className="flex-1 overflow-hidden m-0 p-0 bg-slate-200/50 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                  <ScrollArea className="flex-1 w-full">
                    <div className="p-10 flex flex-col items-center pb-20">
                      <div id="contract-graphical-view" className="w-full max-w-[210mm] bg-white shadow-2xl p-[10mm] min-h-[297mm] text-slate-800 flex flex-col font-serif relative box-border">
                        <div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10">
                          <div className="space-y-2">
                            {logo && <img src={logo.imageUrl} alt="Logo" width="160" className="mb-4 object-contain" />}
                            <h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2>
                            <div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">
                              Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                              P.IVA 01787260767 - Numero Verde 800980404<br />
                              Email: info@chemichal.net - Web: www.chemichal.net
                            </div>
                          </div>
                          <div className="text-right space-y-1">
                            <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900">Contratto Servizi</h1>
                            <p className="text-sm font-black text-primary">Protocollo: {selectedViewContract?.id}</p>
                            <p className="text-[10px] font-bold text-slate-400">Data Sottoscrizione: {selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-12 mb-12">
                          <div className="space-y-3">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3>
                            {(() => {
                              const client = allClients.find(c => c.id === selectedViewContract?.clientId);
                              return (
                                <div className="space-y-1">
                                  <p className="text-lg font-black text-slate-800 uppercase">{client?.name}</p>
                                  <p className="text-[10px] font-medium text-slate-600">Sede Operativa: {client?.address}, {client?.city} ({client?.province})</p>
                                  <p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {client?.vatNumber}</p>
                                  <p className="text-[10px] font-medium text-slate-600">Email: {client?.email}</p>
                                </div>
                              );
                            })()}
                          </div>
                          <div className="space-y-3 text-right">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Incaricato</h3>
                            {(() => {
                              const creator = allUsers.find(u => u.id === selectedViewContract?.createdBy);
                              return (
                                <>
                                  <p className="text-sm font-black text-slate-800 uppercase">{creator?.name}</p>
                                  <p className="text-[9px] font-medium text-slate-400 lowercase">{creator?.email}</p>
                                  {creator?.phone && <p className="text-[9px] font-medium text-slate-400">{creator?.phone}</p>}
                                  <p className="text-[10px] font-medium text-slate-500 mt-1">Chemichal S.p.A.</p>
                                </>
                              );
                            })()}
                          </div>
                        </div>

                        <div className="space-y-6 mb-12">
                          <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Oggetto della Commissione</h3>
                          <div className="border rounded-xl overflow-hidden shadow-sm">
                            <Table>
                              <TableHeader className="bg-slate-50">
                                <TableRow>
                                  <TableHead className="font-black text-[9px] uppercase">Descrizione Servizio / Area</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-center">Quantità</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-right">Prezzo Un.</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-right">Totale Riga</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {selectedViewContract?.items?.map((item, idx) => {
                                  const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                                  const billableQty = item.trainees && item.trainees.length > 0 
                                    ? item.trainees.filter(t => !t.isFree).length 
                                    : item.qty;
                                  return (
                                    <TableRow key={idx} className="border-b border-slate-100">
                                      <TableCell className="py-4">
                                        <p className="font-black text-[11px] uppercase text-slate-800">{item.name}</p>
                                        <p className="text-[8px] text-primary font-bold uppercase">{serviceInfo?.category} • {serviceInfo?.subcategory}</p>
                                      </TableCell>
                                      <TableCell className="text-center font-bold text-xs">{item.qty}</TableCell>
                                      <TableCell className="text-right font-medium text-xs">€{item.price.toLocaleString('it-IT')}</TableCell>
                                      <TableCell className="text-right font-black text-primary text-xs">€{(item.price * billableQty).toLocaleString('it-IT')}</TableCell>
                                    </TableRow>
                                  );
                                })}
                              </TableBody>
                            </Table>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-8 mb-16">
                          <div className="space-y-4">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Modalità di Pagamento</h3>
                            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                              <p className="text-[10px] font-black uppercase text-slate-700">{selectedViewContract?.paymentMethod?.replace('_', ' ')}</p>
                              {selectedViewContract?.paymentMethod === 'bonifico' && (
                                <div className="mt-2 space-y-1">
                                  <p className="text-[9px] text-slate-500 font-bold uppercase">Coordinate Bancarie Chemichal S.p.A.</p>
                                  <p className="text-xs font-mono font-bold text-primary">{IBAN_CHEMICHAL}</p>
                                </div>
                              )}
                              
                              {selectedViewContract?.initialPayment && selectedViewContract.initialPayment > 0 && (
                                <div className="mt-4 pt-4 border-t border-dashed border-slate-300 flex justify-between items-center">
                                  <span className="text-[9px] font-black uppercase text-slate-500">Acconto versato alla stipula</span>
                                  <span className="text-xs font-black text-primary">€{selectedViewContract.initialPayment.toLocaleString('it-IT')}</span>
                                </div>
                              )}

                              {selectedViewContract?.installments && selectedViewContract.installments.length > 0 && (
                                <div className="mt-4 pt-4 border-t border-dashed border-slate-300 space-y-2">
                                  <p className="text-[9px] font-black uppercase text-slate-500">Piano di Ammortamento Rateale</p>
                                  {selectedViewContract.installments.map((inst, i) => (
                                    <div key={i} className="flex justify-between text-[10px] font-medium text-slate-600">
                                      <span>Rata {i+1} ({inst.date})</span>
                                      <span className="font-bold">€{inst.amount.toLocaleString('it-IT')}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="space-y-2 bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-inner h-fit self-end">
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase">
                              <span>Totale Servizi (Imponibile)</span>
                              <span>€{selectedViewContract?.value?.toLocaleString('it-IT')}</span>
                            </div>
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase">
                              <span>IVA (22%)</span>
                              <span>€{(selectedViewContract?.value! * 0.22).toLocaleString('it-IT')}</span>
                            </div>
                            <div className="h-px bg-slate-200 my-2"></div>
                            <div className="flex justify-between text-lg font-black text-primary">
                              <span>TOTALE CONTRATTO</span>
                              <span>€{(selectedViewContract?.value! + (selectedViewContract?.value! * 0.22)).toLocaleString('it-IT')}</span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
                          <div className="flex-1">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Il Committente (Sottoscrizione Digitale)</p>
                            {selectedViewContract?.signature?.data && <img src={selectedViewContract.signature.data} alt="Firma" className="h-16 object-contain" />}
                            {selectedViewContract?.signature?.method === 'otp' && (
                              <div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center gap-2">
                                <CheckCircle className="h-3 w-3" /> Validato tramite OTP WhatsApp il {selectedViewContract.signature.otpDetails?.timestamp && format(parseISO(selectedViewContract.signature.otpDetails.timestamp), 'dd-MM-yyyy HH:mm')}
                              </div>
                            )}
                            {selectedViewContract?.signature?.method === 'email_otp' && (
                              <div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center gap-2">
                                <CheckCircle className="h-3 w-3" /> Validato tramite OTP Email il {selectedViewContract.signature.otpDetails?.timestamp && format(parseISO(selectedViewContract.signature.otpDetails.timestamp), 'dd-MM-yyyy HH:mm')}
                              </div>
                            )}
                          </div>
                          <div className="flex-1 text-right">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Per Accettazione Chemichal S.p.A.</p>
                            <p className="text-sm font-black text-slate-800 uppercase">{allUsers.find(u => u.id === selectedViewContract?.createdBy)?.name}</p>
                          </div>
                        </div>

                        {selectedViewContract?.items?.some(i => i.trainees && i.trainees.length > 0) && (
                          <div className="mt-20 pt-20 border-t-2 border-slate-100 page-break-before">
                            <div className="flex justify-between items-center mb-8">
                              <h2 className="text-xl font-black uppercase text-slate-900 tracking-tight">Allegato A: Elenco Partecipanti</h2>
                              <Badge variant="outline" className="font-bold">Contratto: {selectedViewContract.id}</Badge>
                            </div>
                            <p className="text-[10px] text-slate-500 mb-6 font-medium italic">Il presente allegato costituisce parte integrante della commissione di servizio sopra identificata.</p>
                            
                            {selectedViewContract.items.filter(i => i.trainees && i.trainees.length > 0).map((item, sIdx) => (
                              <div key={sIdx} className="mb-10 space-y-4">
                                <div className="p-3 bg-slate-50 border-l-4 border-primary">
                                  <p className="text-[9px] font-black uppercase text-primary">Servizio Formativo</p>
                                  <p className="text-sm font-black text-slate-800 uppercase">{item.name}</p>
                                </div>
                                <Table className="border rounded-xl">
                                  <TableHeader className="bg-slate-100">
                                    <TableRow>
                                      <TableHead className="font-black text-[8px] uppercase">Nominativo</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Luogo e Data Nascita</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Mansione</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Contatti</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {item.trainees?.map((t, tIdx) => (
                                      <TableRow key={t.id || tIdx} className="border-b border-slate-100">
                                        <TableCell className="font-black text-[10px] uppercase py-3">{t.name} {t.isFree && <span className="ml-2 text-[7px] text-green-600">(OMAGGIO)</span>}</TableCell>
                                        <TableCell className="text-[9px] font-medium text-slate-600 uppercase">{t.birthPlace}, {t.birthDate}</TableCell>
                                        <TableCell className="text-[9px] font-bold text-slate-700 uppercase">{t.jobRole}</TableCell>
                                        <TableCell>
                                          <div className="flex flex-col text-[8px] text-slate-500 gap-0.5">
                                            <span className="flex items-center gap-1"><Mail className="h-2.5 w-2.5" /> {t.email}</span>
                                            <span className="flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {t.phone}</span>
                                          </div>
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <ScrollBar orientation="vertical" />
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end">
              <Button variant="outline" className="font-black rounded-2xl px-10 h-12" onClick={() => setViewingContractId(null)}>Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODALE LAVORAZIONE UFFICIO */}
        <Dialog open={!!viewingOperationalId} onOpenChange={(open) => !open && setViewingOperationalId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 rounded-[2.5rem] border-none shadow-2xl overflow-hidden">
            <DialogHeader className="p-8 border-b bg-blue-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><ListTodo className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black uppercase">Lavorazione {selectedOperationalContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-blue-700 mt-1">Gestione Operativa ed Amministrativa</DialogDescription>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-[9px] font-black uppercase text-blue-400">Avanzamento</p>
                    <p className="text-xl font-black text-blue-700">
                      {(() => {
                        const job = selectedOperationalContract;
                        if (!job) return 0;
                        const total = (job.globalChecklist?.length || 0) + (job.items?.flatMap(i => i.operationalChecklist || []).length || 0);
                        const done = (job.globalChecklist?.filter(c => c.completed).length || 0) + (job.items?.flatMap(i => i.operationalChecklist || []).filter(c => c.completed).length || 0);
                        return total > 0 ? Math.round((done / total) * 100) : 0;
                      })()}%
                    </p>
                  </div>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-white">
              <div className="p-10 space-y-12">
                {/* Team Assignment Card */}
                <Card className="border-none shadow-sm bg-slate-50/50 rounded-[2rem] overflow-hidden">
                  <div className="p-5 border-b flex items-center gap-3">
                    <Users className="h-5 w-5 text-blue-600" />
                    <h4 className="text-sm font-black uppercase">Personale Incaricato</h4>
                  </div>
                  <div className="p-6 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {allUsers.filter(u => u.role === 'ufficio' || u.role === 'superadmin').map(u => (
                      <div 
                        key={u.id} 
                        className={cn(
                          "flex items-center gap-3 p-3 rounded-2xl border transition-all cursor-pointer",
                          (selectedOperationalContract?.globalAssignedToIds || []).includes(u.id) ? "border-blue-600 bg-blue-50" : "bg-white border-slate-100"
                        )}
                        onClick={() => toggleAssignment(selectedOperationalContract!.id, u.id)}
                      >
                        <Checkbox checked={(selectedOperationalContract?.globalAssignedToIds || []).includes(u.id)} />
                        <div className="flex flex-col min-w-0">
                          <span className="text-[11px] font-black uppercase truncate">{u.name}</span>
                          <span className="text-[8px] font-bold text-muted-foreground uppercase">{u.role}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                {/* Global Checklist */}
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b pb-3">
                    <h4 className="text-[11px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Checklist Amministrativa Globale</h4>
                    <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-primary" onClick={() => { setTargetTemplateItemIdx('global'); setViewingOperationalId(selectedOperationalContract!.id); setIsTemplateModalOpen(true); }}><FolderPlus className="h-3 w-3 mr-1" /> Importa Template</Button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedOperationalContract?.globalChecklist?.map((item) => (
                      <div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all", item.completed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100 shadow-sm")}>
                        <Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(selectedOperationalContract!.id, 'global', item.id)} />
                        <div className="flex-1">
                          <p className={cn("text-xs font-bold uppercase", item.completed && "line-through text-slate-400")}>{item.label}</p>
                          {item.completed && item.completedAt && <p className="text-[8px] font-black text-green-600 uppercase mt-0.5">{item.completedBy} • {item.completedAt}</p>}
                        </div>
                      </div>
                    ))}
                    {(!selectedOperationalContract?.globalChecklist || selectedOperationalContract.globalChecklist.length === 0) && (
                      <div className="col-span-full py-6 text-center border border-dashed rounded-2xl text-[10px] font-bold text-slate-400 uppercase italic">
                        Nessuna voce inserita nella checklist globale.
                      </div>
                    )}
                  </div>
                </div>

                {/* Technical Item Checklists */}
                <div className="space-y-8">
                  <h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-2 border-b pb-3"><Layers className="h-4 w-4" /> Checklist Tecniche per Servizio</h4>
                  {selectedOperationalContract?.items?.map((item, idx) => (
                    <Card key={idx} className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden">
                      <div className="p-5 bg-slate-50 border-b flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="p-2 bg-white rounded-xl border text-primary"><Briefcase className="h-5 w-5" /></div>
                          <span className="text-sm font-black uppercase text-slate-800">{item.name}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <Button variant="ghost" size="sm" className="h-8 text-[9px] font-black uppercase text-primary" onClick={() => { setTargetTemplateItemIdx(idx); setViewingOperationalId(selectedOperationalContract!.id); setIsTemplateModalOpen(true); }}><FolderPlus className="h-3 w-3 mr-1" /> Template</Button>
                          <Select value={item.status} onValueChange={(v) => {
                            if (v === 'suspended') { setTargetSuspensionItemIdx(idx); setIsSuspensionModalOpen(true); }
                            else { const next = [...selectedOperationalContract!.items!]; next[idx].status = v as any; updateJob(selectedOperationalContract!.id, { items: next }); }
                          }}>
                            <SelectTrigger className="h-9 w-40 text-[10px] font-black uppercase rounded-xl"><SelectValue /></SelectTrigger>
                            <SelectContent><SelectItem value="pending">In attesa</SelectItem><SelectItem value="in_progress">In corso</SelectItem><SelectItem value="completed" className="text-green-600 font-bold">Eseguito</SelectItem><SelectItem value="suspended" className="text-red-600 font-bold">Sospeso</SelectItem></SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {item.operationalChecklist?.map((chk) => (
                          <div key={chk.id} className={cn("flex items-center gap-3 p-4 rounded-2xl border transition-all", chk.completed ? "bg-green-50/20 border-green-100" : "bg-white border-slate-100 shadow-sm")}>
                            <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklistItem(selectedOperationalContract!.id, idx, chk.id)} />
                            <div className="flex-1">
                              <p className={cn("text-[10px] font-black uppercase", chk.completed && "line-through text-slate-400")}>{chk.label}</p>
                              {chk.completed && chk.completedAt && <p className="text-[7px] font-bold text-green-600 uppercase">OK {chk.completedAt}</p>}
                            </div>
                          </div>
                        ))}
                        {(!item.operationalChecklist || item.operationalChecklist.length === 0) && (
                          <div className="col-span-full py-6 text-center border border-dashed rounded-2xl text-[10px] font-bold text-slate-400 uppercase">Nessuna checklist assegnata a questo servizio</div>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" onClick={() => setViewingOperationalId(null)} className="font-bold rounded-xl px-10 h-12">Chiudi Lavorazione</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODALE GESTIONE FINANZIARIA (INCASSI) */}
        <Dialog open={!!viewingPaymentsId} onOpenChange={(open) => !open && setViewingPaymentsId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 rounded-[2.5rem] border-none shadow-2xl overflow-hidden">
            <DialogHeader className="p-8 border-b bg-green-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg"><Banknote className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black uppercase">Gestione Incassi {selectedPaymentContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-green-700 mt-1">Controllo Pagamenti e Rateizzazioni</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="text-right bg-white px-4 py-2 rounded-2xl shadow-sm border border-slate-100">
                    <p className="text-[9px] font-black uppercase text-slate-400">Totale Contratto</p>
                    <p className="text-lg font-black text-slate-800">€{paymentStats.total.toLocaleString('it-IT')}</p>
                  </div>
                  <div className="text-right bg-white px-4 py-2 rounded-2xl shadow-sm border border-green-100">
                    <p className="text-[9px] font-black uppercase text-green-500">Totale Pagato</p>
                    <p className="text-lg font-black text-green-600">€{paymentStats.paid.toLocaleString('it-IT')}</p>
                  </div>
                  <div className="text-right bg-white px-4 py-2 rounded-2xl shadow-sm border border-red-100">
                    <p className="text-[9px] font-black uppercase text-red-500">Totale Residuo</p>
                    <p className="text-lg font-black text-red-600">€{paymentStats.residual.toLocaleString('it-IT')}</p>
                  </div>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-white">
              <div className="p-10 space-y-12">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-6">
                    <h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest border-b pb-2">Registra Nuovo Incasso</h4>
                    <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100 space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black ml-1">Importo (€)</Label><Input type="number" step="0.01" value={newPaymentAmount} onChange={e=>setNewPaymentAmount(e.target.value)} className="h-11 rounded-xl bg-white border-none shadow-sm font-black text-primary" /></div>
                        <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black ml-1">Data Valuta</Label><Input type="date" value={newPaymentDate} onChange={e=>setNewPaymentDate(e.target.value)} className="h-11 rounded-xl bg-white border-none shadow-sm font-bold" /></div>
                      </div>
                      <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black ml-1">Metodo</Label><Select value={newPaymentMethod} onValueChange={setNewPaymentMethod}><SelectTrigger className="h-11 rounded-xl bg-white border-none shadow-sm font-bold"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="bonifico">Bonifico</SelectItem><SelectItem value="assegno">Assegno</SelectItem><SelectItem value="contanti">Contanti</SelectItem><SelectItem value="carta">Carta</SelectItem></SelectContent></Select></div>
                      <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black ml-1">Note Incasso</Label><Input value={newPaymentNote} onChange={e=>setNewPaymentNote(e.target.value)} placeholder="es. Saldo fattura..." className="h-11 rounded-xl bg-white border-none shadow-sm" /></div>
                      <Button className="w-full h-12 rounded-xl font-black bg-green-600 hover:bg-green-700 text-white gap-2 mt-2 shadow-lg shadow-green-100" onClick={handleAddPayment}><Check className="h-4 w-4" /> Conferma Incasso</Button>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest border-b pb-2">Storico Movimenti</h4>
                    <ScrollArea className="h-[300px] rounded-2xl border bg-slate-50/30 p-4">
                      <div className="space-y-3">
                        <div className="p-4 bg-white rounded-xl border border-blue-100 flex justify-between items-center">
                          <div><p className="text-[9px] font-black uppercase text-blue-500">Acconto Iniziale</p><p className="text-xs font-bold text-slate-400">{selectedPaymentContract?.startDate}</p></div>
                          <p className="font-black text-sm text-blue-600">€{selectedPaymentContract?.initialPayment?.toLocaleString('it-IT')}</p>
                        </div>
                        {selectedPaymentContract?.payments?.map((p, i) => (
                          <div key={i} className="p-4 bg-white rounded-xl border flex justify-between items-center group">
                            <div><p className="text-xs font-black uppercase text-slate-700">Incasso {p.method}</p><p className="text-[9px] font-bold text-slate-400 uppercase">{p.date} {p.note ? `• ${p.note}` : ''}</p></div>
                            <p className="font-black text-sm text-green-600">€{p.amount.toLocaleString('it-IT')}</p>
                          </div>
                        ))}
                        {(!selectedPaymentContract?.payments || selectedPaymentContract.payments.length === 0) && !selectedPaymentContract?.initialPayment && (
                          <p className="text-center py-10 text-xs italic text-slate-400">Nessun movimento registrato.</p>
                        )}
                      </div>
                    </ScrollArea>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b pb-2">
                    <h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-2">
                      <CalendarDays className="h-4 w-4" /> Piano di Ammortamento Rateale
                    </h4>
                    <div className="flex items-center gap-2">
                      <p className="text-[10px] font-black uppercase text-slate-400 mr-2">Rateizza residuo (€{paymentStats.residual.toLocaleString('it-IT')}):</p>
                      <Select value={genInstallmentsCount} onValueChange={setGenInstallmentsCount}>
                        <SelectTrigger className="h-8 w-24 text-[10px] font-black uppercase rounded-lg">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {[2,3,4,6,8,10,12].map(n => <SelectItem key={n} value={n.toString()}>{n} Rate</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Button variant="outline" size="sm" className="h-8 rounded-lg text-[9px] font-black uppercase" onClick={handleGenerateExtraInstallmentPlan}>
                        {selectedPaymentContract?.installments?.length ? 'Rigenera Piano' : 'Genera Piano'}
                      </Button>
                    </div>
                  </div>

                  {selectedPaymentContract?.installments && selectedPaymentContract.installments.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {selectedPaymentContract.installments.map((inst, idx) => (
                        <Card key={idx} className={cn("p-5 rounded-2xl border transition-all relative group", inst.paid ? "bg-green-50/50 border-green-200" : "bg-white border-slate-100 shadow-sm")}>
                          <div className="flex items-center justify-between mb-4">
                            <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Rata {idx + 1}</span>
                            <div className="flex items-center gap-2">
                              {inst.paid && inst.paidDate && <span className="text-[8px] font-black text-green-600 uppercase">OK {inst.paidDate}</span>}
                              <Checkbox checked={inst.paid} onCheckedChange={() => handleToggleInstallment(idx)} />
                            </div>
                          </div>
                          <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-1">
                                <Label className="text-[8px] font-black uppercase text-slate-400">Scadenza</Label>
                                <Input 
                                  type="text" 
                                  value={inst.date} 
                                  onChange={(e) => handleUpdateInstallment(idx, 'date', e.target.value)}
                                  className="h-8 text-[10px] font-bold rounded-lg border-none bg-slate-50 shadow-inner"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-[8px] font-black uppercase text-slate-400">Somma (€)</Label>
                                <Input 
                                  type="number" 
                                  value={inst.amount} 
                                  onChange={(e) => handleUpdateInstallment(idx, 'amount', parseFloat(e.target.value) || 0)}
                                  className="h-8 text-[10px] font-black rounded-lg border-none bg-slate-50 shadow-inner text-primary"
                                />
                              </div>
                            </div>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="absolute -top-2 -right-2 h-6 w-6 text-destructive bg-white shadow-sm border rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => {
                              const next = (selectedPaymentContract.installments || []).filter((_, i) => i !== idx);
                              updateJob(selectedPaymentContract.id, { installments: next });
                            }}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </Card>
                      ))}
                      <Card 
                        className="p-5 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 bg-slate-50/50 hover:bg-white cursor-pointer transition-all border-slate-200"
                        onClick={() => {
                          const next = [...(selectedPaymentContract.installments || []), { date: format(new Date(), 'dd-MM-yyyy'), amount: 0, paid: false }];
                          updateJob(selectedPaymentContract.id, { installments: next });
                        }}
                      >
                        <Plus className="h-5 w-5 text-slate-400" />
                        <span className="text-[9px] font-black uppercase text-slate-400">Aggiungi Rata</span>
                      </Card>
                    </div>
                  ) : (
                    <div className="py-12 text-center bg-slate-50 rounded-[2rem] border-2 border-dashed border-slate-200">
                      <Banknote className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                      <p className="text-sm font-black uppercase text-slate-400 tracking-widest">Nessun piano rateale configurato</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Usa il selettore in alto per generarlo automaticamente</p>
                    </div>
                  )}
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end"><Button variant="outline" onClick={() => setViewingPaymentsId(null)} className="font-bold rounded-xl px-10 h-12">Chiudi Finanziaria</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODALE WIZARD (NUOVO CONTRATTO) */}
        <Dialog open={isNewJobOpen} onOpenChange={(open) => { setIsNewJobOpen(open); if(!open) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><PlusCircle className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black">{editingJobId ? 'Modifica Contratto' : 'Emissione Nuova Pratica'}</DialogTitle>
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
                    <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-white p-6 rounded-3xl shadow-sm border">
                      <div className="space-y-1">
                        <h3 className="font-black uppercase text-sm">Opzioni Rapide</h3>
                        <p className="text-[10px] font-medium text-muted-foreground uppercase">Registra un nuovo cliente o importa dati da un preventivo</p>
                      </div>
                      <div className="flex gap-3">
                        <Button variant="outline" className="rounded-xl font-bold gap-2" onClick={() => setIsAddClientModalOpen(true)}><UserPlus className="h-4 w-4" /> Nuovo Cliente</Button>
                        <Button variant="outline" className="rounded-xl font-bold gap-2" onClick={() => setIsImportQuoteModalOpen(true)}><FileBadge className="h-4 w-4" /> Importa da preventivo</Button>
                      </div>
                    </div>
                    <div className="space-y-6">
                      <div className="relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input placeholder="Cerca cliente (min. 2 lettere)..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e=>setClientSearch(e.target.value)} />
                      </div>
                      {clientSearch.trim().length >= 2 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {accessibleClientsForWizard.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase()) || (c.vatNumber && c.vatNumber.includes(clientSearch))).slice(0, 6).map(c => (
                            <Card key={c.id} className={cn("p-6 border-2 cursor-pointer transition-all flex items-center justify-between", newContractData.clientId === c.id ? "border-primary bg-primary/5 shadow-md" : "border-transparent bg-white shadow-sm")} onClick={() => setNewContractData({...newContractData, clientId: c.id})}>
                              <div className="min-w-0 pr-4">
                                <p className="font-black text-xs uppercase truncate">{c.name}</p>
                                <p className="text-[10px] font-bold text-muted-foreground uppercase">{c.address}, {c.city} ({c.province})</p>
                              </div>
                              {newContractData.clientId === c.id && <CheckCircle2 className="h-5 w-5 text-primary" />}
                            </Card>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-20 opacity-20"><Search className="h-12 w-12 mx-auto" /><p className="text-sm font-black uppercase mt-2">Digita almeno 2 lettere per la ricerca</p></div>
                      )}
                    </div>
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 2 && (
                <div className="flex h-full overflow-hidden">
                  <div className="w-72 border-r bg-white p-6 space-y-4">
                    <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Filtra Catalogo</Label>
                    <ScrollArea className="h-full">
                      <div className="space-y-1 pr-4">
                        <Button variant={selectedWizardCategory === 'all' ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left leading-tight whitespace-normal" onClick={() => { setSelectedWizardCategory('all'); setSelectedWizardSubcategory('all'); }}>Tutte le categorie</Button>
                        {categories.map(cat => (
                          <Button key={cat.id} variant={selectedWizardCategory === cat.name ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left leading-tight whitespace-normal" onClick={() => { setSelectedWizardCategory(cat.name); setSelectedWizardSubcategory('all'); }}>{cat.name}</Button>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                  <div className="flex-1 flex flex-col min-h-0 bg-white">
                    <div className="p-6 border-b flex flex-col gap-4">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Cerca prestazione o servizio..." className="pl-9 h-11 rounded-xl border-none bg-slate-50 shadow-inner font-medium" value={serviceSearch} onChange={e=>setServiceSearch(e.target.value)} />
                      </div>
                      {selectedWizardCategory !== 'all' && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          <Button variant={selectedWizardSubcategory === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory('all')} className="h-7 text-[9px] font-black uppercase rounded-full">Tutte le Sottocategorie</Button>
                          {categories.find(c => c.name === selectedWizardCategory)?.subcategories.map((sub, idx) => (
                            <Button key={idx} variant={selectedWizardSubcategory === sub ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory(sub)} className="h-7 text-[9px] font-black uppercase rounded-full">{sub}</Button>
                          ))}
                        </div>
                      )}
                    </div>
                    <ScrollArea className="flex-1 p-8 bg-slate-50/30">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {catalogServices.filter(s => (selectedWizardCategory === 'all' || s.category === selectedWizardCategory) && (selectedWizardSubcategory === 'all' || s.subcategory === selectedWizardSubcategory) && s.name.toLowerCase().includes(serviceSearch.toLowerCase())).map(service => (
                          <Card key={service.id} className={cn("p-5 cursor-pointer border-2 transition-all hover:shadow-md", newContractData.items?.some(i=>i.serviceId===service.id) ? "border-primary bg-primary/5" : "border-transparent bg-white shadow-sm")} onClick={() => {
                            const items = newContractData.items || [];
                            if (items.some(i=>i.serviceId===service.id)) setNewContractData({...newContractData, items: items.filter(i=>i.serviceId!==service.id)});
                            else setNewContractData({...newContractData, items: [...items, { serviceId: service.id, name: service.name, description: service.description, qty: 1, price: service.price, taxRate: 22, status: 'pending', trainees: [] }]});
                          }}>
                            <div className="flex justify-between items-center">
                              <div className="space-y-1"><p className="font-black uppercase text-xs text-slate-800 leading-tight">{service.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{service.category} {service.subcategory ? `• ${service.subcategory}` : ''}</p></div>
                              {newContractData.items?.some(i=>i.serviceId===service.id) ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <ChevronRight className="h-4 w-4" />}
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
                  <div className="max-w-5xl mx-auto space-y-10 pb-12">
                    {newContractData.items?.map((item, idx) => {
                      const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                      const isTraining = serviceInfo?.type === 'formazione' || item.name.toLowerCase().includes('corso');
                      return (
                        <div key={idx} className="space-y-4">
                          <Card className="p-8 bg-white border-none shadow-lg rounded-[2rem] flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden group">
                            <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
                            <div className="flex-1 min-w-0"><p className="font-black uppercase text-sm text-slate-800">{item.name}</p><p className="text-[10px] font-bold text-primary uppercase opacity-70 tracking-widest">{item.serviceId}</p></div>
                            <div className="flex items-center gap-8">
                              <div className="space-y-2 text-center"><Label className="text-[10px] font-black uppercase text-slate-400">Quantità</Label><Input type="number" min={1} className="w-20 h-11 text-center font-black rounded-xl bg-slate-50 border-none shadow-inner" value={item.qty} onChange={e => {
                                const next = [...(newContractData.items||[])]; next[idx].qty = parseInt(e.target.value) || 1; setNewContractData({...newContractData, items: next});
                              }} /></div>
                              <div className="space-y-2 text-right"><Label className="text-[10px] font-black uppercase text-slate-400">Prezzo Un. (€)</Label><Input type="number" step="0.01" className="w-32 h-11 text-right font-black text-primary rounded-xl bg-slate-50 border-none shadow-inner" value={item.price} onChange={e => {
                                const next = [...(newContractData.items||[])]; next[idx].price = parseFloat(e.target.value) || 0; setNewContractData({...newContractData, items: next});
                              }} /></div>
                              <Button variant="ghost" size="icon" className="h-11 w-11 text-destructive hover:bg-red-50 rounded-xl" onClick={() => setNewContractData({...newContractData, items: newContractData.items?.filter((_, i)=>i!==idx)}) }><Trash2 className="h-5 w-5" /></Button>
                            </div>
                          </Card>
                          {isTraining && (
                            <Card className="p-8 rounded-[2rem] bg-white shadow-md border-none space-y-6">
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
                                <div className="flex items-center gap-3"><div className="p-2 bg-primary/10 text-primary rounded-xl"><Users className="h-5 w-5" /></div><div><h4 className="text-sm font-black uppercase">Gestione Corsisti ({item.trainees?.length || 0})</h4><p className="text-[10px] text-muted-foreground uppercase font-bold">Partecipanti per {item.name}</p></div></div>
                                <div className="flex gap-2">
                                  <Button variant="outline" size="sm" className="rounded-lg font-bold text-[10px] uppercase gap-2 border-green-600 text-green-600" onClick={() => { setTargetTraineeItemIdx(idx); traineeExcelInputRef.current?.click(); }}><FileSpreadsheet className="h-3 w-3" /> Importa Excel</Button>
                                  <Button variant="outline" size="sm" className="rounded-lg font-bold text-[10px] uppercase gap-2 border-primary text-primary" onClick={() => { setTargetTraineeItemIdx(idx); traineeFileInputRef.current?.click(); }} disabled={isScanningTrainees}>{isScanningTrainees ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />} Scan AI</Button>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {item.trainees?.map((t, tIdx) => (
                                  <div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between border group transition-all">
                                    <div className="flex flex-col gap-0.5"><div className="flex items-center gap-2"><span className="font-black text-xs text-slate-700 uppercase">{t.name}</span>{t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}</div><p className="text-[9px] font-bold text-muted-foreground uppercase">{t.jobRole} • {t.birthPlace} ({t.birthDate})</p></div>
                                    <div className="flex gap-1 opacity-0 group-hover:opacity-100"><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => { setTraineeForm(t); setEditingTraineeInfo({ itemIdx: idx, traineeIdx: tIdx }); }}><Edit2 className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => { const next = [...(newContractData.items || [])]; next[idx].trainees = next[idx].trainees?.filter((_, i) => i !== tIdx); next[idx].qty = next[idx].trainees!.length; setNewContractData({ ...newContractData, items: next }); }}><X className="h-4 w-4" /></Button></div>
                                  </div>
                                ))}
                              </div>
                              <div className={cn("p-6 rounded-3xl border-2 border-dashed space-y-4", editingTraineeInfo?.itemIdx === idx ? "bg-primary/5" : "bg-slate-50/50")}>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Nominativo</Label><Input className="h-10 text-xs font-bold uppercase" value={traineeForm.name} onChange={e=>setTraineeForm({...traineeForm, name: e.target.value})} /></div>
                                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Mansione</Label><Input className="h-10 text-xs font-bold" value={traineeForm.jobRole} onChange={e=>setTraineeForm({...traineeForm, jobRole: e.target.value})} /></div>
                                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Luogo Nascita</Label><Input className="h-10 text-xs font-bold" value={traineeForm.birthPlace} onChange={e=>setTraineeForm({...traineeForm, birthPlace: e.target.value})} /></div>
                                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Data Nascita</Label><Input type="date" className="h-10 text-xs font-bold" value={traineeForm.birthDate} onChange={e=>setTraineeForm({...traineeForm, birthDate: e.target.value})} /></div>
                                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Email</Label><Input type="email" className="h-10 text-xs font-bold" value={traineeForm.email} onChange={e=>setTraineeForm({...traineeForm, email: e.target.value})} /></div>
                                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Telefono</Label><Input className="h-10 text-xs font-bold" value={traineeForm.phone} onChange={e=>setTraineeForm({...traineeForm, phone: e.target.value})} /></div>
                                </div>
                                <div className="flex items-center justify-between gap-4">
                                  <div className="flex items-center space-x-2"><Checkbox id={`free-${idx}`} checked={traineeForm.isFree} onCheckedChange={(v)=>setTraineeForm({...traineeForm, isFree: !!v})} /><Label htmlFor={`free-${idx}`} className="text-[10px] font-black uppercase text-green-600 cursor-pointer">In Omaggio</Label></div>
                                  <Button className="h-11 px-10 rounded-xl font-black gap-2" onClick={() => handleAddOrUpdateTrainee(idx)}>{editingTraineeInfo?.itemIdx === idx ? 'Aggiorna' : 'Aggiungi'}</Button>
                                </div>
                              </div>
                            </Card>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 4 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-10 pb-12">
                    <div className="space-y-6">
                      <div className="flex items-center gap-3 px-2">
                        <div className="p-3 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20">
                          <StickyNote className="h-6 w-6" />
                        </div>
                        <div>
                          <h3 className="text-xl font-black uppercase tracking-tight">Note e Allegati Tecnici</h3>
                          <p className="text-xs text-muted-foreground font-medium uppercase">Informazioni aggiuntive per l'evasione della commessa</p>
                        </div>
                      </div>

                      <Card className="p-8 rounded-[2rem] bg-white border-none shadow-xl space-y-4">
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Note per l'Ufficio</Label>
                          <Textarea 
                            placeholder="Inserisci qui eventuali comunicazioni per il back-office, istruzioni sulla fatturazione o dettagli tecnici..." 
                            className="min-h-[150px] rounded-3xl bg-slate-50 border-none shadow-inner p-6 text-sm font-medium"
                            value={newContractData.officeNotes}
                            onChange={(e) => setNewContractData({...newContractData, officeNotes: e.target.value})}
                          />
                        </div>
                      </Card>

                      <Card className="p-8 rounded-[2rem] bg-white border-none shadow-xl space-y-6">
                        <div className="flex items-center justify-between border-b pb-4">
                          <div className="flex items-center gap-3">
                            <Paperclip className="h-5 w-5 text-primary" />
                            <h4 className="text-sm font-black uppercase text-slate-800">Documenti Allegati</h4>
                          </div>
                          <Button 
                            variant="outline" 
                            className="rounded-xl font-bold gap-2 border-dashed border-2" 
                            onClick={() => attachmentInputRef.current?.click()}
                            disabled={isUploadingAttachment}
                          >
                            {isUploadingAttachment ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                            {isUploadingAttachment ? "Caricamento..." : "Carica File"}
                          </Button>
                          <input type="file" className="hidden" ref={attachmentInputRef} onChange={handleUploadAttachment} />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {newContractData.attachments?.map((file, idx) => (
                            <div key={idx} className="p-4 bg-slate-50 rounded-2xl border flex items-center justify-between group animate-in zoom-in-95">
                              <div className="flex items-center gap-3 overflow-hidden">
                                <div className="p-2 bg-white rounded-lg border shadow-sm text-primary">
                                  <FileText className="h-5 w-5" />
                                </div>
                                <div className="flex flex-col overflow-hidden">
                                  <span className="text-xs font-bold text-slate-700 truncate">{file.name}</span>
                                  <span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span>
                                </div>
                              </div>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive rounded-xl hover:bg-red-50" onClick={() => removeAttachment(idx)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                          {(!newContractData.attachments || newContractData.attachments.length === 0) && (
                            <div className="col-span-full py-10 text-center border-2 border-dashed rounded-3xl bg-slate-50/50">
                              <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Nessun allegato caricato</p>
                            </div>
                          )}
                        </div>
                      </Card>
                    </div>
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 5 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-10 pb-20">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                      <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-8">
                        <h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest border-b pb-2"><Percent className="h-4 w-4" /> Rettifiche Economiche</h4>
                        <RadioGroup value={newContractData.adjustmentType} onValueChange={(v:any)=>setNewContractData({...newContractData, adjustmentType: v})} className="grid grid-cols-3 gap-4">
                          <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center", newContractData.adjustmentType === 'none' ? "border-primary bg-primary/5" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'none', adjustmentPercentage:0})}><Label className="text-[9px] font-black uppercase cursor-pointer">Nessuna</Label></div>
                          <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center", newContractData.adjustmentType === 'discount' ? "border-green-600 bg-green-50" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'discount'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Sconto</Label></div>
                          <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center", newContractData.adjustmentType === 'surcharge' ? "border-orange-600 bg-orange-50" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'surcharge'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Maggior.</Label></div>
                        </RadioGroup>
                        {newContractData.adjustmentType !== 'none' && <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Percentuale (%)</Label><Input type="number" value={newContractData.adjustmentPercentage} onChange={e=>setNewContractData({...newContractData, adjustmentPercentage: parseFloat(e.target.value)||0})} className="h-14 rounded-2xl text-2xl font-black text-center border-none bg-slate-50 shadow-inner" /></div>}
                      </Card>
                      <div className="p-10 rounded-[2.5rem] bg-primary text-white shadow-2xl space-y-8 flex flex-col justify-center text-center">
                        <p className="text-[10px] font-black uppercase opacity-70 tracking-widest text-center">Riepilogo Totale</p>
                        <div className="space-y-2"><p className="text-xs font-black uppercase tracking-widest opacity-60">Imponibile: €{adjustedTotal.toLocaleString('it-IT')}</p><p className="text-xs font-black uppercase tracking-widest opacity-60">IVA 22%: €{(adjustedTotal * 0.22).toLocaleString('it-IT')}</p><div className="h-px bg-white/20 my-4" /><p className="text-5xl font-black tracking-tighter">€{(adjustedTotal * 1.22).toLocaleString('it-IT')}</p></div>
                      </div>
                    </div>
                    <Card className="p-8 bg-white rounded-[2.5rem] border-none shadow-xl space-y-6">
                      <div className="flex items-center gap-3 border-b pb-4"><Banknote className="h-5 w-5 text-primary" /><h4 className="text-sm font-black uppercase text-slate-800">Termini di Pagamento</h4></div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                        <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Metodologia</Label><Select value={newContractData.paymentMethod} onValueChange={v=>setNewContractData({...newContractData, paymentMethod:v})}><SelectTrigger className="h-12 rounded-2xl border-none bg-slate-50 shadow-inner font-bold"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="contanti">Contanti</SelectItem><SelectItem value="assegno">Assegno</SelectItem><SelectItem value="bonifico">Bonifico</SelectItem><SelectItem value="carta_credito">Carta di Credito</SelectItem></SelectContent></Select></div>
                        <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Acconto (€)</Label><Input type="number" step="0.01" value={newContractData.initialPayment} onChange={e=>setNewContractData({...newContractData, initialPayment:parseFloat(e.target.value)||0})} className="h-12 rounded-2xl border-none bg-slate-50 shadow-inner font-black text-primary" /></div>
                        <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Rate Mensili</Label><Select value={newContractData.installmentsCount?.toString()} onValueChange={v=>setNewContractData({...newContractData, installmentsCount:parseInt(v)})}><SelectTrigger className="h-12 rounded-2xl border-none bg-slate-50 shadow-inner font-bold"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="1">Unica</SelectItem><SelectItem value="2">2 Rate</SelectItem><SelectItem value="3">3 Rate</SelectItem><SelectItem value="4">4 Rate</SelectItem><SelectItem value="6">6 Rate</SelectItem><SelectItem value="12">12 Rate</SelectItem></SelectContent></Select></div>
                        <div className="space-y-3">
                          <Label className="text-[10px] font-black uppercase text-slate-400">Giustificativo</Label>
                          <Button variant="outline" className="w-full h-12 border-dashed border-2 rounded-2xl gap-2 font-bold text-primary" onClick={() => paymentProofInputRef.current?.click()} disabled={isUploadingProof}>{isUploadingProof ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />} Carica</Button>
                          {newContractData.paymentProofName && <p className="text-[9px] font-bold text-green-600 truncate">{newContractData.paymentProofName}</p>}
                        </div>
                      </div>
                      {wizardInstallments.length > 0 && <div className="pt-6 border-t border-dashed grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">{wizardInstallments.map((inst, i) => (<div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex flex-col items-center"><span className="text-[9px] font-bold text-slate-400 uppercase">Rata {i+1}</span><span className="text-xs font-black text-slate-700">{inst.date}</span><span className="text-sm font-black text-primary mt-1">€{inst.amount.toLocaleString('it-IT')}</span></div>))}</div>}
                    </Card>
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 6 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-2xl mx-auto space-y-10 text-center pb-12">
                    <div className="inline-flex p-4 bg-primary/10 text-primary rounded-3xl mb-4"><PenTool className="h-12 w-12" /></div>
                    <h3 className="text-3xl font-black">Sottoscrizione Digitale</h3>
                    <Card className="p-8 rounded-[3rem] bg-white shadow-xl space-y-8 border-none">
                      <Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}><TabsList className="bg-slate-100 p-1 rounded-xl w-full"><TabsTrigger value="grafica" className="flex-1 font-black text-[10px] uppercase">Grafica</TabsTrigger><TabsTrigger value="otp" className="flex-1 font-black text-[10px] uppercase">WhatsApp</TabsTrigger><TabsTrigger value="email_otp" className="flex-1 font-black text-[10px] uppercase">Email</TabsTrigger></TabsList></Tabs>
                      {signatureMethod === 'grafica' ? (
                        <div className="space-y-4 flex flex-col items-center"><div className="bg-slate-50 border-2 border-dashed rounded-3xl w-full h-[250px] overflow-hidden shadow-inner relative"><canvas ref={canvasRef} width={500} height={250} onMouseDown={()=>setIsDrawing(true)} onMouseMove={(e)=>{if(!isDrawing)return; const ctx=canvasRef.current?.getContext('2d'); const rect=canvasRef.current?.getBoundingClientRect(); if(ctx && rect){ ctx.lineWidth=2; ctx.lineCap='round'; ctx.lineTo(e.clientX-rect.left, e.clientY-rect.top); ctx.stroke(); ctx.beginPath(); ctx.moveTo(e.clientX-rect.left, e.clientY-rect.top); setHasSignature(true); } }} onMouseUp={()=>setIsDrawing(false)} className="w-full h-full cursor-crosshair touch-none" /></div><Button variant="ghost" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,250);setHasSignature(false);}} className="text-[10px] font-black uppercase text-destructive">Pulisci Firma</Button></div>
                      ) : (
                        <div className="space-y-6">
                          {!otpSent ? <Button className="w-full h-14 bg-primary text-white font-black rounded-2xl shadow-lg" onClick={() => handleSendOtp(signatureMethod)} disabled={isSendingMail}>{isSendingMail ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : <Send className="h-5 w-5 mr-2" />} Invia Codice</Button> : <div className="space-y-4"><Label className="text-[10px] font-black uppercase text-slate-400">Inserisci Codice Ricevuto</Label><Input className="h-16 text-center text-3xl font-black rounded-2xl tracking-[0.5em] shadow-inner border-none bg-slate-50" value={enteredOtp} onChange={e=>setEnteredOtp(e.target.value)} maxLength={6} /><Button variant="link" size="sm" className="text-[10px] uppercase font-bold" onClick={()=>setOtpSent(false)}>Invia di nuovo</Button></div>}
                        </div>
                      )}
                    </Card>
                  </div>
                </ScrollArea>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <div className="flex gap-3">
                <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => wizardStep > 1 ? setStep(wizardStep - 1) : setIsNewJobOpen(false)}>{wizardStep === 1 ? "Annulla" : "Indietro"}</Button>
                {wizardStep > 1 && (
                  <Button variant="outline" className="font-black rounded-2xl h-12 px-8 border-amber-500 text-amber-600 hover:bg-amber-50 gap-2" onClick={() => handleSaveContract('draft')}>
                    <Save className="h-4 w-4" /> Salva Bozza
                  </Button>
                )}
              </div>
              <div className="flex gap-3">
                {wizardStep < 6 ? <Button onClick={() => setStep(wizardStep + 1)} disabled={wizardStep === 1 && !newContractData.clientId} className="font-black px-12 rounded-2xl h-14 bg-primary text-white shadow-lg gap-2">Prosegui <ChevronRight className="h-4 w-4" /></Button> : <Button onClick={() => handleSaveContract('active')} disabled={signatureMethod === 'grafica' ? !hasSignature : enteredOtp !== randomOtp} className="font-black px-12 rounded-2xl h-14 bg-primary text-white shadow-lg gap-2">Finalizza Contratto <CheckCircle2 className="h-5 w-5" /></Button>}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL TEMPLATES CHECKLIST */}
        <Dialog open={isTemplateModalOpen} onOpenChange={setIsTemplateModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><ListTodo className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black uppercase tracking-tight">Seleziona Template</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1">Scegli una checklist predefinita</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto">
              {checklistTemplates.map(tpl => (
                <Card key={tpl.id} className="p-5 rounded-2xl border-2 border-transparent bg-slate-50/50 hover:bg-white hover:border-primary/20 transition-all cursor-pointer group" onClick={() => {
                  if (!selectedOperationalContract || targetTemplateItemIdx === null) return;
                  const newItems = tpl.items.map(l => ({ id: `CHK-TPL-${Math.random()}`, label: l, completed: false }));
                  if (targetTemplateItemIdx === 'global') updateJob(selectedOperationalContract.id, { globalChecklist: [...(selectedOperationalContract.globalChecklist || []), ...newItems] });
                  else {
                    const next = JSON.parse(JSON.stringify(selectedOperationalContract.items));
                    next[targetTemplateItemIdx].operationalChecklist = [...(next[targetTemplateItemIdx].operationalChecklist || []), ...newItems];
                    updateJob(selectedOperationalContract.id, { items: next });
                  }
                  setIsTemplateModalOpen(false); toast({ title: "Template Importato" });
                }}>
                  <div className="flex items-center justify-between"><div><h4 className="font-black uppercase text-sm">{tpl.name}</h4><p className="text-[10px] font-bold text-muted-foreground uppercase">{tpl.items.length} voci</p></div><Plus className="h-5 w-5 text-slate-300" /></div>
                </Card>
              ))}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50">
              <Button variant="ghost" onClick={() => setIsTemplateModalOpen(false)} className="font-bold">Annulla</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL SOSPENSIONE */}
        <Dialog open={isSuspensionModalOpen} onOpenChange={setIsSuspensionModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 bg-amber-50 border-b border-amber-100">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-amber-100 text-amber-600 rounded-2xl shadow-sm"><AlertTriangle className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-xl font-black text-amber-900">Blocco Lavorazione</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-amber-700 mt-1">Indica il motivo del blocco</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white"><div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Descrizione Impedimento *</Label><Textarea placeholder="Indica il motivo..." className="min-h-[150px] rounded-2xl border-slate-200 bg-slate-50" value={suspensionData} onChange={e=>setSuspensionReason(e.target.value)} /></div></div>
            <DialogFooter className="p-8 bg-slate-50 border-t flex flex-row items-center justify-between"><Button variant="ghost" onClick={()=>setIsSuspensionModalOpen(false)} className="font-bold">Annulla</Button><Button onClick={() => {
              if (!selectedOperationalContract || targetSuspensionItemIdx === null || !suspensionData.trim() || !currentUserProfile) return;
              const next = JSON.parse(JSON.stringify(selectedOperationalContract.items));
              next[targetSuspensionItemIdx] = { ...next[targetSuspensionItemIdx], status: 'suspended', suspensionInfo: { reason: suspensionData.trim(), date: format(new Date(), 'dd/MM/yyyy HH:mm'), authorId: currentUserProfile.id } };
              updateJob(selectedOperationalContract.id, { items: next });
              addNotification({ title: "Sospensione", message: `Sospeso ${selectedOperationalContract.id} - ${suspensionData.trim()}`, type: 'suspension' });
              setIsSuspensionModalOpen(false); setSuspensionReason(""); toast({ title: "Segnalata" });
            }} disabled={!suspensionData.trim()} className="bg-amber-600 text-white font-black px-10 rounded-xl h-12">Invia</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL NUOVO CLIENTE (DA WIZARD) */}
        <Dialog open={isAddClientModalOpen} onOpenChange={setIsAddClientModalOpen}>
          <DialogContent className="sm:max-w-[900px] h-[85vh] flex flex-col p-0 rounded-[2.5rem] border-none shadow-2xl overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><UserPlus className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Registra Nuovo Cliente</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1">Inserimento rapido anagrafica</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 bg-slate-50/30"><ClientForm formData={wizardNewClientData} setFormData={setWizardNewClientData} /></div>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button onClick={handleSaveWizardNewClient} className="font-black px-10 h-12 bg-primary text-white rounded-xl">Salva e Seleziona</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL IMPORTA PREVENTIVO */}
        <Dialog open={isImportQuoteModalOpen} onOpenChange={setIsImportQuoteModalOpen}>
          <DialogContent className="sm:max-w-[800px] h-[70vh] flex flex-col p-0 rounded-[2.5rem] border-none shadow-2xl overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><FileBadge className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Importa da Preventivo</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1">Carica righe da offerta commerciale</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 p-6"><div className="grid gap-4">{quotes.filter(q => q.status === 'accepted' || q.status === 'pending').map(q => (<Card key={q.id} className="p-5 flex items-center justify-between hover:bg-slate-50 cursor-pointer group" onClick={() => handleImportQuote(q)}><div className="space-y-1"><span className="font-black text-primary uppercase text-sm">{q.id}</span><p className="font-bold text-slate-700 uppercase">{q.clientName}</p></div><ChevronRight className="h-5 w-5 text-slate-300 group-hover:text-primary" /></Card>))}</div></ScrollArea>
          </DialogContent>
        </Dialog>

        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*" onChange={handleTraineeAiScan} />
        <input type="file" className="hidden" ref={traineeExcelInputRef} accept=".xlsx,.xls" onChange={(e) => targetTraineeItemIdx !== null && handleTraineeExcelImport(e, targetTraineeItemIdx)} />
        <input type="file" className="hidden" ref={paymentProofInputRef} onChange={async (e) => {
          const file = e.target.files?.[0]; if (!file) return; setIsUploadingProof(true);
          try { const url = await uploadFileToStorage(storage, file, `proofs/${Date.now()}_${file.name}`); setNewContractData({ ...newContractData, paymentProofUrl: url, paymentProofName: file.name }); toast({ title: "Caricato" }); }
          catch (err) { toast({ title: "Errore", variant: "destructive" }); } finally { setIsUploadingProof(false); }
        }} />
      </div>
    </DashboardLayout>
  );

  function toggleAssignment(contractId: string, userId: string) {
    const job = allJobs.find(j => j.id === contractId);
    if (!job) return;
    const current = job.globalAssignedToIds || [];
    const next = current.includes(userId) ? current.filter(id => id !== userId) : [...current, userId];
    updateJob(contractId, { globalAssignedToIds: next });
  }
}
