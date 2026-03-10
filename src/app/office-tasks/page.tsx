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
  ExternalLink,
  Smartphone,
  Send,
  AlertTriangle,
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
            <h1 className="text-3xl font-black tracking-tighter mb-2">Lavorazioni assegnate a me</h1>
            <p className="text-muted-foreground font-medium">Gestisci l'avanzamento dei servizi di tua competenza.</p>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 py-1.5 rounded-full font-bold">
              {myTasks.filter(t => t.status !== 'completed').length} Task Attivi
            </Badge>
          </div>
        </div>

        <Card className="shadow-sm border-none bg-white">
          <CardHeader className="pb-4 border-b">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <Filter className="h-4 w-4" /> Filtri Operativi
              </CardTitle>
              <div className="flex flex-1 max-w-2xl gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Cerca per cliente, servizio o protocollo..." 
                    className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[180px] h-10 rounded-xl bg-slate-50 border-none">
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
                <TableRow className="bg-slate-50/50">
                  <TableHead className="font-bold uppercase text-[10px]">Stato</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Servizio / Prestazione</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Pianificazione</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Rif. Protocollo</TableHead>
                  <TableHead className="text-right font-bold uppercase text-[10px]">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTasks.map((task, idx) => {
                  const isOverdue = parseISO(task.deadline) < new Date() && task.status !== 'completed';
                  const checklistCount = task.operationalChecklist?.length || 0;
                  const completedCount = task.operationalChecklist?.filter((i: any) => i.completed).length || 0;

                  return (
                    <TableRow key={`${task.contractId}-${task.itemIndex}`} className="hover:bg-slate-50/50 transition-colors group">
                      <TableCell>{getStatusBadge(task.status)}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-bold text-sm text-slate-700">{task.name}</span>
                          <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest mt-0.5">Quantità: {task.qty}</span>
                          
                          {/* Operative Checklist Summary */}
                          {checklistCount > 0 && (
                            <div className="mt-3 space-y-2">
                              <p className="text-[9px] font-black uppercase text-primary tracking-widest flex items-center gap-1.5">
                                <ListTodo className="h-3 w-3" /> Avanzamento Checklist ({completedCount}/{checklistCount})
                              </p>
                              <div className="grid grid-cols-1 gap-1.5">
                                {task.operationalChecklist.map((item: any) => (
                                  <div key={item.id} className="flex items-center space-x-2 p-1.5 bg-slate-50 rounded border border-slate-100 group/check">
                                    <Checkbox 
                                      checked={item.completed} 
                                      onCheckedChange={() => handleToggleChecklistItem(task.contractId, task.itemIndex, item.id)}
                                      className="h-3.5 w-3.5"
                                    />
                                    <div className="flex flex-col">
                                      <span className={cn("text-[10px] font-bold leading-tight", item.completed ? "line-through text-muted-foreground" : "text-slate-700")}>
                                        {item.label}
                                      </span>
                                      {item.completed && item.completedAt && (
                                        <span className="text-[8px] text-green-600 font-medium">
                                          Fatto da {item.completedBy} il {item.completedAt}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {task.assignmentNotes && (
                            <div className="flex items-center gap-1.5 mt-2.5 p-2 bg-blue-50/50 rounded border border-blue-100/50 max-w-[250px]">
                              <Info className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                              <span className="text-[10px] text-blue-800 italic leading-snug">{task.assignmentNotes}</span>
                            </div>
                          )}
                          {task.status === 'suspended' && task.suspensionInfo && (
                            <div className="flex items-center gap-1.5 mt-1.5 p-1.5 bg-red-50/50 rounded border border-red-100/50 max-w-[250px]">
                              <AlertCircle className="h-3.5 w-3.5 text-red-600 shrink-0" />
                              <span className="text-[9px] text-red-800 italic leading-tight truncate">Sospeso: {task.suspensionInfo.reason}</span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="font-medium text-sm">{task.clientName}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className={cn("flex items-center gap-2 font-bold text-xs", isOverdue ? "text-red-600" : "text-slate-600")}>
                          <CalendarDays className="h-3.5 w-3.5" />
                          {format(parseISO(task.deadline), 'dd/MM/yyyy')}
                          {isOverdue && <AlertCircle className="h-3 w-3 animate-pulse" />}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold text-muted-foreground uppercase">{task.contractId}</span>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 text-primary"
                            onClick={() => setViewingContractId(task.contractId)}
                            title="Vedi Dettaglio Contratto"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {task.status === 'pending' && (
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="h-8 gap-2 border-blue-200 text-blue-600 hover:bg-blue-50 font-bold text-[10px] uppercase"
                              onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'in_progress')}
                            >
                              <PlayCircle className="h-3.5 w-3.5" /> Inizia
                            </Button>
                          )}
                          {task.status === 'in_progress' && (
                            <>
                              <Button 
                                size="sm" 
                                variant="outline" 
                                className="h-8 gap-2 border-red-200 text-red-600 hover:bg-red-50 font-bold text-[10px] uppercase"
                                onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'suspended')}
                              >
                                <PauseCircle className="h-3.5 w-3.5" /> Sospendi
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline" 
                                className="h-8 gap-2 border-green-200 text-green-600 hover:bg-green-50 font-bold text-[10px] uppercase"
                                onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'completed')}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> Completa
                              </Button>
                            </>
                          )}
                          {task.status === 'suspended' && (
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="h-8 gap-2 border-primary/20 text-primary hover:bg-primary/5 font-bold text-[10px] uppercase"
                              onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'in_progress')}
                            >
                              <RefreshCw className="h-3.5 w-3.5" /> Riprendi
                            </Button>
                          )}
                          {task.status === 'completed' && (
                            <Button 
                              size="sm" 
                              variant="ghost" 
                              className="h-8 gap-2 text-muted-foreground font-bold text-[10px] uppercase"
                              onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'in_progress')}
                            >
                              <PauseCircle className="h-3.5 w-3.5" /> Riapri
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filteredTasks.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-48 text-center">
                      <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground italic">
                        <ClipboardList className="h-10 w-10 opacity-10 mb-2" />
                        <p>Nessuna lavorazione assegnata o corrispondente ai filtri.</p>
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
          <DialogContent className="sm:max-w-[650px] rounded-2xl overflow-hidden p-0">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-green-100 text-green-600 rounded-xl">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-black tracking-tight">Chiudi Lavorazione</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-green-600 tracking-widest">
                    {completingTask?.name} • {completingTask?.clientName}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="p-6 space-y-6">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest flex items-center gap-2">
                  <FileText className="h-3 w-3" /> Note di Completamento / Esito
                </Label>
                <Textarea 
                  placeholder="Inserisci qui un riepilogo del lavoro svolto..." 
                  className="min-h-[120px] bg-slate-50 border-none shadow-inner rounded-xl text-sm"
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                />
              </div>

              <div className="space-y-4">
                <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest flex items-center gap-2">
                  <Paperclip className="h-3 w-3" /> Documenti Prodotti (Allegati)
                </Label>
                
                <div 
                  className="border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer group"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-8 w-8 text-muted-foreground mb-2 group-hover:text-primary transition-colors" />
                  <p className="text-xs font-bold text-slate-600">Trascina i file o clicca per sfogliare</p>
                  <p className="text-[9px] text-muted-foreground uppercase font-black mt-1">PDF, Word, Immagini (Max 10MB)</p>
                  <input type="file" multiple className="hidden" ref={fileInputRef} onChange={handleFileChange} />
                </div>

                {completionFiles.length > 0 && (
                  <div className="grid grid-cols-1 gap-2">
                    {completionFiles.map((file, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-white border rounded-xl shadow-sm animate-in fade-in slide-in-from-bottom-1">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-primary/10 rounded-lg text-primary">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-xs font-bold truncate max-w-[200px]">{file.name}</span>
                            <span className="text-[9px] text-muted-foreground font-black uppercase">{file.size}</span>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeFile(idx)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="p-6 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setCompletingTask(null)} className="font-bold rounded-xl px-6">Annulla</Button>
              <Button onClick={handleFinalizeCompletion} className="bg-green-600 hover:bg-green-700 text-white font-black px-8 rounded-xl shadow-lg shadow-green-200 gap-2">
                Conferma Chiusura <Check className="h-4 w-4" />
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Sospensione Lavorazione */}
        <Dialog open={!!suspendingTask} onOpenChange={(open) => !open && setSuspendingTask(null)}>
          <DialogContent className="sm:max-w-[500px] rounded-2xl overflow-hidden p-0">
            <DialogHeader className="p-6 border-b bg-red-50/50">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-red-100 text-red-600 rounded-xl">
                  <PauseCircle className="h-6 w-6" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-black tracking-tight text-red-700">Sospendi Lavorazione</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-red-600 tracking-widest">
                    {suspendingTask?.name}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="p-6 space-y-6">
              <Alert className="bg-amber-50 border-amber-200">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-xs text-amber-800">
                  La sospensione invierà una notifica automatica al consulente referente del contratto.
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Motivazione Sospensione (Obbligatoria)</Label>
                <Textarea 
                  placeholder="Indica chiaramente perché l'attività è bloccata..." 
                  className="min-h-[150px] bg-slate-50 border-none shadow-inner rounded-xl text-sm"
                  value={suspensionReason}
                  onChange={(e) => setSuspensionReason(e.target.value)}
                />
                <p className="text-[9px] text-muted-foreground italic">
                  Data e ora corrente: {format(new Date(), 'dd/MM/yyyy HH:mm')}
                </p>
              </div>
            </div>

            <DialogFooter className="p-6 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setSuspendingTask(null)} className="font-bold rounded-xl px-6">Annulla</Button>
              <Button 
                onClick={handleFinalizeSuspension} 
                disabled={!suspensionReason.trim()}
                className="bg-red-600 hover:bg-red-700 text-white font-black px-8 rounded-xl shadow-lg shadow-red-200 gap-2"
              >
                Sospendi Attività <PauseCircle className="h-4 w-4" />
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Contratto */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-3">
                    <Briefcase className="h-6 w-6 text-primary" />
                    Gestione Contratto {viewingContract?.id}
                  </DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1">
                    {clients.find(c => c.id === viewingContract?.clientId)?.name}
                  </DialogDescription>
                </div>
                <div className="flex items-center gap-3">
                  <Button variant="outline" size="sm" className="gap-2 font-bold" onClick={handleDownloadPdf} disabled={isExporting}>
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Scarica PDF
                  </Button>
                </div>
              </div>
            </DialogHeader>
            
            <Tabs defaultValue="anteprima" className="flex-1 flex flex-col overflow-hidden">
              <div className="px-6 bg-slate-100/50 border-b">
                <TabsList className="bg-transparent h-12 p-0 gap-6">
                  <TabsTrigger value="anteprima" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-bold gap-2">
                    <Eye className="h-4 w-4" /> Anteprima
                  </TabsTrigger>
                  <TabsTrigger value="allegati" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-bold gap-2">
                    <Paperclip className="h-4 w-4" /> Note e Allegati
                  </TabsTrigger>
                  <TabsTrigger value="chat" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-bold gap-2">
                    <MessageSquare className="h-4 w-4" /> Chat Interna
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 overflow-hidden bg-slate-50/50">
                <TabsContent value="anteprima" className="h-full m-0 p-8 overflow-y-auto">
                  <div id="office-tasks-contract-pdf-export" className="bg-white shadow-xl mx-auto p-12 min-h-[1000px] border max-w-[800px] text-slate-800 flex flex-col">
                    <div className="flex justify-between items-start border-b-2 border-primary pb-6 mb-8">
                      <div className="space-y-1">
                        {logo && <Image src={logo.imageUrl} alt="Logo" width={180} height={60} className="mb-2 object-contain" />}
                        <h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2>
                        <p className="text-[10px] leading-relaxed">
                          Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                          P.IVA 01787260767 - Numero Verde 800980404
                        </p>
                      </div>
                      <div className="text-right">
                        <h1 className="text-3xl font-black tracking-tighter uppercase">Contratto</h1>
                        <p className="text-sm font-bold text-muted-foreground">ID: {viewingContract?.id}</p>
                        <p className="text-xs">Data: {viewingContract?.startDate}</p>
                      </div>
                    </div>
                    <div className="space-y-8 flex-1">
                      <div className="grid grid-cols-2 gap-8">
                        <div className="space-y-2">
                          <h3 className="text-[10px] font-black uppercase text-primary border-b">Committente</h3>
                          <p className="text-sm font-black">{clients.find(c => c.id === viewingContract?.clientId)?.name}</p>
                          <p className="text-xs text-muted-foreground">{clients.find(c => c.id === viewingContract?.clientId)?.address}, {clients.find(c => c.id === viewingContract?.clientId)?.city}</p>
                        </div>
                        <div className="space-y-2 text-right">
                          <h3 className="text-[10px] font-black uppercase text-primary border-b">Consulente Rif.</h3>
                          <p className="text-xs font-bold">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>
                        </div>
                      </div>
                      <Table>
                        <TableHeader><TableRow><TableHead className="text-[10px] font-black">DESCRIZIONE</TableHead><TableHead className="text-[10px] font-black text-center">QTÀ</TableHead><TableHead className="text-[10px] font-black text-right">TOTALE</TableHead></TableRow></TableHeader>
                        <TableBody>
                          {viewingContract?.items?.map((item, idx) => (
                            <TableRow key={idx} className="border-b">
                              <TableCell className="text-xs font-bold py-4">{item.name}</TableCell>
                              <TableCell className="text-xs text-center">{item.qty}</TableCell>
                              <TableCell className="text-xs text-right font-black">€{(item.price * item.qty).toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>

                      <div className="mt-8 space-y-2 border-t-2 pt-6">
                        <div className="flex justify-between items-center text-xs font-medium text-slate-600">
                          <span>Totale Imponibile Servizi</span>
                          <span>€{contractFinancials.subtotal.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs font-medium text-slate-600">
                          <span>IVA</span>
                          <span>€{contractFinancials.tax.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                        </div>
                        {viewingContract && viewingContract.discount > 0 && (
                          <div className="flex justify-between items-center text-xs font-medium text-red-600">
                            <span>Sconto Applicato</span>
                            <span>- €{viewingContract.discount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                          </div>
                        )}
                        <Separator className="my-2" />
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-black uppercase">Totale Contratto (IVA incl.)</span>
                          <span className="text-2xl font-black text-primary">€{contractFinancials.total.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                        </div>
                      </div>

                      <div className="mt-10 bg-slate-50 p-6 rounded-2xl border space-y-4">
                        <h4 className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2">
                          <Wallet className="h-3 w-3" /> Condizioni di Pagamento
                        </h4>
                        <div className="grid grid-cols-2 gap-8">
                          <div className="space-y-1">
                            <p className="text-[9px] font-black text-muted-foreground uppercase">Metodica</p>
                            <p className="text-sm font-bold capitalize text-slate-700">{viewingContract?.paymentMethod?.replace('_', ' ')}</p>
                          </div>
                          {viewingContract?.initialPayment > 0 && (
                            <div className="space-y-1">
                              <p className="text-[9px] font-black text-muted-foreground uppercase">Acconto alla Firma</p>
                              <p className="text-sm font-black text-green-600">€{viewingContract.initialPayment.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</p>
                            </div>
                          )}
                        </div>
                        {viewingContract?.installments && viewingContract.installments.length > 0 && (
                          <div className="pt-4 border-t border-slate-200">
                            <p className="text-[9px] font-black text-muted-foreground uppercase mb-3">Piano di Ammortamento / Rateazione</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {viewingContract.installments.map((inst, i) => (
                                <div key={i} className="flex justify-between items-center p-2 bg-white rounded-lg border text-[10px]">
                                  <span className="font-bold text-slate-600">Rata {i+1} ({format(parseISO(inst.date), 'dd/MM/yyyy')})</span>
                                  <span className="font-black text-slate-800">€{inst.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-12 pt-12 flex justify-between gap-12">
                      <div className="flex-1 border-t-2 border-dashed pt-2">
                        <p className="text-[8px] font-black uppercase text-muted-foreground mb-10">Firma Committente</p>
                        {viewingContract?.signature?.data && (
                          <img src={viewingContract.signature.data} alt="Firma" className="h-16 object-contain" />
                        )}
                        {viewingContract?.signature?.method === 'otp' && viewingContract.signature.otpDetails && (
                          <div className="text-[9px] font-bold text-green-600 italic space-y-0.5">
                            <p className="flex items-center gap-2"><Smartphone className="h-3 w-3" /> Sottoscritto tramite WhatsApp OTP</p>
                            <p className="text-slate-500 font-medium">Cell: {viewingContract.signature.otpDetails.phone}</p>
                            <p className="text-slate-500 font-medium">Data/Ora: {format(parseISO(viewingContract.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}</p>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 border-t-2 border-dashed pt-2 text-right">
                        <p className="text-[8px] font-black uppercase text-muted-foreground mb-10">Firma Chemichal S.p.A.</p>
                        <p className="text-[10px] font-bold">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="allegati" className="h-full m-0 p-8 overflow-y-auto">
                  <div className="space-y-8">
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-primary"><Info className="h-5 w-5" /><h3 className="font-bold text-lg">Istruzioni del Consulente</h3></div>
                      <Card className="bg-white border-primary/10 shadow-inner"><CardContent className="p-6 text-sm text-slate-700 leading-relaxed italic">{viewingContract?.officeNotes || "Nessuna istruzione aggiuntiva inserita dal consulente."}</CardContent></Card>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-primary"><Paperclip className="h-5 w-5" /><h3 className="font-bold text-lg">Documentazione Allegata</h3></div>
                      <div className="grid grid-cols-2 gap-4">
                        {viewingContract?.attachments?.map((file, i) => (
                          <div key={i} className="flex items-center justify-between p-4 bg-white border rounded-xl shadow-sm hover:ring-2 ring-primary/10 transition-all group">
                            <div className="flex items-center gap-3"><div className="p-2 bg-slate-50 rounded-lg"><FileText className="h-5 w-5 text-slate-500" /></div><div className="flex flex-col"><span className="text-sm font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span><span className="text-[9px] text-muted-foreground uppercase font-black">{file.size}</span></div></div>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="text-primary opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => {
                                if (file.url) {
                                  const link = document.createElement('a');
                                  link.href = file.url;
                                  link.download = file.name;
                                  link.click();
                                }
                              }}
                            >
                              <FileDown className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                        {(!viewingContract?.attachments || viewingContract.attachments.length === 0) && <div className="col-span-2 py-12 flex flex-col items-center justify-center text-muted-foreground italic bg-white border border-dashed rounded-xl"><Paperclip className="h-8 w-8 mb-2 opacity-10" /><p className="text-sm">Nessun allegato presente.</p></div>}
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="chat" className="h-full m-0 p-8 flex flex-col overflow-hidden">
                  <div className="flex-1 overflow-y-auto mb-6 pr-4 space-y-4">
                    {viewingContract?.internalMessages?.map((msg, i) => {
                      const isMe = msg.authorId === currentUserProfile?.id;
                      const author = users.find(u => u.id === msg.authorId);
                      return (
                        <div key={i} className={cn("flex flex-col max-w-[80%]", isMe ? "ml-auto items-end" : "mr-auto items-start")}>
                          <div className={cn("px-4 py-3 rounded-2xl shadow-sm text-sm", isMe ? "bg-primary text-white rounded-tr-none" : "bg-white border text-slate-700 rounded-tl-none")}>{msg.text}</div>
                          <div className="flex items-center gap-2 mt-1 px-1"><span className="text-[9px] font-black uppercase text-muted-foreground">{author?.name}</span><span className="text-[9px] text-slate-400">{msg.date}</span></div>
                        </div>
                      );
                    })}
                    {(!viewingContract?.internalMessages || viewingContract.internalMessages.length === 0) && <div className="h-full flex flex-col items-center justify-center text-muted-foreground italic"><MessageSquare className="h-10 w-10 opacity-10 mb-2" /><p className="text-sm">Inizia una conversazione con il consulente per questa lavorazione.</p></div>}
                  </div>
                  <div className="flex gap-2 items-center bg-white p-2 rounded-2xl border shadow-sm"><Input placeholder="Scrivi un messaggio interno..." className="border-none shadow-none focus-visible:ring-0" value={chatMessage} onChange={e => setChatMessage(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendMessage()} /><Button size="icon" className="rounded-xl h-10 w-10 shrink-0" onClick={handleSendMessage} disabled={!chatMessage.trim()}><Send className="h-4 w-4" /></Button></div>
                </TabsContent>
              </div>
            </Tabs>
            
            <DialogFooter className="p-6 border-t bg-slate-50/50"><Button variant="outline" className="font-bold rounded-xl px-8" onClick={() => setViewingContractId(null)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
