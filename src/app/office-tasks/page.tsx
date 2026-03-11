
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  ClipboardList, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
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
  Wallet
} from "lucide-react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useState, useMemo, useEffect, useRef } from "react";
import { format, parseISO, isBefore } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { downloadPdf } from "@/lib/pdf-export";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

export default function OfficeTasksPage() {
  const { jobs, updateJob } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const { addNotification } = useNotifications();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isMounted, setIsMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedTasks, setExpandedTasks] = useState<string[]>([]);

  // Completion Modal State
  const [completingTask, setCompletingTask] = useState<any | null>(null);
  const [completionNotes, setCompletionNotes] = useState("");
  const [completionFiles, setCompletionFiles] = useState<Array<{ name: string, size: string, url?: string }>>([]);

  // Suspension Modal State
  const [suspendingTask, setSuspendingTask] = useState<any | null>(null);
  const [suspensionReason, setSuspensionReason] = useState("");

  // Contract View State
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [chatMessage, setChatMessage] = useState("");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const viewingContract = useMemo(() => 
    jobs.find(j => j.id === viewingContractId) || null, 
    [jobs, viewingContractId]
  );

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

  const myTasks = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];

    const profileId = currentUserProfile.id;
    const tasks: any[] = [];
    
    // Only process tasks from ACTIVE contracts (not scheduled ones)
    jobs.filter(j => j.status === 'active').forEach(job => {
      if (job.items) {
        job.items.forEach((item, index) => {
          if (item.assignedToIds?.includes(profileId)) {
            const client = clients.find(c => c.id === job.clientId);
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
    if (!job || !job.items) return;

    const task = myTasks.find(t => t.contractId === contractId && t.itemIndex === itemIndex);

    if (newStatus === 'completed') {
      setCompletingTask(task);
      setCompletionNotes("");
      setCompletionFiles([]);
      return;
    }

    if (newStatus === 'suspended') {
      setSuspendingTask(task);
      setSuspensionReason("");
      return;
    }

    const newItems = [...job.items];
    newItems[itemIndex] = { ...newItems[itemIndex], status: newStatus as any };
    updateJob(contractId, { items: newItems });
    
    toast({
      title: "Stato Aggiornato",
      description: `La lavorazione è stata segnata come ${newStatus.replace('_', ' ')}.`,
    });
  };

  const handleToggleChecklistItem = (contractId: string, itemIndex: number, checklistId: string) => {
    const job = jobs.find(j => j.id === contractId);
    if (!job || !job.items || !currentUserProfile) return;

    const newItems = [...job.items];
    const checklist = [...(newItems[itemIndex].operationalChecklist || [])];
    const checkIndex = checklist.findIndex(i => i.id === checklistId);
    
    if (checkIndex !== -1) {
      const isCompleted = !checklist[checkIndex].completed;
      checklist[checkIndex] = {
        ...checklist[checkIndex],
        completed: isCompleted,
        completedAt: isCompleted ? format(new Date(), 'dd/MM/yyyy HH:mm') : undefined,
        completedBy: isCompleted ? currentUserProfile.name : undefined
      };
      newItems[itemIndex].operationalChecklist = checklist;
      updateJob(contractId, { items: newItems });
    }
  };

  const handleFinalizeCompletion = () => {
    if (!completingTask) return;

    const job = jobs.find(j => j.id === completingTask.contractId);
    if (!job || !job.items) return;

    const newItems = [...job.items];
    newItems[completingTask.itemIndex] = { 
      ...newItems[completingTask.itemIndex], 
      status: 'completed',
      completionNotes: completionNotes,
      completionAttachments: completionFiles
    };

    updateJob(completingTask.contractId, { items: newItems });
    
    toast({
      title: "Lavorazione Completata",
      description: "Documentazione salvata e attività archiviata con successo.",
    });

    setCompletingTask(null);
  };

  const handleFinalizeSuspension = () => {
    if (!suspendingTask || !suspensionReason.trim() || !currentUserProfile) return;

    const job = jobs.find(j => j.id === suspendingTask.contractId);
    if (!job || !job.items) return;

    const newItems = [...job.items];
    newItems[suspendingTask.itemIndex] = { 
      ...newItems[suspendingTask.itemIndex], 
      status: 'suspended',
      suspensionInfo: {
        reason: suspensionReason,
        date: format(new Date(), 'dd/MM/yyyy HH:mm'),
        authorId: currentUserProfile.id
      }
    };

    updateJob(suspendingTask.contractId, { items: newItems });

    // Notifica al consulente
    if (job.createdBy) {
      addNotification({
        userId: job.createdBy,
        title: "Lavorazione Sospesa",
        message: `L'ufficio ha sospeso il servizio "${suspendingTask.name}" per il cliente ${suspendingTask.clientName}. Motivo: ${suspensionReason}`,
        type: 'suspension'
      });
    }
    
    toast({
      title: "Lavorazione Sospesa",
      description: "La motivazione è stata salvata e il consulente è stato notificato.",
    });

    setSuspendingTask(null);
    setSuspensionReason("");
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map(file => ({
        name: file.name,
        size: (file.size / 1024).toFixed(1) + " KB",
        url: URL.createObjectURL(file)
      }));
      setCompletionFiles(prev => [...prev, ...newFiles]);
    }
  };

  const removeFile = (idx: number) => {
    setCompletionFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="bg-slate-50 text-slate-600 border-slate-200 uppercase text-[9px] font-black">In attesa</Badge>;
      case 'in_progress':
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 uppercase text-[9px] font-black">In corso</Badge>;
      case 'completed':
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 uppercase text-[9px] font-black">Completato</Badge>;
      case 'suspended':
        return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 uppercase text-[9px] font-black">Sospeso</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Le mie Lavorazioni</h1>
            <p className="text-muted-foreground font-medium text-sm">Gestione operativa e monitoraggio avanzamento delle attività assegnate.</p>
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
                {(searchQuery || statusFilter !== "all") && (
                  <Button variant="ghost" size="icon" onClick={() => { setSearchQuery(""); setStatusFilter("all"); }} className="h-10 w-10 rounded-xl">
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50 hover:bg-slate-50/50">
                  <TableHead className="font-black uppercase text-[10px] py-4 pl-6">Stato</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Prestazione / Servizio</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Cliente</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Scadenza</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Riferimento</TableHead>
                  <TableHead className="text-right font-black uppercase text-[10px] pr-6">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTasks.map((task) => {
                  const isOverdue = parseISO(task.deadline) < new Date() && task.status !== 'completed';
                  const isExpanded = expandedTasks.includes(task.uniqueId);
                  const checklistCount = task.operationalChecklist?.length || 0;
                  const completedCount = task.operationalChecklist?.filter((i: any) => i.completed).length || 0;

                  return (
                    <React.Fragment key={task.uniqueId}>
                      <TableRow className={cn("hover:bg-slate-50/50 transition-colors border-b-0", isExpanded && "bg-primary/5 hover:bg-primary/5")}>
                        <TableCell className="pl-6">{getStatusBadge(task.status)}</TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-slate-800">{task.name}</span>
                              {checklistCount > 0 && (
                                <Badge variant="secondary" className="text-[8px] font-black h-4 px-1.5 bg-white text-primary border-primary/10">
                                  {completedCount}/{checklistCount} TASK
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">QTÀ: {task.qty}</span>
                              {checklistCount > 0 && (
                                <button 
                                  onClick={() => toggleExpand(task.uniqueId)}
                                  className="text-[10px] font-black text-primary uppercase flex items-center gap-1 hover:underline underline-offset-2"
                                >
                                  {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                                  {isExpanded ? "Nascondi Checklist" : "Vedi Checklist"}
                                </button>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 font-medium text-sm text-slate-600">
                            <Building2 className="h-3.5 w-3.5 opacity-50" />
                            {task.clientName}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className={cn("flex items-center gap-2 font-bold text-xs", isOverdue ? "text-red-600" : "text-slate-600")}>
                            <CalendarDays className="h-3.5 w-3.5 opacity-70" />
                            {format(parseISO(task.deadline), 'dd/MM/yyyy')}
                            {isOverdue && <AlertCircle className="h-3 w-3 animate-pulse" />}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-black text-muted-foreground uppercase">{task.contractId}</span>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-7 w-7 text-primary hover:bg-primary/10"
                              onClick={() => setViewingContractId(task.contractId)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-2">
                            {task.status === 'pending' && (
                              <Button 
                                size="sm" 
                                className="h-8 gap-2 font-black text-[10px] uppercase shadow-lg shadow-blue-100 bg-blue-600 hover:bg-blue-700"
                                onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'in_progress')}
                              >
                                <PlayCircle className="h-3.5 w-3.5" /> Inizia
                              </Button>
                            )}
                            {task.status === 'in_progress' && (
                              <>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="h-8 gap-2 border-red-200 text-red-600 hover:bg-red-50 font-bold text-[10px] uppercase"
                                  onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'suspended')}
                                >
                                  <PauseCircle className="h-3.5 w-3.5" /> Sospendi
                                </Button>
                                <Button 
                                  size="sm" 
                                  className="h-8 gap-2 bg-green-600 hover:bg-green-700 font-black text-[10px] uppercase shadow-lg shadow-green-100"
                                  onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'completed')}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" /> Completa
                                </Button>
                              </>
                            )}
                            {task.status === 'suspended' && (
                              <Button 
                                size="sm" 
                                className="h-8 gap-2 bg-primary hover:bg-primary/90 font-black text-[10px] uppercase shadow-lg shadow-primary/10"
                                onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'in_progress')}
                              >
                                <RefreshCw className="h-3.5 w-3.5" /> Riprendi
                              </Button>
                            )}
                            {task.status === 'completed' && (
                              <Badge className="bg-green-50 text-green-700 border-green-200 uppercase text-[9px] font-black h-8 px-3">
                                <CheckCircle2 className="h-3 w-3 mr-1.5" /> Lavoro Eseguito
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>

                      {/* Expandable Checklist Row */}
                      {isExpanded && (
                        <TableRow className="bg-primary/[0.03] border-b-2 border-primary/10">
                          <TableCell colSpan={6} className="p-0">
                            <div className="px-6 py-6 animate-in slide-in-from-top-2 duration-300">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                  <div className="flex items-center justify-between mb-2">
                                    <h4 className="text-[11px] font-black uppercase text-primary tracking-widest flex items-center gap-2">
                                      <ListTodo className="h-4 w-4" /> Checklist Operativa
                                    </h4>
                                    <span className="text-[10px] font-bold text-muted-foreground">{completedCount} su {checklistCount} completati</span>
                                  </div>
                                  <div className="grid grid-cols-1 gap-2 bg-white p-4 rounded-2xl border shadow-sm">
                                    {task.operationalChecklist.map((item: any) => (
                                      <div key={item.id} className="flex items-start gap-3 p-2.5 rounded-xl transition-all hover:bg-slate-50 group/check">
                                        <Checkbox 
                                          id={`check-${item.id}`}
                                          checked={item.completed} 
                                          onCheckedChange={() => handleToggleChecklistItem(task.contractId, task.itemIndex, item.id)}
                                          className="mt-0.5 h-4 w-4"
                                        />
                                        <div className="flex flex-col flex-1 gap-0.5">
                                          <Label 
                                            htmlFor={`check-${item.id}`} 
                                            className={cn(
                                              "text-sm font-bold cursor-pointer transition-colors",
                                              item.completed ? "line-through text-muted-foreground" : "text-slate-700"
                                            )}
                                          >
                                            {item.label}
                                          </Label>
                                          {item.completed && item.completedAt && (
                                            <span className="text-[9px] font-black text-green-600 uppercase flex items-center gap-1">
                                              <Check className="h-2.5 w-2.5" /> Eseguito da {item.completedBy} il {item.completedAt}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                <div className="space-y-4">
                                  <h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-2">
                                    <Info className="h-4 w-4" /> Istruzioni e Note
                                  </h4>
                                  <div className="bg-white p-5 rounded-2xl border shadow-sm space-y-4">
                                    {task.assignmentNotes ? (
                                      <div className="text-sm text-slate-600 leading-relaxed italic">
                                        "{task.assignmentNotes}"
                                      </div>
                                    ) : (
                                      <div className="text-sm text-muted-foreground italic">Nessuna istruzione particolare inserita.</div>
                                    )}
                                    {task.status === 'suspended' && task.suspensionInfo && (
                                      <div className="pt-4 border-t border-red-50">
                                        <p className="text-[10px] font-black text-red-600 uppercase mb-1">Motivo Sospensione ({task.suspensionInfo.date})</p>
                                        <p className="text-xs text-red-800 font-bold bg-red-50 p-3 rounded-xl">"{task.suspensionInfo.reason}"</p>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  );
                })}
                {filteredTasks.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-64 text-center">
                      <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground italic">
                        <div className="bg-slate-50 p-8 rounded-full mb-2">
                          <ClipboardList className="h-12 w-12 opacity-10" />
                        </div>
                        <p className="text-sm font-bold text-slate-400">Nessuna lavorazione trovata nei tuoi task.</p>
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
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-green-100 text-green-600 rounded-2xl shadow-sm">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Consuntivazione Lavorazione</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-green-600 tracking-widest mt-1">
                    {completingTask?.name} • {completingTask?.clientName}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="p-8 space-y-8">
              <div className="space-y-3">
                <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5" /> Note di Completamento / Relazione
                </Label>
                <Textarea 
                  placeholder="Inserisci i dettagli del lavoro svolto, conclusioni o note tecniche..." 
                  className="min-h-[150px] bg-slate-100/50 border-none shadow-inner rounded-2xl text-sm p-4"
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                />
              </div>

              <div className="space-y-4">
                <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest flex items-center gap-2">
                  <Paperclip className="h-3.5 w-3.5" /> Documenti e Report Generati
                </Label>
                
                <div 
                  className="border-2 border-dashed border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center bg-slate-50/50 hover:bg-slate-100 transition-all cursor-pointer group"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-10 w-10 text-slate-300 mb-2 group-hover:text-primary transition-colors" />
                  <p className="text-sm font-bold text-slate-600">Seleziona o trascina i file</p>
                  <p className="text-[10px] text-muted-foreground uppercase font-black mt-1">Massimo 10MB per file (PDF, Immagini)</p>
                  <input type="file" multiple className="hidden" ref={fileInputRef} onChange={handleFileChange} />
                </div>

                {completionFiles.length > 0 && (
                  <div className="grid grid-cols-1 gap-3">
                    {completionFiles.map((file, idx) => (
                      <div key={idx} className="flex items-center justify-between p-4 bg-white border rounded-2xl shadow-sm animate-in fade-in slide-in-from-bottom-1">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-primary/10 rounded-xl text-primary">
                            <FileText className="h-5 w-5" />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-xs font-black text-slate-700 truncate max-w-[250px]">{file.name}</span>
                            <span className="text-[9px] text-muted-foreground font-bold uppercase">{file.size}</span>
                          </div>
                        </div>
                        <Button variant=\"ghost\" size=\"icon\" className=\"h-9 w-9 text-destructive hover:bg-red-50\" onClick={() => removeFile(idx)}>\n                          <Trash2 className=\"h-4 w-4\" />\n                        </Button>\n                      </div>\n                    ))}\n                  </div>\n                )}\n              </div>\n            </div>\n\n            <DialogFooter className=\"p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between\">\n              <Button variant=\"ghost\" onClick={() => setCompletingTask(null)} className=\"font-bold rounded-2xl h-12 px-8\">Annulla</Button>\n              <Button onClick={handleFinalizeCompletion} className=\"bg-green-600 hover:bg-green-700 text-white font-black px-10 rounded-2xl shadow-lg shadow-green-200 h-12 gap-2 transition-all hover:scale-[1.02]\">\n                Finalizza Attività <Check className=\"h-4 w-4\" />\n              </Button>\n            </DialogFooter>\n          </DialogContent>\n        </Dialog>\n\n        {/* Modal Sospensione Lavorazione */}\n        <Dialog open={!!suspendingTask} onOpenChange={(open) => !open && setSuspendingTask(null)}>\n          <DialogContent className=\"sm:max-w-[500px] rounded-3xl overflow-hidden p-0 border-none shadow-2xl\">\n            <DialogHeader className=\"p-8 border-b bg-red-50/50\">\n              <div className=\"flex items-center gap-4\">\n                <div className=\"p-4 bg-red-100 text-red-600 rounded-2xl shadow-sm\">\n                  <PauseCircle className=\"h-8 w-8\" />\n                </div>\n                <div>\n                  <DialogTitle className=\"text-2xl font-black tracking-tight text-red-800\">Sospendi Attività</DialogTitle>\n                  <DialogDescription className=\"font-bold text-[10px] uppercase text-red-600 tracking-widest mt-1\">\n                    {suspendingTask?.name}\n                  </DialogDescription>\n                </div>\n              </div>\n            </DialogHeader>\n\n            <div className=\"p-8 space-y-6\">\n              <Alert className=\"bg-amber-50 border-amber-200 rounded-2xl\">\n                <AlertTriangle className=\"h-5 w-5 text-amber-600\" />\n                <AlertDescription className=\"text-xs text-amber-800 font-bold leading-relaxed ml-2\">\n                  La sospensione invierà una notifica immediata al consulente referente. L'attività rimarrà bloccata fino al riavvio manuale.\n                </AlertDescription>\n              </Alert>\n\n              <div className=\"space-y-3\">\n                <Label className=\"text-[10px] uppercase font-black text-muted-foreground tracking-widest\">Motivazione Blocco Operativo</Label>\n                <Textarea \n                  placeholder=\"Specifica il motivo per cui l'attività non può proseguire (es. mancanza dati cliente, attesa sopralluogo...)\" \n                  className=\"min-h-[150px] bg-slate-100/50 border-none shadow-inner rounded-2xl text-sm p-4\"\n                  value={suspensionReason}\n                  onChange={(e) => setSuspensionReason(e.target.value)}\n                />\n              </div>\n            </div>\n\n            <DialogFooter className=\"p-8 border-t bg-slate-50/50\">\n              <Button variant=\"ghost\" onClick={() => setSuspendingTask(null)} className=\"font-bold rounded-2xl h-12 px-8\">Annulla</Button>\n              <Button \n                onClick={handleFinalizeSuspension} \n                disabled={!suspensionReason.trim()}\n                className=\"bg-red-600 hover:bg-red-700 text-white font-black px-10 rounded-2xl shadow-lg shadow-red-200 h-12 gap-2 transition-all\"\n              >\n                Blocca Task <PauseCircle className=\"h-4 w-4\" />\n              </Button>\n            </DialogFooter>\n          </DialogContent>\n        </Dialog>\n\n        {/* Modal Dettaglio Contratto */}\n        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>\n          <DialogContent className=\"sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-3xl border-none shadow-2xl\">\n            <DialogHeader className=\"p-8 border-b bg-slate-50/50\">\n              <div className=\"flex items-center justify-between\">\n                <div>\n                  <DialogTitle className=\"text-2xl font-black tracking-tight flex items-center gap-3\">\n                    <Briefcase className=\"h-7 w-7 text-primary\" />\n                    Protocollo {viewingContract?.id}\n                  </DialogTitle>\n                  <DialogDescription className=\"font-bold text-[10px] uppercase text-primary mt-1\">\n                    {clients.find(c => c.id === viewingContract?.clientId)?.name}\n                  </DialogDescription>\n                </div>\n                <div className=\"flex items-center gap-3\">\n                  <Button variant=\"outline\" size=\"sm\" className=\"gap-2 font-black text-[10px] uppercase rounded-xl h-9\" onClick={handleDownloadPdf} disabled={isExporting}>\n                    {isExporting ? <Loader2 className=\"h-4 w-4 animate-spin\" /> : <FileDown className=\"h-4 w-4\" />} Scarica Contratto\n                  </Button>\n                </div>\n              </div>\n            </DialogHeader>\n            \n            <Tabs defaultValue=\"anteprima\" className=\"flex-1 flex flex-col overflow-hidden\">\n              <div className=\"px-8 bg-white border-b shadow-sm\">\n                <TabsList className=\"bg-transparent h-14 p-0 gap-8\">\n                  <TabsTrigger value=\"anteprima\" className=\"data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2\">\n                    <Eye className=\"h-4 w-4\" /> Documento\n                  </TabsTrigger>\n                  <TabsTrigger value=\"allegati\" className=\"data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2\">\n                    <Paperclip className=\"h-4 w-4\" /> Note & Allegati\n                  </TabsTrigger>\n                  <TabsTrigger value=\"chat\" className=\"data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2\">\n                    <MessageSquare className=\"h-4 w-4\" /> Messaggi Interni\n                  </TabsTrigger>\n                </TabsList>\n              </div>\n\n              <div className=\"flex-1 overflow-hidden bg-slate-50/50\">\n                <TabsContent value=\"anteprima\" className=\"h-full m-0 p-8 overflow-y-auto\">\n                  <div id=\"office-tasks-contract-pdf-export\" className=\"bg-white shadow-xl mx-auto p-12 min-h-[1000px] border max-w-[800px] text-slate-800 flex flex-col rounded-xl\">\n                    <div className=\"flex justify-between items-start border-b-4 border-primary pb-8 mb-10\">\n                      <div className=\"space-y-2\">\n                        {logo && <Image src={logo.imageUrl} alt=\"Logo\" width={200} height={70} className=\"mb-2 object-contain\" />}\n                        <h2 className=\"text-2xl font-black text-primary uppercase\">Chemichal S.p.A.</h2>\n                        <p className=\"text-[10px] leading-relaxed text-slate-500 font-bold\">\n                          Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />\n                          P.IVA 01787260767 - Numero Verde 800980404\n                        </p>\n                      </div>\n                      <div className=\"text-right\">\n                        <h1 className=\"text-4xl font-black tracking-tighter uppercase text-slate-900\">Contratto</h1>\n                        <p className=\"text-sm font-black text-primary mt-1\">ID: {viewingContract?.id}</p>\n                        <p className=\"text-[10px] font-bold text-slate-400 mt-1\">Stipulato il {viewingContract?.startDate}</p>\n                      </div>\n                    </div>\n                    <div className=\"space-y-10 flex-1\">\n                      <div className=\"grid grid-cols-2 gap-12\">\n                        <div className=\"space-y-3\">\n                          <h3 className=\"text-[10px] font-black uppercase text-primary border-b-2 border-primary/10 pb-1 tracking-widest\">Azienda Committente</h3>\n                          <div className=\"space-y-1\">\n                            <p className=\"text-lg font-black text-slate-800\">{clients.find(c => c.id === viewingContract?.clientId)?.name}</p>\n                            <p className=\"text-xs text-slate-500 font-medium\">{clients.find(c => c.id === viewingContract?.clientId)?.address}, {clients.find(c => c.id === viewingContract?.clientId)?.city}</p>\n                          </div>\n                        </div>\n                        <div className=\"space-y-3 text-right\">\n                          <h3 className=\"text-[10px] font-black uppercase text-primary border-b-2 border-primary/10 pb-1 tracking-widest\">Referente Chemichal</h3>\n                          <p className=\"text-sm font-black text-slate-800\">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>\n                        </div>\n                      </div>\n                      \n                      <div className=\"border-2 rounded-2xl overflow-hidden bg-slate-50/30\">\n                        <Table>\n                          <TableHeader className=\"bg-slate-100\">\n                            <TableRow>\n                              <TableHead className=\"text-[10px] font-black uppercase py-4 pl-6\">Prestazione Servizio</TableHead>\n                              <TableHead className=\"text-[10px] font-black text-center uppercase\">Qtà</TableHead>\n                              <TableHead className=\"text-[10px] font-black text-right uppercase pr-6\">Totale</TableHead>\n                            </TableRow>\n                          </TableHeader>\n                          <TableBody>\n                            {viewingContract?.items?.map((item, idx) => (\n                              <TableRow key={idx} className=\"border-b border-slate-100 last:border-0\">\n                                <TableCell className=\"text-xs font-black py-5 pl-6 text-slate-700\">{item.name}</TableCell>\n                                <TableCell className=\"text-xs text-center font-bold\">{item.qty}</TableCell>\n                                <TableCell className=\"text-xs text-right font-black pr-6\">€{(item.price * item.qty).toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>\n                              </TableRow>\n                            ))}\n                          </TableBody>\n                        </Table>\n                      </div>\n\n                      <div className=\"mt-10 space-y-3 bg-slate-50 p-8 rounded-3xl border-2 border-dashed\">\n                        <div className=\"flex justify-between items-center text-xs font-bold text-slate-500\">\n                          <span className=\"uppercase tracking-widest\">Subtotale Imponibile</span>\n                          <span>€{contractFinancials.subtotal.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>\n                        </div>\n                        <div className=\"flex justify-between items-center text-xs font-bold text-slate-500\">\n                          <span className=\"uppercase tracking-widest\">I.V.A. di Legge</span>\n                          <span>€{contractFinancials.tax.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>\n                        </div>\n                        {viewingContract && viewingContract.discount > 0 && (\n                          <div className=\"flex justify-between items-center text-xs font-black text-red-600\">\n                            <span className=\"uppercase tracking-widest\">Sconto Commerciale</span>\n                            <span>- €{viewingContract.discount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>\n                          </div>\n                        )}\n                        <Separator className=\"my-4\" />\n                        <div className=\"flex justify-between items-center\">\n                          <span className=\"text-lg font-black uppercase tracking-tighter text-slate-900\">Importo Totale Contratto</span>\n                          <span className=\"text-3xl font-black text-primary tracking-tighter\">€{contractFinancials.total.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>\n                        </div>\n                      </div>\n                    </div>\n\n                    <div className=\"mt-16 pt-12 flex justify-between gap-12\">\n                      <div className=\"flex-1 border-t-2 border-dashed pt-4\">\n                        <p className=\"text-[9px] font-black uppercase text-slate-400 mb-12\">Firma del Committente (Timbro e Firma)</p>\n                        {viewingContract?.signature?.data && (\n                          <img src={viewingContract.signature.data} alt=\"Firma\" className=\"h-20 object-contain\" />\n                        )}\n                        {viewingContract?.signature?.method === 'otp' && viewingContract.signature.otpDetails && (\n                          <div className=\"text-[10px] font-black text-green-600 italic p-4 bg-green-50 rounded-2xl border border-green-100 space-y-1\">\n                            <p className=\"flex items-center gap-2\"><Smartphone className=\"h-4 w-4\" /> Validato tramite OTP WhatsApp</p>\n                            <p className=\"text-slate-500 font-bold opacity-70\">Cell: {viewingContract.signature.otpDetails.phone}</p>\n                            <p className=\"text-slate-500 font-bold opacity-70\">Transazione: {format(parseISO(viewingContract.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}</p>\n                          </div>\n                        )}\n                      </div>\n                      <div className=\"flex-1 border-t-2 border-dashed pt-4 text-right\">\n                        <p className=\"text-[9px] font-black uppercase text-slate-400 mb-12\">L'Incaricato Chemichal S.p.A.</p>\n                        <p className=\"text-sm font-black text-slate-800\">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>\n                      </div>\n                    </div>\n                  </div>\n                </TabsContent>\n\n                <TabsContent value=\"allegati\" className=\"h-full m-0 p-8 overflow-y-auto\">\n                  <div className=\"max-w-4xl mx-auto space-y-8\">\n                    <div className=\"space-y-4\">\n                      <div className=\"flex items-center gap-3 text-primary\">\n                        <div className=\"p-2 bg-primary/10 rounded-lg\"><Info className=\"h-5 w-5\" /></div>\n                        <h3 className=\"font-black text-lg uppercase tracking-tight\">Istruzioni operative del Consulente</h3>\n                      </div>\n                      <Card className=\"bg-white border-2 border-primary/5 shadow-inner rounded-3xl\">\n                        <CardContent className=\"p-8 text-sm text-slate-700 leading-relaxed italic font-medium\">\n                          {viewingContract?.officeNotes ? `"${viewingContract.officeNotes}"` : \"Nessuna istruzione aggiuntiva inserita per questa pratica.\"}\n                        </CardContent>\n                      </Card>\n                    </div>\n                    \n                    <div className=\"space-y-4\">\n                      <div className=\"flex items-center justify-between\">\n                        <div className=\"flex items-center gap-3 text-primary\">\n                          <div className=\"p-2 bg-primary/10 rounded-lg\"><Paperclip className=\"h-5 w-5\" /></div>\n                          <h3 className=\"font-black text-lg uppercase tracking-tight\">Documentazione allegata</h3>\n                        </div>\n                        <Badge variant=\"secondary\" className=\"font-black\">{viewingContract?.attachments?.length || 0} ALLEGATI</Badge>\n                      </div>\n                      <div className=\"grid grid-cols-1 md:grid-cols-2 gap-4\">\n                        {viewingContract?.attachments?.map((file, i) => (\n                          <div key={i} className=\"flex items-center justify-between p-5 bg-white border-2 border-slate-50 rounded-3xl shadow-sm hover:ring-4 ring-primary/5 transition-all group\">\n                            <div className=\"flex items-center gap-4\">\n                              <div className=\"p-3 bg-slate-50 rounded-2xl text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors\">\n                                <FileText className=\"h-6 w-6\" />\n                              </div>\n                              <div className=\"flex flex-col\">\n                                <span className=\"text-sm font-black text-slate-700 truncate max-w-[180px]\">{file.name}</span>\n                                <span className=\"text-[10px] text-muted-foreground uppercase font-black\">{file.size}</span>\n                              </div>\n                            </div>\n                            <Button \n                              variant=\"ghost\" \n                              size=\"icon\"\n                              className=\"h-10 w-10 text-primary bg-slate-50 hover:bg-primary hover:text-white rounded-xl\"\n                              onClick={() => {\n                                if (file.url) {\n                                  const link = document.createElement('a');\n                                  link.href = file.url;\n                                  link.download = file.name;\n                                  link.click();\n                                }\n                              }}\n                            >\n                              <FileDown className=\"h-5 w-5\" />\n                            </Button>\n                          </div>\n                        ))}\n                        {(!viewingContract?.attachments || viewingContract.attachments.length === 0) && (\n                          <div className=\"col-span-2 py-16 flex flex-col items-center justify-center text-muted-foreground italic bg-white border-2 border-dashed border-slate-100 rounded-3xl\">\n                            <Paperclip className=\"h-12 w-12 mb-3 opacity-10\" />\n                            <p className=\"text-sm font-bold opacity-40\">Nessun documento allegato dal consulente.</p>\n                          </div>\n                        )}\n                      </div>\n                    </div>\n                  </div>\n                </TabsContent>\n\n                <TabsContent value=\"chat\" className=\"h-full m-0 p-8 flex flex-col overflow-hidden\">\n                  <div className=\"flex-1 overflow-y-auto mb-6 pr-4 space-y-6 max-w-4xl mx-auto w-full\">\n                    {viewingContract?.internalMessages?.map((msg, i) => {\n                      const isMe = msg.authorId === currentUserProfile?.id;\n                      const author = users.find(u => u.id === msg.authorId);\n                      return (\n                        <div key={i} className={cn(\"flex flex-col max-w-[85%]\", isMe ? \"ml-auto items-end\" : \"mr-auto items-start\")}>\n                          <div className={cn(\n                            \"px-5 py-4 rounded-3xl shadow-sm text-sm font-medium leading-relaxed\", \n                            isMe ? \"bg-primary text-white rounded-tr-none shadow-primary/10\" : \"bg-white border-2 border-slate-50 text-slate-700 rounded-tl-none shadow-slate-100\"\n                          )}>\n                            {msg.text}\n                          </div>\n                          <div className=\"flex items-center gap-2 mt-2 px-2\">\n                            <span className=\"text-[10px] font-black uppercase text-muted-foreground tracking-widest\">{author?.name}</span>\n                            <div className=\"h-1 w-1 rounded-full bg-slate-300\" />\n                            <span className=\"text-[10px] font-bold text-slate-400\">{msg.date}</span>\n                          </div>\n                        </div>\n                      );\n                    })}\n                    {(!viewingContract?.internalMessages || viewingContract.internalMessages.length === 0) && (\n                      <div className=\"h-full flex flex-col items-center justify-center text-muted-foreground italic\">\n                        <div className=\"p-6 bg-white rounded-full shadow-inner border mb-4\">\n                          <MessageSquare className=\"h-12 w-12 opacity-10\" />\n                        </div>\n                        <p className=\"text-sm font-bold opacity-40\">Inizia una conversazione con il consulente referente.</p>\n                      </div>\n                    )}\n                  </div>\n                  <div className=\"max-w-4xl mx-auto w-full flex gap-3 items-center bg-white p-2 rounded-3xl border-2 border-slate-50 shadow-lg\">\n                    <Input \n                      placeholder=\"Digita un messaggio interno...\" \n                      className=\"border-none shadow-none focus-visible:ring-0 text-sm font-medium h-12 px-4\"\n                      value={chatMessage}\n                      onChange={e => setChatMessage(e.target.value)}\n                      onKeyDown={e => e.key === 'Enter' && handleSendMessage()}\n                    />\n                    <Button \n                      size=\"icon\" \n                      className=\"rounded-2xl h-12 w-12 shrink-0 shadow-lg shadow-primary/20 transition-all hover:scale-105\"\n                      onClick={handleSendMessage} \n                      disabled={!chatMessage.trim()}\n                    >\n                      <Send className=\"h-5 w-5\" />\n                    </Button>\n                  </div>\n                </TabsContent>\n              </div>\n            </Tabs>\n            \n            <DialogFooter className=\"p-8 border-t bg-slate-50/50\">\n              <Button variant=\"outline\" className=\"font-black text-xs uppercase tracking-widest rounded-2xl h-12 px-10\" onClick={() => setViewingContractId(null)}>Chiudi Dettaglio</Button>\n            </DialogFooter>\n          </DialogContent>\n        </Dialog>\n      </div>\n    </DashboardLayout>\n  );\n}\n\n"
    