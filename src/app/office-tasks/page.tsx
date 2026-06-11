"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  ClipboardList, 
  Clock, 
  CheckCircle2, 
  ChevronRight, 
  Building2, 
  PlayCircle,
  PauseCircle, 
  Search,
  Filter,
  X,
  Upload, 
  FileText, 
  Trash2, 
  Check, 
  Save,
  RefreshCw, 
  Info, 
  Eye, 
  Briefcase, 
  Printer, 
  Loader2, 
  ChevronDown, 
  ChevronUp, 
  ListTodo, 
  Send, 
  Users, 
  Trophy, 
  AlertTriangle, 
  ShieldCheck, 
  Package, 
  Mail, 
  Phone, 
  Layers, 
  Paperclip, 
  MessageSquare, 
  MessageCircle,
  History, 
  CheckCircle, 
  Download, 
  UserCheck, 
  LayoutDashboard, 
  Target, 
  Calendar, 
  Settings2, 
  GripVertical, 
  Plus, 
  FolderPlus, 
  Edit2, 
  MoreVertical, 
  MoveHorizontal,
  User,
  MoveUp,
  MoveDown,
  ArrowUpRight,
  ArrowRightLeft,
  AlertCircle,
  Flame,
  Banknote,
  Wallet,
  Receipt,
  CalendarDays,
  CreditCard,
  CornerDownRight,
  Percent,
  Fingerprint,
  Hash
} from "lucide-react";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser, useStorage } from "@/firebase";
import React, { useState, useMemo, useEffect, useRef } from "react";
import { format, parseISO, isWithinInterval, startOfWeek, endOfWeek, addDays, isPast, startOfDay, endOfDay, addMonths, isValid } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { ContractLineItem, OperationalChecklistItem, Contract, ChecklistTemplate, KanbanColumn, IntegrationEntry, ResolutionEntry, TraineeInfo, PaymentEntry, PaymentStatus, Installment } from "@/lib/types";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PlaceHolderImages } from "@/lib/placeholder-images";

const DEFAULT_COLUMNS: KanbanColumn[] = [
  { id: 'col-1', title: 'In Attesa', status: 'pending', order: 0 },
  { id: 'col-2', title: 'In Lavorazione', status: 'in_progress', order: 1 },
  { id: 'col-3', title: 'Completate', status: 'completed', order: 2 },
  { id: 'col-4', title: 'Sospensioni', status: 'suspended', order: 3 },
];

function isValidDate(d: any) {
  return d instanceof Date && !isNaN(d.getTime());
}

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
    
    const itemBase = item.price * billableCount;
    const itemAdjustedTaxable = itemBase * adjFactor;
    const itemVat = itemAdjustedTaxable * ((item.taxRate ?? 22) / 100);

    totalTaxable += itemAdjustedTaxable;
    totalVat += itemVat;
  });

  return totalTaxable + totalVat;
};

export default function OfficeTasksPage() {
  const { jobs, updateJob } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, checklistTemplates, companySettings, setCompanySettings } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();
  
  const [isMounted, setIsMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [consultantFilter, setConsultantFilter] = useState("all");
  const [deadlineFilter, setDeadlineFilter] = useState<'all' | 'this_week' | 'overdue'>('all');
  const [isUrgentFilter, setIsUrgentFilter] = useState(false);
  const [isSuspendedFilter, setIsSuspendedFilter] = useState(false);
  const [showAllOfficeTasks, setShowAllOfficeTasks] = useState(false);
  const [collapsedColumns, setCollapsedColumns] = useState<string[]>([]);
  
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);

  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [targetTemplateContractId, setTargetTemplateContractId] = useState<string | null>(null);
  const [targetTemplateItemIdx, setTargetTemplateItemIdx] = useState<number | 'global' | null>(null);

  const [newCheckLabels, setNewCheckLabels] = useState<Record<string, string>>({});

  const [isSuspensionModalOpen, setIsSuspensionModalOpen] = useState(false);
  const [suspensionData, setSuspensionReason] = useState("");
  const [targetContractId, setTargetContractId] = useState<string | null>(null);
  const [targetItemIdx, setTargetItemIdx] = useState<number | null>(null);

  const [isColumnModalOpen, setIsColumnModalOpen] = useState(false);

  // Financial States
  const [newPaymentAmount, setNewPaymentAmount] = useState<string>("");
  const [newPaymentDate, setNewPaymentDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [newPaymentMethod, setNewPaymentMethod] = useState<string>("bonifico");
  const [newPaymentNote, setNewPaymentNote] = useState<string>("");

  // States for detailed practice view (info tab)
  const [detailOfficeNotes, setDetailOfficeNotes] = useState("");
  const [detailTechnicalDeadline, setDetailTechnicalDeadline] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const detailAttachmentInputRef = useRef<HTMLInputElement>(null);

  // States for Integrazioni
  const [isIntegrationModalOpen, setIsIntegrationModalOpen] = useState(false);
  const [newIntegrationMessage, setNewIntegrationMessage] = useState("");
  const [newIntegrationFiles, setNewIntegrationFiles] = useState<Array<{ name: string, size: string, file: File }>>([]);
  const [isUploadingIntegration, setIsUploadingIntegration] = useState(false);

  // Refs per l'upload file
  const integrationFileInputRef = useRef<HTMLInputElement>(null);

  const kanbanColumns = useMemo(() => {
    return (companySettings.kanbanColumns || DEFAULT_COLUMNS).sort((a, b) => a.order - b.order);
  }, [companySettings.kanbanColumns]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio', [currentUserProfile]);

  const myIdentityAliases = useMemo(() => {
    if (!authUser || !users.length) return [];
    const email = authUser.email?.toLowerCase();
    return users
      .filter(u => u.email.toLowerCase() === email || u.id === authUser.uid)
      .map(u => u.id);
  }, [authUser, users]);

  const globalTasks = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    const profileId = currentUserProfile.id;
    
    return jobs
      .filter(job => (job.status === 'active' || job.status === 'scheduled') && job.status !== 'archived')
      .filter(job => {
        const isAssignedToMe = (job.globalAssignedToIds || []).includes(profileId);
        const hasAnyAssignment = (job.globalAssignedToIds || []).length > 0;

        if (isAdminOrOffice && showAllOfficeTasks) return hasAnyAssignment;
        return isAssignedToMe;
      })
      .map(job => {
        const client = clients.find(c => c.id === job.clientId);
        const creator = users.find(u => u.id === job.createdBy);
        
        const totalChecks = (job.globalChecklist?.length || 0) + 
                           (job.items?.flatMap(i => i.operationalChecklist || []).length || 0);
        const completedChecks = (job.globalChecklist?.filter(c => c.completed).length || 0) + 
                               (job.items?.flatMap(i => i.operationalChecklist || []).filter(c => c.completed).length || 0);
        const progress = totalChecks > 0 ? Math.round((completedChecks / totalChecks) * 100) : 0;
        const isSuspended = job.items?.some(i => i.status === 'suspended');

        return {
          id: job.id,
          name: client?.name || job.id,
          clientName: client?.name || "N/D",
          deadline: job.technicalDeadline || job.startDate,
          status: job.globalStatus || 'pending',
          kanbanColumnId: job.kanbanColumnId,
          isSuspended,
          isUrgent: job.isUrgent || false,
          globalChecklist: job.globalChecklist || [],
          items: job.items || [],
          createdBy: job.createdBy,
          creatorName: creator?.name || 'Sistema',
          clientId: job.clientId,
          officeNotes: job.officeNotes || "",
          progress,
          totalChecks,
          completedChecks,
          globalAssignedToIds: job.globalAssignedToIds || [],
          integrations: job.integrations || [],
          resolutions: job.resolutions || [],
          attachments: job.attachments || []
        };
      })
      .sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, currentUserProfile, clients, isMounted, users, isAdminOrOffice, showAllOfficeTasks]);

  const deadlineStats = useMemo(() => {
    const now = startOfDay(new Date());
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
    
    let thisWeekCount = 0;
    let overdueCount = 0;

    globalTasks.forEach(task => {
      if (task.status === 'completed') return;
      if (!task.deadline) return;

      const dDate = parseISO(task.deadline);
      if (isValidDate(dDate)) {
        if (isPast(endOfDay(dDate)) && task.status !== 'completed') {
          overdueCount++;
        } else if (isWithinInterval(dDate, { start: now, end: weekEnd })) {
          thisWeekCount++;
        }
      }
    });

    return { thisWeekCount, overdueCount };
  }, [globalTasks]);

  const filteredTasks = useMemo(() => {
    const now = startOfDay(new Date());
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

    return globalTasks.filter(t => {
      const matchesSearch = t.clientName.toLowerCase().includes(searchQuery.toLowerCase()) || t.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesConsultant = consultantFilter === "all" || t.createdBy === consultantFilter;
      
      let matchesDeadline = true;
      if (deadlineFilter === 'this_week') {
        const dDate = parseISO(t.deadline);
        matchesDeadline = t.status !== 'completed' && isValidDate(dDate) && isWithinInterval(dDate, { start: now, end: weekEnd });
      } else if (deadlineFilter === 'overdue') {
        const dDate = parseISO(t.deadline);
        matchesDeadline = t.status !== 'completed' && isValidDate(dDate) && isPast(endOfDay(dDate));
      }

      const matchesUrgent = !isUrgentFilter || t.isUrgent;
      const matchesSuspended = !isSuspendedFilter || t.isSuspended;

      return matchesSearch && matchesConsultant && matchesDeadline && matchesUrgent && matchesSuspended;
    });
  }, [globalTasks, searchQuery, consultantFilter, deadlineFilter, isUrgentFilter, isSuspendedFilter]);

  const selectedViewContract = useMemo(() => jobs.find(j => j.id === viewingContractId), [jobs, viewingContractId]);
  const selectedViewClient = useMemo(() => clients.find(c => c.id === selectedViewContract?.clientId), [clients, selectedViewContract]);

  const paymentStats = useMemo(() => {
    if (!selectedViewContract) return { total: 0, paid: 0, residual: 0 };
    const total = calculateTotalLordoForContract(selectedViewContract);
    const initial = selectedViewContract.initialPayment || 0;
    const directPayments = (selectedViewContract.payments || []).reduce((acc, p) => acc + p.amount, 0);
    const installmentsPaid = (selectedViewContract.installments || []).filter(i => i.paid).reduce((iAcc, i) => iAcc + i.amount, 0);
    const paid = initial + directPayments + installmentsPaid;
    const residual = Math.max(0, total - paid);
    return { total, paid, residual };
  }, [selectedViewContract]);

  useEffect(() => {
    if (selectedViewContract) {
      setDetailOfficeNotes(selectedViewContract.officeNotes || "");
      setDetailTechnicalDeadline(selectedViewContract.technicalDeadline || "");
    }
  }, [selectedViewContract]);

  const toggleColumnCollapse = (columnId: string) => {
    setCollapsedColumns(prev => 
      prev.includes(columnId) 
        ? prev.filter(id => id !== columnId) 
        : [...prev, columnId]
    );
  };

  const handleToggleChecklistItem = (contractId: string, itemIdx: number | 'global', checklistId: string) => {
    const job = jobs.find(j => j.id === contractId);
    if (!job || !currentUserProfile) return;

    let updatedItems = job.items ? JSON.parse(JSON.stringify(job.items)) : [];
    let updatedGlobalChecklist = job.globalChecklist ? JSON.parse(JSON.stringify(job.globalChecklist)) : [];

    if (itemIdx === 'global') {
      updatedGlobalChecklist = updatedGlobalChecklist.map((chk: any) => {
        if (chk.id === checklistId) {
          const isDone = !chk.completed;
          return { 
            ...chk, 
            completed: isDone,
            completedAt: isDone ? format(new Date(), 'dd-MM-yyyy HH:mm') : null,
            completedBy: isDone ? currentUserProfile.name : null
          };
        }
        return chk;
      });
    } else {
      const item = updatedItems[itemIdx];
      const subList = item.operationalChecklist ? [...item.operationalChecklist] : [];
      const cIdx = subList.findIndex((c: any) => c.id === checklistId);
      if (cIdx !== -1) {
        const isDone = !subList[cIdx].completed;
        subList[cIdx] = { 
          ...subList[cIdx], 
          completed: isDone,
          completedAt: isDone ? format(new Date(), 'dd-MM-yyyy HH:mm') : null,
          completedBy: isDone ? currentUserProfile.name : null
        };
        item.operationalChecklist = subList;

        if (item.status !== 'suspended') {
          const completedCount = subList.filter((c: any) => c.completed).length;
          const totalCount = subList.length;
          if (completedCount === totalCount && totalCount > 0) item.status = 'completed';
          else if (completedCount > 0) item.status = 'in_progress';
          else item.status = 'pending';
        }
      }
    }

    const allChecklistItems = [...updatedGlobalChecklist, ...updatedItems.flatMap((i: any) => i.operationalChecklist || [])];
    let newGlobalStatus: 'pending' | 'in_progress' | 'completed' = job.globalStatus || 'pending';
    
    if (allChecklistItems.length > 0) {
      const completedCount = allChecklistItems.filter((c: any) => c.completed).length;
      if (completedCount === allChecklistItems.length) newGlobalStatus = 'completed';
      else if (completedCount > 0) newGlobalStatus = 'in_progress';
      else newGlobalStatus = 'pending';
    }

    updateJob(contractId, { items: updatedItems, globalChecklist: updatedGlobalChecklist, globalStatus: newGlobalStatus });
  };

  const toggleAssignment = (contractId: string, userId: string) => {
    const job = jobs.find(j => j.id === contractId);
    if (!job) return;
    const current = job.globalAssignedToIds || [];
    const next = current.includes(userId) 
      ? current.filter(id => id !== userId) 
      : [...current, userId];
    updateJob(job.id, { globalAssignedToIds: next });
  };

  const handleAddCustomCheck = (contractId: string, itemIdx: number | 'global') => {
    const key = `${contractId}-${itemIdx}`;
    const label = newCheckLabels[key];
    if (!label?.trim()) return;

    const job = jobs.find(j => j.id === contractId);
    if (!job) return;

    const newCheck: OperationalChecklistItem = { id: `CHK-OFF-${Date.now()}`, label: label.trim(), completed: false };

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

  const handleImportChecklistTemplate = (template: ChecklistTemplate) => {
    if (!targetTemplateContractId || targetTemplateItemIdx === null) return;
    const job = jobs.find(j => j.id === targetTemplateContractId);
    if (!job) return;

    const newItems = template.items.map(label => ({ id: `CHK-TPL-${Math.random()}-${Date.now()}`, label, completed: false } as OperationalChecklistItem));

    if (targetTemplateItemIdx === 'global') {
      const nextGlobal = [...(job.globalChecklist || []), ...newItems];
      updateJob(targetTemplateContractId, { globalChecklist: nextGlobal });
    } else {
      const nextItems = JSON.parse(JSON.stringify(job.items));
      nextItems[targetTemplateItemIdx].operationalChecklist = [...(nextItems[targetTemplateItemIdx].operationalChecklist || []), ...newItems];
      updateJob(targetTemplateContractId, { items: nextItems });
    }

    setIsTemplateModalOpen(false);
    setTargetTemplateItemIdx(null);
    setTargetTemplateContractId(null);
    toast({ title: "Checklist Importata" });
  };

  const handleRemoveCheckItem = (contractId: string, itemIdx: number | 'global', checkId: string) => {
    const job = jobs.find(j => j.id === contractId);
    if (!job) return;

    if (itemIdx === 'global') {
      const nextGlobal = (job.globalChecklist || []).filter((c: any) => c.id !== checkId);
      updateJob(contractId, { globalChecklist: nextGlobal });
    } else {
      const nextItems = JSON.parse(JSON.stringify(job.items));
      nextItems[itemIdx].operationalChecklist = (nextItems[itemIdx].operationalChecklist || []).filter((c: any) => c.id !== checkId);
      updateJob(contractId, { items: nextItems });
    }
  };

  const handleConfirmSuspension = () => {
    if (targetContractId === null || targetItemIdx === null || !suspensionData.trim() || !currentUserProfile) return;
    const job = jobs.find(j => j.id === targetContractId);
    if (!job || !job.items) return;
    
    const nextItems = JSON.parse(JSON.stringify(job.items));
    nextItems[targetItemIdx] = { 
      ...nextItems[targetItemIdx], 
      status: 'suspended', 
      suspensionInfo: { 
        reason: suspensionData.trim(), 
        date: format(new Date(), 'dd-MM-yyyy HH:mm'), 
        authorId: currentUserProfile.id 
      } 
    };
    
    updateJob(targetContractId, { items: nextItems });
    
    const client = clients.find(c => c.id === job.clientId);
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
    setTargetContractId(null); 
    setTargetItemIdx(null); 
    setSuspensionReason("");
    toast({ title: "Sospensione Segnalata" });
  };

  const handleSaveDetailNotes = () => {
    if (!selectedViewContract) return;
    setIsSavingNotes(true);
    updateJob(selectedViewContract.id, { 
      officeNotes: detailOfficeNotes,
      technicalDeadline: detailTechnicalDeadline
    });
    setTimeout(() => {
      setIsSavingNotes(false);
      toast({ title: "Dati pratica aggiornati", description: "Le comunicazioni e le scadenze sono state salvate." });
    }, 500);
  };

  const handleUploadDetailAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedViewContract) return;
    
    setIsUploadingAttachment(true);
    try {
      const path = `attachments/${selectedViewContract.id}/${Date.now()}_${file.name}`;
      const url = await uploadFileToStorage(storage, file, path);
      
      const newAttachments = [...(selectedViewContract.attachments || []), { 
        name: file.name, 
        size: (file.size / 1024).toFixed(1) + " KB", 
        url 
      }];
      
      updateJob(selectedViewContract.id, { attachments: newAttachments });
      toast({ title: "Allegato caricato", description: "Il file è stato aggiunto alla pratica." });
    } catch (err) {
      toast({ title: "Errore caricamento", variant: "destructive" });
    } finally {
      setIsUploadingAttachment(false);
      if (detailAttachmentInputRef.current) detailAttachmentInputRef.current.value = "";
    }
  };

  const handleRemoveDetailAttachment = async (index: number) => {
    if (!selectedViewContract || !selectedViewContract.attachments) return;
    
    const attachment = selectedViewContract.attachments[index];
    const nextAttachments = selectedViewContract.attachments.filter((_, i) => i !== index);
    
    try {
      if (attachment.url && attachment.url.includes('firebasestorage')) {
        await deleteFileFromStorage(storage, attachment.url);
      }
      updateJob(selectedViewContract.id, { attachments: nextAttachments });
      toast({ title: "Allegato rimosso" });
    } catch (err) {
      toast({ title: "Errore rimozione", variant: "destructive" });
    }
  };

  const handleIntegrationFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newList = [...newIntegrationFiles];
    for (let i = 0; i < files.length; i++) {
      newList.push({
        name: files[i].name,
        size: (files[i].size / 1024).toFixed(1) + " KB",
        file: files[i]
      });
    }
    setNewIntegrationFiles(newList);
  };

  const handleSaveIntegration = async () => {
    if (!selectedViewContract || !newIntegrationMessage.trim() || !currentUserProfile) return;
    
    setIsUploadingIntegration(true);
    try {
      const uploadedAttachments = [];
      for (const item of newIntegrationFiles) {
        const path = `contracts/${selectedViewContract.id}/integrations/${Date.now()}_${item.name}`;
        const url = await uploadFileToStorage(storage, item.file, path);
        uploadedAttachments.push({ name: item.name, size: item.size, url });
      }

      const newEntry: IntegrationEntry = {
        id: `INT-${Date.now()}`,
        message: newIntegrationMessage.trim(),
        authorId: currentUserProfile.id,
        authorName: currentUserProfile.name,
        createdAt: format(new Date(), 'dd-MM-yyyy HH:mm'),
        attachments: uploadedAttachments
      };

      const nextIntegrations = [...(selectedViewContract.integrations || []), newEntry];
      updateJob(selectedViewContract.id, { integrations: nextIntegrations });
      
      toast({ title: "Integrazione Aggiunta" });
      setIsIntegrationModalOpen(false);
      setNewIntegrationMessage("");
      setNewIntegrationFiles([]);
    } catch (err) {
      toast({ title: "Errore caricamento", variant: "destructive" });
    } finally {
      setIsUploadingIntegration(false);
    }
  };

  const handleToggleInstallmentPaid = (instIdx: number) => {
    if (!selectedViewContract) return;
    const nextInst = [...(selectedViewContract.installments || [])];
    const isDone = !nextInst[instIdx].paid;
    nextInst[instIdx] = { ...nextInst[instIdx], paid: isDone, paidDate: isDone ? format(new Date(), 'dd-MM-yyyy') : undefined };
    
    const totalPaid = (selectedViewContract.initialPayment || 0) + 
                      (selectedViewContract.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                      nextInst.filter(i => i.paid).reduce((iAcc, i) => iAcc + i.amount, 0);
    
    const newStatus = totalPaid >= calculateTotalLordoForContract(selectedViewContract) - 0.01 ? 'saldato' : 'parziale';
    
    updateJob(selectedViewContract.id, { installments: nextInst, paymentStatus: newStatus as PaymentStatus });
    toast({ title: isDone ? "Rata Saldata" : "Rata Ripristinata" });
  };

  const handleAddPaymentEntry = () => {
    if (!selectedViewContract || !newPaymentAmount) return;
    const amount = parseFloat(newPaymentAmount);
    if (isNaN(amount) || amount <= 0) return;

    const newEntry: PaymentEntry = {
      id: `PAY-${Date.now()}`,
      date: newPaymentDate,
      amount: amount,
      method: newPaymentMethod,
      note: newPaymentNote
    };

    const nextPayments = [...(selectedViewContract.payments || []), newEntry];
    const totalPaid = (selectedViewContract.initialPayment || 0) + 
                      nextPayments.reduce((acc, p) => acc + p.amount, 0) + 
                      (selectedViewContract.installments || []).filter(i => i.paid).reduce((iAcc, i) => iAcc + i.amount, 0);
    
    const currentGrandTotal = calculateTotalLordoForContract(selectedViewContract);
    const newStatus = totalPaid >= currentGrandTotal - 0.01 ? 'saldato' : 'parziale';

    updateJob(selectedViewContract.id, { 
      payments: nextPayments,
      paymentStatus: newStatus as PaymentStatus
    });

    setNewPaymentAmount("");
    setNewPaymentNote("");
    toast({ title: "Pagamento Registrato" });
  };

  const handleRemovePaymentEntry = (payId: string) => {
    if (!selectedViewContract) return;
    const nextPayments = (selectedViewContract.payments || []).filter(p => p.id !== payId);
    
    const totalPaid = (selectedViewContract.initialPayment || 0) + 
                      nextPayments.reduce((acc, p) => acc + p.amount, 0) + 
                      (selectedViewContract.installments || []).filter(i => i.paid).reduce((iAcc, i) => iAcc + i.amount, 0);
    
    const currentGrandTotal = calculateTotalLordoForContract(selectedViewContract);
    const newStatus = totalPaid >= currentGrandTotal - 0.01 ? 'saldato' : totalPaid > 0 ? 'parziale' : 'da_incassare';

    updateJob(selectedViewContract.id, { 
      payments: nextPayments,
      paymentStatus: newStatus as PaymentStatus
    });
    toast({ title: "Movimento rimosso" });
  };

  const handleAddInstallment = () => {
    if (!selectedViewContract) return;
    const nextInst = [...(selectedViewContract.installments || []), { date: format(new Date(), 'dd-MM-yyyy'), amount: 0, paid: false }];
    updateJob(selectedViewContract.id, { installments: nextInst });
    toast({ title: "Nuova rata aggiunta" });
  };

  const handleUpdateInstallment = (idx: number, updates: Partial<Installment>) => {
    if (!selectedViewContract) return;
    const nextInst = [...(selectedViewContract.installments || [])];
    nextInst[idx] = { ...nextInst[idx], ...updates };
    updateJob(selectedViewContract.id, { installments: nextInst });
  };

  const handleRemoveInstallment = (idx: number) => {
    if (!selectedViewContract) return;
    const nextInst = [...(selectedViewContract.installments || [])];
    nextInst.splice(idx, 1);
    updateJob(selectedViewContract.id, { installments: nextInst });
    toast({ title: "Rata rimosso dal piano" });
  };

  const handleColumnAction = (action: 'add' | 'edit' | 'delete' | 'moveUp' | 'moveDown', col?: KanbanColumn) => {
    if (!isAdminOrOffice) return;

    let nextCols = [...kanbanColumns].sort((a, b) => a.order - b.order);
    if (action === 'add') {
      nextCols.push({ id: `col-${Date.now()}`, title: 'Nuova Colonna', status: 'pending', order: nextCols.length });
    } else if (action === 'edit' && col) {
      nextCols = nextCols.map(c => c.id === col.id ? col : c);
    } else if (action === 'delete' && col) {
      nextCols = nextCols.filter(c => c.id !== col.id);
      nextCols = nextCols.map((c, i) => ({ ...c, order: i }));
    } else if (action === 'moveUp' && col) {
      const idx = nextCols.findIndex(c => c.id === col.id);
      if (idx > 0) {
        [nextCols[idx], nextCols[idx - 1]] = [nextCols[idx - 1], nextCols[idx]];
        nextCols = nextCols.map((c, i) => ({ ...c, order: i }));
      }
    } else if (action === 'moveDown' && col) {
      const idx = nextCols.findIndex(c => c.id === col.id);
      if (idx < nextCols.length - 1) {
        [nextCols[idx], nextCols[idx + 1]] = [nextCols[idx + 1], nextCols[idx]];
        nextCols = nextCols.map((c, i) => ({ ...c, order: i }));
      }
    }

    setCompanySettings({ ...companySettings, kanbanColumns: nextCols });
    toast({ title: "Workflow Aggiornato" });
  };

  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const handleOnDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData("taskId", taskId);
  };

  const handleMoveTask = (taskId: string, column: KanbanColumn) => {
    if (!isAdminOrOffice) {
      toast({ title: "Accesso Negato", description: "Solo il personale d'ufficio può spostare le lavorazioni.", variant: "destructive" });
      return;
    }

    const job = jobs.find(j => j.id === taskId);
    if (!job) return;

    if (column.status === 'suspended') {
      const firstPendingIdx = job.items?.findIndex(it => it.status !== 'completed' && it.status !== 'suspended');
      if (firstPendingIdx !== undefined && firstPendingIdx !== -1) {
        setTargetContractId(taskId);
        setTargetItemIdx(firstPendingIdx);
        setIsSuspensionModalOpen(true);
      } else {
        toast({ title: "Azione non permessa", description: "Nessuna riga disponibile per la sospensione.", variant: "destructive" });
      }
    } else {
      updateJob(taskId, { globalStatus: column.status, kanbanColumnId: column.id });
      toast({ title: "Workflow Aggiornato", description: `Pratica spostata in "${column.title}"` });
    }
  };

  const handleOnDrop = (e: React.DragEvent, column: KanbanColumn) => {
    const taskId = e.dataTransfer.getData("taskId");
    handleMoveTask(taskId, column);
    setDraggedTaskId(null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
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
          <title>Stampa Contratto - ${selectedViewContract?.id}</title>
          ${styles}
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&family=PT+Sans:wght@400;700&display=swap');
            body { background: white !important; padding: 0 !important; margin: 0 !important; font-family: 'PT Sans', serif; }
            #contract-graphical-view { 
              box-shadow: none !important; 
              border: none !important; 
              margin: 0 auto !important; 
              width: 210mm !important; 
              padding: 10mm !important; 
              box-sizing: border-box !important; 
              min-height: 297mm !important;
            }
            @page { size: A4; margin: 10mm; }
            @media print {
              .no-print { display: none !important; }
              body { -webkit-print-color-adjust: exact; background: white !important; }
              tr { page-break-inside: avoid !important; }
              thead { display: table-header-group; }
              tfoot { display: table-footer-group; }
              .page-break-before { page-break-before: always; }
              .card-no-break { page-break-inside: avoid !important; }
              #contract-graphical-view { 
                box-shadow: none !important; 
                border: none !important; 
                margin: 0 !important; 
                width: 100% !important;
                padding: 0 !important;
              }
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

  return (
    <DashboardLayout fullWidth>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-black tracking-tighter text-sidebar-foreground">Workflow Lavorazioni</h1>
            <p className="text-muted-foreground font-medium text-sm flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-primary" />
              Gestione visiva delle commesse assegnate all'ufficio.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center space-x-2 bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-100">
              <Label htmlFor="toggle-all" className="text-[10px] font-black uppercase text-sidebar-foreground cursor-pointer">Visualizza Carico Totale Ufficio</Label>
              <Switch id="toggle-all" disabled={!isAdminOrOffice} checked={showAllOfficeTasks} onCheckedChange={setShowAllOfficeTasks} />
            </div>
            {isAdminOrOffice && (
              <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl" onClick={() => setIsColumnModalOpen(true)} title="Gestisci Colonne">
                <MoveHorizontal className="h-5 w-5" />
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-in slide-in-from-top-4 duration-500">
          <Card 
            className={cn(
              "p-6 cursor-pointer border-none shadow-sm transition-all hover:shadow-md rounded-[2rem]",
              deadlineFilter === 'this_week' ? "ring-2 ring-orange-500 bg-orange-50/50" : "bg-white"
            )}
            onClick={() => setDeadlineFilter(deadlineFilter === 'this_week' ? 'all' : 'this_week')}
          >
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase text-orange-600 tracking-widest">In scadenza questa settimana</p>
                <p className="text-3xl font-black text-slate-800">{deadlineStats.thisWeekCount}</p>
              </div>
              <div className="p-4 bg-orange-100 text-orange-600 rounded-2xl shadow-inner">
                <Clock className="h-8 w-8" />
              </div>
            </div>
          </Card>

          <Card 
            className={cn(
              "p-6 cursor-pointer border-none shadow-sm transition-all hover:shadow-md rounded-[2rem]",
              deadlineFilter === 'overdue' ? "ring-2 ring-red-600 bg-red-50/50" : "bg-white"
            )}
            onClick={() => setDeadlineFilter(deadlineFilter === 'overdue' ? 'all' : 'overdue')}
          >
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase text-red-600 tracking-widest">Lavorazioni Scadute</p>
                <p className="text-3xl font-black text-slate-800">{deadlineStats.overdueCount}</p>
              </div>
              <div className="p-4 bg-red-100 text-red-600 rounded-2xl shadow-inner">
                <AlertTriangle className="h-8 w-8" />
              </div>
            </div>
          </Card>

          <Card 
            className={cn(
              "p-6 cursor-pointer border-none shadow-sm transition-all hover:shadow-md rounded-[2rem]",
              isUrgentFilter ? "ring-2 ring-red-600 bg-red-50" : "bg-white"
            )}
            onClick={() => setIsUrgentFilter(!isUrgentFilter)}
          >
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase text-red-600 tracking-widest">Lavorazioni Urgenti</p>
                <p className="text-3xl font-black text-slate-800">{globalTasks.filter(t => t.isUrgent).length}</p>
              </div>
              <div className="p-4 bg-red-600 text-white rounded-2xl shadow-lg">
                <Flame className="h-4 w-4" />
              </div>
            </div>
          </Card>

          <Card 
            className={cn(
              "p-6 cursor-pointer border-none shadow-sm transition-all hover:shadow-md rounded-[2rem]",
              isSuspendedFilter ? "ring-2 ring-orange-500 bg-orange-50" : "bg-white"
            )}
            onClick={() => setIsSuspendedFilter(!isSuspendedFilter)}
          >
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase text-orange-600 tracking-widest">Lavorazioni Sospese</p>
                <p className="text-3xl font-black text-slate-800">{globalTasks.filter(t => t.isSuspended).length}</p>
              </div>
              <div className="p-4 bg-orange-100 text-orange-600 rounded-2xl shadow-inner">
                <PauseCircle className="h-8 w-8" />
              </div>
            </div>
          </Card>
        </div>

        <Card className="shadow-sm border-none bg-white overflow-hidden rounded-[2.5rem]">
          <CardHeader className="pb-4 border-b bg-slate-50/30">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-xl">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Cerca azienda o protocollo..." className="pl-9 h-11 border-none bg-white shadow-inner rounded-xl text-sm font-bold" value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} />
              </div>
              <div className="w-[220px]">
                <Select value={consultantFilter} onValueChange={setConsultantFilter}>
                  <SelectTrigger className="h-11 rounded-xl bg-white border-none shadow-inner text-sm font-bold"><SelectValue placeholder="Filtra Consulente" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti i consulenti</SelectItem>
                    {users.filter(u => u.role !== 'ufficio').map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-12 pb-20">
              {kanbanColumns.map(column => {
                const isCollapsed = collapsedColumns.includes(column.id);
                const tasks = filteredTasks.filter(t => {
                  if (t.kanbanColumnId) return t.kanbanColumnId === column.id;
                  const firstMatchingColumn = kanbanColumns.find(c => {
                    if (t.isSuspended) return c.status === 'suspended';
                    return c.status === t.status;
                  });
                  return firstMatchingColumn?.id === column.id;
                });

                return (
                  <div 
                    key={column.id} 
                    className={cn(
                      "space-y-6 animate-in fade-in slide-in-from-bottom-4",
                      isCollapsed && "space-y-2 opacity-80"
                    )}
                    onDrop={(e) => handleOnDrop(e, column)}
                    onDragOver={handleDragOver}
                  >
                    <div className="flex items-center gap-3 px-4">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 rounded-lg text-slate-400 hover:text-primary transition-transform"
                        onClick={() => toggleColumnCollapse(column.id)}
                      >
                        {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </Button>
                      <div className={cn(
                        "h-3 w-3 rounded-full shadow-sm",
                        column.status === 'pending' ? "bg-slate-400" :
                        column.status === 'in_progress' ? "bg-blue-600" :
                        column.status === 'completed' ? "bg-green-600" :
                        column.status === 'suspended' ? "bg-orange-600" : "bg-slate-400"
                      )} />
                      <h3 
                        className="font-black uppercase text-sm tracking-widest text-slate-800 cursor-pointer"
                        onClick={() => toggleColumnCollapse(column.id)}
                      >
                        {column.title}
                      </h3>
                      <Badge variant="secondary" className="text-[10px] font-black bg-white border-slate-200 text-slate-500 shadow-sm">{tasks.length}</Badge>
                      <div className="h-px flex-1 bg-slate-100 ml-4" />
                    </div>

                    {!isCollapsed && (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {tasks.map((task) => (
                          <Card 
                            key={task.id} 
                            draggable
                            onDragStart={(e) => handleOnDragStart(e, task.id)}
                            className={cn(
                              "group cursor-grab active:cursor-grabbing border-none shadow-sm hover:shadow-xl transition-all rounded-[1.5rem] bg-white relative",
                              task.isSuspended && "ring-1 ring-orange-200 bg-orange-50/30",
                              task.isUrgent && "ring-2 ring-red-500 shadow-lg shadow-red-100"
                            )}
                            onClick={() => setViewingContractId(task.id)}
                          >
                            <CardContent className="p-5 space-y-4">
                              {task.isUrgent && (
                                <Badge className="absolute -top-3 left-4 bg-red-600 text-white font-black uppercase text-[8px] animate-pulse shadow-md border-none px-2 h-5">
                                  <Flame className="h-2 w-2 mr-1" /> URGENTE
                                </Badge>
                              )}
                              <div className="flex items-start justify-between">
                                <div className="flex flex-col min-w-0 pr-2">
                                  <span className="font-black text-[10px] text-primary uppercase tracking-tighter truncate">{task.id}</span>
                                  <span className="font-black text-xs text-slate-800 uppercase leading-tight line-clamp-2 mt-1">{task.clientName}</span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  {isAdminOrOffice && (
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button 
                                          variant="ghost" 
                                          size="icon" 
                                          className="h-8 w-8 rounded-lg text-slate-300 hover:text-primary hover:bg-slate-50"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <ArrowRightLeft className="h-4 w-4" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end" className="w-56 rounded-xl border-none shadow-xl">
                                        <div className="p-2 border-b bg-slate-50/50">
                                          <p className="text-[9px] font-black uppercase text-slate-400 px-2">Azioni Pratica:</p>
                                        </div>
                                        <DropdownMenuItem 
                                          className={cn(
                                            "text-xs font-bold uppercase py-3 cursor-pointer",
                                            task.isUrgent ? "text-slate-600" : "text-red-600"
                                          )}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            updateJob(task.id, { isUrgent: !task.isUrgent });
                                            toast({ title: task.isUrgent ? "Urgenza Rimossa" : "Pratica Segnata come Urgente" });
                                          }}
                                        >
                                          <AlertCircle className="h-3 w-3 mr-2" />
                                          {task.isUrgent ? 'Rimuovi Urgenza' : 'Segna come Urgente'}
                                        </DropdownMenuItem>
                                        <Separator />
                                        <div className="p-2 border-b bg-slate-50/50">
                                          <p className="text-[9px] font-black uppercase text-slate-400 px-2">Sposta in fase:</p>
                                        </div>
                                        {kanbanColumns.map(col => (
                                          <DropdownMenuItem 
                                            key={col.id} 
                                            className={cn(
                                              "text-xs font-bold uppercase py-3 cursor-pointer",
                                              task.kanbanColumnId === col.id && "bg-primary/5 text-primary"
                                            )}
                                            disabled={task.kanbanColumnId === col.id}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleMoveTask(task.id, col);
                                            }}
                                          >
                                            {col.title}
                                          </DropdownMenuItem>
                                        ))}
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  )}
                                  <GripVertical className="h-4 w-4 text-slate-200 group-hover:text-slate-400 transition-colors" />
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                <div className="flex justify-between items-center text-[9px] font-black uppercase text-slate-400">
                                  <span>Checklist</span>
                                  <span className="text-primary">{task.progress}%</span>
                                </div>
                                <Progress value={task.progress} className="h-1 shadow-inner bg-slate-100" />
                              </div>

                              <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                                <div className={cn(
                                  "flex items-center gap-1.5 text-[9px] font-black uppercase px-2 py-1 rounded-lg",
                                  (task.status !== 'completed' && task.deadline && isPast(endOfDay(parseISO(task.deadline)))) 
                                    ? "bg-red-50 text-red-600" 
                                    : "bg-slate-50 text-slate-500"
                                )}>
                                  <Calendar className="h-3 w-3" />
                                  {task.deadline ? format(parseISO(task.deadline), 'dd-MM-yy') : '—'}
                                </div>
                                <div className="flex -space-x-2">
                                  {task.officeNotes && (
                                    <div className="h-6 w-6 rounded-full bg-amber-100 border-2 border-white flex items-center justify-center text-amber-600 shadow-sm" title="Note Presenti">
                                      <MessageSquare className="h-3 w-3" />
                                    </div>
                                  )}
                                  <div className="h-6 w-6 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center text-slate-400 shadow-sm" title={task.creatorName}>
                                    <User className="h-3 w-3" />
                                  </div>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                        {tasks.length === 0 && (
                          <div className="col-span-full py-12 text-center bg-slate-50/50 rounded-[2rem] border-2 border-dashed">
                            <p className="text-[10px] font-black uppercase text-slate-300 tracking-tighter">Nessuna pratica in questa fase</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Modal Dettaglio Pratica Unificata */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">{selectedViewContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1 tracking-widest">Dettaglio Pratica Contrattuale</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintContract}>
                    <Printer className="h-4 w-4" /> Stampa Contratto
                  </Button>
                  <Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px] flex items-center shadow-sm", selectedViewContract?.status === 'active' ? "bg-green-600" : "bg-slate-400")}>{selectedViewContract?.status}</Badge>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              {selectedViewContract ? (
                <Tabs defaultValue="management" className="flex-1 flex flex-col min-h-0">
                  <div className="px-8 border-b bg-white shrink-0">
                    <TabsList className="bg-transparent border-none p-0 h-14">
                      <TabsTrigger value="management" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Lavorazione Ufficio</TabsTrigger>
                      <TabsTrigger value="info" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Dettagli Tecnici</TabsTrigger>
                      <TabsTrigger value="finance" className="data-[state=active]:border-b-2 border-green-600 rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest text-green-700">Gestione Finanziaria</TabsTrigger>
                      <TabsTrigger value="preview" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Anteprima Documento</TabsTrigger>
                    </TabsList>
                  </div>
                  
                  <TabsContent value="management" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                    <ScrollArea className="flex-1 p-4 md:p-10">
                      <div className="max-w-5xl mx-auto space-y-12 pb-12">
                        <Card className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden">
                          <CardHeader className="bg-slate-50/80 border-b py-4">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-blue-600 text-white rounded-xl shadow-sm"><Users className="h-5 w-5" /></div>
                              <div>
                                <CardTitle className="text-sm font-black uppercase tracking-tight">Assegnazione Team Operativo</CardTitle>
                                <CardDescription className="text-[10px] font-bold uppercase">Membri incaricati della pratica</CardDescription>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent className="p-6">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                              {users.filter(u => u.role === 'ufficio' || u.role === 'superadmin').map(u => (
                                <div 
                                  key={u.id} 
                                  className={cn(
                                    "flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer hover:bg-slate-50",
                                    (selectedViewContract?.globalAssignedToIds || []).includes(u.id) ? "border-blue-600 bg-blue-50 ring-1 ring-blue-100" : "border-slate-100"
                                  )}
                                  onClick={() => toggleAssignment(selectedViewContract!.id, u.id)}
                                >
                                  <Checkbox checked={(selectedViewContract?.globalAssignedToIds || []).includes(u.id)} onCheckedChange={() => toggleAssignment(selectedViewContract!.id, u.id)} />
                                  <div className="flex flex-col min-w-0">
                                    <span className="text-xs font-black text-slate-700 uppercase truncate">{u.name}</span>
                                    <span className="text-[8px] font-bold text-muted-foreground uppercase">{u.role}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        </Card>

                        <div className="space-y-6">
                          <div className="flex items-center justify-between border-b pb-3">
                            <h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><ShieldCheck className="h-4 w-4" /> Checklist Amministrativa Globale</h4>
                            <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-primary" onClick={() => { setTargetTemplateContractId(selectedViewContract!.id); setTargetTemplateItemIdx('global'); setIsTemplateModalOpen(true); }}><FolderPlus className="h-3 w-3 mr-1" /> Importa Template</Button>
                        </div>
                        <div className="space-y-3">
                          <div className="flex gap-2 max-w-2xl">
                            <Input placeholder="Nuovo compito..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedViewContract?.id}-global`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedViewContract?.id}-global`]: e.target.value })} />
                            <Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(selectedViewContract!.id, 'global')}><Plus className="h-4 w-4" /></Button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {selectedViewContract?.globalChecklist?.map((item, cIdx) => (
                              <div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all shadow-sm group", item.completed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100")}>
                                <Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(selectedViewContract!.id, 'global', item.id)} />
                                <div className="flex-1">
                                  <p className={cn("text-xs font-bold uppercase", item.completed && "line-through text-slate-400")}>{item.label}</p>
                                  {item.completed && item.completedAt && (
                                    <p className="text-[8px] font-black text-green-600 uppercase mt-0.5">{item.completedBy} • {item.completedAt}</p>
                                  )}
                                </div>
                                <div className="flex gap-1 opacity-0 group-hover/chk:opacity-100 transition-opacity">
                                  <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleRemoveCheckItem(selectedViewContract!.id, 'global', item.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-8">
                        <h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest px-2">Checklist Tecniche per Prestazione</h4>
                        {selectedViewContract?.items?.map((item, idx) => (
                          <Card key={idx} className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden group/item border-l-4 border-l-primary/20">
                            <div className="p-5 bg-slate-50/80 border-b flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className="p-2 bg-white rounded-xl border text-primary shadow-sm"><Briefcase className="h-5 w-5" /></div>
                                <div>
                                  <span className="text-sm font-black uppercase text-slate-800 leading-none">{item.name}</span>
                                  <div className="flex gap-2 mt-1">
                                    <Button variant="ghost" size="sm" className="h-6 text-[8px] font-black uppercase text-primary p-0" onClick={() => { setTargetTemplateContractId(selectedViewContract!.id); setTargetTemplateItemIdx(idx); setIsTemplateModalOpen(true); }}>
                                      <FolderPlus className="h-2.5 w-2.5 mr-1" /> Importa Template Tecnico
                                    </Button>
                                  </div>
                                </div>
                              </div>
                              <Select value={item.status} onValueChange={(v) => {
                                if (v === 'suspended') { setTargetContractId(selectedViewContract!.id); setTargetItemIdx(idx); setIsSuspensionModalOpen(true); }
                                else { const next = JSON.parse(JSON.stringify(selectedViewContract!.items)); next[idx].status = v; updateJob(selectedViewContract!.id, { items: next }); }
                              }}>
                                <SelectTrigger className="h-9 w-40 text-[10px] font-black uppercase rounded-xl"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="pending">In attesa</SelectItem>
                                  <SelectItem value="in_progress">In corso</SelectItem>
                                  <SelectItem value="completed">Eseguito</SelectItem>
                                  <SelectItem value="suspended">Sospeso</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="p-8 space-y-4">
                              <div className="flex gap-2 max-xl mb-4">
                                <Input placeholder="Nuovo compito tecnico..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedViewContract?.id}-idx-${idx}`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedViewContract?.id}-idx-${idx}`]: e.target.value })} />
                                <Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(selectedViewContract!.id, idx)}><Plus className="h-4 w-4" /></Button>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {item.operationalChecklist?.map((chk) => (
                                  <div key={chk.id} className={cn("flex items-center gap-3 p-4 rounded-2xl border group/chk transition-all", chk.completed ? "bg-green-50/20 border-green-100" : "bg-white border-slate-100 shadow-sm")}>
                                    <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklistItem(selectedViewContract!.id, idx, chk.id)} />
                                    <div className="flex-1">
                                      <p className={cn("text-[10px] font-black uppercase leading-tight", chk.completed && "line-through text-slate-400")}>{chk.label}</p>
                                      {chk.completed && chk.completedAt && <p className="text-[7px] font-bold text-green-600 uppercase italic">Eseguito il {chk.completedAt}</p>}
                                    </div>
                                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive opacity-0 group-hover/chk:opacity-100 transition-opacity" onClick={() => handleRemoveCheckItem(selectedViewContract!.id, idx, chk.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="info" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                  <ScrollArea className="flex-1 p-4 md:p-10">
                    <div className="max-w-5xl mx-auto space-y-10 pb-20">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="p-8 rounded-[2.5rem] border-none shadow-xl bg-white space-y-6 relative overflow-hidden">
                          <div className="absolute top-0 right-0 p-6 opacity-5"><Building2 className="h-24 w-24" /></div>
                          <h4 className="text-[11px] font-black uppercase text-primary tracking-[0.2em] border-b pb-2 flex items-center gap-2"><Building2 className="h-4 w-4" /> Anagrafica Cliente Completa</h4>
                          <div className="space-y-6">
                            <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Ragione Sociale</Label><p className="font-black text-xl text-slate-800 uppercase leading-tight">{selectedViewClient?.name}</p></div>
                            <div className="grid grid-cols-2 gap-6">
                              <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">P.IVA / C.F.</Label><p className="text-xs font-bold text-slate-700">{selectedViewClient?.vatNumber || '—'}</p></div>
                              <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Codice SDI</Label><p className="text-xs font-black text-primary font-mono">{selectedViewClient?.sdi || '—'}</p></div>
                            </div>
                            <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Sede Operativa</Label><p className="text-xs font-medium text-slate-600 uppercase">{selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p></div>
                            <div className="grid grid-cols-2 gap-6">
                              <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Email PEC</Label><p className="text-[10px] font-bold text-slate-700 lowercase truncate">{selectedViewClient?.pec || '—'}</p></div>
                              <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Email Ordinaria</Label><p className="text-[10px] font-bold text-primary lowercase truncate">{selectedViewClient?.email || '—'}</p></div>
                            </div>
                            <div className="grid grid-cols-2 gap-6">
                              <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Contatto Telefonico</Label><p className="text-xs font-bold text-slate-700">{selectedViewClient?.phone || '—'}</p></div>
                              <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Responsabile OSA</Label><p className="text-xs font-black text-slate-800 uppercase">{selectedViewClient?.osaResponsible || '—'}</p></div>
                            </div>
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline Pratica</h4>
                          <div className="grid grid-cols-1 gap-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div><p className="text-[9px] font-black text-slate-400 uppercase">Data di Stipula</p><p className="font-bold text-xs">{selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p></div>
                              <div className="space-y-1">
                                <p className="text-[9px] font-black text-primary uppercase">Scadenza Tecnica</p>
                                {isAdminOrOffice ? (
                                  <div className="flex gap-2">
                                    <Input 
                                      type="date" 
                                      className="h-7 text-[10px] font-black border-primary/20 bg-primary/5 rounded px-1 w-full shadow-inner"
                                      value={detailTechnicalDeadline}
                                      onChange={(e) => setDetailTechnicalDeadline(e.target.value)}
                                    />
                                    <Button size="icon" variant="ghost" className="h-7 w-7 text-primary shrink-0 rounded-lg" onClick={handleSaveDetailNotes}><Save className="h-3.5 w-3.5" /></Button>
                                  </div>
                                ) : (
                                  <p className="font-black text-xs text-primary">{detailTechnicalDeadline ? format(parseISO(detailTechnicalDeadline), 'dd-MM-yyyy') : 'N/D'}</p>
                                )}
                              </div>
                            </div>
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Creato Da</p><p className="font-bold text-xs uppercase text-primary">{users.find(u=>u.id===selectedViewContract?.createdBy)?.name}</p></div>
                          </div>
                        </Card>
                      </div>

                      <div className="grid grid-cols-1 gap-8">
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <div className="flex items-center justify-between border-b pb-2">
                            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><MessageSquare className="h-3 w-3" /> Note e Comunicazioni Ufficio</h4>
                            <Button variant="outline" size="sm" className="h-7 rounded-lg font-black text-[9px] uppercase border-primary text-primary hover:bg-primary/5 gap-2" onClick={() => setIsIntegrationModalOpen(true)}><Plus className="h-3 w-3" /> Integra Pratica</Button>
                          </div>
                          <div className="space-y-4">
                            <div className="p-4 bg-slate-50 rounded-2xl border border-dashed text-xs font-medium text-slate-600 italic whitespace-pre-wrap leading-relaxed">"{selectedViewContract?.officeNotes || "Nessuna nota originale acquisita."}"</div>
                            {selectedViewContract?.attachments && selectedViewContract.attachments.length > 0 && (
                              <div className="space-y-2 pt-2">
                                <p className="text-[9px] font-black uppercase text-primary tracking-widest flex items-center gap-2 px-1"><Paperclip className="h-3 w-3" /> Allegati Originali Pratica</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                  {selectedViewContract.attachments.map((file: any, fIdx: number) => (
                                    <Button key={fIdx} variant="ghost" size="sm" className="h-9 px-3 text-[10px] font-bold bg-slate-50 border rounded-xl hover:bg-slate-100 justify-start" onClick={() => file.url && window.open(file.url, '_blank')}>
                                      <FileText className="h-4 w-4 mr-2 text-primary" /> <span className="truncate">{file.name}</span>
                                    </Button>
                                  ))}
                                </div>
                              </div>
                            )}
                            {selectedViewContract?.integrations && selectedViewContract.integrations.length > 0 && (
                              <div className="space-y-3 pt-2">
                                <p className="text-[9px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2 px-1"><RefreshCw className="h-3 w-3" /> Storico Integrazioni Team</p>
                                {selectedViewContract.integrations.map((int: IntegrationEntry) => (
                                  <div key={int.id} className="p-4 bg-blue-50/30 rounded-2xl border border-blue-100/50 space-y-2 relative group/int">
                                    <div className="flex justify-between items-center">
                                      <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-black text-blue-700 uppercase">{int.authorName}</span>
                                        <span className="text-[8px] font-bold text-slate-400">{int.createdAt}</span>
                                      </div>
                                    </div>
                                    <p className="text-xs font-medium text-slate-700 italic">"{int.message}"</p>
                                    {int.attachments && int.attachments.length > 0 && (
                                      <div className="flex flex-wrap gap-2 pt-1">
                                        {int.attachments.map((file, fIdx) => (
                                          <Button key={fIdx} variant="ghost" size="sm" className="h-7 px-2 text-[8px] font-bold bg-white border rounded-lg hover:bg-blue-50" onClick={() => window.open(file.url, '_blank')}>
                                            <Paperclip className="h-3 w-3 mr-1" /> {file.name}
                                          </Button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                            {selectedViewContract?.resolutions && selectedViewContract.resolutions.length > 0 && (
                              <div className="space-y-3 mt-6 pt-6 border-t border-dashed">
                                <p className="text-[9px] font-black uppercase text-green-600 tracking-widest flex items-center gap-2">
                                  <ShieldCheck className="h-3 w-3" /> Storico Risoluzioni Sospensioni</p>
                                {selectedViewContract.resolutions.map((res: ResolutionEntry) => (
                                  <div key={res.id} className="p-4 bg-green-50/30 rounded-2xl border border-green-100/50 space-y-2 group/res">
                                    <div className="flex justify-between items-center">
                                      <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-black text-green-700 uppercase">{res.authorName}</span>
                                        <span className="text-[8px] font-bold text-slate-400">{res.createdAt}</span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <Badge variant="outline" className="text-[7px] font-black uppercase border-green-200 text-green-600 bg-white shadow-sm">Sblocco</Badge>
                                      </div>
                                    </div>
                                    <p className="text-xs font-medium text-slate-700 italic leading-relaxed">"{res.message}"</p>
                                    {res.files && res.files.length > 0 && (
                                      <div className="flex flex-wrap gap-2 pt-1">
                                        {res.files.map((file, fIdx) => (
                                          <Button key={fIdx} variant="ghost" size="sm" className="h-7 px-2 text-[8px] font-bold bg-white border border-green-100 rounded-lg hover:bg-blue-50" onClick={() => window.open(file.url, '_blank')}>
                                            <Paperclip className="h-3 w-3 mr-1 text-green-600" /> {file.name}
                                          </Button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </Card>
                      </div>
                      <div className="space-y-6">
                        <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 px-2"><Layers className="h-4 w-4 text-primary" /> Prestazioni e Partecipanti</h4>
                        {selectedViewContract.items?.map((item: ContractLineItem, idx: number) => {
                          const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                          const isFormazione = serviceInfo?.type === 'formazione' || item.name.toLowerCase().includes('corso');
                          return (
                            <Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden">
                              <div className="p-6 bg-slate-50/50 flex items-center justify-between border-b">
                                <div>
                                  <p className="font-black text-sm text-slate-800 uppercase leading-tight">{item.name}</p>
                                  <p className="text-[9px] font-bold text-muted-foreground uppercase mt-1">Quantità: {item.qty} • Prezzo Un: €{item.price.toLocaleString('it-IT')} • IVA: {item.taxRate}%</p>
                                </div>
                                <Badge variant="outline" className="font-black text-[9px] uppercase bg-white">{item.status}</Badge>
                              </div>
                              {isFormazione && item.trainees && item.trainees.length > 0 && (
                                <div className="p-6 space-y-4 bg-white">
                                  <p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Anagrafica Partecipanti ({item.trainees.length})</p>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {item.trainees.map((t, tIdx) => (
                                      <div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-2 border border-slate-100">
                                        <div className="flex items-center justify-between">
                                          <span className="font-black text-xs text-slate-800 uppercase">{t.name}</span>
                                          {t.isFree && <Badge className="bg-green-600 text-[7px] h-3.5">OMAGGIO</Badge>}
                                        </div>
                                        <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-[9px] font-bold text-slate-500 uppercase">
                                          <div className="flex flex-col gap-0.5"><span className="text-[7px] opacity-40">Mansione</span><span>{t.jobRole || '—'}</span></div>
                                          <div className="flex flex-col gap-0.5"><span className="text-[7px] opacity-40">Data Nascita</span><span>{t.birthDate || '—'}</span></div>
                                          <div className="flex flex-col gap-0.5"><span className="text-[7px] opacity-40">Luogo Nascita</span><span>{t.birthPlace || '—'}</span></div>
                                          <div className="flex flex-col gap-0.5"><span className="text-[7px] opacity-40">Contatti</span><span className="truncate">{t.email || t.phone || '—'}</span></div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </Card>
                          );
                        })}
                      </div>
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="finance" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                  <ScrollArea className="flex-1 bg-slate-50/30">
                    <div className="p-10 space-y-10">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <Card className="p-6 bg-white border-none shadow-sm rounded-3xl">
                          <p className="text-[10px] font-black uppercase text-slate-400 mb-1">Totale Contratto (Lordo)</p>
                          <p className="text-2xl font-black text-slate-800">€{paymentStats.total.toLocaleString('it-IT')}</p>
                        </Card>
                        <Card className="p-6 bg-green-50 border-none shadow-sm rounded-3xl">
                          <p className="text-[10px] font-black uppercase text-green-600 mb-1">Totale Incassato</p>
                          <p className="text-2xl font-black text-green-700">€{paymentStats.paid.toLocaleString('it-IT')}</p>
                        </Card>
                        <Card className="p-6 bg-primary/5 border-none shadow-sm rounded-3xl">
                          <p className="text-[10px] font-black uppercase text-primary mb-1">Residuo da Incassare</p>
                          <p className="text-2xl font-black text-primary">€{paymentStats.residual.toLocaleString('it-IT')}</p>
                        </Card>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                        <div className="space-y-6">
                          <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 border-b pb-3">
                            <Wallet className="h-5 w-5 text-green-600" /> Storico Incassi e Registrazione
                          </h4>
                          
                          {isAdminOrOffice && (
                            <Card className="p-6 rounded-[2rem] bg-white border-none shadow-md space-y-4">
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label className="text-[10px] font-black uppercase ml-1">Importo (€)</Label>
                                  <Input type="number" step="0.01" value={newPaymentAmount} onChange={e=>setNewPaymentAmount(e.target.value)} className="h-11 rounded-xl bg-slate-50 font-black text-green-600" />
                                </div>
                                <div className="space-y-2">
                                  <Label className="text-[10px] font-black uppercase ml-1">Data</Label>
                                  <Input type="date" value={newPaymentDate} onChange={e=>setNewPaymentDate(e.target.value)} className="h-11 rounded-xl bg-slate-50" />
                                </div>
                              </div>
                              <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase ml-1">Metodo</Label>
                                <Select value={newPaymentMethod} onValueChange={setNewPaymentMethod}>
                                  <SelectTrigger className="h-11 rounded-xl font-bold uppercase text-xs"><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="bonifico">Bonifico</SelectItem>
                                    <SelectItem value="contanti">Contanti</SelectItem>
                                    <SelectItem value="assegno">Assegno</SelectItem>
                                    <SelectItem value="woocommerce">Woocommerce</SelectItem>
                                    <SelectItem value="stripe">Stripe</SelectItem>
                                    <SelectItem value="ts_pay">TS Pay</SelectItem>
                                    <SelectItem value="pagamento_rateale">Pagamento Rateale</SelectItem>
                                    <SelectItem value="incassato_consulente">Incassato Consulente</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase ml-1">Note Incasso</Label>
                                <Input value={newPaymentNote} onChange={e=>setNewPaymentNote(e.target.value)} placeholder="es. Saldo fattura..." className="h-11 rounded-xl bg-slate-50" />
                              </div>
                              <Button onClick={handleAddPaymentEntry} disabled={!newPaymentAmount} className="w-full h-12 bg-green-600 hover:bg-green-700 text-white font-black rounded-xl gap-2 shadow-lg">
                                <Plus className="h-5 w-5" /> Registra Pagamento
                              </Button>
                            </Card>
                          )}

                          <div className="space-y-3">
                            <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Storico Movimenti</h5>
                            <div className="space-y-2">
                              {selectedViewContract?.initialPayment && selectedViewContract.initialPayment > 0 && (
                                <div className="flex items-center justify-between p-4 bg-green-50/50 rounded-2xl border border-green-100 shadow-sm">
                                  <div>
                                    <p className="text-xs font-black text-green-700 uppercase">€{selectedViewContract.initialPayment.toLocaleString('it-IT')} - Acconto alla stipula</p>
                                    <p className="text-[9px] font-bold text-slate-400">{selectedViewContract.startDate}</p>
                                  </div>
                                  <CheckCircle className="h-4 w-4 text-green-600" />
                                </div>
                              )}
                              {selectedViewContract?.payments?.map(p => (
                                <div key={p.id} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm group">
                                  <div>
                                    <p className="text-xs font-black text-slate-700 uppercase">€{p.amount.toLocaleString('it-IT')} - {p.method}</p>
                                    <p className="text-[9px] font-bold text-slate-400">{p.date} {p.note && `• ${p.note}`}</p>
                                  </div>
                                  {isAdminOrOffice && (
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity rounded-lg" onClick={() => handleRemovePaymentEntry(p.id)}>
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-6">
                          <div className="flex items-center justify-between border-b pb-3">
                            <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2">
                              <CalendarDays className="h-5 w-5 text-green-600" /> Piano di Ammortamento
                            </h4>
                            {isAdminOrOffice && (
                              <Button variant="ghost" size="sm" className="h-8 text-[10px] font-black uppercase text-green-600 hover:bg-green-50" onClick={handleAddInstallment}>
                                <Plus className="h-3.5 w-3.5 mr-1.5" /> Aggiungi Rata
                              </Button>
                            )}
                          </div>
                          <div className="space-y-4">
                            {selectedViewContract?.installments?.map((inst, idx) => (
                              <Card key={idx} className={cn("p-5 rounded-[1.5rem] border-2 transition-all group", inst.paid ? "bg-green-50/50 border-green-200" : "bg-white border-transparent shadow-sm")}>
                                <div className="flex items-center justify-between gap-4">
                                  <div className="flex items-center gap-4">
                                    <Checkbox checked={inst.paid} onCheckedChange={() => isAdminOrOffice && handleToggleInstallmentPaid(idx)} disabled={!isAdminOrOffice} />
                                    <div className="grid grid-cols-2 gap-4">
                                      <div className="space-y-1">
                                        <Label className="text-[8px] font-black uppercase text-slate-400">Scadenza</Label>
                                        <Input type="text" value={inst.date} onChange={e => handleUpdateInstallment(idx, { date: e.target.value })} disabled={!isAdminOrOffice} className="h-8 w-28 text-[10px] font-bold p-2 bg-slate-50 border-none" />
                                      </div>
                                      <div className="space-y-1">
                                        <Label className="text-[8px] font-black uppercase text-slate-400">Importo (€)</Label>
                                        <Input type="number" step="0.01" value={inst.amount} onChange={e => handleUpdateInstallment(idx, { amount: parseFloat(e.target.value)||0 })} disabled={!isAdminOrOffice} className="h-8 w-24 text-[10px] font-black p-2 bg-slate-50 border-none text-green-600" />
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    {inst.paid && (
                                      <div className="text-right">
                                        <p className="text-[8px] font-black text-green-600 uppercase">Incassata il</p>
                                        <p className="text-[10px] font-bold text-slate-600">{inst.paidDate}</p>
                                      </div>
                                    )}
                                    {isAdminOrOffice && (
                                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemoveInstallment(idx)}>
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              </Card>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="preview" className="flex-1 overflow-hidden m-0 p-0 bg-slate-200/50 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                  <ScrollArea className="flex-1 w-full">
                    <div className="p-4 md:p-10 flex flex-col items-center pb-20">
                      <div id="contract-graphical-view" className="w-full max-w-[210mm] bg-white shadow-2xl p-[10mm] min-h-[297mm] text-slate-800 flex flex-col font-serif relative box-border rounded-lg">
                        <div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10">
                          <div className="space-y-2">
                            {companySettings.logoUrl && <img src={companySettings.logoUrl} alt="Logo" width="160" className="mb-4 object-contain" />}
                            <h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings.name}</h2>
                            <div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">
                              Sede Legale: {companySettings.legalAddress}, {companySettings.city} ({companySettings.province})<br />
                              P.IVA {companySettings.vatNumber} - Numero Verde {companySettings.phone}<br />
                              Email: {companySettings.email} - Web: {companySettings.website}
                            </div>
                          </div>
                          <div className="text-right space-y-1">
                            <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Contratto Servizi</h1>
                            <p className="text-sm font-black text-primary uppercase">Protocollo: {selectedViewContract?.id}</p>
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
                              const creator = users.find(u => u.id === selectedViewContract?.createdBy);
                              return (
                                <>
                                  <p className="text-sm font-black text-slate-800 uppercase">{creator?.name}</p>
                                  <p className="text-[9px] font-medium text-slate-400 lowercase">{creator?.email}</p>
                                  {creator?.phone && <p className="text-[9px] font-medium text-slate-400">{creator?.phone}</p>}
                                  <p className="text-[10px] font-medium text-slate-500 mt-1">{companySettings.name} - Divisione Commerciale</p>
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
                                  <TableHead className="font-black text-[9px] uppercase text-slate-700 py-4">Descrizione Servizio / Area</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-center text-slate-700">Costo</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-center text-slate-700">Quantità</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-center text-slate-700">IVA</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-center text-slate-700">Sconto (%)</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-right text-slate-700 pr-6">Totale Riga</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {selectedViewContract?.items?.map((item: ContractLineItem, idx: number) => {
                                  const billableQty = item.trainees && item.trainees.length > 0 
                                    ? item.trainees.filter(t => !t.isFree).length 
                                    : item.qty;
                                  const adjType = selectedViewContract.adjustmentType || 'none';
                                  const adjPerc = selectedViewContract.adjustmentPercentage || 0;
                                  const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                                  const rigaTaxable = (item.price * billableQty) * adjFactor;

                                  return (
                                    <TableRow key={idx} className="border-b border-slate-100" style={{ pageBreakInside: 'avoid' }}>
                                      <TableCell className="py-4">
                                        <p className="font-black text-[11px] uppercase text-slate-800 leading-tight mb-1">{item.name}</p>
                                      </TableCell>
                                      <TableCell className="text-center font-bold text-xs">€{item.price.toLocaleString('it-IT')}</TableCell>
                                      <TableCell className="text-center font-bold text-xs">{item.qty}</TableCell>
                                      <TableCell className="text-center font-bold text-xs">{item.taxRate ?? 22}%</TableCell>
                                      <TableCell className="text-center font-bold text-xs">{adjType === 'discount' ? adjPerc : 0}%</TableCell>
                                      <TableCell className="text-right font-black text-primary text-xs pr-6">€{rigaTaxable.toLocaleString('it-IT')}</TableCell>
                                    </TableRow>
                                  );
                                })}
                              </TableBody>
                            </Table>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-8 mb-16" style={{ pageBreakInside: 'avoid' }}>
                          <div className="space-y-4">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Modalità di Pagamento</h3>
                            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 shadow-inner">
                              <p className="text-[10px] font-black uppercase text-slate-700">{selectedViewContract?.paymentMethod?.replace('_', ' ')}</p>
                              {selectedViewContract?.paymentMethod === 'bonifico' && (
                                <div className="mt-2 space-y-1">
                                  <p className="text-[9px] text-slate-500 font-bold uppercase">Coordinate Bancarie {companySettings.name}</p>
                                  <p className="text-xs font-mono font-bold text-primary break-all">{companySettings.iban}</p>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="space-y-2 bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-inner h-fit self-end">
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                              <span>Imponibile Lordo</span>
                              <span>€{(() => {
                                const base = (selectedViewContract?.items || []).reduce((acc, it) => acc + (it.price * ((it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : (it.qty || 1))), 0);
                                return base.toLocaleString('it-IT');
                              })()}</span>
                            </div>
                            {selectedViewContract?.adjustmentType && selectedViewContract.adjustmentType !== 'none' && (
                              <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                <span>{selectedViewContract.adjustmentType === 'discount' ? 'Sconto' : 'Maggiorazione'} ({selectedViewContract.adjustmentPercentage}%)</span>
                                <span>{selectedViewContract.adjustmentType === 'discount' ? '-' : '+'} €{(() => {
                                  const base = (selectedViewContract?.items || []).reduce((acc, it) => acc + (it.price * ((it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : (it.qty || 1))), 0);
                                  return (base * (selectedViewContract.adjustmentPercentage || 0) / 100).toLocaleString('it-IT');
                                })()}</span>
                              </div>
                            )}
                            <div className="flex justify-between text-[10px] font-bold text-slate-700 uppercase tracking-widest border-t pt-1 mt-1">
                              <span>Totale Imponibile</span>
                              <span>€{selectedViewContract?.value?.toLocaleString('it-IT')}</span>
                            </div>
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                              <span>IVA Totale</span>
                              <span>{(() => {
                                const adjType = selectedViewContract?.adjustmentType || 'none';
                                const adjPerc = selectedViewContract?.adjustmentPercentage || 0;
                                const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                                const vats = (selectedViewContract?.items || []).reduce((acc, it) => {
                                  const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : (it.qty || 1);
                                  const rigaTaxable = (it.price * billableCount) * adjFactor;
                                  return acc + (rigaTaxable * (it.taxRate ?? 22) / 100);
                                }, 0);
                                return `€${vats.toLocaleString('it-IT')}`;
                              })()}</span>
                            </div>
                            <div className="h-px bg-slate-200 my-2"></div>
                            <div className="flex justify-between text-lg font-black text-primary">
                              <span>TOTALE CONTRATTO</span>
                              <span>{(() => {
                                const taxable = selectedViewContract?.value || 0;
                                const adjType = selectedViewContract?.adjustmentType || 'none';
                                const adjPerc = selectedViewContract?.adjustmentPercentage || 0;
                                const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                                const vats = (selectedViewContract?.items || []).reduce((acc, it) => {
                                  const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : (it.qty || 1);
                                  const rigaTaxable = (it.price * billableCount) * adjFactor;
                                  return acc + (rigaTaxable * (it.taxRate ?? 22) / 100);
                                }, 0);
                                return `€${(taxable + vats).toLocaleString('it-IT')}`;
                              })()}</span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200" style={{ pageBreakInside: 'avoid' }}>
                          <div className="flex-1 text-center">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest text-center">Il Committente (Sottoscrizione Digitale)</p>
                            {selectedViewContract?.signature?.data && <img src={selectedViewContract.signature.data} alt="Firma" className="h-16 mx-auto object-contain" />}
                          </div>
                          <div className="flex-1 text-right">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">Per Accettazione {companySettings.name}</p>
                            <p className="text-sm font-black text-slate-800 uppercase">{users.find(u => u.id === selectedViewContract?.createdBy)?.name}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <ScrollBar orientation="vertical" />
                  </ScrollArea>
                </TabsContent>
              </Tabs>
              ) : (
                <div className="flex-1 flex items-center justify-center bg-white"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0 flex justify-end shrink-0">
              <Button variant="outline" className="font-black rounded-2xl px-10 h-12 uppercase text-[10px] tracking-widest shadow-sm bg-white" onClick={() => setViewingContractId(null)}>Chiudi Dettaglio</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Risoluzione Sospensione */}
        <Dialog open={isResolveModalOpen} onOpenChange={setIsResolveModalOpen}>
          <DialogContent className="sm:max-w-[650px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden"><DialogHeader className="p-8 border-b bg-green-50/50 shrink-0"><div className="flex items-center gap-4"><div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg"><PlayCircle className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Risoluzione Sospensione</DialogTitle><p className="text-[10px] font-black uppercase text-green-600 mt-1">Sblocco Pratica {resolutionContractId}</p></div></div></DialogHeader><div className="p-8 space-y-6 bg-white"><div className="space-y-3"><Label className="text-[10px] font-black uppercase">Relazione di Sblocco *</Label><Textarea placeholder="Descrivi come è stata risolta la sospensione..." className="min-h-[150px] rounded-2xl bg-slate-50 border-none shadow-inner p-4 font-medium" value={resolutionMessage} onChange={e => setResolutionMessage(e.target.value)} /></div><div className="space-y-4"><div className="flex items-center justify-between"><Label className="text-[10px] font-black uppercase">Documentazione Integrativa</Label><Button variant="outline" size="sm" className="h-8 rounded-lg font-black text-[9px] uppercase gap-2" onClick={() => resolutionFileInputRef.current?.click()}><Upload className="h-3 w-3" /> Aggiungi File</Button><input type="file" multiple className="hidden" ref={resolutionFileInputRef} onChange={(e) => { const files = e.target.files; if (!files) return; const newList = [...resolutionFiles]; for (let i = 0; i < files.length; i++) { newList.push({ name: files[i].name, size: (files[i].size / 1024).toFixed(1) + " KB", file: files[i] }); } setResolutionFiles(newList); }} /></div><div className="grid grid-cols-1 gap-2">{resolutionFiles.map((f, i) => (<div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border group"><div className="flex items-center gap-3"><FileText className="h-4 w-4 text-primary" /><div className="flex flex-col"><span className="text-xs font-bold truncate max-w-[200px]">{f.name}</span><span className="text-[9px] font-black text-slate-400">{f.size}</span></div></div><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive rounded-lg" onClick={() => setResolutionFiles(prev => prev.filter((_, idx) => idx !== i))}><Trash2 className="h-3.5 w-3.5" /></Button></div>))}</div></div></div><DialogFooter className="p-8 border-t bg-green-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" className="font-bold h-12 px-8 rounded-xl" onClick={() => setIsResolveModalOpen(false)}>Annulla</Button><Button onClick={handleResolveSuspension} disabled={!resolutionMessage.trim() || isResolving} className="font-black px-12 h-14 bg-green-600 text-white shadow-lg gap-2">{isResolving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />} Conferma Sblocco</Button></DialogFooter></DialogContent>
        </Dialog>

        {/* Modal Elenco Sospensioni */}
        <Dialog open={isSuspendedListModalOpen} onOpenChange={setIsSuspendedListModalOpen}>
          <DialogContent className="sm:max-w-[750px] h-[75vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-orange-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-orange-100 text-orange-600 rounded-2xl shadow-lg"><AlertTriangle className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black uppercase">Lavorazioni Sospese</DialogTitle><p className="text-[10px] font-bold text-orange-600 uppercase tracking-widest mt-1">Elenco blocchi tecnici attivi</p></div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden bg-white">
              <ScrollArea className="h-full">
                <div className="p-6 space-y-4">
                  {suspendedContractsList.map((s, idx) => (
                    <Card key={idx} className="border-none shadow-md bg-slate-50/50 rounded-2xl overflow-hidden border-l-4 border-l-orange-500 hover:shadow-xl transition-all group">
                      <CardContent className="p-6 space-y-4">
                        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                          <div className="min-w-0 pr-2">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="text-[10px] font-black text-orange-600 uppercase tracking-tighter">{s.jobId}</p>
                              <Badge className="bg-orange-500 text-white text-[7px] h-4 uppercase font-black">Sospeso</Badge>
                            </div>
                            <p className="font-black text-sm text-slate-800 uppercase truncate leading-tight">{s.clientName}</p>
                            <p className="text-[10px] font-bold text-primary uppercase mt-1 flex items-center gap-1.5"><Briefcase className="h-3 w-3" /> {s.serviceName}</p>
                          </div>
                          <Button 
                            className="bg-green-600 hover:bg-green-700 text-white font-black text-[10px] uppercase h-10 px-6 rounded-xl shadow-lg gap-2"
                            onClick={() => { setIsSuspendedListModalOpen(false); setResolutionContractId(s.jobId); setIsResolveModalOpen(true); }}
                          >
                            <PlayCircle className="h-4 w-4" /> Risolvi Blocco
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[9px] font-bold text-slate-500 uppercase border-t pt-4">
                          <div className="flex items-center gap-2"><Calendar className="h-3 w-3 opacity-40" /> Sospeso il: {s.date}</div>
                        </div>
                        <div className="bg-white p-4 rounded-xl border border-dashed border-orange-100 relative">
                           <div className="absolute top-2 right-3 opacity-5"><AlertCircle className="h-10 w-10 text-orange-600" /></div>
                           <p className="text-[8px] font-black text-orange-600 uppercase mb-1 flex items-center gap-1.5">Motivazione</p>
                           <p className="text-[11px] font-medium text-slate-600 italic whitespace-normal leading-relaxed">"{s.reason}"</p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-6 border-t bg-slate-50/50 shrink-0"><Button variant="outline" onClick={()=>setIsSuspendedListModalOpen(false)} className="rounded-xl font-bold h-11 px-10">Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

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
                <Button className="h-14 rounded-2xl font-black uppercase text-xs gap-3 bg-primary shadow-lg shadow-primary/20" onClick={async () => { if (lastAcquiredContractId) { const contract = allJobs.find(j => j.id === lastAcquiredContractId); const client = allClients.find(c => c.id === contract?.clientId); if (client?.email && mailSettings?.enabled) { setIsSendingPublicLink(true); try { await sendDocumentNotificationEmail(mailSettings, client.email, contract!.id, 'contratto', client.name, window.location.origin); toast({ title: "Link Inviato" }); } catch (e) { toast({ title: "Errore Invio", variant: "destructive" }); } finally { setIsSendingPublicLink(false); } } } setIsPostAcquisitionModalOpen(false); }} disabled={isSendingPublicLink}>
                  {isSendingPublicLink ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-5 w-5" />} Invia Link al Cliente
                </Button>
                <Button variant="ghost" className="h-12 rounded-xl font-bold uppercase text-[10px] text-slate-400" onClick={() => setIsPostAcquisitionModalOpen(false)}>Invia in seguito</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={isIntegrationModalOpen} onOpenChange={setIsIntegrationModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-blue-50/50"><div className="flex items-center gap-4"><div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><MessageCircle className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Integra Pratica</DialogTitle></div></div></DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Messaggio Integrazione *</Label><Textarea placeholder="Scrivi qui..." className="min-h-[120px] rounded-2xl border-none bg-slate-50 shadow-inner p-4 font-medium" value={newIntegrationMessage} onChange={e => setNewIntegrationMessage(e.target.value)} /></div>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Allegati Integrativi</Label>
                  <Button variant="outline" size="sm" className="h-8 rounded-lg font-black text-[9px] uppercase gap-2 border-primary text-primary" onClick={() => integrationFileInputRef.current?.click()} disabled={isUploadingIntegration}>{isUploadingIntegration ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />} Aggiungi File</Button>
                  <input type="file" multiple className="hidden" ref={integrationFileInputRef} onChange={handleIntegrationFileChange} />
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {newIntegrationFiles.map((f, i) => (<div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border group"><div className="flex items-center gap-3"><FileText className="h-4 w-4 text-primary" /><div className="flex flex-col"><span className="text-xs font-bold truncate max-w-[200px]">{f.name}</span><span className="text-[9px] font-black text-slate-400">{f.size}</span></div></div><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive rounded-lg" onClick={() => setNewIntegrationFiles(prev => prev.filter((_, idx) => idx !== i))}><Trash2 className="h-3.5 w-3.5" /></Button></div>))}
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-blue-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" className="font-bold h-12 px-8 rounded-xl" onClick={() => setIsIntegrationModalOpen(false)}>Annulla</Button><Button onClick={handleSaveIntegration} disabled={!newIntegrationMessage.trim() || isUploadingIntegration} className="font-black px-12 h-14 bg-blue-600 text-white shadow-lg">Salva Integrazione</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isTraineeSelectionModalOpen} onOpenChange={setIsTraineeSelectionModalOpen}>
          <DialogContent className="sm:max-w-[600px] h-[80vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><Import className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Copia Partecipanti</DialogTitle>
                  <p className="text-[10px] font-bold text-blue-600 uppercase">Seleziona corsisti da altri servizi o anagrafica</p>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-8">
              <div className="space-y-4">
                {availableTraineesToCopy.map((t, tIdx) => (
                  <div 
                    key={tIdx} 
                    className={cn(
                      "flex items-center gap-4 p-4 rounded-2xl border transition-all cursor-pointer",
                      selectedTraineesToImport.some(st => st.name === t.name) ? "border-blue-600 bg-blue-50" : "border-slate-100"
                    )}
                    onClick={() => {
                      const isSelected = selectedTraineesToImport.some(st => st.name === t.name);
                      if (isSelected) {
                        setSelectedTraineesToImport(selectedTraineesToImport.filter(st => st.name !== t.name));
                      } else {
                        setSelectedTraineesToImport([...selectedTraineesToImport, t]);
                      }
                    }}
                  >
                    <Checkbox checked={selectedTraineesToImport.some(st => st.name === t.name)} onCheckedChange={() => {}} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-black uppercase truncate text-slate-800">{t.name}</p>
                      <p className="text-[9px] text-slate-400 font-bold uppercase truncate">{t.jobRole || '—'} {t.birthPlace && `• ${t.birthPlace}`}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between shrink-0">
              <Button variant="ghost" onClick={() => setIsTraineeSelectionModalOpen(false)} className="rounded-xl font-bold px-8">Annulla</Button>
              <Button onClick={handleConfirmTraineeSelection} disabled={selectedTraineesToImport.length === 0} className="font-black px-12 h-14 bg-blue-600 text-white shadow-lg">Importa Selezionati ({selectedTraineesToImport.length})</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isTemplateModalOpen} onOpenChange={setIsTemplateModalOpen}><DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden"><DialogHeader className="p-8 border-b bg-slate-50/50"><DialogTitle className="text-2xl font-black uppercase flex items-center gap-3"><ListTodo className="h-8 w-8 text-primary" /> Seleziona Template</DialogTitle></DialogHeader><div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto bg-white">{checklistTemplates.map(tpl => (
          <Card 
            key={tpl.id} 
            className="p-5 rounded-2xl border-2 border-transparent bg-slate-50/50 hover:bg-white hover:border-primary/20 hover:shadow-md transition-all cursor-pointer group" 
            onClick={() => { 
              if (!targetTemplateContractId || targetTemplateItemIdx === null) return; 
              const job = allJobs.find(j => j.id === targetTemplateContractId); 
              if (!job) return; 
              const newItems = tpl.items.map(label => ({ id: `CHK-TPL-${Math.random()}-${Date.now()}`, label, completed: false } as OperationalChecklistItem)) 
              if (targetTemplateItemIdx === 'global') updateJob(targetTemplateContractId, { globalChecklist: [...(job.globalChecklist || []), ...newItems] }); 
              else { const nextItems = JSON.parse(JSON.stringify(job.items)); nextItems[targetTemplateItemIdx].operationalChecklist = [...(nextItems[targetTemplateItemIdx].operationalChecklist || []), ...newItems]; updateJob(targetTemplateContractId, { items: nextItems }); } 
              setIsTemplateModalOpen(false); setTargetTemplateItemIdx(null); setTargetTemplateContractId(null); toast({ title: "Checklist Importata" }); 
            }}
          >
            <div className="flex items-center justify-between">
              <div><h4 className="font-black uppercase text-sm text-slate-800">{tpl.name}</h4><p className="text-[10px] font-bold text-muted-foreground uppercase">{tpl.items.length} voci incluse</p></div>
              <Plus className="h-5 w-5 text-slate-300 group-hover:text-primary transition-colors" />
            </div>
          </Card>
        ))}</div></DialogContent></Dialog>

        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*,.pdf" onChange={handleTraineeAiScan} />
        <input type="file" className="hidden" ref={traineeExcelInputRef} accept=".xlsx,.xls" onChange={(e)=>targetTraineeItemIdx!==null && handleTraineeExcelImport(e, targetTraineeItemIdx)} />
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