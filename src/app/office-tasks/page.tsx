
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
  Edit2
} from "lucide-react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser } from "@/firebase";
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
import { ContractLineItem, OperationalChecklistItem, Contract, ChecklistTemplate } from "@/lib/types";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const IBAN_CHEMICHAL = "IT26T0542441990000000155732";

export default function OfficeTasksPage() {
  const { jobs, updateJob } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, checklistTemplates } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  
  const [isMounted, setIsMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [consultantFilter, setConsultantFilter] = useState("all");
  const [expandedTasks, setExpandedTasks] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<string>("in_progress");
  
  // Detail modal state
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);

  // States for Checklist Management
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [targetTemplateContractId, setTargetTemplateContractId] = useState<string | null>(null);
  const [targetTemplateItemIdx, setTargetTemplateItemIdx] = useState<number | 'global' | null>(null);

  const [newCheckLabels, setNewCheckLabels] = useState<Record<string, string>>({});
  const [editingCheckId, setEditingCheckId] = useState<string | null>(null);
  const [editingCheckLabel, setEditingCheckLabel] = useState("");

  const [showAllOfficeTasks, setShowAllOfficeTasks] = useState(false);

  const [isSuspensionModalOpen, setIsSuspensionModalOpen] = useState(false);
  const [suspensionData, setSuspensionReason] = useState("");
  const [targetContractId, setTargetContractId] = useState<string | null>(null);
  const [targetItemIdx, setTargetItemIdx] = useState<number | null>(null);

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
          globalAssignedToIds: job.globalAssignedToIds || []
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

  const tasksByTab = useMemo(() => ({
    pending: filteredTasks.filter(t => t.status === 'pending' && !t.isSuspended),
    in_progress: filteredTasks.filter(t => t.status === 'in_progress' && !t.isSuspended),
    suspended: filteredTasks.filter(t => t.isSuspended),
    completed: filteredTasks.filter(t => t.status === 'completed' && !t.isSuspended),
  }), [filteredTasks]);

  const stats = useMemo(() => ({
    pending: tasksByTab.pending.length,
    inProgress: tasksByTab.in_progress.length,
    suspended: tasksByTab.suspended.length,
    completed: tasksByTab.completed.length,
  }), [tasksByTab]);

  const selectedViewContract = useMemo(() => jobs.find(j => j.id === viewingContractId), [jobs, viewingContractId]);
  const selectedViewClient = useMemo(() => clients.find(c => c.id === selectedViewContract?.clientId), [clients, selectedViewContract]);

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
      const cIdx = subList.findIndex(c => c.id === checklistId);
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
    const job = jobs.find(j => j.id === contractId);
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed': return <Badge className="bg-green-600 uppercase text-[9px] font-black px-3 h-6">Completato</Badge>;
      case 'in_progress': return <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50 uppercase text-[9px] font-black px-3 h-6">In Lavorazione</Badge>;
      case 'suspended': return <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50 uppercase text-[9px] font-black px-3 h-6">Sospeso</Badge>;
      default: return <Badge variant="outline" className="text-slate-500 border-sidebar-border bg-slate-50 uppercase text-[9px] font-black px-3 h-6">In Attesa</Badge>;
    }
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  if (!isMounted) return null;

  const renderTable = (tasks: any[]) => (
    <Table>
      <TableHeader><TableRow className="bg-slate-50/50 h-14"><TableHead className="font-black uppercase text-[10px] pl-6 w-[180px]">Stato Operativo</TableHead><TableHead className="font-black uppercase text-[10px]">Protocollo / Azienda</TableHead><TableHead className="font-black uppercase text-[10px] w-[150px]">Avanzamento</TableHead><TableHead className="font-black uppercase text-[10px]">Mittente</TableHead><TableHead className="font-black uppercase text-[10px]">Scadenza Tecnica</TableHead><TableHead className="text-right font-black uppercase text-[10px] pr-6">Azioni</TableHead></TableRow></TableHeader>
      <TableBody>
        {tasks.map((task) => {
          return (
            <React.Fragment key={task.id}>
              <TableRow className={cn(
                "hover:bg-slate-50/50 transition-colors h-24 border-b group", 
                expandedTasks.includes(task.id) && "bg-primary/[0.02]",
                task.isSuspended && "bg-orange-50/80 hover:bg-orange-100/80 border-orange-200 ring-1 ring-inset ring-orange-200"
              )}>
                <TableCell className="pl-6">{getStatusBadge(task.isSuspended ? 'suspended' : task.status)}</TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-primary uppercase">{task.id}</span>
                      {task.isSuspended && <AlertTriangle className="h-3.5 w-3.5 text-orange-600 animate-bounce" />}
                      {task.officeNotes && <MessageSquare className="h-3.5 w-3.5 text-amber-500 animate-pulse" />}
                    </div>
                    <span className="font-black text-xs text-slate-800 uppercase truncate max-w-[250px]">{task.clientName}</span>
                    <button onClick={() => setExpandedTasks(prev => prev.includes(task.id) ? prev.filter(id => id !== task.id) : [...prev, task.id])} className="text-[9px] font-black text-primary uppercase flex items-center gap-1.5 mt-2 hover:bg-primary/5 w-fit px-2 py-1 rounded-md transition-all border border-primary/10">
                      {expandedTasks.includes(task.id) ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                      GESTISCI COMPITI ({task.completedChecks}/{task.totalChecks})
                    </button>
                  </div>
                </TableCell>
                <TableCell><div className="space-y-2"><div className="flex justify-between items-center text-[9px] font-black uppercase text-slate-400"><span>Progress</span><span className="text-primary font-bold">{task.progress}%</span></div><Progress value={task.progress} className="h-1.5 shadow-inner" /></div></TableCell>
                <TableCell><span className="text-[10px] font-black uppercase text-slate-500 tracking-widest">{task.creatorName}</span></TableCell>
                <TableCell><div className="flex items-center gap-2"><Calendar className="h-3.5 w-3.5 text-slate-400" /><span className="text-xs font-black text-slate-700">{task.deadline ? format(parseISO(task.deadline), 'dd-MM-yyyy') : '—'}</span></div></TableCell>
                <TableCell className="text-right pr-6"><Button variant="ghost" size="icon" className="h-10 w-10 text-primary rounded-xl" onClick={() => setViewingContractId(task.id)} title="Dettagli Pratica"><Eye className="h-5 w-5" /></Button></TableCell>
              </TableRow>
              
              {expandedTasks.includes(task.id) && (
                <TableRow className="bg-slate-50/50">
                  <TableCell colSpan={6} className="p-0">
                    <div className="p-10 border-b border-primary/10 space-y-12 animate-in slide-in-from-top-4 duration-500">
                      
                      <div className="max-w-5xl">
                        <Card className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden">
                          <CardHeader className="bg-slate-50/80 border-b py-4">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-blue-600 text-white rounded-xl shadow-sm"><Users className="h-5 w-5" /></div>
                              <div>
                                <CardTitle className="text-sm font-black uppercase tracking-tight">Assegnazione Team Operativo</CardTitle>
                                <CardDescription className="text-[10px] font-bold uppercase">Seleziona i membri dell'ufficio incaricati della pratica</CardDescription>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent className="p-6">
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                              {users.filter(u => u.role === 'ufficio' || u.role === 'superadmin').map(u => (
                                <div 
                                  key={u.id} 
                                  className={cn(
                                    "flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer hover:bg-slate-50",
                                    (task.globalAssignedToIds || []).includes(u.id) ? "border-blue-600 bg-blue-50 ring-1 ring-blue-100" : "border-slate-100"
                                  )}
                                  onClick={() => toggleAssignment(task.id, u.id)}
                                >
                                  <Checkbox checked={(task.globalAssignedToIds || []).includes(u.id)} onCheckedChange={() => toggleAssignment(task.id, u.id)} />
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

                      <div className="space-y-6 max-w-5xl">
                        <div className="flex items-center justify-between border-b pb-3">
                          <h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><ShieldCheck className="h-4 w-4" /> Checklist Operativa Globale</h4>
                          <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-primary hover:bg-primary/10" onClick={() => { setTargetTemplateContractId(task.id); setTargetTemplateItemIdx('global'); setIsTemplateModalOpen(true); }}><FolderPlus className="h-3 w-3 mr-1" /> Importa Template</Button>
                        </div>
                        <div className="space-y-3">
                          <div className="flex gap-2 max-w-2xl">
                            <Input placeholder="Nuovo compito amministrativo..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${task.id}-global`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${task.id}-global`]: e.target.value })} />
                            <Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(task.id, 'global')}><Plus className="h-4 w-4" /></Button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {task.globalChecklist.map((item: any, cIdx: number) => (
                              <div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all shadow-sm group relative overflow-hidden", item.completed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100")}>
                                <Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(task.id, 'global', item.id)} />
                                <div className="flex-1">
                                  {editingCheckId === item.id ? (
                                    <div className="flex gap-2">
                                      <Input className="h-8 text-xs font-bold" value={editingCheckLabel} onChange={e=>setEditingCheckLabel(e.target.value)} autoFocus />
                                      <Button size="sm" className="h-8 px-2" onClick={() => handleUpdateCheckLabel(task.id, 'global')}><Check className="h-3 w-3" /></Button>
                                    </div>
                                  ) : (
                                    <div className="space-y-0.5">
                                      <p className={cn("text-xs font-bold uppercase", item.completed && "line-through text-slate-400")}>{item.label}</p>
                                      {item.completed && item.completedAt && (
                                        <p className="text-[8px] font-black text-green-600 uppercase flex items-center gap-1"><CheckCircle className="h-2.5 w-2.5" /> {item.completedBy} • {item.completedAt}</p>
                                      )}
                                    </div>
                                  )}
                                </div>
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => moveCheckItem(task.id, 'global', cIdx, 'up')}><ChevronUp className="h-3 w-3" /></Button>
                                  <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => moveCheckItem(task.id, 'global', cIdx, 'down')}><ChevronDown className="h-3 w-3" /></Button>
                                  <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={() => { setEditingCheckId(item.id); setEditingCheckLabel(item.label); }}><Edit2 className="h-3 w-3" /></Button>
                                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveCheckItem(task.id, 'global', item.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <Separator className="max-w-5xl" />

                      <div className="space-y-8 max-w-5xl">
                        <div className="flex items-center justify-between border-b pb-3">
                          <h4 className="text-[11px] font-black uppercase text-slate-500 flex items-center gap-2 tracking-widest"><Layers className="h-4 w-4" /> Checklist Tecniche per Servizio</h4>
                        </div>
                        <div className="space-y-8">
                          {task.items.map((item: any, idx: number) => (
                            <Card key={idx} className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden group/item border-l-4 border-l-primary/20">
                              <div className="p-5 bg-slate-50/80 border-b flex items-center justify-between">
                                <div className="flex items-center gap-4 min-w-0 pr-4">
                                  <div className="p-2 bg-white rounded-xl border text-primary"><Briefcase className="h-5 w-5" /></div>
                                  <div className="flex flex-col min-w-0">
                                    <span className="text-sm font-black uppercase text-slate-800 truncate leading-none mb-1">{item.name}</span>
                                    <Button variant="ghost" size="sm" className="h-6 text-[8px] font-black uppercase text-primary p-0 w-fit" onClick={() => { setTargetTemplateContractId(task.id); setTargetTemplateItemIdx(idx); setIsTemplateModalOpen(true); }}><FolderPlus className="h-2.5 w-2.5 mr-1" /> Importa Template Tecnico</Button>
                                  </div>
                                </div>
                                <div className="flex items-center gap-4">
                                  {getStatusBadge(item.status || 'pending')}
                                  <Select value={item.status} onValueChange={(v) => {
                                    if (v === 'suspended') { 
                                      setTargetContractId(task.id); 
                                      setTargetItemIdx(idx); 
                                      setIsSuspensionModalOpen(true); 
                                    }
                                    else { 
                                      const next = JSON.parse(JSON.stringify(task.items)); 
                                      next[idx].status = v; 
                                      updateJob(task.id, { items: next }); 
                                    }
                                  }}>
                                    <SelectTrigger className="h-9 w-40 text-[10px] font-black uppercase rounded-xl border-none bg-white shadow-sm ring-1 ring-slate-200"><SelectValue /></SelectTrigger>
                                    <SelectContent><SelectItem value="pending">In attesa</SelectItem><SelectItem value="in_progress">In corso</SelectItem><SelectItem value="completed" className="text-green-600 font-bold">Eseguito</SelectItem><SelectItem value="suspended" className="text-destructive font-bold">Sospeso</SelectItem></SelectContent>
                                  </Select>
                                </div>
                              </div>
                              <div className="p-8 space-y-6">
                                <div className="flex gap-2 max-w-xl">
                                  <Input placeholder="Aggiungi compito tecnico per questo servizio..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${task.id}-${idx}`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${task.id}-${idx}`]: e.target.value })} />
                                  <Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(task.id, idx)}><Plus className="h-4 w-4" /></Button>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {(item.operationalChecklist || []).map((chk: any, chkIdx: number) => (
                                    <div key={chk.id} className={cn("flex items-center gap-3 p-4 rounded-2xl border group/chk transition-all", chk.completed ? "bg-green-50/20 border-green-100" : "bg-white border-slate-100 shadow-sm")}>
                                      <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklistItem(task.id, idx, chk.id)} />
                                      <div className="flex-1">
                                        {editingCheckId === chk.id ? (
                                          <div className="flex gap-1">
                                            <Input className="h-7 text-[10px] font-bold" value={editingCheckLabel} onChange={e=>setEditingCheckLabel(e.target.value)} autoFocus />
                                            <Button size="sm" className="h-7 px-1.5" onClick={() => handleUpdateCheckLabel(task.id, idx)}><Check className="h-3 w-3" /></Button>
                                          </div>
                                        ) : (
                                          <div className="space-y-0.5">
                                            <p className={cn("text-[10px] font-black uppercase leading-tight", chk.completed && "line-through text-slate-400")}>{chk.label}</p>
                                            {chk.completed && chk.completedAt && (
                                              <p className="text-[7px] font-bold text-green-600 uppercase italic">Eseguito il {chk.completedAt}</p>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                      <div className="flex gap-0.5 opacity-0 group-hover/chk:opacity-100 transition-opacity">
                                        <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(task.id, idx, chkIdx, 'up')}><ChevronUp className="h-3 w-3" /></Button>
                                        <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(task.id, idx, chkIdx, 'down')}><ChevronDown className="h-3 w-3" /></Button>
                                        <Button variant="ghost" size="icon" className="h-6 w-6 text-primary" onClick={() => { setEditingCheckId(chk.id); setEditingCheckLabel(chk.label); }}><Edit2 className="h-3 w-3" /></Button>
                                        <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleRemoveCheckItem(task.id, idx, chk.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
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
                  </TableCell>
                </TableRow>
              )}
            </React.Fragment>
          );
        })}
        {tasks.length === 0 && (
          <TableRow>
            <TableCell colSpan={6} className="h-48 text-center text-muted-foreground italic">
              Nessuna lavorazione presente in questa sezione.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-black tracking-tighter">Le mie Lavorazioni</h1>
            <p className="text-muted-foreground font-medium text-sm flex items-center gap-2"><ClipboardList className="h-4 w-4 text-primary" />Monitoraggio operativo commesse assegnate.</p>
          </div>
        </div>

        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardHeader className="pb-4 border-b bg-slate-50/30">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-1 flex-wrap items-center gap-6">
                <div className="relative flex-1 min-w-[250px]"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Cerca azienda o protocollo..." className="pl-9 h-11 border-none bg-white shadow-inner rounded-xl text-sm font-bold" value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} /></div>
                <div className="flex items-center gap-4 border-l pl-6"><div className="flex items-center space-x-2"><Label htmlFor="toggle-all" className="text-[10px] font-black uppercase text-sidebar-foreground cursor-pointer">Visualizza Carico Totale Ufficio</Label><Switch id="toggle-all" disabled={!isAdminOrOffice} checked={showAllOfficeTasks} onCheckedChange={setShowAllOfficeTasks} /></div></div>
                <div className="w-[180px]"><Select value={consultantFilter} onValueChange={setConsultantFilter}><SelectTrigger className="h-11 rounded-xl bg-white border-none shadow-inner text-sm font-bold"><SelectValue placeholder="Filtra Consulente" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti i consulenti</SelectItem>{users.filter(u => u.role !== 'ufficio').map(u => (<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}</SelectContent></Select></div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <div className="px-6 border-b bg-white">
                <TabsList className="bg-transparent border-none p-0 h-14 gap-8">
                  <TabsTrigger value="pending" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-2 font-black text-[10px] uppercase tracking-widest gap-2">
                    In Attesa <Badge variant="secondary" className="h-5 px-1.5 text-[9px] font-black">{stats.pending}</Badge>
                  </TabsTrigger>
                  <TabsTrigger value="in_progress" className="data-[state=active]:border-b-2 border-blue-600 rounded-none h-14 px-2 font-black text-[10px] uppercase tracking-widest gap-2">
                    In Lavorazione <Badge variant="secondary" className="h-5 px-1.5 text-[9px] font-black bg-blue-50 text-blue-600">{stats.inProgress}</Badge>
                  </TabsTrigger>
                  <TabsTrigger value="suspended" className="data-[state=active]:border-b-2 border-orange-600 rounded-none h-14 px-2 font-black text-[10px] uppercase tracking-widest gap-2">
                    Sospese <Badge variant="secondary" className="h-5 px-1.5 text-[9px] font-black bg-orange-50 text-orange-600">{stats.suspended}</Badge>
                  </TabsTrigger>
                  <TabsTrigger value="completed" className="data-[state=active]:border-b-2 border-green-600 rounded-none h-14 px-2 font-black text-[10px] uppercase tracking-widest gap-2">
                    Completate <Badge variant="secondary" className="h-5 px-1.5 text-[9px] font-black bg-green-50 text-green-600">{stats.completed}</Badge>
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="pending" className="m-0 border-none p-0">{renderTable(tasksByTab.pending)}</TabsContent>
              <TabsContent value="in_progress" className="m-0 border-none p-0">{renderTable(tasksByTab.in_progress)}</TabsContent>
              <TabsContent value="suspended" className="m-0 border-none p-0">{renderTable(tasksByTab.suspended)}</TabsContent>
              <TabsContent value="completed" className="m-0 border-none p-0">{renderTable(tasksByTab.completed)}</TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Modal Selezione Template Checklist */}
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
              <Button variant="ghost" onClick={() => setIsTemplateModalOpen(false)} className="font-bold">Annulla</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Sospensione */}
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
              <Button variant="ghost" onClick={()=>{setIsSuspensionModalOpen(false); setTargetContractId(null);}} className="font-bold">Annulla</Button>
              <Button onClick={handleConfirmSuspension} disabled={!suspensionData.trim()} className="bg-amber-600 hover:bg-amber-700 text-white font-black px-10 rounded-xl shadow-lg h-12">Invia Segnalazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODALE VISUALIZZAZIONE CONTRATTO */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">{selectedViewContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Dettaglio Pratica Contrattuale</DialogDescription>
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
                          <div>
                            <p className="font-black text-lg text-slate-800 uppercase">{selectedViewClient?.name}</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase">{selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">P.IVA: {selectedViewClient?.vatNumber}</p>
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline Pratica</h4>
                          <div className="grid grid-cols-1 gap-4">
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Data di Stipula</p><p className="font-bold text-xs">{selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p></div>
                            <div>
                              <p className="text-[9px] font-black text-primary uppercase">Scadenza Tecnica Lavorazione</p>
                              <p className="font-black text-xs text-red-600">{selectedViewContract?.technicalDeadline ? format(parseISO(selectedViewContract.technicalDeadline), 'dd-MM-yyyy') : 'NON DEFINITA'}</p>
                            </div>
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Creato Da</p><p className="font-bold text-xs uppercase text-primary">{users.find(u=>u.id===selectedViewContract?.createdBy)?.name}</p></div>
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
                        <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 px-2"><Layers className="h-4 w-4 text-primary" /> Prestazioni e Partecipanti</h4>
                        {selectedViewContract?.items?.map((item, idx) => (
                          <Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden">
                            <div className="p-6 bg-slate-50/50 flex items-center justify-between border-b">
                              <div><p className="font-black text-sm text-slate-800 uppercase">{item.name}</p><p className="text-[9px] font-bold text-muted-foreground uppercase">Quantità: {item.qty} • Prezzo: €{item.price.toLocaleString('it-IT')}</p></div>
                              <Badge variant="outline" className="font-black text-[9px] uppercase">{item.status}</Badge>
                            </div>
                            {item.trainees && item.trainees.length > 0 && (
                              <div className="p-6 space-y-4">
                                <p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Elenco Corsisti ({item.trainees.length})</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {item.trainees.map((t, tIdx) => (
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
                            {logo && <img src={logo.imageUrl} alt="Logo" width="160" className="mb-4 object-contain" />}
                            <h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2>
                            <div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">
                              Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                              P.IVA 01787260767 - Numero Verde 800980404<br />
                              Email: info@chemichal.net - Web: www.chemichal.net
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
                                  <TableHead className="font-black text-[9px] uppercase text-slate-700 py-4">Descrizione Servizio / Area</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-center text-slate-700">Quantità</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-right text-slate-700">Prezzo Un.</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-right text-slate-700 pr-6">Totale Riga</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {selectedViewContract?.items?.map((item, idx) => {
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
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">Per Accettazione Chemichal S.p.A.</p>
                            <p className="text-sm font-black text-slate-800 uppercase">{users.find(u => u.id === selectedViewContract?.createdBy)?.name}</p>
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
                              <div key={sIdx} className="mb-10 space-y-4" style={{ pageBreakInside: 'avoid' }}>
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
                                      <TableRow key={tIdx} className="border-b border-slate-100">
                                        <TableCell className="font-black text-[10px] uppercase py-3">{t.name} {t.isFree && <span className="ml-2 text-[7px] text-green-600">(OMAGGIO)</span>}</TableCell>
                                        <TableCell className="text-[9px] font-medium text-slate-600 uppercase">{t.birthPlace}, {t.birthDate ? format(parseISO(t.birthDate), 'dd-MM-yyyy') : '—'}</TableCell>
                                        <TableCell className="text-[9px] font-bold text-slate-700 uppercase">{t.jobRole}</TableCell>
                                        <TableCell>
                                          <div className="flex flex-col text-[8px] text-slate-500 gap-0.5">
                                            <span className="flex items-center gap-1 lowercase"><Mail className="h-2.5 w-2.5" /> {t.email}</span>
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
              <Button variant="outline" className="font-black rounded-2xl px-10 h-12 uppercase text-[10px] tracking-widest" onClick={() => setViewingContractId(null)}>Chiudi Dettaglio</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
