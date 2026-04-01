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

  const handleAddCustomCheck = (contractId: string, itemIdx: number | 'global') => {
    const key = `${contractId}-${itemIdx}`;
    const label = newCheckLabels[key];
    if (!label?.trim()) return;

    const job = allJobs.find(j => j.id === contractId);
    if (!job) return;

    const newCheck: OperationalChecklistItem = { id: `CHK-${Date.now()}`, label: label.trim(), completed: false };

    if (itemIdx === 'global') {
      const nextGlobal = [...(job.globalChecklist || []), newCheck];
      updateJob(contractId, { globalChecklist: nextGlobal });
    } else {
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
    const newGlobalStatus = (all.length > 0 && doneCount === all.length) ? 'completed' : doneCount > 0 ? 'in_progress' : 'pending';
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

  const resetWizard = () => {
    setStep(1); setEditingJobId(null); setClientSearch("");
    setNewContractData({ clientId: "", title: "", type: "consulenza", startDate: format(new Date(), 'yyyy-MM-dd'), items: [], clauses: [], value: 0, initialPayment: 0, paymentMethod: "bonifico", installmentsCount: 1, globalAssignedToIds: [], attachments: [], officeNotes: "" });
    setSignatureMethod('grafica'); setHasSignature(false); setOtpSent(false); setEnteredOtp("");
  };

  const toggleAssignment = (contractId: string, userId: string) => {
    const job = allJobs.find(j => j.id === contractId);
    if (!job) return;
    const current = job.globalAssignedToIds || [];
    const next = current.includes(userId) ? current.filter(id => id !== userId) : [...current, userId];
    updateJob(contractId, { globalAssignedToIds: next });
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Gestione Contratti</h1><p className="text-muted-foreground font-medium text-sm">Gestione ed archiviazione delle commesse contrattuali.</p></div>
          <div className="flex gap-2">
            <Button variant="outline" className="rounded-xl h-11 px-6 gap-2" onClick={() => { setProtocolFilter(""); setClientFilter(""); setCreatorFilter("all"); setPaymentStatusFilter("all"); setDateFrom(""); setDateTo(""); }}><RefreshCw className="h-4 w-4" /> Visualizza Tutto</Button>
            <Button onClick={() => { resetWizard(); setIsNewJobOpen(true); }} className="gap-2 rounded-xl shadow-lg h-11 px-6"><Plus className="h-4 w-4" /> Nuovo Contratto</Button>
          </div>
        </div>

        {isJobsLoading ? <div className="flex items-center justify-center h-64 bg-white rounded-3xl"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : (
          <div className="space-y-6">
            <Card className="p-6 shadow-sm border-none bg-white">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-6 items-end">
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

                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Stato Incassi</Label><Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}><SelectTrigger className="h-10 bg-slate-50 border-none shadow-inner rounded-xl"><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem><SelectItem value="saldato">Saldato</SelectItem><SelectItem value="da_incassare">Da Incassare</SelectItem><SelectItem value="insoluto">Insoluto</SelectItem></SelectContent></Select></div>
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Data Stipula Dal</Label><Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl" /></div>
                <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Al</Label><Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 bg-slate-50 border-none shadow-inner rounded-xl" /></div>

                <div className="md:col-span-3 flex justify-end">
                  <Button variant="ghost" size="sm" className="text-[10px] font-black uppercase gap-2 h-9" onClick={() => { 
                    setProtocolFilter(""); setClientFilter(""); setCreatorFilter("all"); setPaymentStatusFilter("all"); setDateFrom(""); setDateTo("");
                  }}><X className="h-3 w-3" /> Reset Filtri</Button>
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
                            <TableCell><div className="space-y-2"><div className="flex justify-between items-center text-[9px] font-black uppercase text-slate-400"><span>Status</span><span className="text-primary font-bold">{progress}%</span></div><Progress value={progress} className="h-1.5 shadow-inner" /></div></TableCell>
                            <TableCell className="text-right pr-6">
                              <div className="flex justify-end gap-1">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(job.id)} title="Visualizza"><Eye className="h-4 w-4" /></Button>
                                {isAdminOrOffice && (
                                  <>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => setViewingOperationalId(job.id)} title="Lavorazione"><ListTodo className="h-4 w-4" /></Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => setViewingPaymentsId(job.id)} title="Incassi"><Banknote className="h-4 w-4" /></Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600" onClick={() => { setEditingJobId(job.id); setNewContractData({...job}); setIsNewJobOpen(true); }} title="Modifica"><Pencil className="h-4 w-4" /></Button>
                                    
                                    {isSuperadmin && (
                                      <>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-amber-600" onClick={() => handleArchiveContract(job.id)} title="Archivia Pratica"><Archive className="h-4 w-4" /></Button>
                                        <AlertDialog>
                                          <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger>
                                          <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                            <AlertDialogHeader><div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div><AlertDialogTitle className="text-2xl font-black">Elimina Pratica</AlertDialogTitle><AlertDialogDescription>Stai per eliminare definitivamente il contratto <strong>{job.id}</strong>. Azione irreversibile.</AlertDialogDescription></AlertDialogHeader>
                                            <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2"><AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteContract(job.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina</AlertDialogAction></AlertDialogFooter>
                                          </AlertDialogContent>
                                        </AlertDialog>
                                      </>
                                    )}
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

        {/* MODALE LAVORAZIONE UFFICIO */}
        <Dialog open={!!viewingOperationalId} onOpenChange={(open) => !open && setViewingOperationalId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 rounded-[2.5rem] border-none shadow-2xl overflow-hidden">
            <DialogHeader className="p-8 border-b bg-blue-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><ListTodo className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black uppercase">Lavorazione {selectedOperationalContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-blue-700 mt-1">Gestione Operativa ed Amministrativa</DialogDescription>
                  </div>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-white">
              <div className="p-10 space-y-12">
                <Card className="border-none shadow-sm bg-slate-50/50 rounded-[2rem] overflow-hidden">
                  <div className="p-5 border-b flex items-center gap-3"><Users className="h-5 w-5 text-blue-600" /><h4 className="text-sm font-black uppercase">Personale Incaricato</h4></div>
                  <div className="p-6 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {allUsers.filter(u => u.role === 'ufficio' || u.role === 'superadmin').map(u => (
                      <div key={u.id} className={cn("flex items-center gap-3 p-3 rounded-2xl border transition-all cursor-pointer", (selectedOperationalContract?.globalAssignedToIds || []).includes(u.id) ? "border-blue-600 bg-blue-50" : "bg-white border-slate-100")} onClick={() => toggleAssignment(selectedOperationalContract!.id, u.id)}>
                        <Checkbox checked={(selectedOperationalContract?.globalAssignedToIds || []).includes(u.id)} />
                        <div className="flex flex-col min-w-0"><span className="text-[11px] font-black uppercase truncate">{u.name}</span><span className="text-[8px] font-bold text-muted-foreground uppercase">{u.role}</span></div>
                      </div>
                    ))}
                  </div>
                </Card>

                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b pb-3">
                    <h4 className="text-[11px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Checklist Operativa Globale</h4>
                    <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-primary" onClick={() => { setTargetTemplateItemIdx('global'); setIsTemplateModalOpen(true); }}><FolderPlus className="h-3 w-3 mr-1" /> Importa Template</Button>
                  </div>
                  {isAdminOrOffice && (
                    <div className="flex gap-2 max-w-2xl mb-4">
                      <Input placeholder="Nuovo compito amministrativo..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedOperationalContract?.id}-global`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedOperationalContract?.id}-global`]: e.target.value })} />
                      <Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => selectedOperationalContract && handleAddCustomCheck(selectedOperationalContract.id, 'global')}><Plus className="h-4 w-4" /></Button>
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedOperationalContract?.globalChecklist?.map((item, cIdx) => (
                      <div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all group relative", item.completed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100 shadow-sm")}>
                        <Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(selectedOperationalContract!.id, 'global', item.id)} />
                        <div className="flex-1">
                          <p className={cn("text-xs font-bold uppercase", item.completed && "line-through text-slate-400")}>{item.label}</p>
                          {item.completed && item.completedAt && <p className="text-[8px] font-black text-green-600 uppercase mt-0.5">{item.completedBy} • {item.completedAt}</p>}
                        </div>
                        {isAdminOrOffice && (
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, 'global', cIdx, 'up')}><ChevronUp className="h-3 w-3" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, 'global', cIdx, 'down')}><ChevronDown className="h-3 w-3" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveCheckItem(selectedOperationalContract!.id, 'global', item.id)}><Trash2 className="h-3 w-3" /></Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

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
                          <Button variant="ghost" size="sm" className="h-8 text-[9px] font-black uppercase text-primary" onClick={() => { setTargetTemplateItemIdx(idx); setIsTemplateModalOpen(true); }}><FolderPlus className="h-3 w-3 mr-1" /> Template</Button>
                          <Select value={item.status} onValueChange={(v) => {
                            if (v === 'suspended') { setTargetSuspensionItemIdx(idx); setIsSuspensionModalOpen(true); }
                            else { const next = [...selectedOperationalContract!.items!]; next[idx].status = v as any; updateJob(selectedOperationalContract!.id, { items: next }); }
                          }}><SelectTrigger className="h-9 w-40 text-[10px] font-black uppercase rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pending">In attesa</SelectItem><SelectItem value="in_progress">In corso</SelectItem><SelectItem value="completed" className="text-green-600 font-bold">Eseguito</SelectItem><SelectItem value="suspended" className="text-red-600 font-bold">Sospeso</SelectItem></SelectContent></Select>
                        </div>
                      </div>
                      <div className="p-8 space-y-6">
                        {isAdminOrOffice && (
                          <div className="flex gap-2 max-w-xl">
                            <Input placeholder="Aggiungi compito tecnico..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedOperationalContract.id}-${idx}`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedOperationalContract.id}-${idx}`]: e.target.value })} />
                            <Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(selectedOperationalContract.id, idx)}><Plus className="h-4 w-4" /></Button>
                          </div>
                        )}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {item.operationalChecklist?.map((chk, chkIdx) => (
                            <div key={chk.id} className={cn("flex items-center gap-3 p-4 rounded-2xl border transition-all group relative", chk.completed ? "bg-green-50/20 border-green-100" : "bg-white border-slate-100 shadow-sm")}>
                              <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklistItem(selectedOperationalContract!.id, idx, chk.id)} />
                              <div className="flex-1"><p className={cn("text-[10px] font-black uppercase", chk.completed && "line-through text-slate-400")}>{chk.label}</p>{chk.completed && chk.completedAt && <p className="text-[7px] font-bold text-green-600 uppercase">OK {chk.completedAt}</p>}</div>
                              {isAdminOrOffice && (
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, idx, chkIdx, 'up')}><ChevronUp className="h-3 w-3" /></Button>
                                  <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(selectedOperationalContract!.id, idx, chkIdx, 'down')}><ChevronDown className="h-3 w-3" /></Button>
                                  <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleRemoveCheckItem(selectedOperationalContract!.id, idx, chk.id)}><Trash2 className="h-3 w-3" /></Button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0"><Button variant="outline" onClick={() => setViewingOperationalId(null)} className="font-bold rounded-xl px-10 h-12">Chiudi Lavorazione</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODALE GESTIONE FINANZIARIA (INCASSI) */}
        <Dialog open={!!viewingPaymentsId} onOpenChange={(open) => !open && setViewingPaymentsId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 rounded-[2.5rem] border-none shadow-2xl overflow-hidden">
            <DialogHeader className="p-8 border-b bg-green-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg"><Banknote className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black uppercase">Gestione Incassi {selectedPaymentContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-green-700 mt-1">Controllo Pagamenti e Rateizzazioni</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="text-right bg-white px-4 py-2 rounded-2xl shadow-sm border border-slate-100"><p className="text-[9px] font-black uppercase text-slate-400">Totale Contratto</p><p className="text-lg font-black text-slate-800">€{paymentStats.total.toLocaleString('it-IT')}</p></div>
                  <div className="text-right bg-white px-4 py-2 rounded-2xl shadow-sm border border-green-100"><p className="text-[9px] font-black uppercase text-green-500">Totale Pagato</p><p className="text-lg font-black text-green-600">€{paymentStats.paid.toLocaleString('it-IT')}</p></div>
                  <div className="text-right bg-white px-4 py-2 rounded-2xl shadow-sm border border-red-100"><p className="text-[9px] font-black uppercase text-red-500">Totale Residuo</p><p className="text-lg font-black text-red-600">€{paymentStats.residual.toLocaleString('it-IT')}</p></div>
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
                      <Button className="w-full h-12 rounded-xl font-black bg-green-600 hover:bg-green-700 text-white gap-2 mt-2 shadow-lg" onClick={handleAddPayment}><Check className="h-4 w-4" /> Conferma Incasso</Button>
                    </div>
                  </div>
                  <div className="space-y-6">
                    <h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest border-b pb-2">Storico Movimenti</h4>
                    <ScrollArea className="h-[300px] rounded-2xl border bg-slate-50/30 p-4">
                      <div className="space-y-3">
                        <div className="p-4 bg-white rounded-xl border border-blue-100 flex justify-between items-center"><div><p className="text-[9px] font-black uppercase text-blue-500">Acconto Iniziale</p><p className="text-xs font-bold text-slate-400">{selectedPaymentContract?.startDate}</p></div><p className="font-black text-sm text-blue-600">€{selectedPaymentContract?.initialPayment?.toLocaleString('it-IT')}</p></div>
                        {selectedPaymentContract?.payments?.map((p, i) => (
                          <div key={i} className="p-4 bg-white rounded-xl border flex justify-between items-center"><div><p className="text-xs font-black uppercase text-slate-700">Incasso {p.method}</p><p className="text-[9px] font-bold text-slate-400 uppercase">{p.date} {p.note ? `• ${p.note}` : ''}</p></div><p className="font-black text-sm text-green-600">€{p.amount.toLocaleString('it-IT')}</p></div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b pb-2">
                    <h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-2"><CalendarDays className="h-4 w-4" /> Piano di Ammortamento Rateale</h4>
                    <div className="flex items-center gap-2">
                      <p className="text-[10px] font-black uppercase text-slate-400">Rateizza residuo (€{paymentStats.residual.toLocaleString('it-IT')}):</p>
                      <Select value={genInstallmentsCount} onValueChange={setGenInstallmentsCount}><SelectTrigger className="h-8 w-24 text-[10px] font-black uppercase rounded-lg"><SelectValue /></SelectTrigger><SelectContent>{[2,3,4,6,8,10,12].map(n => <SelectItem key={n} value={n.toString()}>{n} Rate</SelectItem>)}</SelectContent></Select>
                      <Button variant="outline" size="sm" className="h-8 rounded-lg text-[9px] font-black uppercase" onClick={handleGenerateExtraInstallmentPlan}>Genera Piano</Button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {selectedPaymentContract?.installments?.map((inst, idx) => (
                      <Card key={idx} className={cn("p-5 rounded-2xl border transition-all group", inst.paid ? "bg-green-50/50 border-green-200" : "bg-white border-slate-100 shadow-sm")}>
                        <div className="flex items-center justify-between mb-4"><span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Rata {idx + 1}</span><Checkbox checked={inst.paid} onCheckedChange={() => handleToggleInstallment(idx)} /></div>
                        <div className="grid grid-cols-2 gap-2">
                          <Input value={inst.date} onChange={(e) => handleUpdateInstallment(idx, 'date', e.target.value)} className="h-8 text-[10px] font-bold rounded-lg border-none bg-slate-50 shadow-inner" />
                          <Input type="number" value={inst.amount} onChange={(e) => handleUpdateInstallment(idx, 'amount', parseFloat(e.target.value) || 0)} className="h-8 text-[10px] font-black rounded-lg border-none bg-slate-50 shadow-inner text-primary" />
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0"><Button variant="outline" onClick={() => setViewingPaymentsId(null)} className="font-bold rounded-xl px-10 h-12">Chiudi Finanziaria</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ALTRI DIALOG (NEW, TEMPLATES, ETC.) */}
        <Dialog open={isTemplateModalOpen} onOpenChange={setIsTemplateModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><ListTodo className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black uppercase tracking-tight">Seleziona Template</DialogTitle><DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1">Scegli una checklist predefinita</DialogDescription></div>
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
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0"><Button variant="ghost" onClick={() => setIsTemplateModalOpen(false)} className="font-bold">Annulla</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Hidden Inputs */}
        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*,.pdf" onChange={() => {}} />
        <input type="file" className="hidden" ref={traineeExcelInputRef} accept=".xlsx,.xls" onChange={() => {}} />
        <input type="file" className="hidden" ref={paymentProofInputRef} onChange={async (e) => {
          const file = e.target.files?.[0]; if (!file) return; setIsUploadingProof(true);
          try { const url = await uploadFileToStorage(storage, file, `proofs/${Date.now()}_${file.name}`); setNewContractData({ ...newContractData, paymentProofUrl: url, paymentProofName: file.name }); toast({ title: "Caricato" }); }
          catch (err) { toast({ title: "Errore", variant: "destructive" }); } finally { setIsUploadingProof(false); }
        }} />
      </div>
    </DashboardLayout>
  );
}
