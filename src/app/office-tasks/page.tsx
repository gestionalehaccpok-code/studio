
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
  UserCheck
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
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { ContractLineItem, OperationalChecklistItem, Contract } from "@/lib/types";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlaceHolderImages } from "@/lib/placeholder-images";

export default function OfficeTasksPage() {
  const { jobs, updateJob } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  
  const [isMounted, setIsMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [consultantFilter, setConsultantFilter] = useState("all");
  const [expandedTasks, setExpandedTasks] = useState<string[]>([]);
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);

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

  const formatDisplayDate = (dateStr?: string) => {
    if (!dateStr || dateStr.trim() === '') return '—';
    try {
      if (dateStr.includes('-')) return format(parseISO(dateStr), 'dd/MM/yyyy');
      return dateStr;
    } catch (e) {
      return dateStr;
    }
  };

  const globalTasks = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    const profileId = currentUserProfile.id;
    
    return jobs
      .filter(job => (job.status === 'active' || job.status === 'scheduled') && job.status !== 'archived')
      .filter(job => job.globalAssignedToIds?.includes(profileId))
      .map(job => {
        const client = clients.find(c => c.id === job.clientId);
        const creator = users.find(u => u.id === job.createdBy);
        
        const totalChecks = (job.globalChecklist?.length || 0) + 
                           (job.items?.flatMap(i => i.operationalChecklist || []).length || 0);
        const completedChecks = (job.globalChecklist?.filter(c => c.completed).length || 0) + 
                               (job.items?.flatMap(i => i.operationalChecklist || []).filter(c => c.completed).length || 0);
        const progress = totalChecks > 0 ? Math.round((completedChecks / totalChecks) * 100) : 0;

        return {
          id: job.id,
          name: client?.name || job.id,
          clientName: client?.name || "N/D",
          deadline: job.technicalDeadline || job.startDate,
          status: job.globalStatus || 'pending',
          globalChecklist: job.globalChecklist || [],
          items: job.items || [],
          createdBy: job.createdBy,
          creatorName: creator?.name || 'Sistema',
          clientId: job.clientId,
          progress,
          totalChecks,
          completedChecks
        };
      })
      .sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, currentUserProfile, clients, isMounted, users]);

  const filteredTasks = useMemo(() => {
    return globalTasks.filter(t => {
      const matchesSearch = t.clientName.toLowerCase().includes(searchQuery.toLowerCase()) || t.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "all" || t.status === statusFilter;
      const matchesConsultant = consultantFilter === "all" || t.createdBy === consultantFilter;
      return matchesSearch && matchesStatus && matchesConsultant;
    });
  }, [globalTasks, searchQuery, statusFilter, consultantFilter]);

  const availableConsultantsForFilter = useMemo(() => {
    return users.filter(u => u.role === 'consulente' || u.role === 'capo area');
  }, [users]);

  const selectedViewContract = useMemo(() => jobs.find(j => j.id === viewingContractId), [jobs, viewingContractId]);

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
            completedAt: isDone ? format(new Date(), 'dd/MM/yyyy HH:mm') : null,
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
          completedAt: isDone ? format(new Date(), 'dd/MM/yyyy HH:mm') : null,
          completedBy: isDone ? currentUserProfile.name : null
        };
        item.operationalChecklist = subList;
      }
    }

    const allChecklistItems = [
      ...updatedGlobalChecklist,
      ...updatedItems.flatMap((i: any) => i.operationalChecklist || [])
    ];
    
    let newGlobalStatus: 'pending' | 'in_progress' | 'completed' = job.globalStatus || 'pending';
    
    if (allChecklistItems.length > 0) {
      const completedCount = allChecklistItems.filter((c: any) => c.completed).length;
      const totalCount = allChecklistItems.length;

      if (completedCount === totalCount) {
        newGlobalStatus = 'completed';
      } else if (completedCount > 0) {
        newGlobalStatus = 'in_progress';
      } else {
        newGlobalStatus = 'pending';
      }
    }

    updateJob(contractId, { 
      items: updatedItems, 
      globalChecklist: updatedGlobalChecklist,
      globalStatus: newGlobalStatus 
    });
  };

  const handleUpdateGlobalStatus = (contractId: string, newStatus: string) => {
    updateJob(contractId, { globalStatus: newStatus as any });
    toast({ title: "Stato Commessa Aggiornato" });
  };

  const handleConfirmSuspension = () => {
    if (targetContractId === null || targetItemIdx === null || !suspensionData.trim() || !currentUserProfile) return;
    
    const job = jobs.find(j => j.id === targetContractId);
    if (!job || !job.items) return;

    const nextItems = JSON.parse(JSON.stringify(job.items));
    const item = nextItems[targetItemIdx];
    
    nextItems[targetItemIdx] = {
      ...item,
      status: 'suspended',
      suspensionInfo: {
        reason: suspensionData.trim(),
        date: format(new Date(), 'dd/MM/yyyy HH:mm'),
        authorId: currentUserProfile.id
      }
    };

    updateJob(targetContractId, { items: nextItems });

    const client = clients.find(c => c.id === job.clientId);
    const consultantId = client?.assignedUserIds?.find(uid => {
      const u = users.find(x => x.id === uid);
      return u && (u.role === 'consulente' || u.role === 'capo area');
    }) || job.createdBy;

    const msgText = `SEGNALAZIONE SOSPENSIONE:\nProtocollo: ${job.id}\nCliente: ${client?.name || 'N/D'}\nServizio: ${item.name}\n\nMotivazione: ${suspensionData.trim()}`;

    addNotification({
      title: "Sospensione Lavorazione",
      message: msgText,
      type: 'suspension',
      metadata: {
        contractId: job.id,
        clientId: job.clientId,
        clientName: client?.name,
        serviceName: item.name,
        reason: suspensionData.trim(),
        authorId: currentUserProfile.id,
        authorName: currentUserProfile.name,
        consultantId: consultantId
      }
    });

    setIsSuspensionModalOpen(false);
    setTargetContractId(null);
    setTargetItemIdx(null);
    setSuspensionReason("");
    toast({ title: "Sospensione Segnalata al Centro Notifiche" });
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
            body { background: white !important; padding: 0 !important; margin: 0 !important; }
            #contract-graphical-view { box-shadow: none !important; border: none !important; margin: 0 auto !important; width: 100% !important; max-width: none !important; }
            @page { size: A4; margin: 15mm; }
            @media print {
              .no-print { display: none !important; }
              body { -webkit-print-color-adjust: exact; }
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
      case 'completed': return <Badge className="bg-green-600 uppercase text-[9px] font-black">Completato</Badge>;
      case 'in_progress': return <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50 uppercase text-[9px] font-black">In Corso</Badge>;
      default: return <Badge variant="outline" className="text-slate-500 uppercase text-[9px] font-black">In Attesa</Badge>;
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
            <p className="text-muted-foreground font-medium text-sm">Focalizza l'attenzione sulle attività in attesa e in corso per i contratti attivi.</p>
          </div>
          <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 py-1.5 rounded-full font-bold">
            {filteredTasks.length} Commesse Operative
          </Badge>
        </div>

        <Card className="shadow-sm border-none bg-white">
          <CardHeader className="pb-4 border-b bg-slate-50/30">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-1 max-w-4xl gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Cerca cliente o protocollo..." 
                    className="pl-9 h-10 border-none bg-slate-100/50 shadow-inner rounded-xl text-sm"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="w-[180px]">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="h-10 rounded-xl bg-slate-100/50 border-none shadow-inner text-sm font-bold">
                      <SelectValue placeholder="Tutti gli stati" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tutti gli stati</SelectItem>
                      <SelectItem value="pending">In attesa</SelectItem>
                      <SelectItem value="in_progress">In corso</SelectItem>
                      <SelectItem value="completed">Completati</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {isAdminOrOffice && (
                  <div className="w-[200px]">
                    <Select value={consultantFilter} onValueChange={setConsultantFilter}>
                      <SelectTrigger className="h-10 rounded-xl bg-slate-100/50 border-none shadow-inner text-sm font-bold">
                        <SelectValue placeholder="Filtra Consulente" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tutti i consulenti</SelectItem>
                        {availableConsultantsForFilter.map(u => (
                          <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50">
                  <TableHead className="font-black uppercase text-[10px] pl-6">Stato</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Protocollo / Attività</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Cliente</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Progresso</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Inviato Da</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Scadenza Consegna</TableHead>
                  <TableHead className="text-right font-black uppercase text-[10px] pr-6">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTasks.map((task) => (
                  <React.Fragment key={task.id}>
                    <TableRow className={cn("hover:bg-slate-50/50 transition-colors h-20", expandedTasks.includes(task.id) && "bg-primary/5")}>
                      <TableCell className="pl-6">{getStatusBadge(task.status)}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-black text-sm text-slate-800 flex items-center gap-2"><Trophy className="h-3.5 w-3.5 text-primary" /> {task.id}</span>
                          <span className="text-[10px] font-black text-muted-foreground uppercase">{task.name}</span>
                          <button onClick={() => setExpandedTasks(prev => prev.includes(task.id) ? prev.filter(id => id !== task.id) : [...prev, task.id])} className="text-[10px] font-black text-primary uppercase flex items-center gap-1 mt-1 hover:underline">
                            {expandedTasks.includes(task.id) ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                            Vedi Checklist ({task.completedChecks}/{task.totalChecks})
                          </button>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm font-medium text-slate-600">{task.clientName}</TableCell>
                      <TableCell>
                        <div className="w-[120px] space-y-1.5">
                          <div className="flex justify-between items-center text-[9px] font-black uppercase">
                            <span className="text-slate-400">Avanzamento</span>
                            <span className="text-primary">{task.progress}%</span>
                          </div>
                          <Progress value={task.progress} className="h-1.5" />
                        </div>
                      </TableCell>
                      <TableCell className="text-[10px] font-black uppercase text-slate-500">{task.creatorName}</TableCell>
                      <TableCell className="text-xs font-bold text-slate-600">{formatDisplayDate(task.deadline)}</TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(task.id)} title="Dettaglio Pratica">
                            <Eye className="h-4 w-4" />
                          </Button>
                          {task.status === 'pending' && <Button size="sm" className="h-8 gap-2 bg-blue-600 font-bold text-[10px] uppercase shadow-sm" onClick={() => handleUpdateGlobalStatus(task.id, 'in_progress')}><PlayCircle className="h-3 w-3" /> Inizia</Button>}
                          {task.status === 'in_progress' && <Button size="sm" className="h-8 gap-2 bg-green-600 font-bold text-[10px] uppercase shadow-sm" onClick={() => handleUpdateGlobalStatus(task.id, 'completed')}><CheckCircle2 className="h-3 w-3" /> Chiudi</Button>}
                        </div>
                      </TableCell>
                    </TableRow>
                    {expandedTasks.includes(task.id) && (
                      <TableRow className="bg-primary/[0.03]">
                        <TableCell colSpan={7} className="p-0">
                          <div className="p-10 border-b border-primary/10 grid grid-cols-1 md:grid-cols-2 gap-12 animate-in slide-in-from-top-2 duration-300">
                            <div className="space-y-6">
                              <div className="flex items-center justify-between border-b border-primary/10 pb-3">
                                <h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><ShieldCheck className="h-4 w-4" /> Checklist Globale</h4>
                                <Badge variant="secondary" className="bg-white text-primary text-[9px] font-black border border-primary/10">{task.globalChecklist.filter((c: any) => c.completed).length} / {task.globalChecklist.length} OK</Badge>
                              </div>
                              <div className="bg-white p-6 rounded-[2rem] border shadow-sm space-y-4">
                                {task.globalChecklist.map((item: any) => (
                                  <div key={item.id} className={cn("flex items-center gap-4 p-3 rounded-xl transition-all", item.completed ? "bg-green-50/50" : "hover:bg-slate-50")}>
                                    <Checkbox id={item.id} checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(task.id, 'global', item.id)} />
                                    <div className="flex-1">
                                      <Label htmlFor={item.id} className={cn("text-xs font-bold cursor-pointer uppercase tracking-tight", item.completed ? "line-through text-green-700/50" : "text-slate-700")}>{item.label}</Label>
                                      {item.completedAt && <p className="text-[9px] text-green-600 font-black uppercase mt-1 flex items-center gap-1.5"><Clock className="h-2.5 w-2.5" /> {item.completedBy} • {item.completedAt}</p>}
                                    </div>
                                  </div>
                                ))}
                                {task.globalChecklist.length === 0 && <p className="text-[10px] italic text-muted-foreground text-center py-6 border border-dashed rounded-2xl">Nessuna attività globale definita per questa commessa.</p>}
                              </div>
                            </div>
                            <div className="space-y-6">
                              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                                <h4 className="text-[11px] font-black uppercase text-slate-500 flex items-center gap-2 tracking-widest"><Package className="h-4 w-4" /> Checklist per Servizio</h4>
                                <Badge variant="outline" className="text-slate-400 text-[9px] font-black border-slate-200">{task.items.flatMap((i: any) => i.operationalChecklist || []).filter((c: any) => c.completed).length} / {task.items.flatMap((i: any) => i.operationalChecklist || []).length} OK</Badge>
                              </div>
                              <div className="space-y-5">
                                {task.items.map((item: any, idx: number) => (
                                  <Card key={idx} className="border-none shadow-sm overflow-hidden bg-white group/item rounded-3xl">
                                    <div className="p-4 bg-slate-50/50 flex items-center justify-between border-b">
                                      <div className="flex flex-col min-w-0">
                                        <span className="text-[11px] font-black uppercase text-slate-800 truncate">{item.name}</span>
                                        <span className="text-[9px] font-bold text-primary uppercase">Codice Servizio: {item.serviceId}</span>
                                      </div>
                                      <Select value={item.status} onValueChange={(v) => {
                                        if (v === 'suspended') {
                                          setTargetContractId(task.id);
                                          setTargetItemIdx(idx);
                                          setIsSuspensionModalOpen(true);
                                        } else {
                                          const nextItems = JSON.parse(JSON.stringify(task.items));
                                          nextItems[idx] = { ...nextItems[idx], status: v };
                                          updateJob(task.id, { items: nextItems });
                                        }
                                      }}>
                                        <SelectTrigger className={cn(
                                          "h-8 w-32 text-[10px] font-black uppercase rounded-xl border-none shadow-sm",
                                          item.status === 'pending' && "bg-slate-100 text-slate-600",
                                          item.status === 'in_progress' && "bg-blue-100 text-blue-700",
                                          item.status === 'completed' && "bg-green-100 text-green-700",
                                          item.status === 'suspended' && "bg-amber-100 text-amber-700",
                                        )}>
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="pending">In attesa</SelectItem>
                                          <SelectItem value="in_progress">In corso</SelectItem>
                                          <SelectItem value="completed">Eseguito</SelectItem>
                                          <SelectItem value="suspended">Sospeso</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>
                                    <div className="p-5 space-y-4">
                                      {item.trainees && item.trainees.length > 0 && (
                                        <div className="pb-3 border-b border-dashed">
                                          <p className="text-[9px] font-black text-primary uppercase mb-2 tracking-widest flex items-center gap-1.5"><Users className="h-3 w-3" /> Corsisti Associati ({item.trainees.length})</p>
                                          <div className="grid gap-2">
                                            {item.trainees.map((t: any, tIdx: number) => (
                                              <div key={tIdx} className="flex flex-col text-[10px] text-slate-500 font-medium p-2 bg-slate-50/50 rounded-xl">
                                                <span className="font-black text-slate-700 uppercase">{t.name}</span>
                                                <span className="flex items-center gap-2 opacity-70"><Mail className="h-2.5 w-2.5" /> {t.email} • <Phone className="h-2.5 w-2.5" /> {t.phone}</span>
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                      <div className="space-y-2.5">
                                        {(item.operationalChecklist || []).map((chk: any) => (
                                          <div key={chk.id} className={cn("flex items-center gap-3 p-2 rounded-lg transition-colors", chk.completed ? "bg-green-50/30" : "hover:bg-slate-50")}>
                                            <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklistItem(task.id, idx, chk.id)} />
                                            <div className="flex flex-col">
                                              <span className={cn("text-[11px] font-bold uppercase", chk.completed ? "line-through text-slate-400" : "text-slate-600")}>{chk.label}</span>
                                              {chk.completedAt && <p className="text-[8px] text-green-600 font-black uppercase mt-0.5">Completato il {chk.completedAt}</p>}
                                            </div>
                                          </div>
                                        ))}
                                        {(!item.operationalChecklist || item.operationalChecklist.length === 0) && <p className="text-[10px] italic text-muted-foreground text-center py-4 bg-slate-50/30 rounded-2xl border border-dashed">Nessuna checklist specifica.</p>}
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
                ))}
                {filteredTasks.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="h-64 text-center">
                      <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground">
                        <div className="bg-slate-50 p-6 rounded-full mb-2">
                          <CheckCircle2 className="h-12 w-12 opacity-10" />
                        </div>
                        <p className="text-sm font-bold uppercase tracking-widest">Nessuna lavorazione operativa</p>
                        <p className="text-xs italic">Tutte le commesse assegnate sono state evase o archiviate.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Modal Motivazione Sospensione */}
        <Dialog open={isSuspensionModalOpen} onOpenChange={setIsSuspensionModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-3xl border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-6 bg-amber-50 border-b border-amber-100">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-100 text-amber-600 rounded-xl"><AlertTriangle className="h-6 w-6" /></div>
                <DialogTitle className="text-xl font-black text-amber-900">Motivazione Sospensione</DialogTitle>
              </div>
            </DialogHeader>
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Descrivi la causa dell'interruzione *</Label>
                <Textarea 
                  placeholder="Descrivi qui i dettagli..." 
                  className="min-h-[120px] rounded-2xl border-slate-200 bg-slate-50 font-medium"
                  value={suspensionData}
                  onChange={e=>setSuspensionReason(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter className="p-6 bg-slate-50 border-t flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={()=>{setIsSuspensionModalOpen(false); setTargetContractId(null);}} className="font-bold">Annulla</Button>
              <Button 
                onClick={handleConfirmSuspension} 
                disabled={!suspensionData.trim()}
                className="bg-amber-600 hover:bg-amber-700 text-white font-black px-8 rounded-xl shadow-lg"
              >
                Invia Sospensione
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Pratica */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">{selectedViewContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Dettaglio Pratica Contrattuale</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintContract}>
                    <Printer className="h-4 w-4" /> Stampa Contratto
                  </Button>
                  <Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px] flex items-center", selectedViewContract?.status === 'active' ? "bg-green-600" : "bg-slate-400")}>{selectedViewContract?.status}</Badge>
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
                            <p className="font-black text-lg text-slate-800 uppercase">{clients.find(c=>c.id===selectedViewContract?.clientId)?.name}</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase">{clients.find(c=>c.id===selectedViewContract?.clientId)?.address}, {clients.find(c=>c.id===selectedViewContract?.clientId)?.city}</p>
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline Pratica</h4>
                          <div className="grid grid-cols-1 gap-4">
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Data di Stipula</p><p className="font-bold text-xs">{selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd/MM/yyyy') : 'N/D'}</p></div>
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
                        <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2"><Layers className="h-4 w-4 text-primary" /> Prestazioni e Partecipanti</h4>
                        {selectedViewContract?.items?.map((item, idx) => (
                          <Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden">
                            <div className="p-6 bg-slate-50/50 flex items-center justify-between border-b">
                              <div><p className="font-black text-sm text-slate-800 uppercase">{item.name}</p><p className="text-[9px] font-bold text-muted-foreground uppercase">Quantità: {item.qty} • Prezzo: €{item.price.toLocaleString('it-IT')}</p></div>
                              <Badge variant="outline" className="font-black text-[9px] uppercase">{item.status}</Badge>
                            </div>
                            {item.trainees && item.trainees.length > 0 && (
                              <div className="p-6 space-y-4"><p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Elenco Corsisti ({item.trainees.length})</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {item.trainees.map((t, tIdx) => (
                                    <div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-1 border border-slate-100">
                                      <div className="flex items-center justify-between"><span className="font-black text-xs text-slate-700 uppercase">{t.name}</span>{t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}</div>
                                      <div className="grid grid-cols-2 gap-2 text-[9px] font-bold text-slate-500 uppercase"><span>Mansione: {t.jobRole || 'N/D'}</span><span className="text-right">{t.birthPlace}, {t.birthDate}</span></div>
                                      <div className="pt-1 mt-1 border-t border-slate-200 flex items-center gap-3">{t.email && <span className="text-[9px] flex items-center gap-1"><Mail className="h-2.5 w-2.5" /> {t.email}</span>}{t.phone && <span className="text-[9px] flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {t.phone}</span>}</div>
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
                      <div id="contract-graphical-view" className="w-full max-w-[210mm] bg-white shadow-2xl p-[20mm] min-h-[297mm] text-slate-800 flex flex-col font-serif relative">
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
                            <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900">Contratto Servizi</h1>
                            <p className="text-sm font-black text-primary">Protocollo: {selectedViewContract?.id}</p>
                            <p className="text-[10px] font-bold text-slate-400">Data Sottoscrizione: {selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd/MM/yyyy') : 'N/D'}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-12 mb-12">
                          <div className="space-y-3">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3>
                            {(() => {
                              const client = clients.find(c => c.id === selectedViewContract?.clientId);
                              return (
                                <div className="space-y-1">
                                  <p className="text-lg font-black text-slate-800 uppercase">{client?.name}</p>
                                  <p className="text-[10px] font-medium text-slate-600">Sede Operativa: {client?.address}, {client?.city} ({client?.province})</p>
                                  <p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {client?.vatNumber}</p>
                                  <p className="text-[10px] font-medium text-slate-600">Email: {client?.email}</p>
                                </div>
                              );
                            })()}
                          </div>
                          <div className="space-y-3 text-right">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Incaricato</h3>
                            <p className="text-sm font-black text-slate-800 uppercase">{users.find(u => u.id === selectedViewContract?.createdBy)?.name}</p>
                            <p className="text-[10px] font-medium text-slate-500">Chemichal S.p.A. - Divisione Vinsystem AI</p>
                          </div>
                        </div>

                        <div className="space-y-6 mb-12">
                          <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Oggetto della Commissione</h3>
                          <div className="border rounded-xl overflow-hidden shadow-sm">
                            <Table>
                              <TableHeader className="bg-slate-50">
                                <TableRow>
                                  <TableHead className="font-black text-[9px] uppercase">Descrizione Servizio / Area</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-center">Quantità</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-right">Prezzo Un.</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-right">Totale Riga</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {selectedViewContract?.items?.map((item, idx) => {
                                  const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                                  const billableQty = item.trainees && item.trainees.length > 0 
                                    ? item.trainees.filter(t => !t.isFree).length 
                                    : item.qty;
                                  return (
                                    <TableRow key={idx} className="border-b border-slate-100">
                                      <TableCell className="py-4">
                                        <p className="font-black text-[11px] uppercase text-slate-800">{item.name}</p>
                                        <p className="text-[8px] text-primary font-bold uppercase">{serviceInfo?.category} • {serviceInfo?.subcategory}</p>
                                      </TableCell>
                                      <TableCell className="text-center font-bold text-xs">{item.qty}</TableCell>
                                      <TableCell className="text-right font-medium text-xs">€{item.price.toLocaleString('it-IT')}</TableCell>
                                      <TableCell className="text-right font-black text-primary text-xs">€{(item.price * billableQty).toLocaleString('it-IT')}</TableCell>
                                    </TableRow>
                                  );
                                })}
                              </TableBody>
                            </Table>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-8 mb-16">
                          <div className="space-y-4">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Modalità di Pagamento</h3>
                            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                              <p className="text-[10px] font-black uppercase text-slate-700">{selectedViewContract?.paymentMethod?.replace('_', ' ')}</p>
                              {selectedViewContract?.paymentMethod === 'bonifico' && (
                                <div className="mt-2 space-y-1">
                                  <p className="text-[9px] text-slate-500 font-bold uppercase">Coordinate Bancarie Chemichal S.p.A.</p>
                                  <p className="text-xs font-mono font-bold text-primary">IT26T0542441990000000155732</p>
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
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase">
                              <span>Totale Servizi (Imponibile)</span>
                              <span>€{selectedViewContract?.value?.toLocaleString('it-IT')}</span>
                            </div>
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase">
                              <span>IVA (22%)</span>
                              <span>€{(selectedViewContract?.value! * 0.22).toLocaleString('it-IT')}</span>
                            </div>
                            <div className="h-px bg-slate-200 my-2"></div>
                            <div className="flex justify-between text-lg font-black text-primary">
                              <span>TOTALE CONTRATTO</span>
                              <span>€{(selectedViewContract?.value! * 1.22).toLocaleString('it-IT')}</span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
                          <div className="flex-1">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Il Committente (Sottoscrizione Digitale)</p>
                            {selectedViewContract?.signature?.data && <img src={selectedViewContract.signature.data} alt="Firma" className="h-16 object-contain" />}
                            {selectedViewContract?.signature?.method === 'otp' && (
                              <div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center gap-2">
                                <CheckCircle className="h-3 w-3" /> Validato tramite OTP WhatsApp il {selectedViewContract.signature.otpDetails?.timestamp && format(parseISO(selectedViewContract.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}
                              </div>
                            )}
                            {selectedViewContract?.signature?.method === 'email_otp' && (
                              <div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center gap-2">
                                <CheckCircle className="h-3 w-3" /> Validato tramite OTP Email il {selectedViewContract.signature.otpDetails?.timestamp && format(parseISO(selectedViewContract.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}
                              </div>
                            )}
                          </div>
                          <div className="flex-1 text-right">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Per Accettazione Chemichal S.p.A.</p>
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
                              <div key={sIdx} className="mb-10 space-y-4">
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
                                        <TableCell className="text-[9px] font-medium text-slate-600 uppercase">{t.birthPlace}, {t.birthDate}</TableCell>
                                        <TableCell className="text-[9px] font-bold text-slate-700 uppercase">{t.jobRole}</TableCell>
                                        <TableCell>
                                          <div className="flex flex-col text-[8px] text-slate-500 gap-0.5">
                                            <span className="flex items-center gap-1"><Mail className="h-2.5 w-2.5" /> {t.email}</span>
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
              <Button variant="outline" className="font-black rounded-2xl px-10 h-12" onClick={() => setViewingContractId(null)}>Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
