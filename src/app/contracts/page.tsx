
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
  FileDown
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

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
  const { services: catalogServices, categories, checklistTemplates } = useServices();
  const { quotes } = useQuotes();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  
  // File Refs for Trainees
  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const traineeExcelInputRef = useRef<HTMLInputElement>(null);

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
  const [isAddClientModalOpen, setIsAddClientModalOpen] = useState(false);
  const [isImportQuoteModalOpen, setIsImportQuoteModalOpen] = useState(false);
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [viewingPaymentsId, setViewingPaymentsId] = useState<string | null>(null);
  const [viewingOperationalId, setViewingOperationalId] = useState<string | null>(null);

  // Trainee Management States
  const [isScanningTrainees, setIsScanningTrainees] = useState(false);
  const [targetTraineeItemIdx, setTargetTraineeItemIdx] = useState<number | null>(null);
  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({
    name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false
  });
  const [editingTraineeInfo, setEditingTraineeInfo] = useState<{ itemIdx: number, traineeIdx: number } | null>(null);

  // States for Checklist Management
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
  const [clientSearch, setClientSearch] = useState("");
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
    globalAssignedToIds: []
  });

  const [wizardNewClientData, setWizardNewClientData] = useState<Partial<Client>>({
    name: "", vatNumber: "", email: "", assignedUserIds: [], orgChart: [], documents: []
  });

  // Payment Management States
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

  const adjustedTotal = useMemo(() => {
    const base = (newContractData.items || []).reduce((acc, item) => acc + (item.price * (item.trainees?.filter(t => !t.isFree).length || item.qty)), 0);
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
      baseJobs = allJobs.filter(j => myIds.includes(j.createdBy || ""));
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
        const jDate = parseISO(j.startDate);
        matchesDate = isWithinInterval(jDate, { 
          start: dateFrom ? startOfDay(parseISO(dateFrom)) : startOfDay(new Date(0)), 
          end: dateTo ? endOfDay(parseISO(dateTo)) : endOfDay(new Date(8640000000000000)) 
        });
      }
      return matchesProtocol && matchesClient && matchesCreator && matchesPayment && matchesDate;
    }).sort((a, b) => b.id.localeCompare(a.id));
  }, [allJobs, allClients, isMounted, protocolFilter, clientFilter, creatorFilter, paymentStatusFilter, dateFrom, dateTo, activeListTab, currentUserProfile, myIdentityAliases, allUsers, isAdminOrOffice, isJobsLoading, isClientsLoading, isUsersLoading]);

  const paginatedJobs = useMemo(() => filteredJobs.slice((currentPage - 1) * pageSize, currentPage * pageSize), [filteredJobs, currentPage, pageSize]);
  const totalPages = Math.ceil(filteredJobs.length / pageSize);

  const wizardInstallments = useMemo(() => {
    if (!newContractData.installmentsCount || newContractData.installmentsCount <= 1) return [];
    const residual = grandTotal - (newContractData.initialPayment || 0);
    const amountPerInst = parseFloat((residual / newContractData.installmentsCount).toFixed(2));
    const list: Installment[] = [];
    let currentStartDate = parseISO(newContractData.startDate || format(new Date(), 'yyyy-MM-dd'));
    for (let i = 0; i < newContractData.installmentsCount; i++) {
      list.push({ 
        date: format(currentStartDate, 'dd-MM-yyyy'), 
        amount: i === newContractData.installmentsCount - 1 ? residual - (amountPerInst * (newContractData.installmentsCount - 1)) : amountPerInst, 
        paid: false 
      });
      currentStartDate = addMonths(currentStartDate, 1);
    }
    return list;
  }, [newContractData.installmentsCount, newContractData.initialPayment, grandTotal, newContractData.startDate]);

  const handleSaveContract = (status: 'active' | 'draft') => {
    if (!currentUserProfile) return;
    let finalSignature: any = null;
    if (signatureMethod === 'grafica' && hasSignature) finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL('image/png') };
    else if ((signatureMethod === 'otp' || signatureMethod === 'email_otp') && enteredOtp === randomOtp) finalSignature = { method: signatureMethod, otpDetails: { code: randomOtp, timestamp: new Date().toISOString() } };
    
    const finalContract: Contract = { 
      ...newContractData, 
      id: editingJobId || `PRT-${format(new Date(), 'yyyy')}-${(allJobs.length + 1).toString().padStart(4, '0')}`, 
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

  const handleSaveWizardNewClient = () => {
    if (!wizardNewClientData.name || !wizardNewClientData.vatNumber || !wizardNewClientData.email) {
      toast({ title: "Attenzione", description: "Compila i campi obbligatori.", variant: "destructive" });
      return;
    }
    const clientId = `CLI-${Date.now()}`;
    const clientData: Client = {
      ...wizardNewClientData,
      id: clientId,
      orgChart: [],
      documents: [],
      isArchived: false,
      createdAt: new Date().toISOString()
    } as Client;

    addClient(JSON.parse(JSON.stringify(clientData)));
    setNewContractData({ ...newContractData, clientId: clientId });
    setIsAddClientModalOpen(false);
    setWizardNewClientData({ name: "", vatNumber: "", email: "", assignedUserIds: [], orgChart: [], documents: [] });
    toast({ title: "Cliente Registrato e Selezionato" });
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

  // Trainee Management Functions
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
          toast({ title: "Dati Estratti", description: "Verifica i campi compilati automaticamente." });
        }
      } catch (err) {
        toast({ title: "Errore Scansione", variant: "destructive" });
      } finally {
        setIsScanningTrainees(false);
        if (traineeFileInputRef.current) traineeFileInputRef.current.value = "";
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
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);
      
      const importedTrainees = data.map((row: any) => {
        const findKey = (search: string) => 
          Object.keys(row).find(k => k.toLowerCase().replace(/\s/g, '') === search.toLowerCase().replace(/\s/g, ''));
        
        const getName = () => row[findKey('nominativo')] || row[findKey('nome')] || "";
        const getJob = () => row[findKey('mansione')] || "";
        const getBirthPlace = () => row[findKey('luogodinascita')] || row[findKey('luogo')] || "";
        const getBirthDate = () => {
          const val = row[findKey('datadinascita')] || row[findKey('data')] || "";
          if (val instanceof Date) return format(val, 'yyyy-MM-dd');
          return val;
        };
        const getEmail = () => row[findKey('email')] || "";
        const getPhone = () => row[findKey('telefono')] || row[findKey('cellulare')] || "";

        return {
          id: `T-XLS-${Date.now()}-${Math.random()}`,
          name: String(getName()),
          jobRole: String(getJob()),
          birthPlace: String(getBirthPlace()),
          birthDate: String(getBirthDate()),
          email: String(getEmail()),
          phone: String(getPhone()),
          isFree: false
        };
      }).filter(t => t.name);

      if (importedTrainees.length > 0) {
        const nextItems = [...(newContractData.items || [])];
        nextItems[itemIdx].trainees = [...(nextItems[itemIdx].trainees || []), ...importedTrainees];
        setNewContractData({ ...newContractData, items: nextItems });
        toast({ title: "Importazione Completata", description: `Caricati ${importedTrainees.length} corsisti.` });
      }
    };
    reader.readAsBinaryString(file);
    if (traineeExcelInputRef.current) traineeExcelInputRef.current.value = "";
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
    setNewContractData({ ...newContractData, items: nextItems });
    setTraineeForm({ name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false });
  };

  const allInsertedTrainees = useMemo(() => {
    const list: TraineeInfo[] = [];
    const names = new Set();
    newContractData.items?.forEach(item => {
      item.trainees?.forEach(t => {
        if (!names.has(t.name)) {
          list.push(t);
          names.add(t.name);
        }
      });
    });
    return list;
  }, [newContractData.items]);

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
      
      if (item.status !== 'suspended') {
        const completedCount = item.operationalChecklist.filter((c: any) => c.completed).length;
        const totalCount = item.operationalChecklist.length;
        if (completedCount === totalCount && totalCount > 0) item.status = 'completed';
        else if (completedCount > 0) item.status = 'in_progress';
        else item.status = 'pending';
      }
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

  const handleRemoveCheckItem = (contractId: string, itemIdx: number | 'global', checkId: string) => {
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
  };

  const handleUpdateCheckLabel = (contractId: string, itemIdx: number | 'global') => {
    if (!editingCheckId || !editingCheckLabel.trim()) return;
    const job = allJobs.find(j => j.id === contractId);
    if (!job) return;
    if (itemIdx === 'global') {
      const nextGlobal = (job.globalChecklist || []).map(c => c.id === editingCheckId ? { ...c, label: editingCheckLabel.trim() } : c);
      updateJob(contractId, { globalChecklist: nextGlobal });
    } else {
      const nextItems = JSON.parse(JSON.stringify(job.items));
      nextItems[itemIdx].operationalChecklist = (nextItems[itemIdx].operationalChecklist || []).map((c: any) => c.id === editingCheckId ? { ...c, label: editingCheckLabel.trim() } : c);
      updateJob(contractId, { items: nextItems });
    }
    setEditingCheckId(null);
    setEditingCheckLabel("");
  };

  const moveCheckItem = (contractId: string, itemIdx: number | 'global', checkIdx: number, direction: 'up' | 'down') => {
    const job = allJobs.find(j => j.id === contractId);
    if (!job) return;
    if (itemIdx === 'global') {
      const list = [...(job.globalChecklist || [])];
      if (direction === 'up' && checkIdx > 0) [list[checkIdx], list[checkIdx-1]] = [list[checkIdx-1], list[checkIdx]];
      else if (direction === 'down' && checkIdx < list.length - 1) [list[checkIdx], list[checkIdx+1]] = [list[checkIdx+1], list[checkIdx]];
      updateJob(contractId, { globalChecklist: list });
    } else {
      const nextItems = JSON.parse(JSON.stringify(job.items));
      const list = nextItems[itemIdx].operationalChecklist || [];
      if (direction === 'up' && checkIdx > 0) [list[checkIdx], list[checkIdx-1]] = [list[checkIdx-1], list[checkIdx]];
      else if (direction === 'down' && checkIdx < list.length - 1) [list[checkIdx], list[checkIdx+1]] = [list[checkIdx+1], list[checkIdx]];
      updateJob(contractId, { items: nextItems });
    }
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

  const handleConfirmSuspension = () => {
    if (!viewingOperationalId || targetSuspensionItemIdx === null || !suspensionData.trim() || !currentUserProfile) return;
    const job = allJobs.find(j => j.id === viewingOperationalId);
    if (!job || !job.items) return;
    const nextItems = JSON.parse(JSON.stringify(job.items));
    nextItems[targetSuspensionItemIdx] = { 
      ...nextItems[targetSuspensionItemIdx], 
      status: 'suspended', 
      suspensionInfo: { 
        reason: suspensionData.trim(), 
        date: format(new Date(), 'dd/MM/yyyy HH:mm'), 
        authorId: currentUserProfile.id 
      } 
    };
    updateJob(viewingOperationalId, { items: nextItems });
    
    const client = allClients.find(c => c.id === job.clientId);
    addNotification({ 
      title: "Sospensione Lavorazione", 
      message: `SEGNALAZIONE SOSPENSIONE:\nProtocollo: ${job.id}\nCliente: ${client?.name || 'N/D'}\nMotivazione: ${suspensionData.trim()}`, 
      type: 'suspension', 
      metadata: { 
        contractId: job.id, 
        clientId: job.clientId, 
        clientName: client?.name, 
        reason: suspensionData.trim(), 
        authorId: currentUserProfile.id, 
        authorName: currentUserProfile.name, 
        consultantId: job.createdBy 
      } 
    });
    
    setIsSuspensionModalOpen(false); 
    setTargetSuspensionItemIdx(null); 
    setSuspensionReason("");
    toast({ title: "Sospensione Segnalata" });
  };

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
    const totalPaid = (job.initialPayment || 0) + updatedPayments.reduce((acc, p) => acc + p.amount, 0) + (job.installments || []).filter(i => i.paid).reduce((acc, i) => iAcc + i.amount, 0);
    
    let newStatus: PaymentStatus = totalPaid >= totalDue - 0.01 ? 'saldato' : 'parziale';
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
    nextInstallments[idx] = { ...nextInstallments[idx], paid: isPaid, paidDate: isPaid ? format(new Date(), 'dd-MM-yyyy') : undefined };

    const totalDue = (job.value || 0) * 1.22;
    const totalPaid = (job.initialPayment || 0) + (job.payments || []).reduce((acc, p) => acc + p.amount, 0) + nextInstallments.filter(i => i.paid).reduce((acc, i) => iAcc + i.amount, 0);
    let newStatus: PaymentStatus = totalPaid >= totalDue - 0.01 ? 'saldato' : 'pagamento_rateale';

    updateJob(job.id, { installments: nextInstallments, paymentStatus: newStatus });
    toast({ title: isPaid ? "Rata incassata" : "Rata riaperta" });
  };

  const handleUpdateInstallment = (idx: number, updates: Partial<Installment>) => {
    const job = allJobs.find(j => j.id === viewingPaymentsId);
    if (!job || !job.installments) return;
    const next = [...job.installments];
    next[idx] = { ...next[idx], ...updates };
    
    const totalDue = (job.value || 0) * 1.22;
    const totalPaid = (job.initialPayment || 0) + (job.payments || []).reduce((acc, p) => acc + p.amount, 0) + next.filter(i => i.paid).reduce((acc, i) => iAcc + i.amount, 0);
    let newStatus: PaymentStatus = totalPaid >= totalDue - 0.01 ? 'saldato' : 'pagamento_rateale';

    updateJob(job.id, { installments: next, paymentStatus: newStatus });
  };

  const handleRemoveInstallment = (idx: number) => {
    const job = allJobs.find(j => j.id === viewingPaymentsId);
    if (!job || !job.installments) return;
    const next = job.installments.filter((_, i) => i !== idx);
    
    const totalDue = (job.value || 0) * 1.22;
    const totalPaid = (job.initialPayment || 0) + (job.payments || []).reduce((acc, p) => acc + p.amount, 0) + next.filter(i => i.paid).reduce((acc, i) => iAcc + i.amount, 0);
    let newStatus: PaymentStatus = totalPaid >= totalDue - 0.01 ? 'saldato' : (next.length > 0 ? 'pagamento_rateale' : 'da_incassare');

    updateJob(job.id, { installments: next, paymentStatus: newStatus });
    toast({ title: "Rata rimossa" });
  };

  const handleAddInstallmentManual = () => {
    const job = allJobs.find(j => j.id === viewingPaymentsId);
    if (!job) return;
    const next = [...(job.installments || []), { date: format(new Date(), 'dd-MM-yyyy'), amount: 0, paid: false }];
    updateJob(job.id, { installments: next, paymentStatus: 'pagamento_rateale' });
  };

  const handleGeneratePlan = () => {
    const job = allJobs.find(j => j.id === viewingPaymentsId);
    if (!job) return;
    const count = parseInt(genInstallmentsCount);
    if (isNaN(count) || count <= 0) return;

    const taxable = job.value || 0;
    const totalLordo = taxable * 1.22;
    const alreadyPaid = (job.initialPayment || 0) + (job.payments || []).reduce((acc, p) => acc + p.amount, 0);
    const remaining = Math.max(0, totalLordo - alreadyPaid);
    
    const amountPerInst = parseFloat((remaining / count).toFixed(2));
    const newInst: Installment[] = [];
    let startDate = new Date();
    for (let i = 0; i < count; i++) {
      newInst.push({
        date: format(addMonths(startDate, i + 1), 'dd-MM-yyyy'),
        amount: i === count - 1 ? parseFloat((remaining - (amountPerInst * (count - 1))).toFixed(2)) : amountPerInst,
        paid: false
      });
    }
    updateJob(job.id, { installments: newInst, paymentStatus: 'pagamento_rateale' });
    toast({ title: "Piano rateale generato" });
  };

  const toggleAssignment = (userId: string) => {
    const job = allJobs.find(j => j.id === viewingOperationalId);
    if (!job) return;
    const current = job.globalAssignedToIds || [];
    const next = current.includes(userId) 
      ? current.filter(id => id !== userId) 
      : [...current, userId];
    updateJob(job.id, { globalAssignedToIds: next });
  };

  const resetWizard = () => {
    setStep(1); setEditingJobId(null);
    setClientSearch("");
    setNewContractData({ clientId: "", title: "", type: "consulenza", startDate: format(new Date(), 'yyyy-MM-dd'), items: [], clauses: [], value: 0, initialPayment: 0, paymentMethod: "bonifico", installmentsCount: 1, globalAssignedToIds: [] });
    setWizardNewClientData({ name: "", vatNumber: "", email: "", assignedUserIds: [], orgChart: [], documents: [] });
    setSignatureMethod('grafica'); setHasSignature(false); setOtpSent(false); setEnteredOtp("");
    setSelectedWizardCategory("all");
    setSelectedWizardSubcategory("all");
    setServiceSearch("");
    setEditingTraineeInfo(null);
    setTraineeForm({ name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false });
  };

  const selectedPaymentContract = useMemo(() => allJobs.find(j => j.id === viewingPaymentsId), [allJobs, viewingPaymentsId]);
  const selectedOperationalContract = useMemo(() => allJobs.find(j => j.id === viewingOperationalId), [allJobs, viewingOperationalId]);
  const selectedViewContract = useMemo(() => allJobs.find(j => j.id === viewingContractId), [allJobs, viewingContractId]);
  const selectedViewClient = useMemo(() => allClients.find(c => c.id === selectedViewContract?.clientId), [allClients, selectedViewContract]);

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

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Gestione Contratti</h1><p className="text-muted-foreground font-medium">Gestione ed archiviazione delle commesse contrattuali.</p></div>
          <Button onClick={() => { resetWizard(); setIsNewJobOpen(true); }} className="gap-2 rounded-xl shadow-lg h-11 px-6"><Plus className="h-4 w-4" /> Nuovo Contratto</Button>
        </div>

        {isJobsLoading ? <div className="flex items-center justify-center h-64 bg-white rounded-3xl"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : (
          <div className="space-y-6">
            <Card className="p-6 shadow-sm border-none bg-white">
              <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-6 items-end">
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Protocollo</Label><Input placeholder="PRT-..." value={protocolFilter} onChange={e=>setProtocolFilter(e.target.value)} /></div>
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Cliente</Label><Input placeholder="Filtra azienda..." value={clientFilter} onChange={e=>setClientFilter(e.target.value)} /></div>
                
                {isAdminOrOffice && (
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black">Consulente Emittente</Label>
                    <Select value={creatorFilter} onValueChange={setCreatorFilter}>
                      <SelectTrigger><SelectValue placeholder="Tutti" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tutti i consulenti</SelectItem>
                        {allUsers.filter(u => u.role !== 'ufficio').map(u => (
                          <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Stato Incassi</Label><Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}><SelectTrigger><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem><SelectItem value="saldato">Saldato</SelectItem><SelectItem value="da_incassare">Da Incassare</SelectItem><SelectItem value="insoluto">Insoluto</SelectItem></SelectContent></Select></div>
                <Button variant="ghost" onClick={() => { setProtocolFilter(""); setClientFilter(""); setCreatorFilter("all"); setPaymentStatusFilter("all"); setDateFrom(""); setDateTo(""); }}>Reset</Button>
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
                        const canArchive = job.globalStatus === 'completed' && job.paymentStatus === 'saldato' && job.status !== 'archived';
                        const creator = allUsers.find(u => u.id === job.createdBy);
                        const isTakenInCharge = (job.globalAssignedToIds || []).length > 0;

                        // Calcolo progresso basato su tutte le checklist
                        const totalChecks = (job.globalChecklist?.length || 0) + 
                                           (job.items?.flatMap(i => i.operationalChecklist || []).length || 0);
                        const completedChecks = (job.globalChecklist?.filter(c => c.completed).length || 0) + 
                                               (job.items?.flatMap(i => i.operationalChecklist || []).filter(c => c.completed).length || 0);
                        const progress = totalChecks > 0 ? Math.round((completedChecks / totalChecks) * 100) : 0;

                        return (
                          <TableRow key={job.id} className="hover:bg-slate-50/50 h-16 group">
                            <TableCell className="pl-6">
                              <div className="flex flex-col">
                                <span className="font-black text-primary uppercase text-sm">{job.id}</span>
                                {isTakenInCharge && (
                                  <Badge variant="outline" className="w-fit bg-blue-50 text-blue-700 border-blue-100 text-[8px] font-black uppercase px-1.5 h-4 mt-1">
                                    <UserCheck className="h-2 w-2 mr-1" /> Presa in carico
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="font-bold text-xs uppercase">{allClients.find(c=>c.id===job.clientId)?.name}</TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="text-[10px] font-black uppercase text-slate-600">{creator?.name || 'N/D'}</span>
                                <span className="text-[9px] font-bold text-slate-400 uppercase">{creator?.role}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="font-black text-xs text-slate-800">€{((job.value || 0) * 1.22).toLocaleString('it-IT')}</span>
                                <Badge variant="outline" className={cn("w-fit text-[8px] uppercase font-black h-4 mt-1", job.paymentStatus === 'saldato' ? "bg-green-50 text-green-700 border-green-100" : "bg-slate-50 border-slate-200")}>
                                  {job.paymentStatus?.replace('_', ' ')}
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1.5">
                                <div className="flex justify-between items-center">
                                  <span className="text-[9px] font-black uppercase text-slate-400">Completato</span>
                                  <span className="text-[9px] font-black text-primary">{progress}%</span>
                                </div>
                                <Progress value={progress} className="h-1.5 shadow-inner" />
                              </div>
                            </TableCell>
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
                        );
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </Tabs>
          </div>
        )}

        {/* Modal Sintesi Contratto */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">{selectedViewContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Sintesi Pratica Contrattuale</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintContract}>
                    <Printer className="h-4 w-4" /> Stampa Anteprima
                  </Button>
                  <Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px] flex items-center", selectedViewContract?.status === 'active' ? "bg-green-600 text-white" : "bg-slate-400 text-white")}>{selectedViewContract?.status}</Badge>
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
                    <div className="p-10 max-w-5xl mx-auto space-y-10 pb-20">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><Building2 className="h-3 w-3" /> Anagrafica Cliente</h4>
                          <div>
                            <p className="font-black text-lg text-slate-800 uppercase">{selectedViewClient?.name}</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase">{selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">P.IVA: {selectedViewClient?.vatNumber}</p>
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline e Valore</h4>
                          <div className="grid grid-cols-2 gap-4">
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Data di Stipula</p><p className="font-bold text-xs">{selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p></div>
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Creato Da</p><p className="font-bold text-xs uppercase text-primary">{allUsers.find(u=>u.id===selectedViewContract?.createdBy)?.name}</p></div>
                            <div className="col-span-2 pt-2 border-t"><p className="text-[9px] font-black text-slate-400 uppercase">Valore Totale Lordo</p><p className="font-black text-lg text-emerald-600">€{((selectedViewContract?.value || 0) * 1.22).toLocaleString('it-IT')}</p></div>
                          </div>
                        </Card>
                      </div>

                      <div className="space-y-6">
                        <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2"><Layers className="h-4 w-4 text-primary" /> Oggetto della Commissione (Servizi)</h4>
                        <div className="grid gap-4">
                          {selectedViewContract?.items?.map((item, idx) => (
                            <Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden">
                              <div className="p-6 bg-slate-50/50 flex items-center justify-between border-b">
                                <div>
                                  <p className="font-black text-sm text-slate-800 uppercase">{item.name}</p>
                                  <p className="text-[9px] font-bold text-muted-foreground uppercase">Quantità: {item.qty} • Prezzo Unitario: €{item.price.toLocaleString('it-IT')}</p>
                                </div>
                                <Badge variant="outline" className="font-black text-[9px] uppercase px-3 h-6">{item.status}</Badge>
                              </div>
                              {item.trainees && item.trainees.length > 0 && (
                                <div className="p-6 space-y-4">
                                  <p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Partecipanti Associati ({item.trainees.length})</p>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {item.trainees.map((t, tIdx) => (
                                      <div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-1 border border-slate-100 shadow-inner">
                                        <div className="flex items-center justify-between"><span className="font-black text-xs text-slate-700 uppercase">{t.name}</span>{t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}</div>
                                        <div className="grid grid-cols-2 gap-2 text-[9px] font-bold text-slate-500 uppercase"><span>Ruolo: {t.jobRole || 'N/D'}</span><span className="text-right">{t.birthPlace}, {t.birthDate}</span></div>
                                        <div className="pt-1 mt-1 border-t border-slate-200 flex items-center gap-3">
                                          {t.email && <span className="text-[9px] flex items-center gap-1"><Mail className="h-2.5 w-2.5" /> {t.email}</span>}
                                          {t.phone && <span className="text-[9px] flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {t.phone}</span>}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </Card>
                          ))}
                        </div>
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
                                    <div className="p-2 bg-white rounded-lg border text-primary"><FileText className="h-4 w-4" /></div>
                                    <div className="flex flex-col"><span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span><span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span></div>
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
                            <div className="space-y-1">
                              <p className="text-lg font-black text-slate-800 uppercase">{selectedViewClient?.name}</p>
                              <p className="text-[10px] font-medium text-slate-600">Sede Operativa: {selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p>
                              <p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {selectedViewClient?.vatNumber}</p>
                              <p className="text-[10px] font-medium text-slate-600">Email: {selectedViewClient?.email}</p>
                            </div>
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
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-black uppercase text-slate-400">Importo (€)</Label>
                            <Input type="number" step="0.01" className="h-11 font-black text-primary" value={newPaymentAmount} onChange={e=>setNewPaymentAmount(e.target.value)} />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-black uppercase text-slate-400">Data Incasso</Label>
                            <Input type="date" className="h-11" value={newPaymentDate} onChange={e=>setNewPaymentDate(e.target.value)} />
                          </div>
                          <div className="md:col-span-2 space-y-1.5">
                            <Label className="text-[10px] font-black uppercase text-slate-400">Metodologia di Pagamento</Label>
                            <Select value={newPaymentMethod} onValueChange={setNewPaymentMethod}>
                              <SelectTrigger className="h-11 font-bold">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="contanti">Contanti</SelectItem>
                                <SelectItem value="assegno">Assegno</SelectItem>
                                <SelectItem value="bonifico">Bonifico</SelectItem>
                                <SelectItem value="carta_credito">Carta di Credito</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <Button className="w-full h-12 rounded-xl font-black gap-2" onClick={handleAddPayment} disabled={!newPaymentAmount}><Plus className="h-4 w-4" /> Aggiungi Pagamento</Button>
                      </Card>

                      <div className="space-y-4">
                        <h4 className="text-xs font-black uppercase text-slate-500 border-b pb-2 flex items-center gap-2"><History className="h-4 w-4" /> Storico Incassi</h4>
                        {selectedPaymentContract?.payments && selectedPaymentContract.payments.length > 0 ? (
                          <div className="space-y-2">
                            {selectedPaymentContract.payments.map((p) => (
                              <Card key={p.id} className="p-4 bg-white border-none shadow-sm flex items-center justify-between group">
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-slate-100 rounded-lg text-slate-500">
                                    <Clock className="h-4 w-4" />
                                  </div>
                                  <div>
                                    <p className="font-black text-sm text-slate-800">€{p.amount.toLocaleString('it-IT')}</p>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase">{p.date} • {p.method.replace('_', ' ')}</p>
                                  </div>
                                </div>
                                {p.note && (
                                  <TooltipProvider>
                                    <Tooltip>
                                      <TooltipTrigger>
                                        <Info className="h-4 w-4 text-slate-300" />
                                      </TooltipTrigger>
                                      <TooltipContent className="bg-slate-800 text-white border-none p-3 rounded-xl max-w-[200px]">
                                        <p className="text-[10px] font-medium leading-relaxed">{p.note}</p>
                                      </TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                )}
                              </Card>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[10px] italic text-muted-foreground text-center py-4">Nessun incasso registrato.</p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-center justify-between border-b pb-2">
                        <h4 className="text-xs font-black uppercase text-slate-500 flex items-center gap-2"><Clock className="h-4 w-4" /> Piano Rateale</h4>
                        <Button variant="outline" size="sm" className="h-7 text-[9px] font-black uppercase" onClick={handleAddInstallmentManual}><Plus className="h-3 w-3 mr-1" /> Aggiungi Rata</Button>
                      </div>

                      {(!selectedPaymentContract?.installments || selectedPaymentContract.installments.length === 0) && (
                        <Card className="p-6 bg-slate-50 border-dashed border-2 flex flex-col items-center gap-4 rounded-3xl">
                          <p className="text-[10px] font-bold text-slate-400 uppercase text-center">Nessun piano rateale definito</p>
                          <div className="flex items-center gap-2">
                            <Input type="number" min="1" className="w-16 h-8 text-xs font-black text-center" value={genInstallmentsCount} onChange={e=>setGenInstallmentsCount(e.target.value)} />
                            <Button size="sm" className="h-8 text-[9px] font-black uppercase px-4" onClick={handleGeneratePlan}>Genera Piano</Button>
                          </div>
                        </Card>
                      )}

                      <div className="space-y-3">
                        {selectedPaymentContract?.installments?.map((inst, idx) => (
                          <Card key={idx} className={cn("p-4 rounded-2xl border-2 transition-all group", inst.paid ? "bg-green-50 border-green-100" : "bg-white border-transparent shadow-sm")}>
                            <div className="flex items-center gap-4">
                              <Checkbox checked={inst.paid} onCheckedChange={() => handleToggleInstallment(idx)} />
                              <div className="flex-1 grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <Label className="text-[8px] font-black uppercase text-slate-400 ml-1">Scadenza</Label>
                                  <Input 
                                    className="h-8 text-[10px] font-bold bg-slate-50/50 border-none shadow-inner rounded-lg" 
                                    value={inst.date} 
                                    onChange={e => handleUpdateInstallment(idx, { date: e.target.value })}
                                    disabled={inst.paid}
                                  />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-[8px] font-black uppercase text-slate-400 ml-1">Importo (€)</Label>
                                  <Input 
                                    type="number"
                                    step="0.01"
                                    className="h-8 text-[10px] font-black text-primary bg-slate-50/50 border-none shadow-inner rounded-lg" 
                                    value={inst.amount} 
                                    onChange={e => handleUpdateInstallment(idx, { amount: parseFloat(e.target.value) || 0 })}
                                    disabled={inst.paid}
                                  />
                                </div>
                              </div>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" 
                                onClick={() => handleRemoveInstallment(idx)}
                                disabled={inst.paid}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" onClick={() => setViewingPaymentsId(null)} className="font-bold rounded-xl px-10 h-12">Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Lavorazione Ufficio */}
        <Dialog open={!!viewingOperationalId} onOpenChange={(open) => !open && setViewingOperationalId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-blue-600 text-white rounded-2xl shadow-lg shadow-blue-200"><ListTodo className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black uppercase tracking-tight">Lavorazione Ufficio: {selectedOperationalContract?.id}</DialogTitle>
                    <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em]">{allClients.find(c=>c.id===selectedOperationalContract?.clientId)?.name}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-6">
                  <div className="text-right space-y-1">
                    <p className="text-[9px] font-black uppercase text-slate-400">Avanzamento Globale</p>
                    <div className="flex items-center gap-3">
                      {(() => {
                        const total = (selectedOperationalContract?.globalChecklist?.length || 0) + (selectedOperationalContract?.items?.reduce((acc, i)=>acc+(i.operationalChecklist?.length || 0), 0) || 0);
                        const done = (selectedOperationalContract?.globalChecklist?.filter(c=>c.completed).length || 0) + (selectedOperationalContract?.items?.reduce((acc, i)=>acc+(i.operationalChecklist?.filter(c=>c.completed).length || 0), 0) || 0);
                        const perc = total > 0 ? Math.round((done / total) * 100) : 0;
                        return (
                          <>
                            <Progress value={perc} className="h-2 w-32 shadow-inner" />
                            <span className="text-xs font-black text-blue-600">{perc}%</span>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden bg-slate-50/30">
              <ScrollArea className="h-full">
                <div className="p-10 space-y-8">
                  <div className="max-w-5xl mx-auto">
                    <Card className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden">
                      <CardHeader className="bg-slate-50/80 border-b py-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-blue-600 text-white rounded-xl shadow-sm">
                            <Users className="h-5 w-5" />
                          </div>
                          <div>
                            <CardTitle className="text-sm font-black uppercase tracking-tight">Assegnazione Team Operativo</CardTitle>
                            <CardDescription className="text-[10px] font-bold uppercase">Seleziona i membri dell'ufficio incaricati della pratica</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="p-6">
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                          {allUsers.filter(u => u.role === 'ufficio' || u.role === 'superadmin' || u.role === 'capo area').map(u => (
                            <div 
                              key={u.id} 
                              className={cn(
                                "flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer hover:bg-slate-50",
                                (selectedOperationalContract?.globalAssignedToIds || []).includes(u.id) ? "border-blue-600 bg-blue-50 ring-1 ring-blue-100" : "border-slate-100"
                              )}
                              onClick={() => toggleAssignment(u.id)}
                            >
                              <Checkbox checked={(selectedOperationalContract?.globalAssignedToIds || []).includes(u.id)} onCheckedChange={() => toggleAssignment(u.id)} />
                              <div className="flex flex-col min-w-0">
                                <span className="text-xs font-black text-slate-700 uppercase truncate">{u.name}</span>
                                <span className="text-[8px] font-bold text-muted-foreground uppercase">{u.role}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="max-w-5xl mx-auto space-y-6">
                    <div className="flex items-center justify-between border-b pb-3">
                      <h4 className="text-[11px] font-black uppercase text-slate-800 flex items-center gap-2 tracking-widest"><ShieldCheck className="h-4 w-4 text-blue-600" /> Checklist Amministrativa Globale</h4>
                      <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-blue-600 hover:bg-blue-50" onClick={() => { setTargetTemplateItemIdx('global'); setIsTemplateModalOpen(true); }}>
                        <FolderPlus className="h-3 w-3 mr-1" /> Importa Template
                      </Button>
                    </div>
                    <div className="space-y-3">
                      <div className="flex gap-2 max-w-2xl">
                        <Input 
                          placeholder="Nuovo compito amministrativo..." 
                          className="h-10 text-xs rounded-xl border-none bg-white shadow-inner" 
                          value={newCheckLabels[`${selectedOperationalContract?.id}-global`] || ""} 
                          onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedOperationalContract?.id}-global`]: e.target.value })} 
                          onKeyDown={e => e.key === 'Enter' && handleAddCustomCheck(selectedOperationalContract!.id, 'global')}
                        />
                        <Button size="sm" className="h-10 w-10 p-0 rounded-xl font-black bg-blue-600 hover:bg-blue-700" onClick={() => handleAddCustomCheck(selectedOperationalContract!.id, 'global')}>
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {selectedOperationalContract?.globalChecklist?.map((item, cIdx) => (
                          <div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all shadow-sm group relative overflow-hidden", item.completed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100")}>
                            {item.completed && <div className="absolute left-0 top-0 bottom-0 w-1 bg-green-500" />}
                            <Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(selectedOperationalContract!.id, 'global', item.id)} className={item.completed ? "border-green-500 text-green-500" : ""} />
                            <div className="flex-1">
                              {editingCheckId === item.id ? (
                                <div className="flex gap-2">
                                  <Input className="h-8 text-xs font-bold" value={editingCheckLabel} onChange={e=>setEditingCheckLabel(e.target.value)} autoFocus />
                                  <Button size="sm" className="h-8 px-2" onClick={() => handleUpdateCheckLabel(selectedOperationalContract!.id, 'global')}><Check className="h-3 w-3" /></Button>
                                </div>
                              ) : (
                                <div className="space-y-0.5">
                                  <p className={cn("text-xs font-bold uppercase", item.completed ? "line-through text-slate-400" : "text-slate-700")}>{item.label}</p>
                                  {item.completed && item.completedAt && (
                                    <p className="text-[8px] font-black text-green-600 uppercase flex items-center gap-1">
                                      <CheckCircle className="h-2.5 w-2.5" /> Chiuso da {item.completedBy} il {item.completedAt}
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, 'global', cIdx, 'up')}><ChevronUp className="h-3 w-3" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, 'global', cIdx, 'down')}><ChevronDown className="h-3 w-3" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-blue-600" onClick={() => { setEditingCheckId(item.id); setEditingCheckLabel(item.label); }}><Edit2 className="h-3 w-3" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveCheckItem(selectedOperationalContract!.id, 'global', item.id)}><Trash2 className="h-3 w-3" /></Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <Separator className="max-w-5xl mx-auto" />

                  <div className="max-w-5xl mx-auto space-y-8 pb-20">
                    <div className="flex items-center justify-between border-b pb-3">
                      <h4 className="text-[11px] font-black uppercase text-slate-800 flex items-center gap-2 tracking-widest"><Layers className="h-4 w-4 text-blue-600" /> Checklist Tecniche per Prestazione</h4>
                    </div>
                    <div className="space-y-8">
                      {selectedOperationalContract?.items?.map((item, idx) => (
                        <Card key={idx} className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden group/item border-l-4 border-l-blue-100 hover:border-l-blue-500 transition-all">
                          <div className="p-5 bg-slate-50/80 border-b flex items-center justify-between">
                            <div className="flex items-center gap-4 min-w-0 pr-4">
                              <div className="p-2 bg-white rounded-xl border text-blue-600"><Briefcase className="h-5 w-5" /></div>
                              <div className="flex flex-col min-w-0">
                                <span className="text-sm font-black uppercase text-slate-800 truncate leading-tight">{item.name}</span>
                                <Button variant="ghost" size="sm" className="h-6 text-[8px] font-black uppercase text-blue-600 p-0 w-fit hover:bg-transparent" onClick={() => { setTargetTemplateItemIdx(idx); setIsTemplateModalOpen(true); }}>
                                  <FolderPlus className="h-2.5 w-2.5 mr-1" /> Importa Template Tecnico
                                </Button>
                              </div>
                            </div>
                            <Select value={item.status} onValueChange={(v) => {
                              if (v === 'suspended') { setTargetSuspensionItemIdx(idx); setIsSuspensionModalOpen(true); }
                              else { 
                                const next = JSON.parse(JSON.stringify(selectedOperationalContract.items)); 
                                next[idx].status = v; 
                                updateJob(selectedOperationalContract.id, { items: next }); 
                              }
                            }}>
                              <SelectTrigger className="h-9 w-40 text-[10px] font-black uppercase rounded-xl border-none bg-white shadow-sm ring-1 ring-slate-200"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="pending">In attesa</SelectItem>
                                <SelectItem value="in_progress">In corso</SelectItem>
                                <SelectItem value="completed" className="text-green-600 font-bold">Eseguito</SelectItem>
                                <SelectItem value="suspended" className="text-destructive font-bold">Sospeso</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="p-8 space-y-6">
                            <div className="flex gap-2 max-w-xl">
                              <Input 
                                placeholder="Aggiungi compito tecnico per questo servizio..." 
                                className="h-10 text-xs rounded-xl border-none bg-slate-50 shadow-inner" 
                                value={newCheckLabels[`${selectedOperationalContract.id}-${idx}`] || ""} 
                                onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedOperationalContract.id}-${idx}`]: e.target.value })} 
                                onKeyDown={e => e.key === 'Enter' && handleAddCustomCheck(selectedOperationalContract.id, idx)}
                              />
                              <Button size="sm" className="h-10 w-10 p-0 rounded-xl font-black bg-blue-600" onClick={() => handleAddCustomCheck(selectedOperationalContract.id, idx)}>
                                <Plus className="h-4 w-4" />
                              </Button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {(item.operationalChecklist || []).map((chk, chkIdx) => (
                                <div key={chk.id} className={cn("flex items-center gap-3 p-4 rounded-2xl border group/chk transition-all relative overflow-hidden", chk.completed ? "bg-green-50/20 border-green-100" : "bg-white border-slate-100 shadow-sm")}>
                                  {chk.completed && <div className="absolute left-0 top-0 bottom-0 w-1 bg-green-400" />}
                                  <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklistItem(selectedOperationalContract.id, idx, chk.id)} className={chk.completed ? "border-green-500 text-green-500" : ""} />
                                  <div className="flex-1">
                                    {editingCheckId === chk.id ? (
                                      <div className="flex gap-1">
                                        <Input className="h-8 text-[10px] font-bold" value={editingCheckLabel} onChange={e=>setEditingCheckLabel(e.target.value)} autoFocus />
                                        <Button size="sm" className="h-8 px-1.5" onClick={() => handleUpdateCheckLabel(selectedOperationalContract.id, idx)}><Check className="h-3 w-3" /></Button>
                                      </div>
                                    ) : (
                                      <div className="space-y-0.5">
                                        <p className={cn("text-[10px] font-black uppercase leading-tight", chk.completed ? "line-through text-slate-400" : "text-slate-700")}>{chk.label}</p>
                                        {chk.completed && chk.completedAt && (
                                          <p className="text-[7px] font-bold text-green-600 uppercase italic">Eseguito da {chk.completedBy} il {chk.completedAt}</p>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                  <div className="flex gap-0.5 opacity-0 group-hover/chk:opacity-100 transition-opacity">
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract.id, idx, chkIdx, 'up')}><ChevronUp className="h-3 w-3" /></Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract.id, idx, chkIdx, 'down')}><ChevronDown className="h-3 w-3" /></Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-blue-600" onClick={() => { setEditingCheckId(chk.id); setEditingCheckLabel(chk.label); }}><Edit2 className="h-3 w-3" /></Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveCheckItem(selectedOperationalContract.id, idx, chk.id)}><Trash2 className="h-3 w-3" /></Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {selectedOperationalContract?.officeNotes && (
                  <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 uppercase text-[9px] font-black px-3 h-8 gap-2">
                    <MessageSquare className="h-3 w-3" /> Note Presenti
                  </Badge>
                )}
              </div>
              <Button variant="outline" onClick={() => setViewingOperationalId(null)} className="font-bold rounded-xl px-10 h-12 uppercase text-[10px] tracking-widest">Chiudi Lavorazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Sospensione Lavorazione */}
        <Dialog open={isSuspensionModalOpen} onOpenChange={setIsSuspensionModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 bg-amber-50 border-b border-amber-100">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-amber-100 text-amber-600 rounded-2xl shadow-sm"><AlertTriangle className="h-8 w-8" /></div>
                <div><DialogTitle className="text-xl font-black text-amber-900">Blocco Lavorazione</DialogTitle></div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Descrivi l'impedimento tecnico *</Label>
                <Textarea 
                  placeholder="Indica il motivo della sospensione (es. dati mancanti, documenti non pervenuti)..." 
                  className="min-h-[150px] rounded-2xl border-slate-200 bg-slate-50 font-medium" 
                  value={suspensionData} 
                  onChange={e=>setSuspensionReason(e.target.value)} 
                />
              </div>
            </div>
            <DialogFooter className="p-8 bg-slate-50 border-t flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={()=>{setIsSuspensionModalOpen(false); setTargetSuspensionItemIdx(null);}} className="font-bold">Annulla</Button>
              <Button onClick={handleConfirmSuspension} disabled={!suspensionData.trim()} className="bg-amber-600 hover:bg-amber-700 text-white font-black px-10 rounded-xl h-12">Invia Segnalazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Wizard Nuovo Contratto */}
        <Dialog open={isNewJobOpen} onOpenChange={(open) => { setIsNewJobOpen(open); if(!open) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><PlusCircle className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black">{editingJobId ? 'Modifica Contratto' : 'Emissione Nuova Pratica'}</DialogTitle>
                    <p className="text-xs text-primary font-bold uppercase">Step {wizardStep} di 5</p>
                  </div>
                </div>
                <div className="flex gap-1.5">{[1,2,3,4,5].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= wizardStep ? "bg-primary" : "bg-slate-200")} />))}</div>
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
                        <Button variant="outline" className="rounded-xl font-bold gap-2" onClick={() => setIsAddClientModalOpen(true)}>
                          <UserPlus className="h-4 w-4" /> Nuovo Cliente
                        </Button>
                        <Button variant="outline" className="rounded-xl font-bold gap-2" onClick={() => setIsImportQuoteModalOpen(true)}>
                          <FileBadge className="h-4 w-4" /> Importa da preventivo
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input placeholder="Cerca cliente esistente (min. 2 lettere)..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e=>setClientSearch(e.target.value)} />
                      </div>
                      {clientSearch.trim().length >= 2 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {allClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).slice(0, 6).map(c => (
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
                        <Button 
                          variant={selectedWizardCategory === 'all' ? 'default' : 'ghost'}
                          className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left leading-tight whitespace-normal"
                          onClick={() => { setSelectedWizardCategory('all'); setSelectedWizardSubcategory('all'); }}
                        >
                          Tutte le categorie
                        </Button>
                        {categories.map(cat => (
                          <Button 
                            key={cat.id} 
                            variant={selectedWizardCategory === cat.name ? 'default' : 'ghost'} 
                            className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left leading-tight whitespace-normal"
                            onClick={() => { setSelectedWizardCategory(cat.name); setSelectedWizardSubcategory('all'); }}
                          >
                            {cat.name}
                          </Button>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                  <div className="flex-1 flex flex-col min-h-0 bg-white">
                    <div className="p-6 border-b flex flex-col gap-4">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                          placeholder="Cerca prestazione o servizio..." 
                          className="pl-9 h-11 rounded-xl border-none bg-slate-50 shadow-inner font-medium" 
                          value={serviceSearch} 
                          onChange={e=>setServiceSearch(e.target.value)} 
                        />
                      </div>
                      
                      {selectedWizardCategory !== 'all' && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          <Button 
                            variant={selectedWizardSubcategory === 'all' ? 'default' : 'outline'} 
                            size="sm" 
                            onClick={() => setSelectedWizardSubcategory('all')} 
                            className="h-7 text-[9px] font-black uppercase rounded-full"
                          >
                            Tutte le Sottocategorie
                          </Button>
                          {categories.find(c => c.name === selectedWizardCategory)?.subcategories.map((sub, idx) => (
                            <Button 
                              key={idx} 
                              variant={selectedWizardSubcategory === sub ? 'default' : 'outline'} 
                              size="sm" 
                              onClick={() => setSelectedWizardSubcategory(sub)} 
                              className="h-7 text-[9px] font-black uppercase rounded-full"
                            >
                              {sub}
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>
                    <ScrollArea className="flex-1 p-8 bg-slate-50/30">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {catalogServices.filter(s => 
                          (selectedWizardCategory === 'all' || s.category === selectedWizardCategory) && 
                          (selectedWizardSubcategory === 'all' || s.subcategory === selectedWizardSubcategory) &&
                          s.name.toLowerCase().includes(serviceSearch.toLowerCase())
                        ).map(service => (
                          <Card key={service.id} className={cn("p-5 cursor-pointer border-2 transition-all hover:shadow-md", newContractData.items?.some(i=>i.serviceId===service.id) ? "border-primary bg-primary/5" : "border-transparent bg-white shadow-sm")} onClick={() => {
                            const items = newContractData.items || [];
                            if (items.some(i=>i.serviceId===service.id)) setNewContractData({...newContractData, items: items.filter(i=>i.serviceId!==service.id)});
                            else setNewContractData({...newContractData, items: [...items, { serviceId: service.id, name: service.name, description: service.description, qty: 1, price: service.price, taxRate: 22, status: 'pending', trainees: [] }]});
                          }}>
                            <div className="flex justify-between items-center">
                              <div className="space-y-1">
                                <p className="font-black uppercase text-xs text-slate-800 leading-tight">{service.name}</p>
                                <p className="text-[10px] font-bold text-muted-foreground uppercase">{service.category} {service.subcategory ? `• ${service.subcategory}` : ''}</p>
                              </div>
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
                            <div className="flex-1 min-w-0">
                              <p className="font-black uppercase text-sm text-slate-800">{item.name}</p>
                              <p className="text-[10px] font-bold text-primary uppercase opacity-70 tracking-widest">{item.serviceId}</p>
                            </div>
                            <div className="flex items-center gap-8">
                              <div className="space-y-2 text-center">
                                <Label className="text-[10px] font-black uppercase text-slate-400">Quantità</Label>
                                <Input 
                                  type="number" 
                                  min={1} 
                                  className="w-20 h-11 text-center font-black rounded-xl bg-slate-50 border-none shadow-inner" 
                                  value={item.qty} 
                                  onChange={e => {
                                    const next = [...(newContractData.items||[])];
                                    next[idx].qty = parseInt(e.target.value) || 1;
                                    setNewContractData({...newContractData, items: next});
                                  }} 
                                />
                              </div>
                              <div className="space-y-2 text-right">
                                <Label className="text-[10px] font-black uppercase text-slate-400">Prezzo Un. (€)</Label>
                                <Input 
                                  type="number" 
                                  step="0.01" 
                                  className="w-32 h-11 text-right font-black text-primary rounded-xl bg-slate-50 border-none shadow-inner" 
                                  value={item.price} 
                                  onChange={e => {
                                    const next = [...(newContractData.items||[])];
                                    next[idx].price = parseFloat(e.target.value) || 0;
                                    setNewContractData({...newContractData, items: next});
                                  }} 
                                />
                              </div>
                              <Button variant="ghost" size="icon" className="h-11 w-11 text-destructive hover:bg-red-50 rounded-xl" onClick={() => setNewContractData({...newContractData, items: newContractData.items?.filter((_, i)=>i!==idx)}) }><Trash2 className="h-5 w-5" /></Button>
                            </div>
                          </Card>

                          {isTraining && (
                            <Card className="p-8 rounded-[2rem] bg-white shadow-md border-none space-y-6">
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-primary/10 text-primary rounded-xl"><Users className="h-5 w-5" /></div>
                                  <div>
                                    <h4 className="text-sm font-black uppercase">Gestione Corsisti ({item.trainees?.length || 0})</h4>
                                    <p className="text-[10px] text-muted-foreground uppercase font-bold">Configura i partecipanti per {item.name}</p>
                                  </div>
                                </div>
                                <div className="flex gap-2">
                                  <Button variant="outline" size="sm" className="rounded-lg font-bold text-[10px] uppercase gap-2 border-green-600 text-green-600" onClick={() => { setTargetTraineeItemIdx(idx); traineeExcelInputRef.current?.click(); }}>
                                    <FileSpreadsheet className="h-3 w-3" /> Importa Excel
                                  </Button>
                                  <Button variant="outline" size="sm" className="rounded-lg font-bold text-[10px] uppercase gap-2 border-primary text-primary" onClick={() => { setTargetTraineeItemIdx(idx); traineeFileInputRef.current?.click(); }} disabled={isScanningTrainees}>
                                    {isScanningTrainees ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />} Scan AI
                                  </Button>
                                  
                                  {allInsertedTrainees.length > 0 && (
                                    <Popover>
                                      <PopoverTrigger asChild>
                                        <Button variant="outline" size="sm" className="rounded-lg font-bold text-[10px] uppercase gap-2">
                                          <UserCheck className="h-3 w-3" /> Importa già inseriti
                                        </Button>
                                      </PopoverTrigger>
                                      <PopoverContent className="w-80 p-0" align="end">
                                        <div className="p-3 border-b bg-slate-50"><p className="text-[10px] font-black uppercase text-slate-500">Seleziona corsisti già presenti in questo contratto</p></div>
                                        <ScrollArea className="h-[250px]">
                                          <div className="p-2 space-y-1">
                                            {allInsertedTrainees.filter(t => !item.trainees?.some(it => it.name === t.name)).map((t, tIdx) => (
                                              <div key={tIdx} className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-lg cursor-pointer group" onClick={() => {
                                                const next = [...(newContractData.items || [])];
                                                next[idx].trainees = [...(next[idx].trainees || []), t];
                                                setNewContractData({ ...newContractData, items: next });
                                              }}>
                                                <div className="flex flex-col">
                                                  <span className="text-[11px] font-black uppercase">{t.name}</span>
                                                  <span className="text-[9px] text-muted-foreground">{t.jobRole}</span>
                                                </div>
                                                <Plus className="h-3 w-3 text-primary opacity-0 group-hover:opacity-100" />
                                              </div>
                                            ))}
                                            {allInsertedTrainees.filter(t => !item.trainees?.some(it => it.name === t.name)).length === 0 && (
                                              <p className="p-4 text-center text-[10px] italic text-muted-foreground">Nessun altro corsista disponibile.</p>
                                            )}
                                          </div>
                                        </ScrollArea>
                                      </PopoverContent>
                                    </Popover>
                                  )}
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {item.trainees?.map((t, tIdx) => (
                                  <div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between border group transition-all hover:ring-2 ring-primary/10">
                                    <div className="flex flex-col gap-0.5">
                                      <div className="flex items-center gap-2">
                                        <span className="font-black text-xs text-slate-700 uppercase">{t.name}</span>
                                        {t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}
                                      </div>
                                      <p className="text-[9px] font-bold text-muted-foreground uppercase">{t.jobRole} • {t.birthPlace} ({t.birthDate})</p>
                                    </div>
                                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => { setTraineeForm(t); setEditingTraineeInfo({ itemIdx: idx, traineeIdx: tIdx }); }}><Edit2 className="h-4 w-4" /></Button>
                                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => {
                                        const next = [...(newContractData.items || [])];
                                        next[idx].trainees = next[idx].trainees?.filter((_, i) => i !== tIdx);
                                        setNewContractData({ ...newContractData, items: next });
                                      }}><X className="h-4 w-4" /></Button>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              <div className={cn("p-6 rounded-3xl border-2 border-dashed space-y-4 transition-colors", editingTraineeInfo?.itemIdx === idx ? "bg-primary/5 border-primary/20" : "bg-slate-50/50 border-slate-200")}>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400">Nominativo</Label><Input className="h-10 text-xs font-bold uppercase" value={traineeForm.name} onChange={e=>setTraineeForm({...traineeForm, name: e.target.value})} /></div>
                                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400">Mansione</Label><Input className="h-10 text-xs font-bold" value={traineeForm.jobRole} onChange={e=>setTraineeForm({...traineeForm, jobRole: e.target.value})} /></div>
                                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400">Luogo Nascita</Label><Input className="h-10 text-xs font-bold" value={traineeForm.birthPlace} onChange={e=>setTraineeForm({...traineeForm, birthPlace: e.target.value})} /></div>
                                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400">Data Nascita</Label><Input type="date" className="h-10 text-xs font-bold" value={traineeForm.birthDate} onChange={e=>setTraineeForm({...traineeForm, birthDate: e.target.value})} /></div>
                                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400">Email</Label><Input type="email" className="h-10 text-xs font-bold" value={traineeForm.email} onChange={e=>setTraineeForm({...traineeForm, email: e.target.value})} /></div>
                                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400">Telefono</Label><Input className="h-10 text-xs font-bold" value={traineeForm.phone} onChange={e=>setTraineeForm({...traineeForm, phone: e.target.value})} /></div>
                                </div>
                                <div className="flex items-center justify-between gap-4">
                                  <div className="flex items-center space-x-2">
                                    <Checkbox id={`free-${idx}`} checked={traineeForm.isFree} onCheckedChange={(v)=>setTraineeForm({...traineeForm, isFree: !!v})} />
                                    <Label htmlFor={`free-${idx}`} className="text-[10px] font-black uppercase text-green-600 cursor-pointer">Partecipazione in Omaggio</Label>
                                  </div>
                                  <Button className="h-11 px-10 rounded-xl font-black gap-2" onClick={() => handleAddOrUpdateTrainee(idx)}>
                                    {editingTraineeInfo?.itemIdx === idx ? <><Check className="h-4 w-4" /> Aggiorna</> : <><Plus className="h-4 w-4" /> Aggiungi Corsista</>}
                                  </Button>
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
                  <div className="max-w-4xl mx-auto space-y-10 pb-20">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                      <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-8">
                        <h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest border-b pb-2"><Percent className="h-4 w-4" /> Rettifiche Economiche</h4>
                        <RadioGroup value={newContractData.adjustmentType} onValueChange={(v:any)=>setNewContractData({...newContractData, adjustmentType: v})} className="grid grid-cols-3 gap-4">
                          <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", newContractData.adjustmentType === 'none' ? "bg-primary text-white border-primary shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'none', adjustmentPercentage:0})}><Label className="text-[9px] font-black uppercase cursor-pointer">Nessuna</Label></div>
                          <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", newContractData.adjustmentType === 'discount' ? "bg-green-600 text-white border-green-600 shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'discount'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Sconto</Label></div>
                          <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", newContractData.adjustmentType === 'surcharge' ? "bg-orange-600 text-white border-orange-600 shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'surcharge'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Maggior.</Label></div>
                        </RadioGroup>
                        {newContractData.adjustmentType !== 'none' && (
                          <div className="space-y-3 animate-in slide-in-from-top-2">
                            <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Percentuale Rettifica (%)</Label>
                            <Input type="number" value={newContractData.adjustmentPercentage} onChange={e=>setNewContractData({...newContractData, adjustmentPercentage: parseFloat(e.target.value)||0})} className="h-14 rounded-2xl text-2xl font-black text-center border-none bg-slate-50 shadow-inner" />
                          </div>
                        )}
                      </Card>
                      <div className="p-10 rounded-[2.5rem] bg-primary text-white shadow-2xl space-y-8 flex flex-col justify-center text-center">
                        <p className="text-[10px] font-black uppercase opacity-70 tracking-widest text-center">Riepilogo Totale Commissione</p>
                        <div className="space-y-2">
                          <p className="text-xs font-black uppercase tracking-widest opacity-60">Imponibile: €{adjustedTotal.toLocaleString('it-IT')}</p>
                          <p className="text-xs font-black uppercase tracking-widest opacity-60">IVA 22%: €{(adjustedTotal * 0.22).toLocaleString('it-IT')}</p>
                          <div className="h-px bg-white/20 my-4" />
                          <p className="text-5xl font-black tracking-tighter">€{(adjustedTotal * 1.22).toLocaleString('it-IT')}</p>
                        </div>
                      </div>
                    </div>
                    <Card className="p-8 bg-white rounded-[2.5rem] border-none shadow-xl space-y-6">
                      <div className="flex items-center gap-3 border-b pb-4"><Banknote className="h-5 w-5 text-primary" /><h4 className="text-sm font-black uppercase text-slate-800">Termini di Pagamento</h4></div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Metodologia</Label><Select value={newContractData.paymentMethod} onValueChange={v=>setNewContractData({...newContractData, paymentMethod:v})}><SelectTrigger className="h-12 rounded-2xl border-none bg-slate-50 shadow-inner font-bold"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="bonifico">Bonifico Bancario</SelectItem><SelectItem value="assegno">Assegno Circolare</SelectItem><SelectItem value="contanti">Contanti alla stipula</SelectItem></SelectContent></Select></div>
                        <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Acconto (€)</Label><Input type="number" step="0.01" value={newContractData.initialPayment} onChange={e=>setNewContractData({...newContractData, initialPayment:parseFloat(e.target.value)||0})} className="h-12 rounded-2xl border-none bg-slate-50 shadow-inner font-black text-primary" /></div>
                        <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Numero Rate Mensili</Label><Select value={newContractData.installmentsCount?.toString()} onValueChange={v=>setNewContractData({...newContractData, installmentsCount:parseInt(v)})}><SelectTrigger className="h-12 rounded-2xl border-none bg-slate-50 shadow-inner font-bold"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="1">Soluzione Unica</SelectItem><SelectItem value="2">2 Rate</SelectItem><SelectItem value="3">3 Rate</SelectItem><SelectItem value="4">4 Rate</SelectItem><SelectItem value="6">6 Rate</SelectItem><SelectItem value="12">12 Rate</SelectItem></SelectContent></Select></div>
                      </div>
                    </Card>
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 5 && (
                <ScrollArea className="h-full p-10 animate-in fade-in">
                  <div className="max-w-2xl mx-auto space-y-10 text-center pb-12">
                    <div className="inline-flex p-4 bg-primary/10 text-primary rounded-3xl mb-4"><PenTool className="h-12 w-12" /></div>
                    <h3 className="text-3xl font-black">Sottoscrizione Digitale</h3>
                    <p className="text-muted-foreground font-medium">Acquisisci la firma del committente per validare il contratto.</p>
                    
                    <Card className="p-8 rounded-[3rem] bg-white shadow-xl space-y-8 border-none">
                      <Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}>
                        <TabsList className="bg-slate-100 p-1 rounded-xl w-full">
                          <TabsTrigger value="grafica" className="flex-1 font-black text-[10px] uppercase">Grafica</TabsTrigger>
                          <TabsTrigger value="otp" className="flex-1 font-black text-[10px] uppercase">WhatsApp</TabsTrigger>
                          <TabsTrigger value="email_otp" className="flex-1 font-black text-[10px] uppercase">Email</TabsTrigger>
                        </TabsList>
                      </Tabs>

                      {signatureMethod === 'grafica' ? (
                        <div className="space-y-4 flex flex-col items-center">
                          <div className="bg-slate-50 border-2 border-dashed rounded-3xl w-full h-[250px] overflow-hidden shadow-inner relative">
                            <canvas ref={canvasRef} width={500} height={250} onMouseDown={()=>setIsDrawing(true)} onMouseMove={(e)=>{if(!isDrawing)return; const ctx=canvasRef.current?.getContext('2d'); const rect=canvasRef.current?.getBoundingClientRect(); if(ctx && rect){ ctx.lineWidth=2; ctx.lineCap='round'; ctx.lineTo(e.clientX-rect.left, e.clientY-rect.top); ctx.stroke(); ctx.beginPath(); ctx.moveTo(e.clientX-rect.left, e.clientY-rect.top); setHasSignature(true); } }} onMouseUp={()=>setIsDrawing(false)} className="w-full h-full cursor-crosshair touch-none" />
                          </div>
                          <Button variant="ghost" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,250);setHasSignature(false);}} className="text-[10px] font-black uppercase text-destructive">Pulisci Firma</Button>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {!otpSent ? (
                            <Button className="w-full h-14 bg-primary text-white font-black rounded-2xl shadow-lg shadow-primary/20" onClick={()=>{setRandomOtp(Math.floor(100000+Math.random()*900000).toString()); setOtpSent(true); toast({title:"OTP Inviato"}); }}>Genera Codice di Validazione</Button>
                          ) : (
                            <div className="space-y-4">
                              <Label className="text-[10px] font-black uppercase text-slate-400">Inserisci Codice Ricevuto</Label>
                              <Input className="h-16 text-center text-3xl font-black rounded-2xl tracking-[0.5em] shadow-inner border-none bg-slate-50" value={enteredOtp} onChange={e=>setEnteredOtp(e.target.value)} maxLength={6} />
                              <Button variant="link" size="sm" className="text-[10px] uppercase font-bold" onClick={()=>setOtpSent(false)}>Invia di nuovo</Button>
                            </div>
                          )}
                        </div>
                      )}
                    </Card>
                  </div>
                </ScrollArea>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => wizardStep > 1 ? setStep(wizardStep - 1) : setIsNewJobOpen(false)}>{wizardStep === 1 ? "Annulla" : "Indietro"}</Button>
              <div className="flex gap-3">
                {wizardStep < 5 ? (
                  <Button onClick={() => setStep(wizardStep + 1)} disabled={wizardStep === 1 && !newContractData.clientId} className="font-black px-12 rounded-2xl h-14 bg-primary text-white shadow-lg shadow-primary/20 gap-2">Prosegui <ChevronRight className="h-4 w-4" /></Button>
                ) : (
                  <>
                    <Button variant="outline" className="font-black px-8 rounded-2xl h-14 border-primary text-primary" onClick={() => handleSaveContract('draft')}>Salva in Bozza</Button>
                    <Button onClick={handleSaveContract('active')} disabled={signatureMethod === 'grafica' ? !hasSignature : enteredOtp !== randomOtp} className="font-black px-12 rounded-2xl h-14 bg-primary text-white shadow-lg shadow-primary/20 gap-2">Finalizza Contratto <CheckCircle2 className="h-5 w-5" /></Button>
                  </>
                )}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Nuovo Cliente all'interno del Wizard */}
        <Dialog open={isAddClientModalOpen} onOpenChange={setIsAddClientModalOpen}>
          <DialogContent className="sm:max-w-[900px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><UserPlus className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Registra Nuovo Cliente</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-primary">Inserimento rapida anagrafica per contratto</p>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 bg-slate-50/30">
              <ClientForm formData={wizardNewClientData} setFormData={setWizardNewClientData} />
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between">
              <Button variant="ghost" onClick={() => setIsAddClientModalOpen(false)}>Annulla</Button>
              <Button onClick={handleSaveWizardNewClient} className="font-black px-10 h-12 bg-primary text-white rounded-xl shadow-lg">Salva e Seleziona Cliente</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Importa da Preventivo */}
        <Dialog open={isImportQuoteModalOpen} onOpenChange={setIsImportQuoteModalOpen}>
          <DialogContent className="sm:max-w-[800px] h-[70vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><FileBadge className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Importa da Preventivo</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-primary">Seleziona una proposta accettata per generare il contratto</p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 p-6">
              <div className="grid gap-4">
                {quotes.filter(q => q.status === 'accepted' || q.status === 'pending').map(q => (
                  <Card key={q.id} className="p-5 flex items-center justify-between hover:bg-slate-50 transition-colors border-2 hover:border-primary/20 cursor-pointer group" onClick={() => handleImportQuote(q)}>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-primary uppercase text-sm">{q.id}</span>
                        <Badge variant="outline" className="text-[8px] font-black uppercase">{q.status}</Badge>
                      </div>
                      <p className="font-bold text-slate-700 uppercase">{q.clientName}</p>
                      <p className="text-[10px] text-muted-foreground uppercase">{q.items.length} servizi • Valore: €{(q.value * 1.22).toLocaleString('it-IT')}</p>
                    </div>
                    <ChevronRight className="h-5 w-5 text-slate-300 group-hover:text-primary transition-colors" />
                  </Card>
                ))}
                {quotes.length === 0 && (
                  <div className="text-center py-20 opacity-30"><FileText className="h-12 w-12 mx-auto" /><p className="text-sm font-bold uppercase mt-2">Nessun preventivo disponibile</p></div>
                )}
              </div>
            </ScrollArea>
            <DialogFooter className="p-6 border-t bg-slate-50/50">
              <Button variant="ghost" onClick={() => setIsImportQuoteModalOpen(false)}>Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Hidden inputs for trainee management */}
        <input 
          type="file" 
          className="hidden" 
          ref={traineeFileInputRef} 
          accept="image/*" 
          onChange={handleTraineeAiScan} 
        />
        <input 
          type="file" 
          className="hidden" 
          ref={traineeExcelInputRef} 
          accept=".xlsx,.xls" 
          onChange={(e) => {
            if (targetTraineeItemIdx !== null) {
              handleTraineeExcelImport(e, targetTraineeItemIdx);
            }
          }} 
        />
      </div>
    </DashboardLayout>
  );
}
