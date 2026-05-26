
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
  MoveDown,
  ArrowUpRight,
  ArrowRightLeft,
  AlertCircle,
  Flame,
  ListChecks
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
import { format, parseISO, isWithinInterval, startOfWeek, endOfWeek, addDays, isPast, startOfDay, endOfDay, isValid } from "date-fns";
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
import { Switch } from "@/components/ui/switch";
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PlaceHolderImages } from "@/lib/placeholder-images";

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
  const [deadlineFilter, setDeadlineFilter] = useState<'all' | 'this_week' | 'overdue'>('all');
  const [isUrgentFilter, setIsUrgentFilter] = useState(false);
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

  const [detailOfficeNotes, setDetailOfficeNotes] = useState("");
  const [detailTechnicalDeadline, setDetailTechnicalDeadline] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [editingIntegrationId, setEditingIntegrationId] = useState<string | null>(null);
  const [editIntegrationMessage, setEditIntegrationMessage] = useState("");
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const detailAttachmentInputRef = useRef<HTMLInputElement>(null);

  const kanbanColumns = useMemo(() => (companySettings.kanbanColumns || DEFAULT_COLUMNS).sort((a, b) => a.order - b.order), [companySettings.kanbanColumns]);

  useEffect(() => { setIsMounted(true); }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio', [currentUserProfile]);
  const isConsultantOrCapo = useMemo(() => currentUserProfile?.role === 'consulente' || currentUserProfile?.role === 'capo area', [currentUserProfile]);

  const safeFormatDate = (dateStr: string) => {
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

  const globalTasks = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    return jobs.filter(job => (job.status === 'active' || job.status === 'scheduled') && job.status !== 'archived').filter(job => {
      const isAssignedToMe = (job.globalAssignedToIds || []).includes(currentUserProfile.id);
      if (isAdminOrOffice && showAllOfficeTasks) return (job.globalAssignedToIds || []).length > 0;
      return isAssignedToMe;
    }).map(job => {
      const client = clients.find(c => c.id === job.clientId);
      const total = (job.globalChecklist?.length || 0) + (job.items?.flatMap(i => i.operationalChecklist || []).length || 0);
      const done = (job.globalChecklist?.filter(c => c.completed).length || 0) + (job.items?.flatMap(i => i.operationalChecklist || []).filter(c => c.completed).length || 0);
      return { ...job, clientName: client?.name || "N/D", deadline: job.technicalDeadline || job.startDate, progress: total > 0 ? Math.round((done / total) * 100) : 0, isSuspended: job.items?.some(i => i.status === 'suspended') };
    });
  }, [jobs, currentUserProfile, clients, isMounted, isAdminOrOffice, showAllOfficeTasks]);

  const filteredTasks = useMemo(() => {
    const now = startOfDay(new Date());
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
    return globalTasks.filter(t => {
      const matchesSearch = t.clientName.toLowerCase().includes(searchQuery.toLowerCase()) || t.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesConsultant = consultantFilter === "all" || t.createdBy === consultantFilter;
      let matchesDeadline = true;
      if (deadlineFilter === 'this_week') matchesDeadline = t.status !== 'completed' && isWithinInterval(parseISO(t.deadline), { start: now, end: weekEnd });
      else if (deadlineFilter === 'overdue') matchesDeadline = t.status !== 'completed' && isPast(endOfDay(parseISO(t.deadline)));
      return matchesSearch && matchesConsultant && matchesDeadline && (!isUrgentFilter || t.isUrgent);
    });
  }, [globalTasks, searchQuery, consultantFilter, deadlineFilter, isUrgentFilter]);

  const selectedViewContract = useMemo(() => jobs.find(j => j.id === viewingContractId), [jobs, viewingContractId]);
  const selectedViewClient = useMemo(() => clients.find(c => c.id === selectedViewContract?.clientId), [clients, selectedViewContract]);
  const currentLogo = companySettings.logoUrl || PlaceHolderImages.find(img => img.id === 'chemichal-logo')?.imageUrl;

  useEffect(() => {
    if (selectedViewContract) { setDetailOfficeNotes(selectedViewContract.officeNotes || ""); setDetailTechnicalDeadline(selectedViewContract.technicalDeadline || ""); }
  }, [selectedViewContract]);

  const handleToggleChecklistItem = (contractId: string, itemIdx: number | 'global', checklistId: string) => {
    const job = jobs.find(j => j.id === contractId); if (!job || !currentUserProfile) return;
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
      const item = updatedItems[itemIdx]; const subList = item.operationalChecklist || [];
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

  const handleSaveDetailNotes = () => {
    if (!selectedViewContract) return;
    setIsSavingNotes(true); updateJob(selectedViewContract.id, { officeNotes: detailOfficeNotes, technicalDeadline: detailTechnicalDeadline });
    setTimeout(() => { setIsSavingNotes(false); toast({ title: "Dati pratica salvati" }); }, 500);
  };

  const handleUploadDetailAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || !selectedViewContract) return;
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

  const handleMoveTask = (taskId: string, column: KanbanColumn) => {
    if (!isAdminOrOffice) return;
    const job = jobs.find(j => j.id === taskId); if (!job) return;
    if (column.status === 'suspended') {
      const firstPendingIdx = job.items?.findIndex(it => it.status !== 'completed' && it.status !== 'suspended');
      if (firstPendingIdx !== undefined && firstPendingIdx !== -1) { setTargetContractId(taskId); setTargetItemIdx(firstPendingIdx); setIsSuspensionModalOpen(true); }
    } else { updateJob(taskId, { globalStatus: column.status, kanbanColumnId: column.id }); }
  };

  const handleAddCustomCheck = (contractId: string, itemIdx: number | 'global') => {
    const key = `${contractId}-${itemIdx}`; const label = newCheckLabels[key]; if (!label?.trim()) return;
    const job = jobs.find(j => j.id === contractId); if (!job) return;
    const newCheck = { id: `CHK-${Date.now()}`, label: label.trim(), completed: false };
    if (itemIdx === 'global') updateJob(contractId, { globalChecklist: [...(job.globalChecklist || []), newCheck] });
    else { const nextItems = JSON.parse(JSON.stringify(job.items)); nextItems[itemIdx].operationalChecklist = [...(nextItems[itemIdx].operationalChecklist || []), newCheck]; updateJob(contractId, { items: nextItems }); }
    setNewCheckLabels({ ...newCheckLabels, [key]: "" });
  };

  const handleImportChecklistTemplate = (template: ChecklistTemplate) => {
    if (!targetTemplateContractId || targetTemplateItemIdx === null) return;
    const job = jobs.find(j => j.id === targetTemplateContractId); if (!job) return;
    const newItems = template.items.map(l => ({ id: `CHK-TPL-${Math.random()}`, label: l, completed: false }));
    if (targetTemplateItemIdx === 'global') updateJob(targetTemplateContractId, { globalChecklist: [...(job.globalChecklist || []), ...newItems] });
    else { const nextItems = JSON.parse(JSON.stringify(job.items)); nextItems[targetTemplateItemIdx].operationalChecklist = [...(nextItems[targetTemplateItemIdx].operationalChecklist || []), ...newItems]; updateJob(targetTemplateContractId, { items: nextItems }); }
    setIsTemplateModalOpen(false); toast({ title: "Template Importato" });
  };

  const handleConfirmSuspension = () => {
    if (targetContractId === null || targetItemIdx === null || !suspensionData.trim() || !currentUserProfile) return;
    const job = jobs.find(j => j.id === targetContractId); if (!job) return;
    const nextItems = JSON.parse(JSON.stringify(job.items));
    nextItems[targetItemIdx] = { ...nextItems[targetItemIdx], status: 'suspended', suspensionInfo: { reason: suspensionData.trim(), date: format(new Date(), 'dd-MM-yyyy HH:mm'), authorId: currentUserProfile.id } };
    updateJob(targetContractId, { items: nextItems });
    setIsSuspensionModalOpen(false); setSuspensionReason(""); toast({ title: "Sospensione Segnalata" });
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout fullWidth>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1"><h1 className="text-3xl font-black tracking-tighter">Workflow Lavorazioni</h1><p className="text-muted-foreground font-medium text-sm flex items-center gap-2"><ClipboardList className="h-4 w-4 text-primary" /> Gestione visiva delle commesse.</p></div>
          <div className="flex items-center gap-3">
            <div className="flex items-center space-x-2 bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-100"><Label className="text-[10px] font-black uppercase text-slate-400">Visualizza Tutto Ufficio</Label><Switch checked={showAllOfficeTasks} onCheckedChange={setShowAllOfficeTasks} disabled={!isAdminOrOffice} /></div>
            {isAdminOrOffice && <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl" onClick={() => setIsColumnModalOpen(true)}><MoveHorizontal className="h-5 w-5" /></Button>}
          </div>
        </div>

        <Card className="shadow-sm border-none bg-white overflow-hidden rounded-[2.5rem]">
          <CardHeader className="pb-4 border-b bg-slate-50/30">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-xl"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Cerca azienda o protocollo..." className="pl-9 h-11 border-none bg-white shadow-inner rounded-xl" value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} /></div>
              <div className="w-[220px]"><Select value={consultantFilter} onValueChange={setConsultantFilter}><SelectTrigger className="h-11 rounded-xl bg-white"><SelectValue placeholder="Consulente" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem>{users.filter(u=>u.role!=='ufficio').map(u=>(<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}</SelectContent></Select></div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-12 pb-20">{kanbanColumns.map(column => {
              const tasks = filteredTasks.filter(t => (t.kanbanColumnId ? t.kanbanColumnId === column.id : column.status === (t.isSuspended ? 'suspended' : t.status)));
              return (
                <div key={column.id} className="space-y-6 animate-in fade-in" onDrop={(e)=>{const taskId = e.dataTransfer.getData("taskId"); handleMoveTask(taskId, column);}} onDragOver={(e)=>e.preventDefault()}>
                  <div className="flex items-center gap-3 px-4"><div className={cn("h-3 w-3 rounded-full", column.status==='completed'?"bg-green-600":column.status==='in_progress'?"bg-blue-600":column.status==='suspended'?"bg-orange-600":"bg-slate-400")} /><h3 className="font-black uppercase text-sm tracking-widest">{column.title}</h3><Badge variant="secondary" className="text-[10px] font-black">{tasks.length}</Badge><div className="h-px flex-1 bg-slate-100 ml-4" /></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {tasks.map(task => (
                      <Card key={task.id} draggable onDragStart={(e)=>{e.dataTransfer.setData("taskId", task.id);}} className={cn("cursor-grab active:cursor-grabbing border-none shadow-sm hover:shadow-xl transition-all rounded-[1.5rem] bg-white", task.isSuspended && "ring-1 ring-orange-200", task.isUrgent && "ring-2 ring-red-500")} onClick={()=>setViewingContractId(task.id)}>
                        <CardContent className="p-5 space-y-4">
                          <div className="flex items-start justify-between"><div><span className="font-black text-[10px] text-primary uppercase">{task.id}</span><p className="font-black text-xs text-slate-800 uppercase line-clamp-2 mt-1">{task.clientName}</p></div><GripVertical className="h-4 w-4 text-slate-200" /></div>
                          <div className="space-y-1.5"><div className="flex justify-between items-center text-[9px] font-black uppercase text-slate-400"><span>Checklist</span><span>{task.progress}%</span></div><Progress value={task.progress} className="h-1 shadow-inner bg-slate-100" /></div>
                          <div className="flex items-center justify-between pt-2 border-t border-slate-50"><Badge variant="outline" className="text-[9px] font-black uppercase h-5">{safeFormatDate(task.deadline)}</Badge></div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              );
            })}</div>
          </CardContent>
        </Card>

        {/* Modal Dettaglio Pratica Sincronizzata */}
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
                  <ScrollArea className="flex-1 p-10"><div className="max-w-5xl mx-auto space-y-10 pb-20"><div className="grid grid-cols-1 md:grid-cols-2 gap-8"><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><Building2 className="h-3 w-3" /> Anagrafica Cliente</h4><div><p className="font-black text-lg text-slate-800 uppercase">{selectedViewClient?.name}</p><p className="text-[10px] font-bold text-slate-500 uppercase">{selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p></div></Card><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline Pratica</h4><div className="grid grid-cols-2 gap-4"><div><p className="text-[9px] font-black text-slate-400 uppercase">Sottoscrizione</p><p className="font-bold text-xs">{safeFormatDate(selectedViewContract?.startDate || "")}</p></div><div><p className="text-[9px] font-black text-primary uppercase">Scadenza Tecnica</p><p className="font-black text-xs text-primary">{safeFormatDate(selectedViewContract?.technicalDeadline || "")}</p></div></div></Card></div><div className="grid grid-cols-1 md:grid-cols-2 gap-8"><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><div className="flex items-center justify-between border-b pb-2"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><MessageSquare className="h-3 w-3" /> Note Comunicazioni Ufficio</h4></div><div className="p-4 bg-slate-50 rounded-2xl border border-dashed text-xs font-medium text-slate-600 italic whitespace-pre-wrap">{selectedViewContract?.officeNotes || "Nessuna nota acquisita in fase di contratto."}</div></Card><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><div className="flex items-center justify-between border-b pb-2"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><Paperclip className="h-3 w-3" /> Allegati Pratica</h4>{isAdminOrOffice && (<Button variant="outline" size="sm" className="h-6 rounded-lg font-black text-[8px] uppercase gap-1 border-primary text-primary" onClick={() => detailAttachmentInputRef.current?.click()} disabled={isUploadingAttachment}><Upload className="h-2.5 w-2.5" /> Aggiungi</Button>)}<input type="file" className="hidden" ref={detailAttachmentInputRef} onChange={handleUploadDetailAttachment} /></div><div className="space-y-2">{selectedViewContract?.attachments?.map((file: any, i: number) => (<div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl group"><div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => file.url && window.open(file.url, '_blank')}><FileText className="h-4 w-4 text-primary" /><div className="flex flex-col"><span className="text-xs font-bold text-slate-700 truncate max-w-[180px]">{file.name}</span><span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span></div></div></div>))}</div></Card></div><div className="space-y-6"><h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2 px-2"><Layers className="h-4 w-4 text-primary" /> Prestazioni e Partecipanti</h4>{selectedViewContract?.items?.map((item: ContractLineItem, idx: number) => (<Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden"><div className="p-6 bg-slate-50/50 flex items-center justify-between border-b"><div><p className="font-black text-sm text-slate-800 uppercase">{item.name}</p><p className="text-[9px] font-bold text-muted-foreground uppercase">Quantità: {item.qty} • Prezzo: €{item.price.toLocaleString('it-IT')}</p></div><Badge variant="outline" className="font-black text-[9px] uppercase">{item.status}</Badge></div>{item.trainees && item.trainees.length > 0 && (<div className="p-6 space-y-4"><p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Elenco Corsisti ({item.trainees.length})</p><div className="grid grid-cols-1 md:grid-cols-2 gap-3">{item.trainees.map((t: TraineeInfo, tIdx: number) => (<div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-1 border border-slate-100"><div className="flex items-center justify-between"><span className="font-black text-xs text-slate-700 uppercase">{t.name}</span>{t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}</div><div className="grid grid-cols-2 gap-2 text-[9px] font-bold text-slate-500 uppercase"><span>Mansione: {t.jobRole || 'N/D'}</span><span className="text-right">{t.birthPlace}, {safeFormatDate(t.birthDate || "")}</span></div></div>))}</div></div>)}</Card>))}</div></div></ScrollArea>
                </TabsContent>
                <TabsContent value="management" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0"><ScrollArea className="flex-1 p-10"><div className="max-w-5xl mx-auto space-y-12"><Card className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden"><CardHeader className="bg-slate-50/80 border-b py-4"><div className="flex items-center gap-3"><div className="p-2 bg-blue-600 text-white rounded-xl shadow-sm"><Users className="h-5 w-5" /></div><div><CardTitle className="text-sm font-black uppercase tracking-tight">Assegnazione Team Operativo</CardTitle></div></div></CardHeader><CardContent className="p-6"><div className="grid grid-cols-2 md:grid-cols-4 gap-4">{users.filter(u => u.role === 'ufficio' || u.role === 'superadmin').map(u => (<div key={u.id} className={cn("flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer hover:bg-slate-50", (selectedViewContract?.globalAssignedToIds || []).includes(u.id) ? "border-blue-600 bg-blue-50" : "border-slate-100")} onClick={() => toggleAssignment(selectedViewContract!.id, u.id)}><Checkbox checked={(selectedViewContract?.globalAssignedToIds || []).includes(u.id)} onCheckedChange={() => toggleAssignment(selectedViewContract!.id, u.id)} /><div className="flex flex-col min-w-0"><span className="text-xs font-black text-slate-700 uppercase truncate">{u.name}</span><span className="text-[8px] font-bold text-muted-foreground uppercase">{u.role}</span></div></div>))}</div></CardContent></Card>
                  <div className="space-y-6"><div className="flex items-center justify-between border-b pb-3"><h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><ShieldCheck className="h-4 w-4" /> Checklist Amministrativa Globale</h4><Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-primary" onClick={() => { setTargetTemplateContractId(selectedViewContract!.id); setTargetTemplateItemIdx('global'); setIsTemplateModalOpen(true); }}><FolderPlus className="h-3 w-3 mr-1" /> Importa Template</Button></div><div className="space-y-3"><div className="flex gap-2 max-w-2xl"><Input placeholder="Nuovo compito..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedViewContract?.id}-global`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedViewContract?.id}-global`]: e.target.value })} /><Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(selectedViewContract!.id, 'global')}><Plus className="h-4 w-4" /></Button></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{selectedViewContract?.globalChecklist?.map((item, cIdx) => (<div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all shadow-sm group", item.completed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100")}><Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(selectedViewContract!.id, 'global', item.id)} /><div className="flex-1"><p className={cn("text-xs font-bold uppercase", item.completed && "line-through text-slate-400")}>{item.label}</p>{item.completed && item.completedAt && (<p className="text-[8px] font-black text-green-600 uppercase mt-0.5">{item.completedBy} • {item.completedAt}</p>)}</div><div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveCheckItem(selectedViewContract!.id, 'global', item.id)}><Trash2 className="h-3.5 w-3.5" /></Button></div></div>))}</div></div></div>
                </div></ScrollArea></TabsContent>
                <TabsContent value="preview" className="flex-1 overflow-hidden m-0 p-0 bg-slate-200/50 data-[state=active]:flex data-[state=active]:flex-col min-h-0"><ScrollArea className="flex-1 w-full"><div className="p-10 flex flex-col items-center pb-20"><div id="contract-graphical-view" className="w-full max-w-[210mm] bg-white shadow-2xl p-[10mm] min-h-[297mm] text-slate-800 flex flex-col font-serif relative box-border rounded-lg"><div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10"><div className="space-y-2">{currentLogo && <img src={currentLogo} alt="Logo" width="160" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings.name}</h2><div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">Sede Legale: {companySettings.legalAddress}, {companySettings.city} ({companySettings.province})<br />P.IVA {companySettings.vatNumber} - Numero Verde {companySettings.phone}<br />Email: {companySettings.email} - Web: {companySettings.website}</div></div><div className="text-right space-y-1"><h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Contratto Servizi</h1><p className="text-sm font-black text-primary uppercase tracking-widest">Protocollo: {selectedViewContract?.id}</p><p className="text-[10px] font-bold text-slate-400">Data Sottoscrizione: {safeFormatDate(selectedViewContract?.startDate || "")}</p></div></div><div className="grid grid-cols-2 gap-12 mb-12"><div className="space-y-3"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3><div className="space-y-1"><p className="text-lg font-black text-slate-800 uppercase">{selectedViewClient?.name}</p><p className="text-[10px] font-medium text-slate-600">Sede Operativa: {selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p><p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {selectedViewClient?.vatNumber}</p><p className="text-[10px] font-medium text-slate-600">Email: {selectedViewClient?.email}</p></div></div><div className="space-y-3 text-right"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Incaricato</h3><p className="text-sm font-black text-slate-800 uppercase">{users.find(u => u.id === selectedViewContract?.createdBy)?.name}</p><p className="text-[10px] font-medium text-slate-500 mt-1">{companySettings.name}</p></div></div><div className="space-y-6 mb-12"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Oggetto della Commissione</h3><div className="border rounded-xl overflow-hidden shadow-sm"><table style={{ width: '100%', borderCollapse: 'collapse' }}><thead style={{ background: '#f8fafc' }}><tr><th style={{ textAlign: 'left', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>Descrizione Servizio</th><th style={{ textAlign: 'center', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>Qtà</th><th style={{ textAlign: 'right', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>IVA %</th><th style={{ textAlign: 'right', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>Prezzo Un.</th><th style={{ textAlign: 'right', padding: '12px', fontSize: '9px', textTransform: 'uppercase' }}>Totale Riga</th></tr></thead><tbody>{selectedViewContract?.items?.map((item, idx) => { const billableQty = item.trainees && item.trainees.length > 0 ? item.trainees.filter(t => !t.isFree).length : (item.qty || 1); const adjType = selectedViewContract.adjustmentType || 'none'; const adjPerc = selectedViewContract.adjustmentPercentage || 0; const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1); const itemTaxable = (item.price * billableQty) * adjFactor; return (<tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}><td style={{ padding: '12px', fontSize: '11px', fontWeight: 'bold' }}>{item.name}</td><td style={{ padding: '12px', fontSize: '11px', textAlign: 'center' }}>{item.qty}</td><td style={{ padding: '12px', fontSize: '11px', textAlign: 'right' }}>{item.taxRate ?? 22}%</td><td style={{ padding: '12px', fontSize: '11px', textAlign: 'right' }}>€{item.price.toLocaleString('it-IT')}</td><td style={{ padding: '12px', fontSize: '11px', textAlign: 'right', fontWeight: 'bold', color: '#456BB8' }}>€{itemTaxable.toLocaleString('it-IT')}</td></tr>); })}</tbody></table></div></div><div className="grid grid-cols-2 gap-8 mb-16" style={{ pageBreakInside: 'avoid' }}><div className="space-y-4"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Modalità di Pagamento</h3><div className="p-4 bg-slate-50 rounded-xl border border-slate-200 shadow-inner"><p className="text-[10px] font-black uppercase text-slate-700">{selectedViewContract?.paymentMethod?.replace('_', ' ')}</p>{selectedViewContract?.paymentMethod === 'bonifico' && (<div className="mt-2 space-y-1"><p className="text-[9px] text-slate-500 font-bold uppercase">Coordinate Bancarie {companySettings.name}</p><p className="text-xs font-mono font-bold text-primary">{companySettings.iban}</p></div>)}</div></div><div className="space-y-2 bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-inner h-fit self-end"><div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest"><span>Imponibile Lordo</span><span>€{selectedViewContract?.value?.toLocaleString('it-IT')}</span></div><div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest"><span>IVA Totale</span><span>{(() => { const adjType = selectedViewContract?.adjustmentType || 'none'; const adjPerc = selectedViewContract?.adjustmentPercentage || 0; const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1); const vats = (selectedViewContract?.items || []).reduce((acc, it) => { const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : it.qty; const itemTaxable = (it.price * billableCount) * adjFactor; return acc + (itemTaxable * (it.taxRate ?? 22) / 100); }, 0); return `€${vats.toLocaleString('it-IT')}`; })()}</span></div><div className="h-px bg-slate-200 my-2"></div><div className="flex justify-between text-lg font-black text-primary"><span>TOTALE CONTRATTO</span><span>{(() => { const taxable = selectedViewContract?.value || 0; const adjType = selectedViewContract?.adjustmentType || 'none'; const adjPerc = selectedViewContract?.adjustmentPercentage || 0; const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1); const vats = (selectedViewContract?.items || []).reduce((acc, it) => { const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : it.qty; const itemTaxable = (it.price * billableCount) * adjFactor; return acc + (itemTaxable * (it.taxRate ?? 22) / 100); }, 0); return `€${(taxable + vats).toLocaleString('it-IT')}`; })()}</span></div></div></div><div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200" style={{ pageBreakInside: 'avoid' }}><div className="flex-1 text-center"><p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">Firma del Committente</p>{selectedViewContract?.signature?.data && <img src={selectedViewContract.signature.data} alt="Firma" className="h-16 mx-auto object-contain" />}{selectedViewContract?.signature?.method === 'otp' && (<div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center justify-center gap-2"><CheckCircle className="h-3 w-3" /> Validato tramite OTP WhatsApp</div>)}{selectedViewContract?.signature?.method === 'email_otp' && (<div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center justify-center gap-2"><CheckCircle className="h-3 w-3" /> Validato tramite OTP Email</div>)}</div><div className="flex-1 text-right"><p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">Per Accettazione {companySettings.name}</p><p className="text-sm font-black text-slate-800 uppercase">{users.find(u => u.id === selectedViewContract?.createdBy)?.name}</p></div></div></div></div></ScrollArea></TabsContent>
              </Tabs>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0"><Button variant="outline" onClick={() => setViewingContractId(null)} className="font-bold rounded-2xl h-12 px-10">Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Template Checklist */}
        <Dialog open={isTemplateModalOpen} onOpenChange={setIsTemplateModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden"><DialogHeader className="p-8 border-b bg-slate-50/50"><DialogTitle className="text-2xl font-black uppercase flex items-center gap-3"><ListChecks className="h-8 w-8 text-primary" /> Seleziona Template</DialogTitle></DialogHeader><div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto">{checklistTemplates.map(tpl => (<Card key={tpl.id} className="p-5 rounded-2xl border-2 border-transparent bg-slate-50/50 hover:bg-white hover:border-primary/20 hover:shadow-md transition-all cursor-pointer group" onClick={() => handleImportChecklistTemplate(tpl)}><div className="flex items-center justify-between"><div><h4 className="font-black uppercase text-sm text-slate-800">{tpl.name}</h4><p className="text-[10px] font-bold text-muted-foreground uppercase">{tpl.items.length} voci</p></div><Plus className="h-5 w-5 text-slate-300 group-hover:text-primary" /></div></Card>))}</div></DialogContent>
        </Dialog>

        <Dialog open={isSuspensionModalOpen} onOpenChange={setIsSuspensionModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden"><DialogHeader className="p-8 bg-amber-50 border-b border-amber-100"><DialogTitle className="text-xl font-black text-amber-900">Blocco Lavorazione</DialogTitle></DialogHeader><div className="p-8 bg-white"><div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Motivo Sospensione *</Label><Textarea placeholder="Indica il motivo..." className="min-h-[150px] rounded-2xl border-slate-200 bg-slate-50 font-medium" value={suspensionData} onChange={e=>setSuspensionReason(e.target.value)} /></div></div><DialogFooter className="p-8 bg-slate-50 border-t"><Button onClick={handleConfirmSuspension} disabled={!suspensionData.trim()} className="bg-amber-600 hover:bg-amber-700 text-white font-black px-10 rounded-xl h-12 w-full">Segnala Sospensione</Button></DialogFooter></DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
