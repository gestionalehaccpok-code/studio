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
  Layers, 
  Paperclip, 
  MessageSquare, 
  MessageCircle,
  History as HistoryIcon, 
  CheckCircle, 
  UserCheck, 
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
  PlusCircle,
  Percent,
  FileEdit,
  PenTool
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

const DEFAULT_COLUMNS: KanbanColumn[] = [
  { id: 'col-1', title: 'In Attesa', status: 'pending', order: 0 },
  { id: 'col-2', title: 'In Lavorazione', status: 'in_progress', order: 1 },
  { id: 'col-3', title: 'Completate', status: 'completed', order: 2 },
  { id: 'col-4', title: 'Sospensioni', status: 'suspended', order: 3 },
];

const calculateTotalLordoForContract = (contract: Contract) => {
  const items = contract.items || [];
  const adjType = contract.adjustmentType || 'none';
  const adjPerc = contract.adjustmentPercentage || 0;
  const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
  let totalTaxable = 0;
  let totalVat = 0;
  items.forEach(item => {
    const billableCount = (item.trainees && item.trainees.length > 0) ? item.trainees.filter(t => !t.isFree).length : (item.qty || 1);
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
  const { services: catalogServices, checklistTemplates, companySettings } = useServices();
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
  const [newCheckLabels, setNewCheckLabels] = useState<Record<string, string>>({});
  const [isSuspensionModalOpen, setIsSuspensionModalOpen] = useState(false);
  const [suspensionData, setSuspensionReason] = useState("");
  const [targetContractId, setTargetContractId] = useState<string | null>(null);
  const [targetItemIdx, setTargetItemIdx] = useState<number | null>(null);
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [resolutionContractId, setResolutionContractId] = useState<string | null>(null);
  const [resolutionMessage, setResolutionMessage] = useState("");
  const [resolutionFiles, setResolutionFiles] = useState<Array<{ name: string, size: string, file: File }>>([]);
  const [isResolving, setIsResolving] = useState(false);
  const resolutionFileInputRef = useRef<HTMLInputElement>(null);

  const kanbanColumns = useMemo(() => (companySettings.kanbanColumns || DEFAULT_COLUMNS).sort((a, b) => a.order - b.order), [companySettings.kanbanColumns]);

  useEffect(() => { setIsMounted(true); }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio', [currentUserProfile]);

  const globalTasks = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    const profileId = currentUserProfile.id;
    return jobs.filter(job => (job.status === 'active' || job.status === 'scheduled') && job.status !== 'archived').filter(job => {
        const isAssignedToMe = (job.globalAssignedToIds || []).includes(profileId);
        const hasAnyAssignment = (job.globalAssignedToIds || []).length > 0;
        if (isAdminOrOffice && showAllOfficeTasks) return hasAnyAssignment;
        return isAssignedToMe;
      }).map(job => {
        const client = clients.find(c => c.id === job.clientId);
        const totalChecks = (job.globalChecklist?.length || 0) + (job.items?.flatMap(i => i.operationalChecklist || []).length || 0);
        const completedChecks = (job.globalChecklist?.filter(c => c.completed).length || 0) + (job.items?.flatMap(i => i.operationalChecklist || []).filter(c => c.completed).length || 0);
        return { id: job.id, name: client?.name || job.id, clientName: client?.name || "N/D", deadline: job.technicalDeadline || job.startDate, status: job.globalStatus || 'pending', kanbanColumnId: job.kanbanColumnId, isSuspended: job.items?.some(i => i.status === 'suspended'), isUrgent: job.isUrgent || false, progress: totalChecks > 0 ? Math.round((completedChecks / totalChecks) * 100) : 0, createdBy: job.createdBy };
      }).sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, currentUserProfile, clients, isMounted, isAdminOrOffice, showAllOfficeTasks]);

  const selectedViewContract = useMemo(() => jobs.find(j => j.id === viewingContractId), [jobs, viewingContractId]);
  const selectedViewClient = useMemo(() => clients.find(c => c.id === selectedViewContract?.clientId), [clients, selectedViewContract]);

  const handleToggleChecklistItem = (contractId: string, itemIdx: number | 'global', checklistId: string) => {
    const job = jobs.find(j => j.id === contractId);
    if (!job || !currentUserProfile) return;
    let updatedItems = job.items ? JSON.parse(JSON.stringify(job.items)) : [];
    let updatedGlobalChecklist = job.globalChecklist ? JSON.parse(JSON.stringify(job.globalChecklist)) : [];
    if (itemIdx === 'global') {
      updatedGlobalChecklist = updatedGlobalChecklist.map((chk: any) => { if (chk.id === checklistId) { const isDone = !chk.completed; return { ...chk, completed: isDone, completedAt: isDone ? format(new Date(), 'dd-MM-yyyy HH:mm') : null, completedBy: isDone ? currentUserProfile.name : null }; } return chk; });
    } else {
      const item = updatedItems[itemIdx];
      const subList = item.operationalChecklist ? [...item.operationalChecklist] : [];
      const cIdx = subList.findIndex((c: any) => c.id === checklistId);
      if (cIdx !== -1) {
        const isDone = !subList[cIdx].completed;
        subList[cIdx] = { ...subList[cIdx], completed: isDone, completedAt: isDone ? format(new Date(), 'dd-MM-yyyy HH:mm') : null, completedBy: isDone ? currentUserProfile.name : null };
        item.operationalChecklist = subList;
        if (item.status !== 'suspended') { const completedCount = subList.filter((c: any) => c.completed).length; if (completedCount === subList.length && subList.length > 0) item.status = 'completed'; else if (completedCount > 0) item.status = 'in_progress'; else item.status = 'pending'; }
      }
    }
    const allChecks = [...updatedGlobalChecklist, ...updatedItems.flatMap((i: any) => i.operationalChecklist || [])];
    let newGS: 'pending' | 'in_progress' | 'completed' = job.globalStatus || 'pending';
    if (allChecks.length > 0) { const done = allChecks.filter((c: any) => c.completed).length; if (done === allChecks.length) newGS = 'completed'; else if (done > 0) newGS = 'in_progress'; else newGS = 'pending'; }
    updateJob(contractId, { items: updatedItems, globalChecklist: updatedGlobalChecklist, globalStatus: newGS });
  };

  const handleAddCustomCheck = (contractId: string, itemIdx: number | 'global') => {
    const key = `${contractId}-${itemIdx}`;
    const label = newCheckLabels[key];
    if (!label?.trim()) return;
    const job = jobs.find(j => j.id === contractId);
    if (!job) return;
    const newCheck: OperationalChecklistItem = { id: `CHK-OFF-${Date.now()}`, label: label.trim(), completed: false };
    if (itemIdx === 'global') {
      updateJob(contractId, { globalChecklist: [...(job.globalChecklist || []), newCheck] });
    } else {
      const nextItems = job.items ? JSON.parse(JSON.stringify(job.items)) : [];
      if (nextItems[itemIdx as number]) {
        nextItems[itemIdx as number].operationalChecklist = [...(nextItems[itemIdx as number].operationalChecklist || []), newCheck];
        updateJob(contractId, { items: nextItems });
      }
    }
    setNewCheckLabels({ ...newCheckLabels, [key]: "" });
  };

  const handleRemoveCheckItem = (contractId: string, itemIdx: number | 'global', checkId: string) => {
    const job = jobs.find(j => j.id === contractId);
    if (!job) return;
    if (itemIdx === 'global') {
      updateJob(contractId, { globalChecklist: (job.globalChecklist || []).filter((c: any) => c.id !== checkId) });
    } else {
      const nextItems = JSON.parse(JSON.stringify(job.items));
      nextItems[itemIdx].operationalChecklist = (nextItems[itemIdx].operationalChecklist || []).filter((c: any) => c.id !== checkId);
      updateJob(contractId, { items: nextItems });
    }
  };

  const handleMoveTask = (taskId: string, column: KanbanColumn) => {
    if (!isAdminOrOffice) return;
    const job = jobs.find(j => j.id === taskId);
    if (!job) return;
    if (column.status === 'suspended') {
      const idx = job.items?.findIndex(it => it.status !== 'completed' && it.status !== 'suspended');
      if (idx !== undefined && idx !== -1) { setTargetContractId(taskId); setTargetItemIdx(idx); setIsSuspensionModalOpen(true); }
    } else {
      updateJob(taskId, { globalStatus: column.status, kanbanColumnId: column.id });
    }
  };

  const handleOnDrop = (e: React.DragEvent, column: KanbanColumn) => { e.preventDefault(); const taskId = e.dataTransfer.getData("taskId"); handleMoveTask(taskId, column); };

  if (!isMounted || !currentUserProfile) return null;

  return (
    <DashboardLayout fullWidth>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1"><h1 className="text-3xl font-black tracking-tighter">Workflow Lavorazioni</h1><p className="text-muted-foreground font-medium text-sm">Gestione visiva delle commesse assegnate all'ufficio.</p></div>
          <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-xl shadow-sm border"><Label htmlFor="toggle-all" className="text-[10px] font-black uppercase cursor-pointer">Visualizza Carico Totale</Label><Switch id="toggle-all" disabled={!isAdminOrOffice} checked={showAllOfficeTasks} onCheckedChange={setShowAllOfficeTasks} /></div>
        </div>

        <Card className="shadow-sm border-none bg-white overflow-hidden rounded-[2.5rem]">
          <CardHeader className="pb-4 border-b bg-slate-50/30">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-xl"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Cerca azienda o protocollo..." className="pl-9 h-11 border-none bg-white shadow-inner rounded-xl text-sm font-bold" value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} /></div>
              <div className="w-[220px]"><Select value={consultantFilter} onValueChange={setConsultantFilter}><SelectTrigger className="h-11 rounded-xl bg-white border-none shadow-inner text-sm font-bold"><SelectValue placeholder="Filtra Consulente" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti i consulenti</SelectItem>{users.filter(u=>u.role!=='ufficio').map(u=>(<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}</SelectContent></Select></div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-12 pb-20">
              {kanbanColumns.map(column => {
                const tasks = globalTasks.filter(t => t.kanbanColumnId ? t.kanbanColumnId === column.id : (t.isSuspended ? column.status === 'suspended' : column.status === t.status)).filter(t => t.clientName.toLowerCase().includes(searchQuery.toLowerCase()) || t.id.toLowerCase().includes(searchQuery.toLowerCase()));
                return (
                  <div key={column.id} className="space-y-6" onDrop={(e)=>handleOnDrop(e, column)} onDragOver={(e)=>e.preventDefault()}>
                    <div className="flex items-center gap-3 px-4"><div className={cn("h-3 w-3 rounded-full", column.status === 'pending' ? "bg-slate-400" : column.status === 'in_progress' ? "bg-blue-600" : column.status === 'completed' ? "bg-green-600" : "bg-orange-600")}/><h3 className="font-black uppercase text-sm tracking-widest text-slate-800">{column.title}</h3><Badge variant="secondary" className="text-[10px] font-black">{tasks.length}</Badge><div className="h-px flex-1 bg-slate-100 ml-4" /></div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                      {tasks.map(task => (
                        <Card key={task.id} draggable onDragStart={(e)=>{e.dataTransfer.setData("taskId", task.id)}} className="group cursor-grab active:cursor-grabbing border-2 transition-all rounded-[2rem] bg-white relative overflow-hidden shadow-md hover:shadow-xl" onClick={()=>setViewingContractId(task.id)}>
                          <CardContent className="p-6 space-y-4">
                            <div className="flex flex-col"><span className="font-black text-[10px] text-primary uppercase">{task.id}</span><span className="font-black text-xs text-slate-800 uppercase leading-tight line-clamp-2 mt-1">{task.clientName}</span></div>
                            <div className="space-y-2"><div className="flex justify-between items-center text-[9px] font-black uppercase text-slate-400"><span>Progressi</span><span className="text-primary">{task.progress}%</span></div><Progress value={task.progress} className="h-1" /></div>
                            <div className="flex items-center justify-between pt-3 border-t border-slate-50"><div className="flex items-center gap-1.5 text-[9px] font-black uppercase text-slate-500"><Calendar className="h-3 w-3"/>{task.deadline ? format(parseISO(task.deadline), 'dd-MM-yy') : '—'}</div><div className="h-6 w-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 shadow-sm"><User className="h-3 w-3"/></div></div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Dialog open={!!viewingContractId} onOpenChange={(open)=>!open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0"><div className="flex items-center gap-4"><div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">{selectedViewContract?.id}</DialogTitle><p className="font-bold text-[10px] uppercase text-primary mt-1">Dettaglio Pratica Contrattuale</p></div></div></DialogHeader>
            <div className="flex-1 overflow-hidden">
              {selectedViewContract ? (
                <Tabs defaultValue="management" className="flex-1 flex flex-col h-full">
                  <div className="px-8 border-b bg-white shrink-0"><TabsList className="bg-transparent border-none p-0 h-14"><TabsTrigger value="management" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px]">Lavorazione Ufficio</TabsTrigger><TabsTrigger value="info" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px]">Dettagli Tecnici</TabsTrigger></TabsList></div>
                  <TabsContent value="management" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col h-full"><ScrollArea className="flex-1 p-10"><div className="max-w-5xl mx-auto space-y-12 pb-12">
                    <div className="space-y-6"><div className="flex items-center justify-between border-b pb-3"><h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Checklist Amministrativa Globale</h4></div><div className="space-y-3"><div className="flex gap-2 max-w-2xl"><Input placeholder="Nuovo compito..." className="h-10 text-xs" value={newCheckLabels[`${selectedViewContract?.id}-global`] || ""} onChange={e => setNewCheckLabels({...newCheckLabels, [`${selectedViewContract?.id}-global`]: e.target.value})} /><Button size="sm" onClick={() => handleAddCustomCheck(selectedViewContract!.id, 'global')}><Plus className="h-4 w-4" /></Button></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{selectedViewContract?.globalChecklist?.map((item) => (<div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border bg-white shadow-sm")}><Checkbox checked={item.completed} onCheckedChange={()=>handleToggleChecklistItem(selectedViewContract!.id, 'global', item.id)} /><div className="flex-1"><p className={cn("text-xs font-bold uppercase", item.completed && "line-through text-slate-400")}>{item.label}</p></div><Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={()=>handleRemoveCheckItem(selectedViewContract!.id, 'global', item.id)}><Trash2 className="h-3.5 w-3.5"/></Button></div>))}</div></div></div>
                    <div className="space-y-8"><h4 className="text-[11px] font-black uppercase text-slate-500 border-b pb-3">Checklist Tecnica per Prestazione</h4>{selectedViewContract?.items?.map((item, idx) => (<Card key={idx} className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden"><div className="p-5 bg-slate-50/80 border-b flex items-center justify-between"><div className="flex items-center gap-4"><Briefcase className="h-5 w-5 text-primary" /><span className="text-sm font-black uppercase">{item.name}</span></div></div><div className="p-8 space-y-4"><div className="flex gap-2 max-w-2xl mb-4"><Input placeholder="Aggiungi compito specifico per questo servizio..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedViewContract?.id}-idx-${idx}`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedViewContract?.id}-idx-${idx}`]: e.target.value })} onKeyDown={e=>e.key==='Enter' && handleAddCustomCheck(selectedViewContract!.id, idx)} /><Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck(selectedViewContract!.id, idx)}><Plus className="h-4 w-4" /></Button></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{item.operationalChecklist?.map((chk) => (<div key={chk.id} className={cn("flex items-center gap-3 p-4 rounded-2xl border group/chk transition-all", chk.completed ? "bg-green-50/20 border-green-100" : "bg-white border-slate-100 shadow-sm")}><Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklistItem(selectedViewContract!.id, idx, chk.id)} /><div className="flex-1"><p className={cn("text-[10px] font-black uppercase leading-tight", chk.completed && "line-through text-slate-400")}>{chk.label}</p></div><Button variant="ghost" size="icon" className="h-6 w-6 text-destructive opacity-0 group-hover/chk:opacity-100" onClick={() => handleRemoveCheckItem(selectedViewContract!.id, idx, chk.id)}><Trash2 className="h-3.5 w-3.5" /></Button></div>))}</div></div></Card>))}</div>
                  </div></ScrollArea></TabsContent>
                  <TabsContent value="info" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0"><ScrollArea className="flex-1 p-10"><div className="max-w-5xl mx-auto space-y-10 pb-20"><Card className="p-8 rounded-[2.5rem] bg-white space-y-6"><h4 className="text-[11px] font-black uppercase text-primary border-b pb-2 flex items-center gap-2"><Building2 className="h-4 w-4" /> Anagrafica Cliente</h4><div className="space-y-6"><p className="font-black text-xl text-slate-800 uppercase">{selectedViewClient?.name}</p><p className="text-xs font-medium text-slate-600 uppercase">{selectedViewClient?.address}, {selectedViewClient?.city} ({selectedViewClient?.province})</p></div></Card></div></ScrollArea></TabsContent>
                </Tabs>
              ) : <div className="flex-1 flex items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" className="rounded-xl font-black px-10" onClick={()=>setViewingContractId(null)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
