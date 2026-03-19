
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
  FileDown,
  Loader2,
  ChevronDown,
  ChevronUp,
  ListTodo,
  Send,
  Users,
  Trophy
} from "lucide-react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import React, { useState, useMemo, useEffect, useRef } from "react";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";

export default function OfficeTasksPage() {
  const { jobs, updateJob } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  
  const [isMounted, setIsMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedTasks, setExpandedTasks] = useState<string[]>([]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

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
      .filter(job => job.status === 'active' || job.status === 'scheduled')
      .filter(job => job.globalAssignedToIds?.includes(profileId))
      .map(job => {
        const client = clients.find(c => c.id === job.clientId);
        return {
          id: job.id,
          name: job.id,
          clientName: client?.name || "N/D",
          deadline: job.endDate,
          status: job.globalStatus || 'pending',
          operationalChecklist: job.globalChecklist || [],
          items: job.items || []
        };
      })
      .sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, currentUserProfile, clients, isMounted]);

  const filteredTasks = useMemo(() => {
    return globalTasks.filter(t => {
      const matchesSearch = t.clientName.toLowerCase().includes(searchQuery.toLowerCase()) || t.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "all" || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [globalTasks, searchQuery, statusFilter]);

  const handleToggleChecklistItem = (contractId: string, checklistId: string) => {
    const job = jobs.find(j => j.id === contractId);
    if (!job || !currentUserProfile) return;

    const checklist = [...(job.globalChecklist || [])];
    const idx = checklist.findIndex(i => i.id === checklistId);
    if (idx !== -1) {
      const isDone = !checklist[idx].completed;
      checklist[idx] = { 
        ...checklist[idx], 
        completed: isDone,
        completedAt: isDone ? format(new Date(), 'dd/MM/yyyy HH:mm') : undefined,
        completedBy: isDone ? currentUserProfile.name : undefined
      };
      updateJob(contractId, { globalChecklist: checklist });
    }
  };

  const handleUpdateGlobalStatus = (contractId: string, newStatus: string) => {
    updateJob(contractId, { globalStatus: newStatus as any });
    toast({ title: "Stato Commessa Aggiornato" });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending': return <Badge variant="outline" className="bg-slate-50 text-slate-600 border-slate-200 uppercase text-[9px] font-black">In attesa</Badge>;
      case 'in_progress': return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 uppercase text-[9px] font-black">In corso</Badge>;
      case 'completed': return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 uppercase text-[9px] font-black">Completato</Badge>;
      default: return <Badge variant="secondary">{status}</Badge>;
    }
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-black tracking-tighter mb-2">Le mie Lavorazioni</h1>
          <p className="text-muted-foreground font-medium text-sm">Sei responsabile globale per le seguenti commesse acquisite.</p>
        </div>

        <Card className="shadow-sm border-none bg-white">
          <CardHeader className="pb-4 border-b bg-slate-50/30">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-1 max-w-2xl gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Cerca cliente o protocollo..." 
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
                  <TableHead className="font-black uppercase text-[10px]">Protocollo</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Cliente</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Scadenza Globale</TableHead>
                  <TableHead className="text-right font-black uppercase text-[10px] pr-6">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTasks.map((task) => (
                  <React.Fragment key={task.id}>
                    <TableRow className={cn("hover:bg-slate-50/50", expandedTasks.includes(task.id) && "bg-primary/5")}>
                      <TableCell className="pl-6">{getStatusBadge(task.status)}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-bold text-sm text-slate-800 flex items-center gap-2"><Trophy className="h-3.5 w-3.5 text-primary" /> {task.id}</span>
                          <button onClick={() => setExpandedTasks(prev => prev.includes(task.id) ? prev.filter(id => id !== task.id) : [...prev, task.id])} className="text-[10px] font-black text-primary uppercase flex items-center gap-1 mt-1 hover:underline">
                            {expandedTasks.includes(task.id) ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                            Dettagli Servizi & Checklist
                          </button>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm font-medium text-slate-600">{task.clientName}</TableCell>
                      <TableCell className="text-xs font-bold text-slate-600">{formatDisplayDate(task.deadline)}</TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex justify-end gap-2">
                          {task.status === 'pending' && <Button size="sm" className="h-8 gap-2 bg-blue-600 font-bold text-[10px] uppercase" onClick={() => handleUpdateGlobalStatus(task.id, 'in_progress')}><PlayCircle className="h-3 w-3" /> Inizia</Button>}
                          {task.status === 'in_progress' && <Button size="sm" className="h-8 gap-2 bg-green-600 font-bold text-[10px] uppercase" onClick={() => handleUpdateGlobalStatus(task.id, 'completed')}><CheckCircle2 className="h-3 w-3" /> Chiudi</Button>}
                        </div>
                      </TableCell>
                    </TableRow>
                    {expandedTasks.includes(task.id) && (
                      <TableRow className="bg-primary/[0.03]">
                        <TableCell colSpan={5} className="p-0">
                          <div className="p-8 border-b border-primary/10 grid grid-cols-1 md:grid-cols-2 gap-10">
                            <div className="space-y-4">
                              <h4 className="text-[10px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><ListTodo className="h-3.5 w-3.5" /> Checklist Globale</h4>
                              <div className="bg-white p-5 rounded-2xl border shadow-sm space-y-3">
                                {task.operationalChecklist.map((item: any) => (
                                  <div key={item.id} className="flex items-center gap-4">
                                    <Checkbox id={item.id} checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(task.id, item.id)} />
                                    <div className="flex-1">
                                      <Label htmlFor={item.id} className={cn("text-xs font-bold cursor-pointer", item.completed && "line-through text-muted-foreground")}>{item.label}</Label>
                                      {item.completedAt && <p className="text-[9px] text-green-600 font-medium mt-0.5">Completato il {item.completedAt} da {item.completedBy}</p>}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div className="space-y-4">
                              <h4 className="text-[10px] font-black uppercase text-slate-500 flex items-center gap-2 tracking-widest"><Briefcase className="h-3.5 w-3.5" /> Stato Servizi e Sotto-Checklist</h4>
                              <div className="space-y-4">
                                {task.items.map((item: any, idx: number) => (
                                  <Card key={idx} className="border-none shadow-sm overflow-hidden bg-white">
                                    <div className="p-3 bg-slate-50/50 flex items-center justify-between border-b">
                                      <span className="text-[10px] font-black uppercase text-slate-700 truncate max-w-[150px]">{item.name}</span>
                                      <Select value={item.status} onValueChange={(v) => {
                                        const nextItems = [...task.items];
                                        nextItems[idx] = { ...nextItems[idx], status: v };
                                        updateJob(task.id, { items: nextItems });
                                      }}>
                                        <SelectTrigger className={cn(
                                          "h-7 w-28 text-[9px] font-black uppercase rounded-md border-none shadow-sm",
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
                                    <div className="p-3 space-y-2">
                                      {(item.operationalChecklist || []).map((chk: any) => (
                                        <div key={chk.id} className="flex items-center gap-2">
                                          <Checkbox checked={chk.completed} onCheckedChange={() => {
                                            const nextItems = [...task.items];
                                            const subList = [...(nextItems[idx].operationalChecklist || [])];
                                            const cIdx = subList.findIndex((c: any) => c.id === chk.id);
                                            subList[cIdx] = { ...subList[cIdx], completed: !subList[cIdx].completed };
                                            nextItems[idx].operationalChecklist = subList;
                                            updateJob(task.id, { items: nextItems });
                                          }} />
                                          <span className={cn("text-[10px] font-bold text-slate-500", chk.completed && "line-through text-muted-foreground")}>{chk.label}</span>
                                        </div>
                                      ))}
                                      {(!item.operationalChecklist || item.operationalChecklist.length === 0) && <p className="text-[9px] italic text-muted-foreground text-center">Nessuna voce dedicata.</p>}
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
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
