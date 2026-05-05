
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
  MoveDown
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
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { ContractLineItem, OperationalChecklistItem, Contract, ChecklistTemplate, KanbanColumn, IntegrationEntry, ResolutionEntry, TraineeInfo } from "@/lib/types";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Switch } from "@/components/ui/switch";
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const DEFAULT_COLUMNS: KanbanColumn[] = [
  { id: 'col-1', title: 'In Attesa', status: 'pending', order: 0 },
  { id: 'col-2', title: 'In Lavorazione', status: 'in_progress', order: 1 },
  { id: 'col-3', title: 'Completate', status: 'completed', order: 2 },
  { id: 'col-4', title: 'Sospensioni', status: 'suspended', order: 3 },
];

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
  const [showAllOfficeTasks, setShowAllOfficeTasks] = useState(false);
  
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

  // States for detailed practice view (info tab)
  const [detailOfficeNotes, setDetailOfficeNotes] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [editingIntegrationId, setEditingIntegrationId] = useState<string | null>(null);
  const [editIntegrationMessage, setEditIntegrationMessage] = useState("");
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const detailAttachmentInputRef = useRef<HTMLInputElement>(null);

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

  const filteredTasks = useMemo(() => {
    return globalTasks.filter(t => {
      const matchesSearch = t.clientName.toLowerCase().includes(searchQuery.toLowerCase()) || t.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesConsultant = consultantFilter === "all" || t.createdBy === consultantFilter;
      return matchesSearch && matchesConsultant;
    });
  }, [globalTasks, searchQuery, consultantFilter]);

  const selectedViewContract = useMemo(() => jobs.find(j => j.id === viewingContractId), [jobs, viewingContractId]);
  const selectedViewClient = useMemo(() => clients.find(c => c.id === selectedViewContract?.clientId), [clients, selectedViewContract]);

  // Sync office notes when opening details
  useEffect(() => {
    if (selectedViewContract) {
      setDetailOfficeNotes(selectedViewContract.officeNotes || "");
    }
  }, [selectedViewContract]);

  const calculateTotalLordoForContract = (contract: Contract) => {
    const items = contract.items || [];
    const adjType = contract.adjustmentType || 'none';
    const adjPerc = contract.adjustmentPercentage || 0;
    const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);

    let totalVat = 0;
    items.forEach(item => {
      const billableCount = (item.trainees && item.trainees.length > 0) 
        ? item.trainees.filter(t => !t.isFree).length 
        : item.qty;
      const itemAdjustedTaxable = (item.price * billableCount) * adjFactor;
      totalVat += itemAdjustedTaxable * ((item.taxRate ?? 22) / 100);
    });

    return (contract.value || 0) + totalVat;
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
    setTargetTemplateContractId(null);
    setTargetTemplateItemIdx(null);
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

  const moveCheckItem = (contractId: string, itemIdx: number | 'global', checkIdx: number, direction: 'up' | 'down') => {
    const job = jobs.find(j => j.id === contractId);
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
    updateJob(selectedViewContract.id, { officeNotes: detailOfficeNotes });
    setTimeout(() => {
      setIsSavingNotes(false);
      toast({ title: "Note aggiornate", description: "Le comunicazioni ufficio sono state salvate." });
    }, 500);
  };

  const handleUpdateIntegration = (integrationId: string) => {
    if (!selectedViewContract || !editIntegrationMessage.trim()) return;
    const nextIntegrations = (selectedViewContract.integrations || []).map(int => 
      int.id === integrationId ? { ...int, message: editIntegrationMessage.trim() } : int
    );
    updateJob(selectedViewContract.id, { integrations: nextIntegrations });
    setEditingIntegrationId(null);
    setEditIntegrationMessage("");
    toast({ title: "Integrazione Aggiornata" });
  };

  const handleDeleteIntegration = (integrationId: string) => {
    if (!selectedViewContract) return;
    const nextIntegrations = (selectedViewContract.integrations || []).filter(int => int.id !== integrationId);
    updateJob(selectedViewContract.id, { integrations: nextIntegrations });
    toast({ title: "Integrazione Rimossa" });
  };

  const handleDeleteIntegrationAttachment = async (integrationId: string, fileUrl: string) => {
    if (!selectedViewContract) return;
    
    const nextIntegrations = (selectedViewContract.integrations || []).map(int => {
      if (int.id === integrationId) {
        return {
          ...int,
          attachments: (int.attachments || []).filter(a => a.url !== fileUrl)
        };
      }
      return int;
    });

    try {
      if (fileUrl.includes('firebasestorage')) {
        await deleteFileFromStorage(storage, fileUrl);
      }
      updateJob(selectedViewContract.id, { integrations: nextIntegrations });
      toast({ title: "Allegato integrazione rimosso" });
    } catch (err) {
      toast({ title: "Errore rimozione", variant: "destructive" });
    }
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

  const handleOnDrop = (e: React.DragEvent, column: KanbanColumn) => {
    if (!isAdminOrOffice) {
      toast({ title: "Accesso Negato", description: "Solo il personale d'ufficio può spostare le lavorazioni.", variant: "destructive" });
      return;
    }

    const taskId = e.dataTransfer.getData("taskId");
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed': return <Badge className="bg-green-600 uppercase text-[8px] font-black px-2 h-4">Eseguito</Badge>;
      case 'in_progress': return <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50 uppercase text-[8px] font-black px-2 h-4">In Corso</Badge>;
      case 'suspended': return <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50 uppercase text-[8px] font-black px-2 h-4">Sospeso</Badge>;
      case 'not_renewed': return <Badge variant="outline" className="text-red-600 border-red-200 bg-red-50 uppercase text-[8px] font-black px-2 h-4">Non Rinnovato</Badge>;
      default: return <Badge variant="outline" className="text-slate-500 border-sidebar-border bg-slate-50 uppercase text-[8px] font-black px-2 h-4">In Attesa</Badge>;
    }
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout fullWidth>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-black tracking-tighter text-slate-800">Workflow Lavorazioni</h1>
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
                    {users.filter(u => u.role !== 'ufficio').map(u => (<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <ScrollArea className="w-full">
              <div className="flex gap-6 pb-6 h-[calc(100vh-22rem)] min-h-[550px]">
                {kanbanColumns.map(column => {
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
                      className="flex-1 min-w-[280px] flex flex-col bg-slate-50/50 rounded-[2rem] border border-slate-100"
                      onDrop={(e) => handleOnDrop(e, column)}
                      onDragOver={handleDragOver}
                    >
                      <div className="p-5 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "h-2.5 w-2.5 rounded-full",
                            column.status === 'pending' ? "bg-slate-400" :
                            column.status === 'in_progress' ? "bg-blue-600" :
                            column.status === 'completed' ? "bg-green-600" : "bg-orange-600"
                          )} />
                          <h3 className="font-black uppercase text-[11px] tracking-widest text-slate-700 truncate max-w-[150px]">{column.title}</h3>
                          <Badge variant="secondary" className="text-[10px] font-black bg-white border-slate-200 text-slate-500 shadow-sm">{tasks.length}</Badge>
                        </div>
                      </div>
                      
                      <ScrollArea className="flex-1 px-4">
                        <div className="space-y-4 pb-6">
                          {tasks.map((task) => (
                            <Card 
                              key={task.id} 
                              draggable
                              onDragStart={(e) => handleOnDragStart(e, task.id)}
                              className={cn(
                                "group cursor-grab active:cursor-grabbing border-none shadow-sm hover:shadow-xl transition-all rounded-[1.5rem] bg-white",
                                task.isSuspended && "ring-1 ring-orange-200 bg-orange-50/30"
                              )}
                              onClick={() => setViewingContractId(task.id)}
                            >
                              <CardContent className="p-5 space-y-4">
                                <div className="flex items-start justify-between">
                                  <div className="flex flex-col min-w-0 pr-2">
                                    <span className="font-black text-[10px] text-primary uppercase tracking-tighter truncate">{task.id}</span>
                                    <span className="font-black text-xs text-slate-800 uppercase leading-tight line-clamp-2 mt-1">{task.clientName}</span>
                                  </div>
                                  <GripVertical className="h-4 w-4 text-slate-200 group-hover:text-slate-400 transition-colors shrink-0" />
                                </div>

                                <div className="space-y-1.5">
                                  <div className="flex justify-between items-center text-[9px] font-black uppercase text-slate-400">
                                    <span>Checklist</span>
                                    <span className="text-primary">{task.progress}%</span>
                                  </div>
                                  <Progress value={task.progress} className="h-1 shadow-inner bg-slate-100" />
                                </div>

                                <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                                  <div className="flex items-center gap-1.5 text-[9px] font-bold text-slate-500 uppercase bg-slate-50 px-2 py-1 rounded-lg">
                                    <Calendar className="h-3 w-3 text-slate-400" />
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
                            <div className="py-12 text-center opacity-30">
                              <p className="text-[9px] font-black uppercase text-slate-400 tracking-tighter">Colonna vuota</p>
                            </div>
                          )}
                        </div>
                      </ScrollArea>
                    </div>
                  );
                })}
              </div>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Modal Configurazione Colonne */}
        <Dialog open={isColumnModalOpen} onOpenChange={setIsColumnModalOpen}>
          <DialogContent className="sm:max-w-[700px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><MoveHorizontal className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Configura Workflow</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-primary mt-1">Personalizza le fasi del processo operativo</p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh]">
              <div className="p-8 space-y-6">
                <div className="space-y-4">
                  {kanbanColumns.map((col, idx) => (
                    <div key={col.id} className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-slate-100 shadow-sm group">
                      <div className="flex flex-col gap-1 shrink-0">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-slate-300 hover:text-primary disabled:opacity-0" 
                          onClick={() => handleColumnAction('moveUp', col)} 
                          disabled={idx === 0}
                        >
                          <ChevronUp className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-slate-300 hover:text-primary disabled:opacity-0" 
                          onClick={() => handleColumnAction('moveDown', col)} 
                          disabled={idx === kanbanColumns.length - 1}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex-1 grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Titolo Colonna</Label>
                          <Input 
                            className="h-10 font-bold uppercase text-xs rounded-xl bg-slate-50 border-none"
                            value={col.title}
                            onChange={(e) => handleColumnAction('edit', { ...col, title: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Stato Sistema</Label>
                          <Select value={col.status} onValueChange={(v: any) => handleColumnAction('edit', { ...col, status: v })}>
                            <SelectTrigger className="h-10 text-[10px] font-black uppercase rounded-xl"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending" className="text-[10px] font-black uppercase">In Attesa</SelectItem>
                              <SelectItem value="in_progress" className="text-[10px] font-black uppercase">In Lavorazione</SelectItem>
                              <SelectItem value="completed" className="text-[10px] font-black uppercase">Completata</SelectItem>
                              <SelectItem value="suspended" className="text-[10px] font-black uppercase">Sospensioni</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="text-destructive hover:bg-red-50 rounded-xl mt-4" onClick={() => handleColumnAction('delete', col)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  ))}
                </div>
                <Button variant="outline" className="w-full h-14 rounded-2xl border-dashed border-2 font-black uppercase text-[10px] gap-2 text-primary border-primary/20 hover:bg-primary/5" onClick={() => handleColumnAction('add')}>
                  <Plus className="h-5 w-5" /> Aggiungi Nuova Colonna
                </Button>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50">
              <Button onClick={() => setIsColumnModalOpen(false)} className="rounded-xl font-black px-12 h-14 bg-primary text-white shadow-lg shadow-primary/20">Salva Configurazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Pratica */}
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
              <Tabs defaultValue="management" className="flex-1 flex flex-col min-h-0">
                <div className="px-8 border-b bg-white">
                  <TabsList className="bg-transparent border-none p-0 h-14">
                    <TabsTrigger value="management" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Lavorazione Ufficio</TabsTrigger>
                    <TabsTrigger value="info" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Dettagli Tecnici</TabsTrigger>
                    <TabsTrigger value="preview" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Anteprima Documento</TabsTrigger>
                  </TabsList>
                </div>
                
                <TabsContent value="management" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                  <ScrollArea className="flex-1 p-10">
                    <div className="max-w-5xl mx-auto space-y-12">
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
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveCheckItem(selectedViewContract!.id, 'global', item.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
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
                                    <Button variant="ghost" size="sm" className="h-6 text-[8px] font-black uppercase text-primary p-0" onClick={() => { setTargetTemplateContractId(selectedViewContract!.id); setTargetTemplateItemIdx(idx); setIsTemplateModalOpen(true); }}><FolderPlus className="h-2.5 w-2.5 mr-1" /> Importa Template</Button>
                                  </div>
                                </div>
                              </div>
                              <Select value={item.status} onValueChange={(v) => {
                                if (v === 'suspended') { setTargetContractId(selectedViewContract!.id); setTargetItemIdx(idx); setIsSuspensionModalOpen(true); }
                                else { const next = JSON.parse(JSON.stringify(selectedViewContract!.items)); next[idx].status = v; updateJob(selectedViewContract!.id, { items: next }); }
                              }}>
                                <SelectTrigger className="h-9 w-40 text-[10px] font-black uppercase rounded-xl"><SelectValue /></SelectTrigger>
                                <SelectContent><SelectItem value="pending">In attesa</SelectItem><SelectItem value="in_progress">In corso</SelectItem><SelectItem value="completed">Eseguito</SelectItem><SelectItem value="suspended">Sospeso</SelectItem></SelectContent>
                              </Select>
                            </div>
                            <div className="p-8 space-y-4">
                              <div className="flex gap-2 max-w-xl mb-4">
                                <Input placeholder="Nuovo compito tecnico..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedViewContract?.id}-${idx}`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedViewContract?.id}-${idx}`]: e.target.value })} />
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
                                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive opacity-0 group-hover/chk:opacity-100" onClick={() => handleRemoveCheckItem(selectedViewContract!.id, idx, chk.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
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
                  <ScrollArea className="flex-1">
                    <div className="p-10 max-w-4xl mx-auto space-y-10 pb-20">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><Building2 className="h-3 w-3" /> Anagrafica Cliente</h4>
                          <div>
                            <p className="font-black text-lg text-slate-800 uppercase">{selectedViewClient?.name}</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase">{selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p>
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline Pratica</h4>
                          <div className="grid grid-cols-1 gap-4">
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Data di Stipula</p><p className="font-bold text-xs">{selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p></div>
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Creato Da</p><p className="font-bold text-xs uppercase text-primary">{users.find(u=>u.id===selectedViewContract?.createdBy)?.name}</p></div>
                          </div>
                        </Card>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <div className="flex items-center justify-between border-b pb-2">
                            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><MessageSquare className="h-3 w-3" /> Note Comunicazioni Ufficio</h4>
                            {isAdminOrOffice && (
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-6 text-[8px] font-black uppercase text-primary gap-1"
                                onClick={handleSaveDetailNotes}
                                disabled={isSavingNotes}
                              >
                                {isSavingNotes ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                                Salva Note
                              </Button>
                            )}
                          </div>
                          <div className="space-y-4">
                            {isAdminOrOffice ? (
                              <Textarea 
                                className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner text-xs font-medium p-4"
                                value={detailOfficeNotes}
                                onChange={(e) => setDetailOfficeNotes(e.target.value)}
                                placeholder="Inserisci qui le comunicazioni per l'ufficio..."
                              />
                            ) : (
                              <div className="p-4 bg-slate-50 rounded-2xl border border-dashed text-xs font-medium text-slate-600 italic whitespace-pre-wrap">
                                {selectedViewContract?.officeNotes || "Nessuna nota aggiuntiva acquisita."}
                              </div>
                            )}

                            {selectedViewContract?.integrations && selectedViewContract.integrations.length > 0 && (
                              <div className="space-y-3 mt-4">
                                <p className="text-[9px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2">
                                  <RefreshCw className="h-3 w-3" /> Integrazioni Consulente
                                </p>
                                {selectedViewContract.integrations.map((int: IntegrationEntry) => (
                                  <div key={int.id} className="p-4 bg-blue-50/30 rounded-2xl border border-blue-100/50 space-y-2 group/int">
                                    <div className="flex justify-between items-center">
                                      <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-black text-blue-700 uppercase">{int.authorName}</span>
                                        <span className="text-[8px] font-bold text-slate-400">{int.createdAt}</span>
                                      </div>
                                      {isAdminOrOffice && (
                                        <div className="flex gap-1 opacity-0 group-hover/int:opacity-100 transition-opacity">
                                          <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-6 w-6 text-blue-600 hover:bg-blue-100"
                                            onClick={() => { setEditingIntegrationId(int.id); setEditIntegrationMessage(int.message); }}
                                          >
                                            <Edit2 className="h-3 w-3" />
                                          </Button>
                                          <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-6 w-6 text-destructive hover:bg-red-100"
                                            onClick={() => handleDeleteIntegration(int.id)}
                                          >
                                            <Trash2 className="h-3 w-3" />
                                          </Button>
                                        </div>
                                      )}
                                    </div>
                                    {editingIntegrationId === int.id ? (
                                      <div className="space-y-2 pt-1 animate-in fade-in slide-in-from-top-1">
                                        <Textarea 
                                          className="min-h-[80px] text-xs bg-white"
                                          value={editIntegrationMessage}
                                          onChange={e => setEditIntegrationMessage(e.target.value)}
                                        />
                                        <div className="flex justify-end gap-2">
                                          <Button variant="ghost" size="sm" className="h-7 text-[9px] uppercase font-bold" onClick={() => setEditingIntegrationId(null)}>Annulla</Button>
                                          <Button size="sm" className="h-7 text-[9px] uppercase font-black" onClick={() => handleUpdateIntegration(int.id)}>Salva</Button>
                                        </div>
                                      </div>
                                    ) : (
                                      <p className="text-xs font-medium text-slate-700 italic">"{int.message}"</p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                            
                            {selectedViewContract?.resolutions && selectedViewContract.resolutions.length > 0 && (
                              <div className="space-y-3 mt-4">
                                <p className="text-[9px] font-black uppercase text-green-700 tracking-widest flex items-center gap-2">
                                  <PlayCircle className="h-3 w-3" /> Risoluzioni Sospensioni
                                </p>
                                {selectedViewContract.resolutions.map((res: ResolutionEntry) => (
                                  <div key={res.id} className="p-4 bg-green-50/30 rounded-2xl border border-green-100/50 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[10px] font-black text-green-700 uppercase">{res.authorName}</span>
                                      <span className="text-[8px] font-bold text-slate-400">{res.createdAt}</span>
                                    </div>
                                    <p className="text-xs font-medium text-slate-700 italic">"{res.message}"</p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <div className="flex items-center justify-between border-b pb-2">
                            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><Paperclip className="h-3 w-3" /> Documenti Allegati</h4>
                            {isAdminOrOffice && (
                              <>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="h-6 rounded-lg font-black text-[8px] uppercase gap-1 border-primary text-primary"
                                  onClick={() => detailAttachmentInputRef.current?.click()}
                                  disabled={isUploadingAttachment}
                                >
                                  {isUploadingAttachment ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <Upload className="h-2.5 w-2.5" />}
                                  Aggiungi
                                </Button>
                                <input type="file" className="hidden" ref={detailAttachmentInputRef} onChange={handleUploadDetailAttachment} />
                              </>
                            )}
                          </div>
                          <div className="space-y-6">
                            <div className="space-y-2">
                              {selectedViewContract?.attachments && selectedViewContract.attachments.length > 0 ? (
                                selectedViewContract.attachments.map((file: any, i: number) => (
                                  <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors group">
                                    <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => file.url && window.open(file.url, '_blank')}>
                                      <div className="p-2 bg-white rounded-lg border text-primary shadow-sm">
                                        <FileText className="h-4 w-4" />
                                      </div>
                                      <div className="flex flex-col">
                                        <span className="text-xs font-bold text-slate-700 truncate max-w-[180px]">{file.name}</span>
                                        <span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span>
                                      </div>
                                    </div>
                                    <div className="flex gap-1">
                                      <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => file.url && window.open(file.url, '_blank')}><Download className="h-4 w-4" /></Button>
                                      {isAdminOrOffice && (
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => handleRemoveDetailAttachment(i)}><Trash2 className="h-4 w-4" /></Button>
                                      )}
                                    </div>
                                  </div>
                                ))
                              ) : (
                                <p className="text-[10px] italic text-muted-foreground text-center py-4">Nessun allegato presente.</p>
                              )}
                            </div>

                            {selectedViewContract?.integrations?.some((int: IntegrationEntry) => int.attachments && int.attachments.length > 0) && (
                              <div className="space-y-3 mt-4">
                                <p className="text-[9px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2">
                                  <RefreshCw className="h-3 w-3" /> Documenti Integrativi
                                </p>
                                <div className="space-y-2">
                                  {selectedViewContract.integrations.flatMap((int: IntegrationEntry) => (int.attachments || []).map(file => ({ ...file, integrationId: int.id, createdAt: int.createdAt }))).map((file: any, i: number) => (
                                    <div key={i} className="flex items-center justify-between p-3 bg-blue-50/30 rounded-xl hover:bg-blue-100/30 transition-colors group">
                                      <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => window.open(file.url, '_blank')}>
                                        <div className="p-2 bg-white rounded-lg border text-blue-600 shadow-sm">
                                          <FileText className="h-4 w-4" />
                                        </div>
                                        <div className="flex flex-col">
                                          <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span>
                                          <span className="text-[9px] font-black text-slate-400 uppercase">Aggiunto il {file.createdAt}</span>
                                        </div>
                                      </div>
                                      <div className="flex gap-1">
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => window.open(file.url, '_blank')}><Download className="h-4 w-4" /></Button>
                                        {isAdminOrOffice && (
                                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => handleDeleteIntegrationAttachment(file.integrationId, file.url)}><Trash2 className="h-4 w-4" /></Button>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {selectedViewContract?.resolutions?.some((res: ResolutionEntry) => res.files && res.files.length > 0) && (
                              <div className="space-y-3 mt-4">
                                <p className="text-[9px] font-black uppercase text-green-700 tracking-widest flex items-center gap-2">
                                  <PlayCircle className="h-3 w-3" /> Documenti post-sospensione
                                </p>
                                <div className="space-y-2">
                                  {selectedViewContract.resolutions.flatMap((res: ResolutionEntry) => res.files).map((file: any, i: number) => (
                                    <div key={i} className="flex items-center justify-between p-3 bg-green-50/30 rounded-xl hover:bg-green-100/30 transition-colors group cursor-pointer" onClick={() => window.open(file.url, '_blank')}>
                                      <div className="flex items-center gap-3">
                                        <div className="p-2 bg-white rounded-lg border text-green-700 shadow-sm">
                                          <FileText className="h-4 w-4" />
                                        </div>
                                        <div className="flex flex-col">
                                          <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span>
                                          <span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span>
                                        </div>
                                      </div>
                                      <Download className="h-4 w-4 text-slate-400 group-hover:text-green-700" />
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </Card>
                      </div>

                      <div className="space-y-6">
                        <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 px-2"><Layers className="h-4 w-4 text-primary" /> Prestazioni e Partecipanti</h4>
                        {selectedViewContract?.items?.map((item: ContractLineItem, idx: number) => (
                          <Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden">
                            <div className="p-6 bg-slate-50/50 flex items-center justify-between border-b">
                              <div><p className="font-black text-sm text-slate-800 uppercase">{item.name}</p><p className="text-[9px] font-bold text-muted-foreground uppercase">Quantità: {item.qty} • Prezzo: €{item.price.toLocaleString('it-IT')}</p></div>
                              <Badge variant="outline" className="font-black text-[9px] uppercase">{item.status}</Badge>
                            </div>
                            {item.trainees && item.trainees.length > 0 && (
                              <div className="p-6 space-y-4">
                                <p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Elenco Corsisti ({item.trainees.length})</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {item.trainees.map((t: TraineeInfo, tIdx: number) => (
                                    <div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-1 border border-slate-100">
                                      <div className="flex items-center justify-between"><span className="font-black text-xs text-slate-700 uppercase">{t.name}</span>{t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}</div>
                                      <div className="grid grid-cols-2 gap-2 text-[9px] font-bold text-slate-500 uppercase"><span>Mansione: {t.jobRole || 'N/D'}</span><span className="text-right">{t.birthPlace}, {t.birthDate ? format(parseISO(t.birthDate), 'dd-MM-yyyy') : '—'}</span></div>
                                      <div className="pt-1 mt-1 border-t border-slate-200 flex items-center gap-3">{t.email && <span className="text-[9px] flex items-center gap-1 lowercase"><Mail className="h-2.5 w-2.5" /> {t.email}</span>}{t.phone && <span className="text-[9px] flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {t.phone}</span>}</div>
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
                                  <p className="text-[10px] font-medium text-slate-500 mt-1">{companySettings.name}</p>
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
                                  <TableHead className="font-black text-[9px] uppercase text-center text-slate-700">Quantità</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-right text-slate-700">Prezzo Un.</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-right text-slate-700 pr-6">Totale Riga</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {selectedViewContract?.items?.map((item: ContractLineItem, idx: number) => {
                                  const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                                  const billableQty = item.trainees && item.trainees.length > 0 
                                    ? item.trainees.filter(t => !t.isFree).length 
                                    : item.qty;
                                  return (
                                    <TableRow key={idx} className="border-b border-slate-100" style={{ pageBreakInside: 'avoid' }}>
                                      <TableCell className="py-4">
                                        <p className="font-black text-[11px] uppercase text-slate-800 leading-tight mb-1">{item.name}</p>
                                        <p className="text-[8px] text-primary font-bold uppercase">{serviceInfo?.category} • {serviceInfo?.subcategory}</p>
                                      </TableCell>
                                      <TableCell className="text-center font-bold text-xs">{item.qty}</TableCell>
                                      <TableCell className="text-right font-medium text-xs">€{item.price.toLocaleString('it-IT')}</TableCell>
                                      <TableCell className="text-right font-black text-primary text-xs pr-6">€{(item.price * billableQty).toLocaleString('it-IT')}</TableCell>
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
                                  <p className="text-xs font-mono font-bold text-primary">{companySettings.iban}</p>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="space-y-2 bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-inner h-fit self-end">
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                              <span>Totale Servizi (Imponibile)</span>
                              <span>€{selectedViewContract?.value?.toLocaleString('it-IT')}</span>
                            </div>
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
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

                        <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200" style={{ pageBreakInside: 'avoid' }}>
                          <div className="flex-1">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest text-center">Il Committente (Sottoscrizione Digitale)</p>
                            {selectedViewContract?.signature?.data && <img src={selectedViewContract.signature.data} alt="Firma" className="h-16 object-contain" />}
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
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end">
              <Button variant="outline" className="font-black rounded-2xl px-10 h-12 uppercase text-[10px] tracking-widest" onClick={() => setViewingContractId(null)}>Chiudi Dettaglio</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isTemplateModalOpen} onOpenChange={setIsTemplateModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <DialogTitle className="text-2xl font-black uppercase flex items-center gap-3"><ListTodo className="h-8 w-8 text-primary" /> Seleziona Template</DialogTitle>
              <DialogDescription className="font-bold text-[10px] uppercase text-primary">Scegli una checklist predefinita da importare</DialogDescription>
            </DialogHeader>
            <div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto">
              {checklistTemplates.map(tpl => (
                <Card key={tpl.id} className="p-5 rounded-2xl border-2 border-transparent bg-slate-50/50 hover:bg-white hover:border-primary/20 hover:shadow-md transition-all cursor-pointer group" onClick={() => handleImportChecklistTemplate(tpl)}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-black uppercase text-sm text-slate-800">{tpl.name}</h4>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">{tpl.items.length} voci incluse</p>
                    </div>
                    <Plus className="h-5 w-5 text-slate-300 group-hover:text-primary transition-colors" />
                  </div>
                </Card>
              ))}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50">
              <Button variant="ghost" onClick={() => setIsTemplateModalOpen(false)} className="font-black">Annulla</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isSuspensionModalOpen} onOpenChange={setIsSuspensionModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 bg-amber-50 border-b border-amber-100">
              <div className="flex items-center gap-4"><div className="p-3 bg-amber-100 text-amber-600 rounded-2xl shadow-sm"><AlertTriangle className="h-8 w-8" /></div><div><DialogTitle className="text-xl font-black text-amber-900">Blocco Lavorazione</DialogTitle></div></div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Descrivi l'impedimento tecnico *</Label>
                <Textarea placeholder="Indica il motivo..." className="min-h-[150px] rounded-2xl border-slate-200 bg-slate-50 font-medium" value={suspensionData} onChange={e=>setSuspensionReason(e.target.value)} />
              </div>
            </div>
            <DialogFooter className="p-8 bg-slate-50 border-t flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={()=>{setIsSuspensionModalOpen(false); setTargetContractId(null);}} className="font-black">Annulla</Button>
              <Button onClick={handleConfirmSuspension} disabled={!suspensionData.trim()} className="bg-amber-600 hover:bg-amber-700 text-white font-black px-10 rounded-xl shadow-lg h-12">Invia Segnalazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}

```
- tailwind.config.ts:
```ts
import type {Config} from 'tailwindcss';

export default {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        body: ['Inter', 'sans-serif'],
        headline: ['PT Sans', 'sans-serif'],
        code: ['monospace'],
      },
      colors: {
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        chart: {
          '1': 'hsl(var(--chart-1))',
          '2': 'hsl(var(--chart-2))',
          '3': 'hsl(var(--chart-3))',
          '4': 'hsl(var(--chart-4))',
          '5': 'hsl(var(--chart-5))',
        },
        sidebar: {
          DEFAULT: 'hsl(var(--sidebar-background))',
          foreground: 'hsl(var(--sidebar-foreground))',
          primary: 'hsl(var(--sidebar-primary))',
          'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
          accent: 'hsl(var(--sidebar-accent))',
          'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
          border: 'hsl(var(--sidebar-border))',
          ring: 'hsl(var(--sidebar-ring))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      keyframes: {
        'accordion-down': {
          from: {
            height: '0',
          },
          to: {
            height: 'var(--radix-accordion-content-height)',
          },
        },
        'accordion-up': {
          from: {
            height: 'var(--radix-accordion-content-height)',
          },
          to: {
            height: '0',
          },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
} satisfies Config;
```
- tsconfig.json:
```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}

```
- src/firebase/storage-utils.ts:
```ts
import { ref, uploadBytes, getDownloadURL, deleteObject, FirebaseStorage } from "firebase/storage";

/**
 * Carica un file su Firebase Storage.
 * @param storage Istanza di FirebaseStorage
 * @param file Il file da caricare
 * @param path Il percorso di destinazione (es. 'clients/123/doc.pdf')
 * @returns L'URL pubblico del file caricato
 */
export async function uploadFileToStorage(storage: FirebaseStorage, file: File, path: string): Promise<string> {
  const storageRef = ref(storage, path);
  const snapshot = await uploadBytes(storageRef, file);
  const downloadURL = await getDownloadURL(snapshot.ref);
  return downloadURL;
}

/**
 * Rimuove un file da Firebase Storage dato il suo URL.
 * @param storage Istanza di FirebaseStorage
 * @param url L'URL pubblico del file
 */
export async function deleteFileFromStorage(storage: FirebaseStorage, url: string): Promise<void> {
  try {
    // Non possiamo cancellare file che non sono su Firebase Storage (es. placeholder o base4 legacy)
    if (!url.includes('firebasestorage.googleapis.com')) return;
    
    const fileRef = ref(storage, url);
    await deleteObject(fileRef);
  } catch (error) {
    console.error("Errore durante la cancellazione del file da Storage:", error);
  }
}

```
- src/lib/storage-utils.ts:
```ts
import { ref, uploadBytes, getDownloadURL, deleteObject, FirebaseStorage } from "firebase/storage";

/**
 * Carica un file su Firebase Storage.
 * @param storage Istanza di FirebaseStorage
 * @param file Il file da caricare
 * @param path Il percorso di destinazione (es. 'clients/123/doc.pdf')
 * @returns L'URL pubblico del file caricato
 */
export async function uploadFileToStorage(storage: FirebaseStorage, file: File, path: string): Promise<string> {
  const storageRef = ref(storage, path);
  const snapshot = await uploadBytes(storageRef, file);
  const downloadURL = await getDownloadURL(snapshot.ref);
  return downloadURL;
}

/**
 * Rimuove un file da Firebase Storage dato il suo URL.
 * @param storage Istanza di FirebaseStorage
 * @param url L'URL pubblico del file
 */
export async function deleteFileFromStorage(storage: FirebaseStorage, url: string): Promise<void> {
  try {
    // Non possiamo cancellare file che non sono su Firebase Storage (es. placeholder o base64 legacy)
    if (!url.includes('firebasestorage.googleapis.com')) return;
    
    const fileRef = ref(storage, url);
    await deleteObject(fileRef);
  } catch (error) {
    console.error("Errore durante la cancellazione del file da Storage:", error);
  }
}

```
- src/app/contracts/wizard/page.tsx:
```tsx
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  Check, 
  Trash2, 
  Upload, 
  Building2, 
  Briefcase, 
  X, 
  Loader2, 
  FileText, 
  Paperclip, 
  ChevronRight, 
  CheckCircle2, 
  Mail,
  ChevronLeft,
  Users,
  Phone,
  MessageSquare,
  Euro,
  UserPlus,
  Percent,
  Import,
  Save,
  PenTool,
  Scan,
  RefreshCw,
  Link2,
  Layers,
  FileSpreadsheet,
  StickyNote,
  Copy,
  PlusCircle,
  ArrowRight,
  ArrowLeft
} from "lucide-react";
import { useState, useEffect, useMemo, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, addMonths } from "date-fns";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Contract, Client, TraineeInfo, Service, Installment } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useQuotes } from "@/lib/contexts/QuotesContext";
import { useUser, useStorage } from "@/firebase";
import { cn } from "@/lib/utils";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { uploadFileToStorage } from "@/lib/storage-utils";
import ClientForm from "@/components/clients/ClientForm";
import * as XLSX from 'xlsx';
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { sendOtpEmail } from "@/app/lib/mail-actions";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

function addWorkingDays(date: Date, days: number): Date {
  let result = new Date(date);
  let added = 0;
  while (added < days) {
    result.setDate(result.getDate() + 1);
    if (result.getDay() !== 0 && result.getDay() !== 6) {
      added++;
    }
  }
  return result;
}

function WizardContent() {
  const { jobs: allJobs, addJob, updateJob } = useJobs();
  const { clients: allClients, addClient } = useClients();
  const { users: allUsers } = useUsers();
  const { quotes } = useQuotes();
  const { services: catalogServices, categories, mailSettings } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [isMounted, setIsMounted] = useState(false);
  const [wizardStep, setStep] = useState(1);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  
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
    installmentsCount: 1,
    globalAssignedToIds: [],
    attachments: [],
    officeNotes: "",
    technicalDeadline: format(addWorkingDays(new Date(), 15), 'yyyy-MM-dd')
  });

  // Files & Trainees
  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const traineeExcelInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [isScanningTrainees, setIsScanningTrainees] = useState(false);
  const [targetTraineeItemIdx, setTargetTraineeItemIdx] = useState<number | null>(null);

  // Signature
  const [signatureMethod, setSignatureMethod] = useState<'grafica' | 'otp' | 'email_otp'>('grafica');
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [randomOtp, setRandomOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [isSendingMail, setIsSendingMail] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Copy Trainees
  const [isTraineeSelectionModalOpen, setIsTraineeSelectionModalOpen] = useState(false);
  const [targetSelectionItemIdx, setTargetSelectionItemIdx] = useState<number | null>(null);
  const [selectedTraineesForImport, setSelectedTraineesForImport] = useState<Array<{ source: string, trainee: TraineeInfo }>>([]);
  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({ name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false, trainingType: 'nuova' });
  const [editingTraineeId, setEditingTraineeId] = useState<{ itemIdx: number, traineeId: string } | null>(null);

  useEffect(() => {
    setIsMounted(true);
    const id = searchParams.get('id');
    if (id) {
      const existing = allJobs.find(j => j.id === id);
      if (existing) {
        setEditingJobId(id);
        setNewContractData({ ...existing });
        setClientCreationMode('existing');
      }
    }
  }, [searchParams, allJobs]);

  const currentUserProfile = useMemo(() => {
    if (!authUser || !allUsers.length) return null;
    return allUsers.find(u => u.id === authUser.uid) || allUsers.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, allUsers]);

  const financialSummary = useMemo(() => {
    const items = newContractData.items || [];
    const adjType = newContractData.adjustmentType || 'none';
    const adjPerc = newContractData.adjustmentPercentage || 0;
    const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);

    let totalTaxable = 0;
    let totalVat = 0;

    items.forEach(item => {
      const billableCount = (item.trainees && item.trainees.length > 0) 
        ? item.trainees.filter(t => !t.isFree).length 
        : item.qty;
      
      const itemBase = item.price * billableCount;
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
  }, [newContractData.items, newContractData.adjustmentType, newContractData.adjustmentPercentage]);

  const wizardInstallments = useMemo(() => {
    if (!newContractData.installmentsCount || newContractData.installmentsCount <= 1) return [];
    const residual = financialSummary.grandTotal - (newContractData.initialPayment || 0);
    const amountPerInst = parseFloat((residual / newContractData.installmentsCount).toFixed(2));
    const list: Installment[] = [];
    let currentStartDate = parseISO(newContractData.firstInstallmentDate || newContractData.startDate || format(new Date(), 'yyyy-MM-dd'));
    for (let i = 0; i < newContractData.installmentsCount; i++) {
      list.push({ 
        date: format(currentStartDate, 'dd-MM-yyyy'), 
        amount: i === newContractData.installmentsCount - 1 ? parseFloat((residual - (amountPerInst * (newContractData.installmentsCount - 1))).toFixed(2)) : amountPerInst, 
        paid: false 
      });
      currentStartDate = addMonths(currentStartDate, 1);
    }
    return list;
  }, [newContractData.installmentsCount, newContractData.initialPayment, financialSummary.grandTotal, newContractData.startDate, newContractData.firstInstallmentDate]);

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
          const ex = result.trainees[0];
          setTraineeForm({ ...traineeForm, name: ex.name || "", birthPlace: ex.birthPlace || "", birthDate: ex.birthDate || "", email: ex.email || traineeForm.email, phone: ex.phone || traineeForm.phone });
          toast({ title: "Dati Estratti" });
        }
      } catch (err) { toast({ title: "Errore Scansione", variant: "destructive" }); }
      finally { setIsScanningTrainees(false); }
    };
    reader.readAsDataURL(file);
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

  const handleSaveContract = async (status: 'active' | 'draft') => {
    if (!currentUserProfile) return;
    let targetClientId = newContractData.clientId;
    if (clientCreationMode === 'manual' && !editingJobId) {
      const newId = `CLI-${Date.now()}`;
      const clientPayload: Client = { ...newClientData, id: newId, assignedUserIds: [currentUserProfile.id], createdAt: new Date().toISOString(), contractIds: [], documents: [], orgChart: [], isArchived: false, isLegalSameAsOperating: true, legalRepresentative: "" } as Client;
      await addClient(JSON.parse(JSON.stringify(clientPayload)));
      targetClientId = newId;
    }

    let finalSignature: any = null;
    if (status === 'active') {
      if (signatureMethod === 'grafica' && hasSignature) finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL('image/png') };
      else if ((signatureMethod === 'otp' || signatureMethod === 'email_otp') && enteredOtp === randomOtp) finalSignature = { method: signatureMethod, otpDetails: { code: randomOtp, timestamp: new Date().toISOString() } };
    }
    
    const uniqueId = editingJobId || `PRT-${format(new Date(), 'yyyyMMdd-HHmmss')}`;
    const finalContract: Contract = { ...newContractData, id: uniqueId, clientId: targetClientId!, status, value: financialSummary.taxable, createdBy: newContractData.createdBy || currentUserProfile.id, paymentStatus: status === 'draft' ? 'non_saldato' : ((newContractData.initialPayment || 0) >= financialSummary.grandTotal - 0.01 ? 'saldato' : (wizardInstallments.length > 0 ? 'pagamento_rateale' : 'da_incassare')), installments: wizardInstallments, signature: finalSignature || newContractData.signature || null } as Contract;
    
    if (editingJobId) updateJob(editingJobId, JSON.parse(JSON.stringify(finalContract)));
    else {
      addJob(JSON.parse(JSON.stringify(finalContract)));
      if (status === 'active') addNotification({ title: "Nuova Pratica Acquisita", message: `Nuovo contratto ${uniqueId} acquisito per ${newContractData.clientName || 'N/D'}.`, type: 'system', metadata: { contractId: uniqueId, clientName: newContractData.clientName } });
    }
    
    toast({ title: status === 'active' ? "Contratto Acquisito" : "Bozza Salvata" });
    router.push('/contracts');
  };

  const handleNextStep = () => {
    if (wizardStep === 1) {
      if (clientCreationMode === 'existing' && !newContractData.clientId) { toast({ title: "Attenzione", description: "Seleziona un cliente.", variant: "destructive" }); return; }
      if (clientCreationMode === 'manual' && (!newClientData.name || !newClientData.vatNumber)) { toast({ title: "Attenzione", description: "Dati cliente incompleti.", variant: "destructive" }); return; }
    }
    if (wizardStep === 2 && (!newContractData.items || newContractData.items.length === 0)) { toast({ title: "Attenzione", description: "Seleziona almeno un servizio.", variant: "destructive" }); return; }
    setStep(prev => prev + 1);
  };

  const startDrawing = (e: any) => { setIsDrawing(true); draw(e); };
  const stopDrawing = () => { setIsDrawing(false); };
  const draw = (e: any) => {
    if (!isDrawing || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#000';
    ctx.lineTo(x, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); setHasSignature(true);
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout fullWidth>
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
          <div className="flex items-center gap-6">
            <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-slate-50" onClick={() => router.push('/contracts')}><ArrowLeft className="h-6 w-6" /></Button>
            <div>
              <h1 className="text-3xl font-black tracking-tighter uppercase">{editingJobId ? 'Modifica Pratica' : 'Emissione Pratica'}</h1>
              <div className="flex items-center gap-4 mt-1">
                <Badge className="bg-primary/5 text-primary border-primary/20 font-black uppercase text-[10px]">Step {wizardStep} di 6</Badge>
                <div className="flex gap-1.5">{[1,2,3,4,5,6].map(s => (<div key={s} className={cn("h-1.5 w-8 rounded-full transition-all duration-500", s <= wizardStep ? "bg-primary" : "bg-slate-100")} />))}</div>
              </div>
            </div>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="rounded-xl h-12 px-6 font-bold gap-2" onClick={() => handleSaveContract('draft')}><Save className="h-4 w-4" /> Salva Bozza</Button>
            <Button className="rounded-xl h-12 px-10 font-black shadow-lg shadow-primary/20 gap-2" onClick={() => wizardStep < 6 ? handleNextStep() : handleSaveContract('active')} disabled={wizardStep === 6 && (signatureMethod === 'grafica' ? !hasSignature : enteredOtp !== randomOtp)}>
              {wizardStep < 6 ? "Prosegui" : "Acquisisci Contratto"} {wizardStep < 6 ? <ArrowRight className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
            </Button>
          </div>
        </header>

        <main className="min-h-[60vh]">
          {wizardStep === 1 && (
            <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4">
              <RadioGroup value={clientCreationMode} onValueChange={(v:any)=>setClientCreationMode(v)} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className={cn("p-8 cursor-pointer border-2 transition-all shadow-sm rounded-[2.5rem]", clientCreationMode === 'existing' ? "border-primary bg-primary/5" : "bg-white border-transparent")} onClick={()=>setClientCreationMode('existing')}>
                  <div className="flex flex-col items-center gap-4 text-center"><div className={cn("p-4 rounded-2xl", clientCreationMode === 'existing' ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><Building2 className="h-8 w-8" /></div><div><Label className="font-black uppercase text-sm cursor-pointer">Cliente Esistente</Label><p className="text-[10px] text-muted-foreground font-medium uppercase mt-1">Seleziona dall'anagrafica</p></div></div>
                </Card>
                <Card className={cn("p-8 cursor-pointer border-2 transition-all shadow-sm rounded-[2.5rem]", clientCreationMode === 'manual' ? "border-primary bg-primary/5" : "bg-white border-transparent")} onClick={()=>setClientCreationMode('manual')}>
                  <div className="flex flex-col items-center gap-4 text-center"><div className={cn("p-4 rounded-2xl", clientCreationMode === 'manual' ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><UserPlus className="h-8 w-8" /></div><div><Label className="font-black uppercase text-sm cursor-pointer">Nuovo Cliente</Label><p className="text-[10px] text-muted-foreground font-medium uppercase mt-1">Registra nuovo prospect</p></div></div>
                </Card>
              </RadioGroup>
              {clientCreationMode === 'existing' && (
                <div className="space-y-6">
                  <div className="relative"><Search className="absolute left-5 top-1/2 -translate-y-1/2 h-6 w-6 text-slate-400" /><Input placeholder="Cerca cliente per ragione sociale o P.IVA..." className="h-16 pl-14 rounded-[1.5rem] bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e=>setClientSearch(e.target.value)} /></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{allClients.filter(c => !c.isArchived && c.name.toLowerCase().includes(clientSearch.toLowerCase())).slice(0, 8).map(c => (
                    <Card key={c.id} className={cn("p-6 border-2 cursor-pointer transition-all flex items-center justify-between rounded-[1.5rem]", newContractData.clientId === c.id ? "border-primary bg-primary/5" : "bg-white border-transparent shadow-sm")} onClick={()=>setNewContractData({...newContractData, clientId: c.id, clientName: c.name})}>
                      <div><p className="font-black uppercase text-slate-800">{c.name}</p><p className="text-[10px] font-bold text-slate-500 uppercase">{c.address}, {c.city}</p></div>
                      {newContractData.clientId === c.id && <CheckCircle2 className="h-6 w-6 text-primary" />}
                    </Card>
                  ))}</div>
                </div>
              )}
              {clientCreationMode === 'manual' && (<Card className="p-10 rounded-[2.5rem] bg-white border-none shadow-xl"><ClientForm formData={newClientData} setFormData={setNewClientData} hideAssignment /></Card>)}
            </div>
          )}

          {wizardStep === 2 && (
            <div className="flex h-[70vh] bg-white rounded-[2.5rem] shadow-xl overflow-hidden animate-in fade-in">
              <div className="w-80 border-r bg-slate-50/50 p-8 space-y-6">
                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-1">Categorie Catalogo</Label>
                <ScrollArea className="h-full pr-4"><div className="space-y-1">
                  <Button variant={selectedWizardCategory === 'all' ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left" onClick={()=>{setSelectedWizardCategory('all'); setSelectedWizardSubcategory('all');}}>Tutte le categorie</Button>
                  {categories.map(cat => (<Button key={cat.id} variant={selectedWizardCategory === cat.name ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left" onClick={()=>{setSelectedWizardCategory(cat.name); setSelectedWizardSubcategory('all');}}>{cat.name}</Button>))}
                </div></ScrollArea>
              </div>
              <div className="flex-1 flex flex-col min-h-0">
                <div className="p-8 border-b space-y-6">
                  <div className="relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" /><Input placeholder="Cerca prestazione nel catalogo Chemichal..." className="h-12 pl-12 rounded-2xl bg-slate-50 border-none shadow-inner font-bold" value={serviceSearch} onChange={e=>setServiceSearch(e.target.value)} /></div>
                  {selectedWizardCategory !== 'all' && (
                    <div className="flex flex-wrap gap-2">
                      <Button variant={selectedWizardSubcategory === 'all' ? 'default' : 'outline'} size="sm" className="h-8 rounded-full text-[9px] font-black uppercase" onClick={()=>setSelectedWizardSubcategory('all')}>Tutte</Button>
                      {categories.find(c=>c.name===selectedWizardCategory)?.subcategories.map(sub=>(<Button key={sub} variant={selectedWizardSubcategory === sub ? 'default' : 'outline'} size="sm" className="h-8 rounded-full text-[9px] font-black uppercase" onClick={()=>setSelectedWizardSubcategory(sub)}>{sub}</Button>))}
                    </div>
                  )}
                </div>
                <ScrollArea className="flex-1 p-8"><div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {catalogServices.filter(s => (selectedWizardCategory === 'all' || s.category === selectedWizardCategory) && (selectedWizardSubcategory === 'all' || s.subcategory === selectedWizardSubcategory) && s.name.toLowerCase().includes(serviceSearch.toLowerCase())).map(service => (
                    <Card key={service.id} className={cn("p-6 cursor-pointer border-2 transition-all hover:shadow-md rounded-[1.5rem]", newContractData.items?.some(i=>i.serviceId===service.id) ? "border-primary bg-primary/5" : "bg-white border-transparent shadow-sm")} onClick={()=>{
                      const items = newContractData.items || [];
                      if (items.some(i=>i.serviceId===service.id)) setNewContractData({...newContractData, items: items.filter(i=>i.serviceId!==service.id)});
                      else setNewContractData({...newContractData, items: [...items, { serviceId: service.id, name: service.name, qty: 1, price: service.price, taxRate: 22, status: 'pending', trainingType: 'nuova', trainees: [] }]});
                    }}><div className="flex justify-between items-center"><div className="space-y-1"><p className="font-black uppercase text-xs text-slate-800 leading-tight">{service.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{service.category} • €{service.price.toLocaleString('it-IT')}</p></div>{newContractData.items?.some(i=>i.serviceId===service.id) ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <ChevronRight className="h-4 w-4 text-slate-300" />}</div></Card>
                  ))}
                </div></ScrollArea>
              </div>
            </div>
          )}

          {wizardStep === 3 && (
            <div className="space-y-6 animate-in fade-in">
              {newContractData.items?.map((item, idx) => {
                const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                const isFormazione = serviceInfo?.type === 'formazione' || item.name.toLowerCase().includes('corso');
                return (
                  <Card key={idx} className="p-8 bg-white border-none shadow-xl rounded-[2.5rem] flex flex-col gap-8 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-2 h-full bg-primary" />
                    <div className="flex flex-col md:flex-row items-center justify-between gap-8">
                      <div className="flex-1"><p className="font-black uppercase text-xl text-slate-800 leading-tight">{item.name}</p><Badge variant="outline" className="mt-2 bg-primary/5 text-primary border-primary/10 text-[9px] font-black uppercase px-3">{serviceInfo?.category || 'Altro'}</Badge></div>
                      <div className="flex items-center gap-10">
                        <div className="space-y-2 text-center"><Label className="text-[10px] font-black uppercase text-slate-400">Quantità</Label><Input type="number" min={1} className="w-24 h-12 text-center font-black rounded-xl bg-slate-50 border-none shadow-inner text-lg" value={item.qty} onChange={e=>{const next=[...(newContractData.items||[])]; next[idx].qty=parseInt(e.target.value)||1; setNewContractData({...newContractData, items:next});}} /></div>
                        <div className="space-y-2 text-right"><Label className="text-[10px] font-black uppercase text-slate-400">Prezzo Un. (€)</Label><div className="relative"><Euro className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" /><Input type="number" step="0.01" className="w-40 h-12 text-right font-black text-primary rounded-xl bg-slate-50 border-none shadow-inner text-lg pl-10" value={item.price} onChange={e=>{const next=[...(newContractData.items||[])]; next[idx].price=parseFloat(e.target.value)||0; setNewContractData({...newContractData, items:next});}} /></div></div>
                        <div className="flex gap-2"><Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl text-primary hover:bg-primary/5" onClick={()=>handleDuplicateItem(idx)}><Copy className="h-6 w-6" /></Button><Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl text-destructive hover:bg-red-50" onClick={()=>setNewContractData({...newContractData, items: newContractData.items?.filter((_, i)=>i!==idx)})}><Trash2 className="h-6 w-6" /></Button></div>
                      </div>
                    </div>
                    {isFormazione && (
                      <div className="pt-8 border-t border-dashed space-y-8">
                        <div className="flex items-center justify-between"><h5 className="font-black uppercase text-sm text-primary flex items-center gap-3"><Users className="h-5 w-5" /> Gestione Partecipanti ({item.trainees?.length || 0})</h5><div className="flex gap-3"><Button variant="outline" size="sm" className="h-10 rounded-xl font-bold uppercase text-[10px] gap-2 border-green-600 text-green-600" onClick={()=>{setTargetTraineeItemIdx(idx); traineeExcelInputRef.current?.click();}}><FileSpreadsheet className="h-4 w-4" /> Importa Excel</Button><Button variant="outline" size="sm" className="h-10 rounded-xl font-bold uppercase text-[10px] gap-2 border-primary text-primary" onClick={()=>{setTargetTraineeItemIdx(idx); traineeFileInputRef.current?.click();}} disabled={isScanningTrainees}>{isScanningTrainees && targetTraineeItemIdx === idx ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scan className="h-4 w-4" />} AI Scan ID</Button></div></div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{item.trainees?.map((t, tIdx)=>(<div key={tIdx} className="p-4 bg-slate-50 rounded-2xl border flex items-center justify-between group hover:bg-white transition-all"><div className="min-w-0 pr-2"><p className="text-sm font-black uppercase truncate">{t.name}</p><p className="text-[9px] font-bold text-slate-400 uppercase">{t.jobRole} • {t.birthPlace}</p></div><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={()=>{const next=[...(newContractData.items||[])]; next[idx].trainees=next[idx].trainees?.filter((_,ti)=>ti!==tIdx); next[idx].qty=next[idx].trainees?.length||0; setNewContractData({...newContractData, items:next});}}><X className="h-4 w-4" /></Button></div>))}</div>
                        <div className="p-8 bg-slate-50/50 rounded-[2rem] border border-dashed border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-6">
                          <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Nominativo</Label><Input className="h-11 rounded-xl bg-white border-none shadow-sm font-bold" value={traineeForm.name} onChange={e=>setTraineeForm({...traineeForm, name:e.target.value})} /></div>
                          <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Mansione</Label><Input className="h-11 rounded-xl bg-white border-none shadow-sm font-bold" value={traineeForm.jobRole} onChange={e=>setTraineeForm({...traineeForm, jobRole:e.target.value})} /></div>
                          <div className="flex items-end"><Button className="w-full h-11 rounded-xl font-black uppercase text-[11px] gap-2 shadow-lg" onClick={()=>handleAddOrUpdateTrainee(idx)}><Plus className="h-4 w-4" /> Aggiungi Partecipante</Button></div>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}

          {wizardStep === 4 && (
            <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in">
              <Card className="p-10 rounded-[3rem] bg-white border-none shadow-2xl space-y-10">
                <div className="space-y-4"><Label className="text-sm font-black uppercase text-primary tracking-widest flex items-center gap-3"><StickyNote className="h-6 w-6" /> Note per l'Ufficio</Label><Textarea placeholder="Indica istruzioni particolari, modalità di consegna o altri dettagli operativi..." className="min-h-[200px] rounded-[1.5rem] border-none bg-slate-50 shadow-inner p-8 text-lg font-medium" value={newContractData.officeNotes || ""} onChange={e=>setNewContractData({...newContractData, officeNotes:e.target.value})} /></div>
                <Separator />
                <div className="space-y-6">
                  <div className="flex items-center justify-between"><Label className="text-sm font-black uppercase text-primary tracking-widest flex items-center gap-3"><Paperclip className="h-6 w-6" /> Allegati Pratica</Label><Button variant="outline" className="rounded-xl font-bold h-10 border-primary text-primary" onClick={()=>attachmentInputRef.current?.click()} disabled={isUploadingAttachment}>{isUploadingAttachment ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Carica Documenti</Button></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{newContractData.attachments?.map((f, i)=>(<div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border group transition-all hover:bg-white"><div className="flex items-center gap-3"><div className="p-2 bg-white rounded-lg border text-primary"><FileText className="h-5 w-5" /></div><div><p className="text-xs font-black text-slate-700 truncate max-w-[200px]">{f.name}</p><p className="text-[9px] font-bold text-slate-400">{f.size}</p></div></div><Button variant="ghost" size="icon" className="text-destructive" onClick={()=>setNewContractData({...newContractData, attachments: newContractData.attachments?.filter((_, idx)=>idx!==i)})}><Trash2 className="h-4 w-4" /></Button></div>))}</div>
                </div>
              </Card>
            </div>
          )}

          {wizardStep === 5 && (
            <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 animate-in fade-in">
              <Card className="p-10 rounded-[3rem] bg-white border-none shadow-2xl space-y-10">
                <div className="space-y-4"><h4 className="text-sm font-black uppercase text-primary tracking-widest border-b pb-2">Rettifiche ed Incasso</h4><RadioGroup value={newContractData.adjustmentType} onValueChange={(v:any)=>setNewContractData({...newContractData, adjustmentType:v})} className="grid grid-cols-3 gap-4">
                  <div className={cn("p-6 border-2 rounded-2xl cursor-pointer text-center font-black text-[10px] uppercase transition-all", newContractData.adjustmentType==='none' ? "bg-primary text-white border-primary shadow-lg" : "bg-slate-50")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'none', adjustmentPercentage:0})}>Nessuna</div>
                  <div className={cn("p-6 border-2 rounded-2xl cursor-pointer text-center font-black text-[10px] uppercase transition-all", newContractData.adjustmentType==='discount' ? "bg-green-600 text-white border-green-600 shadow-lg" : "bg-slate-50")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'discount'})}>Sconto %</div>
                  <div className={cn("p-6 border-2 rounded-2xl cursor-pointer text-center font-black text-[10px] uppercase transition-all", newContractData.adjustmentType==='surcharge' ? "bg-orange-600 text-white border-orange-600 shadow-lg" : "bg-slate-50")} onClick={()=>setNewContractData({...newContractData, adjustmentType:'surcharge'})}>Maggior. %</div>
                </RadioGroup></div>
                {newContractData.adjustmentType !== 'none' && (<div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Percentuale %</Label><Input type="number" className="h-14 rounded-2xl text-2xl font-black text-center border-none bg-slate-50 shadow-inner" value={newContractData.adjustmentPercentage} onChange={e=>setNewContractData({...newContractData, adjustmentPercentage:parseFloat(e.target.value)||0})} /></div>)}
                <div className="grid grid-cols-2 gap-6 pt-6 border-t"><div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary">Acconto Iniziale (€)</Label><Input type="number" className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-black text-lg text-primary" value={newContractData.initialPayment} onChange={e=>setNewContractData({...newContractData, initialPayment:parseFloat(e.target.value)||0})} /></div><div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Rate Residue</Label><Select value={newContractData.installmentsCount?.toString()} onValueChange={v=>setNewContractData({...newContractData, installmentsCount:parseInt(v)})}>
                  <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-black"><SelectValue /></SelectTrigger>
                  <SelectContent>{[1,2,3,4,5,6,7,8,9,10,12].map(n=>(<SelectItem key={n} value={n.toString()}>{n === 1 ? 'Saldo Unico' : `${n} Rate Mensili`}</SelectItem>))}</SelectContent>
                </Select></div></div>
              </Card>
              <div className="p-12 rounded-[3rem] bg-primary text-white shadow-2xl flex flex-col justify-center gap-10">
                <p className="text-[11px] font-black uppercase opacity-60 text-center tracking-[0.3em]">Proposta Economica Finale</p>
                <div className="space-y-8">
                  <div className="flex justify-between items-end border-b border-white/20 pb-6"><div><p className="text-[10px] font-bold uppercase opacity-60">Imponibile Rett.</p><p className="text-4xl font-black">€{financialSummary.taxable.toLocaleString('it-IT')}</p></div><div className="text-right"><p className="text-[10px] font-bold uppercase opacity-60">IVA</p><p className="text-4xl font-black">€{financialSummary.vat.toLocaleString('it-IT')}</p></div></div>
                  <div className="flex justify-between items-center"><p className="text-sm font-black uppercase tracking-widest">Totale Lordo</p><p className="text-6xl font-black tracking-tighter">€{financialSummary.grandTotal.toLocaleString('it-IT')}</p></div>
                  <div className="grid grid-cols-2 gap-8 pt-6 border-t border-white/10"><div><p className="text-[10px] font-black uppercase opacity-60">Incassato alla stipula</p><p className="text-2xl font-black text-green-300">€{newContractData.initialPayment?.toLocaleString('it-IT')}</p></div><div className="text-right"><p className="text-[10px] font-black uppercase opacity-60">Residuo da Rateizzare</p><p className="text-2xl font-black text-orange-300">€{(financialSummary.grandTotal - (newContractData.initialPayment || 0)).toLocaleString('it-IT')}</p></div></div>
                </div>
              </div>
            </div>
          )}

          {wizardStep === 6 && (
            <div className="max-w-2xl mx-auto space-y-10 text-center py-10 animate-in fade-in">
              <div className="inline-flex p-5 bg-primary/10 text-primary rounded-[2rem] shadow-sm"><PenTool className="h-12 w-12" /></div>
              <div className="space-y-2"><h3 className="text-3xl font-black uppercase tracking-tight text-slate-800">Sottoscrizione Digitale</h3><p className="text-muted-foreground font-medium">Scegli la modalità di acquisizione della firma per validare la pratica.</p></div>
              <Card className="p-10 rounded-[3rem] bg-white border-none shadow-2xl space-y-8">
                <Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}>
                  <TabsList className="grid grid-cols-3 bg-slate-100 p-1.5 rounded-2xl h-14"><TabsTrigger value="grafica" className="font-black text-[10px] uppercase h-11">Grafica</TabsTrigger><TabsTrigger value="otp" className="font-black text-[10px] uppercase h-11">WhatsApp</TabsTrigger><TabsTrigger value="email_otp" className="font-black text-[10px] uppercase h-11">Email</TabsTrigger></TabsList>
                </Tabs>
                {signatureMethod === 'grafica' ? (
                  <div className="space-y-6 flex flex-col items-center">
                    <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] w-full h-[300px] overflow-hidden shadow-inner relative"><canvas ref={canvasRef} width={600} height={300} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onMouseLeave={stopDrawing} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={stopDrawing} className="w-full h-full cursor-crosshair touch-none" /><div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-[9px] font-black uppercase text-slate-300 pointer-events-none tracking-widest">Firma qui il documento</div></div>
                    <Button variant="ghost" className="text-destructive font-black uppercase text-[10px]" onClick={()=>{const ctx=canvasRef.current?.getContext('2d'); ctx?.clearRect(0,0,600,300); setHasSignature(false);}}>Pulisci Area Firma</Button>
                  </div>
                ) : (
                  <div className="space-y-8">
                    {!otpSent ? (<Button className="w-full h-16 bg-primary text-white font-black rounded-2xl shadow-xl shadow-primary/20 text-lg uppercase gap-3" onClick={async ()=>{
                      const client = allClients.find(c=>c.id===newContractData.clientId);
                      const target = signatureMethod === 'otp' ? (client?.phone || newClientData.phone) : (client?.email || newClientData.email);
                      if (!target) { toast({ title: "Attenzione", description: "Recapito mancante per invio OTP.", variant: "destructive" }); return; }
                      const code = Math.floor(100000 + Math.random() * 900000).toString();
                      setRandomOtp(code); setOtpSent(true);
                      const msg = `gentile cliente il codice per la validazione della lavorazione contratto é: ${code} . lo comunichi al proprio consulente per validare l'accettazione.`;
                      if (signatureMethod === 'otp') window.open(`https://wa.me/${target.replace(/\s+/g,'')}?text=${encodeURIComponent(msg)}`, '_blank');
                      else {
                        if (mailSettings?.enabled) { setIsSendingMail(true); try { await sendOtpEmail(mailSettings, target, code, 'contratto'); toast({title:"Email Inviata"}); } catch (e) { window.location.href=`mailto:${target}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`; } finally { setIsSendingMail(false); } }
                        else window.location.href=`mailto:${target}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`;
                      }
                    }} disabled={isSendingMail}>{isSendingMail ? <Loader2 className="h-6 w-6 animate-spin" /> : <Send className="h-6 w-6" />} Invia Codice di Validazione</Button>) : (
                      <div className="space-y-6"><Label className="text-[11px] font-black uppercase text-slate-400 tracking-widest">Inserisci il codice ricevuto dal cliente</Label><Input placeholder="••••••" maxLength={6} className="h-20 text-center text-5xl font-black rounded-3xl tracking-[0.5em] bg-slate-50 border-none shadow-inner text-primary" value={enteredOtp} onChange={e=>setEnteredOtp(e.target.value)} />{enteredOtp === randomOtp && <p className="text-green-600 font-black text-sm uppercase flex items-center justify-center gap-2 animate-in zoom-in"><CheckCircle2 className="h-5 w-5" /> Codice Validato Correttamente</p>}<Button variant="link" className="font-bold text-[10px] uppercase text-slate-400" onClick={()=>setOtpSent(false)}>Invia un nuovo codice</Button></div>
                    )}
                  </div>
                )}
              </Card>
            </div>
          )}
        </main>

        <footer className="h-20" /> {/* Spacer */}
        
        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*,.pdf" onChange={handleTraineeAiScan} />
        <input type="file" className="hidden" ref={traineeExcelInputRef} accept=".xlsx,.xls" onChange={(e)=>targetTraineeItemIdx!==null && handleTraineeExcelImport(e, targetTraineeItemIdx)} />
        <input type="file" className="hidden" ref={attachmentInputRef} onChange={async (e)=>{
          const file = e.target.files?.[0];
          if (!file) return;
          setIsUploadingAttachment(true);
          try {
            const url = await uploadFileToStorage(storage, file, `attachments/${Date.now()}_${file.name}`);
            setNewContractData({...newContractData, attachments: [...(newContractData.attachments || []), { name: file.name, size: (file.size/1024).toFixed(1)+" KB", url }]});
            toast({ title: "Allegato Caricato" });
          } catch (e) { toast({ title: "Errore Caricamento", variant: "destructive" }); }
          finally { setIsUploadingAttachment(false); }
        }} />
      </div>
    </DashboardLayout>
  );
}

export default function WizardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>}>
      <WizardContent />
    </Suspense>
  );
}

```
- src/firebase/firestore/use-memo-firebase.ts:
```ts
import { DependencyList, useMemo } from "react";

type MemoFirebase <T> = T & {__memo?: boolean};

export function useMemoFirebase<T>(factory: () => T, deps: DependencyList): T | (MemoFirebase<T>) {
  const memoized = useMemo(factory, deps);
  
  if(typeof memoized !== 'object' || memoized === null) return memoized;
  (memoized as MemoFirebase<T>).__memo = true;
  
  return memoized;
}

```
- src/firebase/auth/use-user.tsx:
```tsx
'use client';

import { useFirebase, UserHookResult } from '@/firebase/provider';

/**
 * Hook specifically for accessing the authenticated user's state.
 * This provides the User object, loading status, and any auth errors.
 * 
 * @returns {UserHookResult} Object with user, isUserLoading, userError.
 */
export const useUser = (): UserHookResult => { 
  const { user, isUserLoading, userError } = useFirebase(); // Leverages the main hook
  return { user, isUserLoading, userError };
};

```
- src/firebase/firestore/index.ts:
```ts
export * from './use-collection';
export * from './use-doc';
export * from './use-memo-firebase';

```
- src/firebase/auth/index.ts:
```ts
export * from './use-user';
```
- src/firebase/provider-hooks.tsx:
```tsx
'use client';

import { useContext } from 'react';
import { FirebaseContext, FirebaseServicesAndUser } from './provider';

/**
 * Hook to access core Firebase services and user authentication state.
 * Throws error if core services are not available or used outside provider.
 */
export const useFirebase = (): FirebaseServicesAndUser => {
  const context = useContext(FirebaseContext);

  if (context === undefined) {
    throw new Error('useFirebase must be used within a FirebaseProvider.');
  }

  if (!context.areServicesAvailable || !context.firebaseApp || !context.firestore || !context.auth || !context.storage) {
    throw new Error('Firebase core services not available. Check FirebaseProvider props.');
  }

  return {
    firebaseApp: context.firebaseApp,
    firestore: context.firestore,
    auth: context.auth,
    storage: context.storage,
    user: context.user,
    isUserLoading: context.isUserLoading,
    userError: context.userError,
  };
};

/** Hook to access Firebase Auth instance. */
export const useAuth = () => {
  const { auth } = useFirebase();
  return auth;
};

/** Hook to access Firestore instance. */
export const useFirestore = () => {
  const { firestore } = useFirebase();
  return firestore;
};

/** Hook to access Firebase Storage instance. */
export const useStorage = () => {
  const { storage } = useFirebase();
  return storage;
};

/** Hook to access Firebase App instance. */
export const useFirebaseApp = () => {
  const { firebaseApp } = useFirebase();
  return firebaseApp;
};

```
- src/app/contracts/wizard/loading.tsx:
```tsx
import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
      <p className="text-xs font-black uppercase text-slate-400 tracking-widest">Caricamento Wizard in corso...</p>
    </div>
  );
}

```
- src/app/global-error.tsx:
```tsx
'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertCircle, RefreshCcw, Home } from 'lucide-react';
import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service if needed.
    console.error('Global Error:', error);
  }, [error]);

  const isPermissionError = error.message.includes('Missing or insufficient permissions');

  return (
    <html>
      <body className="bg-slate-50 min-h-screen flex items-center justify-center p-4">
        <div className="max-w-2xl w-full bg-white rounded-[2.5rem] shadow-2xl border-none overflow-hidden animate-in fade-in zoom-in-95 duration-500">
          <div className="p-10 md:p-16 space-y-8">
            <div className="flex flex-col items-center text-center space-y-6">
              <div className="p-6 bg-red-50 text-red-600 rounded-[2rem] shadow-inner">
                <AlertCircle className="h-16 w-16" />
              </div>
              
              <div className="space-y-2">
                <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900">
                  {isPermissionError ? 'Accesso Negato' : 'Errore Inaspettato'}
                </h1>
                <p className="text-muted-foreground font-medium text-lg leading-relaxed">
                  {isPermissionError 
                    ? 'Non disponi dei permessi necessari per completare questa operazione o visualizzare questi dati.'
                    : 'Si è verificato un errore critico nel sistema. Il nostro team tecnico è stato notificato.'}
                </p>
              </div>
            </div>

            {process.env.NODE_ENV === 'development' && (
              <div className="p-6 bg-slate-900 rounded-3xl overflow-hidden shadow-2xl">
                <p className="text-[10px] font-black uppercase text-slate-500 mb-3 tracking-widest">Debug Console</p>
                <div className="bg-black/50 p-4 rounded-xl border border-white/5">
                  <pre className="text-xs font-mono text-red-400 overflow-auto max-h-[300px] whitespace-pre-wrap leading-relaxed">
                    {error.message}
                  </pre>
                </div>
              </div>
            )}

            <div className="flex flex-col md:flex-row items-center justify-center gap-4 pt-6">
              <Button 
                onClick={() => reset()}
                className="w-full md:w-auto h-14 px-10 rounded-2xl font-black uppercase text-xs gap-3 shadow-lg shadow-primary/20"
              >
                <RefreshCcw className="h-4 w-4" /> Riprova Operazione
              </Button>
              
              <Button 
                asChild
                variant="outline"
                className="w-full md:w-auto h-14 px-10 rounded-2xl font-black uppercase text-xs gap-3 border-slate-200"
              >
                <Link href="/dashboard">
                  <Home className="h-4 w-4" /> Torna alla Home
                </Link>
              </Button>
            </div>
          </div>
          
          <div className="bg-slate-50 p-6 border-t flex items-center justify-center gap-2">
            <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Vinsystem 2.0 AI Error Management</span>
          </div>
        </div>
      </body>
    </html>
  );
}

```
- src/app/not-found.tsx:
```tsx
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Home, Compass, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center space-y-8 animate-in fade-in zoom-in-95 duration-500">
        <div className="relative">
          <div className="text-[12rem] font-black leading-none text-slate-100 select-none">404</div>
          <div className="absolute inset-0 flex items-center justify-center pt-8">
            <div className="p-8 bg-white rounded-[3rem] shadow-2xl border border-slate-100 transform -rotate-6">
              <Compass className="h-24 w-24 text-primary animate-pulse" />
            </div>
          </div>
        </div>

        <div className="space-y-3 relative z-10">
          <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900">Pagina Non Trovata</h1>
          <p className="text-muted-foreground font-medium px-4">
            La risorsa che stai cercando potrebbe essere stata spostata, eliminata o l'indirizzo potrebbe essere errato.
          </p>
        </div>

        <div className="flex flex-col gap-3 pt-4">
          <Button asChild className="h-14 rounded-2xl font-black uppercase text-xs gap-3 shadow-xl shadow-primary/20">
            <Link href="/dashboard">
              <Home className="h-4 w-4" /> Torna alla Dashboard
            </Link>
          </Button>
          <Button asChild variant="ghost" className="h-12 rounded-xl font-bold uppercase text-[10px] gap-2">
            <Link href="/dashboard">
              <ArrowLeft className="h-3 w-3" /> Indietro
            </Link>
          </Button>
        </div>

        <p className="text-[9px] font-black uppercase text-slate-300 tracking-[0.3em] pt-8">Vinsystem 2.0 AI Navigation</p>
      </div>
    </div>
  );
}

```
- src/app/error.tsx:
```tsx
'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertCircle, RotateCcw, Home } from 'lucide-react';
import Link from 'next/link';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error('App Error Boundary:', error);
  }, [error]);

  const isPermissionError = error.message.includes('Missing or insufficient permissions');

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-xl w-full bg-white rounded-[2.5rem] shadow-xl border border-slate-100 p-10 md:p-16 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex flex-col items-center text-center space-y-8">
          <div className={cn(
            "p-6 rounded-[2rem] shadow-inner",
            isPermissionError ? "bg-amber-50 text-amber-600" : "bg-red-50 text-red-600"
          )}>
            <AlertCircle className="h-16 w-16" />
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900">
              {isPermissionError ? 'Accesso Negato' : 'Si è verificato un errore'}
            </h1>
            <p className="text-muted-foreground font-medium text-lg">
              {isPermissionError 
                ? 'Non disponi delle autorizzazioni necessarie per completare questa azione.'
                : 'Abbiamo riscontrato un problema tecnico durante l\'elaborazione della tua richiesta.'}
            </p>
          </div>

          {process.env.NODE_ENV === 'development' && (
            <div className="w-full p-4 bg-slate-50 rounded-2xl border text-left overflow-hidden">
              <p className="text-[9px] font-black uppercase text-slate-400 mb-2">Dettaglio Errore</p>
              <pre className="text-[10px] font-mono text-red-600 overflow-auto max-h-[150px] whitespace-pre-wrap">
                {error.message}
              </pre>
            </div>
          )}

          <div className="flex flex-col md:flex-row items-center gap-4 w-full">
            <Button 
              onClick={() => reset()}
              className="flex-1 h-14 rounded-2xl font-black uppercase text-xs gap-3 shadow-lg shadow-primary/20"
            >
              <RotateCcw className="h-4 w-4" /> Riprova Caricamento
            </Button>
            <Button 
              asChild
              variant="outline"
              className="flex-1 h-14 rounded-2xl font-black uppercase text-xs gap-3 border-slate-200"
            >
              <Link href="/dashboard">
                <Home className="h-4 w-4" /> Dashboard
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { cn } from '@/lib/utils';
```
- src/firebase/firestore/use-query.tsx:
```tsx
'use client';

import { useCollection, UseCollectionResult } from './use-collection';
import { Query, DocumentData } from 'firebase/firestore';

/**
 * An alias for useCollection to remain consistent with common naming patterns.
 */
export function useQuery<T = any>(
  memoizedQuery: Query<DocumentData> | null | undefined
): UseCollectionResult<T> {
  // @ts-ignore - The memoization requirement is handled in the target hook.
  return useCollection<T>(memoizedQuery);
}

```
- src/app/login/layout.tsx:
```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Login - Vinsystem 2.0 AI",
  description: "Accedi al portale gestionale di Chemichal S.p.A.",
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

```
- src/components/ui/toaster.tsx:
```tsx
"use client"

import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          <Toast key={id} {...props}>
            <div className="grid gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}

```
- src/app/lib/auth-utils.ts:
```ts
import { User, UserRole } from "@/lib/types";

/**
 * Utility per la verifica dei permessi basata sui ruoli utente.
 */

export const ROLES_PERMISSIONS = {
  superadmin: ["*"],
  ufficio: ["read_all", "write_all", "manage_office_tasks", "manage_lab", "manage_utility"],
  "capo area": ["read_team", "write_team", "read_own", "write_own", "manage_quotes", "manage_inspections"],
  consulente: ["read_own", "write_own", "manage_quotes", "manage_inspections"]
};

export function hasPermission(user: User | null, permission: string): boolean {
  if (!user) return false;
  if (user.role === 'superadmin') return true;
  
  const permissions = ROLES_PERMISSIONS[user.role] || [];
  return permissions.includes("*") || permissions.includes(permission);
}

export function canManageEntity(user: User | null, ownerId?: string): boolean {
  if (!user) return false;
  if (user.role === 'superadmin' || user.role === 'ufficio') return true;
  
  if (ownerId && user.id === ownerId) return true;
  
  // Per capo area, andrebbe verificata l'appartenenza del consulente al suo team
  // Questa logica solitamente risiede nei context filtrati per ID
  return false;
}

```
- src/app/lib/utils.ts:
```ts
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

```
- src/components/ui/skeleton.tsx:
```tsx
import { cn } from "@/lib/utils"

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  )
}

export { Skeleton }

```
- src/app/contracts/layout.tsx:
```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contratti - Vinsystem 2.0 AI",
  description: "Gestione delle commesse contrattuali e delle scadenze tecnico-amministrative.",
};

export default function ContractsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

```
- src/app/clients/layout.tsx:
```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Anagrafica Clienti - Vinsystem 2.0 AI",
  description: "Gestione centrale del database clienti e documentazione tecnica.",
};

export default function ClientsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

```
- src/app/inspections/layout.tsx:
```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Verbali Ispezione - Vinsystem 2.0 AI",
  description: "Emissione e consultazione dei verbali ispettivi e dei campionamenti tecnici.",
};

export default function InspectionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

```
- src/app/laboratory/layout.tsx:
```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Laboratorio Analisi - Vinsystem 2.0 AI",
  description: "Pianificazione logistica e gestione dei campioni per il laboratorio esterno.",
};

export default function LaboratoryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

```
- src/app/schedule/layout.tsx:
```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Scadenzario - Vinsystem 2.0 AI",
  description: "Monitoraggio scadenze ricorrenti e pianificazione ciclica delle prestazioni.",
};

export default function ScheduleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

```
- src/app/work-plans/layout.tsx:
```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Piani di Lavoro - Vinsystem 2.0 AI",
  description: "Organizzazione agenda tecnica e logistica dei sopralluoghi.",
};

export default function WorkPlansLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

```
- src/app/notifications/layout.tsx:
```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Notifiche - Vinsystem 2.0 AI",
  description: "Centro comunicazioni e alert operativi.",
};

export default function NotificationsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

```
- src/app/utility/layout.tsx:
```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Area Utility - Vinsystem 2.0 AI",
  description: "Repository centrale per manuali e template aziendali.",
};

export default function UtilityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

```
- src/app/settings/layout.tsx:
```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Impostazioni - Vinsystem 2.0 AI",
  description: "Configurazione parametri di sistema e gestione team.",
};

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

```
- src/app/quotes/layout.tsx:
```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Preventivi - Vinsystem 2.0 AI",
  description: "Gestione preventivi e proposte commerciali.",
};

export default function QuotesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

```
- src/app/ai-insights/layout.tsx:
```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Insights - Vinsystem 2.0 AI",
  description: "Analisi intelligente dei dati aziendali tramite AI.",
};

export default function AiInsightsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

```
- src/app/team-analysis/layout.tsx:
```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Analisi Team - Vinsystem 2.0 AI",
  description: "Monitoraggio KPI e performance della rete commerciale.",
};

export default function TeamAnalysisLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

```
- src/app/office-analysis/layout.tsx:
```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Analisi Ufficio - Vinsystem 2.0 AI",
  description: "Monitoraggio efficienza operativa del reparto amministrativo.",
};

export default function OfficeAnalysisLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

```
- src/app/office-tasks/layout.tsx:
```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Workflow Lavorazioni - Vinsystem 2.0 AI",
  description: "Dashboard operativa per la gestione dei compiti in ufficio.",
};

export default function OfficeTasksLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

```
- src/app/collections/layout.tsx:
```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Gestione Incassi - Vinsystem 2.0 AI",
  description: "Monitoraggio finanziario e gestione piani di pagamento.",
};

export default function CollectionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

```
- src/firebase/firestore/use-memo-ref.ts:
```ts
import { DependencyList, useMemo } from "react";
import { DocumentReference, DocumentData } from "firebase/firestore";

type MemoFirebase <T> = T & {__memo?: boolean};

export function useMemoRef<T = DocumentData>(factory: () => DocumentReference<T> | null | undefined, deps: DependencyList): DocumentReference<T> | (MemoFirebase<DocumentReference<T>>) | null | undefined {
  const memoized = useMemo(factory, deps);
  
  if(typeof memoized !== 'object' || memoized === null) return memoized;
  (memoized as MemoFirebase<DocumentReference<T>>).__memo = true;
  
  return memoized;
}

```
