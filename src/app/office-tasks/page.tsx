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
  Info
} from "lucide-react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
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

export default function OfficeTasksPage() {
  const { jobs, updateJob } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isMounted, setIsMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Completion Modal State
  const [completingTask, setCompletingTask] = useState<any | null>(null);
  const [completionNotes, setCompletionNotes] = useState("");
  const [completionFiles, setCompletionFiles] = useState<Array<{ name: string, size: string, url?: string }>>([]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const myTasks = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];

    const profileId = currentUserProfile.id;
    const tasks: any[] = [];
    
    jobs.forEach(job => {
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
              assignmentNotes: item.assignmentNotes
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

    if (newStatus === 'completed') {
      const task = myTasks.find(t => t.contractId === contractId && t.itemIndex === itemIndex);
      setCompletingTask(task);
      setCompletionNotes("");
      setCompletionFiles([]);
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
                  return (
                    <TableRow key={`${task.contractId}-${task.itemIndex}`} className="hover:bg-slate-50/50 transition-colors group">
                      <TableCell>{getStatusBadge(task.status)}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-bold text-sm text-slate-700">{task.name}</span>
                          <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest mt-0.5">Quantità: {task.qty}</span>
                          {task.assignmentNotes && (
                            <div className="flex items-center gap-1.5 mt-1.5 p-1.5 bg-blue-50/50 rounded border border-blue-100/50 max-w-[250px]">
                              <Info className="h-3 w-3 text-blue-600 shrink-0" />
                              <span className="text-[9px] text-blue-800 italic leading-tight truncate">{task.assignmentNotes}</span>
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
                        <span className="font-mono text-[10px] font-bold text-muted-foreground uppercase">{task.contractId}</span>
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
          <DialogContent className="sm:max-w-[600px] rounded-2xl overflow-hidden p-0">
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
                  placeholder="Inserisci qui un riepilogo del lavoro svolto, eventuali osservazioni o istruzioni per il cliente..." 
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
      </div>
    </DashboardLayout>
  );
}
