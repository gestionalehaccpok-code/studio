
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
  Send
} from "lucide-react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import React, { useState, useMemo, useEffect, useRef } from "react";
import { format, parseISO } from "date-fns";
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
  const { jobs, updateJob, isLoading: isLoadingJobs } = useJobs();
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

  const [completingTask, setCompletingTask] = useState<any | null>(null);
  const [completionNotes, setCompletionNotes] = useState("");
  const [completionFiles, setCompletionFiles] = useState<Array<{ name: string, size: string, url?: string }>>([]);

  const [suspendingTask, setSuspendingTask] = useState<any | null>(null);
  const [suspensionReason, setSuspensionReason] = useState("");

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
    newItems[completingTask.itemIndex] = { ...newItems[completingTask.itemIndex], status: 'completed', completionNotes, completionAttachments: completionFiles };
    updateJob(completingTask.contractId, { items: newItems });
    toast({ title: "Lavorazione Completata" });
    setCompletingTask(null);
  };

  const handleFinalizeSuspension = () => {
    if (!suspendingTask || !suspensionReason.trim()) return;
    const job = jobs.find(j => j.id === suspendingTask.contractId);
    if (!job || !job.items) return;
    const newItems = [...job.items];
    newItems[suspendingTask.itemIndex] = { ...newItems[suspendingTask.itemIndex], status: 'suspended', suspensionInfo: { reason: suspensionReason, date: format(new Date(), 'dd/MM/yyyy HH:mm'), authorId: currentUserProfile?.id || "N/D" } };
    updateJob(suspendingTask.contractId, { items: newItems });
    setSuspendingTask(null);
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map(file => ({ name: file.name, size: (file.size / 1024).toFixed(1) + " KB", url: URL.createObjectURL(file) }));
      setCompletionFiles(prev => [...prev, ...newFiles]);
    }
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
                    <TableRow className={cn("hover:bg-slate-50/50 border-b-0", expandedTasks.includes(task.uniqueId) && "bg-primary/5")}>
                      <TableCell className="pl-6">{getStatusBadge(task.status)}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-bold text-sm text-slate-800">{task.name}</span>
                          <button onClick={() => toggleExpand(task.uniqueId)} className="text-[10px] font-black text-primary uppercase flex items-center gap-1 mt-1 hover:underline">
                            {expandedTasks.includes(task.uniqueId) ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                            Checklist ({task.operationalChecklist?.filter((i:any)=>i.completed).length || 0}/{task.operationalChecklist?.length || 0})
                          </button>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm font-medium text-slate-600">{task.clientName}</TableCell>
                      <TableCell className="text-xs font-bold text-slate-600">{format(parseISO(task.deadline), 'dd/MM/yyyy')}</TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex justify-end gap-2">
                          {task.status === 'pending' && <Button size="sm" className="h-8 gap-2 bg-blue-600 font-bold text-[10px] uppercase" onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'in_progress')}><PlayCircle className="h-3 w-3" /> Inizia</Button>}
                          {task.status === 'in_progress' && (
                            <>
                              <Button variant="outline" size="sm" className="h-8 gap-2 text-red-600 font-bold text-[10px] uppercase" onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'suspended')}><PauseCircle className="h-3 w-3" /> Sospendi</Button>
                              <Button size="sm" className="h-8 gap-2 bg-green-600 font-bold text-[10px] uppercase" onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'completed')}><CheckCircle2 className="h-3 w-3" /> Completa</Button>
                            </>
                          )}
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(task.contractId)}><Eye className="h-4 w-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                    {expandedTasks.includes(task.uniqueId) && (
                      <TableRow className="bg-primary/[0.03]">
                        <TableCell colSpan={5} className="p-0">
                          <div className="p-6 border-b border-primary/10 grid grid-cols-2 gap-8">
                            <div className="space-y-4">
                              <h4 className="text-[10px] font-black uppercase text-primary flex items-center gap-2"><ListTodo className="h-3 w-3" /> Task Operativi</h4>
                              <div className="bg-white p-4 rounded-xl border space-y-2">
                                {task.operationalChecklist.map((item: any) => (
                                  <div key={item.id} className="flex items-center gap-3">
                                    <Checkbox id={item.id} checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(task.contractId, task.itemIndex, item.id)} />
                                    <Label htmlFor={item.id} className={cn("text-xs font-medium cursor-pointer", item.completed && "line-through text-muted-foreground")}>{item.label}</Label>
                                  </div>
                                ))}
                                {task.operationalChecklist.length === 0 && <p className="text-[10px] text-muted-foreground italic">Nessun task specifico definito.</p>}
                              </div>
                            </div>
                            <div className="space-y-4">
                              <h4 className="text-[10px] font-black uppercase text-slate-500 flex items-center gap-2"><Info className="h-3 w-3" /> Note di Assegnazione</h4>
                              <div className="bg-white p-4 rounded-xl border italic text-xs text-slate-600 leading-relaxed">
                                {task.assignmentNotes || "Nessuna istruzione particolare."}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Modal Completamento */}
        <Dialog open={!!completingTask} onOpenChange={(open) => !open && setCompletingTask(null)}>
          <DialogContent className="sm:max-w-[600px] rounded-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-black"><CheckCircle2 className="h-6 w-6 text-green-600" /> Completa Lavorazione</DialogTitle>
            </DialogHeader>
            <div className="space-y-6 py-4">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Relazione / Note Finali</Label>
                <Textarea value={completionNotes} onChange={(e) => setCompletionNotes(e.target.value)} placeholder="Dettagli sul lavoro svolto..." className="min-h-[120px] rounded-xl" />
              </div>
              <div className="space-y-4">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Documenti Prodotti</Label>
                <div className="border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center bg-slate-50 cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="h-8 w-8 text-slate-300 mb-2" />
                  <p className="text-xs font-bold text-slate-500">Seleziona file PDF o Immagini</p>
                  <input type="file" multiple className="hidden" ref={fileInputRef} onChange={handleFileChange} />
                </div>
                <div className="grid gap-2">
                  {completionFiles.map((f, i) => (
                    <div key={i} className="flex items-center justify-between p-2 bg-white border rounded-lg">
                      <span className="text-xs font-bold truncate max-w-[300px]">{f.name}</span>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setCompletionFiles(prev => prev.filter((_, idx)=>idx!==i))}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setCompletingTask(null)}>Annulla</Button>
              <Button className="bg-green-600 hover:bg-green-700 font-bold px-8" onClick={handleFinalizeCompletion}>Concludi Attività</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Sospensione */}
        <Dialog open={!!suspendingTask} onOpenChange={(open) => !open && setSuspendingTask(null)}>
          <DialogContent className="sm:max-w-[450px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl font-black text-red-600"><AlertTriangle className="h-5 w-5" /> Sospendi Task</DialogTitle>
            </DialogHeader>
            <div className="py-4 space-y-4">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Motivo della Sospensione</Label>
                <Textarea value={suspensionReason} onChange={(e) => setSuspensionReason(e.target.value)} placeholder="Spiega perché il lavoro è fermo..." className="min-h-[100px]" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setSuspendingTask(null)}>Annulla</Button>
              <Button variant="destructive" className="font-bold px-8" onClick={handleFinalizeSuspension} disabled={!suspensionReason.trim()}>Sospendi Ora</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Contratto (Minimal) */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[900px] h-[80vh] flex flex-col p-0">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <DialogTitle className="text-xl font-black">Contratto {viewingContract?.id}</DialogTitle>
            </DialogHeader>
            <Tabs defaultValue="doc" className="flex-1 flex flex-col overflow-hidden">
              <TabsList className="bg-white border-b p-0 h-12 rounded-none px-6 gap-6">
                <TabsTrigger value="doc" className="font-bold h-full border-b-2 border-transparent data-[state=active]:border-primary rounded-none">Anteprima</TabsTrigger>
                <TabsTrigger value="chat" className="font-bold h-full border-b-2 border-transparent data-[state=active]:border-primary rounded-none">Messaggi</TabsTrigger>
              </TabsList>
              <TabsContent value="doc" className="flex-1 overflow-y-auto p-8 bg-slate-100">
                <div id="office-tasks-contract-pdf-export" className="bg-white shadow p-12 max-w-[800px] mx-auto min-h-[1000px] rounded-lg">
                  {logo && <Image src={logo.imageUrl} alt="Logo" width={150} height={50} className="mb-6 object-contain" />}
                  <h2 className="text-2xl font-black text-primary mb-8 border-b pb-4">Chemichal S.p.A. - Protocollo {viewingContract?.id}</h2>
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-8">
                      <div className="space-y-1">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground">Committente</Label>
                        <p className="font-bold text-sm">{clients.find(c => c.id === viewingContract?.clientId)?.name}</p>
                      </div>
                      <div className="text-right space-y-1">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground">Referente</Label>
                        <p className="font-bold text-sm">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>
                      </div>
                    </div>
                    <Separator />
                    <Table>
                      <TableHeader><TableRow><TableHead className="text-[10px] font-black uppercase">Servizio</TableHead><TableHead className="text-[10px] font-black uppercase text-center">Qtà</TableHead></TableRow></TableHeader>
                      <TableBody>
                        {viewingContract?.items?.map((it, i) => (
                          <TableRow key={i}><TableCell className="font-bold text-xs">{it.name}</TableCell><TableCell className="text-center font-bold text-xs">{it.qty}</TableCell></TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="chat" className="flex-1 flex flex-col p-6 overflow-hidden">
                <ScrollArea className="flex-1 pr-4 space-y-4">
                  {viewingContract?.internalMessages?.map((m, i) => (
                    <div key={i} className={cn("flex flex-col max-w-[80%]", m.authorId === authUser?.uid ? "ml-auto items-end" : "mr-auto")}>
                      <div className={cn("p-3 rounded-2xl text-sm", m.authorId === authUser?.uid ? "bg-primary text-white" : "bg-slate-100")}>{m.text}</div>
                      <span className="text-[9px] font-bold text-muted-foreground mt-1 uppercase">{users.find(u=>u.id===m.authorId)?.name} • {m.date}</span>
                    </div>
                  ))}
                </ScrollArea>
                <div className="mt-4 flex gap-2">
                  <Input placeholder="Scrivi un messaggio..." value={chatMessage} onChange={e=>setChatMessage(e.target.value)} onKeyDown={e=>e.key==='Enter' && handleSendMessage()} />
                  <Button size="icon" onClick={handleSendMessage} disabled={!chatMessage.trim()}><Send className="h-4 w-4" /></Button>
                </div>
              </TabsContent>
            </Tabs>
            <DialogFooter className="p-4 border-t bg-slate-50"><Button variant="outline" onClick={()=>setViewingContractId(null)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
