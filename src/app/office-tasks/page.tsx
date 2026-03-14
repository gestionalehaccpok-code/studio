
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
import { format, parseISO, addMonths } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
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
      // Check for global assignment
      if (job.globalAssignedToIds?.includes(profileId)) {
        const client = clients.find(c => c.id === job.clientId);
        tasks.push({
          id: `GLOBAL-${job.id}`,
          uniqueId: `GLOBAL-${job.id}`,
          name: "GESTIONE GLOBALE COMMESSA",
          itemIndex: -1, // Indicates global
          contractId: job.id,
          clientName: client?.name || "N/D",
          deadline: job.endDate,
          status: calculateGlobalStatus(job.items),
          operationalChecklist: job.globalChecklist || [],
          isGlobal: true
        });
      }

      // Check individual items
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
              operationalChecklist: item.operationalChecklist || []
            });
          }
        });
      }
    });

    return tasks.sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, currentUserProfile, clients, isMounted]);

  const filteredTasks = useMemo(() => {
    return myTasks.filter(t => {
      const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           t.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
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
      // Global task status manual update (if needed, but usually derived now)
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
    
    toast({ title: "Stato Aggiornato", description: `La lavorazione è stata segnata come ${newStatus.replace('_', ' ')}.` });
  };

  const handleReopenTask = (contractId: string, itemIndex: number) => {
    const job = jobs.find(j => j.id === contractId);
    if (!job) return;

    if (itemIndex === -1) {
      // Per le globali, la riapertura è simbolica poiché lo stato è derivato,
      // ma possiamo resettare il flag globalStatus se presente
      updateJob(contractId, { globalStatus: 'in_progress' });
      toast({ title: "Gestione Globale Riaperta" });
      return;
    }

    if (!job.items) return;
    const newItems = [...job.items];
    newItems[itemIndex] = { ...newItems[itemIndex], status: 'in_progress' };
    updateJob(contractId, { items: newItems });
    toast({ title: "Lavorazione Riaperta", description: "Lo stato è stato riportato 'In Corso'." });
  };

  const handleToggleChecklistItem = (contractId: string, itemIndex: number, checklistId: string) => {
    const job = jobs.find(j => j.id === contractId);
    if (!job || !currentUserProfile) return;

    if (itemIndex === -1) {
      // Handle Global Checklist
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
      const updatedItem: any = {
        ...checklist[checkIndex],
        completed: isCompleted
      };
      
      if (isCompleted) {
        updatedItem.completedAt = format(new Date(), 'dd/MM/yyyy HH:mm');
        updatedItem.completedBy = currentUserProfile.name;
      } else {
        delete updatedItem.completedAt;
        delete updatedItem.completedBy;
      }
      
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
    toast({ 
      title: "Checklist Ripristinata", 
      description: "Tutti i task della checklist sono stati riportati allo stato non completato." 
    });
  };

  const handleFinalizeCompletion = () => {
    if (!completingTask) return;
    const job = jobs.find(j => j.id === completingTask.contractId);
    if (!job || !job.items) return;
    const newItems = [...job.items];
    newItems[completingTask.itemIndex] = { ...newItems[completingTask.itemIndex], status: 'completed', completionNotes, completionAttachments: completionFiles };
    updateJob(completingTask.contractId, { items: newItems });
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
    updateJob(suspendingTask.contractId, { items: newItems });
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
    const totalPaid = updatedPayments.reduce((acc, p) => acc + p.amount, 0) + 
                      (viewingContract.installments?.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0) || 0);
    
    let newStatus: PaymentStatus = 'parziale';
    if (totalPaid >= viewingContract.value) newStatus = 'saldato';
    else if (totalPaid === 0) newStatus = 'non_saldato';

    updateJob(viewingContractId, { 
      payments: updatedPayments,
      paymentStatus: viewingContract.installments?.length ? 'pagamento_rateale' : newStatus
    });

    setIsAddPaymentOpen(false);
    setNewPaymentData({ amount: 0, method: "bonifico", date: format(new Date(), 'yyyy-MM-dd'), note: "" });
    toast({ title: "Incasso Registrato", description: `Importo di €${payment.amount.toLocaleString('it-IT')} salvato correttamente.` });

    if (totalPaid >= viewingContract.value && !viewingContract.invoiceInfo) {
      setTimeout(() => setIsInvoiceConfirmOpen(true), 1000);
    }
  };

  const handleToggleInstallmentPaid = (idx: number) => {
    if (!viewingContractId || !viewingContract) return;

    const newInst = [...(viewingContract.installments || [])];
    newInst[idx] = { ...newInst[idx], paid: !newInst[idx].paid };

    const totalPaid = (viewingContract.payments?.reduce((acc, p) => acc + p.amount, 0) || 0) + 
                      newInst.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0);
    
    let newStatus: PaymentStatus = 'pagamento_rateale';
    if (totalPaid >= viewingContract.value) newStatus = 'saldato';

    updateJob(viewingContractId, { 
      installments: newInst,
      paymentStatus: newStatus
    });
    
    toast({ title: newInst[idx].paid ? "Rata Pagata" : "Rata Ripristinata" });

    if (newInst[idx].paid && totalPaid >= viewingContract.value && !viewingContract.invoiceInfo) {
      setTimeout(() => setIsInvoiceConfirmOpen(true), 1000);
    }
  };

  const handleSaveInvoiceInfo = () => {
    if (!viewingContractId || !invoiceForm.number) return;
    updateJob(viewingContractId, {
      invoiceInfo: {
        number: invoiceForm.number,
        date: invoiceForm.date
      }
    });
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
      newInst.push({
        date: format(addMonths(baseDate, i), 'yyyy-MM-dd'),
        amount: parseFloat(amountPerInstallment.toFixed(2)),
        paid: false
      });
    }

    updateJob(viewingContractId, { 
      installments: newInst,
      paymentStatus: 'pagamento_rateale'
    });

    setIsCreateInstallmentsOpen(false);
    toast({ title: "Piano Rateale Generato" });
  };

  const openAssignmentModal = (idx: number) => {
    if (!viewingContract) return;
    const item = viewingContract.items?.[idx];
    if (!item) return;
    setAssignmentTargetIdx(idx);
    setAssignDeadline(item.plannedDeadline || viewingContract.endDate || "");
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
    newItems[assignmentTargetIdx] = {
      ...newItems[assignmentTargetIdx],
      assignedToIds: assignUsers,
      plannedDeadline: assignDeadline,
      assignmentNotes: assignNotes,
      operationalChecklist: assignChecklist
    };
    updateJob(viewingContractId, { items: newItems });
    setIsAssignmentModalOpen(false);
    setAssignmentTargetIdx(null);
    toast({ title: "Pianificazione Salvata" });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map(file => ({ name: file.name, size: (file.size / 1024).toFixed(1) + " KB", url: URL.createObjectURL(file) }));
      setCompletionFiles(prev => [...prev, ...newFiles]);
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

  const formatDateSafe = (dateStr?: string) => {
    if (!dateStr || dateStr.trim() === '') return '—';
    try { return format(parseISO(dateStr), 'dd/MM/yyyy'); } catch (e) { return '—'; }
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  if (!isMounted) return null;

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
              {myTasks.filter(t => t.status !== 'completed').length} Task in Gestione
            </Badge>
          </div>
        </div>

        <Card className="shadow-sm border-none bg-white">
          <CardHeader className="pb-4 border-b bg-slate-50/30">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <Filter className="h-4 w-4 text-primary" /> Filtri Task
              </CardTitle>
              <div className="flex flex-1 max-w-2xl gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Cerca cliente o servizio..." 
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
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50">
                  <TableHead className="font-black uppercase text-[10px] pl-6">Stato</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Prestazione</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Cliente</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Scadenza</TableHead>
                  <TableHead className="text-right font-black uppercase text-[10px] pr-6">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingJobs ? (
                  <TableRow><TableCell colSpan={5} className="h-32 text-center text-muted-foreground">Caricamento task...</TableCell></TableRow>
                ) : filteredTasks.map((task) => (
                  <React.Fragment key={task.uniqueId}>
                    <TableRow className={cn("hover:bg-slate-50/50 border-b-0", expandedTasks.includes(task.uniqueId) && "bg-primary/5", task.isGlobal && "ring-2 ring-primary/20 bg-primary/[0.02]")}>
                      <TableCell className="pl-6">
                        {task.isGlobal ? <Badge className="bg-primary text-white text-[8px] font-black uppercase mb-1 block w-fit">Global</Badge> : null}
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
                      <TableCell className="text-xs font-bold text-slate-600">{format(parseISO(task.deadline), 'dd/MM/yyyy')}</TableCell>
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
                {filteredTasks.length === 0 && !isLoadingJobs && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-64 text-center">
                      <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground italic">
                        <div className="bg-slate-50 p-6 rounded-full mb-2">
                          <CheckCircle2 className="h-12 w-12 opacity-10" />
                        </div>
                        <p className="text-sm font-bold text-slate-400">Non ci sono lavorazioni assegnate che corrispondono ai filtri.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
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
                          <div className="text-right space-y-1"><h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900">Contratto</h1><p className="text-sm font-black text-primary">RIF: {viewingContract?.id}</p><p className="text-[10px] font-bold text-slate-400">Emesso il {viewingContract?.startDate}</p></div>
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

                        {viewingContract?.paymentMethod === 'bonifico' && (
                          <div className="mb-12 p-6 bg-blue-50/50 border-2 border-dashed border-blue-100 rounded-2xl">
                            <p className="text-[10px] font-black uppercase text-blue-600 mb-2 flex items-center gap-2">
                              <Banknote className="h-3 w-3" /> Coordinate per il pagamento (Bonifico Bancario)
                            </p>
                            <p className="text-xs font-bold text-slate-700">Intestatario: <span className="font-black">Chemichal S.p.A.</span></p>
                            <p className="text-sm font-mono font-black text-primary mt-1">IBAN: IT26T0542441990000000155732</p>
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
                            {viewingContract?.signature?.method === 'otp' && viewingContract.signature.otpDetails && (
                              <div className="text-[10px] font-black text-green-600 italic p-4 bg-green-50 rounded-2xl border border-green-100 space-y-1">
                                <p className="flex items-center gap-2"><Smartphone className="h-4 w-4" /> Validato tramite OTP WhatsApp</p>
                                <p className="text-slate-500 font-bold opacity-70">Transazione: {format(parseISO(viewingContract.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}</p>
                              </div>
                            )}
                          </div>
                          <div className="flex-1 text-right">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12">L'Incaricato Chemichal S.p.A.</p>
                            <p className="text-sm font-black text-slate-800">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>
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
                                          {formatDateSafe(t.birthDate)} a {t.birthPlace || 'N/D'}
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
                                          <Clock className="h-3 w-3" /> Scadenza: {formatDateSafe(item.plannedDeadline || viewingContract.endDate)}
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
                                            <span className="flex items-center gap-1.5"><Calendar className="h-2.5 w-2.5" /> {formatDateSafe(t.birthDate)} - {t.birthPlace || 'N/D'}</span>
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
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <Card className="border-none shadow-sm bg-white overflow-hidden">
                          <CardHeader className="bg-slate-50/50 pb-2"><CardTitle className="text-[10px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-2"><Euro className="h-3 w-3" /> Valore Contratto</CardTitle></CardHeader>
                          <CardContent className="pt-4">
                            <p className="text-3xl font-black text-slate-800 tracking-tighter">€{contractFinancials.total.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</p>
                            <div className="flex items-center gap-2 mt-2">
                              <Badge className="bg-blue-50 text-blue-700 font-black text-[8px] uppercase">{viewingContract.paymentStatus?.replace('_', ' ')}</Badge>
                              {viewingContract.invoiceInfo && (
                                <Badge variant="outline" className="border-primary/30 text-primary font-black text-[8px] uppercase bg-primary/5">
                                  FATTURATO: {viewingContract.invoiceInfo.number} del {formatDateSafe(viewingContract.invoiceInfo.date)}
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
                                  <TableCell className="text-xs font-medium">{formatDateSafe(p.date)}</TableCell>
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
                                      <p className="text-sm font-bold text-slate-700">{formatDateSafe(inst.date)}</p>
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
                    <div className="max-w-4xl mx-auto space-y-8">
                      <div className="space-y-4">
                        <div className="flex items-center gap-3 text-primary">
                          <div className="p-2 bg-primary/10 rounded-lg"><Info className="h-5 w-5" /></div>
                          <h3 className="font-black text-lg uppercase tracking-tight">Istruzioni operative del Consulente</h3>
                        </div>
                        <Card className="bg-white border-2 border-primary/5 shadow-inner rounded-3xl">
                          <CardContent className="p-8 text-sm text-slate-700 leading-relaxed italic font-medium">
                            {viewingContract?.officeNotes ? `"${viewingContract.officeNotes}"` : "Nessuna istruzione aggiuntiva inserita per questa pratica."}
                          </CardContent>
                        </Card>
                      </div>
                      
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 text-primary">
                            <div className="p-2 bg-primary/10 rounded-lg"><Paperclip className="h-5 w-5" /></div>
                            <h3 className="font-black text-lg uppercase tracking-tight">Documentazione allegata</h3>
                          </div>
                          <Badge variant="secondary" className="font-black">{viewingContract?.attachments?.length || 0} ALLEGATI</Badge>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {viewingContract?.attachments?.map((file, i) => (
                            <div key={i} className="flex items-center justify-between p-5 bg-white border-2 border-slate-50 rounded-3xl shadow-sm hover:ring-4 ring-primary/5 transition-all group">
                              <div className="flex items-center gap-4">
                                <div className="p-3 bg-slate-50 rounded-2xl text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                                  <FileText className="h-6 w-6" />
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-sm font-black text-slate-700 truncate max-w-[180px]">{file.name}</span>
                                  <span className="text-[10px] text-muted-foreground uppercase font-black">{file.size}</span>
                                </div>
                              </div>
                              <Button 
                                variant="ghost" 
                                size="icon"
                                className="h-10 w-10 text-primary bg-slate-50 hover:bg-primary hover:text-white rounded-xl"
                                onClick={() => {
                                  if (file.url) {
                                    const link = document.createElement('a');
                                    link.href = file.url;
                                    link.download = file.name;
                                    link.click();
                                  }
                                }}
                              >
                                <FileDown className="h-5 w-5" />
                              </Button>
                            </div>
                          ))}
                          {(!viewingContract?.attachments || viewingContract.attachments.length === 0) && (
                            <div className="col-span-2 py-16 flex flex-col items-center justify-center text-muted-foreground italic bg-white border-2 border-dashed border-slate-100 rounded-3xl">
                              <Paperclip className="h-12 w-12 mb-3 opacity-10" />
                              <p className="text-sm font-bold opacity-40">Nessun documento allegato dal consulente.</p>
                            </div>
                          )}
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
                  </TabsContent>
                </div>
              </Tabs>
            )}
            <DialogFooter className="p-8 border-t bg-slate-50/50">
              <Button variant="outline" className="font-black text-xs uppercase tracking-widest rounded-2xl h-12 px-10" onClick={() => setViewingContractId(null)}>Chiudi Dettaglio</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* HIDDEN CONTAINER FOR PDF EXPORTS */}
        <div className="fixed -left-[2000px] top-0 pointer-events-none">
          {/* 1. PDF CONTRATTO */}
          <div id="office-tasks-contract-pdf-export" className="bg-white p-16 w-[800px] text-slate-800 flex flex-col min-h-[1100px] rounded-lg">
            <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
            <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
              <div className="space-y-2">{logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2><p className="text-[10px] leading-relaxed text-slate-500 font-bold max-w-[250px]">Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />P.IVA 01787260767 - Numero Verde 800980404</p></div>
              <div className="text-right space-y-1"><h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900">Contratto</h1><p className="text-sm font-black text-primary">RIF: {viewingContract?.id}</p><p className="text-[10px] font-bold text-slate-400">Emesso il {viewingContract?.startDate}</p></div>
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
                <p className="text-sm font-mono font-black text-primary mt-1">IBAN: IT26T0542441990000000155732</p>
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
                {viewingContract?.signature?.method === 'otp' && viewingContract.signature.otpDetails && (
                  <div className="text-[10px] font-black text-green-600 italic p-4 bg-green-50 rounded-2xl border border-green-100 space-y-1">
                    <p className="flex items-center gap-2"><Smartphone className="h-4 w-4" /> Validato tramite OTP WhatsApp</p>
                    <p className="text-slate-500 font-bold opacity-70">Transazione: {format(parseISO(viewingContract.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}</p>
                  </div>
                )}
              </div>
              <div className="flex-1 text-right">
                <p className="text-[9px] font-black uppercase text-slate-400 mb-12">L'Incaricato Chemichal S.p.A.</p>
                <p className="text-sm font-black text-slate-800">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>
              </div>
            </div>
          </div>

          {/* 2. PDF ELENCO CORSISTI */}
          <div id="office-tasks-trainees-pdf-export" className="bg-white p-16 w-[800px] text-slate-800 flex flex-col min-h-[1100px] rounded-lg">
            <div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10">
              <div className="space-y-2">
                {logo && <img src={logo.imageUrl} alt="Logo" width={140} className="mb-2 object-contain" />}
                <h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2>
                <p className="text-[10px] leading-relaxed text-slate-500 font-bold">
                  Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                  P.IVA 01787260767 - Numero Verde 800980404
                </p>
              </div>
              <div className="text-right">
                <h1 className="text-2xl font-black uppercase tracking-tighter mb-1">Elenco Partecipanti</h1>
                <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Protocollo: {viewingContract?.id}</p>
                <p className="text-[10px] font-bold mt-2">Data Estrazione: {format(new Date(), 'dd/MM/yyyy HH:mm')}</p>
              </div>
            </div>

            <div className="mb-10 space-y-2">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b pb-1">Committente</h3>
              <p className="text-sm font-black text-slate-800">{clients.find(c => c.id === viewingContract?.clientId)?.name}</p>
              <p className="text-xs text-slate-500 font-medium">{clients.find(c => c.id === viewingContract?.clientId)?.address}, {clients.find(c => c.id === viewingContract?.clientId)?.city}</p>
            </div>

            <div className="space-y-12 flex-1">
              {viewingContract?.items?.filter(item => (item.trainees?.length || 0) > 0).map((item, idx) => {
                const sDetail = catalogServices.find(s => s.id === item.serviceId);
                return (
                  <div key={idx} className="space-y-4">
                    <div className="flex flex-col border-b-2 border-slate-100 pb-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-black text-primary uppercase text-xs tracking-widest">{item.name}</h4>
                        <p className="text-[10px] font-black text-slate-400 uppercase">{item.trainees?.length} Partecipanti</p>
                      </div>
                      <div className="flex gap-2 mt-1">
                        {sDetail?.category && <span className="text-[8px] font-bold text-slate-400 uppercase">Area: {sDetail.category}</span>}
                      </div>
                    </div>
                    <Table>
                      <TableHeader className="bg-slate-50">
                        <TableRow>
                          <TableHead className="text-[9px] font-black uppercase">Nominativo</TableHead>
                          <TableHead className="text-[9px] font-black uppercase">Data/Luogo Nascita</TableHead>
                          <TableHead className="text-[9px] font-black uppercase">Mansione</TableHead>
                          <TableHead className="text-[9px] font-black uppercase text-right">Contatti</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {item.trainees?.map((t, tIdx) => (
                          <TableRow key={tIdx} className="border-b border-slate-100 last:border-0">
                            <TableCell className="text-[10px] font-black py-4">{t.name}</TableCell>
                            <TableCell className="text-[10px] font-medium text-slate-600">
                              {formatDateSafe(t.birthDate)}<br/>
                              <span className="text-[8px] font-bold text-slate-400 uppercase">{t.birthPlace || 'N/D'}</span>
                            </TableCell>
                            <TableCell className="text-[10px] font-black text-primary uppercase">{t.jobRole || '—'}</TableCell>
                            <TableCell className="text-[10px] text-right space-y-0.5">
                              <p className="font-medium text-slate-700">{t.email || '—'}</p>
                              <p className="font-bold text-slate-400">{t.phone || '—'}</p>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                );
              })}
            </div>

            <div className="mt-12 pt-8 border-t border-slate-100 flex justify-between items-end">
              <p className="text-[8px] text-muted-foreground italic">Documento generato dal sistema Vinsystem 2.0 AI</p>
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">© Chemichal S.p.A.</p>
            </div>
          </div>
        </div>

        {/* MODALE ASSEGNAZIONE PIANIFICAZIONE (Lavorazioni Ufficio) */}
        <Dialog open={isAssignmentModalOpen} onOpenChange={setIsAssignmentModalOpen}>
          <DialogContent className="sm:max-w-[700px] rounded-[2.5rem] overflow-hidden p-0 border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-primary text-white rounded-2xl">
                  <UserCog className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black">Pianificazione Lavorazione</DialogTitle>
                  <DialogDescription className="text-xs font-bold uppercase text-primary tracking-widest mt-1">Configurazione task e assegnazione team</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="max-h-[70vh]">
              <div className="p-8 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Team Ufficio Assegnato</Label>
                    <div className="grid gap-2 max-h-[250px] overflow-y-auto pr-2">
                      {users.filter(u => u.role === 'superadmin' || u.role === 'ufficio').map(u => (
                        <div key={u.id} className={cn("p-3 rounded-xl border flex items-center justify-between cursor-pointer", assignUsers.includes(u.id) ? "bg-primary/5 border-primary" : "bg-white hover:bg-slate-50")} onClick={() => { const current = [...assignUsers]; if (current.includes(u.id)) { setAssignUsers(current.filter(id => id !== u.id)); } else { setAssignUsers([...current, u.id]); } }}>
                          <div className="flex items-center gap-3"><div className={cn("h-8 w-8 rounded-full flex items-center justify-center font-black text-xs", assignUsers.includes(u.id) ? "bg-primary text-white" : "bg-slate-100 text-slate-500")}>{u.name[0].toUpperCase()}</div><div><p className="text-xs font-bold text-slate-700">{u.name}</p></div></div>
                          {assignUsers.includes(u.id) && <CheckCircle2 className="h-4 w-4 text-primary" />}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-6">
                    <div className="space-y-2"><Label className="text-[10px] uppercase font-black text-muted-foreground">Scadenza Pianificata</Label><Input type="date" className="h-12 rounded-xl" value={assignDeadline} onChange={e => setAssignDeadline(e.target.value)} /></div>
                    <div className="space-y-2"><Label className="text-[10px] uppercase font-black text-muted-foreground">Note Operative</Label><Textarea placeholder="Istruzioni..." className="h-[120px]" value={assignNotes} onChange={e => setAssignNotes(e.target.value)} /></div>
                  </div>
                </div>

                <div className="space-y-4 pt-6 border-t">
                  <div className="flex items-center justify-between">
                    <Label className="text-[10px] uppercase font-black text-primary flex items-center gap-2 tracking-widest">
                      <ListTodo className="h-3.5 w-3.5" /> Checklist Operativa Lavorazione
                    </Label>
                    <Badge variant="secondary" className="font-bold">{assignChecklist.length} Task</Badge>
                  </div>
                  
                  <div className="flex gap-2">
                    <Input 
                      placeholder="Aggiungi un task operativo..." 
                      value={newChecklistItemLabel}
                      onChange={e => setNewChecklistItemLabel(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleAddChecklistItem()}
                      className="h-11 rounded-xl"
                    />
                    <Button type="button" onClick={handleAddChecklistItem} className="h-11 rounded-xl px-6 font-bold shadow-sm">
                      <Plus className="h-4 w-4 mr-2" /> Aggiungi
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                    {assignChecklist.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl shadow-sm group hover:border-primary/30 transition-all animate-in zoom-in-95">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-2 w-2 rounded-full bg-primary/30 group-hover:bg-primary transition-colors shrink-0" />
                          <span className="text-xs font-bold text-slate-700 truncate pr-2 leading-tight">{item.label}</span>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-destructive hover:bg-red-50 hover:text-red-600 rounded-lg shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => setAssignChecklist(prev => prev.filter(i => i.id !== item.id))}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => setIsAssignmentModalOpen(false)}>Annulla</Button>
              <Button onClick={handleSaveAssignment} className="bg-primary text-white font-black px-10 rounded-xl h-12 shadow-lg gap-2">Salva Pianificazione <Check className="h-4 w-4" /></Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Global Planning Modal */}
        <Dialog open={isGlobalPlanningOpen} onOpenChange={setIsGlobalPlanningOpen}>
          <DialogContent className="sm:max-w-[1000px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-primary text-white rounded-2xl shadow-lg">
                  <LayoutGrid className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black">Pianificazione Globale Commessa</DialogTitle>
                  <DialogDescription className="text-xs font-bold uppercase text-primary mt-1">Gestione centralizzata di tutti i servizi del contratto</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden">
              <ScrollArea className="h-full p-8 bg-slate-50/30">
                <div className="space-y-10">
                  {/* Gestione Strategica Globale */}
                  <Card className="border-none shadow-md bg-white overflow-hidden ring-4 ring-primary/5">
                    <div className="p-6 bg-primary/5 border-b border-primary/10">
                      <div className="flex items-center gap-3">
                        <Trophy className="h-6 w-6 text-primary" />
                        <h4 className="font-black text-lg text-primary uppercase tracking-tight">Gestione Strategica della Commessa</h4>
                      </div>
                    </div>
                    <div className="p-8 space-y-8">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        <div className="space-y-4">
                          <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-2">
                            <Users className="h-3 w-3" /> Responsabilità Globale
                          </Label>
                          <div className="grid gap-2 max-h-[200px] overflow-y-auto pr-2">
                            {users.filter(u => u.role === 'superadmin' || u.role === 'ufficio').map(u => (
                              <div key={u.id} className={cn("p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all", assignUsers.includes(u.id) ? "bg-primary border-primary text-white shadow-md" : "bg-white hover:bg-slate-50")} onClick={() => { const current = [...assignUsers]; if (current.includes(u.id)) { setAssignUsers(current.filter(id => id !== u.id)); } else { setAssignUsers([...current, u.id]); } }}>
                                <div className="flex items-center gap-3">
                                  <div className={cn("h-8 w-8 rounded-full flex items-center justify-center font-black text-xs", assignUsers.includes(u.id) ? "bg-white text-primary" : "bg-slate-100 text-slate-500")}>{u.name[0].toUpperCase()}</div>
                                  <p className="text-xs font-bold">{u.name}</p>
                                </div>
                                {assignUsers.includes(u.id) && <CheckCircle2 className="h-4 w-4 text-white" />}
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-4">
                          <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-2">
                            <Calendar className="h-3 w-3" /> Scadenza Pianificazione Globale
                          </Label>
                          <Input 
                            type="date" 
                            className="h-12 rounded-xl bg-slate-50 border-none shadow-inner text-lg font-bold" 
                            value={assignDeadline} 
                            onChange={e => setAssignDeadline(e.target.value)} 
                          />
                          <Alert className="bg-blue-50 border-none">
                            <Info className="h-4 w-4 text-blue-600" />
                            <AlertDescription className="text-[10px] font-bold text-blue-800 leading-tight">
                              L'impostazione di questa data aggiornerà automaticamente la scadenza di TUTTI i servizi contenuti nel contratto.
                            </AlertDescription>
                          </Alert>
                        </div>
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <Label className="text-[10px] uppercase font-black text-primary flex items-center gap-2 tracking-widest">
                              <ListTodo className="h-3.5 w-3.5" /> Checklist Globale
                            </Label>
                            <Badge variant="secondary" className="font-bold">{assignChecklist.length} Task</Badge>
                          </div>
                          
                          <div className="flex gap-2">
                            <Input 
                              placeholder="Nuova attività..." 
                              value={newChecklistItemLabel}
                              onChange={e => setNewChecklistItemLabel(e.target.value)}
                              onKeyDown={e => e.key === 'Enter' && handleAddChecklistItem()}
                              className="h-11 rounded-xl bg-slate-50 border-none shadow-inner"
                            />
                            <Button onClick={handleAddChecklistItem} className="h-11 rounded-xl font-bold">Add</Button>
                          </div>

                          <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2">
                            {assignChecklist.map((item) => (
                              <div key={item.id} className="flex items-center justify-between p-3 bg-slate-50 border rounded-xl group">
                                <span className="text-xs font-bold text-slate-700">{item.label}</span>
                                <Button variant="ghost" size="icon" className="h-3.5 w-3.5 text-destructive opacity-0 group-hover:opacity-100" onClick={() => setAssignChecklist(prev => prev.filter(i => i.id !== item.id))}>
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="flex justify-end pt-4 border-t">
                        <Button className="font-black px-10 rounded-xl h-12 shadow-lg" onClick={() => {
                          if(!viewingContractId || !viewingContract) return;
                          
                          // Update all items with the global deadline
                          const newItems = viewingContract.items?.map(item => ({
                            ...item,
                            plannedDeadline: assignDeadline
                          }));

                          updateJob(viewingContractId, { 
                            globalAssignedToIds: assignUsers, 
                            globalChecklist: assignChecklist,
                            items: newItems
                          });
                          toast({ title: "Configurazione Globale Salvata", description: "Le modifiche sono state applicate alla gestione della commessa e a tutti i servizi." });
                        }}>Salva Gestione Globale</Button>
                      </div>
                    </div>
                  </Card>

                  <Separator />

                  {/* Lista Servizi Singoli */}
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Dettaglio Servizi in Pianificazione</h4>
                    {viewingContract?.items?.map((item, idx) => {
                      const isAssigned = (item.assignedToIds || []).length > 0;
                      return (
                        <Card key={idx} className="border-none shadow-sm bg-white overflow-hidden group">
                          <div className="p-6">
                            <div className="flex items-center justify-between mb-6">
                              <div className="flex items-center gap-4">
                                <div className="p-2.5 bg-slate-100 rounded-xl text-slate-500 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                                  <ShieldCheck className="h-5 w-5" />
                                </div>
                                <div>
                                  <h4 className="font-black text-slate-800 leading-tight">{item.name}</h4>
                                  <div className="flex items-center gap-3 mt-1">
                                    <Badge variant="outline" className="text-[8px] font-black uppercase bg-slate-50 text-slate-400 border-slate-200">QTÀ {item.qty}</Badge>
                                    <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                                      <Clock className="h-3 w-3" /> Scadenza: {formatDateSafe(item.plannedDeadline || viewingContract.endDate)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                <div className="text-right hidden md:block">
                                  <p className="text-[9px] font-black uppercase text-slate-400 mb-1">Stato Lavorazione</p>
                                  <Badge className={cn(
                                    "uppercase text-[9px] font-black",
                                    item.status === 'completed' ? "bg-green-600" : 
                                    item.status === 'in_progress' ? "bg-blue-600" : 
                                    item.status === 'suspended' ? "bg-red-600" : "bg-slate-400"
                                  )}>
                                    {item.status || 'pending'}
                                  </Badge>
                                </div>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="h-10 rounded-xl font-bold border-primary/20 text-primary hover:bg-primary/5 gap-2"
                                  onClick={() => openAssignmentModal(idx)}
                                >
                                  <UserCog className="h-4 w-4" /> Gestisci Task
                                </Button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100">
                              <div>
                                <p className="text-[10px] font-black uppercase text-slate-400 mb-3 flex items-center gap-2">
                                  <Users className="h-3 w-3" /> Team Assegnato
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  {isAssigned ? item.assignedToIds?.map(uid => {
                                    const user = users.find(u => u.id === uid);
                                    return (
                                      <Badge key={uid} variant="secondary" className="h-7 px-3 rounded-lg gap-2 bg-slate-100 text-slate-700 font-bold border-none">
                                        <div className="h-4 w-4 rounded-full bg-primary text-white text-[8px] flex items-center justify-center font-black">
                                          {user?.name?.[0].toUpperCase()}
                                        </div>
                                        {user?.name}
                                      </Badge>
                                    );
                                  }) : (
                                    <span className="text-[10px] text-muted-foreground italic font-medium bg-slate-50 px-3 py-1.5 rounded-lg border border-dashed">Nessun operatore assegnato</span>
                                  )}
                                </div>
                              </div>
                              <div>
                                <p className="text-[10px] font-black uppercase text-slate-400 mb-3 flex items-center justify-between">
                                  <span className="flex items-center gap-2"><ListTodo className="h-3 w-3" /> Avanzamento Checklist</span>
                                  <span className="font-bold text-primary">{item.operationalChecklist?.filter(i => i.completed).length || 0}/{item.operationalChecklist?.length || 0} Task</span>
                                </p>
                                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                  <div 
                                    className="h-full bg-primary transition-all duration-500" 
                                    style={{ width: `${item.operationalChecklist?.length ? (item.operationalChecklist.filter(i => i.completed).length / item.operationalChecklist.length) * 100 : 0}%` }} 
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50">
              <Button variant="outline" className="font-black text-xs uppercase tracking-widest rounded-2xl h-12 px-12" onClick={() => setIsGlobalPlanningOpen(false)}>Chiudi Pianificazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* FINANCIAL MODALS (REGISTER PAYMENT, GENERATE INSTALLMENTS, INVOICE) */}
        <Dialog open={isAddPaymentOpen} onOpenChange={setIsAddPaymentOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-black">
                <Euro className="h-6 w-6 text-primary" /> Registra Incasso
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Importo Versato (€)</Label>
                <Input 
                  type="number" 
                  className="h-12 text-2xl font-black text-primary rounded-xl"
                  value={newPaymentData.amount}
                  onChange={e => setNewPaymentData({...newPaymentData, amount: parseFloat(e.target.value)})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Data</Label><Input type="date" className="rounded-xl" value={newPaymentData.date} onChange={e=>setNewPaymentData({...newPaymentData, date: e.target.value})} /></div>
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black">Metodo</Label>
                  <Select value={newPaymentData.method} onValueChange={v=>setNewPaymentData({...newPaymentData, method: v})}>
                    <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="bonifico">Bonifico</SelectItem><SelectItem value="contanti">Contanti</SelectItem><SelectItem value="assegno">Assegno</SelectItem></SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Note</Label><Input className="rounded-xl" value={newPaymentData.note} onChange={e=>setNewPaymentData({...newPaymentData, note: e.target.value})} /></div>
            </div>
            <DialogFooter><Button onClick={handleRegisterPayment} className="font-black px-10 rounded-xl h-12">Salva Incasso</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isCreateInstallmentsOpen} onOpenChange={setIsCreateInstallmentsOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-3xl">
            <DialogHeader><DialogTitle className="flex items-center gap-2 text-2xl font-black"><Calculator className="h-6 w-6 text-primary" /> Crea Piano Rateale</DialogTitle></DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Numero di Rate</Label><Input type="number" min={2} max={12} className="h-12 text-xl font-bold rounded-xl" value={postInstallmentPlan.count} onChange={e=>setPostInstallmentPlan({...postInstallmentPlan, count: parseInt(e.target.value)})} /></div>
              <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Decorrenza</Label><Input type="date" className="h-11 rounded-xl" value={postInstallmentPlan.startDate} onChange={e=>setPostInstallmentPlan({...postInstallmentPlan, startDate: e.target.value})} /></div>
            </div>
            <DialogFooter><Button onClick={handleGeneratePostInstallments} className="font-black px-10 rounded-xl h-12">Attiva Piano Rateale</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <AlertDialog open={isInvoiceConfirmOpen} onOpenChange={setIsInvoiceConfirmOpen}>
          <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
            <AlertDialogHeader>
              <div className="flex items-center gap-3 text-primary mb-2">
                <div className="p-3 bg-primary/10 rounded-2xl"><FileCheck className="h-6 w-6" /></div>
                <AlertDialogTitle className="text-2xl font-black tracking-tight">Saldo Completato</AlertDialogTitle>
              </div>
              <AlertDialogDescription className="text-sm font-medium text-slate-600 leading-relaxed">
                È stata già generata una fattura per questo saldo?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
              <AlertDialogCancel onClick={() => setIsInvoiceConfirmOpen(false)} className="rounded-xl font-bold border-none shadow-none bg-transparent hover:bg-slate-200">No</AlertDialogCancel>
              <AlertDialogAction onClick={() => { setIsInvoiceConfirmOpen(false); setTimeout(() => setIsInvoiceInfoModalOpen(true), 300); }} className="rounded-xl font-black bg-primary hover:bg-primary/90 px-8">Sì, inserisci dati</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* HIDDEN EXPORT CONTAINER */}
        <div className="fixed -left-[2000px] top-0 pointer-events-none">
          <div id="office-tasks-contract-pdf-export" className="bg-white p-16 w-[800px] text-slate-800 flex flex-col min-h-[1100px] rounded-lg">
            <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
            <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
              <div className="space-y-2">{logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2><p className="text-[10px] leading-relaxed text-slate-500 font-bold max-w-[250px]">Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />P.IVA 01787260767 - Numero Verde 800980404</p></div>
              <div className="text-right space-y-1"><h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900">Contratto</h1><p className="text-sm font-black text-primary">RIF: {viewingContract?.id}</p><p className="text-[10px] font-bold text-slate-400">Emesso il {viewingContract?.startDate}</p></div>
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
                <p className="text-sm font-mono font-black text-primary mt-1">IBAN: IT26T0542441990000000155732</p>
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
      </div>
    </DashboardLayout>
  );
}
