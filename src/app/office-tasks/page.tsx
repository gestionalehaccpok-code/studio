
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow, TableHead } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  ClipboardList, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  AlertTriangle,
  ChevronRight, 
  Building2, 
  CalendarDays,
  PlayCircle,
  PauseCircle,
  Search,
  Filter,
  X,
  Upload,
  FileText,
  Paperclip,
  Trash2,
  Check,
  RefreshCw,
  Info,
  Eye,
  Briefcase,
  FileDown,
  Loader2,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  ListTodo,
  Smartphone,
  Send,
  MapPin,
  Users,
  GraduationCap,
  UserCog,
  Banknote,
  CreditCard,
  Calculator,
  Euro,
  ShieldCheck,
  History,
  Calendar,
  Mail,
  Phone,
  ClipboardCheck,
  Plus,
  FileCheck,
  Wallet,
  Coins,
  LayoutGrid,
  Trophy
} from "lucide-react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUser } from "@/firebase";
import React, { useState, useMemo, useEffect, useRef } from "react";
import { format, parseISO, addMonths, addDays, isValid } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { 
  Collapsible, 
  CollapsibleContent, 
  CollapsibleTrigger 
} from "@/components/ui/collapsible";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { downloadPdf } from "@/lib/pdf-export";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Checkbox } from "@/components/ui/checkbox";
import { PaymentEntry, PaymentStatus, Installment, OperationalChecklistItem } from "@/lib/types";

const IBAN_CHEMICHAL = "IT26T0542441990000000155732";

export default function OfficeTasksPage() {
  const { jobs, updateJob, isLoading: isLoadingJobs } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices } = useServices();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isMounted, setIsMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedTasks, setExpandedTasks] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"global">("global");

  // Task Management States
  const [completingTask, setCompletingTask] = useState<any | null>(null);
  const [completionNotes, setCompletionNotes] = useState("");
  const [completionFiles, setCompletionFiles] = useState<Array<{ name: string, size: string, url?: string }>>([]);

  const [suspendingTask, setSuspendingTask] = useState<any | null>(null);
  const [suspensionReason, setSuspensionReason] = useState("");

  // Viewing Contract States
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingTrainees, setIsExportingTrainees] = useState(false);
  const [chatMessage, setChatMessage] = useState("");
  const [editedOfficeNotes, setEditedOfficeNotes] = useState("");

  // Payment Management States
  const [isAddPaymentOpen, setIsAddPaymentOpen] = useState(false);
  const [isCreateInstallmentsOpen, setIsCreateInstallmentsOpen] = useState(false);
  const [newPaymentData, setNewPaymentData] = useState<Partial<PaymentEntry>>({
    amount: 0, method: "bonifico", date: format(new Date(), 'yyyy-MM-dd'), note: ""
  });
  const [postInstallmentPlan, setPostInstallmentPlan] = useState({
    count: 3, startDate: format(addMonths(new Date(), 1), 'yyyy-MM-dd')
  });

  // Invoice States
  const [isInvoiceConfirmOpen, setIsInvoiceConfirmOpen] = useState(false);
  const [isInvoiceInfoModalOpen, setIsInvoiceInfoModalOpen] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({
    number: "",
    date: format(new Date(), 'yyyy-MM-dd')
  });

  // Assignment Modal State
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [isGlobalPlanningOpen, setIsGlobalPlanningOpen] = useState(false);
  const [assignmentTargetIdx, setAssignmentTargetIdx] = useState<number | null>(null);
  const [assignDeadline, setAssignDeadline] = useState("");
  const [assignNotes, setAssignNotes] = useState("");
  const [assignUsers, setAssignUsers] = useState<string[]>([]);
  const [assignChecklist, setAssignChecklist] = useState<OperationalChecklistItem[]>([]);
  const [newChecklistItemLabel, setNewChecklistItemLabel] = useState("");
  const [newSubChecklistLabel, setNewSubChecklistLabel] = useState<string>("");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    return currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio';
  }, [currentUserProfile]);

  const viewingContract = useMemo(() => 
    jobs.find(j => j.id === viewingContractId) || null, 
    [jobs, viewingContractId]
  );

  useEffect(() => {
    if (viewingContract) {
      setEditedOfficeNotes(viewingContract.officeNotes || "");
    }
  }, [viewingContract]);

  const formatDisplayDate = (dateStr?: string) => {
    if (!dateStr || dateStr.trim() === '') return '—';
    try {
      if (dateStr.includes('-')) return format(parseISO(dateStr), 'dd/MM/yyyy');
      return dateStr;
    } catch (e) {
      return dateStr;
    }
  };

  const handleFileDownload = (url: string, filename: string) => {
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    link.setAttribute('target', '_blank');
    link.setAttribute('rel', 'noopener noreferrer');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Download Avviato", description: filename });
  };

  const handleFileView = (url: string) => {
    if (!url) return;
    if (url.startsWith('data:')) {
      const base64 = url.split(',')[1];
      const type = url.split(',')[0].split(':')[1].split(';')[0];
      const byteCharacters = atob(base64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], {type: type});
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank');
    } else {
      window.open(url, '_blank');
    }
  };

  const contractFinancials = useMemo(() => {
    if (!viewingContract) return { subtotal: 0, tax: 0, total: 0, paid: 0, remaining: 0 };
    const subtotal = viewingContract.items?.reduce((acc, item) => acc + (item.price * item.qty), 0) || 0;
    const tax = viewingContract.items?.reduce((acc, item) => acc + ((item.price * item.qty) * (item.taxRate / 100)), 0) || 0;
    const total = subtotal + tax - (viewingContract.discount || 0);
    const manualPayments = viewingContract.payments?.reduce((acc, p) => acc + p.amount, 0) || 0;
    const paidInstallments = viewingContract.installments?.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0) || 0;
    const totalPaid = manualPayments + paidInstallments;
    return { subtotal, tax, total, paid: totalPaid, remaining: Math.max(0, total - totalPaid) };
  }, [viewingContract]);

  const calculateGlobalStatus = (items?: any[]) => {
    if (!items || items.length === 0) return 'pending';
    const total = items.length;
    const completed = items.filter(i => i.status === 'completed').length;
    const suspended = items.filter(i => i.status === 'suspended').length;
    const inProgress = items.filter(i => i.status === 'in_progress').length;
    
    if (completed === total) return 'completed';
    if (suspended > 0) return 'suspended';
    if (completed > 0 || inProgress > 0) return 'in_progress';
    return 'pending';
  };

  const myTasks = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];

    const profileId = currentUserProfile.id;
    const tasks: any[] = [];
    
    jobs.filter(job => job.status === 'active' || job.status === 'scheduled').forEach(job => {
      // Controllo assegnazione globale
      if (job.globalAssignedToIds?.includes(profileId)) {
        const client = clients.find(c => c.id === job.clientId);
        tasks.push({
          id: `GLOBAL-${job.id}`,
          uniqueId: `GLOBAL-${job.id}`,
          name: job.id,
          itemIndex: -1, 
          contractId: job.id,
          clientName: client?.name || "N/D",
          deadline: job.endDate,
          status: calculateGlobalStatus(job.items),
          operationalChecklist: job.globalChecklist || [],
          isGlobal: true
        });
      }

      // Controllo singoli servizi
      if (job.items) {
        const client = clients.find(c => c.id === job.clientId);
        job.items.forEach((item, index) => {
          if (item.assignedToIds?.includes(profileId)) {
            tasks.push({
              ...item,
              uniqueId: `${job.id}-${index}`,
              itemIndex: index,
              contractId: job.id,
              clientName: client?.name || "N/D",
              deadline: item.plannedDeadline || job.endDate,
              contractStartDate: job.startDate,
              assignmentNotes: item.assignmentNotes,
              contractCreatedBy: job.createdBy,
              operationalChecklist: item.operationalChecklist || [],
              isGlobal: false
            });
          }
        });
      }
    });

    return tasks.sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, currentUserProfile, clients, isMounted]);

  const filteredGlobalTasks = useMemo(() => {
    return myTasks.filter(t => t.isGlobal).filter(t => {
      const matchesSearch = t.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           t.contractId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "all" || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [myTasks, searchQuery, statusFilter]);

  const toggleExpand = (id: string) => {
    setExpandedTasks(prev => 
      prev.includes(id) ? prev.filter(tid => tid !== id) : [...prev, id]
    );
  };

  const handleUpdateStatus = (contractId: string, itemIndex: number, newStatus: string) => {
    const job = jobs.find(j => j.id === contractId);
    if (!job) return;

    if (itemIndex === -1) {
      updateJob(contractId, { globalStatus: newStatus as any });
      toast({ title: "Stato Globale Aggiornato" });
      return;
    }

    if (!job.items) return;
    const task = myTasks.find(t => t.contractId === contractId && t.itemIndex === itemIndex);

    if (newStatus === 'completed') {
      setCompletingTask(task);
      return;
    }

    if (newStatus === 'suspended') {
      setSuspendingTask(task);
      return;
    }

    const newItems = [...job.items];
    newItems[itemIndex] = { ...newItems[itemIndex], status: newStatus as any };
    updateJob(contractId, { items: newItems });
    
    toast({ title: "Stato Aggiornato" });
  };

  const handleReopenTask = (contractId: string, itemIndex: number) => {
    const job = jobs.find(j => j.id === contractId);
    if (!job) return;

    if (itemIndex === -1) {
      updateJob(contractId, { globalStatus: 'pending' });
      toast({ title: "Gestione Globale Riportata in Attesa" });
      return;
    }

    if (!job.items) return;
    const newItems = [...job.items];
    newItems[itemIndex] = { ...newItems[itemIndex], status: 'pending' };
    updateJob(contractId, { items: newItems });
    toast({ title: "Lavorazione Riaperta" });
  };

  const handleToggleChecklistItem = (contractId: string, itemIndex: number, checklistId: string) => {
    const job = jobs.find(j => j.id === contractId);
    if (!job || !currentUserProfile) return;

    if (itemIndex === -1) {
      const checklist = [...(job.globalChecklist || [])];
      const checkIndex = checklist.findIndex(i => i.id === checklistId);
      if (checkIndex !== -1) {
        const isCompleted = !checklist[checkIndex].completed;
        const updatedItem: any = { ...checklist[checkIndex], completed: isCompleted };
        if (isCompleted) { updatedItem.completedAt = format(new Date(), 'dd/MM/yyyy HH:mm'); updatedItem.completedBy = currentUserProfile.name; }
        else { delete updatedItem.completedAt; delete updatedItem.completedBy; }
        checklist[checkIndex] = updatedItem;
        updateJob(contractId, { globalChecklist: checklist });
      }
      return;
    }

    if (!job.items) return;
    const newItems = [...job.items];
    const checklist = [...(newItems[itemIndex].operationalChecklist || [])];
    const checkIndex = checklist.findIndex(i => i.id === checklistId);
    
    if (checkIndex !== -1) {
      const isCompleted = !checklist[checkIndex].completed;
      const updatedItem: any = { ...checklist[checkIndex], completed: isCompleted };
      if (isCompleted) { updatedItem.completedAt = format(new Date(), 'dd/MM/yyyy HH:mm'); updatedItem.completedBy = currentUserProfile.name; }
      else { delete updatedItem.completedAt; delete updatedItem.completedBy; }
      checklist[checkIndex] = updatedItem;
      newItems[itemIndex].operationalChecklist = checklist;
      updateJob(contractId, { items: newItems });
    }
  };

  const handleResetChecklist = (contractId: string, itemIndex: number) => {
    const job = jobs.find(j => j.id === contractId);
    if (!job) return;

    if (itemIndex === -1) {
      const checklist = (job.globalChecklist || []).map(item => {
        const { completedAt, completedBy, ...rest } = item;
        return { ...rest, completed: false };
      });
      updateJob(contractId, { globalChecklist: checklist });
      toast({ title: "Checklist Globale Ripristinata" });
      return;
    }

    if (!job.items) return;
    const newItems = [...job.items];
    const checklist = (newItems[itemIndex].operationalChecklist || []).map(item => {
      const { completedAt, completedBy, ...rest } = item;
      return { ...rest, completed: false };
    });
    newItems[itemIndex].operationalChecklist = checklist;
    updateJob(contractId, { items: newItems });
    toast({ title: "Checklist Ripristinata" });
  };

  const handleFinalizeCompletion = () => {
    if (!completingTask) return;
    const job = jobs.find(j => j.id === completingTask.contractId);
    if (!job || !job.items) return;
    const newItems = [...job.items];
    newItems[completingTask.itemIndex] = { ...newItems[completingTask.itemIndex], status: 'completed', completionNotes, completionAttachments: completionFiles };
    updateJob(completingTask.contractId, JSON.parse(JSON.stringify({ items: newItems })));
    toast({ title: "Lavorazione Completata" });
    setCompletingTask(null);
    setCompletionNotes("");
    setCompletionFiles([]);
  };

  const handleFinalizeSuspension = () => {
    if (!suspendingTask || !suspensionReason.trim()) return;
    const job = jobs.find(j => j.id === suspendingTask.contractId);
    if (!job || !job.items) return;
    const newItems = [...job.items];
    newItems[suspendingTask.itemIndex] = { ...newItems[suspendingTask.itemIndex], status: 'suspended', suspensionInfo: { reason: suspensionReason, date: format(new Date(), 'dd/MM/yyyy HH:mm'), authorId: currentUserProfile?.id || "N/D" } };
    updateJob(suspendingTask.contractId, JSON.parse(JSON.stringify({ items: newItems })));
    setSuspendingTask(null);
    setSuspensionReason("");
    toast({ title: "Lavorazione Sospesa" });
  };

  const handleSendMessage = () => {
    if (!viewingContract || !chatMessage.trim() || !currentUserProfile) return;
    const messages = [...(viewingContract.internalMessages || []), { id: Date.now().toString(), text: chatMessage, date: format(new Date(), 'dd/MM HH:mm'), authorId: currentUserProfile.id }];
    updateJob(viewingContract.id, { internalMessages: messages });
    setChatMessage("");
  };

  const handleDownloadPdf = async () => {
    if (!viewingContract) return;
    setIsExporting(true);
    await downloadPdf('office-tasks-contract-pdf-export', `Contratto_${viewingContract.id}.pdf`);
    setIsExporting(false);
  };

  const handleDownloadTraineesPdf = async () => {
    if (!viewingContract) return;
    setIsExportingTrainees(true);
    await downloadPdf('office-tasks-trainees-pdf-export', `Partecipanti_${viewingContract.id}.pdf`);
    setIsExportingTrainees(false);
  };

  const handleUpdateDetailNotes = () => {
    if (!viewingContractId) return;
    updateJob(viewingContractId, { officeNotes: editedOfficeNotes });
    toast({ title: "Note Aggiornate" });
  };

  const handleRegisterPayment = () => {
    if (!viewingContractId || !newPaymentData.amount || !viewingContract) return;
    const payment: PaymentEntry = {
      id: `PAY-${Date.now()}`,
      date: newPaymentData.date || format(new Date(), 'yyyy-MM-dd'),
      amount: newPaymentData.amount,
      method: newPaymentData.method || "bonifico",
      note: newPaymentData.note
    };
    const updatedPayments = [...(viewingContract.payments || []), payment];
    const totalPaid = updatedPayments.reduce((acc, p) => acc + p.amount, 0) + (viewingContract.installments?.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0) || 0);
    let newStatus: PaymentStatus = 'parziale';
    if (totalPaid >= viewingContract.value) newStatus = 'saldato';
    else if (totalPaid === 0) newStatus = 'non_saldato';
    updateJob(viewingContractId, { payments: updatedPayments, paymentStatus: viewingContract.installments?.length ? 'pagamento_rateale' : newStatus });
    setIsAddPaymentOpen(false);
    setNewPaymentData({ amount: 0, method: "bonifico", date: format(new Date(), 'yyyy-MM-dd'), note: "" });
    toast({ title: "Incasso Registrato" });
    if (totalPaid >= viewingContract.value && !viewingContract.invoiceInfo) { setTimeout(() => setIsInvoiceConfirmOpen(true), 1000); }
  };

  const handleToggleInstallmentPaid = (idx: number) => {
    if (!viewingContractId || !viewingContract) return;
    const newInst = [...(viewingContract.installments || [])];
    newInst[idx] = { ...newInst[idx], paid: !newInst[idx].paid };
    const totalPaid = (viewingContract.payments?.reduce((acc, p) => acc + p.amount, 0) || 0) + newInst.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0);
    let newStatus: PaymentStatus = 'pagamento_rateale';
    if (totalPaid >= viewingContract.value) newStatus = 'saldato';
    updateJob(viewingContractId, { installments: newInst, paymentStatus: newStatus });
    toast({ title: newInst[idx].paid ? "Rata Pagata" : "Rata Ripristinata" });
    if (newInst[idx].paid && totalPaid >= viewingContract.value && !viewingContract.invoiceInfo) { setTimeout(() => setIsInvoiceConfirmOpen(true), 1000); }
  };

  const handleSaveInvoiceInfo = () => {
    if (!viewingContractId || !invoiceForm.number) return;
    updateJob(viewingContractId, { invoiceInfo: { number: invoiceForm.number, date: invoiceForm.date } });
    setIsInvoiceInfoModalOpen(false);
    setInvoiceForm({ number: "", date: format(new Date(), 'yyyy-MM-dd') });
    toast({ title: "Fattura Registrata" });
  };

  const handleGeneratePostInstallments = () => {
    if (!viewingContractId || !viewingContract) return;
    const alreadyPaid = (viewingContract.payments?.reduce((acc, p) => acc + p.amount, 0) || 0);
    const residuo = Math.max(0, viewingContract.value - alreadyPaid);
    const amountPerInstallment = residuo / postInstallmentPlan.count;
    const newInst: Installment[] = [];
    const baseDate = parseISO(postInstallmentPlan.startDate);
    for (let i = 0; i < postInstallmentPlan.count; i++) {
      newInst.push({ date: format(addMonths(baseDate, i), 'yyyy-MM-dd'), amount: parseFloat(amountPerInstallment.toFixed(2)), paid: false });
    }
    updateJob(viewingContractId, { installments: newInst, paymentStatus: 'pagamento_rateale' });
    setIsCreateInstallmentsOpen(false);
    toast({ title: "Piano Rateale Generato" });
  };

  const openAssignmentModal = (idx: number) => {
    if (!viewingContract) return;
    const item = viewingContract.items?.[idx];
    if (!item) return;
    setAssignmentTargetIdx(idx);
    
    // Default: 15 giorni dalla stipula
    let calculated = "";
    if (viewingContract.startDate) {
      try {
        const stipula = parseISO(viewingContract.startDate);
        if (isValid(stipula)) {
          calculated = format(addDays(stipula, 15), 'yyyy-MM-dd');
        } else {
          calculated = format(addDays(new Date(), 15), 'yyyy-MM-dd');
        }
      } catch(e) {
        calculated = format(addDays(new Date(), 15), 'yyyy-MM-dd');
      }
    } else {
      calculated = format(addDays(new Date(), 15), 'yyyy-MM-dd');
    }

    setAssignDeadline(item.plannedDeadline || calculated);
    setAssignNotes(item.assignmentNotes || "");
    setAssignUsers(item.assignedToIds || []);
    setAssignChecklist(item.operationalChecklist || []);
    setNewChecklistItemLabel("");
    setIsAssignmentModalOpen(true);
  };

  const handleAddChecklistItem = () => {
    if (!newChecklistItemLabel.trim()) return;
    const newItem: OperationalChecklistItem = {
      id: `CHK-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      label: newChecklistItemLabel.trim(),
      completed: false
    };
    setAssignChecklist(prev => [...prev, newItem]);
    setNewChecklistItemLabel("");
  };

  const handleSaveAssignment = () => {
    if (!viewingContractId || assignmentTargetIdx === null || !viewingContract) return;
    const newItems = [...(viewingContract.items || [])];
    newItems[assignmentTargetIdx] = { ...newItems[assignmentTargetIdx], assignedToIds: assignUsers, plannedDeadline: assignDeadline, assignmentNotes: assignNotes, operationalChecklist: assignChecklist };
    updateJob(viewingContractId, JSON.parse(JSON.stringify({ items: newItems })));
    setIsAssignmentModalOpen(false);
    setAssignmentTargetIdx(null);
    toast({ title: "Pianificazione Salvata" });
  };

  const handleSaveGlobalPlanning = () => {
    if(!viewingContractId || !viewingContract) return;
    const newItems = (viewingContract.items || []).map(item => ({ ...item, plannedDeadline: assignDeadline }));
    updateJob(viewingContractId, JSON.parse(JSON.stringify({ globalAssignedToIds: assignUsers, globalChecklist: assignChecklist, items: newItems })));
    setIsGlobalPlanningOpen(false);
    toast({ title: "Pianificazione Globale Salvata" });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      files.forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = reader.result as string;
          setCompletionFiles(prev => [...prev, {
            name: file.name,
            size: (file.size / 1024).toFixed(1) + " KB",
            url: base64
          }]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeFile = (index: number) => {
    setCompletionFiles(prev => prev.filter((_, i) => i !== index));
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending': return <Badge variant="outline" className="bg-slate-50 text-slate-600 border-slate-200 uppercase text-[9px] font-black">In attesa</Badge>;
      case 'in_progress': return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 uppercase text-[9px] font-black">In corso</Badge>;
      case 'completed': return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 uppercase text-[9px] font-black">Completato</Badge>;
      case 'suspended': return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 uppercase text-[9px] font-black">Sospeso</Badge>;
      default: return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  if (!isMounted) return null;

  const TaskTable = ({ tasks }: { tasks: any[] }) => (
    <Table>
      <TableHeader>
        <TableRow className="bg-slate-50/50">
          <TableHead className="font-black uppercase text-[10px] pl-6">Stato</TableHead>
          <TableHead className="font-black uppercase text-[10px]">Attività / Protocollo</TableHead>
          <TableHead className="font-black uppercase text-[10px]">Cliente</TableHead>
          <TableHead className="font-black uppercase text-[10px]">Scadenza</TableHead>
          <TableHead className="text-right font-black uppercase text-[10px] pr-6">Azioni</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tasks.map((task) => (
          <React.Fragment key={task.uniqueId}>
            <TableRow className={cn("hover:bg-slate-50/50 border-b-0", expandedTasks.includes(task.uniqueId) && "bg-primary/5", task.isGlobal && "ring-2 ring-primary/20 bg-primary/[0.02]")}>
              <TableCell className="pl-6">
                {getStatusBadge(task.status)}
              </TableCell>
              <TableCell>
                <div className="flex flex-col">
                  <span className="font-bold text-sm text-slate-800 flex items-center gap-2">
                    {task.isGlobal && <Trophy className="h-3.5 w-3.5 text-primary" />}
                    {task.name}
                  </span>
                  <button onClick={() => toggleExpand(task.uniqueId)} className="text-[10px] font-black text-primary uppercase flex items-center gap-1 mt-1 hover:underline">
                    {expandedTasks.includes(task.uniqueId) ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                    Vedi Checklist ({task.operationalChecklist?.filter((i:any)=>i.completed).length || 0}/{task.operationalChecklist?.length || 0})
                  </button>
                </div>
              </TableCell>
              <TableCell className="text-sm font-medium text-slate-600">{task.clientName}</TableCell>
              <TableCell className="text-xs font-bold text-slate-600">{formatDisplayDate(task.deadline)}</TableCell>
              <TableCell className="text-right pr-6">
                <div className="flex justify-end gap-2">
                  {task.status === 'completed' ? (
                    <Button size="sm" variant="outline" className="h-8 gap-2 border-primary/20 text-primary font-bold text-[10px] uppercase hover:bg-primary/5" onClick={() => handleReopenTask(task.contractId, task.itemIndex)}>
                      <RefreshCw className="h-3 w-3" /> Riapri
                    </Button>
                  ) : (
                    <>
                      {!task.isGlobal && task.status === 'pending' && <Button size="sm" className="h-8 gap-2 bg-blue-600 font-bold text-[10px] uppercase" onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'in_progress')}><PlayCircle className="h-3 w-3" /> Inizia</Button>}
                      {!task.isGlobal && task.status === 'in_progress' && (
                        <>
                          <Button variant="outline" size="sm" className="h-8 gap-2 text-red-600 border-red-200 font-bold text-[10px] uppercase hover:bg-red-50" onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'suspended')}><PauseCircle className="h-3 w-3" /> Sospendi</Button>
                          <Button size="sm" className="h-8 gap-2 bg-green-600 font-bold text-[10px] uppercase" onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'completed')}><CheckCircle2 className="h-3 w-3" /> Completa</Button>
                        </>
                      )}
                    </>
                  )}
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(task.contractId)}><Eye className="h-4 w-4" /></Button>
                </div>
              </TableCell>
            </TableRow>
            {expandedTasks.includes(task.uniqueId) && (
              <TableRow className="bg-primary/[0.03] animate-in fade-in slide-in-from-top-1">
                <TableCell colSpan={5} className="p-0">
                  <div className="p-8 border-b border-primary/10 grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-[10px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><ListTodo className="h-3.5 w-3.5" /> Checklist Operativa {task.isGlobal ? 'Globale' : ''}</h4>
                        {task.operationalChecklist?.some((i: any) => i.completed) && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-6 text-[9px] font-black uppercase text-destructive hover:bg-red-50 gap-1.5"
                            onClick={() => handleResetChecklist(task.contractId, task.itemIndex)}
                          >
                            <RefreshCw className="h-2.5 w-2.5" /> Reset Checklist
                          </Button>
                        )}
                      </div>
                      <div className="bg-white p-5 rounded-2xl border-2 border-primary/5 shadow-sm space-y-3">
                        {task.operationalChecklist.map((item: any) => (
                          <div key={item.id} className="flex items-center gap-4 group/item">
                            <Checkbox id={item.id} checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(task.contractId, task.itemIndex, item.id)} className="h-5 w-5" />
                            <div className="flex-1">
                              <Label htmlFor={item.id} className={cn("text-xs font-bold cursor-pointer transition-colors", item.completed ? "line-through text-muted-foreground" : "text-slate-700")}>
                                {item.label}
                              </Label>
                              {item.completedAt && (
                                <p className="text-[9px] text-green-600 font-medium mt-0.5">Spuntato il {item.completedAt} da {item.completedBy}</p>
                              )}
                            </div>
                          </div>
                        ))}
                        {task.operationalChecklist.length === 0 && (
                          <div className="flex flex-col items-center justify-center py-6 text-muted-foreground italic">
                            <Info className="h-6 w-6 opacity-20 mb-2" />
                            <p className="text-[10px] font-bold uppercase tracking-wider">Nessuna procedura specifica impostata.</p>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="space-y-4">
                      <h4 className="text-[10px] font-black uppercase text-slate-500 flex items-center gap-2 tracking-widest"><Info className="h-3.5 w-3.5" /> Note ed Istruzioni</h4>
                      <Card className="bg-white border-none shadow-inner rounded-2xl h-full min-h-[120px]">
                        <CardContent className="p-6 text-sm text-slate-600 leading-relaxed font-medium">
                          {task.isGlobal ? "Sei il responsabile globale della commessa. Assicurati che tutti i servizi procedano regolarmente e gestisci i task trasversali." : (task.assignmentNotes ? `"${task.assignmentNotes}"` : "Nessuna nota operativa aggiuntiva inserita dal consulente.")}
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </React.Fragment>
        ))}
        {tasks.length === 0 && (
          <TableRow>
            <TableCell colSpan={5} className="h-64 text-center">
              <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground italic">
                <div className="bg-slate-50 p-6 rounded-full mb-2">
                  <CheckCircle2 className="h-12 w-12 opacity(10)" />
                </div>
                <p className="text-sm font-bold text-slate-400">Nessuna attività trovata in questa sezione.</p>
              </div>
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Le mie Lavorazioni</h1>
            <p className="text-muted-foreground font-medium text-sm">Gestione operative e monitoraggio avanzamento delle attività assegnate.</p>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 py-2 rounded-xl font-bold shadow-sm">
              {filteredGlobalTasks.length} Commesse Globali
            </Badge>
          </div>
        </div>

        <Card className="shadow-sm border-none bg-white">
          <CardHeader className="pb-4 border-b bg-slate-50/30">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <Filter className="h-4 w-4 text-primary" /> Filtri Operativi
              </CardTitle>
              <div className="flex flex-1 max-w-2xl gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Cerca cliente o protocollo..." 
                    className="pl-9 h-10 border-none bg-slate-100/50 shadow-inner rounded-xl text-sm"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[180px] h-10 rounded-xl bg-slate-100/50 border-none shadow-inner">
                    <SelectValue placeholder="Tutti gli stati" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti gli stati</SelectItem>
                    <SelectItem value="pending">In attesa</SelectItem>
                    <SelectItem value="in_progress">In corso</SelectItem>
                    <SelectItem value="suspended">Sospesi</SelectItem>
                    <SelectItem value="completed">Completati</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Tabs value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="w-full">
              <div className="px-6 py-2 bg-slate-50/50 border-b">
                <TabsList className="bg-white border p-1 h-10 shadow-sm rounded-lg">
                  <TabsTrigger value="global" className="rounded-md gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white h-8">
                    <LayoutGrid className="h-3.5 w-3.5" /> Gestione Globale Commesse ({filteredGlobalTasks.length})
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="global" className="m-0 border-none">
                <TaskTable tasks={filteredGlobalTasks} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Modal Completamento Lavorazione */}
        <Dialog open={!!completingTask} onOpenChange={(open) => !open && setCompletingTask(null)}>
          <DialogContent className="sm:max-w-[650px] rounded-3xl overflow-hidden p-0 border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-green-50/50">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-green-100 text-green-600 rounded-2xl shadow-sm">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight text-green-800">Finalizza Lavorazione</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-green-600 tracking-widest mt-1">
                    {completingTask?.name}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="p-8 space-y-8">
              <div className="space-y-3">
                <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Relazione Tecnica / Note di Chiusura</Label>
                <div className="bg-slate-100/50 rounded-2xl p-1">
                  <Textarea 
                    value={completionNotes} 
                    onChange={(e) => setCompletionNotes(e.target.value)} 
                    placeholder="Descrivi brevemente il lavoro svolto o eventuali note per il consulente..." 
                    className="min-h-[150px] bg-transparent border-none shadow-none text-sm p-4 focus-visible:ring-0" 
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Documenti e Referti Prodotti</Label>
                  <Button variant="ghost" size="sm" className="h-7 text-[10px] font-black text-primary uppercase" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="h-3 w-3 mr-1.5" /> Allega File
                  </Button>
                </div>
                <div 
                  className="border-2 border-dashed border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer group"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <FileText className="h-10 w-10 text-slate-300 mb-2 group-hover:text-primary transition-colors" />
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Trascina o seleziona PDF/Immagini</p>
                  <input type="file" multiple className="hidden" ref={fileInputRef} accept=".pdf,image/*" onChange={handleFileChange} />
                </div>
                
                {completionFiles.length > 0 && (
                  <div className="grid gap-2 pt-2">
                    {completionFiles.map((f, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-white border rounded-xl shadow-sm animate-in zoom-in-95">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><FileText className="h-4 w-4" /></div>
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-slate-700 truncate max-w-[200px]">{f.name}</span>
                            <span className="text-[10px] text-muted-foreground uppercase font-black">{f.size}</span>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-red-50" onClick={() => removeFile(idx)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setCompletingTask(null)} className="font-bold rounded-2xl h-12 px-8">Annulla</Button>
              <Button onClick={handleFinalizeCompletion} className="bg-green-600 hover:bg-green-700 text-white font-black px-10 rounded-2xl shadow-lg shadow-green-200 h-12 gap-2 transition-all hover:scale-[1.02]">
                Finalizza Attività <Check className="h-4 w-4" />
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Sospensione Lavorazione */}
        <Dialog open={!!suspendingTask} onOpenChange={(open) => !open && setSuspendingTask(null)}>
          <DialogContent className="sm:max-w-[500px] rounded-3xl overflow-hidden p-0 border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-red-50/50">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-red-100 text-red-600 rounded-2xl shadow-sm">
                  <PauseCircle className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight text-red-800">Sospendi Attività</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-red-600 tracking-widest mt-1">
                    {suspendingTask?.name}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="p-8 space-y-6">
              <Alert className="bg-amber-50 border-amber-200 rounded-2xl">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                <AlertDescription className="text-xs text-amber-800 font-bold leading-relaxed ml-2">
                  La sospensione invierà una notifica immediata al consulente referente. L'attività rimarrà bloccata fino al riavvio manuale.
                </AlertDescription>
              </Alert>

              <div className="space-y-3">
                <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Motivazione Blocco Operativo</Label>
                <div className="bg-slate-100/50 rounded-2xl p-1">
                  <Textarea 
                    placeholder="Specifica il motivo per cui l'attività non può proseguire..." 
                    className="min-h-[150px] bg-transparent border-none shadow-none text-sm p-4 focus-visible:ring-0"
                    value={suspensionReason}
                    onChange={(e) => setSuspensionReason(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="p-8 border-t bg-red-50/50">
              <Button variant="ghost" onClick={() => setSuspendingTask(null)} className="font-bold rounded-3xl h-12 px-8">Annulla</Button>
              <Button 
                onClick={handleFinalizeSuspension} 
                disabled={!suspensionReason.trim()}
                className="bg-red-600 hover:bg-red-700 text-white font-black px-10 rounded-2xl shadow-lg shadow-red-200 h-12 gap-2 transition-all"
              >
                Blocca Task <PauseCircle className="h-4 w-4" />
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* UNIFIED CONTRACT DETAIL MODAL */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <div className="flex items-center gap-3">
                      <DialogTitle className="text-2xl font-black tracking-tight">Protocollo {viewingContract?.id}</DialogTitle>
                    </div>
                    <DialogDescription className="font-bold text-xs uppercase text-sidebar-foreground tracking-wide flex items-center gap-1.5 mt-1">
                      <Building2 className="h-3 w-3" />
                      {clients.find(c => c.id === viewingContract?.clientId)?.name}
                    </DialogDescription>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Button variant="outline" size="sm" className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm bg-white" onClick={handleDownloadPdf} disabled={isExporting}>
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Scarica PDF
                  </Button>
                </div>
              </div>
            </DialogHeader>
            {viewingContract && (
              <Tabs defaultValue="anteprima" className="flex-1 flex flex-col overflow-hidden">
                <div className="px-8 bg-white border-b shadow-sm relative z-10">
                  <TabsList className="bg-transparent h-14 p-0 gap-8">
                    <TabsTrigger value="anteprima" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><Eye className="h-4 w-4" /> Documento</TabsTrigger>
                    
                    {viewingContract.items?.some(item => (item.trainees?.length || 0) > 0) && (
                      <TabsTrigger value="formazione" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2">
                        <GraduationCap className="h-4 w-4" /> Corsisti
                      </TabsTrigger>
                    )}

                    <TabsTrigger value="lavorazioni" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><ClipboardList className="h-4 w-4" /> Pianificazione</TabsTrigger>
                    <TabsTrigger value="pagamenti" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><Wallet className="h-4 w-4" /> Pagamenti</TabsTrigger>
                    <TabsTrigger value="allegati" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><Paperclip className="h-4 w-4" /> Note & Allegati</TabsTrigger>
                    <TabsTrigger value="chat" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><MessageSquare className="h-4 w-4" /> Chat</TabsTrigger>
                  </TabsList>
                </div>
                <div className="flex-1 overflow-hidden bg-slate-100/50">
                  <TabsContent value="anteprima" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-4xl mx-auto py-10">
                      <div className="bg-white shadow-xl mx-auto p-16 min-h-[1100px] border border-slate-200 max-w-[800px] text-slate-800 flex flex-col relative rounded-lg">
                        <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                        <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                          <div className="space-y-2">{logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2><p className="text-[10px] leading-relaxed text-slate-500 font-bold max-w-[250px]">Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />P.IVA 01787260767 - Numero Verde 800980404</p></div>
                          <div className="text-right space-y-1"><h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900">Contratto</h1><p className="text-sm font-black text-primary">RIF: {viewingContract?.id}</p><p className="text-[10px] font-bold text-slate-400">Emesso il {formatDisplayDate(viewingContract?.startDate)}</p></div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-12 mb-12">
                          <div className="space-y-3">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3>
                            <div className="space-y-0.5">
                              <p className="text-lg font-black text-slate-800">{clients.find(c => c.id === viewingContract?.clientId)?.name}</p>
                              <p className="text-xs text-slate-500 font-medium">{clients.find(c => c.id === viewingContract?.clientId)?.address}, {clients.find(c => c.id === viewingContract?.clientId)?.city}</p>
                              <p className="text-[10px] font-mono text-muted-foreground uppercase">P.IVA: {clients.find(c => c.id === viewingContract?.clientId)?.vatNumber}</p>
                            </div>
                          </div>
                          <div className="space-y-3 text-right">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Referente Chemichal</h3>
                            <p className="text-sm font-black text-slate-800">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>
                          </div>
                        </div>

                        <div className="border rounded-xl overflow-hidden mb-8">
                          <Table>
                            <TableHeader className="bg-slate-50">
                              <TableRow>
                                <TableHead className="text-[10px] font-black uppercase py-4 pl-6">Servizio</TableHead>
                                <TableHead className="text-[10px] font-black text-right uppercase">Prezzo Unit.</TableHead>
                                <TableHead className="text-[10px] font-black text-center uppercase">Qtà</TableHead>
                                <TableHead className="text-[10px] font-black text-right uppercase pr-6">Totale</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {viewingContract?.items?.map((item, idx) => {
                                const sDetail = catalogServices.find(s => s.id === item.serviceId);
                                return (
                                  <TableRow key={idx} className="border-b border-slate-100 last:border-0">
                                    <TableCell className="text-xs font-black py-5 pl-6">
                                      {item.name}
                                      <div className="flex gap-1 mt-1">
                                        {sDetail?.category && <Badge variant="outline" className="text-[7px] h-3 px-1.5 border-primary/20 text-primary font-black uppercase bg-primary/5">{sDetail.category}</Badge>}
                                        {sDetail?.subcategory && <Badge variant="outline" className="text-[7px] h-3 px-1.5 border-slate-200 text-slate-400 font-black uppercase">{sDetail.subcategory}</Badge>}
                                      </div>
                                      {item.description && <p className="text-[10px] font-medium text-slate-400 mt-1.5">{item.description}</p>}
                                    </TableCell>
                                    <TableCell className="text-xs text-right font-medium text-slate-600">€{item.price.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                                    <TableCell className="text-xs text-center font-bold">{item.qty}</TableCell>
                                    <TableCell className="text-xs text-right font-black pr-6">€{(item.price * item.qty).toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </div>

                        <div className="grid grid-cols-2 gap-8 mb-8">
                          <div className="space-y-4">
                            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
                              <h4 className="text-[10px] font-black uppercase text-primary tracking-widest">Metodiche di Pagamento</h4>
                              <div className="space-y-2">
                                <p className="text-xs font-bold text-slate-700 flex items-center gap-2">
                                  <CreditCard className="h-3 w-3 text-slate-400" /> Metodo: <span className="uppercase text-primary">{contract.paymentMethod}</span>
                                </p>
                                {(contract.initialPayment !== undefined && contract.initialPayment > 0) ? (
                                  <p className="text-xs font-bold text-slate-700 flex items-center gap-2">
                                    <CheckCircle2 className="h-3 w-3 text-green-500" /> Acconto versato: <span className="text-green-600">€{contract.initialPayment.toLocaleString('it-IT')}</span>
                                  </p>
                                ) : (
                                  <p className="text-xs font-medium text-slate-400 italic">Nessun acconto versato alla stipula</p>
                                )}
                                {contract.installments && contract.installments.length > 0 ? (
                                  <p className="text-xs font-bold text-slate-700 flex items-center gap-2">
                                    <Calendar className="h-3 w-3 text-blue-500" /> Piano Rateale: <span>{contract.installments.length} rate mensili</span>
                                  </p>
                                ) : (
                                  <p className="text-xs font-medium text-slate-400 italic">Pagamento in soluzione unica</p>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="space-y-2 bg-slate-50 p-8 rounded-2xl border-2 border-dashed">
                            <div className="flex justify-between items-center text-xs font-bold text-slate-500">
                              <span className="uppercase tracking-widest">Imponibile Netto</span>
                              <span>€{totalNetValue.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                            </div>
                            <div className="flex justify-between items-center text-xs font-bold text-slate-500">
                              <span className="uppercase tracking-widest">IVA (22%)</span>
                              <span>€{totalVatValue.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                            </div>
                            <Separator className="my-4 bg-slate-200" />
                            <div className="flex justify-between items-center">
                              <span className="text-lg font-black uppercase tracking-tighter text-slate-900">Totale Contratto</span>
                              <span className="text-3xl font-black text-primary tracking-tighter">€{contract.value.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                            </div>
                          </div>
                        </div>

                        {contract.paymentMethod === 'bonifico' && (
                          <div className="mb-12 p-6 bg-blue-50/50 border-2 border-dashed border-blue-100 rounded-2xl">
                            <p className="text-[10px] font-black uppercase text-blue-600 mb-2 flex items-center gap-2">
                              <Banknote className="h-3 w-3" /> Coordinate per il pagamento (Bonifico Bancario)
                            </p>
                            <p className="text-xs font-bold text-slate-700">Intestatario: <span className="font-black">Chemichal S.p.A.</span></p>
                            <p className="text-sm font-mono font-black text-primary mt-1">IBAN: {IBAN_CHEMICHAL}</p>
                          </div>
                        )}

                        <div className="mt-16 pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
                          <div className="flex-1">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Firma del Committente</p>
                            {contract.signature?.data && <img src={contract.signature.data} alt="Firma" className="h-16 object-contain" />}
                            {contract.signature?.method === 'email_otp' && (
                              <div className="text-[10px] font-black text-green-600 italic p-4 bg-green-50 rounded-2xl border border-green-100">Validato tramite OTP Email</div>
                            )}
                            {contract.signature?.method === 'otp' && (
                              <div className="text-[10px] font-black text-green-600 italic p-4 bg-green-50 rounded-2xl border border-green-100">Validato tramite OTP WhatsApp</div>
                            )}
                          </div>
                          <div className="flex-1 text-right">
                          </div>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="formazione" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto space-y-8">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                            <GraduationCap className="h-8 w-8" />
                          </div>
                          <div>
                            <h3 className="text-2xl font-black tracking-tight text-slate-800">Anagrafiche Partecipanti</h3>
                            <p className="text-sm text-muted-foreground font-medium">Dettaglio dei corsisti registrati per i servizi di formazione.</p>
                          </div>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm bg-white" 
                          onClick={handleDownloadTraineesPdf} 
                          disabled={isExportingTrainees}
                        >
                          {isExportingTrainees ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Scarica Elenco
                        </Button>
                      </div>

                      <div className="grid gap-8">
                        {viewingContract.items?.filter(item => (item.trainees?.length || 0) > 0).map((item, sIdx) => {
                          const sDetail = catalogServices.find(s => s.id === item.serviceId);
                          return (
                            <div key={sIdx} className="space-y-4">
                              <div className="flex items-center justify-between border-b pb-2">
                                <div className="flex flex-col">
                                  <h4 className="font-black text-primary uppercase tracking-widest text-sm flex items-center gap-2">
                                    <ShieldCheck className="h-4 w-4" /> {item.name}
                                  </h4>
                                  <div className="flex gap-2 mt-1">
                                    {sDetail?.category && <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Area: {sDetail.category}</span>}
                                  </div>
                                </div>
                                <Badge variant="outline" className="font-bold">{item.trainees?.length} Iscritti</Badge>
                              </div>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {item.trainees?.map((t, tIdx) => (
                                  <Card key={tIdx} className="border-none shadow-sm hover:ring-2 ring-primary/10 transition-all bg-white overflow-hidden">
                                    <CardHeader className="bg-slate-50/50 border-b pb-3 pt-4 px-4">
                                      <div className="flex items-center justify-between">
                                        <div className="flex flex-col min-w-0">
                                          <CardTitle className="text-sm font-black text-slate-800 uppercase truncate pr-2">{t.name}</CardTitle>
                                          {t.jobRole && <span className="text-[10px] font-bold text-primary uppercase mt-0.5">{t.jobRole}</span>}
                                        </div>
                                        <Users className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                      </div>
                                    </CardHeader>
                                    <CardContent className="p-4 space-y-3">
                                      <div className="space-y-1.5">
                                        <p className="text-[10px] font-black text-muted-foreground uppercase flex items-center gap-1.5">
                                          <Calendar className="h-3 w-3" /> Nascita
                                        </p>
                                        <p className="text-xs font-bold text-slate-700">
                                          {formatDisplayDate(t.birthDate)} a {t.birthPlace || 'N/D'}
                                        </p>
                                      </div>
                                      <Separator className="bg-slate-100" />
                                      <div className="grid grid-cols-1 gap-2">
                                        {t.email ? (
                                          <div className="flex items-center gap-2 text-[10px] font-medium text-slate-600 truncate">
                                            <Mail className="h-3 w-3 text-primary shrink-0" /> {t.email}
                                          </div>
                                        ) : (
                                          <div className="flex items-center gap-2 text-[10px] font-medium text-muted-foreground italic">
                                            <Mail className="h-3 w-3 opacity-30 shrink-0" /> Email non presente
                                          </div>
                                        )}
                                        {t.phone ? (
                                          <div className="flex items-center gap-2 text-[10px] font-medium text-slate-600">
                                            <Phone className="h-3 w-3 text-primary shrink-0" /> {t.phone}
                                          </div>
                                        ) : (
                                          <div className="flex items-center gap-2 text-[10px] font-medium text-muted-foreground italic">
                                            <Phone className="h-3 w-3 opacity-30 shrink-0" /> Telefono non presente
                                          </div>
                                        )}
                                      </div>
                                    </CardContent>
                                  </Card>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="lavorazioni" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto space-y-8">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-xl font-black tracking-tight text-slate-800 uppercase tracking-widest">Pianificazione Operativa</h3>
                          <p className="text-xs text-muted-foreground font-medium">Assegna i servizi inclusi nel contratto al personale dell'ufficio.</p>
                        </div>
                        <div className="flex gap-2">
                          {isAdminOrOffice && (
                            <Button 
                              variant="outline" 
                              className="bg-primary/5 text-primary border-primary/20 px-4 h-10 rounded-xl font-bold gap-2"
                              onClick={() => {
                                if(!viewingContract) return;
                                setAssignDeadline(viewingContract.endDate);
                                setAssignNotes("");
                                setAssignUsers(viewingContract.globalAssignedToIds || []);
                                setAssignChecklist(viewingContract.globalChecklist || []);
                                setIsGlobalPlanningOpen(true);
                              }}
                            >
                              <LayoutGrid className="h-4 w-4" /> Pianificazione Globale
                            </Button>
                          )}
                          <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 h-8 rounded-full font-bold">
                            {viewingContract.items?.length || 0} Servizi Contrattualizzati
                          </Badge>
                        </div>
                      </div>

                      <div className="grid gap-4">
                        {viewingContract.items?.map((item, idx) => {
                          const isAssigned = (item.assignedToIds || []).length > 0;
                          const hasTrainees = (item.trainees?.length || 0) > 0;
                          return (
                            <Card key={idx} className="overflow-hidden border-none shadow-sm hover:ring-2 ring-primary/10 transition-all">
                              <CardContent className="p-0">
                                <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                                  <div className="flex items-center gap-4">
                                    <div className={cn(
                                      "p-3 rounded-2xl shadow-sm",
                                      item.status === 'completed' ? "bg-green-100 text-green-600" : "bg-slate-100 text-slate-500"
                                    )}>
                                      {hasTrainees ? <GraduationCap className="h-6 w-6" /> : <ClipboardList className="h-6 w-6" />}
                                    </div>
                                    <div className="space-y-1">
                                      <p className="font-black text-slate-800 leading-tight">{item.name}</p>
                                      <div className="flex items-center gap-3">
                                        <Badge variant="outline" className="text-[9px] font-black uppercase bg-slate-50 text-slate-500">QTÀ {item.qty}</Badge>
                                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase">
                                          <Clock className="h-3 w-3" /> Scadenza: {formatDisplayDate(item.plannedDeadline || viewingContract.endDate)}
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
                                    <div className="flex -space-x-2">
                                      {isAssigned ? item.assignedToIds?.map(uid => {
                                        const user = users.find(u => u.id === uid);
                                        return (
                                          <div key={uid} className="h-8 w-8 rounded-full border-2 border-white bg-primary text-white text-[10px] font-black flex items-center justify-center shadow-sm" title={user?.name}>
                                            {user?.name?.[0].toUpperCase()}
                                          </div>
                                        );
                                      }) : (
                                        <div className="h-8 w-8 rounded-full border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400 text-[10px] font-black flex items-center justify-center shadow-sm">
                                          ?
                                        </div>
                                      )}
                                    </div>
                                    <div className="flex flex-col gap-1 min-w-[120px]">
                                      <Badge className={cn(
                                        "w-full justify-center uppercase text-[9px] font-black",
                                        item.status === 'completed' ? "bg-green-600" : 
                                        item.status === 'in_progress' ? "bg-blue-600" : 
                                        item.status === 'suspended' ? "bg-red-600" : "bg-slate-400"
                                      )}>
                                        {item.status || 'pending'}
                                      </Badge>
                                    </div>
                                    {isAdminOrOffice && (
                                      <Button 
                                        variant="outline" 
                                        size="sm" 
                                        className="font-black text-[10px] uppercase rounded-xl h-9 px-4 border-primary/20 text-primary"
                                        onClick={() => openAssignmentModal(idx)}
                                      >
                                        <UserCog className="h-3.5 w-3.5 mr-1.5" /> 
                                        {isAssigned ? "Modifica" : "Assegna"}
                                      </Button>
                                    )}
                                  </div>
                                </div>

                                {hasTrainees && (
                                  <div className="px-6 pb-6 pt-2 border-t border-slate-100 bg-slate-50/30">
                                    <div className="flex items-center gap-2 mb-3">
                                      <Users className="h-3 w-3 text-primary" />
                                      <span className="text-[10px] font-black uppercase text-primary tracking-widest">Partecipanti Registrati ({item.trainees?.length})</span>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                      {item.trainees?.map((t, tIdx) => (
                                        <div key={tIdx} className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm space-y-1">
                                          <p className="text-xs font-bold text-slate-700 uppercase truncate">{t.name}</p>
                                          <div className="flex flex-col gap-0.5 text-[9px] text-muted-foreground font-medium">
                                            {t.jobRole && <span className="font-bold text-primary uppercase">{t.jobRole}</span>}
                                            <span className="flex items-center gap-1.5"><Calendar className="h-2.5 w-2.5" /> {formatDisplayDate(t.birthDate)} - {t.birthPlace || 'N/D'}</span>
                                            {t.email && <span className="flex items-center gap-1.5 truncate"><Mail className="h-2.5 w-2.5" /> {t.email}</span>}
                                            {t.phone && <span className="flex items-center gap-1.5 truncate"><Phone className="h-2.5 w-2.5" /> {t.phone}</span>}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="pagamenti" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto space-y-10">
                      {/* Riepilogo Saldo */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <Card className="border-none shadow-sm bg-white overflow-hidden">
                          <CardHeader className="bg-slate-50/50 pb-2"><CardTitle className="text-[10px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-2"><Euro className="h-3 w-3" /> Valore Contratto</CardTitle></CardHeader>
                          <CardContent className="pt-4">
                            <p className="text-3xl font-black text-slate-800 tracking-tighter">€{contractFinancials.total.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</p>
                            <div className="flex items-center gap-2 mt-2">
                              <Badge className="bg-blue-50 text-blue-700 font-black text-[8px] uppercase">{viewingContract.paymentStatus?.replace('_', ' ')}</Badge>
                              {viewingContract.invoiceInfo && (
                                <Badge variant="outline" className="border-primary/30 text-primary font-black text-[8px] uppercase bg-primary/5">
                                  FATTURATO: {viewingContract.invoiceInfo.number} del {formatDisplayDate(viewingContract.invoiceInfo.date)}
                                </Badge>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                        <Card className="border-none shadow-sm bg-white overflow-hidden">
                          <CardHeader className="bg-green-50/50 pb-2"><CardTitle className="text-[10px] font-black uppercase text-green-600 tracking-widest flex items-center gap-2"><CheckCircle2 className="h-3 w-3" /> Somma Incassata</CardTitle></CardHeader>
                          <CardContent className="pt-4"><p className="text-3xl font-black text-green-600 tracking-tighter">€{contractFinancials.paid.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</p></CardContent>
                        </Card>
                        <Card className="border-none shadow-sm bg-white overflow-hidden">
                          <CardHeader className="bg-red-50/50 pb-2"><CardTitle className="text-[10px] font-black uppercase text-red-600 tracking-widest flex items-center gap-2"><Wallet className="h-3 w-3" /> Residuo a Saldo</CardTitle></CardHeader>
                          <CardContent className="pt-4"><p className="text-3xl font-black text-red-600 tracking-tighter">€{contractFinancials.remaining.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</p></CardContent>
                        </Card>
                      </div>

                      {/* Azioni Finanziarie */}
                      {isAdminOrOffice && (
                        <div className="flex gap-3">
                          <Button className="rounded-xl font-bold gap-2" onClick={() => setIsAddPaymentOpen(true)}>
                            <Plus className="h-4 w-4" /> Registra Incasso
                          </Button>
                          {!viewingContract.installments?.length && contractFinancials.remaining > 0 && (
                            <Button variant="outline" className="rounded-xl font-bold gap-2 border-primary/20 text-primary" onClick={() => setIsCreateInstallmentsOpen(true)}>
                              <Calculator className="h-4 w-4" /> Genera Piano Rateale
                            </Button>
                          )}
                          {contractFinancials.remaining <= 0 && !viewingContract.invoiceInfo && (
                            <Button variant="outline" className="rounded-xl font-bold gap-2 border-primary/20 text-primary" onClick={() => setIsInvoiceInfoModalOpen(true)}>
                              <FileCheck className="h-4 w-4" /> Associa Fattura
                            </Button>
                          )}
                        </div>
                      )}

                      {/* Storico Pagamenti Manuali */}
                      <div className="space-y-4">
                        <h3 className="text-sm font-black uppercase text-slate-500 tracking-widest flex items-center gap-2">
                          <History className="h-4 w-4" /> Storico Incassi Registrati
                        </h3>
                        <div className="border rounded-2xl overflow-hidden bg-white shadow-sm">
                          <Table>
                            <TableHeader className="bg-slate-50">
                              <TableRow>
                                <TableHead className="font-bold text-[10px] uppercase">Data</TableHead>
                                <TableHead className="font-bold text-[10px] uppercase">Metodo</TableHead>
                                <TableHead className="font-bold text-[10px] uppercase">Note</TableHead>
                                <TableHead className="text-right font-bold text-[10px] uppercase">Importo</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {(viewingContract.payments || []).map((p) => (
                                <TableRow key={p.id}>
                                  <TableCell className="text-xs font-medium">{formatDisplayDate(p.date)}</TableCell>
                                  <TableCell className="text-xs uppercase font-bold text-slate-500">{p.method}</TableCell>
                                  <TableCell className="text-xs text-slate-600">{p.note || '—'}</TableCell>
                                  <TableCell className="text-right font-black text-green-600 text-sm">€{p.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                                </TableRow>
                              ))}
                              {(!viewingContract.payments || viewingContract.payments.length === 0) && (
                                <TableRow>
                                  <TableCell colSpan={4} className="h-20 text-center text-muted-foreground italic text-xs">Nessun pagamento manuale registrato.</TableCell>
                                </TableRow>
                              )}
                            </TableBody>
                          </Table>
                        </div>
                      </div>

                      {/* Piano Rateale */}
                      {viewingContract.installments && viewingContract.installments.length > 0 && (
                        <div className="space-y-4">
                          <h3 className="text-sm font-black uppercase text-slate-500 tracking-widest flex items-center gap-2">
                            <Calendar className="h-4 w-4" /> Piano Scadenze Rateali
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {viewingContract.installments.map((inst, idx) => (
                              <Card key={idx} className={cn(
                                "border shadow-sm transition-all",
                                inst.paid ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100"
                              )}>
                                <CardContent className="p-4">
                                  <div className="flex justify-between items-start mb-4">
                                    <div className="space-y-1">
                                      <p className="text-[10px] font-black uppercase text-muted-foreground">Rata #{idx + 1}</p>
                                      <p className="text-sm font-bold text-slate-700">{formatDisplayDate(inst.date)}</p>
                                    </div>
                                    <Badge variant={inst.paid ? 'default' : 'outline'} className={cn(
                                      "uppercase text-[8px] font-black",
                                      inst.paid ? "bg-green-600" : "text-slate-400"
                                    )}>
                                      {inst.paid ? 'Incassata' : 'In attesa'}
                                    </Badge>
                                  </div>
                                  <div className="flex justify-between items-center">
                                    <p className="text-lg font-black text-primary">€{inst.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</p>
                                    {isAdminOrOffice && (
                                      <Button 
                                        size="sm" 
                                        variant={inst.paid ? "ghost" : "default"}
                                        className={cn(
                                          "h-8 text-[9px] font-black uppercase rounded-lg",
                                          inst.paid ? "text-slate-400" : "bg-green-600 hover:bg-green-700"
                                        )}
                                        onClick={() => handleToggleInstallmentPaid(idx)}
                                      >
                                        {inst.paid ? 'Annulla Pagato' : 'Segna Pagata'}
                                      </Button>
                                    )}
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </TabsContent>

                  <TabsContent value="allegati" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-4xl mx-auto space-y-12">
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 text-primary"><div className="p-2.5 bg-primary/10 rounded-xl shadow-sm"><Info className="h-6 w-6" /></div><h3 className="font-black text-xl uppercase tracking-tight text-slate-800">Istruzioni Operative</h3></div>
                          {isAdminOrOffice && (
                            <Button size="sm" variant="outline" className="h-9 font-black text-[10px] uppercase rounded-xl px-5 shadow-sm bg-white" onClick={handleUpdateDetailNotes}>Salva Istruzioni</Button>
                          )}
                        </div>
                        <Textarea 
                          value={editedOfficeNotes} 
                          onChange={(e) => setEditedOfficeNotes(e.target.value)} 
                          placeholder="Note tecniche..." 
                          className="min-h-[180px] bg-white rounded-3xl" 
                          readOnly={!isAdminOrOffice}
                        />
                      </div>
                      <div className="space-y-8">
                        <div className="flex items-center justify-between"><div className="flex items-center gap-3 text-primary"><div className="p-2.5 bg-primary/10 rounded-xl shadow-sm"><Paperclip className="h-6 w-6" /></div><h3 className="font-black text-xl uppercase tracking-tight text-slate-800">Fascicolo Digitale</h3></div></div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {(viewingContract?.attachments || []).map((file, i) => (
                            <div key={i} className="flex items-center justify-between p-5 bg-white border border-slate-100 rounded-3xl shadow-sm group">
                              <div className="flex items-center gap-4"><FileText className="h-6 w-6 text-slate-400" /><div className="flex flex-col"><span className="text-sm font-black text-slate-700 truncate max-w-[180px]">{file.name}</span><span className="text-[10px] text-muted-foreground uppercase font-black">{file.size}</span></div></div>
                              <div className="flex gap-1">
                                <Button variant="ghost" size="icon" className="h-9 w-9 text-primary" onClick={() => handleFileView(file.url!)}>
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-9 w-9 text-primary" onClick={() => handleFileDownload(file.url!, file.name)}>
                                  <FileDown className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="chat" className="h-full m-0 p-8 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto mb-6 pr-4 space-y-6 max-w-4xl mx-auto w-full">
                      {viewingContract?.internalMessages?.map((msg, i) => {
                        const isMe = msg.authorId === currentUserProfile?.id;
                        const author = users.find(u => u.id === msg.authorId);
                        return (
                          <div key={i} className={cn("flex flex-col max-w-[85%]", isMe ? "ml-auto items-end" : "mr-auto items-start")}>
                            <div className={cn(
                              "px-5 py-4 rounded-3xl shadow-sm text-sm font-medium leading-relaxed", 
                              isMe ? "bg-primary text-white rounded-tr-none shadow-primary/10" : "bg-white border-2 border-slate-50 text-slate-700 rounded-tl-none shadow-slate-100"
                            )}>
                              {msg.text}
                            </div>
                            <div className="flex items-center gap-2 mt-2 px-2">
                              <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">{author?.name}</span>
                              <div className="h-1 w-1 rounded-full bg-slate-300" />
                              <span className="text-[10px] font-bold text-slate-400">{msg.date}</span>
                            </div>
                          </div>
                        );
                      })}
                      {(!viewingContract?.internalMessages || viewingContract.internalMessages.length === 0) && (
                        <div className="h-full flex flex-col items-center justify-center text-muted-foreground italic">
                          <div className="p-6 bg-white rounded-full shadow-inner border mb-4">
                            <MessageSquare className="h-12 w-12 opacity-10" />
                          </div>
                          <p className="text-sm font-bold opacity-40">Inizia una conversazione con il consulente referente.</p>
                        </div>
                      )}
                    </div>
                    {isAdminOrOffice && (
                      <div className="max-w-4xl mx-auto w-full flex gap-3 items-center bg-white p-2 rounded-3xl border-2 border-slate-50 shadow-lg">
                        <Input 
                          placeholder="Digita un messaggio interno..." 
                          className="border-none shadow-none focus-visible:ring-0 text-sm font-medium h-12 px-4"
                          value={chatMessage}
                          onChange={e => setChatMessage(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                        />
                        <Button 
                          size="icon" 
                          className="rounded-2xl h-12 w-12 shrink-0 shadow-lg shadow-primary/20 transition-all hover:scale-105"
                          onClick={handleSendMessage} 
                          disabled={!chatMessage.trim()}
                        >
                          <Send className="h-5 w-5" />
                        </Button>
                      </div>
                    )}
                  </TabsContent>
                </div>
              </Tabs>
            )}
            <DialogFooter className="p-8 border-t bg-slate-50/50">
              <Button variant="outline" className="font-black text-xs uppercase tracking-widest rounded-2xl h-12 px-10" onClick={() => setViewingContractId(null)}>Chiudi Dettaglio</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Pianificazione Globale */}
        <Dialog open={isGlobalPlanningOpen} onOpenChange={setIsGlobalPlanningOpen}>
          <DialogContent className="sm:max-w-[600px] rounded-3xl border-none shadow-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <DialogTitle className="flex items-center gap-2 font-black text-xl">
                <LayoutGrid className="h-6 w-6 text-primary" /> Pianificazione Globale
              </DialogTitle>
            </DialogHeader>
            <div className="p-6 space-y-6">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase">Scadenza per tutti i servizi</Label>
                <Input type="date" value={assignDeadline} onChange={e=>setAssignDeadline(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase">Responsabili Globali</Label>
                <div className="grid grid-cols-2 gap-2 max-h-[150px] overflow-y-auto border p-3 rounded-xl">
                  {users.filter(u=>u.role==='ufficio' || u.role==='superadmin').map(u=>(
                    <div key={u.id} className="flex items-center space-x-2">
                      <Checkbox checked={assignUsers.includes(u.id)} onCheckedChange={(c)=>c?setAssignUsers([...assignUsers,u.id]):setAssignUsers(assignUsers.filter(i=>i!==u.id))} />
                      <span className="text-xs font-bold">{u.name}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-4">
                <Label className="text-[10px] font-black uppercase">Checklist di Commessa</Label>
                <div className="flex gap-2">
                  <Input placeholder="Aggiungi procedura..." value={newChecklistItemLabel} onChange={e=>setNewChecklistItemLabel(e.target.value)} />
                  <Button onClick={handleAddChecklistItem} size="icon"><Plus className="h-4 w-4" /></Button>
                </div>
                <div className="space-y-2">
                  {assignChecklist.map(item=>(
                    <div key={item.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                      <span className="text-xs font-medium">{item.label}</span>
                      <Button variant="ghost" size="icon" onClick={()=>setAssignChecklist(assignChecklist.filter(i=>i.id!==item.id))}><Trash2 className="h-3 w-3" /></Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter className="p-6 bg-slate-50/50">
              <Button onClick={handleSaveGlobalPlanning} className="w-full font-black rounded-xl h-12 shadow-lg shadow-primary/20">Salva Impostazioni Globali</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Pianificazione Singolo Servizio */}
        <Dialog open={isAssignmentModalOpen} onOpenChange={setIsAssignmentModalOpen}>
          <DialogContent className="sm:max-w-[600px] rounded-3xl border-none shadow-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <DialogTitle className="flex items-center gap-2 font-black text-xl">
                <UserCog className="h-6 w-6 text-primary" /> Pianificazione Servizio
              </DialogTitle>
              <DialogDescription className="font-bold text-[10px] uppercase text-primary">
                {assignmentTargetIdx !== null && viewingContract?.items?.[assignmentTargetIdx]?.name}
              </DialogDescription>
            </DialogHeader>
            <div className="p-6 space-y-6">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase">Scadenza Specifica</Label>
                <Input type="date" value={assignDeadline} onChange={e=>setAssignDeadline(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase">Operatori Incaricati</Label>
                <div className="grid grid-cols-2 gap-2 max-h-[150px] overflow-y-auto border p-3 rounded-xl">
                  {users.filter(u=>u.role==='ufficio' || u.role==='superadmin').map(u=>(
                    <div key={u.id} className="flex items-center space-x-2">
                      <Checkbox checked={assignUsers.includes(u.id)} onCheckedChange={(c)=>c?setAssignUsers([...assignUsers,u.id]):setAssignUsers(assignUsers.filter(i=>i!==u.id))} />
                      <span className="text-xs font-bold">{u.name}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase">Istruzioni Operative</Label>
                <Textarea value={assignNotes} onChange={e=>setAssignNotes(e.target.value)} placeholder="Dettagli per l'operatore..." className="min-h-[100px]" />
              </div>
              <div className="space-y-4">
                <Label className="text-[10px] font-black uppercase">Checklist di Esecuzione</Label>
                <div className="flex gap-2">
                  <Input placeholder="Nuovo step..." value={newChecklistItemLabel} onChange={e=>setNewChecklistItemLabel(e.target.value)} onKeyDown={e=>e.key==='Enter' && handleAddChecklistItem()} />
                  <Button onClick={handleAddChecklistItem} size="icon"><Plus className="h-4 w-4" /></Button>
                </div>
                <div className="space-y-2">
                  {assignChecklist.map(item=>(
                    <div key={item.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                      <span className="text-xs font-medium">{item.label}</span>
                      <Button variant="ghost" size="icon" onClick={()=>setAssignChecklist(assignChecklist.filter(i=>i.id!==item.id))}><Trash2 className="h-3 w-3" /></Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter className="p-6 bg-slate-50/50">
              <Button onClick={handleSaveAssignment} className="w-full font-black rounded-xl h-12 shadow-lg shadow-primary/20">Salva Assegnazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* HIDDEN EXPORT CONTAINER */}
        <div className="fixed -left-[2000px] top-0 pointer-events-none">
          <div id="office-tasks-contract-pdf-export" className="bg-white p-16 w-[800px] text-slate-800 flex flex-col min-h-[1100px] rounded-lg">
            <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
            <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
              <div className="space-y-2">{logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2><p className="text-[10px] leading-relaxed text-slate-500 font-bold max-w-[250px]">Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />P.IVA 01787260767 - Numero Verde 800980404</p></div>
              <div className="text-right space-y-1"><h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900">Contratto</h1><p className="text-sm font-black text-primary">RIF: {viewingContract?.id}</p><p className="text-[10px] font-bold text-slate-400">Emesso il {formatDisplayDate(viewingContract?.startDate)}</p></div>
            </div>
            <div className="grid grid-cols-2 gap-12 mb-12">
              <div className="space-y-3">
                <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3>
                <div className="space-y-0.5">
                  <p className="text-lg font-black text-slate-800">{clients.find(c => c.id === viewingContract?.clientId)?.name}</p>
                  <p className="text-xs text-slate-500 font-medium">{clients.find(c => c.id === viewingContract?.clientId)?.address}, {clients.find(c => c.id === viewingContract?.clientId)?.city}</p>
                  <p className="text-[10px] font-mono text-muted-foreground uppercase">P.IVA: {clients.find(c => c.id === viewingContract?.clientId)?.vatNumber}</p>
                </div>
              </div>
              <div className="space-y-3 text-right">
                <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Referente Chemichal</h3>
                <p className="text-sm font-black text-slate-800">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>
              </div>
            </div>
            <div className="border rounded-xl overflow-hidden mb-8">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead className="text-[10px] font-black uppercase py-4 pl-6">Servizio</TableHead>
                    <TableHead className="text-[10px] font-black text-right uppercase">Prezzo Unit.</TableHead>
                    <TableHead className="text-[10px] font-black text-center uppercase">Qtà</TableHead>
                    <TableHead className="text-[10px] font-black text-right uppercase pr-6">Totale</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {viewingContract?.items?.map((item, idx) => {
                    const sDetail = catalogServices.find(s => s.id === item.serviceId);
                    return (
                      <TableRow key={idx} className="border-b border-slate-100 last:border-0">
                        <TableCell className="text-xs font-black py-5 pl-6">
                          {item.name}
                          <div className="flex gap-1 mt-1">
                            {sDetail?.category && <Badge variant="outline" className="text-[7px] h-3 px-1.5 border-primary/20 text-primary font-black uppercase bg-primary/5">{sDetail.category}</Badge>}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-right font-medium text-slate-600">€{item.price.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                        <TableCell className="text-xs text-center font-bold">{item.qty}</TableCell>
                        <TableCell className="text-xs text-right font-black pr-6">€{(item.price * item.qty).toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            {viewingContract?.paymentMethod === 'bonifico' && (
              <div className="mb-12 p-6 bg-blue-50/50 border-2 border-dashed border-blue-100 rounded-2xl">
                <p className="text-[10px] font-black uppercase text-blue-600 mb-2 flex items-center gap-2">
                  <Banknote className="h-3 w-3" /> Coordinate per il pagamento (Bonifico Bancario)
                </p>
                <p className="text-xs font-bold text-slate-700">Intestatario: <span className="font-black">Chemichal S.p.A.</span></p>
                <p className="text-sm font-mono font-black text-primary mt-1">IBAN: {IBAN_CHEMICHAL}</p>
              </div>
            )}
            <div className="mt-auto space-y-3 bg-slate-50 p-8 rounded-2xl border-2 border-dashed">
              <div className="flex justify-between items-center text-xs font-bold text-slate-500"><span className="uppercase tracking-widest">Subtotale Imponibile</span><span>€{contractFinancials.subtotal.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
              <div className="flex justify-between items-center text-xs font-bold text-slate-500"><span className="uppercase tracking-widest">IVA 22%</span><span>€{contractFinancials.tax.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
              {viewingContract?.discount > 0 && <div className="flex justify-between items-center text-xs font-black text-red-600"><span className="uppercase tracking-widest">Sconto Commerciale</span><span>- €{viewingContract.discount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>}
              <Separator className="my-4 bg-slate-200" />
              <div className="flex justify-between items-center"><span className="text-lg font-black uppercase tracking-tighter text-slate-900">Importo Totale</span><span className="text-3xl font-black text-primary tracking-tighter">€{contractFinancials.total.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
            </div>
            <div className="mt-16 pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
              <div className="flex-1">
                <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Firma del Committente</p>
                {viewingContract?.signature?.data && <img src={viewingContract.signature.data} alt="Firma" className="h-16 object-contain" />}
              </div>
              <div className="flex-1 text-right">
                <p className="text-[9px] font-black uppercase text-slate-400 mb-12">L'Incaricato Chemichal S.p.A.</p>
                <p className="text-sm font-black text-slate-800">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>
              </div>
            </div>
          </div>
        </div>

        <Dialog open={isInvoiceInfoModalOpen} onOpenChange={setIsInvoiceInfoModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-3xl">
            <DialogHeader><DialogTitle className="flex items-center gap-2 text-2xl font-black"><FileText className="h-6 w-6 text-primary" /> Dati Fattura</DialogTitle></DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Numero Fattura</Label><Input placeholder="FATT-2024-..." className="h-12 rounded-xl" value={invoiceForm.number} onChange={e=>setInvoiceForm({...invoiceForm, number: e.target.value})} /></div>
              <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Data Emissione</Label><Input type="date" className="h-12 rounded-xl" value={invoiceForm.date} onChange={e=>setInvoiceForm({...invoiceForm, date: e.target.value})} /></div>
            </div>
            <DialogFooter><Button onClick={handleSaveInvoiceInfo} className="font-black px-10 rounded-xl h-12" disabled={!invoiceForm.number}>Associa Fattura</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isAddPaymentOpen} onOpenChange={setIsAddPaymentOpen}>
          <DialogContent className="sm:max-w-[450px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 font-black">
                <Banknote className="h-6 w-6 text-primary" /> Registra Incasso
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-6 py-4">
              <div className="space-y-2">
                <Label>Importo (€)</Label>
                <Input type="number" value={newPaymentData.amount} onChange={e=>setNewPaymentData({...newPaymentData, amount: Number(e.target.value)})} />
              </div>
              <div className="space-y-2">
                <Label>Data</Label>
                <Input type="date" value={newPaymentData.date} onChange={e=>setNewPaymentData({...newPaymentData, date: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label>Metodo</Label>
                <Select value={newPaymentData.method} onValueChange={v=>setNewPaymentData({...newPaymentData, method: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bonifico">Bonifico</SelectItem>
                    <SelectItem value="contanti">Contanti</SelectItem>
                    <SelectItem value="assegno">Assegno</SelectItem>
                    <SelectItem value="carta">Carta</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={()=>setIsAddPaymentOpen(false)}>Annulla</Button>
              <Button onClick={handleRegisterPayment}>Conferma</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isCreateInstallmentsOpen} onOpenChange={setIsCreateInstallmentsOpen}>
          <DialogContent className="sm:max-w-[450px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 font-black">
                <Calculator className="h-6 w-6 text-primary" /> Genera Rate
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-6 py-4">
              <div className="space-y-2">
                <Label>N. Rate</Label>
                <Input type="number" value={postInstallmentPlan.count} onChange={e=>setPostInstallmentPlan({...postInstallmentPlan, count: Number(e.target.value)})} />
              </div>
              <div className="space-y-2">
                <Label>Decorrenza</Label>
                <Input type="date" value={postInstallmentPlan.startDate} onChange={e=>setPostInstallmentPlan({...postInstallmentPlan, startDate: e.target.value})} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={()=>setIsCreateInstallmentsOpen(false)}>Annulla</Button>
              <Button onClick={handleGeneratePostInstallments}>Genera</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AlertDialog open={isInvoiceConfirmOpen} onOpenChange={setIsInvoiceConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Saldo Raggiunto!</AlertDialogTitle>
              <AlertDialogDescription>
                Il contratto è stato interamente saldato. Vuoi procedere ora con l'inserimento degli estremi della fattura?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={()=>setIsInvoiceConfirmOpen(false)}>Più tardi</AlertDialogCancel>
              <AlertDialogAction onClick={()=>{setIsInvoiceConfirmOpen(false); setIsInvoiceInfoModalOpen(true);}}>Sì, inserisci fattura</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
